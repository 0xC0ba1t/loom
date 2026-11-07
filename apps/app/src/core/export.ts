import { Image as RNImage, Platform, Share } from 'react-native'

import { bounds, connectorShape, unionBounds } from './geometry'
import { inlineImages, resolveUri } from './imageStore'
import { imageSource } from './library'
import { NOTE_HEX, colors } from './theme'
import type { Board, Item } from './types'
import { cssFilter } from '../components/canvas/ItemView'

export type ExportOptions = {
  scale: 1 | 2 | 3
  background: 'cork' | 'white' | 'transparent'
  format: 'png' | 'jpeg'
  /** Export only these items. */
  ids?: string[]
  padding?: number
}

export const canExportImage = Platform.OS === 'web'

function resolveSrc(item: Item): string | null {
  const s = imageSource(item)
  if (!s) return null
  if (typeof s === 'number') return RNImage.resolveAssetSource(s)?.uri ?? null
  return s.uri
}

const imageCache = new Map<string, Promise<HTMLImageElement>>()
function loadImage(src: string) {
  let p = imageCache.get(src)
  if (!p) {
    p = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new window.Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('An image on this board could not be loaded.'))
      img.src = src
    })
    imageCache.set(src, p)
  }
  return p
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width > maxWidth && line) {
        out.push(line)
        line = word
      } else line = test
    }
    out.push(line)
  }
  return out
}

function drawText(ctx: CanvasRenderingContext2D, item: Item, x: number, y: number, w: number, family: string, size: number, color: string, lh: number) {
  ctx.font = `${item.italic ? 'italic ' : ''}${size}px ${family}`
  ctx.fillStyle = color
  ctx.textBaseline = 'top'
  const lines = wrapText(ctx, item.text ?? '', w)
  const align = item.align ?? 'left'
  ctx.textAlign = align
  const ax = align === 'left' ? x : align === 'center' ? x + w / 2 : x + w
  lines.forEach((l, i) => ctx.fillText(l, ax, y + i * size * lh))
}

