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

