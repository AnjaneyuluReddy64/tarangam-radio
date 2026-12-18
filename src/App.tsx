import { useEffect, useMemo, useRef, useState } from 'react'
import { Car, WifiOff, LoaderCircle, Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { STATIONS, type Station } from './stations'
import { useRadio, load, save } from './useRadio'
import { useAlarm } from './alarm'
import { checkStations, loadHealth, type Health } from './health'
import { useI18n } from './i18n'
import { RadioConsole } from './Console'
import { CarMode } from './CarMode'
import { ChannelGuide } from './Guide'
import { StationArt } from './parts'
import { cn } from './lib'
import { isAndroid, RadioService } from './native'
import { toast } from 'sonner'

const sortByName = (l: Station[]) => [...l].sort((a, b) => a.name.localeCompare(b.name))
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

export default function App() {
  const { t } = useI18n()
  const [extra, setExtra] = useState<Station[]>([])
  const stations = useMemo(() => sortByName([...STATIONS, ...extra]), [extra])
  const initialId = useMemo(() => new URLSearchParams(location.search).get('s'), [])
  const radio = useRadio(stations, initialId)
  const { alarm, setAlarm } = useAlarm(radio, stations)
  const [car, setCar] = useState(false)
  const [consoleVisible, setConsoleVisible] = useState(true)
  const [health, setHealth] = useState<Health>(() => loadHealth())
  const consoleRef = useRef<HTMLDivElement>(null)
  const { current, status } = radio

  useEffect(() => { document.documentElement.dataset.theme = 'dark' }, []) // dark only (also overrides an older saved light theme)

  // Pull extra stations from the live directory (Netlify function); silently ignored if unavailable.
  useEffect(() => {
    let off = false
    fetch(`${import.meta.env.VITE_API_BASE ?? ''}/api/stations`)
      .then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : Promise.reject()))
      .then((d: { stations?: Station[] }) => {
        if (off || !d.stations?.length) return
        const urls = new Set(STATIONS.flatMap((s) => [s.url, ...(s.backups ?? [])]))
        const names = new Set(STATIONS.map((s) => norm(s.name)))
        const fresh = d.stations.filter((s) => !urls.has(s.url) && !names.has(norm(s.name))).slice(0, 60)
        setExtra(fresh)
      })
      .catch(() => {})
    return () => { off = true }
  }, [])

  // Background reachability checks (cached for 6h).
  const checkedCount = useRef(0)
  useEffect(() => {
    if (checkedCount.current === stations.length) return
    checkedCount.current = stations.length
    const id = window.setTimeout(() => void checkStations(stations, setHealth), 1500)
    return () => clearTimeout(id)
  }, [stations])

  useEffect(() => {
    const recheck = () => { if (stations.length) void checkStations(stations, setHealth) }
    window.addEventListener('online', recheck)
    return () => window.removeEventListener('online', recheck)
  }, [stations])

  useEffect(() => { void import('hls.js') }, []) // warm the HLS chunk

  useEffect(() => {
    const el = consoleRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setConsoleVisible(e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === ' ') { e.preventDefault(); radio.toggle() }
      else if (e.key === 'ArrowRight') radio.next()
      else if (e.key === 'ArrowLeft') radio.prev()
      else if (e.key.toLowerCase() === 'c') setCar((c) => !c)
      else if (e.key.toLowerCase() === 'r') radio.toggleRecording()
      else if (e.key.toLowerCase() === 'j') radio.rewind(15)
      else if (e.key.toLowerCase() === 'l') radio.goLive()
      else if (e.key === 'Escape') setCar(false)
      else if (/^[1-9]$/.test(e.key)) {
        const presets = radio.favorites.map((id) => stations.find((s) => s.id === id)).filter((s): s is Station => !!s)
        const p = presets[Number(e.key) - 1]
        if (p) radio.tune(p, presets)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const checking = Object.keys(health).length < stations.length

  return (
    <div className="relative min-h-dvh">
      <div className="grain" />
      <audio ref={radio.audioRef} preload="none" playsInline />
      <div className="sr-only" aria-live="polite" role="status">
        {current ? `${current.name}: ${status}` : ''}
      </div>
      <div className="max-w-content relative z-10 mx-auto px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-32 sm:px-6 lg:pt-10">
        <header className="rise relative z-30 mb-8 flex items-center justify-between gap-4">
          <a href="/" className="flex items-center gap-3">
            <img src="/img/artwork.png" alt="" width={44} height={44} className="size-11 rounded-xl" />
            <span className="leading-none">
              <span className="font-display block text-2xl font-bold tracking-tight">KVR</span>
              <span className="text-muted-foreground text-sm">{t('tagline')}</span>
            </span>
          </a>
          <div className="relative flex items-center gap-2 sm:gap-3">
            <span className="font-lcd text-muted-foreground hidden items-center gap-2 rounded-full bg-black/25 px-3 py-1.5 text-xs md:flex">
              {checking ? <LoaderCircle className="size-3 animate-spin" aria-label={t('checking')} /> : <span className="size-1.5 rounded-full bg-[oklch(0.72_0.19_28)]" />}
              {stations.filter((s) => health[s.id]?.ok !== false).length} {t('live')}
            </span>
            <button onClick={() => setCar(true)} aria-label={t('carMode')} className="bg-foreground/10 hover:bg-foreground/15 grid size-11 place-items-center rounded-full transition sm:hidden">
              <Car className="size-5" />
            </button>
          </div>
        </header>

        {!radio.online && (
          <div role="status" className="border-destructive/40 bg-destructive/15 mb-4 flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm">
            <WifiOff className="text-destructive size-5 shrink-0" />
            <span>
              <span className="font-semibold">{t('offlineBanner')}</span>
              <span className="text-muted-foreground block text-xs">{t('offlineHint')}</span>
            </span>
          </div>
        )}

        <div ref={consoleRef}>
          <RadioConsole radio={radio} stations={stations} onCarMode={() => setCar(true)} alarm={alarm} setAlarm={setAlarm} />
        </div>

        <div className="mt-14">
          <ChannelGuide radio={radio} stations={stations} health={health} />
        </div>

        <footer className="text-muted-foreground mt-16 flex flex-col gap-2 border-t border-white/8 pt-6 text-sm sm:flex-row sm:justify-between">
          <p>
            {t('shortcuts')} <kbd className="font-lcd">Space</kbd> {t('space')} · <kbd className="font-lcd">← →</kbd> {t('channel')} ·{' '}
            <kbd className="font-lcd">1–9</kbd> {t('presetKeys')} · <kbd className="font-lcd">R</kbd> {t('record')} · <kbd className="font-lcd">C</kbd> {t('carKey')}
          </p>
          <p className="flex flex-col gap-1 sm:items-end">
            {isAndroid && (
              <button
                className="hover:text-foreground text-left underline underline-offset-4 sm:text-right"
                onClick={async () => {
                  const r = await RadioService.pinWidget().catch(() => ({ supported: false }))
                  if (!r.supported) toast('Add the widget manually', { description: 'Long-press your home screen, tap Widgets, then pick KVR.' })
                }}
              >
                Add home-screen widget
              </button>
            )}
            <span>
            {t('directory')}{' '}
            <a className="hover:text-foreground underline underline-offset-4" href="https://www.radio-browser.info" target="_blank" rel="noreferrer">Radio Browser</a>
            </span>
          </p>
        </footer>
      </div>

      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition duration-300',
          consoleVisible || !current || car ? 'pointer-events-none translate-y-full opacity-0' : 'translate-y-0 opacity-100',
        )}
      >
        {current && (
          <div className="brushed mx-auto flex max-w-2xl items-center gap-3 rounded-2xl border border-white/8 p-2 pr-3 text-[oklch(0.95_0.02_80)]">
            <StationArt station={current} className="size-12 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{current.name}</p>
              <p className="font-lcd text-lcd-dim truncate text-[0.6rem] tracking-widest">
                {status === 'offline' ? 'NO NETWORK' : radio.nowPlaying ? `♪ ${radio.nowPlaying.title}` : status === 'playing' ? 'ON AIR' : status === 'loading' ? 'TUNING…' : status.toUpperCase()}
              </p>
            </div>
            <button onClick={radio.prev} aria-label="Previous channel" className="grid size-11 place-items-center rounded-full hover:bg-white/10">
              <SkipBack className="size-5" />
            </button>
            <button onClick={radio.toggle} aria-label={status === 'playing' ? 'Pause' : 'Play'} className="bg-primary text-primary-foreground grid size-11 place-items-center rounded-full">
              {status === 'loading' ? <LoaderCircle className="size-5 animate-spin" />
                : status === 'playing' ? <Pause className="size-5 fill-current" />
                : <Play className="ml-0.5 size-5 fill-current" />}
            </button>
            <button onClick={radio.next} aria-label="Next channel" className="grid size-11 place-items-center rounded-full hover:bg-white/10">
              <SkipForward className="size-5" />
            </button>
            <button onClick={() => setCar(true)} aria-label="Open car mode" className="grid size-11 place-items-center rounded-full hover:bg-white/10">
              <Car className="size-5" />
            </button>
          </div>
        )}
      </div>

      {car && <CarMode radio={radio} stations={stations} onClose={() => setCar(false)} />}
    </div>
  )
}
