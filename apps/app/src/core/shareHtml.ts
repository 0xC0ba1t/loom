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

async function toDataUri(url: string): Promise<string> {
  if (url.startsWith('data:')) return url
  try {
    const blob = await (await fetch(url)).blob()
    return await new Promise<string>((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve(String(r.result))
      r.onerror = () => reject(r.error)
      r.readAsDataURL(blob)
    })
  } catch {
    return url
  }
}

async function fontFace(name: string, file: string, weight: number): Promise<string> {
  try {
    const data = await toDataUri(`/fonts/${file}`)
    return data.startsWith('data:') ? `@font-face{font-family:'${name}';src:url(${data}) format('woff2');font-weight:${weight};font-display:swap}` : ''
  } catch {
    return ''
  }
}

async function imageUri(item: Item): Promise<string | null> {
  if (!item.src) return null
  if (item.src.startsWith('lib:')) {
    const s = imageSource(item)
    const uri = typeof s === 'number' ? RNImage.resolveAssetSource(s)?.uri : (s as { uri: string } | null)?.uri
    return uri ? toDataUri(uri) : null
  }
  return toDataUri(item.src)
}

