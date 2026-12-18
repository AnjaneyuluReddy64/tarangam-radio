import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

// Sync = presets, recents and settings, stored on the server under a secret 12-character code.
const KEYS = ['favorites', 'recents', 'autoskip', 'lang', 'theme', 'alarm'] as const
const CODE_KEY = 'tarangam:synccode'
const AT_KEY = 'tarangam:syncedat'
const DIRTY_KEY = 'tarangam:syncdirty'
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const BASE = import.meta.env.VITE_API_BASE ?? ''

export const SYNC_EVENT = 'tarangam:changed'
export const isSyncedKey = (k: string) => (KEYS as readonly string[]).includes(k.replace('tarangam:', ''))

const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const set = (k: string, v: string | null) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch { /* ignore */ } }

export const normalizeCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '')
export const formatCode = (c: string) => c.replace(/(.{4})(?=.)/g, '$1-')

export function newCode() {
  const b = crypto.getRandomValues(new Uint8Array(12))
  return Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join('')
}

function collect() {
  const data: Record<string, unknown> = {}
  for (const k of KEYS) {
    const raw = get(`tarangam:${k}`)
    if (raw != null) { try { data[k] = JSON.parse(raw) } catch { /* skip */ } }
  }
  return data
}

function apply(data: Record<string, unknown>) {
  for (const k of KEYS) if (k in data && data[k] != null) set(`tarangam:${k}`, JSON.stringify(data[k]))
}

async function pull(code: string): Promise<{ data: Record<string, unknown>; updatedAt: number } | null> {
  const r = await fetch(`${BASE}/api/sync/${code}`, { cache: 'no-store' })
  if (r.status === 404) return null
  if (!r.ok || !r.headers.get('content-type')?.includes('json')) throw new Error('sync unavailable')
  return r.json()
}

async function push(code: string): Promise<number> {
  const r = await fetch(`${BASE}/api/sync/${code}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ data: collect() }),
  })
  if (!r.ok || !r.headers.get('content-type')?.includes('json')) throw new Error('sync unavailable')
  const { updatedAt } = (await r.json()) as { updatedAt: number }
  set(AT_KEY, String(updatedAt))
  set(DIRTY_KEY, null)
  return updatedAt
}

export function useSync() {
  const [code, setCodeState] = useState<string | null>(() => get(CODE_KEY))
  const [busy, setBusy] = useState(false)
  const [lastSync, setLastSync] = useState<number | null>(() => Number(get(AT_KEY)) || null)
  const timer = useRef<ReturnType<typeof setTimeout>>()

  const pushNow = useCallback(async (c: string) => {
    setBusy(true)
    try { setLastSync(await push(c)) } finally { setBusy(false) }
  }, [])

  // on launch: pull newer remote data (reload once to apply), or push local edits
  useEffect(() => {
    if (!code) return
    let off = false
    pull(code)
      .then(async (remote) => {
        if (off) return
        const syncedAt = Number(get(AT_KEY)) || 0
        const dirty = get(DIRTY_KEY) === '1'
        if (!remote) { await pushNow(code); return }
        if (remote.updatedAt > syncedAt && !dirty) {
          apply(remote.data)
          set(AT_KEY, String(remote.updatedAt))
          location.reload()
        } else if (dirty) await pushNow(code)
      })
      .catch(() => {})
    return () => { off = true }
  }, [code, pushNow])

  // push shortly after any synced setting changes
  useEffect(() => {
    if (!code) return
    const onChange = () => {
      set(DIRTY_KEY, '1')
      clearTimeout(timer.current)
      timer.current = setTimeout(() => { void pushNow(code).catch(() => {}) }, 3000)
    }
    window.addEventListener(SYNC_EVENT, onChange)
    return () => { window.removeEventListener(SYNC_EVENT, onChange); clearTimeout(timer.current) }
  }, [code, pushNow])

  const create = useCallback(async () => {
    const c = newCode()
    setBusy(true)
    try {
      await push(c)
      set(CODE_KEY, c)
      setCodeState(c)
      return c
    } catch {
      toast.error('Sync needs the online version', { description: 'Could not reach the sync service.' })
      return null
    } finally { setBusy(false) }
  }, [])

  const join = useCallback(async (raw: string) => {
    const c = normalizeCode(raw)
    if (!/^[A-HJ-NP-Z2-9]{12}$/.test(c)) { toast.error('That code looks wrong'); return false }
    setBusy(true)
    try {
      const remote = await pull(c)
      if (!remote) { toast.error('No saved data for that code'); return false }
      apply(remote.data)
      set(AT_KEY, String(remote.updatedAt))
      set(DIRTY_KEY, null)
      set(CODE_KEY, c)
      location.reload()
      return true
    } catch {
      toast.error('Sync needs the online version', { description: 'Could not reach the sync service.' })
      return false
    } finally { setBusy(false) }
  }, [])

  const syncNow = useCallback(async () => {
    if (!code) return
    try {
      const remote = await pull(code)
      const syncedAt = Number(get(AT_KEY)) || 0
      if (remote && remote.updatedAt > syncedAt && get(DIRTY_KEY) !== '1') {
        apply(remote.data)
        set(AT_KEY, String(remote.updatedAt))
        location.reload()
        return
      }
      await pushNow(code)
      toast.success('Synced')
    } catch {
      toast.error('Sync failed', { description: 'Check your connection and try again.' })
    }
  }, [code, pushNow])

  const disconnect = useCallback(() => {
    set(CODE_KEY, null); set(AT_KEY, null); set(DIRTY_KEY, null)
    setCodeState(null); setLastSync(null)
  }, [])

  return { code, busy, lastSync, create, join, syncNow, disconnect }
}
