import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { colors } from '../core/theme'

/**
 * Horizontal index-card rules. Drawn as views (same on every platform) and only as many as fit
 * the parent's measured height, so nothing spills past the card.
 */
export function Rules({ top = 56, gap = 26 }: { top?: number; gap?: number; count?: number }) {
  const [height, setHeight] = useState(0)
  const count = height > top ? Math.floor((height - top - 4) / gap) + 1 : 0
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ position: 'absolute', left: 0, right: 0, top: top + i * gap, height: 1, backgroundColor: colors.cardLine, opacity: 0.5 }} />
      ))}
    </View>
  )
}
