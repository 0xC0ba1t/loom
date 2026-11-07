'use no memo'
/* eslint-disable react-hooks/refs, react-hooks/immutability --
   Gesture, camera and drag state live in refs and Reanimated shared values on purpose; the React
   Compiler rules do not model that, so this file opts out of compilation. */
import { memo, useCallback, useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

import {
  HANDLE_IDS,
  HANDLE_VEC,
  bounds,
  center,
  clamp,
  corners,
  hit,
  normDeg,
  normRect,
  rectsOverlap,
  resizeItem,
  snapMove,
  unionBounds,
  type Guide,
  type HandleId,
  type Pt,
} from '../../core/geometry'
import { expandGroups, frameContents as frameKids } from '../../core/arrange'
import { connectorShape, distToConnector } from '../../core/geometry'
import { useA11y } from '../../core/a11y'
import { describeItem } from '../../core/describe'
import { colors } from '../../core/theme'
import type { Board, Camera, Item, Rect } from '../../core/types'
import { Reveal } from '../Reveal'
import { Connector } from './Connector'
import { ItemView } from './ItemView'
import { InlineEditor } from './InlineEditor'

/** A generous world so boards never bump into a fixed edge. */
const WORLD = 12000
export const ORIGIN = WORLD / 2
export const MIN_ZOOM = 0.1
export const MAX_ZOOM = 4

export type Tool = 'select' | 'hand' | 'connect'

export type CanvasView = { tx: number; ty: number; zoom: number; w: number; h: number }

export type CanvasApi = {
  fit: (items?: Item[], animate?: boolean) => void
  focus: (rect: Rect, opts?: { pad?: number; maxZoom?: number; animate?: boolean }) => void
  zoomBy: (factor: number) => void
  zoomTo: (zoom: number) => void
  panTo: (worldX: number, worldY: number) => void
  panBy: (dx: number, dy: number) => void
  viewCenter: () => Pt
  screenToWorld: (x: number, y: number) => Pt
  /** Screen position of the canvas on the page (web), for placing menus. */
  getView: () => CanvasView
  /** Put the camera back exactly where it was (used after Present). */
  restore: (v: { tx: number; ty: number; zoom: number }) => void
}

export type CommitInfo = { patches: Record<string, Partial<Item>>; copy: boolean; kind: 'move' | 'resize' | 'rotate' }

export type MenuRequest = { screen: Pt; world: Pt; itemId: string | null }

type Props = {
  board: Board
  selectedIds: string[]
  tool: Tool
  /** Space is held: pan with the left button. */
  panHeld?: boolean
  snap?: boolean
  /** Touch: tapping toggles selection instead of replacing it. */
  multiSelect?: boolean
  onSelect: (ids: string[]) => void
  onEdit: (item: Item) => void
  onCommit: (info: CommitInfo) => void
  onCameraChange: (camera: Camera) => void
  onViewChange?: (view: CanvasView) => void
  /** Live positions of items being dragged, resized or rotated (empty when idle). For the minimap. */
  onDraftChange?: (drafts: Record<string, Partial<Item>>) => void
  onContextMenu?: (request: MenuRequest) => void
  /** The connect tool joined two items. */
  onConnect?: (from: string, to: string) => void
  /** Edit this note or heading right on the board. Null when not editing. */
  inlineEditId?: string | null
  onInlineCommit?: (id: string, text: string | null) => void
  onDropFiles?: (files: File[], world: Pt) => void
  /** Reported once per kind of thing the user does, for the tutorial. */
  onAction?: (name: 'pan' | 'zoom' | 'marquee' | 'move' | 'resize' | 'rotate') => void
  apiRef?: Ref<CanvasApi>
  /** Floating bar above the selection (screen-space anchor: top centre of the frame). */
  renderSelectionBar?: (anchor: { x: number; y: number; below: boolean }) => ReactNode
  /** Quick actions over a hovered item (web and desktop). */
  renderHoverBar?: (item: Item, anchor: { x: number; y: number }) => ReactNode
  /** Overlays that live inside the canvas area (minimap, zoom controls, ...). */
  children?: ReactNode
}

type Ptr = { x: number; y: number; button: number; shift: boolean; ctrl: boolean; alt: boolean; touch: boolean }

type Mode =
  | { k: 'pan'; sx: number; sy: number; tx: number; ty: number; moved: boolean }
  | {
      k: 'move'
      ids: string[]
      starts: Record<string, { x: number; y: number }>
      box: Rect
      sw: Pt
      moved: boolean
      clicked: string
      toggled: boolean
      alreadySelected: boolean
      copy: boolean
    }
  | { k: 'marquee'; start: Pt; base: string[]; moved: boolean; sx: number; sy: number }
  | { k: 'resize'; handle: HandleId; ids: string[]; starts: Record<string, Item>; box: Rect; keepAspect: boolean }
  | { k: 'rotate'; ids: string[]; starts: Record<string, Item>; c: Pt; a0: number }
  | { k: 'connect'; from: string }
  | { k: 'pinch'; dist: number; zoom: number; tx: number; ty: number; mx: number; my: number }

const CURSORS: Record<HandleId, string> = {
  nw: 'nwse-resize',
  se: 'nwse-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
}

export function Canvas(props: Props) {
  const { board, selectedIds, tool, panHeld, snap = true, multiSelect, onSelect, onEdit, onCommit, onCameraChange, onViewChange, onContextMenu, onDropFiles, onAction } = props

  const { highContrast } = useA11y()
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [view, setView] = useState({ tx: 0, ty: 0, zoom: board.camera.zoom })
  const [drafts, setDrafts] = useState<Record<string, Partial<Item>>>({})
  const [marquee, setMarquee] = useState<Rect | null>(null)
  const [guides, setGuides] = useState<Guide[]>([])
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [cursor, setCursor] = useState('default')
  const [busy, setBusy] = useState(false)
  const [connecting, setConnecting] = useState<{ from: Pt; to: Pt; over: string | null } | null>(null)

  const tx = useSharedValue(0)
  const ty = useSharedValue(0)
  const zoom = useSharedValue(board.camera.zoom)
  const cam = useRef({ tx: 0, ty: 0, zoom: board.camera.zoom })
  const mode = useRef<Mode | null>(null)
  const sizeRef = useRef(size)
  const itemsRef = useRef(board.items)
  const selRef = useRef(selectedIds)
  const draftsRef = useRef(drafts)
  const toolRef = useRef(tool)
  const panHeldRef = useRef(!!panHeld)
  const snapRef = useRef(snap)
  const multiRef = useRef(!!multiSelect)
  const lastTap = useRef<{ id: string; at: number } | null>(null)
  const pointers = useRef(new Map<number, Pt>())
  const surface = useRef<View | null>(null)
  const raf = useRef<number | null>(null)
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reported = useRef(new Set<string>())
  const seen = useRef<{ id: string; ids: Set<string> }>({ id: '', ids: new Set() })
  const cbs = useRef({ onSelect, onEdit, onCommit, onCameraChange, onViewChange, onContextMenu, onDropFiles, onAction, onConnect: props.onConnect, onInlineCommit: props.onInlineCommit })

  sizeRef.current = size
  itemsRef.current = board.items
  selRef.current = selectedIds
  draftsRef.current = drafts
  toolRef.current = tool
  panHeldRef.current = !!panHeld
  snapRef.current = snap
  multiRef.current = !!multiSelect
  cbs.current = { onSelect, onEdit, onCommit, onCameraChange, onViewChange, onContextMenu, onDropFiles, onAction, onConnect: props.onConnect, onInlineCommit: props.onInlineCommit }

  const report = (name: Parameters<NonNullable<Props['onAction']>>[0]) => {
    if (reported.current.has(name)) return
    reported.current.add(name)
    cbs.current.onAction?.(name)
  }

  /* ------------------------------------------------------------ camera */

  const publish = useCallback(() => {
    if (raf.current !== null) return
    raf.current = requestAnimationFrame(() => {
      raf.current = null
      const { tx: x, ty: y, zoom: z } = cam.current
      setView({ tx: x, ty: y, zoom: z })
      const { w, h } = sizeRef.current
      cbs.current.onViewChange?.({ tx: x, ty: y, zoom: z, w, h })
    })
  }, [])

  const commitCamera = useCallback(() => {
    const { tx: x, ty: y, zoom: z } = cam.current
    const { w, h } = sizeRef.current
    if (!w || !h) return
    cbs.current.onCameraChange({ cx: (w / 2 - x) / z - ORIGIN, cy: (h / 2 - y) / z - ORIGIN, zoom: z })
  }, [])

  const setCam = useCallback(
    (next: { tx: number; ty: number; zoom: number }, animate = false) => {
      cam.current = next
      if (animate) {
        tx.value = withTiming(next.tx, { duration: 260 })
        ty.value = withTiming(next.ty, { duration: 260 })
        zoom.value = withTiming(next.zoom, { duration: 260 })
      } else {
        tx.value = next.tx
        ty.value = next.ty
        zoom.value = next.zoom
      }
      publish()
    },
    [tx, ty, zoom, publish],
  )

  const zoomAt = useCallback(
    (nextZoom: number, fx: number, fy: number, animate = false) => {
      const { tx: x, ty: y, zoom: z } = cam.current
      const zz = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM)
      const k = zz / z
      setCam({ zoom: zz, tx: fx - (fx - x) * k, ty: fy - (fy - y) * k }, animate)
    },
    [setCam],
  )

  const toWorld = useCallback((x: number, y: number): Pt => ({ x: (x - cam.current.tx) / cam.current.zoom - ORIGIN, y: (y - cam.current.ty) / cam.current.zoom - ORIGIN }), [])
  const toScreen = useCallback((p: Pt): Pt => ({ x: (p.x + ORIGIN) * cam.current.zoom + cam.current.tx, y: (p.y + ORIGIN) * cam.current.zoom + cam.current.ty }), [])

  const focus = useCallback(
    (rect: Rect, opts?: { pad?: number; maxZoom?: number; animate?: boolean }) => {
      const { w, h } = sizeRef.current
      if (!w || !h) return
      const pad = opts?.pad ?? 90
      const z = clamp(Math.min((w - pad * 2) / Math.max(rect.w, 1), (h - pad * 2) / Math.max(rect.h, 1)), MIN_ZOOM, opts?.maxZoom ?? 1.6)
      const cx = rect.x + rect.w / 2
      const cy = rect.y + rect.h / 2
      setCam({ zoom: z, tx: w / 2 - (cx + ORIGIN) * z, ty: h / 2 - (cy + ORIGIN) * z }, opts?.animate ?? true)
      setTimeout(commitCamera, 300)
    },
    [setCam, commitCamera],
  )

  useImperativeHandle(
    props.apiRef,
    (): CanvasApi => ({
      fit: (items, animate = true) => {
        const list = items ?? itemsRef.current
        const box = unionBounds(list)
        if (box) focus(box, { animate })
        else setCam({ tx: sizeRef.current.w / 2 - ORIGIN * 0.8, ty: sizeRef.current.h / 2 - ORIGIN * 0.8, zoom: 0.8 }, animate)
      },
      focus,
      zoomBy: (factor) => {
        zoomAt(cam.current.zoom * factor, sizeRef.current.w / 2, sizeRef.current.h / 2, true)
        setTimeout(commitCamera, 300)
        report('zoom')
      },
      zoomTo: (z) => {
        zoomAt(z, sizeRef.current.w / 2, sizeRef.current.h / 2, true)
        setTimeout(commitCamera, 300)
      },
      panTo: (wx, wy) => {
        const { w, h } = sizeRef.current
        setCam({ zoom: cam.current.zoom, tx: w / 2 - (wx + ORIGIN) * cam.current.zoom, ty: h / 2 - (wy + ORIGIN) * cam.current.zoom }, false)
      },
      panBy: (dx, dy) => {
        setCam({ zoom: cam.current.zoom, tx: cam.current.tx + dx, ty: cam.current.ty + dy })
        report('pan')
      },
      viewCenter: () => toWorld(sizeRef.current.w / 2, sizeRef.current.h / 2),
      screenToWorld: toWorld,
      getView: () => ({ ...cam.current, w: sizeRef.current.w, h: sizeRef.current.h }),
      restore: (v) => {
        setCam({ tx: v.tx, ty: v.ty, zoom: v.zoom }, true)
        setTimeout(commitCamera, 300)
      },
    }),
     
    [focus, setCam, zoomAt, commitCamera, toWorld],
  )

  /* initial framing, and whenever the board or viewport first gets a size */
  useEffect(() => {
    if (!size.w || !size.h) return
    const { cx, cy, zoom: z } = board.camera
    setCam({ tx: size.w / 2 - (cx + ORIGIN) * z, ty: size.h / 2 - (cy + ORIGIN) * z, zoom: z })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.id, size.w > 0, size.h > 0])

  /* ------------------------------------------------------------ geometry helpers */

  const live = (id: string): Item | undefined => {
    const base = itemsRef.current.find((i) => i.id === id)
    if (!base) return undefined
    const d = draftsRef.current[id]
    return d ? { ...base, ...d } : base
  }

  const visibleItems = () => itemsRef.current.filter((i) => !i.hidden)

  const topHit = (p: Pt): Item | null => {
    const pad = 2 / cam.current.zoom
    const list = visibleItems()
    for (let i = list.length - 1; i >= 0; i--) {
      const it = list[i]!
      if (it.kind === 'connector') continue
      if (it.kind === 'frame') {
        // A frame is picked by its title strip or its border, so the things inside stay easy to grab.
        const edge = 9 / cam.current.zoom
        const inside = p.x >= it.x && p.x <= it.x + it.w && p.y >= it.y && p.y <= it.y + it.h
        const nearEdge = inside && (p.x - it.x < edge || it.x + it.w - p.x < edge || p.y - it.y < edge || it.y + it.h - p.y < edge)
        if (inside && (p.y - it.y < 34 || nearEdge)) return it
        continue
      }
      if (hit(it, p, pad)) return it
    }
    return null
  }

  /** The connector closest to a world point, if one is near enough to count as a click. */
  const connectorAt = (p: Pt, touch = false): Item | null => {
    const list = visibleItems()
    const reach = (touch ? 16 : 8) / cam.current.zoom
    for (let i = list.length - 1; i >= 0; i--) {
      const c = list[i]!
      if (c.kind !== 'connector') continue
      const shape = connectorShape(c, list)
      if (shape && distToConnector(p, shape) <= reach) return c
    }
    return null
  }

  /** The frame the selection handles are drawn on, in world space. Null when nothing is editable. */
  const selectionFrame = (ids: string[]): { box: Rect; rotation: number; single: Item | null } | null => {
    const items = ids.map(live).filter((i): i is Item => !!i && i.kind !== 'connector')
    if (!items.length) return null
    if (items.length === 1) {
      const it = items[0]!
      return { box: { x: it.x, y: it.y, w: it.w, h: it.h }, rotation: it.rotation, single: it }
    }
    const box = unionBounds(items)
    return box ? { box, rotation: 0, single: null } : null
  }

  const framePoint = (frame: { box: Rect; rotation: number }, vx: number, vy: number, extra = 0): Pt => {
    const c = { x: frame.box.x + frame.box.w / 2, y: frame.box.y + frame.box.h / 2 }
    const a = (frame.rotation * Math.PI) / 180
    const dx = (vx * frame.box.w) / 2
    const dy = (vy * frame.box.h) / 2 + (vy === 0 ? 0 : 0) + extra
    return { x: c.x + dx * Math.cos(a) - dy * Math.sin(a), y: c.y + dx * Math.sin(a) + dy * Math.cos(a) }
  }

  /** What is under a screen point on the selection frame: a resize handle, or the rotate knob. */
  const handleAt = (sx: number, sy: number, touch: boolean): { type: 'resize'; handle: HandleId } | { type: 'rotate' } | null => {
    const ids = selRef.current.filter((id) => !live(id)?.locked)
    if (!ids.length || ids.length !== selRef.current.length) return null
    if (ids.some((id) => live(id)?.kind === 'connector')) return null
    const frame = selectionFrame(ids)
    if (!frame) return null
    const r = touch ? 22 : 9
    const knob = toScreen(framePoint(frame, 0, -1, -(34 / cam.current.zoom)))
    if (Math.hypot(knob.x - sx, knob.y - sy) <= r + 3) return { type: 'rotate' }
    for (const id of HANDLE_IDS) {
      const [vx, vy] = HANDLE_VEC[id]
      const p = toScreen(framePoint(frame, vx, vy))
      if (Math.hypot(p.x - sx, p.y - sy) <= r) return { type: 'resize', handle: id }
    }
    return null
  }

  /* ------------------------------------------------------------ pointer pipeline */

  const down = (p: Ptr) => {
    if (mode.current?.k === 'pinch') return
    const wantsPan = p.button === 1 || panHeldRef.current || toolRef.current === 'hand' || (p.button === 0 && p.touch && false)
    if (wantsPan) {
      mode.current = { k: 'pan', sx: p.x, sy: p.y, tx: cam.current.tx, ty: cam.current.ty, moved: false }
      setCursor('grabbing')
      return
    }
    if (p.button !== 0) return

    if (toolRef.current === 'connect') {
      const w = toWorld(p.x, p.y)
      const t = topHit(w)
      if (t && t.kind !== 'frame') {
        mode.current = { k: 'connect', from: t.id }
        setConnecting({ from: center(t), to: w, over: null })
      }
      return
    }

    const handle = handleAt(p.x, p.y, p.touch)
    if (handle) {
      const ids = selRef.current
      const starts: Record<string, Item> = {}
      ids.forEach((id) => {
        const it = live(id)
        if (it) starts[id] = it
      })
      const items = Object.values(starts)
      if (handle.type === 'rotate') {
        const box = items.length === 1 ? null : unionBounds(items)
        const c = box ? { x: box.x + box.w / 2, y: box.y + box.h / 2 } : center(items[0]!)
        const w = toWorld(p.x, p.y)
        mode.current = { k: 'rotate', ids, starts, c, a0: Math.atan2(w.y - c.y, w.x - c.x) }
      } else {
        const box = items.length === 1 ? { x: items[0]!.x, y: items[0]!.y, w: items[0]!.w, h: items[0]!.h } : (unionBounds(items) as Rect)
        const isCorner = ['nw', 'ne', 'se', 'sw'].includes(handle.handle)
        const imageLike = items.length > 1 || items[0]!.kind === 'image' || items[0]!.kind === 'swatch'
        mode.current = {
          k: 'resize',
          handle: handle.handle,
          ids,
          starts,
          box,
          keepAspect: isCorner && (imageLike ? !p.shift : p.shift),
        }
      }
      return
    }

    const world = toWorld(p.x, p.y)
    const target = topHit(world) ?? connectorAt(world, p.touch)

    if (target) {
      const already = selRef.current.includes(target.id)
      let ids = selRef.current
      let toggled = false
      if (p.shift || (p.touch && multiRef.current)) {
        if (already) toggled = true // decided on release (a drag keeps it)
        else {
          ids = expandGroups(itemsRef.current, [...ids, target.id])
          cbs.current.onSelect(ids)
        }
      } else if (!already) {
        ids = expandGroups(itemsRef.current, [target.id])
        cbs.current.onSelect(ids)
      }
      let movable = ids.map(live).filter((i): i is Item => !!i && !i.locked && i.kind !== 'connector')
      // Moving a frame carries what is inside it.
      for (const f of movable.filter((i) => i.kind === 'frame')) {
        for (const kid of frameKids(f, itemsRef.current)) if (!movable.some((m) => m.id === kid.id)) movable = [...movable, kid]
      }
      const starts: Record<string, { x: number; y: number }> = {}
      movable.forEach((i) => (starts[i.id] = { x: i.x, y: i.y }))
      mode.current = {
        k: 'move',
        ids: movable.map((i) => i.id),
        starts,
        box: unionBounds(movable) ?? { x: 0, y: 0, w: 0, h: 0 },
        sw: world,
        moved: false,
        clicked: target.id,
        toggled,
        alreadySelected: already,
        copy: p.alt,
      }
      return
    }

    // Empty canvas.
    if (p.touch && !multiRef.current) {
      mode.current = { k: 'pan', sx: p.x, sy: p.y, tx: cam.current.tx, ty: cam.current.ty, moved: false }
      return
    }
    mode.current = { k: 'marquee', start: world, base: p.shift ? selRef.current : [], moved: false, sx: p.x, sy: p.y }
  }

  const move = (p: Ptr) => {
    const m = mode.current
    if (!m) {
      if (Platform.OS === 'web' && !p.touch) hoverAt(p)
      return
    }
    if (m.k === 'connect') {
      const w = toWorld(p.x, p.y)
      const over = topHit(w)
      const src = live(m.from)
      setConnecting({ from: src ? center(src) : w, to: w, over: over && over.id !== m.from && over.kind !== 'frame' ? over.id : null })
      return
    }
    if (m.k === 'pan') {
      const moved = m.moved || Math.abs(p.x - m.sx) > 3 || Math.abs(p.y - m.sy) > 3
      mode.current = { ...m, moved }
      setCam({ zoom: cam.current.zoom, tx: m.tx + (p.x - m.sx), ty: m.ty + (p.y - m.sy) })
      if (moved) report('pan')
      return
    }
    if (m.k === 'move') {
      const w = toWorld(p.x, p.y)
      let dx = w.x - m.sw.x
      let dy = w.y - m.sw.y
      const moved = m.moved || Math.hypot(dx, dy) * cam.current.zoom > 3
      if (!moved) return
      let g: Guide[] = []
      if (snapRef.current && !p.ctrl && m.ids.length) {
        const moving: Rect = { x: m.box.x + dx, y: m.box.y + dy, w: m.box.w, h: m.box.h }
        const others = visibleItems()
          .filter((i) => !m.ids.includes(i.id) && i.kind !== 'connector')
          .map(bounds)
        const s = snapMove(moving, others, (p.touch ? 10 : 7) / cam.current.zoom)
        dx += s.dx
        dy += s.dy
        g = s.guides
      }
      mode.current = { ...m, moved }
      const next: Record<string, Partial<Item>> = {}
      m.ids.forEach((id) => (next[id] = { x: Math.round(m.starts[id]!.x + dx), y: Math.round(m.starts[id]!.y + dy) }))
      setDrafts(next)
      setGuides(g)
      if (m.copy) setCursor('copy')
      return
    }
    if (m.k === 'marquee') {
      const moved = m.moved || Math.abs(p.x - m.sx) > 3 || Math.abs(p.y - m.sy) > 3
      mode.current = { ...m, moved }
      if (!moved) return
      const w = toWorld(p.x, p.y)
      const rect = normRect(m.start, w)
      setMarquee(rect)
      const hitIds = visibleItems()
        .filter((i) => !i.locked && i.kind !== 'connector' && rectsOverlap(bounds(i), rect))
        .map((i) => i.id)
      const ids = expandGroups(itemsRef.current, [...new Set([...m.base, ...hitIds])])
      cbs.current.onSelect(ids)
      return
    }
    if (m.k === 'resize') {
      const w = toWorld(p.x, p.y)
      const ids = m.ids
      if (ids.length === 1) {
        const patch = resizeItem(m.starts[ids[0]!]!, m.handle, w, m.keepAspect)
        setDrafts({ [ids[0]!]: patch })
      } else {
        const [hx, hy] = HANDLE_VEC[m.handle]
        const ax = hx === 0 ? m.box.x : hx > 0 ? m.box.x : m.box.x + m.box.w
        const ay = hy === 0 ? m.box.y : hy > 0 ? m.box.y : m.box.y + m.box.h
        let sx = hx === 0 ? 1 : clamp((hx > 0 ? w.x - ax : ax - w.x) / m.box.w, 0.05, 40)
        let sy = hy === 0 ? 1 : clamp((hy > 0 ? w.y - ay : ay - w.y) / m.box.h, 0.05, 40)
        if (m.keepAspect && hx !== 0 && hy !== 0) {
          const s = Math.max(sx, sy)
          sx = s
          sy = s
        }
        const next: Record<string, Partial<Item>> = {}
        ids.forEach((id) => {
          const it = m.starts[id]!
          next[id] = {
            x: Math.round(ax + (it.x - ax) * sx),
            y: Math.round(ay + (it.y - ay) * sy),
            w: Math.max(12, Math.round(it.w * sx)),
            h: Math.max(12, Math.round(it.h * sy)),
          }
        })
        setDrafts(next)
      }
      report('resize')
      return
    }
    if (m.k === 'rotate') {
      const w = toWorld(p.x, p.y)
      let delta = ((Math.atan2(w.y - m.c.y, w.x - m.c.x) - m.a0) * 180) / Math.PI
      if (p.shift) {
        const first = m.starts[m.ids[0]!]!
        delta = Math.round((first.rotation + delta) / 15) * 15 - first.rotation
      }
      const next: Record<string, Partial<Item>> = {}
      m.ids.forEach((id) => {
        const it = m.starts[id]!
        const rot = Math.round(normDeg(it.rotation + delta) * 10) / 10
        if (m.ids.length === 1) next[id] = { rotation: rot }
        else {
          const ic = center(it)
          const a = (delta * Math.PI) / 180
          const dx = ic.x - m.c.x
          const dy = ic.y - m.c.y
          const nx = m.c.x + dx * Math.cos(a) - dy * Math.sin(a)
          const ny = m.c.y + dx * Math.sin(a) + dy * Math.cos(a)
          next[id] = { rotation: rot, x: Math.round(nx - it.w / 2), y: Math.round(ny - it.h / 2) }
        }
      })
      setDrafts(next)
      report('rotate')
      return
    }
  }

  const up = (p: Ptr) => {
    const m = mode.current
    mode.current = null
    setCursor(toolRef.current === 'hand' || panHeldRef.current ? 'grab' : toolRef.current === 'connect' ? 'crosshair' : 'default')
    setGuides([])
    setMarquee(null)
    if (!m) return

    if (m.k === 'connect') {
      const over = topHit(toWorld(p.x, p.y))
      setConnecting(null)
      if (over && over.id !== m.from && over.kind !== 'frame') cbs.current.onConnect?.(m.from, over.id)
      return
    }
    if (m.k === 'pan') {
      if (m.moved) commitCamera()
      else if (p.touch || toolRef.current !== 'hand') cbs.current.onSelect([])
      return
    }
    if (m.k === 'marquee') {
      if (!m.moved && !m.base.length) cbs.current.onSelect([])
      else report('marquee')
      return
    }
    if (m.k === 'move') {
      if (m.moved) {
        const patches = draftsRef.current
        setDrafts({})
        if (Object.keys(patches).length) {
          cbs.current.onCommit({ patches, copy: m.copy, kind: 'move' })
          report('move')
        }
        return
      }
      // A click: resolve what it means now.
      if (m.toggled) {
        const gone = new Set(expandGroups(itemsRef.current, [m.clicked]))
        cbs.current.onSelect(selRef.current.filter((id) => !gone.has(id)))
      }
      else if (m.alreadySelected && selRef.current.length > 1 && !p.shift) cbs.current.onSelect(expandGroups(itemsRef.current, [m.clicked]))
      const now = Date.now()
      const prev = lastTap.current
      if (prev && prev.id === m.clicked && now - prev.at < 340) {
        const item = itemsRef.current.find((i) => i.id === m.clicked)
        if (item && !item.locked && item.kind !== 'connector') cbs.current.onEdit(item)
        lastTap.current = null
      } else lastTap.current = { id: m.clicked, at: now }
      return
    }
    if (m.k === 'resize' || m.k === 'rotate') {
      const patches = draftsRef.current
      setDrafts({})
      if (Object.keys(patches).length) cbs.current.onCommit({ patches, copy: false, kind: m.k })
    }
  }

  const hoverAt = (p: Ptr) => {
    const h = handleAt(p.x, p.y, false)
    if (h) {
      setCursor(h.type === 'rotate' ? 'grab' : CURSORS[h.handle])
      return
    }
    if (panHeldRef.current || toolRef.current === 'hand') {
      setCursor('grab')
      return
    }
    if (toolRef.current === 'connect') {
      setCursor('crosshair')
      return
    }
    const wp = toWorld(p.x, p.y)
    const target = topHit(wp) ?? connectorAt(wp)
    setCursor(target ? (target.locked ? 'not-allowed' : target.kind === 'connector' ? 'pointer' : 'move') : 'default')
    if (hoverTimer.current) clearTimeout(hoverTimer.current)
    if (target) setHoverId(target.id)
    else hoverTimer.current = setTimeout(() => setHoverId(null), 260)
  }

  /* ------------------------------------------------------------ web: DOM events */

  useEffect(() => {
    if (Platform.OS !== 'web') return
    const el = surface.current as unknown as HTMLElement | null
    if (!el) return
    const rect = () => el.getBoundingClientRect()
    const toPtr = (e: PointerEvent | MouseEvent): Ptr => {
      const r = rect()
      return { x: e.clientX - r.left, y: e.clientY - r.top, button: e.button, shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey, alt: e.altKey, touch: (e as PointerEvent).pointerType === 'touch' }
    }

    const onDown = (e: PointerEvent) => {
      el.focus?.()
      if (e.pointerType === 'touch') {
        pointers.current.set(e.pointerId, { x: e.clientX - rect().left, y: e.clientY - rect().top })
        if (pointers.current.size === 2) {
          const [a, b] = [...pointers.current.values()]
          mode.current = { k: 'pinch', dist: Math.hypot(a!.x - b!.x, a!.y - b!.y), zoom: cam.current.zoom, tx: cam.current.tx, ty: cam.current.ty, mx: (a!.x + b!.x) / 2, my: (a!.y + b!.y) / 2 }
          setDrafts({})
          return
        }
      }
      if (e.button === 1) e.preventDefault()
      try {
        el.setPointerCapture?.(e.pointerId)
      } catch {
        /* a synthetic or already-released pointer: carry on without capture */
      }
      down(toPtr(e))
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && pointers.current.has(e.pointerId)) {
        pointers.current.set(e.pointerId, { x: e.clientX - rect().left, y: e.clientY - rect().top })
        const m = mode.current
        if (m?.k === 'pinch' && pointers.current.size >= 2) {
          const [a, b] = [...pointers.current.values()]
          const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y)
          const mx = (a!.x + b!.x) / 2
          const my = (a!.y + b!.y) / 2
          const zz = clamp(m.zoom * (dist / Math.max(m.dist, 1)), MIN_ZOOM, MAX_ZOOM)
          const k = zz / m.zoom
          setCam({ zoom: zz, tx: mx - (m.mx - m.tx) * k, ty: my - (m.my - m.ty) * k })
          report('zoom')
          return
        }
      }
      move(toPtr(e))
    }
    const onUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        pointers.current.delete(e.pointerId)
        if (mode.current?.k === 'pinch') {
          if (pointers.current.size < 2) {
            mode.current = null
            commitCamera()
          }
          return
        }
      }
      try {
        el.releasePointerCapture?.(e.pointerId)
      } catch {
        /* ignore */
      }
      up(toPtr(e))
    }
    const onCancel = (e: PointerEvent) => {
      pointers.current.delete(e.pointerId)
      mode.current = null
      setDrafts({})
      setMarquee(null)
      setGuides([])
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = rect()
      if (e.ctrlKey || e.metaKey) {
        const factor = Math.exp(-e.deltaY * (Math.abs(e.deltaY) > 50 ? 0.0016 : 0.01))
        zoomAt(cam.current.zoom * factor, e.clientX - r.left, e.clientY - r.top)
        report('zoom')
      } else {
        const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX
        const dy = e.shiftKey && !e.deltaX ? 0 : e.deltaY
        setCam({ zoom: cam.current.zoom, tx: cam.current.tx - dx, ty: cam.current.ty - dy })
        report('pan')
      }
      clearTimeout((onWheel as unknown as { t?: ReturnType<typeof setTimeout> }).t)
      ;(onWheel as unknown as { t?: ReturnType<typeof setTimeout> }).t = setTimeout(commitCamera, 250)
    }
    const onContext = (e: MouseEvent) => {
      e.preventDefault()
      const p = toPtr(e)
      const world = toWorld(p.x, p.y)
      const target = topHit(world) ?? connectorAt(world)
      if (target && !selRef.current.includes(target.id)) cbs.current.onSelect(expandGroups(itemsRef.current, [target.id]))
      if (!target) cbs.current.onSelect([])
      cbs.current.onContextMenu?.({ screen: { x: e.clientX, y: e.clientY }, world, itemId: target?.id ?? null })
    }
    const onLeave = () => {
      if (hoverTimer.current) clearTimeout(hoverTimer.current)
      hoverTimer.current = setTimeout(() => setHoverId(null), 260)
    }
    const onAux = (e: MouseEvent) => e.button === 1 && e.preventDefault() // no middle-click autoscroll
    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes('Files')) {
        e.preventDefault()
        setBusy(true)
      }
    }
    const onDragLeave = () => setBusy(false)
    const onDrop = (e: DragEvent) => {
      setBusy(false)
      const files = [...(e.dataTransfer?.files ?? [])].filter((f) => f.type.startsWith('image/'))
      if (!files.length) return
      e.preventDefault()
      const r = rect()
      cbs.current.onDropFiles?.(files, toWorld(e.clientX - r.left, e.clientY - r.top))
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onCancel)
    el.addEventListener('pointerleave', onLeave)
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('contextmenu', onContext)
    el.addEventListener('auxclick', onAux)
    el.addEventListener('dragover', onDragOver)
    el.addEventListener('dragleave', onDragLeave)
    el.addEventListener('drop', onDrop)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onCancel)
      el.removeEventListener('pointerleave', onLeave)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('contextmenu', onContext)
      el.removeEventListener('auxclick', onAux)
      el.removeEventListener('dragover', onDragOver)
      el.removeEventListener('dragleave', onDragLeave)
      el.removeEventListener('drop', onDrop)
    }
    // Handlers read everything through refs, so they are installed once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    board.items.forEach((i) => seen.current.ids.add(i.id))
  })

  useEffect(() => {
    props.onDraftChange?.(drafts)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drafts])

  /* keep the cursor right when tool or space changes */
  useEffect(() => {
    if (!mode.current) setCursor(tool === 'hand' || panHeld ? 'grab' : tool === 'connect' ? 'crosshair' : 'default')
  }, [tool, panHeld])

  /* ------------------------------------------------------------ native gestures */

  const pinchStart = useRef({ zoom: 1, tx: 0, ty: 0, fx: 0, fy: 0 })
  const touchPtr = (e: { x: number; y: number }): Ptr => ({ x: e.x, y: e.y, button: 0, shift: false, ctrl: false, alt: false, touch: true })

  const pan = Gesture.Pan()
    .runOnJS(true)
    .maxPointers(1)
    .minDistance(0)
    .onStart((e) => down(touchPtr(e)))
    .onUpdate((e) => move(touchPtr(e)))
    .onEnd((e) => up(touchPtr(e)))
    .onFinalize((e, success) => {
      if (!success && mode.current) up(touchPtr(e))
    })

  const pinch = Gesture.Pinch()
    .runOnJS(true)
    .onStart((e) => {
      mode.current = null
      setDrafts({})
      pinchStart.current = { zoom: cam.current.zoom, tx: cam.current.tx, ty: cam.current.ty, fx: e.focalX, fy: e.focalY }
    })
    .onUpdate((e) => {
      const s = pinchStart.current
      const zz = clamp(s.zoom * e.scale, MIN_ZOOM, MAX_ZOOM)
      const k = zz / s.zoom
      setCam({ zoom: zz, tx: e.focalX - (s.fx - s.tx) * k, ty: e.focalY - (s.fy - s.ty) * k })
      report('zoom')
    })
    .onEnd(commitCamera)

  const longPress = Gesture.LongPress()
    .runOnJS(true)
    .minDuration(520)
    .maxDistance(10)
    .onStart((e) => {
      mode.current = null
      const world = toWorld(e.x, e.y)
      const target = topHit(world)
      if (target && !selRef.current.includes(target.id)) cbs.current.onSelect([target.id])
      cbs.current.onContextMenu?.({ screen: { x: e.absoluteX, y: e.absoluteY }, world, itemId: target?.id ?? null })
    })

  const gesture = Gesture.Simultaneous(pinch, pan, longPress)

  /* ------------------------------------------------------------ render */

  const worldStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: zoom.value }],
  }))

  const z = view.zoom
  const screenOf = (p: Pt) => ({ x: (p.x + ORIGIN) * view.zoom + view.tx, y: (p.y + ORIGIN) * view.zoom + view.ty })

  // Items that appear after the board first showed (added, pasted, undone back) drop in like a pin.
  if (seen.current.id !== board.id) seen.current = { id: board.id, ids: new Set(board.items.map((i) => i.id)) }
  const fresh = new Set(board.items.filter((i) => !seen.current.ids.has(i.id)).map((i) => i.id))
  const items = board.items.filter((i) => !i.hidden)
  const liveItems = board.items.map((i) => (drafts[i.id] ? { ...i, ...drafts[i.id] } : i))
  const selSet = new Set(selectedIds)
  const frame = selectionFrame(selectedIds)
  const editable = selectedIds.every((id) => !live(id)?.locked)
  const dragging = Object.keys(drafts).length > 0

  const frameScreen = frame
    ? (() => {
        const c = screenOf({ x: frame.box.x + frame.box.w / 2, y: frame.box.y + frame.box.h / 2 })
        return { c, w: frame.box.w * z, h: frame.box.h * z, rot: frame.rotation }
      })()
    : null

  const barAnchor = (() => {
    if (!frame) return null
    const b = unionBounds(selectedIds.map(live).filter((i): i is Item => !!i)) as Rect
    const top = screenOf({ x: b.x + b.w / 2, y: b.y })
    const bottom = screenOf({ x: b.x + b.w / 2, y: b.y + b.h })
    let below = top.y < 70
    let y = below ? bottom.y + 18 : top.y - 14
    // The selection fills the view: float the bar just inside the top edge instead.
    if (below && y > size.h - 60) y = 22
    if (!below && y < 56) {
      below = true
      y = 22
    }
    return { x: clamp(top.x, 150, Math.max(150, size.w - 150)), y, below }
  })()

  const hovered = hoverId && !dragging && !mode.current && !selSet.has(hoverId) ? live(hoverId) : undefined

  const content = (
    <View
      ref={surface}
      style={[styles.surface, Platform.OS === 'web' ? ({ cursor, touchAction: 'none', userSelect: 'none', outlineStyle: 'none' } as object) : null]}
       
      {...(Platform.OS === 'web' ? ({ tabIndex: 0 } as any) : {})}
      accessibilityLabel={`Board canvas, ${items.length} items`}
    >
      <Animated.View style={[{ width: WORLD, height: WORLD, transformOrigin: 'left top' }, worldStyle]} pointerEvents="none">
        {items
          .filter((i) => i.kind === 'connector')
          .map((c) => (
            <Connector key={c.id} conn={c} items={liveItems} origin={ORIGIN} selected={selSet.has(c.id)} />
          ))}
        {items
          .filter((i) => i.kind !== 'connector')
          .map((item) => (
            <WorldItem key={item.id} item={drafts[item.id] ? { ...item, ...drafts[item.id] } : item} fresh={fresh.has(item.id)} />
          ))}
      </Animated.View>
    </View>
  )

  return (
    <View style={[styles.root, corkGrain]} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {Platform.OS === 'web' ? content : <GestureDetector gesture={gesture}>{content}</GestureDetector>}

      {/* ---- overlays (screen space) ---- */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {/* hover outline */}
        {hovered ? <Outline item={hovered} screenOf={screenOf} zoom={z} color="rgba(210,56,43,0.55)" width={1.5} /> : null}

        {/* selection outlines */}
        {selectedIds.map((id) => {
          const it = live(id)
          return it && it.kind !== 'connector' ? <Outline key={id} item={it} screenOf={screenOf} zoom={z} color={highContrast ? '#000' : colors.pin} width={highContrast ? 4 : 2} dashed={!!it.locked} /> : null
        })}

        {/* group frame + handles */}
        {frameScreen && frame && editable ? (
          <View style={{ position: 'absolute', left: frameScreen.c.x - frameScreen.w / 2, top: frameScreen.c.y - frameScreen.h / 2, width: frameScreen.w, height: frameScreen.h, transform: [{ rotate: `${frameScreen.rot}deg` }] }}>
            {!frame.single ? <View style={[StyleSheet.absoluteFill, styles.groupFrame]} /> : null}
            <View style={[styles.stem, { left: frameScreen.w / 2 - 0.75 }]} />
            <View style={[styles.rotateKnob, { left: frameScreen.w / 2 - 7 }]} />
            {HANDLE_IDS.map((id) => {
              const [vx, vy] = HANDLE_VEC[id]
              const edge = vx === 0 || vy === 0
              const small = frameScreen.w < 46 || frameScreen.h < 46
              if (small && edge) return null
              return <View key={id} style={[styles.handle, { left: frameScreen.w * (0.5 + vx / 2) - 5.5, top: frameScreen.h * (0.5 + vy / 2) - 5.5 }, edge && styles.handleEdge]} />
            })}
          </View>
        ) : null}

        {/* connect tool preview */}
        {connecting ? (() => {
          const a = screenOf(connecting.from)
          const b = screenOf(connecting.to)
          const len = Math.hypot(b.x - a.x, b.y - a.y)
          const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
          const over = connecting.over ? live(connecting.over) : null
          return (
            <>
              <View style={{ position: 'absolute', left: a.x, top: a.y - 1.5, width: len, height: 3, backgroundColor: colors.pin, transformOrigin: 'left center', transform: [{ rotate: `${ang}deg` }] }} />
              {over ? <Outline item={over} screenOf={screenOf} zoom={z} color={colors.pin} width={3} /> : null}
            </>
          )
        })() : null}

        {/* snap guides */}
        {guides.map((g, i) => {
          const a = screenOf(g.axis === 'x' ? { x: g.at, y: g.from } : { x: g.from, y: g.at })
          const b = screenOf(g.axis === 'x' ? { x: g.at, y: g.to } : { x: g.to, y: g.at })
          return <View key={i} style={g.axis === 'x' ? { position: 'absolute', left: a.x - 0.5, top: a.y, width: 1, height: b.y - a.y, backgroundColor: '#E23B8A' } : { position: 'absolute', top: a.y - 0.5, left: a.x, height: 1, width: b.x - a.x, backgroundColor: '#E23B8A' }} />
        })}

        {/* marquee */}
        {marquee ? (() => {
          const a = screenOf({ x: marquee.x, y: marquee.y })
          return <View style={[styles.marquee, { left: a.x, top: a.y, width: marquee.w * z, height: marquee.h * z }]} />
        })() : null}

        {busy ? <View style={styles.drop}><View style={styles.dropInner} /></View> : null}
      </View>

      {/* ---- bars that take pointer events ---- */}
      {barAnchor && editable && !dragging && props.renderSelectionBar ? (
        <View pointerEvents="box-none" style={[styles.bar, { left: barAnchor.x, top: barAnchor.y }, barAnchor.below && ({ transform: [{ translateX: '-50%' }] } as never)]}>
          <Reveal kind="pop" key={selectedIds.join(',')}>{props.renderSelectionBar(barAnchor)}</Reveal>
        </View>
      ) : null}
      {hovered && !dragging && props.renderHoverBar && Platform.OS === 'web' && !barAnchor ? (() => {
        const b = bounds(hovered)
        const a = screenOf({ x: b.x + b.w / 2, y: b.y })
        return (
          <View pointerEvents="box-none" style={[styles.bar, { left: clamp(a.x, 80, Math.max(80, size.w - 80)), top: Math.max(8, a.y - 6) }]}>
            <View
              {...(Platform.OS === 'web'
                ? ({
                    onMouseEnter: () => hoverTimer.current && clearTimeout(hoverTimer.current),
                    onMouseLeave: () => (hoverTimer.current = setTimeout(() => setHoverId(null), 200)),
                  } as object)
                : {})}
            >
              {props.renderHoverBar(hovered, a)}
            </View>
          </View>
        )
      })() : null}

      {props.inlineEditId ? (() => {
        const it = live(props.inlineEditId)
        return it ? <InlineEditor key={it.id} item={it} view={view} origin={ORIGIN} onDone={(t) => cbs.current.onInlineCommit?.(it.id, t)} /> : null
      })() : null}

      <AppTextSr count={selectedIds.length} label={selectedIds.length === 1 ? describeItem(live(selectedIds[0]!) ?? ({ kind: 'shape' } as Item)) : ''} />

      {props.children}
    </View>
  )
}

