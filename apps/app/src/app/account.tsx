import { router } from 'expo-router'
import { Platform, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '../components/AppText'
import { Avatar } from '../components/Avatar'
import { Button } from '../components/Button'
import { IconButton } from '../components/IconButton'
import { PressableScale } from '../components/PressableScale'
import { SyncPill } from '../components/SyncPill'
import { Wordmark } from '../components/Wordmark'
import { AUTH_ENABLED, API_ORIGIN } from '../core/config'
import { useLoom, useSession } from '../core/store'
import { Rules } from '../components/Rules'
import { Pin } from '../components/Pin'
import { colors, radius, shadow, space } from '../core/theme'

export default function AccountScreen() {
  const session = useSession()
  const store = useLoom()
  const insets = useSafeAreaInsets()

  const signOut = async () => {
    await session.signOut()
    router.replace('/boards')
  }

  const host = API_ORIGIN.replace(/^https?:\/\//, '')

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 30 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.top}>
          <PressableScale onPress={() => router.back()} haptic="none" accessibilityLabel="Back">
            <Wordmark size={22} />
          </PressableScale>
          <View style={{ flex: 1 }} />
          <IconButton name="close" label="Close" onPress={() => router.back()} size={34} />
        </View>

        <View style={[styles.card, shadow('lg')]}>
          <Rules top={72} />
          <Pin />
          <View style={styles.margin} />
          <View style={styles.body}>
            {!AUTH_ENABLED || !session.signedIn ? (
              <>
                <AppText variant="h1" tone="blue">
                  You are using Loom as a guest
                </AppText>
                <AppText variant="body" tone="soft">
                  Your {store.boards.length} {store.boards.length === 1 ? 'board is' : 'boards are'} saved on this device only. If you clear the app’s data or switch phones, they are gone.
                </AppText>
                <View style={styles.actions}>
                  {AUTH_ENABLED ? <Button label="Sign in to save them" variant="primary" onPress={() => router.replace('/sign-in')} /> : null}
                  <Button label="Back to boards" onPress={() => router.replace('/boards')} />
                </View>
                {!AUTH_ENABLED ? (
                  <AppText variant="bodySm" tone="muted">
                    Sign-in is not set up in this build.
                  </AppText>
                ) : null}
              </>
            ) : (
              <>
                <View style={styles.profile}>
                  <Avatar name={session.name} imageUrl={session.imageUrl} size={56} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="h2" tone="blue">
                      {session.name ?? 'Your account'}
                    </AppText>
                    <AppText variant="bodySm" tone="muted">
                      {session.email}
                    </AppText>
                  </View>
                </View>

                <View style={styles.statusRow}>
                  <SyncPill status={store.sync} guest={false} onPress={store.retrySync} />
                </View>
                <AppText variant="body" tone="soft">
                  {store.boards.length} {store.boards.length === 1 ? 'board' : 'boards'} on this account. Changes are saved a moment after you stop moving things.
                </AppText>

                <View style={styles.facts}>
                  <Fact label="Server" value={host} />
                  <Fact label="Stays signed in with" value={Platform.OS === 'web' ? 'a browser cookie' : 'the device keychain'} />
                  <Fact label="Ideas per day" value="20" />
                </View>

                <View style={styles.actions}>
                  <Button label="Back to boards" variant="primary" onPress={() => router.replace('/boards')} />
                  <Button label="Save now" onPress={store.retrySync} />
                  <Button label="Sign out" variant="danger" onPress={() => void signOut()} />
                </View>
                <AppText variant="bodySm" tone="muted">
                  Signing out removes this device’s copy of your boards. They stay on your account.
                </AppText>
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  )
}

