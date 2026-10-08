import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'

import { ORIGIN, type CanvasView } from './canvas/Canvas'
import { bounds } from '../core/geometry'
import { colors, NOTE_HEX, radius, shadow } from '../core/theme'
import type { Item } from '../core/types'

const W = 196
const H = 124

type Props = { items: Item[]; view: CanvasView; selectedIds: string[]; onNavigate: (worldX: number, worldY: number) => void }

/** A small map of the whole board with the visible area outlined. Drag it to move around. */
export function Minimap({ items, view, selectedIds, onNavigate }: Props) {
  const [active, setActive] = useState(false)
  const vx = (0 - view.tx) / view.zoom - ORIGIN
  const vy = (0 - view.ty) / view.zoom - ORIGIN
  const vw = view.w / view.zoom
  const vh = view.h / view.zoom

  const rects = items.filter((i) => !i.hidden && i.kind !== 'connector').map((i) => ({ item: i, b: bounds(i) }))
  const xs = [vx, vx + vw, ...rects.flatMap((r) => [r.b.x, r.b.x + r.b.w])]
  const ys = [vy, vy + vh, ...rects.flatMap((r) => [r.b.y, r.b.y + r.b.h])]
  const pad = 60
  const minX = Math.min(...xs) - pad
  const minY = Math.min(...ys) - pad
  const maxX = Math.max(...xs) + pad
  const maxY = Math.max(...ys) + pad
  const k = Math.min(W / (maxX - minX), H / (maxY - minY))
  const ox = (W - (maxX - minX) * k) / 2
  const oy = (H - (maxY - minY) * k) / 2
  const sx = (x: number) => ox + (x - minX) * k
  const sy = (y: number) => oy + (y - minY) * k

  const nav = (x: number, y: number) => onNavigate((x - ox) / k + minX, (y - oy) / k + minY)
  const gesture = Gesture.Pan()
    .runOnJS(true)
    .minDistance(0)
    .onStart((e) => {
      setActive(true)
      nav(e.x, e.y)
    })
    .onUpdate((e) => nav(e.x, e.y))
    .onFinalize(() => setActive(false))

  return (
    <GestureDetector gesture={gesture}>
      <View style={[styles.box, shadow('md'), active && { borderColor: colors.pin }]} accessibilityLabel="Minimap. Drag to move around the board." accessibilityRole="adjustable">
        {rects.map(({ item, b }) => (
          <View
            key={item.id}
            style={{
              position: 'absolute',
              left: sx(b.x),
              top: sy(b.y),
              width: Math.max(2, b.w * k),
              height: Math.max(2, b.h * k),
              backgroundColor: selectedIds.includes(item.id) ? colors.pin : item.kind === 'note' ? (item.fill ?? NOTE_HEX[item.color ?? 'butter']) : item.kind === 'text' ? colors.walnut : item.kind === 'frame' ? 'rgba(243,233,218,0.25)' : item.kind === 'shape' ? (item.fill ?? '#8A6540') : 'rgba(243,233,218,0.78)',
              opacity: 0.9,
            }}
          />
        ))}
        <View style={[styles.view, { left: sx(vx), top: sy(vy), width: vw * k, height: vh * k }]} />
      </View>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({
  box: { width: W, height: H, backgroundColor: colors.walnut, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.walnutLine, overflow: 'hidden' },
  view: { position: 'absolute', borderWidth: 1.5, borderColor: colors.light, backgroundColor: 'rgba(243,233,218,0.1)' },
})
