import { Image } from 'expo-image'
import { memo } from 'react'
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native'

import { imageSource } from '../../core/library'
import { useResolvedUri } from '../../core/imageStore'
import { NOTE_HEX, colors, font, shadow } from '../../core/theme'
import type { ImageFilters, Item } from '../../core/types'
import { AppText } from '../AppText'
import { Pin } from '../Pin'
import { Rules } from '../Rules'

/** CSS filter string (web) from the item's filter settings. */
export function cssFilter(f?: ImageFilters): string | undefined {
  if (!f) return undefined
  const parts: string[] = []
  if (f.brightness !== undefined && f.brightness !== 1) parts.push(`brightness(${f.brightness})`)
  if (f.contrast !== undefined && f.contrast !== 1) parts.push(`contrast(${f.contrast})`)
  if (f.saturate !== undefined && f.saturate !== 1) parts.push(`saturate(${f.saturate})`)
  if (f.grayscale) parts.push(`grayscale(${f.grayscale})`)
  if (f.sepia) parts.push(`sepia(${f.sepia})`)
  if (f.hue) parts.push(`hue-rotate(${f.hue}deg)`)
  if (f.blur) parts.push(`blur(${f.blur}px)`)
  return parts.length ? parts.join(' ') : undefined
}

function nativeFilter(f?: ImageFilters) {
  if (!f) return undefined
  const out: Record<string, number>[] = []
  if (f.brightness !== undefined && f.brightness !== 1) out.push({ brightness: f.brightness })
  if (f.contrast !== undefined && f.contrast !== 1) out.push({ contrast: f.contrast })
  if (f.saturate !== undefined && f.saturate !== 1) out.push({ saturate: f.saturate })
  if (f.grayscale) out.push({ grayscale: f.grayscale })
  if (f.sepia) out.push({ sepia: f.sepia })
  if (f.hue) out.push({ hueRotate: f.hue as never })
  if (f.blur) out.push({ blur: f.blur })
  return out.length ? out : undefined
}

