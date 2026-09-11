import type { Item } from './types'

/**
 * Every built-in picture, by key. Items reference these as `lib:<key>`.
 * Swapping the file here updates every seed board, the marketing page and the
 * agent's palette of imagery.
 */
export const LIBRARY = {
  peony: { source: require('../../assets/library/peony.jpg') as number, alt: 'Painted pink peony on a rose ground', w: 800, h: 800 },
  nocturne: { source: require('../../assets/library/nocturne.jpg') as number, alt: 'Dark marbled swirls of violet and teal', w: 1152, h: 864 },
  sitters: { source: require('../../assets/library/sitters.jpg') as number, alt: 'Painting of two cats in sunglasses at a green table', w: 760, h: 1000 },
  vase: { source: require('../../assets/library/vase.jpg') as number, alt: 'Terracotta vase on a warm cream backdrop', w: 864, h: 1152 },
  kite: { source: require('../../assets/library/kite.jpg') as number, alt: 'Orange rain jacket on a green wall', w: 1152, h: 864 },
  florals: { source: require('../../assets/library/florals.jpg') as number, alt: 'Dark floral tapestry with a black cat peeking up', w: 1000, h: 700 },
  portrait: { source: require('../../assets/library/portrait.jpg') as number, alt: 'Portrait of a person in a dark sweater in warm light', w: 864, h: 1152 },
  profile: { source: require('../../assets/library/profile.jpg') as number, alt: 'Abstract split-face portrait in ochre, terracotta and blue', w: 800, h: 1000 },
  dusk: { source: require('../../assets/library/dusk.jpg') as number, alt: 'Soft gradient of peach, lilac and butter yellow', w: 1000, h: 800 },
  halcyon: { source: require('../../assets/library/halcyon.jpg') as number, alt: 'Sunlit plaster interior with a curved bench', w: 1152, h: 864 },
  aurora: { source: require('../../assets/library/aurora.jpg') as number, alt: 'Translucent iridescent petals', w: 1152, h: 864 },
  fold: { source: require('../../assets/library/fold.jpg') as number, alt: 'Close-up of embossed black serif letters', w: 1152, h: 864 },
  lookbook: { source: require('../../assets/library/lookbook.jpg') as number, alt: 'Bench, lamp and throw in a calm living room', w: 1152, h: 864 },
  hero: { source: require('../../assets/library/hero.jpg') as number, alt: 'Ceramic jugs and cups on linen in soft shadow', w: 1280, h: 720 },
  carafe: { source: require('../../assets/library/carafe.jpg') as number, alt: 'Cream ceramic carafe', w: 864, h: 1152 },
  lamp: { source: require('../../assets/library/lamp.jpg') as number, alt: 'Linen lamp with a brass base', w: 864, h: 1152 },
  mugs: { source: require('../../assets/library/mugs.jpg') as number, alt: 'Two speckled stoneware mugs', w: 864, h: 1152 },
} as const

export type LibraryKey = keyof typeof LIBRARY

export const LIBRARY_KEYS = Object.keys(LIBRARY) as LibraryKey[]

export function isLibraryRef(src: string | undefined): src is `lib:${LibraryKey}` {
  return !!src && src.startsWith('lib:') && src.slice(4) in LIBRARY
}

/** Resolve an item's image for <Image source>. */
export function imageSource(item: Item): number | { uri: string } | null {
  if (item.src?.startsWith('lib:')) {
    const key = item.src.slice(4) as LibraryKey
    return LIBRARY[key]?.source ?? null
  }
  if (item.src) return { uri: item.src }
  return null
}

export function aspectOf(key: LibraryKey) {
  return LIBRARY[key].w / LIBRARY[key].h
}
