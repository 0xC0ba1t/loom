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

function SetupPanel() {
  return (
    <View style={{ gap: 16 }}>
      <AppText variant="h1" tone="blue">
        Sign-in is not available
      </AppText>
      <AppText variant="body" tone="soft">
        This version of Loom has no accounts yet, so boards are saved on this device only.
      </AppText>
      {__DEV__ ? (
        <View style={styles.setupBox}>
          <AppText variant="label" tone="soft">
            For the developer: to turn accounts on
          </AppText>
          <AppText variant="bodySm" tone="soft">
            1. Create an app at dashboard.clerk.com and switch on email and Google.
          </AppText>
          <AppText variant="bodySm" tone="soft">
            2. Put the publishable key in apps/app/.env as EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY.
          </AppText>
          <AppText variant="bodySm" tone="soft">
            3. Put CLERK_SECRET_KEY in the Vercel project settings and deploy.
          </AppText>
          <AppText variant="meta" tone="muted">
            Server: {API_ORIGIN ? API_ORIGIN.replace(/^https?:\/\//, '') : 'not set'}
          </AppText>
        </View>
      ) : null}
      <Button label="Continue as a guest" variant="primary" size="lg" onPress={() => router.replace('/boards')} fullWidth />
    </View>
  )
}

type Mode = 'signin' | 'signup'
type Step = 'form' | 'verify-signup' | 'factor'
type Factor = { strategy: 'email_code' | 'phone_code' | 'totp' | 'backup_code'; first: boolean; hint: string }

function clerkError(error: unknown): { code?: string; message: string } {
  if (isClerkAPIResponseError(error)) {
    const e = error.errors[0]
    return { code: e?.code, message: e?.longMessage ?? e?.message ?? 'That did not work. Try again.' }
  }
  const v = error as { message?: string }
  return { message: v?.message ?? 'That did not work. Try again.' }
}

function AuthForm() {
  const clerk = useClerk()
  const { signIn, setActive: setActiveSignIn } = useSignIn()
  const { signUp, setActive: setActiveSignUp } = useSignUp()
  const [mode, setMode] = useState<Mode>('signin')
  const [step, setStep] = useState<Step>('form')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [factor, setFactor] = useState<Factor | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const finish = async (sessionId: string | null | undefined, activate?: (o: { session: string }) => Promise<void>) => {
    if (!sessionId) throw new Error('Sign-in finished but no session was created. Try again.')
    await (activate ?? setActiveSignIn)?.({ session: sessionId })
    router.replace('/boards')
  }

  /** Clerk says there is already a session (a previous attempt completed): just switch to it. */
  const switchToExistingSession = async () => {
    const id = clerk.session?.id ?? clerk.client?.lastActiveSessionId ?? clerk.client?.sessions?.[0]?.id
    if (!id) return false
    await clerk.setActive({ session: id })
    router.replace('/boards')
    return true
  }

  const fail = async (err: unknown) => {
    const { code: c, message } = clerkError(err)
    if (c === 'session_exists' && (await switchToExistingSession().catch(() => false))) return
    setError(message)
  }

  const handleSignIn = async (attempt: NonNullable<typeof signIn>) => {
    const status = attempt.status as string
    if (status === 'complete') return finish(attempt.createdSessionId, setActiveSignIn)

    if (status === 'needs_second_factor' || status === 'needs_client_trust') {
      // A new device, or two-step sign-in: Clerk wants a code.
      const list = (attempt.supportedSecondFactors ?? []) as { strategy: string; safeIdentifier?: string; phoneNumberId?: string }[]
      const pick = (s: string) => list.find((f) => f.strategy === s)
      const chosen = pick('email_code') ?? pick('phone_code') ?? pick('totp') ?? pick('backup_code')
      if (!chosen) throw new Error('This account needs a sign-in step that Loom does not support yet. Try Google instead.')
      if (chosen.strategy === 'email_code') await attempt.prepareSecondFactor({ strategy: 'email_code' })
      else if (chosen.strategy === 'phone_code') await attempt.prepareSecondFactor({ strategy: 'phone_code' })
      setFactor({
        strategy: chosen.strategy as Factor['strategy'],
        first: false,
        hint: chosen.strategy === 'totp' ? 'Enter the code from your authenticator app.' : chosen.strategy === 'backup_code' ? 'Enter one of your backup codes.' : `We sent a 6-digit code to ${chosen.safeIdentifier ?? 'you'}. Type it here.`,
      })
      setCode('')
      setStep('factor')
      return
    }

    if (status === 'needs_first_factor') {
      const list = (attempt.supportedFirstFactors ?? []) as { strategy: string; emailAddressId?: string; safeIdentifier?: string }[]
      const f = list.find((x) => x.strategy === 'email_code')
      if (f?.emailAddressId) {
        await attempt.prepareFirstFactor({ strategy: 'email_code', emailAddressId: f.emailAddressId })
        setFactor({ strategy: 'email_code', first: true, hint: `We sent a 6-digit code to ${f.safeIdentifier ?? email}. Type it here.` })
        setCode('')
        setStep('factor')
        return
      }
    }
    if (status === 'needs_new_password') throw new Error('You need to set a new password. Use the Clerk account page, then sign in again.')
    throw new Error(`Sign-in stopped at “${status}”. Try again, or use a different method.`)
  }

  const submit = async () => {
    setError(null)
    setBusy(true)
    try {
      if (!signIn || !signUp) throw new Error('Sign-in is still loading. Try again in a moment.')
      if (mode === 'signin') {
        await handleSignIn(await signIn.create({ identifier: email.trim(), password }))
      } else {
        await signUp.create({ emailAddress: email.trim(), password })
        await signUp.prepareEmailAddressVerification({ strategy: 'email_code' })
        setStep('verify-signup')
      }
    } catch (err) {
      await fail(err)
    } finally {
      setBusy(false)
    }
  }

  const verifySignUp = async () => {
    setError(null)
    setBusy(true)
    try {
      const attempt = await signUp!.attemptEmailAddressVerification({ code: code.trim() })
      if (attempt.status === 'complete') await finish(attempt.createdSessionId, setActiveSignUp)
      else setError('That code did not match. Check the newest email.')
    } catch (err) {
      await fail(err)
    } finally {
      setBusy(false)
    }
  }

  const verifyFactor = async () => {
    if (!factor || !signIn) return
    setError(null)
    setBusy(true)
    try {
      const attempt = factor.first
        ? await signIn.attemptFirstFactor({ strategy: 'email_code', code: code.trim() })
        : await signIn.attemptSecondFactor({ strategy: factor.strategy, code: code.trim() } as never)
      if ((attempt.status as string) === 'complete') await finish(attempt.createdSessionId, setActiveSignIn)
      else await handleSignIn(attempt)
    } catch (err) {
      await fail(err)
    } finally {
      setBusy(false)
    }
  }

  const back = () => {
    setStep('form')
    setCode('')
    setError(null)
  }

  if (step !== 'form') {
    const signUpStep = step === 'verify-signup'
    return (
      <View style={{ gap: 18 }}>
        <View>
          <AppText variant="h1" tone="blue">
            {signUpStep ? 'Check your email' : 'One more step'}
          </AppText>
          <AppText variant="body" tone="soft" style={{ marginTop: 6 }}>
            {signUpStep ? `We sent a 6-digit code to ${email}. Type it here to finish.` : factor?.hint}
          </AppText>
        </View>
        <Field label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" placeholder="123456" autoFocus error={error} onSubmitEditing={() => void (signUpStep ? verifySignUp() : verifyFactor())} />
        <Button label={signUpStep ? 'Create account' : 'Continue'} variant="primary" onPress={() => void (signUpStep ? verifySignUp() : verifyFactor())} loading={busy} fullWidth size="lg" />
        <Button label="Back" variant="quiet" onPress={back} />
      </View>
    )
  }

  return (
    <View style={{ gap: 18 }}>
      <View>
        <AppText variant="h1" tone="blue">
          {mode === 'signin' ? 'Sign in' : 'Create an account'}
        </AppText>
        <AppText variant="body" tone="soft" style={{ marginTop: 6 }}>
          {mode === 'signin' ? 'Your boards are saved to your account.' : 'Save your boards to an account so they follow you to other devices.'}
        </AppText>
      </View>

      <View style={styles.tabs} accessibilityRole="tablist">
        {(['signin', 'signup'] as Mode[]).map((value) => (
          <PressableScale
            key={value}
            onPress={() => {
              setMode(value)
              setError(null)
            }}
            style={[styles.tab, mode === value && styles.tabActive]}
            haptic="none"
          >
            <AppText variant="label" tone={mode === value ? 'ink' : 'muted'} weight={mode === value ? 'bold' : 'medium'}>
              {value === 'signin' ? 'Sign in' : 'New account'}
            </AppText>
          </PressableScale>
        ))}
      </View>

      <View style={{ gap: 14 }}>
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry error={error} onSubmitEditing={() => void submit()} returnKeyType="go" />
      </View>

      <Button label={mode === 'signin' ? 'Sign in' : 'Create account'} variant="primary" onPress={() => void submit()} loading={busy} fullWidth size="lg" />

      <View style={{ gap: 10 }}>
        {inElectron ? (
          <AppText variant="bodySm" tone="muted">
            Google does not allow sign-in from inside a desktop app window. Use your email and password here, or sign in with Google in the web app or on your phone: boards sync to this account everywhere.
          </AppText>
        ) : Platform.OS === 'web' ? (
          <WebGoogle onError={setError} />
        ) : (
          <NativeSso onError={setError} />
        )}
      </View>

      <PressableScale onPress={() => router.replace('/boards')} haptic="none" style={{ alignSelf: 'flex-start', paddingVertical: 6 }}>
        <AppText variant="label" tone="blue" style={{ textDecorationLine: 'underline' }}>
          Skip for now and use Loom as a guest
        </AppText>
      </PressableScale>
    </View>
  )
}

/** Web: send the browser to Google and back to /sso-callback, which finishes the sign-in. */
function WebGoogle({ onError }: { onError: (m: string | null) => void }) {
  const { signIn } = useSignIn()
  const [busy, setBusy] = useState(false)
  return (
    <Button
      label="Continue with Google"
      variant="secondary"
      size="lg"
      fullWidth
      loading={busy}
      onPress={() => {
        if (!signIn) return onError('Sign-in is still loading. Try again in a moment.')
        setBusy(true)
        onError(null)
        signIn
          .authenticateWithRedirect({ strategy: 'oauth_google', redirectUrl: `${APP_ORIGIN}/sso-callback`, redirectUrlComplete: `${APP_ORIGIN}/boards` })
          .catch((e: unknown) => {
            setBusy(false)
            onError(clerkError(e).message)
          })
      }}
    />
  )
}

/** Android and iOS: Clerk's SSO flow in the system browser, returning to the loom:// link. */
function NativeSso({ onError }: { onError: (m: string | null) => void }) {
  const { startSSOFlow } = useSSO()
  const [busy, setBusy] = useState<string | null>(null)

  const run = async (strategy: 'oauth_google' | 'oauth_apple') => {
    setBusy(strategy)
    onError(null)
    try {
      const redirectUrl = AuthSession.makeRedirectUri({ scheme: 'loom', path: 'sso-callback' })
      const { createdSessionId, setActive } = await startSSOFlow({ strategy, redirectUrl })
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId })
        router.replace('/boards')
      } else {
        onError('That sign-in was cancelled or needs another step.')
      }
    } catch (e) {
      const { code, message } = clerkError(e)
      onError(code === 'session_exists' ? 'You are already signed in. Close this screen.' : message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <Button label="Continue with Google" variant="secondary" size="lg" fullWidth loading={busy === 'oauth_google'} onPress={() => void run('oauth_google')} />
      {Platform.OS === 'ios' ? <Button label="Continue with Apple" variant="secondary" size="lg" fullWidth loading={busy === 'oauth_apple'} onPress={() => void run('oauth_apple')} /> : null}
    </>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.walnut },
  scroll: { flexGrow: 1, paddingHorizontal: space.lg },
  top: { width: '100%', maxWidth: 520, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', height: 56, marginBottom: 12 },
  card: { width: '100%', maxWidth: 520, alignSelf: 'center', backgroundColor: colors.card, borderRadius: radius.xs, marginTop: 12 },
  margin: { position: 'absolute', top: 0, bottom: 0, left: 30, width: 1.5, backgroundColor: 'rgba(210,56,43,0.45)' },
  cardBody: { paddingVertical: 32, paddingRight: 28, paddingLeft: 52 },
  tabs: { flexDirection: 'row', gap: 6 },
  tab: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1, borderColor: 'transparent' },
  tabActive: { borderColor: colors.lineStrong, backgroundColor: colors.mount },
  setupBox: { gap: 8, padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.mount },
})
