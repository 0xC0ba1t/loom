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

const urlCache = new Map<string, string>()

/** A URL a picture can be shown from, for any kind of `src`. */
export async function resolveUri(src: string): Promise<string | null> {
  if (!isStored(src)) return src
  const cached = urlCache.get(src)
  if (cached) return cached
  const data = await getData(src)
  if (!data) return null
  const url = URL.createObjectURL(await dataToBlob(data))
  urlCache.set(src, url)
  return url
}

/** Hook: the displayable URI for a `src`, or null while it loads. */
export function useResolvedUri(src?: string): string | null {
  const direct = src && !isStored(src) ? src : null
  const [uri, setUri] = useState<string | null>(src && urlCache.get(src) ? urlCache.get(src)! : null)
  useEffect(() => {
    if (!src || !isStored(src)) return
    let live = true
    void resolveUri(src).then((u) => live && setUri(u))
    return () => {
      live = false
    }
  }, [src])
  return direct ?? uri
}

/** Swap `idb:` references for data URIs so the board can leave this browser. */
export async function inlineImages<T extends { src?: string }>(items: T[]): Promise<T[]> {
  return Promise.all(items.map(async (i) => (isStored(i.src) ? { ...i, src: (await getData(i.src)) ?? undefined } : i)))
}

/** Move any large data URIs into IndexedDB (after a pull, import or paste). */
export async function moveToStore<T extends { src?: string }>(items: T[], minLength = 60_000): Promise<T[]> {
  if (!web) return items
  return Promise.all(items.map(async (i) => (i.src?.startsWith('data:') && i.src.length > minLength ? { ...i, src: await putImage(i.src) } : i)))
}
