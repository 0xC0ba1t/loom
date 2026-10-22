import { useEffect, useState } from 'react'
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors, radius, shadow } from '../core/theme'
import { AppText } from './AppText'
import { Icon, type IconName } from './Icon'
import { PressableScale } from './PressableScale'
import { Reveal } from './Reveal'

export type MenuEntry =
  | { type: 'sep' }
  | { type: 'item'; label: string; keys?: string; icon?: IconName; danger?: boolean; disabled?: boolean; checked?: boolean; onPress: () => void }
  | { type: 'title'; label: string }

type Props = {
  /** Screen position of the click. Null closes the menu. */
  at: { x: number; y: number } | null
  entries: MenuEntry[]
  onClose: () => void
  /** Phones show a bottom sheet instead of a popover. */
  sheet?: boolean
  title?: string
}

const WIDTH = 236

/**
 * A menu for an item or the board. On a computer it is a popover at the pointer with shortcuts and
 * arrow-key navigation. On a phone it is a bottom sheet with large rows and no shortcuts.
 */
export function ContextMenu({ at, entries, onClose, sheet, title }: Props) {
  const asSheet = sheet ?? Platform.OS !== 'web'
  return asSheet ? <MenuSheet open={!!at} entries={entries} onClose={onClose} title={title} /> : <Popover at={at} entries={entries} onClose={onClose} />
}

function MenuSheet({ open, entries, onClose, title }: { open: boolean; entries: MenuEntry[]; onClose: () => void; title?: string }) {
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close menu" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 8, maxHeight: height * 0.82 }]}>
          <View style={styles.grabber} />
          {title ? (
            <AppText variant="h3" tone="light" numberOfLines={1} style={styles.sheetTitle}>
              {title}
            </AppText>
          ) : null}
          <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
            {entries.map((entry, i) =>
              entry.type === 'sep' ? (
                <View key={i} style={styles.sep} />
              ) : entry.type === 'title' ? (
                <AppText key={i} variant="meta" tone="lightMuted" style={styles.sheetSection}>
                  {entry.label}
                </AppText>
              ) : (
                <PressableScale
                  key={i}
                  haptic="light"
                  scaleTo={1}
                  disabled={entry.disabled}
                  onPress={() => {
                    onClose()
                    // Let the sheet start closing before the action opens something else.
                    setTimeout(entry.onPress, 60)
                  }}
                  style={styles.sheetRow}
                  accessibilityLabel={entry.label}
                >
                  <View style={styles.sheetIcon}>{entry.checked ? <Icon name="check" size={20} color={colors.light} /> : entry.icon ? <Icon name={entry.icon} size={20} color={entry.danger ? '#F29B90' : colors.lightMuted} /> : null}</View>
                  <AppText variant="body" style={{ flex: 1, color: entry.danger ? '#F29B90' : colors.light }} numberOfLines={1}>
                    {entry.label}
                  </AppText>
                </PressableScale>
              ),
            )}
          </ScrollView>
        </View>
      </GestureHandlerRootView>
    </Modal>
  )
}

function Popover({ at, entries, onClose }: { at: { x: number; y: number } | null; entries: MenuEntry[]; onClose: () => void }) {
  const { width, height } = useWindowDimensions()
  const [active, setActive] = useState(-1)

  useEffect(() => {
    if (!at || Platform.OS !== 'web') return
    const usable = entries.map((e, i) => (e.type === 'item' && !e.disabled ? i : -1)).filter((i) => i >= 0)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose()
      if (!usable.length) return
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
        e.preventDefault()
        e.stopPropagation()
        setActive((cur) => {
          const idx = usable.indexOf(cur)
          if (e.key === 'Home') return usable[0]!
          if (e.key === 'End') return usable[usable.length - 1]!
          const next = e.key === 'ArrowDown' ? (idx + 1) % usable.length : (idx - 1 + usable.length) % usable.length
          return usable[idx < 0 && e.key === 'ArrowUp' ? usable.length - 1 : next]!
        })
      } else if (e.key === 'Enter') {
        setActive((cur) => {
          const entry = entries[cur]
          if (entry && entry.type === 'item') {
            e.preventDefault()
            e.stopPropagation()
            onClose()
            entry.onPress()
          }
          return cur
        })
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      setActive(-1)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at])

  if (!at) return null
  const rows = entries.reduce((n, e) => n + (e.type === 'sep' ? 0.3 : 1), 0)
  const estHeight = rows * 34 + 12
  const left = Math.max(8, Math.min(at.x, width - WIDTH - 8))
  const maxH = height - 16
  const top = Math.max(8, Math.min(at.y, height - Math.min(estHeight, maxH) - 8))

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        {...(Platform.OS === 'web' ? ({ onContextMenu: (e: Event) => { e.preventDefault(); onClose() } } as object) : {})}
        accessibilityLabel="Close menu"
      />
      <View style={[styles.menu, shadow('lg'), { left, top, maxHeight: maxH - (top - 8) }]} accessibilityRole="menu">
        <Reveal kind="pop" style={{ flexShrink: 1 }}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {entries.map((entry, i) =>
              entry.type === 'sep' ? (
                <View key={i} style={styles.psep} />
              ) : entry.type === 'title' ? (
                <AppText key={i} variant="meta" tone="lightMuted" style={styles.ptitle}>
                  {entry.label}
                </AppText>
              ) : (
                <PressableScale
                  key={i}
                  haptic="none"
                  scaleTo={1}
                  disabled={entry.disabled}
                  onPress={() => {
                    onClose()
                    entry.onPress()
                  }}
                  hoverStyle={{ backgroundColor: entry.danger ? 'rgba(242,155,144,0.16)' : colors.walnutRaised }}
                  style={[styles.row, i === active && { backgroundColor: entry.danger ? 'rgba(242,155,144,0.22)' : colors.walnutRaised, borderWidth: 1, borderColor: colors.light }]}
                >
                  <View style={styles.iconCol}>{entry.checked ? <Icon name="check" size={15} color={colors.light} /> : entry.icon ? <Icon name={entry.icon} size={15} color={entry.danger ? '#F29B90' : colors.lightMuted} /> : null}</View>
                  <AppText variant="bodySm" style={{ flex: 1, color: entry.danger ? '#F29B90' : colors.light }} numberOfLines={1}>
                    {entry.label}
                  </AppText>
                  {entry.keys ? (
                    <AppText variant="meta" tone="lightMuted" style={{ fontSize: 11 }}>
                      {entry.keys}
                    </AppText>
                  ) : null}
                </PressableScale>
              ),
            )}
          </ScrollView>
        </Reveal>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  menu: { position: 'absolute', width: WIDTH, paddingVertical: 6, backgroundColor: colors.walnut, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.walnutLine, zIndex: 500 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingRight: 12, marginHorizontal: 4, borderRadius: radius.md },
  iconCol: { width: 28, alignItems: 'center' },
  psep: { height: 1, backgroundColor: colors.walnutLine, marginVertical: 5 },
  ptitle: { paddingHorizontal: 12, paddingVertical: 4 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(20,14,8,0.55)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.walnut, borderTopLeftRadius: 16, borderTopRightRadius: 16, borderTopWidth: 1, borderColor: colors.walnutLine, paddingTop: 8 },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(243,233,218,0.3)', alignSelf: 'center', marginBottom: 6 },
  sheetTitle: { paddingHorizontal: 20, paddingVertical: 8 },
  sheetSection: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingHorizontal: 20 },
  sheetIcon: { width: 28, alignItems: 'center' },
  sep: { height: 1, backgroundColor: colors.walnutLine, marginVertical: 6, marginHorizontal: 20 },
})
