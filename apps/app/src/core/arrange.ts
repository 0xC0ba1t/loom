import { bounds, frameContents, unionBounds } from './geometry'
import { SWATCHES } from './palettes'
import type { Item, NoteColor } from './types'

export type ZOp = 'front' | 'back' | 'forward' | 'backward'
export type AlignOp = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom'

let counter = 0
export const newId = (prefix = 'i') => `${prefix}_${Math.random().toString(36).slice(2, 7)}${(Date.now() + counter++).toString(36).slice(-4)}`

/** Move the chosen items in the stacking order (array order is z-order; later is on top). */
export function reorder(items: Item[], ids: string[], op: ZOp): Item[] {
  const set = new Set(ids)
  const chosen = items.filter((i) => set.has(i.id))
  if (!chosen.length) return items
  if (op === 'front') return [...items.filter((i) => !set.has(i.id)), ...chosen]
  if (op === 'back') return [...chosen, ...items.filter((i) => !set.has(i.id))]
  const next = [...items]
  if (op === 'forward') {
    for (let i = next.length - 2; i >= 0; i--) if (set.has(next[i]!.id) && !set.has(next[i + 1]!.id)) [next[i], next[i + 1]] = [next[i + 1]!, next[i]!]
  } else {
    for (let i = 1; i < next.length; i++) if (set.has(next[i]!.id) && !set.has(next[i - 1]!.id)) [next[i], next[i - 1]] = [next[i - 1]!, next[i]!]
  }
  return next
}

/** Align the chosen items to each other (their shared bounds). Returns position patches. */
export function align(items: Item[], ids: string[], op: AlignOp): Record<string, Partial<Item>> {
  const chosen = items.filter((i) => ids.includes(i.id) && i.kind !== 'connector')
  const box = unionBounds(chosen)
  const patches: Record<string, Partial<Item>> = {}
  if (!box || chosen.length < 2) return patches
  for (const i of chosen) {
    const b = bounds(i)
    const dx = op === 'left' ? box.x - b.x : op === 'right' ? box.x + box.w - (b.x + b.w) : op === 'center' ? box.x + box.w / 2 - (b.x + b.w / 2) : 0
    const dy = op === 'top' ? box.y - b.y : op === 'bottom' ? box.y + box.h - (b.y + b.h) : op === 'middle' ? box.y + box.h / 2 - (b.y + b.h / 2) : 0
    if (dx || dy) patches[i.id] = { x: Math.round(i.x + dx), y: Math.round(i.y + dy) }
  }
  return patches
}

/** Even gaps between the chosen items along one axis. */
export function distribute(items: Item[], ids: string[], axis: 'h' | 'v'): Record<string, Partial<Item>> {
  const chosen = items.filter((i) => ids.includes(i.id) && i.kind !== 'connector').map((i) => ({ i, b: bounds(i) }))
  const patches: Record<string, Partial<Item>> = {}
  if (chosen.length < 3) return patches
  const key = axis === 'h' ? 'x' : 'y'
  const len = axis === 'h' ? 'w' : 'h'
  chosen.sort((a, b) => a.b[key] - b.b[key])
  const start = chosen[0]!.b[key]
  const end = chosen[chosen.length - 1]!.b[key] + chosen[chosen.length - 1]!.b[len]
  const total = chosen.reduce((n, c) => n + c.b[len], 0)
  const gap = (end - start - total) / (chosen.length - 1)
  let cursor = start
  for (const c of chosen) {
    const delta = cursor - c.b[key]
    if (delta) patches[c.i.id] = { [key]: Math.round(c.i[key] + delta) }
    cursor += c.b[len] + gap
  }
  return patches
}

/** Give every chosen item the width and/or height of the first one. */
export function matchSize(items: Item[], ids: string[], what: 'w' | 'h' | 'both'): Record<string, Partial<Item>> {
  const chosen = items.filter((i) => ids.includes(i.id) && i.kind !== 'connector')
  const patches: Record<string, Partial<Item>> = {}
  const first = chosen[0]
  if (!first) return patches
  for (const i of chosen.slice(1)) patches[i.id] = what === 'w' ? { w: first.w } : what === 'h' ? { h: first.h } : { w: first.w, h: first.h }
  return patches
}

/** Lay the chosen items out in a tidy grid starting at their top-left. */
export function gridArrange(items: Item[], ids: string[], gap = 28): Record<string, Partial<Item>> {
  const chosen = items.filter((i) => ids.includes(i.id) && i.kind !== 'connector')
  const patches: Record<string, Partial<Item>> = {}
  const box = unionBounds(chosen)
  if (!box || chosen.length < 2) return patches
  const cols = Math.max(1, Math.round(Math.sqrt(chosen.length * (box.w / Math.max(box.h, 1)))))
  const cellW = Math.max(...chosen.map((i) => i.w))
  const rowH: number[] = []
  chosen.forEach((i, n) => (rowH[Math.floor(n / cols)] = Math.max(rowH[Math.floor(n / cols)] ?? 0, i.h)))
  chosen.forEach((i, n) => {
    const r = Math.floor(n / cols)
    const c = n % cols
    const y = box.y + rowH.slice(0, r).reduce((a, b) => a + b + gap, 0)
    patches[i.id] = { x: Math.round(box.x + c * (cellW + gap) + (cellW - i.w) / 2), y: Math.round(y), rotation: 0 }
  })
  return patches
}

