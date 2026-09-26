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

