import { Image } from 'expo-image'
import { useState } from 'react'
import { Platform, StyleSheet, View } from 'react-native'

import { Pin } from './Pin'
import { imageSource } from '../core/library'
import { NOTE_HEX, colors, radius, shadow } from '../core/theme'
import type { Board, Item } from '../core/types'
import { AppText } from './AppText'
import { Icon } from './Icon'
import { PressableScale } from './PressableScale'

/** A tiny cork board showing where everything sits. */
export function BoardPreview({ board, width, height }: { board: Board; width: number; height: number }) {
  const items = board.items.filter((i) => i.kind !== 'connector' && !i.hidden)
  if (!items.length) {
    return (
      <View style={[styles.corkEmpty, { width, height }]}>
        <AppText variant="bodySm" style={{ color: 'rgba(36,29,21,0.62)' }}>
          Nothing pinned yet
        </AppText>
      </View>
    )
  }

  const minX = Math.min(...items.map((i) => i.x))
  const minY = Math.min(...items.map((i) => i.y))
  const maxX = Math.max(...items.map((i) => i.x + i.w))
  const maxY = Math.max(...items.map((i) => i.y + i.h))
  const pad = 22
  const bw = Math.max(maxX - minX, 1)
  const bh = Math.max(maxY - minY, 1)
  const scale = Math.min((width - pad * 2) / bw, (height - pad * 2) / bh, 0.5)
  const ox = width / 2 - ((minX + maxX) / 2) * scale
  const oy = height / 2 - ((minY + maxY) / 2) * scale

  return (
    <View style={{ width, height, overflow: 'hidden', backgroundColor: colors.cork }}>
      {items.map((item) => (
        <PreviewItem key={item.id} item={item} scale={scale} ox={ox} oy={oy} />
      ))}
    </View>
  )
}

function PreviewItem({ item, scale, ox, oy }: { item: Item; scale: number; ox: number; oy: number }) {
  const style = {
    position: 'absolute' as const,
    left: ox + item.x * scale,
    top: oy + item.y * scale,
    width: item.w * scale,
    height: item.h * scale,
    transform: [{ rotate: `${item.rotation}deg` }],
  }
  const mount = Math.max(1.5, 6 * scale)
  if (item.kind === 'image') {
    const source = imageSource(item)
    return (
      <View style={[style, { backgroundColor: colors.mount, padding: mount }]}>
        {source ? <Image source={source} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : null}
      </View>
    )
  }
  if (item.kind === 'swatch') {
    return (
      <View style={[style, { flexDirection: 'row', backgroundColor: colors.mount, padding: mount }]}>
        {(item.colors ?? []).map((hex, i) => (
          <View key={`${hex}-${i}`} style={{ flex: 1, backgroundColor: hex }} />
        ))}
      </View>
    )
  }
  if (item.kind === 'note') {
    return <View style={[style, { backgroundColor: NOTE_HEX[item.color ?? 'butter'] }]} />
  }
  return (
    <View style={[style, { justifyContent: 'center' }]}>
      <View style={{ height: Math.max(2, 9 * scale), width: '90%', backgroundColor: colors.ink, opacity: 0.7 }} />
    </View>
  )
}

type CardProps = {
  board: Board
  width: number
  onPress: () => void
  onMore: () => void
}

export function BoardCard({ board, width, onPress, onMore }: CardProps) {
  const previewHeight = Math.round(width * 0.68)
  const count = board.items.length
  const [hover, setHover] = useState(false)
  return (
    <View style={{ width }}>
      <View style={[styles.card, hover ? shadow('lg') : shadow('md'), hover && { transform: [{ translateY: -4 }, { rotate: '-0.4deg' }] }, lift]}>
        <Pin />
        <PressableScale onPress={onPress} onHover={setHover} scaleTo={0.99} accessibilityLabel={`Open ${board.name}`}>
          <BoardPreview board={board} width={width - 20} height={previewHeight} />
          <View style={styles.meta}>
            <AppText variant="h3" numberOfLines={1}>
              {board.name}
            </AppText>
            <AppText variant="meta" tone="muted" style={{ marginTop: 2 }}>
              {count} {count === 1 ? 'piece' : 'pieces'} · {timeAgo(board.updatedAt)}
            </AppText>
          </View>
        </PressableScale>
        <PressableScale onPress={onMore} hitSlop={10} accessibilityLabel={`Options for ${board.name}`} style={styles.more} haptic="none">
          <Icon name="more" size={18} color={colors.inkSoft} />
        </PressableScale>
      </View>
    </View>
  )
}

function timeAgo(at: number) {
  const minutes = Math.round((Date.now() - at) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  return days === 1 ? 'yesterday' : `${days} days ago`
}

const lift = (Platform.OS === 'web' ? { transitionProperty: 'transform, box-shadow', transitionDuration: '180ms', transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' } : {}) as object

const styles = StyleSheet.create({
  card: { backgroundColor: colors.mount, padding: 10, borderRadius: radius.xs },
  corkEmpty: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cork },
  meta: { paddingTop: 12, paddingBottom: 4, paddingHorizontal: 2, paddingRight: 40 },
  more: { position: 'absolute', right: 8, bottom: 6, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
})
