import type { Station } from './stations'
import type { Key } from './i18n'
import { isNativePlayer } from './native'

export const cn = (...v: Array<string | false | null | undefined>) => v.filter(Boolean).join(' ')

export const CATEGORIES = [
  { id: 'all', label: 'All', telugu: 'అన్నీ' },
  { id: 'fm', label: 'FM Radio', telugu: 'ఎఫ్ఎం' },
  { id: 'music', label: 'Music', telugu: 'సంగీతం' },
  { id: 'akashvani', label: 'Akashvani', telugu: 'ఆకాశవాణి' },
  { id: 'devotional', label: 'Devotional', telugu: 'భక్తి' },
  { id: 'education', label: 'Education', telugu: 'విద్య' },
  { id: 'business', label: 'Business & Tech', telugu: 'వ్యాపారం' },
  { id: 'news', label: 'News & Talk', telugu: 'వార్తలు' },
]

export function categorize(s: Station): string {
  const t = `${s.name} ${s.tags.join(' ')}`.toLowerCase()
  if (/education|learning|campus|gyan/.test(t)) return 'education'
  if (/bloomberg|bnn|code radio|coding|business news|finance|al jazeera/.test(t)) return 'business'
  if (/hits|\btop\b|geet radio|tori|raagam|ilayaraja|carnatic|hindustani/.test(t)) return 'music'
  if (/bhakti|devotional|spiritual|bhajan|ttd|svbc|shaiva|sai|temple|hindu/.test(t)) return 'devotional'
  if (/rainbow|\bfm\b|vividh|simhapuri/.test(t) && !/akashvani/.test(t)) return 'fm'
  if (/akashvani|\bair\b/.test(t)) return 'akashvani'
  if (/news|talk/.test(t)) return 'news'
  return 'music'
}

/** Fake FM frequency for a station's slot on the dial. */
export function freq(index: number, total: number): string {
  const n = 88.1 + (20 * index) / Math.max(total, 1)
  return (Math.round(n * 10) / 10).toFixed(1)
}

export function statusLabel(status: string, t: (k: Key) => string): string {
  switch (status) {
    case 'playing': return t('onAir')
    case 'loading': return t('tuning')
    case 'paused': return t('paused')
    case 'error': return t('noSignal')
    case 'offline': return t('noNetwork')
    default: return t('standby')
  }
}

/** Telugu-region stations (AP / Telangana), used to list them first. */
export function isTelugu(s: Station): boolean {
  const t = `${s.name} ${s.tags.join(' ')} ${s.city}`.toLowerCase()
  return /telugu|andhra|telangana|hyderabad|vijayawada|visakha|vizag|nellore|simhapuri|ap 9|tirupati|kadapa|kurnool|anantap|guntur|warangal|nizamabad|kothagudem|markapur/.test(t)
}

export const LANGUAGE_LABELS: Record<string, string> = {
  telugu: 'Telugu', tamil: 'Tamil', hindi: 'Hindi', english: 'English', kannada: 'Kannada', malayalam: 'Malayalam',
  bengali: 'Bengali', marathi: 'Marathi', punjabi: 'Punjabi', urdu: 'Urdu', chinese: 'Chinese', arabic: 'Arabic', other: 'Other',
}

const LANGUAGE_TAGS: Record<string, string> = { bangla: 'bengali', cantonese: 'chinese' }

/** One language per station: from its tags, else Telugu region/script, else city hints. */
export function languageOf(s: Station): string {
  for (const tag of s.tags) {
    const k = LANGUAGE_TAGS[tag] ?? tag
    if (k in LANGUAGE_LABELS && k !== 'other') return k
  }
  if (isTelugu(s) || /[ఀ-౿]/.test(s.name)) return 'telugu'
  if (/karnataka|bengaluru|bangalore/i.test(`${s.city} ${s.name}`)) return 'kannada'
  if (/geet/i.test(s.name)) return 'hindi'
  return 'other'
}

/** iOS ignores audio.volume set from a page (only the hardware buttons change it), so hide the slider there. */
export const SYSTEM_VOLUME_ONLY = !isNativePlayer && /iPhone|iPad|iPod/.test(navigator.userAgent) || (!isNativePlayer && /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
