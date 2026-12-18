// Pulls live Telugu stations from the Radio Browser directory so the list
// can grow without a redeploy. The client merges these with its built-in list.
const MIRRORS = ['https://de1.api.radio-browser.info', 'https://at1.api.radio-browser.info', 'https://nl1.api.radio-browser.info']

interface RB {
  stationuuid: string
  name: string
  url_resolved: string
  favicon: string
  tags: string
  codec: string
  bitrate: number
  hls: number
  state: string
  votes: number
  lastcheckok: number
}

export default async () => {
  for (const base of MIRRORS) {
    try {
      const res = await fetch(
        `${base}/json/stations/search?language=telugu&hidebroken=true&order=votes&reverse=true&limit=200`,
        { headers: { 'User-Agent': 'tarangam-radio/1.0' } },
      )
      if (!res.ok) continue
      const raw = (await res.json()) as RB[]
      const stations = raw
        .filter((s) => s.lastcheckok === 1 && s.url_resolved?.startsWith('https://'))
        .map((s) => ({
          id: s.stationuuid,
          name: s.name.trim(),
          url: s.url_resolved,
          favicon: s.favicon?.startsWith('https://') ? s.favicon : '',
          tags: s.tags ? s.tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 6) : [],
          codec: s.codec || 'UNKNOWN',
          bitrate: s.bitrate || 0,
          hls: !!s.hls || /\.m3u8(\?|$)/.test(s.url_resolved),
          city: s.state || '',
          votes: s.votes || 0,
        }))
      return new Response(JSON.stringify({ stations }), {
        headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' },
      })
    } catch { /* try next mirror */ }
  }
  return new Response(JSON.stringify({ stations: [] }), { status: 502, headers: { 'content-type': 'application/json' } })
}
