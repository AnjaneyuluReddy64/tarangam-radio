// Tiny sync store: presets, recents and settings keyed by a secret 12-character code (no accounts).
import { getStore } from '@netlify/blobs'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,PUT,OPTIONS',
  'access-control-allow-headers': 'content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...CORS } })

const strings = (v: unknown, max: number) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length < 80).slice(0, max) : []

export default async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  const code = (new URL(req.url).searchParams.get('code') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (!/^[A-HJ-NP-Z2-9]{12}$/.test(code)) return json({ error: 'bad code' }, 400)
  const store = getStore('sync')

  if (req.method === 'GET') {
    const v = await store.get(code, { type: 'json' })
    return v ? json(v) : json({ error: 'not found' }, 404)
  }
  if (req.method === 'PUT') {
    const text = await req.text()
    if (text.length > 20000) return json({ error: 'too large' }, 413)
    let body: { data?: Record<string, unknown> }
    try { body = JSON.parse(text) } catch { return json({ error: 'bad json' }, 400) }
    const d = body.data ?? {}
    const data = {
      favorites: strings(d.favorites, 50),
      recents: strings(d.recents, 20),
      autoskip: typeof d.autoskip === 'boolean' ? d.autoskip : true,
      lang: d.lang === 'te' ? 'te' : 'en',
      theme: d.theme === 'light' ? 'light' : 'dark',
      alarm: d.alarm && typeof d.alarm === 'object' ? d.alarm : null,
    }
    const updatedAt = Date.now()
    await store.setJSON(code, { data, updatedAt })
    return json({ updatedAt })
  }
  return json({ error: 'method' }, 405)
}
