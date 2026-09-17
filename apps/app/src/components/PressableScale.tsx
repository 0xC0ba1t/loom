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

/**
 * Every tappable thing in Loom presses in a little, lights up on hover and can carry a tooltip.
 * A plain Pressable keeps the native feel and avoids wrapping it in an animated component.
 */
export function PressableScale({
  children,
  onPress,
  onLongPress,
  disabled,
  style,
  hoverStyle,
  scaleTo = 0.98,
  haptic = 'light',
  hitSlop,
  accessibilityLabel,
  tip,
  tipKeys,
  tipSide = 'top',
  onHover,
}: Props) {
  const [showTip, setShowTip] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])

  const hoverIn = () => {
    onHover?.(true)
    if (!tip || Platform.OS !== 'web') return
    timer.current = setTimeout(() => setShowTip(true), 380)
  }
  const hoverOut = () => {
    onHover?.(false)
    if (timer.current) clearTimeout(timer.current)
    setShowTip(false)
  }

  return (
    <Pressable
      hitSlop={hitSlop}
      accessibilityLabel={accessibilityLabel ?? tip}
      accessibilityRole="button"
      disabled={disabled}
      onLongPress={onLongPress}
      onHoverIn={hoverIn}
      onHoverOut={hoverOut}
      onPressIn={() => showTip && setShowTip(false)}
      onPress={
        onPress
          ? () => {
              if (Platform.OS !== 'web' && haptic !== 'none') {
                void Haptics.impactAsync(
                  haptic === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light,
                ).catch(() => {})
              }
              onPress()
            }
          : undefined
      }
      style={(state) => {
        const hovered = (state as { hovered?: boolean }).hovered
        return [
          style,
          hovered && !disabled ? hoverStyle : null,
          state.pressed && !disabled ? { transform: [{ scale: scaleTo }] } : null,
          disabled ? { opacity: 0.45 } : null,
        ]
      }}
    >
      {children}
      {showTip && tip ? (
        <View pointerEvents="none" style={[styles.tip, tipSide === 'top' ? styles.tipTop : tipSide === 'bottom' ? styles.tipBottom : styles.tipLeft]}>
          <AppText variant="meta" style={{ color: colors.light }} numberOfLines={1}>
            {tip}
          </AppText>
          {tipKeys ? (
            <View style={styles.keys}>
              {tipKeys.split(' ').map((k) => (
                <View key={k} style={styles.key}>
                  <AppText variant="meta" style={{ color: colors.light, fontSize: 11 }}>
                    {k}
                  </AppText>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  tip: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.md,
    backgroundColor: '#14100B',
    borderWidth: 1,
    borderColor: colors.walnutLine,
    zIndex: 200,
    ...(Platform.OS === 'web' ? ({ whiteSpace: 'nowrap', boxShadow: '0 6px 16px rgba(0,0,0,0.35)' } as object) : {}),
  },
  tipTop: { bottom: '100%', marginBottom: 8, alignSelf: 'center', left: undefined },
  tipBottom: { top: '100%', marginTop: 8, alignSelf: 'center' },
  tipLeft: { right: '100%', marginRight: 8, top: 4 },
  keys: { flexDirection: 'row', gap: 3 },
  key: { paddingHorizontal: 5, paddingVertical: 1, borderRadius: 3, borderWidth: 1, borderColor: colors.walnutLine, backgroundColor: 'rgba(243,233,218,0.08)' },
})
