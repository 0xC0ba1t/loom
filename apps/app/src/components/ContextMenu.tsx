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

