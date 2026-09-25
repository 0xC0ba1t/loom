'use no memo'
/* eslint-disable react-hooks/refs, react-hooks/set-state-in-effect --
   This file holds gesture and sync state in refs and Reanimated shared values on purpose; the React
   Compiler rules do not model that, so the file opts out of compilation. */

import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { withoutItems } from './arrange'
import { emptyHistory, record, redo as redoHistory, undo as undoHistory, type History } from './history'
import { inlineImages, moveToStore } from './imageStore'
import { KEYS, storage } from './storage'
import { AUTO_EVERY_MS, listVersions, saveVersion, type Version } from './versions'
import type { Board, Camera, Item, SyncStatus } from './types'
import { api, ApiError } from './api'
import { NEW_BOARD_NAME, seedBoards } from './seed'

/* ------------------------------------------------------------------ auth */

export type Session = {
  /** False when no Clerk publishable key is configured: guest-only. */
  enabled: boolean
  loaded: boolean
  signedIn: boolean
  userId: string | null
  name: string | null
  email: string | null
  imageUrl: string | null
  getToken: () => Promise<string | null>
  signOut: () => Promise<void>
}

const SessionContext = createContext<Session | null>(null)

export function useSession(): Session {
  const value = use(SessionContext)
  if (!value) throw new Error('useSession must be used inside <AuthProvider>')
  return value
}

