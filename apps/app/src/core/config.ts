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

export const CLERK_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ?? ''

/** Set true once a Clerk publishable key is present. */
export const AUTH_ENABLED = CLERK_PUBLISHABLE_KEY.length > 0

export const BRAND = {
  name: 'Loom',
  tagline: 'Pin up the pictures for your next project.',
  description: 'A board you can zoom and drag. Pin photos, notes and colours. Start without an account, or sign in to save to one.',
  scheme: 'loom',
} as const

export const ENDPOINTS = {
  health: `${API}/health`,
  boards: `${API}/boards`,
  board: (id: string) => `${API}/boards/${encodeURIComponent(id)}`,
  agent: `${API}/agent`,
} as const
