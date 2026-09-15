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

