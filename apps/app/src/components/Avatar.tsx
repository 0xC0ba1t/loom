import { Image } from 'expo-image'
import { StyleSheet, View } from 'react-native'

import { colors, font, radius } from '../core/theme'
import { AppText } from './AppText'

type Props = { name?: string | null; imageUrl?: string | null; size?: number }

export function Avatar({ name, imageUrl, size = 34 }: Props) {
  const initials = (name ?? '')
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <View style={[styles.base, { width: size, height: size, borderRadius: radius.md }]}>
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={{ width: size, height: size }} contentFit="cover" />
      ) : (
        <AppText style={{ fontFamily: font.bold, fontSize: size * 0.38, color: colors.ink }}>{initials || '?'}</AppText>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.walnutLine,
  },
})
