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

export type Guide = { axis: 'x' | 'y'; at: number; from: number; to: number }

/**
 * Snap a moving box to the edges and centres of other boxes. Returns the correction to add
 * to the move, plus the guide lines to draw. `threshold` is in world units.
 */
export function snapMove(moving: Rect, others: Rect[], threshold: number): { dx: number; dy: number; guides: Guide[] } {
  const mx = [moving.x, moving.x + moving.w / 2, moving.x + moving.w]
  const my = [moving.y, moving.y + moving.h / 2, moving.y + moving.h]
  let bestX: { d: number; at: number; other: Rect } | null = null
  let bestY: { d: number; at: number; other: Rect } | null = null

  for (const o of others) {
    const ox = [o.x, o.x + o.w / 2, o.x + o.w]
    const oy = [o.y, o.y + o.h / 2, o.y + o.h]
    for (const a of mx) for (const b of ox) {
      const d = b - a
      if (Math.abs(d) <= threshold && (!bestX || Math.abs(d) < Math.abs(bestX.d)) ) bestX = { d, at: b, other: o }
    }
    for (const a of my) for (const b of oy) {
      const d = b - a
      if (Math.abs(d) <= threshold && (!bestY || Math.abs(d) < Math.abs(bestY.d))) bestY = { d, at: b, other: o }
    }
  }

  const dx = bestX?.d ?? 0
  const dy = bestY?.d ?? 0
  const m: Rect = { x: moving.x + dx, y: moving.y + dy, w: moving.w, h: moving.h }
  const guides: Guide[] = []
  if (bestX) guides.push({ axis: 'x', at: bestX.at, from: Math.min(m.y, bestX.other.y), to: Math.max(m.y + m.h, bestX.other.y + bestX.other.h) })
  if (bestY) guides.push({ axis: 'y', at: bestY.at, from: Math.min(m.x, bestY.other.x), to: Math.max(m.x + m.w, bestY.other.x + bestY.other.w) })
  return { dx, dy, guides }
}

/* ---------------------------------------------------------------- resize/rotate */

export type HandleId = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'

/** Handle position in the item's unrotated local frame, relative to its centre, as -1 / 0 / 1. */
export const HANDLE_VEC: Record<HandleId, [number, number]> = {
  nw: [-1, -1],
  n: [0, -1],
  ne: [1, -1],
  e: [1, 0],
  se: [1, 1],
  s: [0, 1],
  sw: [-1, 1],
  w: [-1, 0],
}

export const HANDLE_IDS = Object.keys(HANDLE_VEC) as HandleId[]

/**
 * Resize one item by dragging a handle. The opposite handle stays fixed in the world, rotation
 * is respected. `keepAspect` locks the ratio (corner handles only).
 */
export function resizeItem(start: Item, handle: HandleId, world: Pt, keepAspect: boolean, minSize = 24): Partial<Item> {
  const [hx, hy] = HANDLE_VEC[handle]
  const a = rad(start.rotation)
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const c = center(start)

  // Pointer in the item's start-local frame (origin at centre).
  const dx = world.x - c.x
  const dy = world.y - c.y
  const lx = dx * cos + dy * sin
  const ly = -dx * sin + dy * cos

  // Anchor = the opposite handle, in local coords.
  const ax = (-hx * start.w) / 2
  const ay = (-hy * start.h) / 2

  let w = hx === 0 ? start.w : Math.max(minSize, (lx - ax) * hx)
  let h = hy === 0 ? start.h : Math.max(minSize, (ly - ay) * hy)

  if (keepAspect && hx !== 0 && hy !== 0) {
    const ratio = start.w / start.h
    if (w / h > ratio) h = w / ratio
    else w = h * ratio
  }

  // New centre in local coords: anchor + half the new size toward the handle.
  const ncx = hx === 0 ? 0 : ax + (hx * w) / 2
  const ncy = hy === 0 ? 0 : ay + (hy * h) / 2
  const wx = c.x + ncx * cos - ncy * sin
  const wy = c.y + ncx * sin + ncy * cos
  return { x: Math.round(wx - w / 2), y: Math.round(wy - h / 2), w: Math.round(w), h: Math.round(h) }
}

