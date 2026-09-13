import type { Item } from './types'

/** A short plain description of an item, for screen readers and the layers list. */
export function describeItem(i: Item): string {
  if (i.name) return i.name
  switch (i.kind) {
    case 'image':
      return i.caption || i.alt || 'Picture'
    case 'note':
      return i.text ? `Note: ${i.text.slice(0, 60)}` : 'Empty note'
    case 'text':
      return i.text ? `Heading: ${i.text.slice(0, 60)}` : 'Empty heading'
    case 'swatch':
      return `Colour strip: ${(i.colors ?? []).join(', ')}`
    case 'shape':
      return i.shapeKind === 'ellipse' ? 'Ellipse' : 'Rectangle'
    case 'link':
      return `Link: ${i.text || i.url || ''}`
    case 'frame':
      return `Section: ${i.text || 'untitled'}`
    case 'connector':
      return i.text ? `Connection: ${i.text}` : 'Connection'
  }
}
