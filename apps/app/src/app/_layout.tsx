import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { Platform } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { Analytics } from '@vercel/analytics/react'

import { ToastProvider } from '../components/Toast'
import { AuthProvider } from '../core/auth'
import { LoomProvider } from '../core/store'
import { A11yProvider } from '../core/a11y'
import { TutorialProvider } from '../core/tutorial'
import { colors } from '../core/theme'
import '../global.css'

void SplashScreen.preventAutoHideAsync().catch(() => {})

/** Native loads the OTFs through expo-font; web gets the same families from CSS. */
const nativeFonts = {
  'Satoshi-Light': require('../../assets/fonts/Satoshi-Light.otf'),
  'Satoshi-Regular': require('../../assets/fonts/Satoshi-Regular.otf'),
  'Satoshi-Medium': require('../../assets/fonts/Satoshi-Medium.otf'),
  'Satoshi-Bold': require('../../assets/fonts/Satoshi-Bold.otf'),
  'Satoshi-Black': require('../../assets/fonts/Satoshi-Black.otf'),
  'Satoshi-Italic': require('../../assets/fonts/Satoshi-Italic.otf'),
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts(Platform.OS === 'web' ? {} : nativeFonts)

  useEffect(() => {
    if (fontsLoaded) void SplashScreen.hideAsync().catch(() => {})
  }, [fontsLoaded])

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <LoomProvider>
            <A11yProvider>
            <TutorialProvider>
            <ToastProvider>
              <StatusBar style="light" />
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.walnut },
                  animation: 'fade',
                }}
              >
                <Stack.Screen name="index" />
                <Stack.Screen name="boards" />
                <Stack.Screen name="board/[id]" options={{ animation: 'fade' }} />
                <Stack.Screen
                  name="sign-in"
                  options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
                />
                <Stack.Screen name="sso-callback" />
                <Stack.Screen name="account" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
              </Stack>
              {Platform.OS === 'web' && <Analytics />}
            </ToastProvider>
            </TutorialProvider>
            </A11yProvider>
          </LoomProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