export const normDeg = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180

/* ---------------------------------------------------------------- misc */

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Reading order: rows top to bottom, left to right inside a row. Used by Present. */
export function readingOrder(items: Item[]): Item[] {
  const sorted = items.filter((i) => i.kind !== 'connector').sort((a, b) => a.y - b.y)
  const rows: Item[][] = []
  for (const item of sorted) {
    const row = rows.find((r) => Math.abs(r[0]!.y + r[0]!.h / 2 - (item.y + item.h / 2)) < Math.max(r[0]!.h, item.h) * 0.5)
    if (row) row.push(item)
    else rows.push([item])
  }
  return rows.flatMap((r) => r.sort((a, b) => a.x - b.x))
}

/* ---------------------------------------------------------------- connectors */

export const distToSegment = (p: Pt, a: Pt, b: Pt): number => {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len2 = dx * dx + dy * dy
  const t = len2 === 0 ? 0 : clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / len2, 0, 1)
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** Where the line from an item's centre toward `target` leaves the item's (rotated) box. */
export function edgePoint(item: Item, target: Pt): Pt {
  const c = center(item)
  const a = rad(-item.rotation)
  const dx = target.x - c.x
  const dy = target.y - c.y
  // direction in the item's local frame
  const lx = dx * Math.cos(a) - dy * Math.sin(a)
  const ly = dx * Math.sin(a) + dy * Math.cos(a)
  const sx = lx === 0 ? Infinity : item.w / 2 / Math.abs(lx)
  const sy = ly === 0 ? Infinity : item.h / 2 / Math.abs(ly)
  const s = Math.min(sx, sy)
  if (!Number.isFinite(s)) return c
  const ex = lx * s
  const ey = ly * s
  const b = rad(item.rotation)
  return { x: c.x + ex * Math.cos(b) - ey * Math.sin(b), y: c.y + ex * Math.sin(b) + ey * Math.cos(b) }
}

export type ConnectorShape = { a: Pt; b: Pt; control?: Pt; mid: Pt }

/** Resolve a connector item to its two end points (and a bend for curved ones). Null if an end is gone. */
export function connectorShape(conn: Item, items: Item[]): ConnectorShape | null {
  const from = items.find((i) => i.id === conn.from)
  const to = items.find((i) => i.id === conn.to)
  if (!from || !to || from.hidden || to.hidden) return null
  const a = edgePoint(from, center(to))
  const b = edgePoint(to, center(from))
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  if (!conn.curve) return { a, b, mid }
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  const nx = -(b.y - a.y) / (len || 1)
  const ny = (b.x - a.x) / (len || 1)
  const control = { x: mid.x + nx * len * 0.22, y: mid.y + ny * len * 0.22 }
  return { a, b, control, mid: { x: (a.x + 2 * control.x + b.x) / 4, y: (a.y + 2 * control.y + b.y) / 4 } }
}

/** Distance from a point to a connector's drawn path (curves are sampled). */
export function distToConnector(p: Pt, shape: ConnectorShape): number {
  if (!shape.control) return distToSegment(p, shape.a, shape.b)
  let best = Infinity
  let prev = shape.a
  for (let i = 1; i <= 16; i++) {
    const t = i / 16
    const u = 1 - t
    const q = { x: u * u * shape.a.x + 2 * u * t * shape.control.x + t * t * shape.b.x, y: u * u * shape.a.y + 2 * u * t * shape.control.y + t * t * shape.b.y }
    best = Math.min(best, distToSegment(p, prev, q))
    prev = q
  }
  return best
}

/** Items that live inside a frame (their centre is within it), excluding other frames and connectors. */
export function frameContents(frame: Item, items: Item[]): Item[] {
  return items.filter((i) => i.id !== frame.id && i.kind !== 'frame' && i.kind !== 'connector' && !i.locked && hit({ ...frame, rotation: 0 }, center(i)))
}
