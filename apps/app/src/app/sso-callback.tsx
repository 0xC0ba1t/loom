import { useClerk } from '@clerk/expo'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { AppText } from '../components/AppText'
import { Button } from '../components/Button'
import { colors } from '../core/theme'

/**
 * Where Google sends the browser back to on web. Clerk finishes the sign-in (or creates the account
 * if it is the first time) and then we go to the boards. On Android the system browser returns to
 * the app through the loom:// link and this screen is only a brief landing.
 */
export default function SsoCallback() {
  const clerk = useClerk()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    clerk
      .handleRedirectCallback(
        { signInFallbackRedirectUrl: '/boards', signUpFallbackRedirectUrl: '/boards', signInForceRedirectUrl: '/boards', signUpForceRedirectUrl: '/boards' },
        async (to: string) => {
          if (live) router.replace((to.startsWith('http') ? new URL(to).pathname : to) as '/boards')
        },
      )
      .catch((e: unknown) => live && setError(e instanceof Error ? e.message : 'Sign-in could not be finished.'))
    return () => {
      live = false
    }
  }, [clerk])

  return (
    <View style={styles.root}>
      {error ? (
        <>
          <AppText variant="h2" tone="light">
            Sign-in did not finish
          </AppText>
          <AppText variant="body" tone="lightMuted" style={{ textAlign: 'center' }}>
            {error}
          </AppText>
          <Button label="Back to sign in" variant="onDark" onPress={() => router.replace('/sign-in')} />
        </>
      ) : (
        <>
          <ActivityIndicator color={colors.pin} />
          <AppText variant="body" tone="lightMuted">
            Signing you in…
          </AppText>
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({ root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 32, backgroundColor: colors.walnut } })
