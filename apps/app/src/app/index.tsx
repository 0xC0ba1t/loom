import { Image } from 'expo-image'
import { router } from 'expo-router'
import { useState } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '../components/AppText'
import { Avatar } from '../components/Avatar'
import { Button } from '../components/Button'
import { Pin } from '../components/Pin'
import { Reveal } from '../components/Reveal'
import { PressableScale } from '../components/PressableScale'
import { Rules } from '../components/Rules'
import { Wordmark } from '../components/Wordmark'
import { LIBRARY, type LibraryKey } from '../core/library'
import { useSession } from '../core/store'
import { colors, radius, shadow, space } from '../core/theme'

const corkGrain = (Platform.OS === 'web'
  ? { backgroundImage: 'radial-gradient(#b48d63 1.4px, transparent 1.8px)', backgroundSize: '14px 14px' }
  : {}) as object

/** Photos pinned on the cork. x, y are fractions of the cork area; w is a fraction of its width. */
const WIDE: { key: LibraryKey; x: number; y: number; w: number; rot: number; caption: string }[] = [
  { key: 'halcyon', x: 0.55, y: 0.07, w: 0.17, rot: -2, caption: 'Plaster walls' },
  { key: 'lookbook', x: 0.75, y: 0.1, w: 0.2, rot: 1.5, caption: 'Where the sofa goes' },
  { key: 'lamp', x: 0.5, y: 0.52, w: 0.12, rot: 2, caption: 'Lamp' },
  { key: 'vase', x: 0.65, y: 0.56, w: 0.11, rot: -1.5, caption: 'Vase' },
  { key: 'mugs', x: 0.79, y: 0.5, w: 0.13, rot: 2.5, caption: 'Mugs' },
]
const NARROW: typeof WIDE = [
  { key: 'halcyon', x: 0.05, y: 0.03, w: 0.5, rot: -2, caption: 'Plaster walls' },
  { key: 'lookbook', x: 0.5, y: 0.1, w: 0.46, rot: 1.5, caption: 'Where the sofa goes' },
  { key: 'lamp', x: 0.04, y: 0.7, w: 0.3, rot: 2, caption: 'Lamp' },
  { key: 'mugs', x: 0.62, y: 0.72, w: 0.32, rot: -2, caption: 'Mugs' },
]

export default function Landing() {
  const session = useSession()
  const insets = useSafeAreaInsets()
  const [size, setSize] = useState({ w: 0, h: 0 })
  const wide = size.w >= 860
  const pins = wide ? WIDE : NARROW

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: insets.top + 6 }]}>
        <Wordmark size={22} />
        <View style={{ flex: 1 }} />
        {session.signedIn ? (
          <PressableScale onPress={() => router.push('/account')} haptic="none" accessibilityLabel="Your account">
            <Avatar name={session.name} imageUrl={session.imageUrl} size={34} />
          </PressableScale>
        ) : (
          <PressableScale onPress={() => router.push('/sign-in')} haptic="none" hitSlop={10}>
            <AppText variant="label" tone="light">
              Sign in
            </AppText>
          </PressableScale>
        )}
      </View>

      <View style={[styles.cork, corkGrain]} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} accessibilityLabel="An example board for a living room">
        {size.w > 0
          ? pins.map((p, n) => {
              const item = LIBRARY[p.key]
              const w = p.w * size.w
              const imgH = w / (item.w / item.h)
              return (
                <View key={p.key} style={[styles.mount, shadow('md'), { left: p.x * size.w, top: p.y * size.h, width: w, height: imgH + 40, transform: [{ rotate: `${p.rot}deg` }] }]}>
                  <Reveal kind="drop" delay={380 + n * 120} tilt={p.rot > 0 ? 6 : -6} style={{ flex: 1 }}>
                  <Pin />
                  <Image source={item.source} style={{ width: '100%', height: imgH }} contentFit="cover" accessibilityLabel={item.alt} />
                  <AppText variant="meta" tone="blue" style={{ marginTop: 6 }} numberOfLines={1}>
                    {p.caption}
                  </AppText>
                  </Reveal>
                </View>
              )
            })
          : null}

        <View style={[styles.card, shadow('lg'), wide ? styles.cardWide : styles.cardNarrow]}>
          <Reveal kind="drop" delay={60} tilt={-2}>
          <Rules top={wide ? 150 : 128} gap={30} count={10} />
          <Pin />
          <View style={styles.margin} />
          <View style={styles.cardBody}>
            <AppText variant="display" tone="blue" style={wide ? undefined : { fontSize: 32, lineHeight: 34 }}>
              Pin up the pictures for your next project.
            </AppText>
            <AppText variant="body" tone="soft">
              A board you can zoom and drag. Put in photos, notes and colours for a room, a trip or an outfit.
            </AppText>
            <Button label="Start a board" variant="primary" size="lg" onPress={() => router.push('/boards')} />
            <AppText variant="bodySm" tone="muted">
              No account needed. Without one, boards are saved on this device only.
            </AppText>
          </View>
          </Reveal>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.walnut },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xl, paddingBottom: 12 },
  cork: { flex: 1, backgroundColor: colors.cork, borderWidth: 8, borderColor: colors.corkDark, overflow: 'hidden' },
  mount: { position: 'absolute', backgroundColor: colors.mount, padding: 7, borderRadius: radius.xs },
  card: { position: 'absolute', backgroundColor: colors.card, borderRadius: radius.xs },
  cardWide: { left: '6%', top: '14%', width: '40%', maxWidth: 520 },
  cardNarrow: { left: 16, right: 16, top: '26%' },
  margin: { position: 'absolute', top: 0, bottom: 0, left: 30, width: 1.5, backgroundColor: 'rgba(210,56,43,0.45)' },
  cardBody: { paddingVertical: 28, paddingRight: 24, paddingLeft: 52, gap: 16, alignItems: 'flex-start' },
})
