import { useState } from 'react'
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native'

import { colors, font, radius } from '../core/theme'
import { AppText } from './AppText'

type Props = TextInputProps & {
  label?: string
  hint?: string
  error?: string | null
}

/** A line on an index card. Always sits on paper. */
export function Field({ label, hint, error, style, multiline, ...rest }: Props) {
  const [focused, setFocused] = useState(false)
  return (
    <View style={styles.wrap}>
      {label ? (
        <AppText variant="label" tone="soft">
          {label}
        </AppText>
      ) : null}
      <TextInput
        {...rest}
        multiline={multiline}
        placeholderTextColor={colors.faint}
        selectionColor="rgba(210,56,43,0.3)"
        onFocus={(e) => {
          setFocused(true)
          rest.onFocus?.(e)
        }}
        onBlur={(e) => {
          setFocused(false)
          rest.onBlur?.(e)
        }}
        style={[
          styles.input,
          multiline && styles.multiline,
          { borderColor: error ? colors.danger : focused ? colors.pin : colors.lineStrong },
          style,
        ]}
      />
      {error ? (
        <AppText variant="bodySm" tone="danger">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="bodySm" tone="muted">
          {hint}
        </AppText>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  input: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: font.regular,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.mount,
  },
  multiline: { minHeight: 112, textAlignVertical: 'top' },
})
