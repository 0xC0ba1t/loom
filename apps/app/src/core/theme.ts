import { Platform, type TextStyle, type ViewStyle } from 'react-native'

/**
 * Loom design tokens: a corkboard.
 *
 * The shell is dark walnut, the canvas is cork, pictures sit in white photo
 * mounts and notes are ruled index cards written in ballpoint blue. One push-pin
 * red is used for the primary action, selection and the pins themselves.
 */

export const colors = {
  /* shell */
  walnut: '#2A2118',
  walnutRaised: '#382C20',
  walnutLine: 'rgba(243, 233, 218, 0.16)',
  light: '#F3E9DA',
  lightMuted: 'rgba(243, 233, 218, 0.68)',

  /* canvas */
  cork: '#C8A27A',
  corkDark: '#8A6540',
  corkDot: '#B48D63',

  /* paper that sits on the cork */
  card: '#FFFBEA',
  cardLine: '#B9D3E8',
  mount: '#FFFFFF',

  /* ink on paper */
  ink: '#241D15',
  inkSoft: '#4A3F33',
  muted: '#6F6250',
  faint: '#8E7F6B',
  blue: '#1F3A8A',
  line: 'rgba(36, 29, 21, 0.16)',
  lineStrong: 'rgba(36, 29, 21, 0.32)',

  /* the one accent */
  pin: '#D2382B',
  pinDeep: '#A92A20',
  pinSoft: '#F6D9D4',

  danger: '#A92A20',
  success: '#2F6B4A',

  /* sticky notes */
  noteButter: '#F6E27A',
  noteBlush: '#F3C6C9',
  noteSky: '#BFD8EE',
  noteMint: '#C4E2CC',
  noteLilac: '#D6CCEE',
  notePaper: '#FFFBEA',
} as const

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  huge: 72,
} as const

