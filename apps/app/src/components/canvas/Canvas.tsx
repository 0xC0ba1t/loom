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

