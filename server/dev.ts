/**
 * Local API for development: `bun run api` serves the same handlers Vercel runs, on
 * http://localhost:3001. Point the app at it with EXPO_PUBLIC_API_ORIGIN=http://localhost:3001
 * (use your computer's LAN address instead of localhost when testing on a phone).
 *
 * Reads CLERK_SECRET_KEY, DATABASE_URL and AI_* from the environment (bun loads ./.env).
 */
import boardById from '../api/boards/[id]'
import boards from '../api/boards/index'
import health from '../api/health'
import { corsHeaders } from './http'

const port = Number(process.env.PORT ?? 3001)

Bun.serve({
  port,
  hostname: '0.0.0.0',
  async fetch(request) {
    const { pathname } = new URL(request.url)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders })
    if (pathname === '/api/health') return health.fetch(request)
    if (pathname === '/api/boards') return boards.fetch(request)
    if (pathname.startsWith('/api/boards/')) return boardById.fetch(request)
    return new Response(JSON.stringify({ error: 'Not found.' }), {
      status: 404,
      headers: { 'content-type': 'application/json', ...corsHeaders },
    })
  },
})

console.log(`Loom API on http://localhost:${port}/api/health`)
