import { useEffect, type ReactNode } from 'react'
import { type StyleProp, type ViewStyle } from 'react-native'
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated'

type Props = {
  children: ReactNode
  delay?: number
  /** rise: fade and lift. drop: falls in from above and settles with a small tilt, like pinning it up. pop: grows from 85%. slide: from the side. */
  kind?: 'rise' | 'drop' | 'pop' | 'slideLeft' | 'slideRight'
  /** Starting tilt in degrees for `drop`. */
  tilt?: number
  style?: StyleProp<ViewStyle>
  pointerEvents?: 'auto' | 'none' | 'box-none' | 'box-only'
}

/**
 * One small entrance, run once on mount. It starts from a visible-safe state (the animation only
 * changes opacity and transform) and respects the system reduced-motion setting by not moving at all.
 */
export function Reveal({ children, delay = 0, kind = 'rise', tilt = 4, style, pointerEvents }: Props) {
  const p = useSharedValue(0)

  useEffect(() => {
    p.value = withDelay(
      delay,
      kind === 'drop' || kind === 'pop'
        ? withSpring(1, { damping: kind === 'drop' ? 13 : 16, stiffness: 190, mass: 0.8, reduceMotion: ReduceMotion.System })
        : withTiming(1, { duration: 420, easing: Easing.out(Easing.exp), reduceMotion: ReduceMotion.System }),
    )
  }, [delay, kind, p])

  const animated = useAnimatedStyle(() => {
    const v = p.value
    const o = Math.min(1, v * 1.6)
    if (kind === 'drop') return { opacity: o, transform: [{ translateY: (1 - v) * -46 }, { rotate: `${(1 - v) * tilt}deg` }, { scale: 1 + (1 - v) * 0.06 }] }
    if (kind === 'pop') return { opacity: o, transform: [{ scale: 0.85 + v * 0.15 }] }
    if (kind === 'slideLeft') return { opacity: o, transform: [{ translateX: (1 - v) * -28 }] }
    if (kind === 'slideRight') return { opacity: o, transform: [{ translateX: (1 - v) * 28 }] }
    return { opacity: o, transform: [{ translateY: (1 - v) * 14 }] }
  })

  return <Animated.View style={[style, animated]} pointerEvents={pointerEvents}>{children}</Animated.View>
}
