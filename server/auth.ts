import { verifyToken } from '@clerk/backend'

export type AuthResult = { userId: string } | { error: string; status: number }

/**
 * Validate the Clerk session token from the Authorization header.
 * The user id always comes from the verified token — never from the request.
 */
export async function authenticate(request: Request): Promise<AuthResult> {
  const secretKey = process.env.CLERK_SECRET_KEY
  if (!secretKey) {
    return { error: 'Accounts are not configured on this backend (CLERK_SECRET_KEY missing).', status: 503 }
  }

  const header = request.headers.get('authorization') ?? request.headers.get('Authorization')
  if (!header?.toLowerCase().startsWith('bearer ')) {
    return { error: 'Sign in to continue.', status: 401 }
  }

  try {
    const payload = await verifyToken(header.slice(7).trim(), { secretKey })
    if (!payload.sub) return { error: 'Invalid session.', status: 401 }
    return { userId: payload.sub }
  } catch {
    return { error: 'Your session expired. Sign in again.', status: 401 }
  }
}
