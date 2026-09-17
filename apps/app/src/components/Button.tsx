import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'

import { colors, font, radius } from '../core/theme'
import { AppText } from './AppText'
import { Icon, type IconName } from './Icon'
import { PressableScale } from './PressableScale'

/**
 * primary: the push-pin red action, one per screen.
 * secondary: outlined, for paper surfaces.
 * onDark: outlined, for the walnut shell.
 * quiet: text only.
 * danger: outlined red.
 */
type Variant = 'primary' | 'secondary' | 'onDark' | 'quiet' | 'danger'
type Size = 'sm' | 'md' | 'lg'

type Props = {
  label: string
  onPress?: () => void
  variant?: Variant
  size?: Size
  icon?: IconName
  loading?: boolean
  disabled?: boolean
  fullWidth?: boolean
  style?: StyleProp<ViewStyle>
}

const skins: Record<Variant, { bg: string; border: string; text: string }> = {
  primary: { bg: colors.pin, border: colors.pinDeep, text: '#FFFFFF' },
  secondary: { bg: 'transparent', border: colors.lineStrong, text: colors.ink },
  onDark: { bg: 'transparent', border: colors.walnutLine, text: colors.light },
  quiet: { bg: 'transparent', border: 'transparent', text: colors.inkSoft },
  danger: { bg: 'transparent', border: colors.danger, text: colors.danger },
}

const heights: Record<Size, number> = { sm: 40, md: 46, lg: 52 }
const padding: Record<Size, number> = { sm: 14, md: 18, lg: 24 }

export function Button({ label, onPress, variant = 'secondary', size = 'md', icon, loading, disabled, fullWidth, style }: Props) {
  const skin = skins[variant]
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      scaleTo={0.98}
      hoverStyle={{ backgroundColor: variant === 'primary' ? colors.pinDeep : variant === 'onDark' ? colors.walnutRaised : variant === 'danger' ? 'rgba(169,42,32,0.08)' : 'rgba(36,29,21,0.06)' }}
      style={[
        styles.base,
        { height: heights[size], paddingHorizontal: padding[size], backgroundColor: skin.bg, borderColor: skin.border },
        fullWidth && styles.full,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={skin.text} />
      ) : (
        <View style={styles.inner}>
          {icon ? <Icon name={icon} size={size === 'sm' ? 15 : 17} color={skin.text} /> : null}
          <AppText style={{ color: skin.text, fontFamily: font.bold, fontSize: size === 'sm' ? 13.5 : 15 }} numberOfLines={1}>
            {label}
          </AppText>
        </View>
      )}
    </PressableScale>
  )
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  full: { width: '100%' },
  inner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
})
