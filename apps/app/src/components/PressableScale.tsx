import * as Haptics from 'expo-haptics'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'

import { colors, radius } from '../core/theme'
import { AppText } from './AppText'

type Props = {
  children?: ReactNode
  onPress?: () => void
  onLongPress?: () => void
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  /** Style added while the mouse is over it (web and desktop). */
  hoverStyle?: StyleProp<ViewStyle>
  /** 0.98 by default; use 0.99 for large surfaces. */
  scaleTo?: number
  haptic?: 'light' | 'medium' | 'none'
  hitSlop?: number
  accessibilityLabel?: string
  /** Tooltip text, shown after a short hover on web and desktop. */
  tip?: string
  /** Shortcut shown in the tooltip, e.g. "Ctrl Z". */
  tipKeys?: string
  tipSide?: 'top' | 'bottom' | 'left'
  /** Called when the mouse enters or leaves (web and desktop). */
  onHover?: (hovered: boolean) => void
}

