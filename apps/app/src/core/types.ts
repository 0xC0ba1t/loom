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

