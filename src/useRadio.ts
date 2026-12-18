import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import type Hls from 'hls.js'
import type { Station } from './stations'
import { parseId3 } from './id3'
import { demuxTsAudio } from './demux'
import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { RadioService, isNativePlayer } from './native'

export type Status = 'idle' | 'loading' | 'playing' | 'paused' | 'error' | 'offline'
export interface NowPlaying { title: string; artist?: string }
export interface Recording { seconds: number; bytes: number }

const KEYS = {
  last: 'tarangam:last',
  wasPlaying: 'tarangam:wasplaying',
  volume: 'tarangam:volume2', // new key: starts everyone at full volume again
  favs: 'tarangam:favorites',
  recents: 'tarangam:recents',
  autoSkip: 'tarangam:autoskip',
}

const ARTWORK = [96, 192, 256, 512].map((n) => ({ src: '/img/artwork.png', sizes: `${n}x${n}`, type: 'image/png' }))

export function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key)
    return v == null ? fallback : (JSON.parse(v) as T)
  } catch {
    return fallback
  }
}
export function save(key: string, value: unknown) {
  let changed = true
  try {
    const next = JSON.stringify(value)
    changed = localStorage.getItem(key) !== next
    localStorage.setItem(key, next)
  } catch { /* ignore */ }
  if (changed && /^tarangam:(favorites|recents|autoskip|lang|theme|alarm)$/.test(key)) window.dispatchEvent(new Event('tarangam:changed'))
}

function setMetadata(s: Station, np?: NowPlaying | null) {
  if (!('mediaSession' in navigator)) return
  navigator.mediaSession.metadata = new MediaMetadata({
    title: np?.title || s.name,
    artist: np ? (np.artist ? `${np.artist} · ${s.name}` : s.name) : 'KVR · Telugu Radio',
    album: s.city || s.tags.slice(0, 2).join(' · ') || 'Live',
    artwork: s.favicon ? [{ src: s.favicon, sizes: '256x256' }, ...ARTWORK] : ARTWORK,
  })
}

/** Streams often send empty placeholders like " - " as the song title. */
const isRealTitle = (t: string) => t.replace(/[\s\-–—|_.]+/g, '').length > 1

const APPLE = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && !/Chrome|CriOS|Edg|Electron/.test(navigator.userAgent)

const queueItem = (s: Station) => ({
  id: s.id,
  url: s.url,
  title: s.name,
  subtitle: s.city || s.tags.slice(0, 2).join(' · ') || 'KVR · Telugu Radio',
  backups: s.backups ?? [],
})

