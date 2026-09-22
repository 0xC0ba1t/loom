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

