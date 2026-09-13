import { describe, expect, test } from 'bun:test'

import { align, cloneItems, distribute, expandGroups, gridArrange, groupItems, makeConnector, matchSize, reorder, ungroupItems, withoutItems } from './arrange'
import type { Item } from './types'

const it = (id: string, o: Partial<Item> = {}): Item => ({ id, kind: 'shape', x: 0, y: 0, w: 100, h: 100, rotation: 0, ...o })
const ids = (l: Item[]) => l.map((i) => i.id)

describe('reorder', () => {
  const list = [it('a'), it('b'), it('c'), it('d')]
  test('front and back', () => {
    expect(ids(reorder(list, ['a'], 'front'))).toEqual(['b', 'c', 'd', 'a'])
    expect(ids(reorder(list, ['d'], 'back'))).toEqual(['d', 'a', 'b', 'c'])
  })
  test('forward and backward move one step', () => {
    expect(ids(reorder(list, ['b'], 'forward'))).toEqual(['a', 'c', 'b', 'd'])
    expect(ids(reorder(list, ['c'], 'backward'))).toEqual(['a', 'c', 'b', 'd'])
  })
  test('the top item cannot go further forward', () => {
    expect(ids(reorder(list, ['d'], 'forward'))).toEqual(['a', 'b', 'c', 'd'])
  })
})

describe('align and distribute', () => {
  const list = [it('a', { x: 0, y: 0 }), it('b', { x: 150, y: 40 }), it('c', { x: 500, y: 90 })]
  test('align left moves everything to the left edge', () => {
    const p = align(list, ['a', 'b', 'c'], 'left')
    expect(p.a).toBeUndefined()
    expect(p.b).toEqual({ x: 0, y: 40 })
    expect(p.c).toEqual({ x: 0, y: 90 })
  })
  test('distribute gives equal gaps', () => {
    const p = distribute(list, ['a', 'b', 'c'], 'h')
    // widths 100 each, span 0..600, gap = (600-300)/2 = 150, so b sits at 250
    expect(p.b).toEqual({ x: 250 })
  })
  test('match size copies the first item', () => {
    const p = matchSize([it('a', { w: 10, h: 20 }), it('b')], ['a', 'b'], 'both')
    expect(p.b).toEqual({ w: 10, h: 20 })
  })
  test('grid arranges items without overlap', () => {
    const p = gridArrange([it('a'), it('b', { x: 10 }), it('c', { x: 20 }), it('d', { x: 30 })], ['a', 'b', 'c', 'd'])
    const pos = Object.values(p).map((v) => `${v.x},${v.y}`)
    expect(new Set(pos).size).toBe(4)
  })
})