async function download(blob: Blob, name: string) {
  if (Capacitor.isNativePlatform()) {
    // WebViews can't save blob: links — write to app storage and open the share sheet.
    const data = await new Promise<string>((res, rej) => {
      const r = new FileReader()
      r.onload = () => res(String(r.result).split(',')[1] ?? '')
      r.onerror = () => rej(r.error)
      r.readAsDataURL(blob)
    })
    const { uri } = await Filesystem.writeFile({ path: name, data, directory: Directory.Documents })
    await Share.share({ title: name, url: uri, dialogTitle: 'Save recording' }).catch(() => {})
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}

/** Recording safety limits (audio is held in memory until you stop). */
export const REC_MAX_SECONDS = 90 * 60
export const REC_MAX_BYTES = 200 * 1024 * 1024

const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')

type RecRef = { chunks: BlobPart[]; bytes: number; ext: string; mime: string; station: Station; seen: Set<number> } | null

/** Polls an HLS playlist and collects every new segment (works with or without hls.js). */
async function recordHls(startUrl: string, signal: AbortSignal, get: () => RecRef, station: Station) {
  let playlistUrl = startUrl
  const seen = new Set<string>()
  let first = true
  while (!signal.aborted) {
    const res = await fetch(playlistUrl, { signal, cache: 'no-store' })
    if (!res.ok) throw new Error('playlist')
    const lines = (await res.text()).split(/\r?\n/).map((l) => l.trim())
    const variant = lines.findIndex((l) => l.startsWith('#EXT-X-STREAM-INF'))
    if (variant >= 0) {
      const uri = lines.slice(variant + 1).find((l) => l && !l.startsWith('#'))
      if (uri) { playlistUrl = new URL(uri, res.url || playlistUrl).href; continue }
    }
    const target = Number(lines.find((l) => l.startsWith('#EXT-X-TARGETDURATION'))?.split(':')[1]) || 6
    const uris = lines.filter((l) => l && !l.startsWith('#'))
    if (!seen.size && uris.length > 1) for (const l of uris.slice(0, -1)) seen.add(new URL(l, res.url || playlistUrl).href) // start at live edge
    for (const l of uris) {
      const url = new URL(l, res.url || playlistUrl).href
      if (seen.has(url)) continue
      seen.add(url)
      const seg = await fetch(url, { signal })
      if (!seg.ok) continue
      const buf = await seg.arrayBuffer()
      const r = get()
      if (!r || r.station !== station) return
      if (first) {
        first = false
        const path = url.split('?')[0]
        r.ext = path.endsWith('.aac') ? 'aac' : path.endsWith('.mp3') ? 'mp3' : path.endsWith('.m4s') || path.endsWith('.mp4') ? 'm4a' : 'ts'
        r.mime = r.ext === 'aac' ? 'audio/aac' : r.ext === 'mp3' ? 'audio/mpeg' : r.ext === 'm4a' ? 'audio/mp4' : 'video/mp2t'
      }
      r.chunks.push(buf)
      r.bytes += buf.byteLength
    }
    await new Promise((res2) => setTimeout(res2, Math.min(6, Math.max(2, target / 2)) * 1000))
  }
}

export function useRadio(stations: Station[], initialId?: string | null) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const queueRef = useRef<Station[]>([])
  const queueLocked = useRef(false)
  const currentRef = useRef<Station | null>(null)
  const urlIndex = useRef(0)
  const failures = useRef(0)
  const pausedAt = useRef(0)
  const stallTimer = useRef<ReturnType<typeof setTimeout>>()
  const sleepTimer = useRef<ReturnType<typeof setTimeout>>()
  const resumeTried = useRef(false)

  const [current, setCurrent] = useState<Station | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [online, setOnline] = useState(() => navigator.onLine)
  const [live, setLive] = useState({ canRewind: false, behind: 0 }) // how far behind the live edge (seconds)
  const liveBaseline = useRef<number | null>(null)
  const wantPlay = useRef(false) // the user wants audio, so resume when the connection returns
  const statusRef = useRef<Status>('idle')
  useEffect(() => { statusRef.current = status }, [status])
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null)
  const [volume, setVolumeState] = useState(1)
  const [muted, setMuted] = useState(false)
  const [favorites, setFavorites] = useState<string[]>([])
  const [recents, setRecents] = useState<string[]>([])
  const [autoSkip, setAutoSkipState] = useState(true)
  const [sleepAt, setSleepAt] = useState<number | null>(null)
  const [needsTap, setNeedsTap] = useState(false)
  const [recording, setRecording] = useState<Recording | null>(null)

  const stationsRef = useRef(stations)
  useEffect(() => { stationsRef.current = stations }, [stations])

  // Android Auto shows the presets, so the native side needs the list whenever it changes
  const favoritesRef = useRef(favorites)
  useEffect(() => {
    favoritesRef.current = favorites
    if (isNativePlayer && nativeLoaded.current) {
      const list = queueRef.current.length ? queueRef.current : stationsRef.current
      void RadioService.setQueue({ items: list.map(queueItem), autoSkip: autoSkipRef.current, favorites }).catch(() => {})
    }
  }, [favorites])

  const autoSkipRef = useRef(autoSkip)
  useEffect(() => {
    autoSkipRef.current = autoSkip
    if (isNativePlayer && nativeLoaded.current) {
      const list = queueRef.current.length ? queueRef.current : stationsRef.current
      void RadioService.setQueue({ items: list.map(queueItem), autoSkip: autoSkip, favorites: favoritesRef.current }).catch(() => {})
    }
  }, [autoSkip])

  useEffect(() => {
    setVolumeState(load(KEYS.volume, 1))
    let favs = load<string[] | null>(KEYS.favs, null)
    if (favs == null) { // first launch: four Andhra Akashvani stations, then SVBC and TORi
      favs = ['kadapa', 'anantapur', 'tirupati', 'kurnool', 'svbc', 'tori']
        .map((k) => stationsRef.current.find((s) => (k === 'svbc' || k === 'tori' ? true : /akashvani|air/i.test(s.name)) && s.name.toLowerCase().includes(k))?.id)
        .filter((id): id is string => !!id)
      save(KEYS.favs, favs)
    }
    setFavorites(favs)
    setRecents(load(KEYS.recents, []))
    setAutoSkipState(load(KEYS.autoSkip, true))
  }, [])

  useEffect(() => {
    if (!queueLocked.current) queueRef.current = stations
  }, [stations])
  const volumeRef = useRef(volume)
  const mutedRef = useRef(muted)
  const nativeLoaded = useRef(false)
  useEffect(() => { volumeRef.current = volume; if (audioRef.current) audioRef.current.volume = volume }, [volume])
  useEffect(() => { mutedRef.current = muted; if (audioRef.current) audioRef.current.muted = muted }, [muted])
  useEffect(() => {
    if (isNativePlayer && nativeLoaded.current) void RadioService.setVolume({ volume: muted ? 0 : volume }).catch(() => {})
  }, [volume, muted])

  /* ---------------- recording ---------------- */
  const rec = useRef<{
    chunks: BlobPart[]
    bytes: number
    startedAt: number
    timer: ReturnType<typeof setInterval>
    stop: () => void
    ext: string
    mime: string
    station: Station
    seen: Set<number>
  } | null>(null)

  const finishRecording = useCallback((silent = false) => {
    const r = rec.current
    if (!r) return
    rec.current = null
    r.stop()
    clearInterval(r.timer)
    setRecording(null)
    if (!r.bytes) {
      if (!silent) toast.error('Nothing was recorded')
      return
    }
    const safe = r.station.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
    let parts: BlobPart[] = r.chunks
    let ext = r.ext
    let mime = r.mime
    if (ext === 'ts') {
      const audio = demuxTsAudio(r.chunks as ArrayBuffer[])
      if (audio) { parts = audio.parts as BlobPart[]; ext = audio.ext; mime = audio.mime }
    }
    void download(new Blob(parts, { type: mime }), `${safe}-${stamp()}.${ext}`)
      .then(() => toast.success('Recording saved', { description: `${(r.bytes / 1048576).toFixed(1)} MB` }))
      .catch(() => toast.error('Could not save the recording'))
  }, [])

  const startRecording = useCallback(async () => {
    const s = currentRef.current
    if (!s || rec.current) return
    let warned = false
    const base = {
      chunks: [] as BlobPart[], bytes: 0, startedAt: Date.now(), station: s, seen: new Set<number>(),
      timer: setInterval(() => {
        const r = rec.current
        if (!r) return
        const seconds = Math.round((Date.now() - r.startedAt) / 1000)
        setRecording({ seconds, bytes: r.bytes })
        if (seconds >= REC_MAX_SECONDS || r.bytes >= REC_MAX_BYTES) {
          toast('Recording limit reached', { description: 'Saving what was recorded.' })
          finishRecording(true)
        } else if (!warned && (seconds >= REC_MAX_SECONDS * 0.9 || r.bytes >= REC_MAX_BYTES * 0.9)) {
          warned = true
          toast('Recording will stop soon', { description: 'It reaches the maximum length in a few minutes.' })
        }
      }, 1000),
    }
    const playing = audioRef.current?.currentSrc || audioRef.current?.src || s.url
    const hlsUrl = hlsRef.current ? [s.url, ...(s.backups ?? [])][urlIndex.current] ?? s.url : playing
    if (s.hls || /\.m3u8(\?|$)/.test(hlsUrl)) {
      const ctrl = new AbortController()
      rec.current = { ...base, ext: 'ts', mime: 'video/mp2t', stop: () => ctrl.abort() }
      setRecording({ seconds: 0, bytes: 0 })
      toast('Recording started', { description: s.name })
      void recordHls(hlsUrl, ctrl.signal, () => rec.current, s).catch((e) => {
        if ((e as { name?: string }).name === 'AbortError') return
        const r = rec.current
        if (r && r.station === s && !r.bytes) {
          clearInterval(r.timer)
          rec.current = null
          setRecording(null)
          toast.error("This station doesn't allow recording", { description: 'Its server blocks browser downloads (no CORS).' })
        } else finishRecording(true)
      })
      return
    }
    const ctrl = new AbortController()
    rec.current = { ...base, ext: 'mp3', mime: 'audio/mpeg', stop: () => ctrl.abort() }
    setRecording({ seconds: 0, bytes: 0 })
    try {
      const res = await fetch(audioRef.current?.src || s.url, { signal: ctrl.signal, mode: 'cors' })
      if (!res.ok || !res.body) throw new Error('bad response')
      const type = res.headers.get('content-type') ?? ''
      const r = rec.current
      if (r) {
        r.mime = type || r.mime
        r.ext = /aac|aacp/.test(type) ? 'aac' : /ogg/.test(type) ? 'ogg' : /mpeg|mp3/.test(type) ? 'mp3' : 'mp3'
      }
      toast('Recording started', { description: s.name })
      const reader = res.body.getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        const cur = rec.current
        if (!cur || cur.station !== s) break
        cur.chunks.push(value)
        cur.bytes += value.byteLength
      }
      if (rec.current?.station === s) finishRecording(true)
    } catch (e) {
      if ((e as { name?: string }).name === 'AbortError') return
      if (rec.current?.station === s && !rec.current.bytes) {
        clearInterval(rec.current.timer)
        rec.current = null
        setRecording(null)
        toast.error("This station doesn't allow recording", { description: 'Its server blocks browser downloads (no CORS).' })
      } else {
        finishRecording(true)
      }
    }
  }, [finishRecording])

  const toggleRecording = useCallback(() => {
    if (rec.current) finishRecording()
    else void startRecording()
  }, [finishRecording, startRecording])

  /* ---------------- playback ---------------- */
  const teardown = useCallback(() => {
    clearTimeout(stallTimer.current)
    hlsRef.current?.destroy()
    hlsRef.current = null
  }, [])

  const stepRef = useRef<(d: number) => void>(() => {})
  const loadUrlRef = useRef<(s: Station, i: number) => Promise<void>>(async () => {})

  const onFatal = useCallback(() => {
    if (!navigator.onLine) { // no internet: don't hop between stations, just wait
      setStatus('offline')
      return
    }
    const s = currentRef.current
    // try this station's backup streams first
    const urls = s ? [s.url, ...(s.backups ?? [])] : []
    if (s && urlIndex.current + 1 < urls.length) {
      urlIndex.current += 1
      toast('Trying backup stream…', { description: s.name })
      void loadUrlRef.current(s, urlIndex.current)
      return
    }
    setStatus('error')
    failures.current += 1
    const n = queueRef.current.length || 1
    if (autoSkipRef.current && failures.current < Math.min(n, 6)) {
      toast.error(`${s?.name ?? 'Station'} is off air`, { description: 'Tuning to the next channel…' })
      setTimeout(() => stepRef.current(1), 1200)
    } else {
      toast.error(`${s?.name ?? 'Station'} isn't responding`, { description: 'Try another channel in a moment.' })
      failures.current = 0
    }
  }, [])

  const loadUrl = useCallback(async (s: Station, i: number) => {
    const audio = audioRef.current
    if (!audio) return
    teardown()
    const urls = [s.url, ...(s.backups ?? [])]
    const url = urls[i] ?? s.url
    if (isNativePlayer) {
      // Android WebView suspends HTML audio in the background, so play through the native service.
      nativeLoaded.current = true
      try {
        await RadioService.load({
          id: s.id,
          url,
          title: s.name,
          subtitle: s.city || s.tags.slice(0, 2).join(' · ') || 'KVR · Telugu Radio',
          volume: mutedRef.current ? 0 : volumeRef.current,
        })
      } catch { onFatal() }
      return
    }
    const isHls = s.hls || /\.m3u8(\?|$)/.test(url)
    // Apple's players expose the live window themselves; everywhere else hls.js gives us rewindable history.
    const native = APPLE && audio.canPlayType('application/vnd.apple.mpegurl')
    if (isHls && !native) {
      const { default: HlsLib } = await import('hls.js')
      if (currentRef.current?.id !== s.id) return
      if (HlsLib.isSupported()) {
        const hls = new HlsLib({
          enableWorker: true,
          lowLatencyMode: false,
          liveSyncDuration: 12, // stay close to live so there is more history to rewind into
          liveMaxLatencyDuration: 45,
          backBufferLength: 120,
        })
        hlsRef.current = hls
        hls.on(HlsLib.Events.ERROR, (_e, data) => { if (data.fatal) onFatal() })
        hls.on(HlsLib.Events.FRAG_PARSING_METADATA, (_e, data) => {
          for (const smp of data.samples) {
            const { title, artist } = parseId3(smp.data)
            if (title && isRealTitle(title)) {
              const np = { title, artist }
              setNowPlaying(np)
              setMetadata(s, np)
            }
          }
        })
        hls.loadSource(url)
        hls.attachMedia(audio)
      } else {
        audio.src = url
      }
    } else {
      audio.removeAttribute('src')
      audio.src = url
    }
    try {
      await audio.play()
      setNeedsTap(false)
    } catch (e) {
      const name = (e as { name?: string })?.name
      if (name === 'NotAllowedError') { setStatus('paused'); setNeedsTap(true) }
      else if (name !== 'AbortError') onFatal()
    }
  }, [teardown, onFatal])
  useEffect(() => { loadUrlRef.current = loadUrl }, [loadUrl])

  const tune = useCallback(async (s: Station, queue?: Station[]) => {
    if (!audioRef.current) return
    if (isNativePlayer) void RadioService.requestNotifications().catch(() => {})
    if (queue?.length) {
      queueRef.current = queue
      queueLocked.current = true
    }
    if (rec.current && rec.current.station.id !== s.id) finishRecording(true)
    currentRef.current = s
    urlIndex.current = 0
    setCurrent(s)
    setNowPlaying(null)
    setStatus('loading')
    setMetadata(s)
    save(KEYS.last, s.id)
    setRecents((r) => {
      const next = [s.id, ...r.filter((x) => x !== s.id)].slice(0, 8)
      save(KEYS.recents, next)
      return next
    })
    wantPlay.current = true
    liveBaseline.current = null
    setLive({ canRewind: false, behind: 0 })
    if (!navigator.onLine) { // offline: keep the station selected and resume when back online
      setStatus('offline')
      return
    }
    if (isNativePlayer) {
      const list = queueRef.current.length ? queueRef.current : stations
      void RadioService.setQueue({ items: list.map(queueItem), autoSkip: autoSkipRef.current, favorites: favoritesRef.current }).catch(() => {})
    }
    await loadUrl(s, 0)
  }, [loadUrl, finishRecording, stations])

  const step = useCallback((dir: number) => {
    const list = queueRef.current.length ? queueRef.current : stations
    if (!list.length) return
    const idx = list.findIndex((x) => x.id === currentRef.current?.id)
    tune(list[(idx + dir + list.length) % list.length])
  }, [stations, tune])
  useEffect(() => { stepRef.current = step }, [step])

  // Restore the last station on load (or a shared ?s= link) and resume playing.
  useEffect(() => {
    if (resumeTried.current || stations.length === 0) return
    resumeTried.current = true
    const shared = initialId ? stations.find((s) => s.id === initialId) : undefined
    const last = stations.find((s) => s.id === load<string | null>(KEYS.last, null))
    const restore = () => {
      const target = shared ?? last
      if (!target) return
      currentRef.current = target
      setCurrent(target)
      setMetadata(target)
      if (shared || load(KEYS.wasPlaying, true)) void tune(target)
    }
    if (!isNativePlayer || shared) { restore(); return }
    // On Android the native player may already be running (e.g. started from the home-screen widget).
    RadioService.getState()
      .then((ns) => {
        const st = ns.active && ns.id ? stations.find((x) => x.id === ns.id) : undefined
        if (!st) { restore(); return }
        nativeLoaded.current = true
        currentRef.current = st
        setCurrent(st)
        setMetadata(st)
        save(KEYS.last, st.id)
        wantPlay.current = ns.state === 'playing' || ns.state === 'loading'
        setStatus(ns.state === 'playing' ? 'playing' : ns.state === 'loading' ? 'loading' : ns.state === 'offline' ? 'offline' : 'paused')
      })
      .catch(restore)
  }, [stations, initialId, tune])

  // Browsers block autoplay until a gesture: resume on the first interaction.
  useEffect(() => {
    if (!needsTap) return
    const go = () => {
      const s = currentRef.current
      if (s) void tune(s)
    }
    window.addEventListener('pointerdown', go, { once: true })
    window.addEventListener('keydown', go, { once: true })
    return () => { window.removeEventListener('pointerdown', go); window.removeEventListener('keydown', go) }
  }, [needsTap, tune])

  const play = useCallback(async () => {
    const audio = audioRef.current
    const s = currentRef.current ?? stations[0]
    if (!audio || !s) return
    wantPlay.current = true
    if (!navigator.onLine) {
      setStatus('offline')
      toast.error('No internet connection', { id: 'offline', description: 'Playback will resume when you are back online.' })
      return
    }
    if (isNativePlayer) {
      if (!nativeLoaded.current || status === 'error' || status === 'offline') return tune(s)
      void RadioService.play().catch(() => {})
      return
    }
    const stale = pausedAt.current && Date.now() - pausedAt.current > 20000
    if ((!audio.src && !hlsRef.current) || stale || status === 'error' || status === 'offline') return tune(s)
    try { await audio.play() } catch { tune(s) }
  }, [stations, status, tune])

  const pause = useCallback(() => {
    wantPlay.current = false
    if (isNativePlayer) void RadioService.pause().catch(() => {})
    else audioRef.current?.pause()
  }, [])
  const toggle = useCallback(() => {
    if (status === 'playing' || status === 'loading') pause()
    else play()
  }, [status, play, pause])

  const playRef = useRef(play)
  useEffect(() => { playRef.current = play }, [play])
  const toggleRef = useRef(toggle)
  const rewindRef = useRef<(s?: number) => void>(() => {})
  useEffect(() => { toggleRef.current = toggle }, [toggle])

  // Android: notification text follows the song title; state/title/button events come from the native player.
  useEffect(() => {
    if (!isNativePlayer || !current || !nowPlaying) return
    void RadioService.update({ title: nowPlaying.title, subtitle: current.name }).catch(() => {})
  }, [current, nowPlaying])

  useEffect(() => {
    if (!isNativePlayer) return
    const subs = [
      RadioService.addListener('action', ({ action }) => {
        if (action === 'next') stepRef.current(1)
        else if (action === 'prev') stepRef.current(-1)
        else toggleRef.current()
      }),
      RadioService.addListener('state', ({ state }) => {
        if (state === 'playing') {
          failures.current = 0
          pausedAt.current = 0
          setStatus('playing')
          save(KEYS.wasPlaying, true)
        } else if (state === 'offline') {
          setStatus('offline')
        } else if (state === 'loading') {
          setStatus('loading')
        } else if (state === 'paused') {
          pausedAt.current = Date.now()
          setStatus((st) => (st === 'error' ? st : 'paused'))
          save(KEYS.wasPlaying, false)
        } else if (state === 'error') {
          const st = currentRef.current
          setStatus('error')
          toast.error(`${st?.name ?? 'Station'} isn't responding`, { description: 'Try another channel in a moment.' })
        }
      }),
      // the native service moved to another station (notification next/prev or auto-skip)
      RadioService.addListener('station', ({ id, skippedFrom }) => {
        const st = stationsRef.current.find((x) => x.id === id)
        if (!st) return
        if (skippedFrom) toast.error(`${skippedFrom} is off air`, { description: `Tuned to ${st.name}` })
        currentRef.current = st
        urlIndex.current = 0
        setCurrent(st)
        setNowPlaying(null)
        setMetadata(st)
        save(KEYS.last, st.id)
        setRecents((r) => {
          const next = [st.id, ...r.filter((x) => x !== id)].slice(0, 8)
          save(KEYS.recents, next)
          return next
        })
      }),
      RadioService.addListener('live', ({ canRewind, behind }) => {
        setLive((p) => (p.behind === behind && p.canRewind === canRewind ? p : { canRewind, behind }))
      }),
      RadioService.addListener('title', ({ title, artist }) => {
        if (!isRealTitle(title)) return
        const np = { title, artist }
        setNowPlaying(np)
        const st = currentRef.current
        if (st) setMetadata(st, np)
      }),
    ]
    return () => { subs.forEach((p) => void p.then((h) => h.remove())) }
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onPlaying = () => {
      stopResuming()
      clearTimeout(stallTimer.current)
      failures.current = 0
      pausedAt.current = 0
      setStatus('playing')
      setNeedsTap(false)
      save(KEYS.wasPlaying, true)
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing'
    }
    // A call, Siri or another app can pause us without being asked: keep trying to pick up until it lets go.
    let resumeTimer: ReturnType<typeof setInterval> | undefined
    const stopResuming = () => { if (resumeTimer) { clearInterval(resumeTimer); resumeTimer = undefined } }
    const resumeAfterInterruption = async () => {
      const st = currentRef.current
      if (!wantPlay.current || !st || !audio.paused || !navigator.onLine) return
      const stale = pausedAt.current > 0 && Date.now() - pausedAt.current > 20000
      try { await audio.play() } catch { return } // still on the call: try again shortly
      stopResuming()
      if (stale) void tune(st) // the stream moved on while we were paused: rejoin live
    }
    const onPause = () => {
      clearTimeout(stallTimer.current)
      pausedAt.current = Date.now()
      setStatus((s) => (s === 'error' ? s : 'paused'))
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused'
      if (wantPlay.current) { // not our own pause
        stopResuming()
        let tries = 0
        resumeTimer = setInterval(() => { if (!wantPlay.current || ++tries > 100) stopResuming(); else void resumeAfterInterruption() }, 3000)
      } else {
        save(KEYS.wasPlaying, false)
      }
    }
    const onVisible = () => { if (document.visibilityState === 'visible') void resumeAfterInterruption() }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    const onWaiting = () => {
      if (!navigator.onLine) { setStatus('offline'); return }
      setStatus('loading')
      clearTimeout(stallTimer.current)
      stallTimer.current = setTimeout(() => {
        if (!navigator.onLine) { setStatus('offline'); return }
        const s = currentRef.current
        if (s) tune(s)
      }, 15000)
    }
    const onError = () => {
      if (!hlsRef.current && audio.getAttribute('src')) onFatal()
    }
    audio.addEventListener('playing', onPlaying)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('waiting', onWaiting)
    audio.addEventListener('error', onError)
    return () => {
      audio.removeEventListener('playing', onPlaying)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('waiting', onWaiting)
      audio.removeEventListener('error', onError)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      stopResuming()
    }
  }, [tune, onFatal])

  /** Seconds of rewindable history in the audio element (HLS live window / buffered back data). */
  const seekRange = useCallback(() => {
    const a = audioRef.current
    if (!a || !a.seekable || a.seekable.length === 0) return null
    const start = a.seekable.start(0)
    const end = a.seekable.end(a.seekable.length - 1)
    if (!Number.isFinite(end) || end - start < 5) return null
    return { start, end }
  }, [])

  const rewind = useCallback((seconds = 15) => {
    if (isNativePlayer) { void RadioService.rewind({ seconds }).catch(() => {}); return }
    const a = audioRef.current
    const r = seekRange()
    if (!a || !r) { toast('Rewind is not available for this station', { id: 'norewind', description: 'Only some stations keep recent audio.' }); return }
    a.currentTime = Math.max(r.start + 1, a.currentTime - seconds)
  }, [seekRange])

  const goLive = useCallback(() => {
    if (isNativePlayer) { void RadioService.goLive().catch(() => {}); return }
    const a = audioRef.current
    const r = seekRange()
    if (!a || !r) return
    a.currentTime = Math.max(r.start, r.end - (liveBaseline.current ?? 0))
  }, [seekRange])

  useEffect(() => { rewindRef.current = rewind }, [rewind])

  // Web / iPhone: work out how far behind live we are from the player's seekable range.
  useEffect(() => {
    if (isNativePlayer) return
    const a = audioRef.current
    if (!a) return
    const update = () => {
      const r = seekRange()
      if (!r || a.paused && a.currentTime === 0) { setLive((p) => (p.canRewind || p.behind ? { canRewind: false, behind: 0 } : p)); return }
      const gap = r.end - a.currentTime
      if (liveBaseline.current == null || gap < liveBaseline.current) liveBaseline.current = Math.max(0, gap) // the closest we've been to live = the "live" position
      const raw = Math.max(0, Math.round(gap - (liveBaseline.current ?? 0)))
      const behind = raw >= 12 ? raw : 0 // streams deliver audio in ~8-10 s chunks, so smaller gaps are just jitter
      const canRewind = a.currentTime - r.start > 4
      setLive((p) => (p.behind === behind && p.canRewind === canRewind ? p : { canRewind, behind }))
    }
    a.addEventListener('timeupdate', update)
    a.addEventListener('seeked', update)
    return () => { a.removeEventListener('timeupdate', update); a.removeEventListener('seeked', update) }
  }, [seekRange])

  // Connectivity: pause the retry/skip logic while offline and pick up again when the network returns.
  useEffect(() => {
    const goOnline = () => {
      setOnline(true)
      toast.dismiss('offline')
      const st = currentRef.current
      if (st && wantPlay.current && (statusRef.current === 'offline' || statusRef.current === 'error')) void tune(st)
    }
    const goOffline = () => {
      setOnline(false)
      if (statusRef.current === 'playing' || statusRef.current === 'loading') setStatus('offline')
    }
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => { window.removeEventListener('online', goOnline); window.removeEventListener('offline', goOffline) }
  }, [tune])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    const set = (a: MediaSessionAction, h: MediaSessionActionHandler | null) => {
      try { ms.setActionHandler(a, h) } catch { /* unsupported */ }
    }
    set('play', () => void playRef.current())
    set('pause', () => { wantPlay.current = false; audioRef.current?.pause() })
    set('stop', () => { wantPlay.current = false; audioRef.current?.pause() })
    set('nexttrack', () => stepRef.current(1))
    set('previoustrack', () => stepRef.current(-1))
    set('seekforward', null)
    // iOS swaps the lock-screen Previous/Next buttons for skip buttons when seek handlers exist, so leave them off there
    set('seekbackward', APPLE ? null : () => rewindRef.current(15))
    set('seekto', null)
    return () => {
      for (const a of ['play', 'pause', 'stop', 'nexttrack', 'previoustrack'] as MediaSessionAction[]) set(a, null)
    }
  }, [])

  useEffect(() => () => { teardown(); finishRecording(true) }, [teardown, finishRecording])

  const setVolume = useCallback((v: number) => {
    const n = Math.min(1, Math.max(0, v))
    setVolumeState(n)
    setMuted(false)
    save(KEYS.volume, n)
  }, [])

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((f) => {
      const next = f.includes(id) ? f.filter((x) => x !== id) : [...f, id]
      save(KEYS.favs, next)
      return next
    })
  }, [])

  const moveFavorite = useCallback((from: number, to: number) => {
    setFavorites((f) => {
      if (from === to || from < 0 || to < 0 || from >= f.length || to >= f.length) return f
      const next = [...f]
      const [x] = next.splice(from, 1)
      next.splice(to, 0, x)
      save(KEYS.favs, next)
      return next
    })
  }, [])

  const setAutoSkip = useCallback((v: boolean) => {
    setAutoSkipState(v)
    save(KEYS.autoSkip, v)
  }, [])

  const setSleep = useCallback((minutes: number | null) => {
    clearTimeout(sleepTimer.current)
    if (!minutes) { setSleepAt(null); return }
    setSleepAt(Date.now() + minutes * 60000)
    sleepTimer.current = setTimeout(() => {
      if (isNativePlayer) {
        const base = volumeRef.current
        let k = 0
        const fadeNative = setInterval(() => {
          k += 1
          void RadioService.setVolume({ volume: Math.max(0, base * (1 - k / 40)) }).catch(() => {})
          if (k >= 40) {
            clearInterval(fadeNative)
            void RadioService.pause().catch(() => {})
            void RadioService.setVolume({ volume: mutedRef.current ? 0 : base }).catch(() => {})
            setSleepAt(null)
          }
        }, 200)
        return
      }
      const audio = audioRef.current
      if (!audio) return
      const start = audio.volume
      let i = 0
      const fade = setInterval(() => {
        i += 1
        audio.volume = Math.max(0, start * (1 - i / 40))
        if (i >= 40) {
          clearInterval(fade)
          audio.pause()
          audio.volume = start
          setSleepAt(null)
        }
      }, 200)
    }, minutes * 60000)
  }, [])

  return {
    audioRef, current, status, online, live, rewind, goLive, nowPlaying, needsTap, tune, play, pause, toggle,
    next: () => step(1), prev: () => step(-1),
    volume, setVolume, muted, toggleMute: () => setMuted((m) => !m),
    favorites, toggleFavorite, moveFavorite, recents, autoSkip, setAutoSkip, sleepAt, setSleep,
    recording, toggleRecording,
  }
}

export type Radio = ReturnType<typeof useRadio>