/** Announces the selection to screen readers. Visually hidden. */
function AppTextSr({ count, label }: { count: number; label: string }) {
  return (
    <View style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} accessibilityLiveRegion="polite" accessible accessibilityLabel={count === 0 ? 'Nothing selected' : count === 1 ? `Selected: ${label}` : `${count} items selected`} />
  )
}

const corkGrain = (Platform.OS === 'web'
  ? { backgroundImage: 'radial-gradient(#b48d63 1.4px, transparent 1.8px)', backgroundSize: '14px 14px' }
  : {}) as object

/** One item in world space. Memoised so panning does not re-render every picture. */
const WorldItem = memo(function WorldItem({ item, fresh }: { item: Item; fresh: boolean }) {
  const first = useRef(fresh)
  const body = <ItemView item={item} />
  return (
    <View
      accessible
      accessibilityLabel={describeItem(item)}
      accessibilityRole={item.kind === 'image' ? 'image' : item.kind === 'link' ? 'link' : 'text'}
      // Android draws rotated views without smoothing their edges; a per-item texture fixes the jagged outline.
      renderToHardwareTextureAndroid={item.rotation % 360 !== 0}
      needsOffscreenAlphaCompositing={item.rotation % 360 !== 0}
      style={{
        position: 'absolute',
        left: ORIGIN + item.x,
        top: ORIGIN + item.y,
        width: item.w,
        height: item.h,
        transform: [{ rotate: `${item.rotation}deg` }],
      }}
    >
      {first.current ? (
        <Reveal kind="drop" tilt={item.id.charCodeAt(item.id.length - 1) % 2 ? 5 : -5} style={{ width: '100%', height: '100%' }}>
          {body}
        </Reveal>
      ) : (
        body
      )}
    </View>
  )
})

