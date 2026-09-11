import type { Item, Rect } from './types'

export type Pt = { x: number; y: number }

const rad = (deg: number) => (deg * Math.PI) / 180

export const center = (i: Pick<Item, 'x' | 'y' | 'w' | 'h'>): Pt => ({ x: i.x + i.w / 2, y: i.y + i.h / 2 })

/** World-space corners of an item, clockwise from top-left, after rotation. */
export function corners(i: Item): Pt[] {
  const c = center(i)
  const a = rad(i.rotation)
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  return [
    [-i.w / 2, -i.h / 2],
    [i.w / 2, -i.h / 2],
    [i.w / 2, i.h / 2],
    [-i.w / 2, i.h / 2],
  ].map(([dx, dy]) => ({ x: c.x + dx! * cos - dy! * sin, y: c.y + dx! * sin + dy! * cos }))
}

/** Axis-aligned bounds of one rotated item. */
export function bounds(i: Item): Rect {
  const cs = corners(i)
  const xs = cs.map((p) => p.x)
  const ys = cs.map((p) => p.y)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
}

export function unionBounds(all: Item[]): Rect | null {
  const items = all.filter((i) => i.kind !== 'connector')
  if (!items.length) return null
  const rs = items.map(bounds)
  const x = Math.min(...rs.map((r) => r.x))
  const y = Math.min(...rs.map((r) => r.y))
  return { x, y, w: Math.max(...rs.map((r) => r.x + r.w)) - x, h: Math.max(...rs.map((r) => r.y + r.h)) - y }
}

/** Is world point p inside the (rotated) item? `pad` grows the box in world units. */
export function hit(i: Item, p: Pt, pad = 0): boolean {
  const c = center(i)
  const a = rad(-i.rotation)
  const dx = p.x - c.x
  const dy = p.y - c.y
  const rx = dx * Math.cos(a) - dy * Math.sin(a)
  const ry = dx * Math.sin(a) + dy * Math.cos(a)
  return Math.abs(rx) <= i.w / 2 + pad && Math.abs(ry) <= i.h / 2 + pad
}

export const rectsOverlap = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y

export function normRect(a: Pt, b: Pt): Rect {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }
}

/* ---------------------------------------------------------------- snapping */

