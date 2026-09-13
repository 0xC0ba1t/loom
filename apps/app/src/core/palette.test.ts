import { describe, expect, test } from 'bun:test'

import { extractPalette } from './palette'

const solid = (r: number, g: number, b: number, n: number) => Array.from({ length: n }, () => [r, g, b, 255]).flat()

describe('extractPalette', () => {
  test('finds the main colours, most common first', () => {
    const data = [...solid(200, 30, 30, 600), ...solid(30, 30, 200, 300), ...solid(240, 240, 240, 100)]
    const p = extractPalette(data, 3)
    expect(p).toHaveLength(3)
    expect(p[0]).toBe('#C81E1E')
    expect(p).toContain('#1E1EC8')
  })
  test('ignores transparent pixels', () => {
    const data = [...solid(10, 200, 10, 50), ...Array.from({ length: 500 }, () => [255, 0, 0, 0]).flat()]
    expect(extractPalette(data, 2)).toEqual(['#0AC80A'])
  })
  test('a flat picture gives one colour, an empty one none', () => {
    expect(extractPalette(solid(5, 5, 5, 100), 5)).toEqual(['#050505'])
    expect(extractPalette([], 5)).toEqual([])
  })
  test('colours are valid hex', () => {
    const data = Array.from({ length: 400 }, (_, i) => [(i * 7) % 256, (i * 13) % 256, (i * 29) % 256, 255]).flat()
    for (const c of extractPalette(data, 5)) expect(c).toMatch(/^#[0-9A-F]{6}$/)
  })
})
