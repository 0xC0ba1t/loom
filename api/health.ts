import { dbConfigured } from '../server/db'
import { json, preflight } from '../server/http'

function handler(request: Request) {
  if (request.method === 'OPTIONS') return preflight()
  return json({
    ok: true,
    service: 'loom',
    time: new Date().toISOString(),
    configured: {
      accounts: Boolean(process.env.CLERK_SECRET_KEY),
      database: dbConfigured(),
    },
  })
}

/** Vercel's web-standard handler shape: an object with fetch(Request) => Response. */
export default { fetch: handler }
