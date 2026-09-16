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

