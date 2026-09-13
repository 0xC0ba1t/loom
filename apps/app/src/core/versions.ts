import { KEYS, storage } from './storage'
import type { Item } from './types'

export type Version = { id: string; at: number; label?: string; count: number; items: Item[] }

const MAX = 25
const MAX_BYTES = 1_500_000
export const AUTO_EVERY_MS = 5 * 60 * 1000

const key = (scope: string, boardId: string) => `${KEYS.versionsPrefix}${scope}.${boardId}`

export async function listVersions(scope: string, boardId: string): Promise<Version[]> {
  return (await storage.get<Version[]>(key(scope, boardId))) ?? []
}

/** Keep a snapshot of a board's items. Skips silently if it would be too big to store. */
export async function saveVersion(scope: string, boardId: string, items: Item[], label?: string): Promise<boolean> {
  if (JSON.stringify(items).length > MAX_BYTES) return false
  const list = await listVersions(scope, boardId)
  const v: Version = { id: `v_${Date.now().toString(36)}`, at: Date.now(), label, count: items.length, items }
  await storage.set(key(scope, boardId), [v, ...list].slice(0, MAX))
  return true
}

export async function deleteVersions(scope: string, boardId: string) {
  await storage.remove(key(scope, boardId))
}
