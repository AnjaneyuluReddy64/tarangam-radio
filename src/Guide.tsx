import { useEffect, useMemo, useState } from 'react'
import { Heart, Radio as RadioIcon, Search } from 'lucide-react'
import type { Station } from './stations'
import type { Radio } from './useRadio'
import { CATEGORIES, LANGUAGE_LABELS, categorize, cn, isTelugu, languageOf } from './lib'
import { Equalizer, StationArt } from './parts'
import { useI18n } from './i18n'
import type { Health } from './health'

const AKASHVANI_FIRST = ['kadapa', 'anantapur', 'kurnool', 'tirupati']

export function ChannelGuide({ radio, stations, health }: { radio: Radio; stations: Station[]; health: Health }) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState('akashvani')
  const [tab, setTab] = useState('all')
  const [lang, setLang] = useState('all')

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: stations.length }
    for (const s of stations) { const k = categorize(s); c[k] = (c[k] ?? 0) + 1 }
    return c
  }, [stations])

  // languages present in the current category, Telugu first then by number of stations
  const langs = useMemo(() => {
    const c: Record<string, number> = {}
    for (const s of stations) {
      if (cat !== 'all' && categorize(s) !== cat) continue
      const k = languageOf(s)
      c[k] = (c[k] ?? 0) + 1
    }
    return Object.entries(c).sort((a, b) => Number(b[0] === 'telugu') - Number(a[0] === 'telugu') || Number(a[0] === 'other') - Number(b[0] === 'other') || b[1] - a[1])
  }, [stations, cat])

  useEffect(() => { if (lang !== 'all' && !langs.some(([k]) => k === lang)) setLang('all') }, [langs, lang])

  const list = useMemo(() => {
    let l = stations
    const byIds = (ids: string[]) => ids.map((id) => stations.find((s) => s.id === id)).filter((s): s is Station => !!s)
    if (tab === 'presets') l = byIds(radio.favorites)
    if (tab === 'recent') l = byIds(radio.recents)
    if (tab === 'all' && cat !== 'all') l = l.filter((s) => categorize(s) === cat)
    if (tab === 'all' && lang !== 'all') l = l.filter((s) => languageOf(s) === lang)
    const q = query.trim().toLowerCase()
    if (q) l = l.filter((s) => `${s.name} ${s.city} ${s.tags.join(' ')}`.toLowerCase().includes(q))
    if (tab === 'all') {
      const rank = (s: Station) => {
        if (cat !== 'akashvani') return 0
        const i = AKASHVANI_FIRST.findIndex((k) => s.name.toLowerCase().includes(k))
        return i < 0 ? AKASHVANI_FIRST.length : i
      }
      // Telugu first in every section (Akashvani keeps its pinned order inside that), rest stay A-Z
      l = [...l].sort((a, b) => Number(isTelugu(b)) - Number(isTelugu(a)) || rank(a) - rank(b))
    }
    return l
  }, [stations, tab, cat, lang, query, radio.favorites, radio.recents])

  const tabs: [string, string][] = [['all', t('allChannels')], ['presets', `${t('presetsTab')} (${radio.favorites.length})`], ['recent', t('recent')]]

  return (
    <section aria-label="All channels" className="rise [animation-delay:120ms]">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-lcd text-primary text-xs tracking-[0.25em] uppercase">{t('guide')}</p>
          <h2 className="font-display mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            {t('guideA')} <span className="text-muted-foreground">{t('guideB')}</span>
          </h2>
        </div>
        <div className="flex self-center rounded-full bg-black/25 p-1 text-sm md:self-auto">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn('rounded-full px-4 py-1.5 transition', tab === id ? 'bg-primary text-primary-foreground font-semibold' : 'text-muted-foreground hover:text-foreground')}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search')}
            aria-label="Search stations"
            className="border-input placeholder:text-muted-foreground focus:border-primary h-12 w-full rounded-full border bg-black/20 pr-4 pl-11 text-base outline-none"
          />
        </label>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {CATEGORIES.filter((c) => c.id === 'all' || counts[c.id]).map((c) => (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              className={cn(
                'flex shrink-0 items-baseline gap-2 rounded-full border px-4 py-2 text-sm transition',
                cat === c.id ? 'border-primary bg-primary/15 text-foreground' : 'text-muted-foreground hover:text-foreground border-white/10 hover:border-white/25',
              )}
            >
              <span className="font-semibold">{t(c.id as never)}</span>
              <span className="font-lcd text-[0.65rem] opacity-60">{counts[c.id] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'all' && langs.length > 1 && (
        <div className="-mx-1 mt-3 flex items-center gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by language">
          <span className="font-lcd text-muted-foreground shrink-0 text-[0.65rem] tracking-[0.2em] uppercase">Language</span>
          {[['all', stations.length] as [string, number], ...langs].map(([id, n]) => (
            <button
              key={id}
              onClick={() => setLang(id)}
              aria-pressed={lang === id}
              className={cn(
                'flex shrink-0 items-baseline gap-2 rounded-full border px-3 py-1 text-xs transition',
                lang === id ? 'border-primary bg-primary/15 text-foreground' : 'text-muted-foreground hover:text-foreground border-white/10 hover:border-white/25',
              )}
            >
              <span className="font-semibold">{id === 'all' ? 'All' : LANGUAGE_LABELS[id] ?? id}</span>
              <span className="font-lcd text-[0.6rem] opacity-60">{id === 'all' ? langs.reduce((a, [, c]) => a + c, 0) : n}</span>
            </button>
          ))}
        </div>
      )}

      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((s) => {
          const on = s.id === radio.current?.id
          const fav = radio.favorites.includes(s.id)
          const down = health[s.id]?.ok === false
          return (
            <li key={s.id} className="min-w-0">
              <div className={cn('group bg-card/70 relative flex items-center gap-4 rounded-2xl border p-3 pr-2 transition', down && 'opacity-55', on ? 'border-primary/60 bg-primary/10' : 'hover:bg-card border-white/6 hover:border-white/15')}>
                <button onClick={() => radio.tune(s, list)} aria-label={`Play ${s.name}`} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                  <StationArt station={s} className="size-14 shrink-0 text-base" />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-semibold">{s.name}</span>
                      {on && radio.status === 'playing' && <Equalizer active bars={3} className="h-3" />}
                    </span>
                    <span className="text-muted-foreground mt-0.5 block truncate text-xs">
                      {[s.city, ...s.tags.slice(0, 3)].filter(Boolean).join(' · ') || 'Telugu'}
                    </span>
                    <span className="font-lcd text-lcd-dim mt-1 block text-[0.6rem] tracking-wider uppercase">
                      {categorize(s)}{s.bitrate ? ` · ${s.bitrate}kbps` : ''}{s.hls ? ' · HLS' : ''}{down ? ` · ${t('offline')}` : ''}
                    </span>
                  </span>
                </button>
                <button
                  onClick={() => radio.toggleFavorite(s.id)}
                  aria-pressed={fav}
                  aria-label={fav ? `Remove ${s.name} from presets` : `Save ${s.name} as preset`}
                  className="hover:bg-accent grid size-10 shrink-0 place-items-center rounded-full transition"
                >
                  <Heart className={cn('text-muted-foreground size-5', fav && 'fill-primary text-primary')} />
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      {list.length === 0 && (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-white/10 px-6 py-14 text-center">
          <RadioIcon className="text-primary size-8" />
          <p className="font-display mt-3 text-xl font-semibold">
            {tab === 'presets' ? t('noPresets') : tab === 'recent' ? t('noRecent') : t('noMatch')}
          </p>
          <p className="text-muted-foreground mt-1 max-w-sm text-sm">
            {tab === 'presets' ? t('noPresetsP') : tab === 'recent' ? t('noRecentP') : t('noMatchP')}
          </p>
        </div>
      )}
    </section>
  )
}
