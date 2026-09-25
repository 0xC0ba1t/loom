import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'

import { colors, radius } from '../core/theme'
import { AppText } from './AppText'
import { PressableScale } from './PressableScale'

type Props = {
  status: 'local' | 'idle' | 'syncing' | 'synced' | 'error'
  guest: boolean
  onPress?: () => void
}

const copy = {
  local: { label: 'Saved on this device', color: '#D9B27A' },
  idle: { label: 'Saved to your account', color: '#8FC4A0' },
  syncing: { label: 'Saving…', color: '#D9B27A' },
  synced: { label: 'Saved to your account', color: '#8FC4A0' },
  error: { label: 'Not saved yet. Tap to retry', color: '#F29B90' },
}

/** Says where this board lives. Sits on the walnut bar. */
export function SyncPill({ status, guest, onPress }: Props) {
  const item = guest ? copy.local : copy[status]
  const pulse = useSharedValue(1)
  const busy = !guest && status === 'syncing'
  useEffect(() => {
    pulse.value = busy ? withRepeat(withTiming(0.25, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true) : withTiming(1, { duration: 200 })
  }, [busy, pulse])
  const dotStyle = useAnimatedStyle(() => ({ opacity: pulse.value }))
  return (
    <PressableScale
      onPress={onPress}
      haptic="none"
      style={styles.pill}
      accessibilityLabel={guest ? 'Guest mode. Boards stay on this device.' : item.label}
    >
      <Animated.View style={[styles.dot, { backgroundColor: item.color }, dotStyle]} />
      <AppText variant="meta" tone="lightMuted">
        {item.label}
      </AppText>
    </PressableScale>
  )
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 32,
    paddingHorizontal: 11,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.walnutLine,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
})
