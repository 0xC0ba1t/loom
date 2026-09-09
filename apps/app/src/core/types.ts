export type ItemKind = 'image' | 'note' | 'text' | 'swatch' | 'shape' | 'link' | 'frame' | 'connector'

export type NoteColor = 'butter' | 'blush' | 'sky' | 'mint' | 'lilac' | 'paper'

/** One thing on the canvas. x/y is the top-left of the unrotated box, in world units. */
export type Item = {
  id: string
  kind: ItemKind
  x: number
  y: number
  w: number
  h: number
  /** Degrees, clockwise, around the box centre. */
  rotation: number
  /** image: `lib:<key>` for built-in artwork, otherwise a file/data URI. */
  src?: string
  alt?: string
  /** note / text body. */
  text?: string
  color?: NoteColor
  fontSize?: number
  /** swatch: hex colours. */
  colors?: string[]

  /** Layers panel name. */
  name?: string
  /** Items with the same group id are selected and moved together. */
  group?: string
  /** link: the address. */
  url?: string
  /** connector: the two item ids it joins, and how it is drawn. */
  from?: string
  to?: string
  arrow?: 'none' | 'end' | 'both'
  dash?: boolean
  curve?: boolean
  /** Attribution for pictures that came from a search (also shown as the caption). */
  credit?: string

  /* ---- customisation (all optional; absent means the default look) */
  opacity?: number // 0..1
  locked?: boolean
  hidden?: boolean
  /** Corner radius in world units. */
  radius?: number
  borderWidth?: number
  borderColor?: string
  shadow?: 'none' | 'soft' | 'lifted'
  flipX?: boolean
  flipY?: boolean
  /** image: how the picture sits in its frame. */
  fit?: 'cover' | 'contain'
  /** image: photo mount (white border, caption strip) on or off. Default on. */
  mount?: boolean
  /** image: caption shown on the mount. */
  caption?: string
  /** Show the push-pin. Default on for images, notes and swatches. */
  pin?: boolean
  filters?: ImageFilters
  /** text and notes. */
  textColor?: string
  bold?: boolean
  italic?: boolean
  align?: 'left' | 'center' | 'right'
  lineHeight?: number
  tracking?: number
  /** shape fill, or a background behind text. */
  fill?: string
  shapeKind?: 'rect' | 'ellipse'
}

