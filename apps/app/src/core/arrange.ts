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

