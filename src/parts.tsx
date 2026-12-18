import { useEffect, useRef, useState } from 'react'
import { AlarmClock, MoonStar } from 'lucide-react'
import { useI18n } from './i18n'
import type { AlarmState } from './alarm'
import type { Station } from './stations'
import type { Radio } from './useRadio'
import { cn } from './lib'

const HUES = [70, 45, 25, 95, 160, 15]

export function StationArt({ station, className }: { station: Station; className?: string }) {
  const [failed, setFailed] = useState(false)
  const hue = HUES[station.name.length % HUES.length]
  const initials = station.name
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

  if (station.favicon && !failed) {
    return (
      <span className={cn('grid place-items-center overflow-hidden rounded-lg bg-[oklch(0.95_0.02_80)]', className)}>
        <img
          src={station.favicon}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="size-full object-contain p-1"
        />
      </span>
    )
  }
  return (
    <span
      aria-hidden
      className={cn('font-display grid place-items-center rounded-lg font-bold tracking-tight', className)}
      style={{
        background: `linear-gradient(140deg, oklch(0.42 0.1 ${hue}), oklch(0.26 0.06 ${hue}))`,
        color: `oklch(0.93 0.07 ${hue})`,
      }}
    >
      {initials || 'FM'}
    </span>
  )
}

export function Equalizer({ active, bars = 5, className }: { active: boolean; bars?: number; className?: string }) {
  return (
    <span aria-hidden className={cn('flex h-6 items-end gap-[3px]', className)}>
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={cn('eq-bar bg-lcd w-[3px] rounded-full', !active && 'opacity-30 [animation-play-state:paused]')}
          style={{ height: '100%', animationDelay: `${(i * 137) % 600}ms`, animationDuration: `${700 + ((i * 211) % 500)}ms` }}
        />
      ))}
    </span>
  )
}

export function useClock() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const t = setInterval(() => setNow(new Date()), 15000)
    return () => clearInterval(t)
  }, [])
  return now
}

export const fmtTime = (d: Date | null) =>
  d ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'

function useCountdown(until: number | null) {
  const [, tick] = useState(0)
  useEffect(() => {
    if (!until) return
    const t = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [until])
  if (!until) return ''
  const s = Math.max(0, Math.round((until - Date.now()) / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function SleepTimer({ radio }: { radio: Radio }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const left = useCountdown(radio.sleepAt)
  const { t } = useI18n()

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false) } }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc, true)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc, true) }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Sleep timer"
        aria-expanded={open}
        className={cn('hover:bg-accent inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm transition', !!radio.sleepAt && 'text-primary')}
      >
        <MoonStar className="size-4" />
        <span className="font-lcd text-xs">{radio.sleepAt ? left : t('sleep')}</span>
      </button>
      {open && (
        <div className="bg-popover text-popover-foreground border-border absolute right-0 z-50 mt-2 min-w-44 rounded-md border p-1 shadow-md">
          <div className="px-2 py-1.5 text-sm font-medium">{t('stopAfter')}</div>
          {[15, 30, 45, 60, 90].map((m) => (
            <button
              key={m}
              onClick={() => { radio.setSleep(m); setOpen(false) }}
              className="hover:bg-accent block w-full rounded-sm px-2 py-1.5 text-left text-sm"
            >
              {m} {t('minutes')}
            </button>
          ))}
          {radio.sleepAt && (
            <>
              <div className="bg-border -mx-1 my-1 h-px" />
              <button
                onClick={() => { radio.setSleep(null); setOpen(false) }}
                className="hover:bg-accent block w-full rounded-sm px-2 py-1.5 text-left text-sm"
              >
                {t('cancelTimer')}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn('inline-flex h-[1.15rem] w-8 shrink-0 items-center rounded-full transition-all', checked ? 'bg-primary' : 'bg-input')}
    >
      <span
        className={cn(
          'pointer-events-none block size-4 rounded-full transition-transform',
          checked ? 'bg-primary-foreground translate-x-[calc(100%-2px)]' : 'bg-foreground translate-x-0',
        )}
      />
    </button>
  )
}

export function AlarmMenu({
  alarm, setAlarm, stations, current,
}: { alarm: AlarmState; setAlarm: (a: AlarmState) => void; stations: Station[]; current: Station | null }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const { t } = useI18n()

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const stationId = alarm.stationId ?? current?.id ?? stations[0]?.id ?? ''
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={t('alarm')}
        aria-expanded={open}
        className={cn('hover:bg-accent inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm transition', alarm.enabled && 'text-primary')}
      >
        <AlarmClock className="size-4" />
        <span className="font-lcd text-xs">{alarm.enabled ? alarm.time : t('alarm')}</span>
      </button>
      {open && (
        <div className="bg-popover text-popover-foreground border-border absolute right-0 z-50 mt-2 w-72 rounded-md border p-3 shadow-md">
          <p className="text-sm font-medium">{t('alarmTitle')}</p>
          <label className="mt-3 flex items-center justify-between gap-3 text-sm">
            {t('alarmAt')}
            <input
              type="time"
              value={alarm.time}
              onChange={(e) => setAlarm({ ...alarm, time: e.target.value, stationId })}
              className="border-input font-lcd rounded-md border bg-black/20 px-2 py-1"
            />
          </label>
          <select
            value={stationId}
            onChange={(e) => setAlarm({ ...alarm, stationId: e.target.value })}
            aria-label="Alarm station"
            className="border-input bg-popover mt-3 w-full rounded-md border px-2 py-1.5 text-sm"
          >
            {stations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <label className="mt-3 flex items-center justify-between text-sm">
            {t('alarmOn')}
            <Switch checked={alarm.enabled} onChange={(v) => setAlarm({ ...alarm, enabled: v, stationId })} />
          </label>
          <p className="text-muted-foreground mt-3 text-xs">{t('alarmNote')}</p>
        </div>
      )}
    </div>
  )
}
