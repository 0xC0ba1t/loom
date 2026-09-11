import { describe, expect, test } from 'bun:test'

import { emptyHistory, record, redo, undo } from './history'

describe('history', () => {
  test('undo returns the previous state and redo returns it back', () => {
    let h = emptyHistory<number>()
    h = record(h, 1, undefined, 0) // 1 -> 2
    h = record(h, 2, undefined, 5000) // 2 -> 3
    const u = undo(h, 3)!
    expect(u.value).toBe(2)
    const r = redo(u.history, 2)!
    expect(r.value).toBe(3)
  })
  test('a new edit clears redo', () => {
    let h = emptyHistory<number>()
    h = record(h, 1, undefined, 0)
    const u = undo(h, 2)!
    const h2 = record(u.history, 1, undefined, 9000)
    expect(h2.future).toHaveLength(0)
  })
  test('edits with the same key close together merge into one step', () => {
    let h = emptyHistory<number>()
    h = record(h, 1, 'slider', 1000)
    h = record(h, 2, 'slider', 1200)
    h = record(h, 3, 'slider', 1400)
    expect(h.past).toEqual([1])
  })
  test('the same key after a pause starts a new step', () => {
    let h = emptyHistory<number>()
    h = record(h, 1, 'slider', 1000)
    h = record(h, 2, 'slider', 5000)
    expect(h.past).toEqual([1, 2])
  })
  test('history is capped', () => {
    let h = emptyHistory<number>()
    for (let i = 0; i < 150; i++) h = record(h, i, undefined, i * 5000, 100)
    expect(h.past).toHaveLength(100)
    expect(h.past[0]).toBe(50)
  })
  test('nothing to undo or redo', () => {
    expect(undo(emptyHistory<number>(), 1)).toBeNull()
    expect(redo(emptyHistory<number>(), 1)).toBeNull()
  })
})
