/**
 * Pulls the audio elementary stream (ADTS AAC or MP3) out of MPEG-TS recordings so the saved file
 * plays everywhere as .aac / .mp3 instead of an opaque .ts.
 */
export interface Demuxed { parts: Uint8Array[]; ext: 'aac' | 'mp3'; mime: string }

const PKT = 188

export function demuxTsAudio(chunks: ArrayBuffer[]): Demuxed | null {
  let audioPid = -1
  let pmtPid = -1
  let kind: 'aac' | 'mp3' = 'aac'
  const parts: Uint8Array[] = []

  for (const buf of chunks) {
    const d = new Uint8Array(buf)
    for (let o = 0; o + PKT <= d.length; o += PKT) {
      if (d[o] !== 0x47) { // lost sync: resync to next 0x47
        const next = d.indexOf(0x47, o + 1)
        if (next < 0) break
        o = next - PKT
        continue
      }
      const pusi = !!(d[o + 1] & 0x40)
      const pid = ((d[o + 1] & 0x1f) << 8) | d[o + 2]
      const afc = (d[o + 3] >> 4) & 3
      let p = o + 4
      if (afc & 2) p += 1 + d[o + 4]
      if (!(afc & 1) || p >= o + PKT) continue
      const end = o + PKT

      if (pid === 0 && pusi && pmtPid < 0) { // PAT
        const t = p + 1 + d[p]
        pmtPid = ((d[t + 10] & 0x1f) << 8) | d[t + 11]
      } else if (pid === pmtPid && pusi && audioPid < 0) { // PMT
        const t = p + 1 + d[p]
        const sectionLen = ((d[t + 1] & 0x0f) << 8) | d[t + 2]
        const progInfo = ((d[t + 10] & 0x0f) << 8) | d[t + 11]
        let q = t + 12 + progInfo
        const stop = Math.min(t + 3 + sectionLen - 4, d.length)
        while (q + 5 <= stop) {
          const type = d[q]
          const epid = ((d[q + 1] & 0x1f) << 8) | d[q + 2]
          const esInfo = ((d[q + 3] & 0x0f) << 8) | d[q + 4]
          if (type === 0x0f) { audioPid = epid; kind = 'aac'; break }
          if (type === 0x03 || type === 0x04) { audioPid = epid; kind = 'mp3'; break }
          q += 5 + esInfo
        }
      } else if (pid === audioPid) {
        let s = p
        if (pusi && d[s] === 0 && d[s + 1] === 0 && d[s + 2] === 1) s += 9 + d[s + 8] // skip PES header
        if (s < end) parts.push(d.slice(s, end))
      }
    }
  }
  if (audioPid < 0 || !parts.length) return null
  return kind === 'aac'
    ? { parts, ext: 'aac', mime: 'audio/aac' }
    : { parts, ext: 'mp3', mime: 'audio/mpeg' }
}
