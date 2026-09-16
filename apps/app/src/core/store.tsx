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