/**
 * Copies of items at an offset, with fresh ids. Connectors are kept only when both ends are copied
 * too (and are re-pointed at the copies). Groups are copied as new groups.
 */
export function cloneItems(items: Item[], offset = 28): Item[] {
  const ids = new Map(items.map((i) => [i.id, newId()]))
  const groups = new Map<string, string>()
  const out: Item[] = []
  for (const i of items) {
    if (i.kind === 'connector' && !(ids.has(i.from ?? '') && ids.has(i.to ?? ''))) continue
    const copy: Item = { ...JSON.parse(JSON.stringify(i)), id: ids.get(i.id)!, x: i.x + offset, y: i.y + offset }
    if (i.kind === 'connector') {
      copy.from = ids.get(i.from!)
      copy.to = ids.get(i.to!)
      copy.x = i.x
      copy.y = i.y
    }
    if (i.group) {
      if (!groups.has(i.group)) groups.set(i.group, newId('g'))
      copy.group = groups.get(i.group)
    }
    out.push(copy)
  }
  return out
}

/** Selecting any member of a group selects the whole group. Frames bring nothing extra here. */
export function expandGroups(items: Item[], ids: string[]): string[] {
  const groups = new Set(items.filter((i) => ids.includes(i.id) && i.group).map((i) => i.group))
  if (!groups.size) return ids
  return [...new Set([...ids, ...items.filter((i) => i.group && groups.has(i.group)).map((i) => i.id)])]
}

export const groupItems = (items: Item[], ids: string[]): Item[] => {
  const g = newId('g')
  const set = new Set(ids.filter((id) => items.find((i) => i.id === id)?.kind !== 'connector'))
  return set.size < 2 ? items : items.map((i) => (set.has(i.id) ? { ...i, group: g } : i))
}

export const ungroupItems = (items: Item[], ids: string[]): Item[] => items.map((i) => (ids.includes(i.id) && i.group ? { ...i, group: undefined } : i))

/** Remove items, and any connector that was attached to one of them. */
export function withoutItems(items: Item[], ids: string[]): Item[] {
  const gone = new Set(ids)
  return items.filter((i) => !gone.has(i.id) && !(i.kind === 'connector' && (gone.has(i.from ?? '') || gone.has(i.to ?? ''))))
}

export function makeConnector(from: string, to: string): Item {
  return { id: newId('c'), kind: 'connector', x: 0, y: 0, w: 0, h: 0, rotation: 0, from, to, arrow: 'end', borderWidth: 3, borderColor: '#2A2118' }
}

export const makeFrame = (at: At, title = 'Section'): Item => ({ id: newId('f'), kind: 'frame', ...place(at, 520, 360), rotation: 0, text: title, fill: 'rgba(243,233,218,0.28)', borderWidth: 2, borderColor: '#F3E9DA', radius: 6 })

export const makeLink = (at: At, url: string): Item => {
  let host = url
  try {
    host = new URL(url).hostname.replace(/^www\./, '')
  } catch {
    /* keep the raw text */
  }
  return { id: newId(), kind: 'link', ...place(at, 280, 110), rotation: 0, url, text: host, caption: url.slice(0, 120) }
}

export { frameContents }

/* ---------------------------------------------------------------- new things */

type At = { x: number; y: number }
const place = (at: At, w: number, h: number) => ({ x: Math.round(at.x - w / 2), y: Math.round(at.y - h / 2), w, h })

export const makeNote = (at: At, color: NoteColor = 'butter'): Item => ({ id: newId(), kind: 'note', ...place(at, 210, 190), rotation: Math.round((Math.random() - 0.5) * 6), color, fontSize: 16, text: '' })

export const makeText = (at: At): Item => ({ id: newId(), kind: 'text', ...place(at, 460, 90), rotation: 0, fontSize: 40, text: 'Heading' })

export const makeShape = (at: At, shapeKind: 'rect' | 'ellipse' = 'rect'): Item => ({ id: newId(), kind: 'shape', ...place(at, 220, shapeKind === 'ellipse' ? 220 : 150), rotation: 0, shapeKind, fill: '#8A6540', radius: shapeKind === 'rect' ? 8 : undefined, shadow: 'none' })

export const makeSwatch = (at: At): Item => ({ id: newId(), kind: 'swatch', ...place(at, 300, 96), rotation: 0, colors: [...(SWATCHES[Math.floor(Math.random() * SWATCHES.length)] ?? SWATCHES[0])] })

export function makeImage(at: At, uri: string, width: number, height: number, maxSide = 380): Item {
  const k = maxSide / Math.max(width, height, 1)
  const w = Math.round(width * k)
  const h = Math.round(height * k)
  return { id: newId(), kind: 'image', ...place(at, w, h), rotation: Math.round((Math.random() - 0.5) * 4), src: uri, alt: 'Picture on the board' }
}
