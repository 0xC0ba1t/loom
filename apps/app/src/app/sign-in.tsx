import { isClerkAPIResponseError, useClerk, useSSO } from '@clerk/expo'
import { useSignIn, useSignUp } from '@clerk/expo/legacy'
import * as AuthSession from 'expo-auth-session'
import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useEffect, useState } from 'react'
import { Platform, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '../components/AppText'
import { Button } from '../components/Button'
import { Field } from '../components/Field'
import { IconButton } from '../components/IconButton'
import { Pin } from '../components/Pin'
import { PressableScale } from '../components/PressableScale'
import { Rules } from '../components/Rules'
import { Wordmark } from '../components/Wordmark'
import { API_ORIGIN, APP_ORIGIN, AUTH_ENABLED } from '../core/config'
import { useSession } from '../core/store'
import { colors, radius, shadow, space } from '../core/theme'

if (Platform.OS !== 'web') {
  void WebBrowser.maybeCompleteAuthSession()
}

/** Google refuses to sign people in from inside an embedded browser such as the Electron window. */
const inElectron = Platform.OS === 'web' && typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent)

export default function SignInRoute() {
  const insets = useSafeAreaInsets()
  const session = useSession()

  useEffect(() => {
    if (session.signedIn) router.replace('/boards')
  }, [session.signedIn])

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 28 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.top}>
          <PressableScale onPress={() => router.back()} haptic="none" accessibilityLabel="Back">
            <Wordmark size={22} />
          </PressableScale>
          <View style={{ flex: 1 }} />
          <IconButton name="close" label="Close" onPress={() => router.back()} size={44} />
        </View>
        <View style={[styles.card, shadow('lg')]}>
          <Rules top={72} />
          <Pin />
          <View style={styles.margin} />
          <View style={styles.cardBody}>{AUTH_ENABLED ? <AuthForm /> : <SetupPanel />}</View>
        </View>
      </ScrollView>
    </View>
  )
}