export function GuestSessionProvider({ children }: { children: ReactNode }) {
  const value = useMemo<Session>(
    () => ({
      enabled: false,
      loaded: true,
      signedIn: false,
      userId: null,
      name: null,
      email: null,
      imageUrl: null,
      getToken: async () => null,
      signOut: async () => {},
    }),
    [],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

/** Set inside the Clerk tree so the context shape never changes. */
export function SessionContextBridge({ children, value }: { children: ReactNode; value: Session }) {
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

/* ----------------------------------------------------------------- store */

export type LoomStore = {
  boards: Board[]
  ready: boolean
  sync: SyncStatus
  /** Why the last save or load failed, in plain words. Null when fine. */
  syncError: string | null
  guest: boolean
  activeId: string | null
  setActiveId: (id: string | null) => void
  createBoard: (name?: string, items?: Item[]) => Board
  renameBoard: (id: string, name: string) => void
  duplicateBoard: (id: string) => Board | undefined
  deleteBoard: (id: string) => void
  restoreBoard: (board: Board, index: number) => void
  setCamera: (id: string, camera: Camera) => void
  addItems: (id: string, items: Item[]) => void
  patchItem: (id: string, itemId: string, patch: Partial<Item>) => void
  removeItem: (id: string, itemId: string) => void
  /** Change several items at once. One undo step. `key` merges rapid repeated edits (slider drags) into one step. */
  patchItems: (id: string, patches: Record<string, Partial<Item>>, key?: string) => void
  removeItems: (id: string, itemIds: string[]) => void
  /** Replace the whole item list (reordering, align, paste...). One undo step. */
  update: (id: string, fn: (items: Item[]) => Item[], key?: string) => void
  undo: (id: string) => void
  redo: (id: string) => void
  history: (id: string) => { canUndo: boolean; canRedo: boolean }
  /** Earlier snapshots of a board (automatic every few minutes of editing, or saved by hand). */
  versions: (id: string) => Promise<Version[]>
  saveVersion: (id: string, label?: string) => Promise<boolean>
  restoreVersion: (id: string, version: Version) => void
  /** True while there are edits that have not reached storage or the server yet. */
  hasUnsaved: () => boolean
  retrySync: () => void
}

const StoreContext = createContext<LoomStore | null>(null)

export function useLoom(): LoomStore {
  const value = use(StoreContext)
  if (!value) throw new Error('useLoom must be used inside <LoomProvider>')
  return value
}

export function useBoard(id: string | undefined) {
  const { boards } = useLoom()
  return id ? boards.find((b) => b.id === id) : undefined
}

export function uid(prefix = 'i') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`
}

export function LoomProvider({ children }: { children: ReactNode }) {
  const session = useSession()
  const scope = session.signedIn && session.userId ? session.userId : 'guest'
  const [boards, setBoards] = useState<Board[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [sync, setSync] = useState<SyncStatus>(session.signedIn ? 'idle' : 'local')
  const [syncNonce, setSyncNonce] = useState(0)
  const [syncError, setSyncError] = useState<string | null>(null)
  const failSync = useCallback((e: unknown) => {
    setSyncError(e instanceof Error ? e.message : String(e))
    setSync('error')
  }, [])
  const [historyTick, setHistoryTick] = useState(0)
  const historyRef = useRef<Record<string, History<Item[]>>>({})
  const dirtyRef = useRef(false)
  const snapAtRef = useRef<Record<string, number>>({})
  const syncRef = useRef<SyncStatus>('local')

  const scopeRef = useRef(scope)
  const boardsRef = useRef<Board[]>([])
  const pushedRef = useRef<Record<string, number>>({})
  const pendingDeletesRef = useRef<string[]>([])
  const pulledRef = useRef<string>('')

  boardsRef.current = boards

  /* ----- load the scope (guest device boards, or this account's boards) */
  useEffect(() => {
    let cancelled = false
    scopeRef.current = scope
    pushedRef.current = {}
    setReady(false)

    ;(async () => {
      const stored = await storage.get<Board[]>(KEYS.boards(scope))
      const active = await storage.get<string>(KEYS.active(scope))
      const pending = (await storage.get<string[]>(KEYS.pendingDeletes(scope))) ?? []
      if (cancelled) return
      pendingDeletesRef.current = pending
      const next = stored?.length ? stored : session.signedIn ? [] : seedBoards()
      setBoards(next)
      setActiveId(active && next.some((b) => b.id === active) ? active : (next[0]?.id ?? null))
      setReady(true)
    })()

    return () => {
      cancelled = true
    }
  }, [scope, session.signedIn])

  /* ----- persistence */
  useEffect(() => {
    if (!ready || scopeRef.current !== scope) return
    dirtyRef.current = true
    const timer = setTimeout(() => {
      void Promise.all([storage.set(KEYS.boards(scope), boards), storage.set(KEYS.active(scope), activeId)]).then(() => {
        dirtyRef.current = false
      })
    }, 250)
    return () => clearTimeout(timer)
  }, [boards, activeId, ready, scope])

  useEffect(() => {
    syncRef.current = sync
  }, [sync])

  /* ----- warn before closing the tab with edits that have not been saved yet (web) */
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function' || !('onbeforeunload' in window)) return
    const warn = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current || (session.signedIn && (syncRef.current === 'syncing' || syncRef.current === 'error'))) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [session.signedIn])

  /* ----- pull from the backend when signed in (once per scope / retry) */
  useEffect(() => {
    if (!ready) return
    if (!session.signedIn) {
      setSync('local')
      pulledRef.current = ''
      return
    }
    const pullKey = `${scope}:${syncNonce}`
    if (pulledRef.current === pullKey) return
    pulledRef.current = pullKey
    let cancelled = false
    ;(async () => {
      const token = await session.getToken().catch(() => null)
      if (!token) {
        failSync(new Error('Could not get a sign-in token. Sign out and sign in again.'))
        return
      }
      setSync('syncing')
      try {
        const remote = await api.listBoards(token)
        // Big pictures that came down as data URIs go into local image storage, off the board JSON.
        const pulled = await Promise.all(remote.boards.map(async (b) => ({ ...b, items: await moveToStore(b.items) })))
        if (cancelled) return
        setBoards((prev) => {
          const remoteIds = new Set(pulled.map((b) => b.id))
          const localOnly = prev.filter((b) => !remoteIds.has(b.id) && b.rev === undefined)
          for (const b of pulled) pushedRef.current[b.id] = b.updatedAt
          return [...pulled, ...localOnly]
        })
        setSync('synced')
        setSyncError(null)
      } catch (e) {
        if (!cancelled) failSync(e)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [ready, session.signedIn, session.getToken, syncNonce, scope])

  /* ----- push local edits (debounced) */
  useEffect(() => {
    if (!ready || !session.signedIn) return
    const timer = setTimeout(() => {
      void (async () => {
        const token = await session.getToken().catch(() => null)
        if (!token) {
          failSync(new Error('Could not get a sign-in token. Sign out and sign in again.'))
          return
        }

        for (const id of [...pendingDeletesRef.current]) {
          try {
            await api.deleteBoard(token, id)
            pendingDeletesRef.current = pendingDeletesRef.current.filter((x) => x !== id)
            await storage.set(KEYS.pendingDeletes(scope), pendingDeletesRef.current)
          } catch (e) {
            failSync(e)
          }
        }

        const queue = boardsRef.current.filter((b) => (pushedRef.current[b.id] ?? 0) < b.updatedAt)
        if (!queue.length) {
          if (pendingDeletesRef.current.length === 0) setSync('synced')
          return
        }

        setSync('syncing')
        for (const board of queue) {
          try {
            // Pictures kept in local image storage travel with the board as data URIs.
            const payload = { ...board, items: await inlineImages(board.items) }
            if (JSON.stringify(payload).length > 3_800_000) throw new Error('This board is too large to sync. Remove or shrink some pictures.')
            const saved = await api.saveBoard(token, payload)
            pushedRef.current[board.id] = board.updatedAt
            const rev = saved?.board?.rev
            if (typeof rev !== 'number') throw new Error('The server did not confirm the save.')
            setBoards((prev) => prev.map((b) => (b.id === board.id ? { ...b, rev } : b)))
          } catch (error) {
            if (error instanceof ApiError && error.status === 409) {
              // Someone else edited this board: take the server copy.
              const fresh = await api.listBoards(token).catch(() => null)
              if (fresh) {
                setBoards((prev) =>
                  prev.map((b) => {
                    const theirs = fresh.boards.find((r) => r.id === b.id)
                    if (!theirs) return b
                    pushedRef.current[b.id] = theirs.updatedAt
                    return theirs
                  }),
                )
                continue // adopted the server copy: nothing is wrong any more
              }
            }
            failSync(error)
          }
        }
        setSync((current) => (current === 'error' ? 'error' : 'synced'))
      })()
    }, 900)
    return () => clearTimeout(timer)
  }, [boards, ready, session.signedIn, session.getToken, scope])

  /* ----- mutations */
  const touch = useCallback((id: string, patch: (b: Board) => Board) => {
    setBoards((prev) => prev.map((b) => (b.id === id ? { ...patch(b), updatedAt: Date.now() } : b)))
  }, [])

  const createBoard = useCallback<LoomStore['createBoard']>((name, items) => {
    const board: Board = {
      id: uid('b'),
      name: name?.trim() || NEW_BOARD_NAME,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      items: items ?? [],
      camera: { cx: 0, cy: 0, zoom: 0.8 },
    }
    setBoards((prev) => [board, ...prev])
    setActiveId(board.id)
    return board
  }, [])

  const renameBoard = useCallback<LoomStore['renameBoard']>(
    (id, name) => touch(id, (b) => ({ ...b, name: name.trim() || b.name })),
    [touch],
  )

  const duplicateBoard = useCallback<LoomStore['duplicateBoard']>(
    (id) => {
      const src = boardsRef.current.find((b) => b.id === id)
      if (!src) return undefined
      const copy: Board = {
        ...JSON.parse(JSON.stringify(src)),
        id: uid('b'),
        name: `${src.name} copy`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        rev: undefined,
      }
      setBoards((prev) => {
        const index = prev.findIndex((b) => b.id === id)
        const next = [...prev]
        next.splice(index + 1, 0, copy)
        return next
      })
      return copy
    },
    [],
  )

  const deleteBoard = useCallback<LoomStore['deleteBoard']>((id) => {
    if (!boardsRef.current.some((b) => b.id === id)) return
    if (session.signedIn) {
      pendingDeletesRef.current = [...new Set([...pendingDeletesRef.current, id])]
      void storage.set(KEYS.pendingDeletes(scope), pendingDeletesRef.current)
    }
    setBoards((prev) => {
      const next = prev.filter((b) => b.id !== id)
      setActiveId((current) => (current === id ? (next[0]?.id ?? null) : current))
      return next
    })
  }, [scope, session.signedIn])

  const restoreBoard = useCallback<LoomStore['restoreBoard']>((board, index) => {
    setBoards((prev) => {
      if (prev.some((b) => b.id === board.id)) return prev
      const next = [...prev]
      next.splice(Math.min(index, next.length), 0, { ...board, updatedAt: Date.now() })
      return next
    })
    setActiveId(board.id)
  }, [])

  /** Camera moves never dirty a board for sync — only the view changed. */
  const setCamera = useCallback<LoomStore['setCamera']>((id, camera) => {
    setBoards((prev) => prev.map((b) => (b.id === id ? { ...b, camera } : b)))
  }, [])

  const update = useCallback<LoomStore['update']>(
    (id, fn, key) => {
      const board = boardsRef.current.find((b) => b.id === id)
      if (!board) return
      const next = fn(board.items)
      if (next === board.items) return
      const now = Date.now()
      // An automatic snapshot of the state before this edit, at most one every few minutes.
      if (now - (snapAtRef.current[id] ?? 0) > AUTO_EVERY_MS && board.items.length) {
        snapAtRef.current[id] = now
        void saveVersion(scopeRef.current, id, board.items)
      }
      historyRef.current[id] = record(historyRef.current[id] ?? emptyHistory<Item[]>(), board.items, key, now)
      // Keep the ref current immediately so two edits in one tick both apply.
      boardsRef.current = boardsRef.current.map((b) => (b.id === id ? { ...b, items: next, updatedAt: now } : b))
      touch(id, (b) => ({ ...b, items: next }))
      setHistoryTick((n) => n + 1)
    },
    [touch],
  )

  const stepHistory = useCallback(
    (id: string, dir: 'undo' | 'redo') => {
      const board = boardsRef.current.find((b) => b.id === id)
      const h = historyRef.current[id]
      if (!board || !h) return
      const r = (dir === 'undo' ? undoHistory : redoHistory)(h, board.items)
      if (!r) return
      historyRef.current[id] = r.history
      boardsRef.current = boardsRef.current.map((b) => (b.id === id ? { ...b, items: r.value, updatedAt: Date.now() } : b))
      touch(id, (b) => ({ ...b, items: r.value }))
      setHistoryTick((n) => n + 1)
    },
    [touch],
  )

  const undo = useCallback<LoomStore['undo']>((id) => stepHistory(id, 'undo'), [stepHistory])
  const redo = useCallback<LoomStore['redo']>((id) => stepHistory(id, 'redo'), [stepHistory])
  const history = useCallback<LoomStore['history']>(
    (id) => ({ canUndo: (historyRef.current[id]?.past.length ?? 0) > 0, canRedo: (historyRef.current[id]?.future.length ?? 0) > 0 }),
    // historyTick makes consumers re-read after every edit
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [historyTick],
  )

  const versions = useCallback<LoomStore['versions']>((id) => listVersions(scopeRef.current, id), [])
  const saveVersionNow = useCallback<LoomStore['saveVersion']>(
    (id, label) => {
      const board = boardsRef.current.find((b) => b.id === id)
      return board ? saveVersion(scopeRef.current, id, board.items, label) : Promise.resolve(false)
    },
    [],
  )

  const addItems = useCallback<LoomStore['addItems']>((id, items) => update(id, (list) => [...list, ...items]), [update])

  const patchItems = useCallback<LoomStore['patchItems']>(
    (id, patches, key) =>
      update(id, (list) => list.map((item) => (patches[item.id] ? { ...item, ...patches[item.id] } : item)), key),
    [update],
  )

  const patchItem = useCallback<LoomStore['patchItem']>(
    (id, itemId, patch) => patchItems(id, { [itemId]: patch }),
    [patchItems],
  )

  const removeItems = useCallback<LoomStore['removeItems']>(
    (id, itemIds) => {
      update(id, (list) => withoutItems(list, itemIds))
    },
    [update],
  )

  const removeItem = useCallback<LoomStore['removeItem']>((id, itemId) => removeItems(id, [itemId]), [removeItems])

  const restoreVersion = useCallback<LoomStore['restoreVersion']>(
    (id, version) => {
      const board = boardsRef.current.find((b) => b.id === id)
      // Keep what is there now as a snapshot, so a restore can itself be undone from the history.
      if (board) void saveVersion(scopeRef.current, id, board.items, 'Before restoring')
      update(id, () => version.items.map((i) => ({ ...i })))
    },
    [update],
  )

  const hasUnsaved = useCallback(() => dirtyRef.current || (!!session.signedIn && (syncRef.current === 'syncing' || syncRef.current === 'error')), [session.signedIn])

  const retrySync = useCallback(() => {
    pushedRef.current = {}
    setSyncNonce((n) => n + 1)
  }, [])

  const value = useMemo<LoomStore>(
    () => ({
      boards,
      ready,
      sync,
      syncError,
      guest: !session.signedIn,
      activeId,
      setActiveId,
      createBoard,
      renameBoard,
      duplicateBoard,
      deleteBoard,
      restoreBoard,
      setCamera,
      addItems,
      patchItem,
      removeItem,
      patchItems,
      removeItems,
      update,
      undo,
      redo,
      history,
      versions,
      saveVersion: saveVersionNow,
      restoreVersion,
      hasUnsaved,
      retrySync,
    }),
    [
      boards,
      ready,
      sync,
      syncError,
      session.signedIn,
      activeId,
      createBoard,
      renameBoard,
      duplicateBoard,
      deleteBoard,
      restoreBoard,
      setCamera,
      addItems,
      patchItem,
      removeItem,
      patchItems,
      removeItems,
      update,
      undo,
      redo,
      history,
      versions,
      saveVersionNow,
      restoreVersion,
      hasUnsaved,
      retrySync,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
