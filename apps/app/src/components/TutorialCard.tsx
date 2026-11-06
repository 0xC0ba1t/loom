import { StyleSheet, View } from 'react-native'

import { colors, radius, shadow } from '../core/theme'
import { isTouchDevice, tourSteps, useTutorial } from '../core/tutorial'
import { AppText } from './AppText'
import { Icon } from './Icon'
import { IconButton } from './IconButton'
import { PressableScale } from './PressableScale'
import { Reveal } from './Reveal'

/** The tour: one index card at the corner of the board. Each step ticks itself off when you do it. */
export function TutorialCard() {
  const t = useTutorial()
  const steps = tourSteps(isTouchDevice)
  const done = steps.filter((s) => t.done.includes(s.id)).length
  const current = steps.find((s) => !t.done.includes(s.id))

  return (
    <Reveal kind="slideLeft">
    <View style={[styles.card, shadow('lg')]} accessibilityLiveRegion="polite">
      <View style={styles.head}>
        <AppText variant="label" tone="blue" style={{ flex: 1 }}>
          Quick tour, {done} of {steps.length}
        </AppText>
        <IconButton name="close" label="End the tour" tone="light" size={28} onPress={t.skipTour} tipSide="top" />
      </View>
      <View style={styles.bar}>
        <View style={[styles.fill, { width: `${(done / steps.length) * 100}%` }]} />
      </View>
      {current ? (
        <View style={{ gap: 2 }}>
          <AppText variant="h3" tone="ink">
            {current.title}
          </AppText>
          <AppText variant="bodySm" tone="soft">
            {current.hint}
          </AppText>
        </View>
      ) : null}
      <View style={styles.list}>
        {steps.map((s) => {
          const ok = t.done.includes(s.id)
          return (
            <View key={s.id} style={styles.row}>
              <View style={[styles.tick, ok && styles.tickOn]}>{ok ? <Reveal kind="pop"><Icon name="check" size={11} color="#fff" strokeWidth={2.4} /></Reveal> : null}</View>
              <AppText variant="bodySm" style={{ color: ok ? colors.faint : colors.ink, textDecorationLine: ok ? 'line-through' : 'none' }} numberOfLines={1}>
                {s.title}
              </AppText>
            </View>
          )
        })}
      </View>
      <PressableScale haptic="none" onPress={t.skipTour} hitSlop={8}>
        <AppText variant="meta" tone="muted" style={{ textDecorationLine: 'underline' }}>
          Skip the tour
        </AppText>
      </PressableScale>
    </View>
    </Reveal>
  )
}

const styles = StyleSheet.create({
  card: { width: 270, padding: 14, gap: 10, backgroundColor: colors.card, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line },
  head: { flexDirection: 'row', alignItems: 'center' },
  bar: { height: 4, borderRadius: 2, backgroundColor: 'rgba(36,29,21,0.12)', overflow: 'hidden' },
  fill: { height: 4, backgroundColor: colors.pin },
  list: { gap: 4, paddingTop: 4, borderTopWidth: 1, borderTopColor: colors.cardLine },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tick: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  tickOn: { backgroundColor: colors.success, borderColor: colors.success },
})
