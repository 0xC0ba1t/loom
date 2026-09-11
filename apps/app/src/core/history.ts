/** Undo/redo as plain data. The store keeps one of these per board. */
export type History<T> = { past: T[]; future: T[]; lastKey?: string; lastAt?: number }

export const emptyHistory = <T,>(): History<T> => ({ past: [], future: [] })

/**
 * Record that `current` is about to change. If the previous change had the same `key` less than
 * `mergeMs` ago, the new change joins it (one undo step) instead of adding another.
 */
export function record<T>(h: History<T>, current: T, key: string | undefined, now: number, limit = 100, mergeMs = 900): History<T> {
  const merge = key !== undefined && h.lastKey === key && now - (h.lastAt ?? 0) < mergeMs
  const past = merge ? h.past : [...h.past, current].slice(-limit)
  return { past, future: [], lastKey: key, lastAt: now }
}

export function undo<T>(h: History<T>, current: T): { history: History<T>; value: T } | null {
  if (!h.past.length) return null
  const value = h.past[h.past.length - 1]!
  return { value, history: { past: h.past.slice(0, -1), future: [...h.future, current] } }
}

export function redo<T>(h: History<T>, current: T): { history: History<T>; value: T } | null {
  if (!h.future.length) return null
  const value = h.future[h.future.length - 1]!
  return { value, history: { past: [...h.past, current], future: h.future.slice(0, -1) } }
}
