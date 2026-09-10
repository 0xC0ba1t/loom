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

/** Card stock has small corners. Nothing here is a pill. */
export const radius = {
  xs: 2,
  sm: 4,
  md: 6,
  lg: 8,
  xl: 10,
} as const

/** Weight-specific family names so web and native resolve identically. */
export const font = {
  light: 'Satoshi-Light',
  regular: 'Satoshi-Regular',
  medium: 'Satoshi-Medium',
  bold: 'Satoshi-Bold',
  black: 'Satoshi-Black',
  italic: 'Satoshi-Italic',
} as const

export const type = {
  display: { fontFamily: font.bold, fontSize: 46, lineHeight: 48, letterSpacing: -1.4 } as TextStyle,
  h1: { fontFamily: font.bold, fontSize: 32, lineHeight: 36, letterSpacing: -0.8 } as TextStyle,
  h2: { fontFamily: font.bold, fontSize: 23, lineHeight: 28, letterSpacing: -0.4 } as TextStyle,
  h3: { fontFamily: font.bold, fontSize: 17, lineHeight: 23, letterSpacing: -0.2 } as TextStyle,
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, letterSpacing: 0 } as TextStyle,
  bodySm: { fontFamily: font.regular, fontSize: 13.5, lineHeight: 19, letterSpacing: 0 } as TextStyle,
  label: { fontFamily: font.medium, fontSize: 13, lineHeight: 17, letterSpacing: 0 } as TextStyle,
  meta: {
    fontFamily: font.medium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0,
    fontVariant: ['tabular-nums'],
  } as TextStyle,
} as const

