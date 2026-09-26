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

