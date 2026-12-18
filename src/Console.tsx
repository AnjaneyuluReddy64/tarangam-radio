import { useEffect, useRef } from 'react'
import {
  Car, ChevronLeft, ChevronRight, Circle, Heart, RotateCcw, LoaderCircle, Pause, Play, Share2, SkipBack, SkipForward, Square, Volume2, VolumeX, WifiOff,
} from 'lucide-react'
import { toast } from 'sonner'
import type { AlarmState } from './alarm'
import { useI18n } from './i18n'
import type { Station } from './stations'
import type { Radio } from './useRadio'
import { SYSTEM_VOLUME_ONLY, cn, freq, statusLabel } from './lib'
import { AlarmMenu, Equalizer, SleepTimer, StationArt, Switch, fmtTime, useClock } from './parts'

function Dial({ stations, currentId, onTune }: { stations: Station[]; currentId?: string; onTune: (s: Station) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !currentId) return
    const t = el.querySelector<HTMLElement>(`[data-id="${currentId}"]`)
    if (t) el.scrollTo({ left: t.offsetLeft - el.clientWidth / 2 + t.clientWidth / 2, behavior: 'smooth' })
  }, [currentId])

  return (
    <div className="relative mt-6">
      <span
        aria-hidden
        className="pointer-events-none absolute top-0 bottom-0 left-1/2 z-10 w-[2px] -translate-x-1/2 bg-[oklch(0.72_0.19_28)] shadow-[0_0_12px_oklch(0.72_0.19_28)]"
      />
      <div ref={ref} className="dial-scroll flex overflow-x-auto px-[50%] pt-1 pb-1" role="listbox" aria-label="Tuning dial">
        {stations.map((s, i) => {
          const active = s.id === currentId
          return (
            <button
              key={s.id}
              data-id={s.id}
              role="option"
              aria-selected={active}
              onClick={() => onTune(s)}
              title={s.name}
              className="group flex w-14 shrink-0 flex-col items-center gap-1"
            >
              <span className="flex h-7 w-full items-end justify-between px-[3px]">
                {[0, 1, 2, 3, 4].map((k) => (
                  <span
                    key={k}
                    className={cn('bg-lcd-dim/70 w-px', k === 2 ? 'h-7' : 'h-3', k === 2 && active && 'bg-lcd', k === 2 && 'group-hover:bg-lcd')}
                  />
                ))}
              </span>
              <span className={cn('font-lcd text-lcd-dim group-hover:text-lcd text-[0.6rem] tabular-nums transition', active && 'lcd-glow')}>
                {freq(i, stations.length)}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function RadioConsole({
  radio, stations, onCarMode, alarm, setAlarm,
}: { radio: Radio; stations: Station[]; onCarMode: () => void; alarm: AlarmState; setAlarm: (a: AlarmState) => void }) {
  const { t } = useI18n()
  const { current, status, recording, live } = radio
  const behindLabel = `-${Math.floor(live.behind / 60)}:${String(live.behind % 60).padStart(2, '0')}`
  const dragFrom = useRef<number | null>(null)
  const share = async () => {
    if (!current) return
    const url = `${import.meta.env.VITE_SITE_URL ?? location.origin}/?s=${current.id}`
    try {
      if (navigator.share) await navigator.share({ title: current.name, text: `Listen to ${current.name} on KVR`, url })
      else { await navigator.clipboard.writeText(url); toast.success(t('linkCopied')) }
    } catch { /* cancelled */ }
  }
  const idx = current ? stations.findIndex((s) => s.id === current.id) : -1
  const mhz = idx >= 0 ? freq(idx, stations.length) : '--.-'
  const now = useClock()
  const isFav = current ? radio.favorites.includes(current.id) : false
  const presets = radio.favorites.map((id) => stations.find((s) => s.id === id)).filter((s): s is Station => !!s).slice(0, 12)
  const slots = presets.length > 6 ? 12 : 6
  const playIcon =
    status === 'loading' ? <LoaderCircle className="size-7 animate-spin" />
    : status === 'playing' ? <Pause className="size-7 fill-current" />
    : <Play className="ml-1 size-7 fill-current" />

  return (
    <section aria-label="Radio console" className="brushed rise relative grid gap-5 rounded-[1.75rem] border border-white/5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="min-w-0">
        <div className="lcd-panel relative overflow-hidden rounded-2xl p-5 sm:p-6">
          <div className="font-lcd text-lcd-dim flex items-center justify-between gap-3 text-[0.65rem] tracking-[0.2em] sm:text-xs">
            <span className="flex items-center gap-2">
              <span
                className={cn(
                  'size-2 rounded-full',
                  status === 'playing' && 'bg-[oklch(0.72_0.19_28)] shadow-[0_0_10px_oklch(0.72_0.19_28)]',
                  status === 'loading' && 'bg-lcd animate-pulse',
                  (status === 'error' || status === 'offline') && 'bg-destructive',
                  (status === 'idle' || status === 'paused') && 'bg-lcd-dim',
                )}
              />
              <span className={cn(status === 'playing' && 'lcd-glow')}>{statusLabel(status, t)}</span>
            </span>
            {live.behind >= 3 ? (
              <span className="lcd-glow" aria-live="polite">⏪ {behindLabel} · behind live</span>
            ) : (
              <span className="hidden sm:inline">
                {current?.codec && current.codec !== 'UNKNOWN'
                  ? `${current.codec}${current.bitrate ? ` ${current.bitrate}K` : ''}`
                  : current?.hls ? 'HLS STREAM' : 'STEREO'}
              </span>
            )}
            <span>{fmtTime(now)}</span>
          </div>

          <div className="mt-5 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="font-lcd lcd-glow flex items-baseline gap-2 leading-none">
                <span className="text-lcd-dim text-sm">FM</span>
                <span className="text-5xl font-medium tabular-nums sm:text-7xl">{mhz}</span>
                <span className="text-lcd-dim text-sm">MHz</span>
              </div>
              <h2 aria-live="polite" className="font-display mt-4 truncate text-2xl font-bold tracking-tight text-[oklch(0.95_0.05_85)] sm:text-4xl">
                {current?.name ?? t('chooseChannel')}
              </h2>
              <p className="text-lcd-dim mt-1 truncate text-sm">
                {status === 'offline'
                  ? t('offlineHint')
                  : radio.needsTap
                  ? t('tapResume')
                  : radio.nowPlaying
                    ? `♪ ${radio.nowPlaying.artist ? `${radio.nowPlaying.artist} — ` : ''}${radio.nowPlaying.title}`
                    : current
                      ? [current.city, ...current.tags.slice(0, 3)].filter(Boolean).join(' · ') || 'Live Telugu radio'
                      : t('tapToStart')}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-3">
              {status === 'error' || status === 'offline' ? <WifiOff className="text-destructive size-6" /> : <Equalizer active={status === 'playing'} bars={7} />}
              {current && <StationArt station={current} className="size-14 text-lg sm:size-16" />}
            </div>
          </div>

          <Dial stations={stations} currentId={current?.id} onTune={(s) => radio.tune(s, stations)} />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <button
            onClick={() => radio.rewind(15)}
            disabled={!current}
            aria-label="Rewind 15 seconds"
            title={live.canRewind ? 'Back 15 seconds' : 'Rewind is only available on some stations'}
            className={cn('hover:bg-accent relative grid size-10 place-items-center rounded-full transition active:scale-95 disabled:opacity-40', !live.canRewind && 'opacity-50')}
          >
            <RotateCcw className="size-5" />
            <span className="font-lcd absolute text-[0.5rem] font-medium">15</span>
          </button>
          <button onClick={radio.prev} aria-label="Previous channel" className="knob grid size-12 place-items-center rounded-full transition active:scale-95 sm:size-14">
            <SkipBack className="size-5" />
          </button>
          <button
            onClick={radio.toggle}
            aria-label={status === 'playing' ? 'Pause' : 'Play'}
            className="bg-primary text-primary-foreground grid size-16 place-items-center rounded-full shadow-[0_10px_30px_-8px_oklch(0.79_0.15_70/0.7)] transition hover:brightness-110 active:scale-95 sm:size-[4.5rem]"
          >
            {playIcon}
          </button>
          <button onClick={radio.next} aria-label="Next channel" className="knob grid size-12 place-items-center rounded-full transition active:scale-95 sm:size-14">
            <SkipForward className="size-5" />
          </button>
          <button
            onClick={radio.goLive}
            disabled={live.behind < 3}
            aria-label="Back to live"
            title={live.behind >= 3 ? 'Jump back to live' : 'You are listening live'}
            className={cn(
              'font-lcd grid size-10 place-items-center rounded-full text-[0.6rem] font-medium tracking-wider transition active:scale-95',
              live.behind >= 3 ? 'bg-primary text-primary-foreground' : 'text-lcd-dim opacity-60',
            )}
          >
            LIVE
          </button>
          <div className="flex w-full flex-wrap items-center justify-center gap-1">
          <button
            onClick={() => current && radio.toggleFavorite(current.id)}
            disabled={!current}
            aria-pressed={isFav}
            aria-label={isFav ? 'Remove from presets' : 'Save as preset'}
            className="hover:bg-accent grid size-10 place-items-center rounded-full transition disabled:opacity-40"
          >
            <Heart className={cn('size-5', isFav && 'fill-primary text-primary')} />
          </button>
            <button
              onClick={radio.toggleMute}
              aria-label={radio.muted ? 'Unmute' : 'Mute'}
              className="hover:bg-accent grid size-10 place-items-center rounded-full transition"
            >
              {radio.muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
            </button>
            {SYSTEM_VOLUME_ONLY ? (
              // iPhone and iPad ignore the volume a web page sets, so the phone's own buttons control it
              <span className="text-muted-foreground font-lcd px-1 text-[0.65rem] leading-tight">use device<br />volume buttons</span>
            ) : (
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={radio.muted ? 0 : radio.volume}
                onChange={(e) => radio.setVolume(Number(e.target.value))}
                aria-label="Volume"
                className="w-24 accent-[var(--primary)] sm:w-32"
              />
            )}
            <SleepTimer radio={radio} />
            <AlarmMenu alarm={alarm} setAlarm={setAlarm} stations={stations} current={current} />
            <button
              onClick={radio.toggleRecording}
              disabled={!current || status === 'idle'}
              aria-pressed={!!recording}
              aria-label={recording ? t('stopRec') : t('record')}
              className={cn('hover:bg-accent inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm transition disabled:opacity-40', recording && 'text-[oklch(0.72_0.19_28)]')}
            >
              {recording ? <Square className="size-4 fill-current" /> : <Circle className="size-4" />}
              <span className="font-lcd text-xs">
                {recording ? `${Math.floor(recording.seconds / 60)}:${String(recording.seconds % 60).padStart(2, '0')} · ${(recording.bytes / 1048576).toFixed(1)}MB` : t('record')}
              </span>
            </button>
            <button onClick={share} disabled={!current} aria-label={t('share')} className="hover:bg-accent grid size-10 place-items-center rounded-full transition disabled:opacity-40">
              <Share2 className="size-4" />
            </button>
            <button
              onClick={onCarMode}
              className="border-primary/40 text-primary hover:bg-primary hover:text-primary-foreground inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition"
            >
              <Car className="size-4" />
              {t('carMode')}
            </button>
          </div>
        </div>
      </div>

      <aside className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h3 className="font-display text-muted-foreground text-sm font-semibold tracking-[0.18em] uppercase">{t('presets')}</h3>
          <span className="text-muted-foreground text-xs"><kbd className="font-lcd">1–9</kbd> {t('toTune')}</span>
        </div>
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-2">
          {Array.from({ length: slots }).map((_, i) => {
            const p = presets[i]
            const on = p && p.id === current?.id
            return (
              <div
                key={i}
                draggable={!!p}
                onDragStart={() => { dragFrom.current = i }}
                onDragOver={(e) => { if (p) e.preventDefault() }}
                onDrop={() => { if (dragFrom.current != null) radio.moveFavorite(dragFrom.current, i); dragFrom.current = null }}
                className={cn(
                  'group relative flex h-16 flex-col justify-between rounded-xl border p-2 text-left transition',
                  p ? 'hover:border-primary/50 border-white/8 bg-black/20' : 'text-muted-foreground/60 border-dashed border-white/10',
                  on && 'border-primary bg-primary/10',
                )}
              >
                <button disabled={!p} onClick={() => p && radio.tune(p, presets)} className="absolute inset-0 rounded-xl" aria-label={p ? `Play ${p.name}` : `Empty preset ${i + 1}`} />
                <span className="font-lcd text-lcd-dim pointer-events-none relative text-[0.65rem]">P{i + 1}</span>
                <span className="pointer-events-none relative truncate text-xs leading-tight font-semibold">{p ? p.name : t('empty')}</span>
                {p && (
                  <span className="absolute top-1 right-1 flex opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100">
                    <button onClick={() => radio.moveFavorite(i, i - 1)} disabled={i === 0} aria-label="Move earlier" className="relative z-10 grid size-5 place-items-center rounded hover:bg-white/10 disabled:opacity-30"><ChevronLeft className="size-3" /></button>
                    <button onClick={() => radio.moveFavorite(i, i + 1)} disabled={i >= presets.length - 1} aria-label="Move later" className="relative z-10 grid size-5 place-items-center rounded hover:bg-white/10 disabled:opacity-30"><ChevronRight className="size-3" /></button>
                  </span>
                )}
              </div>
            )
          })}
        </div>
        <p className="text-muted-foreground text-xs leading-relaxed">
          {t('presetHelp')}
        </p>
        <label className="mt-auto flex items-center justify-between gap-3 rounded-xl bg-black/20 px-3 py-2.5 text-sm">
          <span>
            {t('autoSkip')}
            <span className="text-muted-foreground block text-xs">{t('autoSkipSub')}</span>
          </span>
          <Switch checked={radio.autoSkip} onChange={radio.setAutoSkip} />
        </label>
      </aside>
    </section>
  )
}
