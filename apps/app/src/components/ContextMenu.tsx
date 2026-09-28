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

