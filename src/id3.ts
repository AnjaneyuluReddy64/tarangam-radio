// Minimal ID3v2 text-frame reader for HLS timed metadata (song title / artist).
function decode(bytes: Uint8Array): string {
  if (!bytes.length) return ''
  const enc = bytes[0]
  const body = bytes.subarray(1)
  try {
    if (enc === 1 || enc === 2) return new TextDecoder(enc === 1 ? 'utf-16' : 'utf-16be').decode(body).replace(/\0/g, '').trim()
    return new TextDecoder(enc === 3 ? 'utf-8' : 'iso-8859-1').decode(body).replace(/\0/g, '').trim()
  } catch {
    return ''
  }
}

export function parseId3(data: Uint8Array): { title?: string; artist?: string } {
  const out: { title?: string; artist?: string } = {}
  if (data.length < 10 || data[0] !== 0x49 || data[1] !== 0x44 || data[2] !== 0x33) return out
  const tagSize = ((data[6] & 0x7f) << 21) | ((data[7] & 0x7f) << 14) | ((data[8] & 0x7f) << 7) | (data[9] & 0x7f)
  const end = Math.min(data.length, 10 + tagSize)
  let i = 10
  while (i + 10 <= end) {
    const id = String.fromCharCode(data[i], data[i + 1], data[i + 2], data[i + 3])
    const size = (data[i + 4] << 24) | (data[i + 5] << 16) | (data[i + 6] << 8) | data[i + 7]
    if (!/^[A-Z0-9]{4}$/.test(id) || size <= 0) break
    const frame = data.subarray(i + 10, i + 10 + size)
    if (id === 'TIT2') out.title = decode(frame)
    else if (id === 'TPE1') out.artist = decode(frame)
    i += 10 + size
  }
  return out
}
