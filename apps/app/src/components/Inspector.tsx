import { useState } from 'react'
import { ScrollView, StyleSheet, TextInput, View } from 'react-native'

import { colors, font, NOTE_HEX, radius, shadow } from '../core/theme'
import type { ImageFilters, Item } from '../core/types'
import type { AlignOp } from '../core/arrange'
import { AppText } from './AppText'
import { Icon, type IconName } from './Icon'
import { IconButton } from './IconButton'
import { PressableScale } from './PressableScale'
import { Reveal } from './Reveal'
import { Slider } from './Slider'

export type InspectorActions = {
  patch: (patch: Partial<Item>, key?: string) => void
  patchFilters: (f: Partial<ImageFilters>) => void
  align: (op: AlignOp) => void
  distribute: (axis: 'h' | 'v') => void
  matchSize: (what: 'w' | 'h' | 'both') => void
  grid: () => void
  group: () => void
  ungroup: () => void
  connect: () => void
  pullColours: () => void
  openLink: (url: string) => void
  close: () => void
}

