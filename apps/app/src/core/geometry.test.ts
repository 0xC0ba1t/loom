import { describe, expect, test } from 'bun:test'

import { bounds, connectorShape, distToConnector, distToSegment, edgePoint, frameContents, hit, normDeg, readingOrder, resizeItem, snapMove, unionBounds } from './geometry'
import type { Item } from './types'

const box = (o: Partial<Item> = {}): Item => ({ id: 'a', kind: 'shape', x: 0, y: 0, w: 100, h: 50, rotation: 0, ...o })

describe('bounds', () => {
  test('unrotated bounds equal the box', () => {
    expect(bounds(box())).toEqual({ x: 0, y: 0, w: 100, h: 50 })
  })
  test('a 90 degree turn swaps width and height around the centre', () => {
    const b = bounds(box({ rotation: 90 }))
    expect(b.w).toBeCloseTo(50)
    expect(b.h).toBeCloseTo(100)
    expect(b.x).toBeCloseTo(25)
    expect(b.y).toBeCloseTo(-25)
  })
  test('union covers every item', () => {
    expect(unionBounds([box(), box({ id: 'b', x: 200, y: 100 })])).toEqual({ x: 0, y: 0, w: 300, h: 150 })
    expect(unionBounds([])).toBeNull()
  })
})

describe('hit', () => {
  test('inside and outside', () => {
    expect(hit(box(), { x: 50, y: 25 })).toBe(true)
    expect(hit(box(), { x: 120, y: 25 })).toBe(false)
  })
  test('respects rotation', () => {
    const wide = box({ w: 200, h: 20, rotation: 90 })
    // after rotating, the item is tall and thin around its centre (100, 10)
    expect(hit(wide, { x: 100, y: 90 })).toBe(true)
    expect(hit(wide, { x: 190, y: 10 })).toBe(false)
  })
})

describe('resizeItem', () => {
  test('dragging the south-east corner keeps the north-west fixed', () => {
    const p = resizeItem(box(), 'se', { x: 200, y: 100 }, false)
    expect(p).toEqual({ x: 0, y: 0, w: 200, h: 100 })
  })
  test('keepAspect holds the ratio', () => {
    const p = resizeItem(box(), 'se', { x: 300, y: 60 }, true)
    expect((p.w as number) / (p.h as number)).toBeCloseTo(2, 1)
  })
  test('cannot shrink below the minimum', () => {
    const p = resizeItem(box(), 'se', { x: 2, y: 2 }, false)
    expect(p.w).toBeGreaterThanOrEqual(24)
    expect(p.h).toBeGreaterThanOrEqual(24)
  })
})

describe('snapMove', () => {
  test('snaps an edge to a nearby edge and reports a guide', () => {
    const r = snapMove({ x: 103, y: 0, w: 50, h: 50 }, [{ x: 0, y: 0, w: 100, h: 50 }], 6)
    expect(r.dx).toBe(-3)
    expect(r.guides.some((g) => g.axis === 'x' && g.at === 100)).toBe(true)
  })
  test('does nothing when far away', () => {
    expect(snapMove({ x: 500, y: 500, w: 10, h: 10 }, [{ x: 0, y: 0, w: 100, h: 50 }], 6)).toEqual({ dx: 0, dy: 0, guides: [] })
  })
})

describe('connectors', () => {
  const left = box({ id: 'l', x: 0, y: 0, w: 100, h: 100 })
  const right = box({ id: 'r', x: 300, y: 0, w: 100, h: 100 })
  test('edge point leaves the box toward the target', () => {
    expect(edgePoint(left, { x: 1000, y: 50 })).toEqual({ x: 100, y: 50 })
  })
  test('connector joins edge to edge', () => {
    const c = box({ id: 'c', kind: 'connector', from: 'l', to: 'r' })
    const s = connectorShape(c, [left, right, c])!
    expect(s.a.x).toBeCloseTo(100)
    expect(s.b.x).toBeCloseTo(300)
    expect(distToConnector({ x: 200, y: 52 }, s)).toBeLessThan(3)
  })
  test('a connector with a missing end has no shape', () => {
    expect(connectorShape(box({ kind: 'connector', from: 'l', to: 'gone' }), [left])).toBeNull()
  })
  test('curved connectors bend away from the straight line', () => {
    const s = connectorShape(box({ kind: 'connector', from: 'l', to: 'r', curve: true }), [left, right])!
    expect(s.control).toBeDefined()
    expect(Math.abs(s.mid.y - 50)).toBeGreaterThan(5)
  })
  test('segment distance', () => {
    expect(distToSegment({ x: 5, y: 5 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(5)
  })
})

describe('frames', () => {
  test('lists the items whose centre is inside, skipping locked ones', () => {
    const frame = box({ id: 'f', kind: 'frame', w: 400, h: 400 })
    const inside = box({ id: 'in', x: 50, y: 50 })
    const outside = box({ id: 'out', x: 500, y: 500 })
    const locked = box({ id: 'lk', x: 60, y: 60, locked: true })
    expect(frameContents(frame, [frame, inside, outside, locked]).map((i) => i.id)).toEqual(['in'])
  })
})

describe('misc', () => {
  test('normDeg wraps into -180..180', () => {
    expect(normDeg(190)).toBe(-170)
    expect(normDeg(-190)).toBe(170)
    expect(normDeg(360)).toBe(0)
  })
  test('reading order goes row by row, left to right', () => {
    const items = [box({ id: 'c', x: 0, y: 200 }), box({ id: 'b', x: 200, y: 0 }), box({ id: 'a', x: 0, y: 0 })]
    expect(readingOrder(items).map((i) => i.id)).toEqual(['a', 'b', 'c'])
  })
})
