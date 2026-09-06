import { neon } from '@neondatabase/serverless'

import type { Board } from './types'

/**
 * Postgres over HTTP (Neon serverless driver). Works on Vercel's Node runtime
 * without connection pooling. Set DATABASE_URL from the Vercel Postgres /
 * Neon integration, then run server/schema.sql once.
 */

let client: ReturnType<typeof neon> | null = null

export function db() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set.')
  if (!client) client = neon(url)
  return client
}

export function dbConfigured() {
  return Boolean(process.env.DATABASE_URL)
}

type Row = {
  id: string
  name: string
  data: Board
  rev: number
  updated_at: string
}

