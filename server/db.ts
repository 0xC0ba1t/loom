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

export async function listBoards(userId: string): Promise<Board[]> {
  const rows = (await db()`
    select id, name, data, rev, updated_at
    from loom_boards
    where user_id = ${userId}
    order by updated_at desc
  `) as Row[]

  return rows.map((row) => ({
    ...row.data,
    id: row.id,
    name: row.name,
    rev: Number(row.rev),
  }))
}

export async function getBoard(userId: string, id: string): Promise<Board | null> {
  const rows = (await db()`
    select id, name, data, rev, updated_at
    from loom_boards
    where user_id = ${userId} and id = ${id}
    limit 1
  `) as Row[]
  const row = rows[0]
  if (!row) return null
  return { ...row.data, id: row.id, name: row.name, rev: Number(row.rev) }
}

export type SaveResult = { board: Board; conflict?: boolean }

/** Optimistic concurrency: the client sends the revision it started from. */
export async function saveBoard(userId: string, board: Board, baseRev: number): Promise<SaveResult | 'conflict'> {
  const existing = await getBoard(userId, board.id)
  if (existing && Number(existing.rev ?? 0) > baseRev) return 'conflict'

  const nextRev = Number(existing?.rev ?? 0) + 1
  const stored: Board = { ...board, rev: nextRev }

  await db()`
    insert into loom_boards (id, user_id, name, data, rev, created_at, updated_at)
    values (${board.id}, ${userId}, ${board.name}, ${JSON.stringify(stored)}::jsonb, ${nextRev},
            to_timestamp(${board.createdAt} / 1000.0), now())
    on conflict (id) do update set
      name = excluded.name,
      data = excluded.data,
      rev = excluded.rev,
      updated_at = now()
    where loom_boards.user_id = ${userId}
  `

  return { board: stored }
}

export async function deleteBoard(userId: string, id: string) {
  await db()`delete from loom_boards where user_id = ${userId} and id = ${id}`
}
