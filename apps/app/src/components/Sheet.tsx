/* eslint-disable react-hooks/immutability -- Reanimated shared values are written from gesture callbacks */
import { useEffect, type ReactNode } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler'
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'

import { colors, motion, radius, shadow, space } from '../core/theme'
import { AppText } from './AppText'
import { IconButton } from './IconButton'
import { Rules } from './Rules'

type Props = {
  visible: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  footer?: ReactNode
  scroll?: boolean
}

/**
 * A ruled index card. Bottom card on phones, a card in the middle on wide
 * screens. The red margin line runs down the left like a real index card.
 */
export function Sheet({ visible, onClose, title, children, footer, scroll = true }: Props) {
  const { width } = useWindowDimensions()
  const wide = width > 720
  const progress = useSharedValue(0)
  const drag = useSharedValue(0)

  useEffect(() => {
    if (visible) drag.value = 0
    progress.value = withTiming(visible ? 1 : 0, { duration: visible ? motion.base : motion.fast, easing: Easing.out(Easing.exp) })
  }, [visible, progress, drag])

  const scrim = useAnimatedStyle(() => ({ opacity: progress.value }))

  const panel = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 28 + drag.value }],
  }))

