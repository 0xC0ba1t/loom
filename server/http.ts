/**
 * Small HTTP helpers shared by the Vercel functions.
 *
 * Auth is a Bearer token, never a cookie, so a wildcard CORS origin is safe:
 * browsers do not attach credentials automatically. No app domain is
 * hardcoded here — the app's own API_ORIGIN constant decides where calls go.
 */

export const corsHeaders: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'access-control-allow-headers': 'authorization, content-type',
  'access-control-max-age': '86400',
}

export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...corsHeaders },
  })
}

export function fail(message: string, status = 400) {
  return json({ error: message }, status)
}

export function preflight() {
  return new Response(null, { status: 204, headers: corsHeaders })
}

export async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T
  } catch {
    return null
  }
}

export function method(request: Request) {
  return request.method.toUpperCase()
}

/** Last path segment, e.g. /api/boards/b_123 -> b_123 */
export function lastSegment(request: Request) {
  const segments = new URL(request.url).pathname.split('/').filter(Boolean)
  return decodeURIComponent(segments[segments.length - 1] ?? '')
}
