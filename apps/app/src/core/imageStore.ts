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

const tx = async <T,>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const db = await open()
  return new Promise((resolve, reject) => {
    const req = run(db.transaction(STORE, mode).objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function hash(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text)
  const digest = await crypto.subtle.digest('SHA-1', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 20)
}

const dataToBlob = async (dataUri: string) => (await fetch(dataUri)).blob()

/** Store a data URI and return its `idb:` reference. Falls back to the data URI if storage is unavailable. */
export async function putImage(dataUri: string): Promise<string> {
  if (!web || !dataUri.startsWith('data:')) return dataUri
  try {
    const id = await hash(dataUri)
    await tx('readwrite', (s) => s.put(dataUri, id))
    return `idb:${id}`
  } catch {
    return dataUri
  }
}
async function getData(src: string): Promise<string | null> {
  try {
    return ((await tx('readonly', (s) => s.get(src.slice(4)))) as string | undefined) ?? null
  } catch {
    return null
  }
}

