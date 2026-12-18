import type { Station } from './stations'
import { load, save } from './useRadio'

export type Health = Record<string, { ok: boolean; t: number }>
const KEY = 'tarangam:health'
const MAX_AGE = 6 * 3600 * 1000

export const loadHealth = (): Health => load<Health>(KEY, {})

async function probe(url: string): Promise<boolean | null> {
  if (!navigator.onLine) return null // offline: say nothing about the station
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 7000)
  try {
    // no-cors: we can't read the response, but a network failure/timeout means it's unreachable
    await fetch(url, { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal })
    return true
  } catch {
    return navigator.onLine ? false : null // a failure while offline says nothing about the station
  } finally {
    clearTimeout(timer)
    ctrl.abort() // stop downloading the live stream body
  }
}

/** Probes stations that have no fresh result, 4 at a time. */
export async function checkStations(stations: Station[], onUpdate: (h: Health) => void, force = false) {
  const health = loadHealth()
  const queue = stations.filter((s) => force || !health[s.id] || Date.now() - health[s.id].t > MAX_AGE)
  let i = 0
  const worker = async () => {
    while (i < queue.length) {
      const s = queue[i++]
      let ok = await probe(s.url)
      if (ok === false && s.backups) for (const b of s.backups) { ok = await probe(b); if (ok !== false) break }
      if (ok === null) return // went offline mid-check: stop, keep earlier results
      health[s.id] = { ok, t: Date.now() }
      save(KEY, health)
      onUpdate({ ...health })
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()])
}
