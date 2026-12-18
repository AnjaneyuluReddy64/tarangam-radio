import { useEffect, useRef } from 'react'
import { LoaderCircle, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import type { Station } from './stations'
import type { Radio } from './useRadio'
import { cn, freq, statusLabel } from './lib'
import { useI18n } from './i18n'
import { Equalizer, SleepTimer, StationArt, fmtTime, useClock } from './parts'

export function CarMode({ radio, stations, onClose }: { radio: Radio; stations: Station[]; onClose: () => void }) {
  const now = useClock()
  const { t } = useI18n()
  const startX = useRef<number | null>(null)
  const { current, status } = radio
  const idx = current ? stations.findIndex((s) => s.id === current.id) : -1
  const presets = radio.favorites.map((id) => stations.find((s) => s.id === id)).filter((s): s is Station => !!s).slice(0, 6)

  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    const request = async () => {
      try { lock = (await navigator.wakeLock?.request('screen')) ?? null } catch { /* ignore */ }
    }
    request()
    const onVis = () => { if (document.visibilityState === 'visible') request() }
    document.addEventListener('visibilitychange', onVis)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      document.body.style.overflow = ''
      lock?.release()
    }
  }, [])

  return (
    <div
      role="dialog"
      aria-modal
      aria-label="Car mode"
      className="bg-background fixed inset-0 z-50 flex flex-col select-none"
      onTouchStart={(e) => { startX.current = e.touches[0].clientX }}
      onTouchEnd={(e) => {
        if (startX.current == null) return
        const dx = e.changedTouches[0].clientX - startX.current
        startX.current = null
        if (Math.abs(dx) > 70) (dx < 0 ? radio.next : radio.prev)()
      }}
    >
      <div className="grain" />
      <header className="relative z-10 flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-2 sm:px-8">
        <span className="font-lcd text-2xl tabular-nums sm:text-3xl">{fmtTime(now)}</span>
        <div className="flex items-center gap-2">
          <SleepTimer radio={radio} />
          <button onClick={onClose} aria-label="Exit car mode" className="grid size-14 place-items-center rounded-full bg-white/8 transition hover:bg-white/15">
            <X className="size-7" />
          </button>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center gap-6 px-5 text-center sm:gap-8">
        <div className="font-lcd text-lcd-dim flex items-center gap-3 text-sm tracking-[0.25em]">
          <Equalizer active={status === 'playing'} />
          <span className={cn(status === 'playing' && 'lcd-glow')}>{statusLabel(status, t)}</span>
          <span>FM {idx >= 0 ? freq(idx, stations.length) : '--.-'}</span>
        </div>
        {current && <StationArt station={current} className="size-24 rounded-2xl text-3xl sm:size-32" />}
        <h2 className="font-display max-w-[90vw] text-5xl leading-[0.95] font-bold tracking-tight text-balance sm:text-7xl">
          {current?.name ?? t('pickChannel')}
        </h2>
        <div className="mt-2 flex items-center gap-6 sm:gap-12">
          <button onClick={radio.prev} aria-label="Previous channel" className="knob grid size-24 place-items-center rounded-full active:scale-95 sm:size-28">
            <SkipBack className="size-10" />
          </button>
          <button
            onClick={radio.toggle}
            aria-label={status === 'playing' ? 'Pause' : 'Play'}
            className="bg-primary text-primary-foreground grid size-32 place-items-center rounded-full shadow-[0_20px_50px_-10px_oklch(0.79_0.15_70/0.7)] active:scale-95 sm:size-40"
          >
            {status === 'loading' ? <LoaderCircle className="size-14 animate-spin" />
              : status === 'playing' ? <Pause className="size-14 fill-current" />
              : <Play className="ml-2 size-14 fill-current" />}
          </button>
          <button onClick={radio.next} aria-label="Next channel" className="knob grid size-24 place-items-center rounded-full active:scale-95 sm:size-28">
            <SkipForward className="size-10" />
          </button>
        </div>
        <p className="text-muted-foreground text-sm">{t('swipe')}</p>
      </main>

      <footer className="relative z-10 flex items-center gap-3 px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8">
        <div className="grid flex-1 grid-cols-3 gap-2 sm:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => {
            const p = presets[i]
            return (
              <button
                key={i}
                disabled={!p}
                onClick={() => p && radio.tune(p, presets)}
                className={cn(
                  'h-16 truncate rounded-2xl border px-3 text-left text-sm font-semibold',
                  p ? 'active:bg-primary/20 border-white/10 bg-white/5' : 'text-muted-foreground/50 border-dashed border-white/10',
                  p && p.id === current?.id && 'border-primary bg-primary/15',
                )}
              >
                <span className="font-lcd text-lcd-dim block text-[0.6rem]">P{i + 1}</span>
                <span className="block truncate">{p?.name ?? '—'}</span>
              </button>
            )
          })}
        </div>
      </footer>
    </div>
  )
}
