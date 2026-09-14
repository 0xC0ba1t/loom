import { Platform } from 'react-native'

import type { Item } from './types'

/** Items copied inside Loom. Kept in memory so it works on every platform, and mirrored to the system clipboard on the web. */
let held: Item[] = []
const MARK = 'loom-items:'

export function copyItems(items: Item[]) {
  held = JSON.parse(JSON.stringify(items))
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(MARK + JSON.stringify(held)).catch(() => {})
  }
}

export const heldItems = () => held

/** Items found on the system clipboard text (another tab or window), or null. */
export function parseClipboardText(text: string): Item[] | null {
  if (!text.startsWith(MARK)) return null
  try {
    const list = JSON.parse(text.slice(MARK.length)) as Item[]
    return Array.isArray(list) ? list : null
  } catch {
    return null
  }
}
