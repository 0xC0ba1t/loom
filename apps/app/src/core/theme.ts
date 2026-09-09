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

