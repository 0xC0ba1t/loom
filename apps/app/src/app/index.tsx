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

