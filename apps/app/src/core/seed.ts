import type { Board, Item } from './types'
import type { LibraryKey } from './library'

/** Seed art direction for the three starter boards. */
const img = (id: string, key: LibraryKey, x: number, y: number, w: number, h: number, rotation = 0): Item => ({
  id,
  kind: 'image',
  src: `lib:${key}`,
  x,
  y,
  w,
  h,
  rotation,
})

const now = Date.now()

export function seedBoards(): Board[] {
  return [
    {
      id: 'b_spring',
      name: 'Spring flowers',
      createdAt: now - 86400000 * 3,
      updatedAt: now - 3600000,
      camera: { cx: 420, cy: -20, zoom: 0.72 },
      items: [
        img('s1', 'peony', -620, -330, 300, 300),
        img('s2', 'nocturne', -230, -300, 360, 270, -1.5),
        img('s3', 'sitters', 200, -380, 290, 380, 2),
        img('s4', 'vase', 590, -300, 260, 350),
        img('s5', 'kite', -560, 60, 300, 225, 1),
        img('s6', 'florals', -150, 40, 360, 252, -2),
        img('s7', 'portrait', 290, 90, 230, 300, 1.5),
        {
          id: 's8',
          kind: 'text',
          x: -600,
          y: -470,
          w: 520,
          h: 74,
          rotation: 0,
          fontSize: 46,
          text: 'Spring',
        },
        {
          id: 's9',
          kind: 'note',
          x: 660,
          y: 60,
          w: 210,
          h: 190,
          rotation: 2.5,
          color: 'paper',
          text: 'Pink and green. Painted flowers next to one bold jacket.',
        },
        {
          id: 's10',
          kind: 'swatch',
          x: 290,
          y: 430,
          w: 300,
          h: 96,
          rotation: 0,
          colors: ['#D9878F', '#B3263F', '#3E9C80', '#E9C27A', '#1D1D1F'],
        },
      ],
    },
    {
      id: 'b_interiors',
      name: 'Living room',
      createdAt: now - 86400000 * 9,
      updatedAt: now - 86400000 * 2,
      camera: { cx: 240, cy: 120, zoom: 0.7 },
      items: [
        img('i1', 'halcyon', -300, -220, 420, 315),
        img('i2', 'lamp', 170, -260, 210, 280),
        img('i3', 'carafe', 430, -200, 200, 267),
        img('i4', 'lookbook', 170, 90, 380, 285),
        img('i5', 'hero', -300, 150, 420, 236),
        img('i6', 'mugs', 590, 130, 200, 267),
        {
          id: 'i7',
          kind: 'note',
          x: 620,
          y: -250,
          w: 200,
          h: 180,
          rotation: 3,
          color: 'mint',
          text: 'Plaster walls, oak, linen. Nothing shiny.',
        },
        {
          id: 'i8',
          kind: 'swatch',
          x: -300,
          y: 440,
          w: 300,
          h: 96,
          rotation: 0,
          colors: ['#EFE6DA', '#D8C4AB', '#A07C5A', '#6D6A5F', '#2E2B27'],
        },
      ],
    },
    {
      id: 'b_type',
      name: 'Colours I like',
      createdAt: now - 86400000 * 20,
      updatedAt: now - 86400000 * 6,
      camera: { cx: 180, cy: 40, zoom: 0.75 },
      items: [
        img('t1', 'fold', -380, -240, 400, 300),
        img('t2', 'profile', 60, -280, 280, 350),
        img('t3', 'dusk', 380, -220, 380, 304),
        img('t4', 'aurora', -380, 110, 380, 285),
        {
          id: 't5',
          kind: 'text',
          x: 60,
          y: 130,
          w: 520,
          h: 70,
          rotation: 0,
          fontSize: 42,
          text: 'Soft colours, one strong word.',
        },
        {
          id: 't6',
          kind: 'note',
          x: 80,
          y: 230,
          w: 220,
          h: 170,
          rotation: -3,
          color: 'lilac',
          text: 'Try the peach and lilac one for the front of the notebook.',
        },
      ],
    },
  ]
}

export const NEW_BOARD_NAME = 'Untitled board'

export const NOTE_COLORS = [
  { id: 'butter', label: 'Yellow', hex: '#F6E27A' },
  { id: 'blush', label: 'Pink', hex: '#F3C6C9' },
  { id: 'sky', label: 'Blue', hex: '#BFD8EE' },
  { id: 'mint', label: 'Green', hex: '#C4E2CC' },
  { id: 'lilac', label: 'Purple', hex: '#D6CCEE' },
  { id: 'paper', label: 'Ruled card', hex: '#FFFBEA' },
] as const
