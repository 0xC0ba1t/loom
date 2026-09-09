/**
 * Environment and brand constants.
 *
 * The backend origin lives here and nowhere else. Point
 * `EXPO_PUBLIC_API_ORIGIN` at a different deployment (or a local
 * `vercel dev`) and every request follows — no domains are hardcoded in
 * screens, stores or the agent client.
 */

const rawOrigin = process.env.EXPO_PUBLIC_API_ORIGIN?.trim().replace(/\/+$/, '')

/**
 * The web build is served by the same Vercel project as the API, so in a browser the default is
 * the page's own origin. Android, iOS and the desktop app are not served from the API, so they
 * need EXPO_PUBLIC_API_ORIGIN set at build time; without it requests fail with a clear message.
 */
const sameOrigin =
  typeof window !== 'undefined' && window.location?.protocol.startsWith('http') && !/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)
    ? window.location.origin
    : ''

export const API_ORIGIN: string = rawOrigin || sameOrigin
export const API_CONFIGURED = API_ORIGIN.length > 0

/** Every API path is built from this, e.g. `${API}/boards`. */
export const API = `${API_ORIGIN}/api`

/** The app's own origin, used for auth redirects. Derived at runtime on web. */
export const APP_ORIGIN =
  process.env.EXPO_PUBLIC_APP_ORIGIN?.trim().replace(/\/+$/, '') ||
  (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : API_ORIGIN)

