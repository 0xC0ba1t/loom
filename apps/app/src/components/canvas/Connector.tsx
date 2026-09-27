import { memo } from 'react'
import { View } from 'react-native'
import Svg, { Path, Polygon } from 'react-native-svg'

import { connectorShape, type Pt } from '../../core/geometry'
import { colors } from '../../core/theme'
import type { Item } from '../../core/types'
import { AppText } from '../AppText'

/** A line or arrow between two items, drawn in world space inside a box that just fits it. */
export const Connector = memo(function Connector({ conn, items, origin, selected }: { conn: Item; items: Item[]; origin: number; selected: boolean }) {
  const shape = connectorShape(conn, items)
  if (!shape) return null
  const w = conn.borderWidth ?? 3
  const color = conn.borderColor ?? '#2A2118'
  const pad = 36 + w * 2
  const pts = [shape.a, shape.b, ...(shape.control ? [shape.control] : [])]
  const minX = Math.min(...pts.map((p) => p.x)) - pad
  const minY = Math.min(...pts.map((p) => p.y)) - pad
  const maxX = Math.max(...pts.map((p) => p.x)) + pad
  const maxY = Math.max(...pts.map((p) => p.y)) + pad
  const L = (p: Pt) => `${p.x - minX} ${p.y - minY}`
  const d = shape.control ? `M ${L(shape.a)} Q ${L(shape.control)} ${L(shape.b)}` : `M ${L(shape.a)} L ${L(shape.b)}`

  const head = (tip: Pt, from: Pt) => {
    const ang = Math.atan2(tip.y - from.y, tip.x - from.x)
    const len = 10 + w * 2.2
    const half = 5 + w * 1.1
    const bx = tip.x - Math.cos(ang) * len
    const by = tip.y - Math.sin(ang) * len
    const nx = -Math.sin(ang) * half
    const ny = Math.cos(ang) * half
    return [tip, { x: bx + nx, y: by + ny }, { x: bx - nx, y: by - ny }].map(L).map((s) => s.replace(' ', ',')).join(' ')
  }
  const aim = shape.control ?? shape.a
  const aimEnd = shape.control ?? shape.b

  return (
    <View style={{ position: 'absolute', left: origin + minX, top: origin + minY, width: maxX - minX, height: maxY - minY, opacity: conn.opacity ?? 1 }} pointerEvents="none" accessibilityLabel={conn.text ? `Connection: ${conn.text}` : 'Connection'}>
      <Svg width={maxX - minX} height={maxY - minY}>
        {selected ? <Path d={d} stroke={colors.pin} strokeWidth={w + 8} strokeOpacity={0.35} fill="none" strokeLinecap="round" /> : null}
        <Path d={d} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeDasharray={conn.dash ? `${w * 2.5} ${w * 2}` : undefined} />
        {conn.arrow === 'end' || conn.arrow === 'both' ? <Polygon points={head(shape.b, aimEnd)} fill={color} /> : null}
        {conn.arrow === 'both' ? <Polygon points={head(shape.a, aim)} fill={color} /> : null}
      </Svg>
      {conn.text ? (
        <View style={{ position: 'absolute', left: shape.mid.x - minX, top: shape.mid.y - minY, transform: [{ translateX: '-50%' }, { translateY: '-50%' }] as never, backgroundColor: colors.card, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, borderWidth: 1, borderColor: colors.line }}>
          <AppText variant="meta" tone="blue" style={{ fontSize: conn.fontSize ?? 13 }}>
            {conn.text}
          </AppText>
        </View>
      ) : null}
    </View>
  )
})
