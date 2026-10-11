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

