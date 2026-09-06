import { authenticate } from '../../server/auth'
import { dbConfigured, listBoards } from '../../server/db'
import { fail, json, method, preflight } from '../../server/http'

async function handler(request: Request) {
  if (method(request) === 'OPTIONS') return preflight()

  const auth = await authenticate(request)
  if ('error' in auth) return fail(auth.error, auth.status)

  if (!dbConfigured()) return fail('This backend has no database yet (DATABASE_URL missing).', 503)

  if (method(request) !== 'GET') return fail('Method not allowed.', 405)

  try {
    const boards = await listBoards(auth.userId)
    return json({ boards })
  } catch (error) {
    console.error('[loom] listBoards failed', error)
    return fail('Could not load your boards. The database may not be migrated yet.', 500)
  }
}

/** Vercel's web-standard handler shape: an object with fetch(Request) => Response. */
export default { fetch: handler }
