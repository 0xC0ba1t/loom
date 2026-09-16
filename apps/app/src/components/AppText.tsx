import { Text, type TextProps, type TextStyle } from 'react-native'

import { useA11y } from '../core/a11y'
import { colors, font, type } from '../core/theme'

type Variant = keyof typeof type
/** ink/soft/muted/faint sit on paper; light/lightMuted sit on walnut. */
type Tone = 'ink' | 'soft' | 'muted' | 'faint' | 'light' | 'lightMuted' | 'pin' | 'blue' | 'danger' | 'success'

const tones: Record<Tone, string> = {
  ink: colors.ink,
  soft: colors.inkSoft,
  muted: colors.muted,
  faint: colors.faint,
  light: colors.light,
  lightMuted: colors.lightMuted,
  pin: colors.pin,
  blue: colors.blue,
  danger: colors.danger,
  success: colors.success,
}

/** High contrast: secondary tones step up to the primary ink. */
const HC: Partial<Record<Tone, string>> = { muted: colors.ink, faint: colors.inkSoft, soft: colors.ink, lightMuted: colors.light }

const families = {
  light: font.light,
  regular: font.regular,
  medium: font.medium,
  bold: font.bold,
  black: font.black,
  italic: font.italic,
} as const

type Props = TextProps & {
  variant?: Variant
  tone?: Tone
  weight?: keyof typeof families
  align?: TextStyle['textAlign']
  size?: number
  lineHeight?: number
  tracking?: number
}

export function AppText({ variant = 'body', tone = 'ink', weight, align, size, lineHeight, tracking, style, ...rest }: Props) {
  const base = type[variant] as TextStyle
  const { highContrast } = useA11y()
  const color = highContrast ? (HC[tone] ?? tones[tone]) : tones[tone]
  return (
    <Text
      {...rest}
      style={[
        base,
        { color },
        weight ? { fontFamily: families[weight] } : null,
        align ? { textAlign: align } : null,
        size ? { fontSize: size } : null,
        lineHeight ? { lineHeight } : null,
        tracking !== undefined ? { letterSpacing: tracking } : null,
        style,
      ]}
    />
  )
}
