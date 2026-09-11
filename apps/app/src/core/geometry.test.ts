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

