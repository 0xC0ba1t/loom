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

