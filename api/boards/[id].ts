import { authenticate } from '../../server/auth'
import { dbConfigured, deleteBoard, getBoard, saveBoard } from '../../server/db'
import { fail, json, lastSegment, method, preflight, readJson } from '../../server/http'
import type { Board, NoteColor } from '../../server/types'

const num = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(Math.max(v, min), max) : undefined)
const str = (v: unknown, max = 24) => (typeof v === 'string' ? v.slice(0, max) : undefined)
const bool = (v: unknown) => (typeof v === 'boolean' ? v : undefined)
const oneOf = <T extends string>(v: unknown, list: readonly T[]) => (list.includes(v as T) ? (v as T) : undefined)

/** The optional look-and-feel fields, clamped. Unknown keys are dropped. */
function styleFields(value: Partial<Board['items'][number]>) {
  const f = value.filters && typeof value.filters === 'object' ? (value.filters as Record<string, unknown>) : null
  return {
    name: str(value.name, 80),
    group: str(value.group, 40),
    url: str(value.url, 600),
    from: str(value.from, 80),
    to: str(value.to, 80),
    arrow: oneOf(value.arrow, ['none', 'end', 'both'] as const),
    dash: bool(value.dash),
    curve: bool(value.curve),
    credit: str(value.credit, 240),
    opacity: num(value.opacity, 0, 1),
    locked: bool(value.locked),
    hidden: bool(value.hidden),
    radius: num(value.radius, 0, 3000),
    borderWidth: num(value.borderWidth, 0, 60),
    borderColor: str(value.borderColor),
    shadow: oneOf(value.shadow, ['none', 'soft', 'lifted'] as const),
    flipX: bool(value.flipX),
    flipY: bool(value.flipY),
    fit: oneOf(value.fit, ['cover', 'contain'] as const),
    mount: bool(value.mount),
    caption: str(value.caption, 200),
    pin: bool(value.pin),
    filters: f
      ? {
          brightness: num(f.brightness, 0, 3),
          contrast: num(f.contrast, 0, 3),
          saturate: num(f.saturate, 0, 3),
          grayscale: num(f.grayscale, 0, 1),
          sepia: num(f.sepia, 0, 1),
          blur: num(f.blur, 0, 60),
          hue: num(f.hue, -360, 360),
        }
      : undefined,
    textColor: str(value.textColor),
    bold: bool(value.bold),
    italic: bool(value.italic),
    align: oneOf(value.align, ['left', 'center', 'right'] as const),
    lineHeight: num(value.lineHeight, 0.8, 3),
    tracking: num(value.tracking, -10, 40),
    fill: str(value.fill),
    shapeKind: oneOf(value.shapeKind, ['rect', 'ellipse'] as const),
  }
}

/** Keep stored boards predictable: sizes, counts and types are clamped. */
export function sanitize(raw: unknown, id: string): Board | null {
  const input = raw as Partial<Board> | null
  if (!input || typeof input !== 'object') return null
  if (input.id !== id) return null
  if (typeof input.name !== 'string') return null
  if (!Array.isArray(input.items)) return null
  if (input.items.length > 500) return null

  const items = input.items.slice(0, 500).map((item, index) => {
    const value = item as Partial<Board['items'][number]>
    const kind = ['image', 'note', 'text', 'swatch', 'shape', 'link', 'frame', 'connector'].includes(String(value.kind)) ? value.kind! : 'note'
    return {
      id: typeof value.id === 'string' ? value.id.slice(0, 80) : `item_${index}`,
      kind,
      x: Number.isFinite(value.x) ? Number(value.x) : 0,
      y: Number.isFinite(value.y) ? Number(value.y) : 0,
      w: Number.isFinite(value.w) ? Math.min(Math.max(Number(value.w), 1), 6000) : 200,
      h: Number.isFinite(value.h) ? Math.min(Math.max(Number(value.h), 1), 6000) : 200,
      rotation: Number.isFinite(value.rotation) ? Number(value.rotation) : 0,
      src: typeof value.src === 'string' ? value.src.slice(0, 2_000_000) : undefined,
      alt: typeof value.alt === 'string' ? value.alt.slice(0, 300) : undefined,
      text: typeof value.text === 'string' ? value.text.slice(0, 5_000) : undefined,
      color: typeof value.color === 'string' ? (value.color.slice(0, 20) as NoteColor) : undefined,
      fontSize: Number.isFinite(value.fontSize) ? Number(value.fontSize) : undefined,
      colors: Array.isArray(value.colors)
        ? value.colors.filter((c): c is string => typeof c === 'string').slice(0, 12).map((c) => c.slice(0, 20))
        : undefined,
      ...styleFields(value),
    }
  })

  return {
    id,
    name: input.name.slice(0, 120) || 'Untitled board',
    createdAt: Number.isFinite(input.createdAt) ? Number(input.createdAt) : Date.now(),
    updatedAt: Number.isFinite(input.updatedAt) ? Number(input.updatedAt) : Date.now(),
    items,
    camera: {
      cx: Number.isFinite(input.camera?.cx) ? Number(input.camera?.cx) : 0,
      cy: Number.isFinite(input.camera?.cy) ? Number(input.camera?.cy) : 0,
      zoom: Number.isFinite(input.camera?.zoom) ? Math.min(Math.max(Number(input.camera?.zoom), 0.1), 4) : 1,
    },
  }
}

async function handler(request: Request) {
  if (method(request) === 'OPTIONS') return preflight()

  const auth = await authenticate(request)
  if ('error' in auth) return fail(auth.error, auth.status)

  if (!dbConfigured()) return fail('This backend has no database yet (DATABASE_URL missing).', 503)

  const id = lastSegment(request)
  if (!id || id === 'boards') return fail('Missing board id.', 400)

  const verb = method(request)

  try {
    if (verb === 'GET') {
      const board = await getBoard(auth.userId, id)
      return board ? json({ board }) : fail('Board not found.', 404)
    }

    if (verb === 'PUT' || verb === 'POST') {
      const body = await readJson<{ board?: unknown; baseRev?: number }>(request)
      const board = sanitize(body?.board, id)
      if (!board) return fail('That board payload is not valid.', 400)

      const baseRev = Number.isFinite(body?.baseRev) ? Number(body?.baseRev) : 0
      const result = await saveBoard(auth.userId, board, baseRev)
      if (result === 'conflict') {
        const fresh = await getBoard(auth.userId, id)
        return json({ error: 'This board changed on another device.', board: fresh }, 409)
      }
      return json({ board: result.board })
    }

    if (verb === 'DELETE') {
      await deleteBoard(auth.userId, id)
      return json({ ok: true })
    }

    return fail('Method not allowed.', 405)
  } catch (error) {
    console.error('[loom] board request failed', verb, id, error)
    return fail('Could not save that board right now.', 500)
  }
}

/** Vercel's web-standard handler shape: an object with fetch(Request) => Response. */
export default { fetch: handler }
