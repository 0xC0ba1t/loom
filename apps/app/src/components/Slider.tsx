/* eslint-disable react-hooks/refs -- the gesture callbacks read the measured width from a ref */
import { useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'

import { colors } from '../core/theme'
import { AppText } from './AppText'

type Props = {
  label: string
  value: number
  min: number
  max: number
  step?: number
  /** Value the slider snaps back to on double tap of the label. */
  neutral?: number
  format?: (v: number) => string
  onChange: (v: number) => void
}

/** A small slider that works with mouse and touch. */
export function Slider({ label, value, min, max, step = 0.01, neutral, format, onChange }: Props) {
  const [width, setWidth] = useState(0)
  const widthRef = useRef(0)
  const frac = (value - min) / (max - min || 1)

  const set = (x: number) => {
    const w = widthRef.current
    if (!w) return
    const raw = min + Math.min(1, Math.max(0, x / w)) * (max - min)
    const snapped = Math.round(raw / step) * step
    onChange(Number(snapped.toFixed(4)))
  }

  const gesture = Gesture.Pan()
    .runOnJS(true)
    .minDistance(0)
    .onStart((e) => set(e.x))
    .onUpdate((e) => set(e.x))

  return (
    <View style={styles.row}>
      <View style={styles.head}>
        <AppText variant="bodySm" tone="soft" onPress={neutral !== undefined ? () => onChange(neutral) : undefined}>
          {label}
        </AppText>
        <AppText variant="meta" tone="muted">
          {format ? format(value) : String(Math.round(value * 100) / 100)}
        </AppText>
      </View>
      <GestureDetector gesture={gesture}>
        <View style={styles.hit} onLayout={(e) => {
            widthRef.current = e.nativeEvent.layout.width
            setWidth(e.nativeEvent.layout.width)
          }} accessibilityRole="adjustable" accessibilityValue={{ min, max, now: value }}>
          <View style={styles.track} />
          <View style={[styles.fill, { width: `${frac * 100}%` }]} />
          <View style={[styles.knob, { left: `${frac * 100}%` }]} />
        </View>
      </GestureDetector>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { gap: 2 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hit: { height: 28, justifyContent: 'center' },
  track: { height: 4, borderRadius: 2, backgroundColor: 'rgba(36,29,21,0.16)' },
  fill: { position: 'absolute', left: 0, height: 4, borderRadius: 2, backgroundColor: colors.pin },
  knob: {
    position: 'absolute',
    marginLeft: -8,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.mount,
    borderWidth: 2,
    borderColor: colors.pin,
  },
})
