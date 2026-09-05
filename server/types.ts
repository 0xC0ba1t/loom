export type ItemKind = 'image' | 'note' | 'text' | 'swatch' | 'shape' | 'link' | 'frame' | 'connector'
export type NoteColor = 'butter' | 'blush' | 'sky' | 'mint' | 'lilac' | 'paper'

export type Item = {
  id: string
  kind: ItemKind
  x: number
  y: number
  w: number
  h: number
  rotation: number
  src?: string
  alt?: string
  text?: string
  color?: NoteColor
  fontSize?: number
  colors?: string[]
  name?: string
  group?: string
  url?: string
  from?: string
  to?: string
  arrow?: 'none' | 'end' | 'both'
  dash?: boolean
  curve?: boolean
  credit?: string
  opacity?: number
  locked?: boolean
  hidden?: boolean
  radius?: number
  borderWidth?: number
  borderColor?: string
  shadow?: 'none' | 'soft' | 'lifted'
  flipX?: boolean
  flipY?: boolean
  fit?: 'cover' | 'contain'
  mount?: boolean
  caption?: string
  pin?: boolean
  filters?: Record<string, number | undefined>
  textColor?: string
  bold?: boolean
  italic?: boolean
  align?: 'left' | 'center' | 'right'
  lineHeight?: number
  tracking?: number
  fill?: string
  shapeKind?: 'rect' | 'ellipse'
}

export type Board = {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  items: Item[]
  camera: { cx: number; cy: number; zoom: number }
  rev?: number
}

export type BoardSpec = { title?: string; summary?: string; items: Item[] }
