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

