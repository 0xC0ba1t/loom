import { describe, expect, test } from 'bun:test'

import { sanitize } from '../api/boards/[id]'

const board = (items: unknown[]) => ({ id: 'b1', name: 'Test', items, createdAt: 1, updatedAt: 2, camera: { cx: 0, cy: 0, zoom: 1 } })

describe('sanitize', () => {
  test('rejects a board whose id does not match the URL', () => {
    expect(sanitize(board([]), 'other')).toBeNull()
  })
  test('clamps look-and-feel values and drops unknown keys', () => {
    const out = sanitize(board([{ id: 'i', kind: 'image', x: 0, y: 0, w: 100, h: 100, rotation: 0, opacity: 9, radius: -5, evil: 'x', filters: { blur: 999 } }]), 'b1')!
    const item = out.items[0] as Record<string, unknown>
    expect(item.opacity).toBe(1)
    expect(item.radius).toBe(0)
    expect(item.evil).toBeUndefined()
    expect((item.filters as Record<string, number>).blur).toBe(60)
  })
  test('keeps connector, link and frame fields', () => {
    const out = sanitize(
      board([
        { id: 'c', kind: 'connector', x: 0, y: 0, w: 0, h: 0, rotation: 0, from: 'a', to: 'b', arrow: 'end', dash: true },
        { id: 'l', kind: 'link', x: 0, y: 0, w: 200, h: 100, rotation: 0, url: 'https://example.com' },
        { id: 'f', kind: 'frame', x: 0, y: 0, w: 400, h: 300, rotation: 0, text: 'Section', group: 'g1' },
      ]),
      'b1',
    )!
    expect(out.items.map((i) => i.kind)).toEqual(['connector', 'link', 'frame'])
    expect(out.items[0]).toMatchObject({ from: 'a', to: 'b', arrow: 'end', dash: true })
    expect(out.items[1]).toMatchObject({ url: 'https://example.com' })
  })
  test('turns an unknown kind into a note and caps the item count', () => {
    const out = sanitize(board([{ id: 'x', kind: 'weird', x: 0, y: 0, w: 5, h: 5, rotation: 0 }]), 'b1')!
    expect(out.items[0]!.kind).toBe('note')
    expect(sanitize(board(Array.from({ length: 501 }, (_, n) => ({ id: `i${n}`, kind: 'note' }))), 'b1')).toBeNull()
  })
})
