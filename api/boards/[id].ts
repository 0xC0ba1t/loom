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

