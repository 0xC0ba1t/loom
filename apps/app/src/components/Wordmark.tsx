import { StyleSheet, View } from 'react-native'

import { colors, font } from '../core/theme'
import { AppText } from './AppText'

type Props = { size?: number; tone?: 'light' | 'ink' }

/** The word, with a push-pin where the dot of an i would be. */
export function Wordmark({ size = 24, tone = 'light' }: Props) {
  return (
    <View style={styles.row} accessibilityLabel="Loom" accessibilityRole="header">
      <View style={{ width: size * 0.42, height: size * 0.42, borderRadius: size, backgroundColor: colors.pin, marginTop: size * 0.12 }} />
      <AppText
        style={{
          fontFamily: font.black,
          fontSize: size,
          lineHeight: size * 1.1,
          letterSpacing: -size * 0.04,
          color: tone === 'light' ? colors.light : colors.ink,
        }}
      >
        Loom
      </AppText>
    </View>
  )
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 7 } })
