import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'

import { colors } from '../core/theme'

/** A push-pin seen from above: red head, a highlight, and a cast shadow. Centred on its parent's top edge. */
export function Pin({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[styles.pin, style]}>
      <View style={styles.highlight} />
    </View>
  )
}

const styles = StyleSheet.create({
  pin: {
    position: 'absolute',
    top: -8,
    left: '50%',
    marginLeft: -9,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.pin,
    borderWidth: 1,
    borderColor: colors.pinDeep,
    zIndex: 3,
    boxShadow: '2px 4px 4px rgba(20,14,8,0.45)',
  } as ViewStyle,
  highlight: { position: 'absolute', top: 3, left: 4, width: 5, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.55)' },
})
