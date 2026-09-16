import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native'

import { colors, radius } from '../core/theme'
import { Icon, type IconName } from './Icon'
import { PressableScale } from './PressableScale'

type Props = {
  name: IconName
  label: string
  onPress?: () => void
  size?: number
  /** dark = on walnut, light = on paper. */
  tone?: 'dark' | 'light'
  active?: boolean
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  /** Shortcut for the tooltip, e.g. "Ctrl Z". The label is the tooltip text. */
  keys?: string
  tipSide?: 'top' | 'bottom' | 'left'
}

export function IconButton({ name, label, onPress, size = 38, tone = 'dark', active, disabled, style, keys, tipSide = 'bottom' }: Props) {
  const color = active ? colors.pin : tone === 'dark' ? colors.light : colors.ink
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      tip={label}
      tipKeys={keys}
      tipSide={tipSide}
      hoverStyle={{ backgroundColor: tone === 'dark' ? colors.walnutRaised : 'rgba(36,29,21,0.07)' }}
      hitSlop={Math.max(6, Math.ceil((44 - size) / 2))}
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderColor: tone === 'dark' ? colors.walnutLine : colors.line,
        },
        style,
      ]}
    >
      <Icon name={name} size={Math.round(size * 0.48)} color={color} />
    </PressableScale>
  )
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: radius.md },
})
