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

