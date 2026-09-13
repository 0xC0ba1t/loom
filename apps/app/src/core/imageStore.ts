import { useEffect, useState } from 'react'
import { Platform } from 'react-native'

/**
 * Pictures on the web live in IndexedDB, not inside the board's JSON, so big boards do not run into
 * the ~5 MB localStorage limit. A board item refers to one as `idb:<hash>`. On Android the picker
 * already copies photos into the app's file storage, so nothing changes there.
 *
 * When a board is synced or backed up, `idb:` references are swapped for data URIs (`inlineImages`)
 * so the picture travels with it.
 */

const DB = 'loom-images'
const STORE = 'images'
const web = Platform.OS === 'web' && typeof indexedDB !== 'undefined'

export const isStored = (src?: string): src is string => !!src && src.startsWith('idb:')

let dbp: Promise<IDBDatabase> | null = null
function open(): Promise<IDBDatabase> {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(STORE)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }
  return dbp
}

