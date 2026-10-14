import { Image as RNImage } from 'react-native'

import { connectorShape, unionBounds } from './geometry'
import { inlineImages, isStored } from './imageStore'
import { imageSource } from './library'
import { NOTE_HEX } from './theme'
import type { Board, ImageFilters, Item } from './types'

/**
 * A read-only copy of a board as one HTML file: pictures and fonts are inside it, it pans and zooms,
 * and it needs nothing else to open. Send it to anyone; they only need a browser.
 */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function filterCss(f?: ImageFilters) {
  if (!f) return ''
  const p: string[] = []
  if (f.brightness !== undefined && f.brightness !== 1) p.push(`brightness(${f.brightness})`)
  if (f.contrast !== undefined && f.contrast !== 1) p.push(`contrast(${f.contrast})`)
  if (f.saturate !== undefined && f.saturate !== 1) p.push(`saturate(${f.saturate})`)
  if (f.grayscale) p.push(`grayscale(${f.grayscale})`)
  if (f.sepia) p.push(`sepia(${f.sepia})`)
  if (f.hue) p.push(`hue-rotate(${f.hue}deg)`)
  if (f.blur) p.push(`blur(${f.blur}px)`)
  return p.length ? `filter:${p.join(' ')};` : ''
}

