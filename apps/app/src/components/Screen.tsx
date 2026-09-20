import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { colors, space } from '../core/theme'

type Props = {
  children: React.ReactNode
  /** Content is centred and capped on desktop web. */
  maxWidth?: number
  padded?: boolean
  edges?: ('top' | 'bottom' | 'left' | 'right')[]
  style?: StyleProp<ViewStyle>
}

/** A walnut page. */
export function Screen({ children, maxWidth = 1180, padded = true, edges = ['top'], style }: Props) {
  return (
    <SafeAreaView style={[styles.safe, style]} edges={edges}>
      <View style={[styles.inner, { maxWidth, paddingHorizontal: padded ? space.xl : 0 }]}>{children}</View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.walnut },
  inner: { flex: 1, width: '100%', alignSelf: 'center' },
})
