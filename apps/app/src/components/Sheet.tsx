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

  // Phones: drag the top of the card down to dismiss it.
  const dismissDrag = Gesture.Pan()
    .enabled(Platform.OS !== 'web' && !wide)
    .onUpdate((e) => {
      drag.value = Math.max(0, e.translationY)
    })
    .onEnd((e) => {
      if (e.translationY > 110 || e.velocityY > 900) {
        drag.value = withTiming(600, { duration: 160 }, () => runOnJS(onClose)())
      } else drag.value = withSpring(0, { damping: 20, stiffness: 240 })
    })

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.root} pointerEvents="box-none">
        <Animated.View style={[styles.scrim, scrim]} pointerEvents="none" />
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <Animated.View style={[styles.panel, wide ? styles.panelWide : styles.panelMobile, shadow('lg'), panel]}>
          <Rules top={64} />
          <View style={styles.margin} pointerEvents="none" />
          <GestureDetector gesture={dismissDrag}>
            <View collapsable={false}>
              <View style={styles.grab} />
          {title ? (
            <View style={styles.head}>
              <AppText variant="h2" style={{ flex: 1, color: colors.blue }}>
                {title}
              </AppText>
              <IconButton name="close" label="Close" onPress={onClose} tone="light" size={34} />
            </View>
          ) : null}
            </View>
          </GestureDetector>
          {scroll ? (
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {children}
            </ScrollView>
          ) : (
            <View style={styles.content}>{children}</View>
          )}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  )
}