async function drawItem(ctx: CanvasRenderingContext2D, item: Item) {
  const cx = item.x + item.w / 2
  const cy = item.y + item.h / 2
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate((item.rotation * Math.PI) / 180)
  ctx.scale(item.flipX ? -1 : 1, item.flipY ? -1 : 1)
  ctx.globalAlpha = item.opacity ?? 1
  const x = -item.w / 2
  const y = -item.h / 2
  const lift = item.shadow ?? (item.kind === 'image' ? 'lifted' : item.kind === 'note' || item.kind === 'swatch' ? 'soft' : 'none')
  const setShadow = () => {
    if (lift === 'none') return
    ctx.shadowColor = 'rgba(20,14,8,0.38)'
    ctx.shadowBlur = lift === 'lifted' ? 14 : 5
    ctx.shadowOffsetY = lift === 'lifted' ? 5 : 2
  }
  const clearShadow = () => {
    ctx.shadowColor = 'transparent'
    ctx.shadowBlur = 0
    ctx.shadowOffsetY = 0
  }
  const stroke = () => {
    if (!item.borderWidth) return
    ctx.lineWidth = item.borderWidth
    ctx.strokeStyle = item.borderColor ?? colors.ink
    ctx.stroke()
  }

  if (item.kind === 'image') {
    const mount = item.mount !== false
    const pad = mount ? 8 : 0
    setShadow()
    ctx.fillStyle = mount ? '#FFFFFF' : 'rgba(0,0,0,0.04)'
    roundRect(ctx, x, y, item.w, item.h, item.radius ?? 0)
    ctx.fill()
    clearShadow()
    const src = item.src?.startsWith('lib:') ? resolveSrc(item) : item.src ? await resolveUri(item.src) : null
    if (src) {
      try {
        const img = await loadImage(src)
        const ix = x + pad
        const iy = y + pad
        const iw = item.w - pad * 2
        const ih = item.h - pad - (mount ? (item.caption ? 34 : 19) : 0)
        ctx.save()
        roundRect(ctx, ix, iy, iw, ih, Math.max(0, (item.radius ?? 0) - pad))
        ctx.clip()
        const f = cssFilter(item.filters)
        if (f) ctx.filter = f
        const r = img.naturalWidth / img.naturalHeight
        const contain = item.fit === 'contain'
        let dw = iw
        let dh = ih
        if (contain ? iw / ih > r : iw / ih < r) dw = dh * r
        else dh = dw / r
        ctx.drawImage(img, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh)
        ctx.restore()
      } catch {
        /* leave the mount empty */
      }
    }
    if (mount && item.caption) {
      ctx.font = '12px Satoshi-Medium, sans-serif'
      ctx.fillStyle = colors.blue
      ctx.textBaseline = 'alphabetic'
      ctx.textAlign = 'left'
      ctx.fillText(item.caption, x + 10, y + item.h - 12)
    }
    roundRect(ctx, x, y, item.w, item.h, item.radius ?? 0)
    stroke()
  } else if (item.kind === 'note') {
    setShadow()
    ctx.fillStyle = item.fill ?? NOTE_HEX[item.color ?? 'butter']
    roundRect(ctx, x, y, item.w, item.h, item.radius ?? 0)
    ctx.fill()
    clearShadow()
    const size = item.fontSize ?? 16
    const lh = item.lineHeight ?? 1.5
    if (item.color === 'paper' && !item.fill) {
      ctx.strokeStyle = 'rgba(185,211,232,0.55)'
      ctx.lineWidth = 1
      for (let ly = y + 36; ly < y + item.h; ly += size * lh) {
        ctx.beginPath()
        ctx.moveTo(x, ly)
        ctx.lineTo(x + item.w, ly)
        ctx.stroke()
      }
    }
    ctx.save()
    roundRect(ctx, x, y, item.w, item.h, item.radius ?? 0)
    ctx.clip()
    drawText(ctx, item, x + 16, y + 22, item.w - 32, item.bold ? 'Satoshi-Bold, sans-serif' : 'Satoshi-Regular, sans-serif', size, item.textColor ?? colors.blue, lh)
    ctx.restore()
    roundRect(ctx, x, y, item.w, item.h, item.radius ?? 0)
    stroke()
  } else if (item.kind === 'text') {
    if (item.fill) {
      ctx.fillStyle = item.fill
      roundRect(ctx, x, y, item.w, item.h, item.radius ?? 0)
      ctx.fill()
    }
    const size = item.fontSize ?? 34
    const pad = item.fill ? 10 : 0
    drawText(ctx, item, x + pad, y + pad, item.w - pad * 2, item.italic ? 'Satoshi-Italic, sans-serif' : item.bold === false ? 'Satoshi-Medium, sans-serif' : 'Satoshi-Black, sans-serif', size, item.textColor ?? colors.walnut, item.lineHeight ?? 1.1)
  } else if (item.kind === 'swatch') {
    setShadow()
    ctx.fillStyle = '#FFFFFF'
    roundRect(ctx, x, y, item.w, item.h, item.radius ?? 0)
    ctx.fill()
    clearShadow()
    const cs = item.colors ?? []
    const sw = (item.w - 16) / Math.max(cs.length, 1)
    cs.forEach((hex, i) => {
      ctx.fillStyle = hex
      ctx.fillRect(x + 8 + i * sw, y + 8, sw, item.h - 16)
    })
    roundRect(ctx, x, y, item.w, item.h, item.radius ?? 0)
    stroke()
  } else if (item.kind === 'link') {
    setShadow()
    ctx.fillStyle = colors.card
    roundRect(ctx, x, y, item.w, item.h, item.radius ?? 4)
    ctx.fill()
    clearShadow()
    ctx.textBaseline = 'alphabetic'
    ctx.textAlign = 'left'
    ctx.font = '12px Satoshi-Medium, sans-serif'
    ctx.fillStyle = colors.muted
    ctx.fillText('Link', x + 14, y + 26)
    ctx.font = '17px Satoshi-Bold, sans-serif'
    ctx.fillStyle = colors.blue
    ctx.fillText((item.text || item.url || '').slice(0, Math.floor(item.w / 9)), x + 14, y + 50)
    ctx.font = '13px Satoshi-Regular, sans-serif'
    ctx.fillStyle = colors.muted
    ctx.fillText((item.caption || item.url || '').slice(0, Math.floor(item.w / 7)), x + 14, y + 72)
    roundRect(ctx, x, y, item.w, item.h, item.radius ?? 4)
    stroke()
  } else if (item.kind === 'frame') {
    ctx.fillStyle = item.fill ?? 'rgba(243,233,218,0.28)'
    roundRect(ctx, x, y, item.w, item.h, item.radius ?? 6)
    ctx.fill()
    ctx.lineWidth = item.borderWidth ?? 2
    ctx.strokeStyle = item.borderColor ?? '#F3E9DA'
    if (item.dash) ctx.setLineDash([8, 6])
    ctx.stroke()
    ctx.setLineDash([])
    ctx.font = '15px Satoshi-Bold, sans-serif'
    ctx.fillStyle = item.textColor ?? colors.walnut
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'
    ctx.fillText(item.text || 'Section', x + 10, y + 10)
  } else if (item.kind === 'shape') {
    setShadow()
    ctx.fillStyle = item.fill ?? '#8A6540'
    if (item.shapeKind === 'ellipse') {
      ctx.beginPath()
      ctx.ellipse(0, 0, item.w / 2, item.h / 2, 0, 0, Math.PI * 2)
    } else roundRect(ctx, x, y, item.w, item.h, item.radius ?? 0)
    ctx.fill()
    clearShadow()
    stroke()
  }

  const pin = item.pin ?? (item.kind === 'image' || item.kind === 'note' || item.kind === 'swatch' || item.kind === 'link')
  if (pin) {
    ctx.globalAlpha = 1
    ctx.shadowColor = 'rgba(20,14,8,0.45)'
    ctx.shadowBlur = 4
    ctx.shadowOffsetX = 2
    ctx.shadowOffsetY = 4
    ctx.fillStyle = colors.pin
    ctx.beginPath()
    ctx.arc(0, y, 9, 0, Math.PI * 2)
    ctx.fill()
    clearShadow()
    ctx.strokeStyle = colors.pinDeep
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.beginPath()
    ctx.arc(-3, y - 3, 2.6, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawConnector(ctx: CanvasRenderingContext2D, c: Item, all: Item[]) {
  const s = connectorShape(c, all)
  if (!s) return
  const w = c.borderWidth ?? 3
  ctx.save()
  ctx.globalAlpha = c.opacity ?? 1
  ctx.strokeStyle = c.borderColor ?? '#2A2118'
  ctx.fillStyle = ctx.strokeStyle
  ctx.lineWidth = w
  ctx.lineCap = 'round'
  if (c.dash) ctx.setLineDash([w * 2.5, w * 2])
  ctx.beginPath()
  ctx.moveTo(s.a.x, s.a.y)
  if (s.control) ctx.quadraticCurveTo(s.control.x, s.control.y, s.b.x, s.b.y)
  else ctx.lineTo(s.b.x, s.b.y)
  ctx.stroke()
  ctx.setLineDash([])
  const head = (tip: { x: number; y: number }, from: { x: number; y: number }) => {
    const a = Math.atan2(tip.y - from.y, tip.x - from.x)
    const len = 10 + w * 2.2
    const half = 5 + w * 1.1
    const bx = tip.x - Math.cos(a) * len
    const by = tip.y - Math.sin(a) * len
    ctx.beginPath()
    ctx.moveTo(tip.x, tip.y)
    ctx.lineTo(bx - Math.sin(a) * half, by + Math.cos(a) * half)
    ctx.lineTo(bx + Math.sin(a) * half, by - Math.cos(a) * half)
    ctx.closePath()
    ctx.fill()
  }
  if (c.arrow === 'end' || c.arrow === 'both') head(s.b, s.control ?? s.a)
  if (c.arrow === 'both') head(s.a, s.control ?? s.b)
  if (c.text) {
    ctx.font = '13px Satoshi-Medium, sans-serif'
    const tw = ctx.measureText(c.text).width + 16
    ctx.fillStyle = colors.card
    roundRect(ctx, s.mid.x - tw / 2, s.mid.y - 12, tw, 24, 4)
    ctx.fill()
    ctx.fillStyle = colors.blue
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(c.text, s.mid.x, s.mid.y)
  }
  ctx.restore()
}

/** Render the board (or some of its items) to an image. Web and desktop only. */
export async function renderBoard(board: Board, opts: ExportOptions): Promise<Blob> {
  if (Platform.OS !== 'web') throw new Error('Picture export is available in the web and desktop apps.')
  const items = board.items.filter((i) => !i.hidden && (!opts.ids || opts.ids.includes(i.id) || (i.kind === 'connector' && opts.ids.includes(i.from ?? '') && opts.ids.includes(i.to ?? ''))))
  const box = unionBounds(items)
  if (!box) throw new Error('There is nothing to export yet.')
  const pad = opts.padding ?? 60
  let scale = opts.scale
  const maxSide = 8192
  while ((box.w + pad * 2) * scale > maxSide || (box.h + pad * 2) * scale > maxSide) scale = (scale - 1 || 0.5) as 1 | 2 | 3
  const w = Math.ceil((box.w + pad * 2) * scale)
  const h = Math.ceil((box.h + pad * 2) * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  await Promise.all(['Satoshi-Regular', 'Satoshi-Medium', 'Satoshi-Bold', 'Satoshi-Black', 'Satoshi-Italic'].map((f) => document.fonts?.load(`16px ${f}`).catch(() => [])))

  if (opts.background !== 'transparent' || opts.format === 'jpeg') {
    ctx.fillStyle = opts.background === 'white' || opts.background === 'transparent' ? '#FFFFFF' : colors.cork
    ctx.fillRect(0, 0, w, h)
    if (opts.background === 'cork') {
      ctx.fillStyle = colors.corkDot
      for (let gy = 7; gy < h; gy += 14 * scale) for (let gx = 7; gx < w; gx += 14 * scale) ctx.fillRect(gx, gy, 1.6 * scale, 1.6 * scale)
    }
  }
  ctx.scale(scale, scale)
  ctx.translate(pad - box.x, pad - box.y)
  // Connectors first, so they tuck under the items they join.
  const all = board.items
  for (const conn of items.filter((i) => i.kind === 'connector')) drawConnector(ctx, conn, all)
  for (const item of items.filter((i) => i.kind !== 'connector')) await drawItem(ctx, item)

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The picture could not be created.'))), opts.format === 'jpeg' ? 'image/jpeg' : 'image/png', 0.92),
  )
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'board'

/** The board as a JSON file: a backup you can import later. */
export async function exportBoardJson(board: Board) {
  const portable = { ...board, rev: undefined, items: await inlineImages(board.items) }
  const text = JSON.stringify({ loom: 1, board: portable }, null, 2)
  if (Platform.OS === 'web') downloadBlob(new Blob([text], { type: 'application/json' }), `${slug(board.name)}.loom.json`)
  else await Share.share({ message: text, title: `${board.name}.loom.json` })
}

export function parseBoardJson(text: string): Board | null {
  try {
    const data = JSON.parse(text) as { loom?: number; board?: Board }
    const b = data.board
    if (!b || !Array.isArray(b.items) || typeof b.name !== 'string') return null
    return b
  } catch {
    return null
  }
}

export { bounds }

/** Save one picture from the board to disk. Web and desktop only. */
export async function downloadItemImage(item: Item) {
  const src = item.src?.startsWith('lib:') ? resolveSrc(item) : item.src ? await resolveUri(item.src) : null
  if (!src || Platform.OS !== 'web') throw new Error('Saving a picture is available in the web and desktop apps.')
  const blob = await (await fetch(src)).blob()
  const ext = blob.type.includes('png') ? 'png' : blob.type.includes('webp') ? 'webp' : 'jpg'
  downloadBlob(blob, `${slug(item.caption || item.alt || 'picture')}.${ext}`)
}
