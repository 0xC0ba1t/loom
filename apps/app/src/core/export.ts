import { Image as RNImage, Platform, Share } from 'react-native'

import { bounds, connectorShape, unionBounds } from './geometry'
import { inlineImages, resolveUri } from './imageStore'
import { imageSource } from './library'
import { NOTE_HEX, colors } from './theme'
import type { Board, Item } from './types'
import { cssFilter } from '../components/canvas/ItemView'

export type ExportOptions = {
  scale: 1 | 2 | 3
  background: 'cork' | 'white' | 'transparent'
  format: 'png' | 'jpeg'
  /** Export only these items. */
  ids?: string[]
  padding?: number
}

export const canExportImage = Platform.OS === 'web'

function resolveSrc(item: Item): string | null {
  const s = imageSource(item)
  if (!s) return null
  if (typeof s === 'number') return RNImage.resolveAssetSource(s)?.uri ?? null
  return s.uri
}

const imageCache = new Map<string, Promise<HTMLImageElement>>()
function loadImage(src: string) {
  let p = imageCache.get(src)
  if (!p) {
    p = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new window.Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('An image on this board could not be loaded.'))
      img.src = src
    })
    imageCache.set(src, p)
  }
  return p
}

