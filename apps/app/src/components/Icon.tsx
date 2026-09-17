import Svg, { Circle, Path, Rect } from 'react-native-svg'

import { colors } from '../core/theme'

/**
 * Loom's icon set — drawn for this app, not a generic pack.
 * One 24px grid, 1.6 hairline stroke, round joins, and a little extra
 * character in the brand marks (see `thread`, `agent`, `weave`).
 */
export type IconName =
  | 'thread'
  | 'canvas'
  | 'agent'
  | 'weave'
  | 'sync'
  | 'cloud'
  | 'cloudOff'
  | 'plus'
  | 'note'
  | 'text'
  | 'palette'
  | 'image'
  | 'chevronLeft'
  | 'chevronRight'
  | 'chevronDown'
  | 'close'
  | 'check'
  | 'user'
  | 'lock'
  | 'arrowRight'
  | 'spark'
  | 'trash'
  | 'copy'
  | 'focus'
  | 'grid'
  | 'more'
  | 'pencil'
  | 'logout'
  | 'undo'
  | 'magic'
  | 'send'
  | 'minus'
  | 'layers'
  | 'connect'
  | 'frame'
  | 'contrast'
  | 'redo'
  | 'pointer'
  | 'hand'
  | 'front'
  | 'back'
  | 'forward'
  | 'backward'
  | 'flipH'
  | 'flipV'
  | 'rotate'
  | 'download'
  | 'keyboard'
  | 'map'
  | 'play'
  | 'unlock'
  | 'eye'
  | 'eyeOff'
  | 'shapes'
  | 'help'
  | 'settings'
  | 'cut'
  | 'paste'
  | 'alignLeft'
  | 'alignCenter'
  | 'alignRight'
  | 'alignTop'
  | 'alignMiddle'
  | 'alignBottom'
  | 'distributeH'
  | 'distributeV'
  | 'fit'
  | 'search'
  | 'upload'
  | 'book'
  | 'key'
  | 'square'
  | 'circle'
  | 'bold'
  | 'italic'

type Props = {
  name: IconName
  size?: number
  color?: string
  strokeWidth?: number
  /** Some marks read better as a quiet fill. */
  filled?: boolean
}

export function Icon({ name, size = 20, color = colors.ink, strokeWidth = 1.6, filled }: Props) {
  const stroke = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none' as const,
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityRole="image" aria-hidden>
      {marks[name]({ color, stroke, filled: !!filled, strokeWidth })}
    </Svg>
  )
}

type MarkArgs = {
  color: string
  stroke: {
    stroke: string
    strokeWidth: number
    strokeLinecap: 'round'
    strokeLinejoin: 'round'
    fill: 'none'
  }
  filled: boolean
  strokeWidth: number
}

