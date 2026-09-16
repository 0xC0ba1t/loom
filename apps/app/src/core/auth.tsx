import { ClerkProvider, useAuth, useUser } from '@clerk/expo'
import { tokenCache as nativeTokenCache } from '@clerk/expo/token-cache'
import { useMemo, type ReactNode } from 'react'
import { Platform } from 'react-native'

import { AUTH_ENABLED, CLERK_PUBLISHABLE_KEY } from './config'
import { GuestSessionProvider, SessionContextBridge, type Session } from './store'

/** Sessions are cached in the OS keychain on native; on web the browser handles the cookie. */
const tokenCache = Platform.OS === 'web' ? undefined : nativeTokenCache

function ClerkSession({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId, getToken, signOut } = useAuth()
  const { user } = useUser()

  const value = useMemo<Session>(
    () => ({
      enabled: true,
      loaded: isLoaded,
      signedIn: Boolean(isSignedIn),
      userId: userId ?? null,
      name: user?.fullName ?? user?.firstName ?? user?.username ?? null,
      email: user?.primaryEmailAddress?.emailAddress ?? null,
      imageUrl: user?.imageUrl ?? null,
      getToken: async () => {
        try {
          return await getToken()
        } catch {
          return null
        }
      },
      signOut: async () => {
        await signOut()
      },
    }),
    [isLoaded, isSignedIn, userId, user, getToken, signOut],
  )

  return <SessionContextBridge value={value}>{children}</SessionContextBridge>
}

/**
 * Clerk when a publishable key is configured, guest mode otherwise. The rest
 * of the app always sees the same session shape, so nothing has to care.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  if (!AUTH_ENABLED) return <GuestSessionProvider>{children}</GuestSessionProvider>
  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} tokenCache={tokenCache}>
      <ClerkSession>{children}</ClerkSession>
    </ClerkProvider>
  )
}
