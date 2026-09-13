/**
 * Dominant colours of an image, by median cut. Pure: give it RGBA pixel data (a small downscaled copy
 * of the picture is plenty) and get back up to `count` hex colours, most common first, all distinct.
 */
export function extractPalette(data: ArrayLike<number>, count = 5): string[] {
  const px: [number, number, number][] = []
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3]! < 128) continue
    px.push([data[i]!, data[i + 1]!, data[i + 2]!])
  }
  if (!px.length) return []

  type Box = { px: [number, number, number][] }
  const range = (b: Box) => {
    const lo = [255, 255, 255]
    const hi = [0, 0, 0]
    for (const p of b.px) for (let c = 0; c < 3; c++) {
      if (p[c]! < lo[c]!) lo[c] = p[c]!
      if (p[c]! > hi[c]!) hi[c] = p[c]!
    }
    const spans = [hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!]
    const ch = spans.indexOf(Math.max(...spans))
    return { ch, span: spans[ch]! }
  }

  const boxes: Box[] = [{ px }]
  while (boxes.length < count * 2) {
    let bi = -1
    let best = 0
    boxes.forEach((b, i) => {
      if (b.px.length < 2) return
      const { span } = range(b)
      const score = span * Math.sqrt(b.px.length)
      if (score > best) {
        best = score
        bi = i
      }
    })
    if (bi < 0) break
    const b = boxes[bi]!
    const { ch } = range(b)
    b.px.sort((p, q) => p[ch]! - q[ch]!)
    // Split at the value change nearest the middle, so identical colours never end up in two boxes.
    let mid = b.px.length >> 1
    let lo = mid
    let hi = mid
    while (lo > 0 && b.px[lo - 1]![ch] === b.px[lo]![ch]) lo--
    while (hi < b.px.length && b.px[hi]![ch] === b.px[mid]![ch]) hi++
    mid = lo > 0 && (hi >= b.px.length || mid - lo <= hi - mid) ? lo : hi
    if (mid <= 0 || mid >= b.px.length) break
    boxes.splice(bi, 1, { px: b.px.slice(0, mid) }, { px: b.px.slice(mid) })
  }

  const colours = boxes
    .filter((b) => b.px.length)
    .map((b) => {
      const sum = [0, 0, 0]
      for (const p of b.px) for (let c = 0; c < 3; c++) sum[c]! += p[c]!
      return { rgb: sum.map((v) => Math.round(v / b.px.length)) as [number, number, number], n: b.px.length }
    })
    .sort((a, b) => b.n - a.n)

  const dist = (a: number[], b: number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!)
  const out: { rgb: number[]; n: number }[] = []
  for (const c of colours) {
    if (out.every((o) => dist(o.rgb, c.rgb) > 38)) out.push(c)
    if (out.length === count) break
  }
  // Not enough distinct colours (a flat picture): top up with the nearest leftovers.
  for (const c of colours) {
    if (out.length >= Math.min(count, colours.length)) break
    if (!out.includes(c)) out.push(c)
  }
  return out.map((o) => '#' + o.rgb.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase())
}

/** Web and desktop: sample a picture's pixels and extract its palette. */
export async function paletteFromUri(uri: string, count = 5): Promise<string[]> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new window.Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error('Could not read that picture.'))
    el.src = uri
  })
  const size = 56
  const k = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(img.naturalWidth * k))
  canvas.height = Math.max(1, Math.round(img.naturalHeight * k))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return extractPalette(ctx.getImageData(0, 0, canvas.width, canvas.height).data, count)
}
