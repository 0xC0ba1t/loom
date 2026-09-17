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