function Outline({ item, screenOf, zoom, color, width, dashed }: { item: Item; screenOf: (p: Pt) => Pt; zoom: number; color: string; width: number; dashed?: boolean }) {
  const c = screenOf(center(item))
  return (
    <View
      style={{
        position: 'absolute',
        left: c.x - (item.w * zoom) / 2 - 1,
        top: c.y - (item.h * zoom) / 2 - 1,
        width: item.w * zoom + 2,
        height: item.h * zoom + 2,
        borderWidth: width,
        borderColor: color,
        borderStyle: dashed ? 'dashed' : 'solid',
        transform: [{ rotate: `${item.rotation}deg` }],
      }}
    />
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden', backgroundColor: colors.cork },
  surface: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  groupFrame: { borderWidth: 1.5, borderColor: colors.pin, borderStyle: 'dashed' },
  handle: { position: 'absolute', width: 11, height: 11, backgroundColor: '#fff', borderWidth: 2, borderColor: colors.pin, borderRadius: 2 },
  handleEdge: { width: 9, height: 9, margin: 1 },
  stem: { position: 'absolute', top: -34, width: 1.5, height: 34, backgroundColor: colors.pin },
  rotateKnob: { position: 'absolute', top: -41, width: 14, height: 14, borderRadius: 7, backgroundColor: '#fff', borderWidth: 2, borderColor: colors.pin },
  marquee: { position: 'absolute', borderWidth: 1, borderColor: colors.pin, backgroundColor: 'rgba(210,56,43,0.12)' },
  bar: { position: 'absolute', transform: [{ translateX: '-50%' }, { translateY: '-100%' }] as never, zIndex: 20 },
  drop: { ...StyleSheet.absoluteFill, padding: 14 },
  dropInner: { flex: 1, borderWidth: 3, borderColor: colors.pin, borderStyle: 'dashed', borderRadius: 8, backgroundColor: 'rgba(210,56,43,0.08)' },
})
