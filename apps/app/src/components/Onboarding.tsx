import { router } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { AUTH_ENABLED } from '../core/config'
import { useSession } from '../core/store'
import { colors, radius } from '../core/theme'
import { isTouchDevice, useTutorial } from '../core/tutorial'
import { AppText } from './AppText'
import { Button } from './Button'
import { Icon, type IconName } from './Icon'
import { Sheet } from './Sheet'

type Props = { onOpenProvider?: () => void }

/** The first-run welcome: four short pages, then an optional tour on a real board. */
export function Onboarding({ onOpenProvider }: Props) {
  const t = useTutorial()
  const session = useSession()
  const [page, setPage] = useState(0)
  const visible = t.ready && !t.onboarded
  const touch = isTouchDevice
  const last = 3

  const finish = (tour: boolean) => {
    t.finishOnboarding()
    setPage(0)
    if (tour) t.startTour()
  }

  const pages: { title: string; body: React.ReactNode }[] = [
    {
      title: 'Welcome to Loom',
      body: (
        <>
          <AppText variant="body" tone="soft">
            Loom is a board you can zoom and drag. Pin up pictures, notes and colours for a room, a trip or an outfit, and move them around until it looks right.
          </AppText>
          <Point icon="image" text="Add your own photos, notes, headings and shapes." />
          <Point icon="hand" text="The board has no edges. Zoom out to see everything, zoom in to look closely." />
          <Point icon="settings" text="Change colours, borders, filters and more for every item." />
        </>
      ),
    },
    {
      title: 'Where your boards are saved',
      body: (
        <>
          <AppText variant="body" tone="soft">
            You do not need an account. Without one, your boards are saved on this device only, so clearing the app’s data removes them.
          </AppText>
          <Point icon="lock" text="Make a backup any time from the board menu (Export backup)." />
          <Point icon="cloud" text={AUTH_ENABLED ? 'Sign in and your boards are saved to your account and follow you to other devices.' : 'Saving to an account is not switched on in this version.'} />
          {AUTH_ENABLED && !session.signedIn ? (
            <Button
              label="Sign in now"
              onPress={() => {
                t.finishOnboarding()
                router.push('/sign-in')
              }}
            />
          ) : null}
        </>
      ),
    },
    {
      title: touch ? 'Using Loom with touch' : 'Using Loom with a mouse',
      body: touch ? (
        <>
          <Point icon="hand" text="Drag on empty space to slide the board. Pinch to zoom." />
          <Point icon="pointer" text="Tap an item to select it. Drag it to move it. Drag a corner to resize, or the round knob to turn it." />
          <Point icon="more" text="Press and hold an item for its menu: copy, duplicate, order, lock and more." />
          <Point icon="grid" text="Turn on Multi in the bar at the bottom, then tap several items to select them together." />
        </>
      ) : (
        <>
          <Point icon="pointer" text="Drag on empty space to draw a box and select several things. Shift-click adds to the selection." />
          <Point icon="hand" text="Hold Space and drag, or use the middle mouse button, to pan. Press H for the hand tool." />
          <Point icon="search" text="Hold Ctrl and scroll to zoom. Plain scrolling pans the board." />
          <Point icon="more" text="Right-click anything for its menu. Press ? at any time to see every shortcut." />
        </>
      ),
    },
    {
      title: 'Ideas, with your own AI',
      body: (
        <>
          <AppText variant="body" tone="soft">
            Ideas can start a board from a sentence. Loom has no AI of its own: you choose a provider such as OpenAI, Anthropic, Gemini or Ollama and paste your own key. It stays on this device.
          </AppText>
          <Button
            label="Choose a provider"
            icon="key"
            onPress={() => {
              onOpenProvider?.()
            }}
          />
          <AppText variant="bodySm" tone="muted">
            You can skip this and do it later from the Help menu.
          </AppText>
        </>
      ),
    },
  ]

  const current = pages[page]!

  return (
    <Sheet
      visible={visible}
      onClose={() => finish(false)}
      title={current.title}
      footer={
        <View style={styles.footer}>
          <View style={styles.dots}>
            {pages.map((_, i) => (
              <View key={i} style={[styles.dot, i === page && styles.dotOn]} />
            ))}
          </View>
          <View style={styles.footerButtons}>
            {page > 0 ? <Button label="Back" variant="quiet" onPress={() => setPage(page - 1)} /> : <Button label="Skip" variant="quiet" onPress={() => finish(false)} />}
            {page < last ? (
              <Button label="Next" variant="primary" onPress={() => setPage(page + 1)} />
            ) : (
              <>
                <Button label="Start with a tour" variant="primary" onPress={() => finish(true)} />
              </>
            )}
          </View>
        </View>
      }
    >
      {current.body}
    </Sheet>
  )
}

function Point({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.point}>
      <View style={styles.pointIcon}>
        <Icon name={icon} size={17} color={colors.blue} />
      </View>
      <AppText variant="body" tone="ink" style={{ flex: 1 }}>
        {text}
      </AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  point: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  pointIcon: { width: 30, height: 30, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.mount, alignItems: 'center', justifyContent: 'center' },
  footer: { gap: 12 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line },
  dotOn: { backgroundColor: colors.pin },
  footerButtons: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
})
