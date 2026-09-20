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

const marks: Record<IconName, (a: MarkArgs) => React.ReactNode> = {
  /** Three warp threads crossed by two weft picks. */
  thread: ({ stroke, color }) => (
    <>
      <Path d="M7 4.5c.9 4.6.9 9.4 0 15" {...stroke} />
      <Path d="M12 3.5c1.1 5.1 1.1 11.4 0 17" {...stroke} />
      <Path d="M17 4.5c-.9 4.6-.9 9.4 0 15" {...stroke} />
      <Path d="M3.5 9h17M3.5 15h17" stroke={color} strokeWidth={1.1} strokeLinecap="round" opacity={0.5} />
    </>
  ),
  canvas: ({ stroke, color }) => (
    <>
      <Rect x="3.5" y="4.5" width="17" height="15" rx="3.2" {...stroke} />
      <Circle cx="8" cy="9" r="1.15" fill={color} />
      <Circle cx="16" cy="9" r="1.15" fill={color} />
      <Circle cx="8" cy="15" r="1.15" fill={color} />
      <Path d="M13.4 15h4.2" {...stroke} />
    </>
  ),
  /** A four-point spark with a smaller satellite — the agent mark. */
  agent: ({ stroke, color, filled }) => (
    <>
      <Path
        d="M12 3.2c.55 3.6 1.85 5.9 5.3 6.9-3.45 1-4.75 3.3-5.3 6.9-.55-3.6-1.85-5.9-5.3-6.9 3.45-1 4.75-3.3 5.3-6.9Z"
        {...stroke}
        fill={filled ? color : 'none'}
      />
      <Path d="M18.6 15.2c.25 1.5.8 2.5 2.2 2.9-1.4.4-1.95 1.4-2.2 2.9-.25-1.5-.8-2.5-2.2-2.9 1.4-.4 1.95-1.4 2.2-2.9Z" {...stroke} />
    </>
  ),
  /** Loom's second mark: overlapping cloth bands. */
  weave: ({ stroke, color }) => (
    <>
      <Path d="M3.5 13.5 10 7a2.1 2.1 0 0 1 3 0l3 3" {...stroke} />
      <Path d="M8 20.5 20.5 8" {...stroke} />
      <Path d="M14.5 20.5 20.5 14.5" stroke={color} strokeWidth={1.1} strokeLinecap="round" opacity={0.55} />
      <Path d="M3.8 8.5 6.3 6" {...stroke} />
    </>
  ),
  sync: ({ stroke }) => (
    <>
      <Path d="M20 12a8 8 0 1 1-2.4-5.7" {...stroke} />
      <Path d="M20.2 4.4v4.2h-4.2" {...stroke} />
    </>
  ),
  cloud: ({ stroke }) => (
    <Path d="M7.2 18.5h9.6a3.7 3.7 0 0 0 .5-7.35 5.4 5.4 0 0 0-10.4-1.1A4.2 4.2 0 0 0 7.2 18.5Z" {...stroke} />
  ),
  cloudOff: ({ stroke }) => (
    <>
      <Path d="M7.4 18.4h8.4a3.7 3.7 0 0 0 1.5-7.05M9.6 6.4a5.4 5.4 0 0 1 7.6 3.3" {...stroke} />
      <Path d="M7.1 8.1a4.2 4.2 0 0 0 .3 10.3" {...stroke} />
      <Path d="M4.5 4.5 19.5 19.5" {...stroke} />
    </>
  ),
  plus: ({ stroke }) => <Path d="M12 5.2v13.6M5.2 12h13.6" {...stroke} />,
  minus: ({ stroke }) => <Path d="M5.2 12h13.6" {...stroke} />,
  note: ({ stroke }) => (
    <>
      <Path d="M5 5.2A1.2 1.2 0 0 1 6.2 4h7.3L19 9.5v9.3A1.2 1.2 0 0 1 17.8 20H6.2A1.2 1.2 0 0 1 5 18.8Z" {...stroke} />
      <Path d="M13.3 4.2v5.5h5.4" {...stroke} />
    </>
  ),
  text: ({ stroke }) => (
    <>
      <Path d="M5 7V5h14v2" {...stroke} />
      <Path d="M12 5v14M8.8 19h6.4" {...stroke} />
    </>
  ),
  palette: ({ stroke, color }) => (
    <>
      <Path d="M12 3.6a8.4 8.4 0 1 0 0 16.8c1.4 0 2-.9 2-1.9 0-.8-.4-1.3-.4-2 0-1 .8-1.7 1.9-1.7h1.2a3.6 3.6 0 0 0 3.6-3.6c0-4.2-3.8-7.6-8.3-7.6Z" {...stroke} />
      <Circle cx="8.2" cy="10" r="1.05" fill={color} />
      <Circle cx="11.6" cy="7.2" r="1.05" fill={color} />
      <Circle cx="15.6" cy="9.2" r="1.05" fill={color} />
    </>
  ),
  image: ({ stroke, color }) => (
    <>
      <Rect x="3.6" y="4.6" width="16.8" height="14.8" rx="2.6" {...stroke} />
      <Circle cx="9" cy="9.6" r="1.4" fill={color} />
      <Path d="M4.4 16.6 9.6 12l3.2 3 2.4-2.2 4.2 4" {...stroke} />
    </>
  ),
  chevronLeft: ({ stroke }) => <Path d="M14.5 5.5 8 12l6.5 6.5" {...stroke} />,
  chevronRight: ({ stroke }) => <Path d="M9.5 5.5 16 12l-6.5 6.5" {...stroke} />,
  chevronDown: ({ stroke }) => <Path d="M5.5 9.5 12 16l6.5-6.5" {...stroke} />,
  close: ({ stroke }) => <Path d="M6 6l12 12M18 6 6 18" {...stroke} />,
  check: ({ stroke }) => <Path d="M4.8 12.6l4.6 4.6L19.4 6.8" {...stroke} />,
  user: ({ stroke }) => (
    <>
      <Circle cx="12" cy="8.2" r="3.7" {...stroke} />
      <Path d="M4.8 20.2c.6-3.7 3.6-5.9 7.2-5.9s6.6 2.2 7.2 5.9" {...stroke} />
    </>
  ),
  lock: ({ stroke, color }) => (
    <>
      <Rect x="4.6" y="10.4" width="14.8" height="9.4" rx="2.4" {...stroke} />
      <Path d="M8.2 10.2V7.8a3.8 3.8 0 0 1 7.6 0v2.4" {...stroke} />
      <Circle cx="12" cy="15" r="1.1" fill={color} />
    </>
  ),
  arrowRight: ({ stroke }) => <Path d="M4.5 12h14.2M13.2 6.2l5.8 5.8-5.8 5.8" {...stroke} />,
  spark: ({ stroke, color, filled }) => (
    <Path
      d="M12 4c.6 3.9 2.3 5.6 6.2 6.2-3.9.6-5.6 2.3-6.2 6.2-.6-3.9-2.3-5.6-6.2-6.2C9.7 9.6 11.4 7.9 12 4Z"
      {...stroke}
      fill={filled ? color : 'none'}
    />
  ),
  trash: ({ stroke }) => (
    <>
      <Path d="M4.8 7h14.4M9.6 7V5.4c0-.8.6-1.4 1.4-1.4h2c.8 0 1.4.6 1.4 1.4V7" {...stroke} />
      <Path d="M6.6 7l.8 11.5c.05.9.8 1.5 1.7 1.5h5.8c.9 0 1.65-.6 1.7-1.5L17.4 7" {...stroke} />
      <Path d="M10.4 10.8v5.4M13.6 10.8v5.4" {...stroke} />
    </>
  ),
  copy: ({ stroke }) => (
    <>
      <Rect x="8.6" y="8.6" width="11.4" height="11.4" rx="2.4" {...stroke} />
      <Path d="M15.4 5.4A2.4 2.4 0 0 0 13 3H6.4A2.4 2.4 0 0 0 4 5.4V12a2.4 2.4 0 0 0 2.4 2.4" {...stroke} />
    </>
  ),
  focus: ({ stroke }) => (
    <>
      <Path d="M9 4H6.4A2.4 2.4 0 0 0 4 6.4V9M15 4h2.6A2.4 2.4 0 0 1 20 6.4V9M20 15v2.6a2.4 2.4 0 0 1-2.4 2.4H15M9 20H6.4A2.4 2.4 0 0 1 4 17.6V15" {...stroke} />
      <Rect x="9" y="9" width="6" height="6" rx="1.4" stroke={stroke.stroke} strokeWidth={1.2} fill="none" opacity={0.5} />
    </>
  ),
  grid: ({ stroke }) => (
    <>
      <Rect x="4" y="4" width="6.4" height="6.4" rx="1.8" {...stroke} />
      <Rect x="13.6" y="4" width="6.4" height="6.4" rx="1.8" {...stroke} />
      <Rect x="4" y="13.6" width="6.4" height="6.4" rx="1.8" {...stroke} />
      <Rect x="13.6" y="13.6" width="6.4" height="6.4" rx="1.8" {...stroke} />
    </>
  ),
  more: ({ color }) => (
    <>
      <Circle cx="6" cy="12" r="1.35" fill={color} />
      <Circle cx="12" cy="12" r="1.35" fill={color} />
      <Circle cx="18" cy="12" r="1.35" fill={color} />
    </>
  ),
  logout: ({ stroke }) => (
    <>
      <Path d="M14.4 4.6h3.4A1.6 1.6 0 0 1 19.4 6.2v11.6a1.6 1.6 0 0 1-1.6 1.6h-3.4" {...stroke} />
      <Path d="M10.6 8.4 14.2 12l-3.6 3.6M14 12H4.6" {...stroke} />
    </>
  ),
  undo: ({ stroke }) => (
    <>
      <Path d="M9 5.5 4.5 10 9 14.5" {...stroke} />
      <Path d="M4.5 10h10a4.5 4.5 0 0 1 0 9H9" {...stroke} />
    </>
  ),
  magic: ({ stroke, color }) => (
    <>
      <Path d="M4.6 19.4 15 9M13.2 4.2l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7ZM19 12l.45 1.45L20.9 14l-1.45.45L19 15.9l-.45-1.45L17.1 14l1.45-.55Z" {...stroke} />
      <Path d="M15 9l2.6-2.6" {...stroke} />
      <Circle cx="6" cy="18" r="0.9" fill={color} />
    </>
  ),
  pencil: ({ stroke }) => (
    <>
      <Path d="M4.5 19.5l1-4.2L16.6 4.2a1.9 1.9 0 0 1 2.7 0l.5.5a1.9 1.9 0 0 1 0 2.7L8.7 18.5l-4.2 1Z" {...stroke} />
      <Path d="M14.6 6.2l3.2 3.2" {...stroke} />
    </>
  ),

  redo: ({ stroke }) => (
    <>
      <Path d="M15 5.5 19.5 10 15 14.5" {...stroke} />
      <Path d="M19.5 10h-10a4.5 4.5 0 0 0 0 9H15" {...stroke} />
    </>
  ),
  pointer: ({ stroke }) => <Path d="M6 4.2l12.4 6.1-5.4 1.7-2 5.6L6 4.2Z" {...stroke} />,
  hand: ({ stroke }) => (
    <>
      <Path d="M9 11V5.6a1.3 1.3 0 0 1 2.6 0V10m0-.6V4.4a1.3 1.3 0 0 1 2.6 0V10m0-4.4a1.3 1.3 0 0 1 2.6 0V12" {...stroke} />
      <Path d="M16.2 9.2a1.3 1.3 0 0 1 2.6 0V14a6 6 0 0 1-6 6h-.5a5.5 5.5 0 0 1-4.3-2.1L5 14.4a1.4 1.4 0 0 1 2.2-1.7L9 14.6V11" {...stroke} />
    </>
  ),
  front: ({ stroke }) => (
    <>
      <Rect x="3.5" y="3.5" width="11" height="11" rx="1.5" {...stroke} fill="none" />
      <Path d="M9.5 9.5h11v11h-11z" {...stroke} />
    </>
  ),
  back: ({ stroke }) => (
    <>
      <Path d="M9.5 9.5h11v11h-11z" {...stroke} />
      <Rect x="3.5" y="3.5" width="11" height="11" rx="1.5" {...stroke} strokeDasharray="2.4 2.4" />
    </>
  ),
  forward: ({ stroke }) => <Path d="M12 19V6M6.5 11.5 12 6l5.5 5.5M5 20h14" {...stroke} />,
  backward: ({ stroke }) => <Path d="M12 5v13M6.5 12.5 12 18l5.5-5.5M5 4h14" {...stroke} />,
  flipH: ({ stroke }) => <Path d="M12 3.5v17M8.5 7 3.5 17h5zM15.5 7l5 10h-5z" {...stroke} />,
  flipV: ({ stroke }) => <Path d="M3.5 12h17M7 8.5 17 3.5v5zM7 15.5l10 5v-5z" {...stroke} />,
  rotate: ({ stroke }) => (
    <>
      <Path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5" {...stroke} />
      <Path d="M19.8 4.2v4.1h-4.1" {...stroke} />
    </>
  ),
  download: ({ stroke }) => <Path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M4.5 19.5h15" {...stroke} />,
  keyboard: ({ stroke, color }) => (
    <>
      <Rect x="2.8" y="6" width="18.4" height="12" rx="2" {...stroke} />
      <Path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M7.5 14h9" {...stroke} strokeWidth={2} />
      <Circle cx="6.5" cy="10" r="0.1" fill={color} />
    </>
  ),
  map: ({ stroke }) => <Path d="M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2v-13ZM9 4.5v13M15 6.5v13" {...stroke} />,
  play: ({ stroke, color }) => <Path d="M8 5.5v13l10.5-6.5L8 5.5Z" {...stroke} fill={color} />,
  unlock: ({ stroke }) => (
    <>
      <Rect x="5" y="10.5" width="14" height="9.5" rx="2" {...stroke} />
      <Path d="M8.5 10.5V8a3.5 3.5 0 0 1 6.8-1.2" {...stroke} />
    </>
  ),
  eye: ({ stroke }) => (
    <>
      <Path d="M2.8 12S6 5.8 12 5.8 21.2 12 21.2 12 18 18.2 12 18.2 2.8 12 2.8 12Z" {...stroke} />
      <Circle cx="12" cy="12" r="2.8" {...stroke} />
    </>
  ),
  eyeOff: ({ stroke }) => (
    <>
      <Path d="M4 4l16 16M9.9 6.1A8.6 8.6 0 0 1 12 5.8c6 0 9.2 6.2 9.2 6.2a15.5 15.5 0 0 1-3 3.7M6.3 8A15 15 0 0 0 2.8 12S6 18.2 12 18.2c1.3 0 2.5-.3 3.5-.8" {...stroke} />
    </>
  ),
  shapes: ({ stroke }) => (
    <>
      <Rect x="3.5" y="12.5" width="8" height="8" rx="1.5" {...stroke} />
      <Circle cx="16" cy="8" r="4.5" {...stroke} />
    </>
  ),
  help: ({ stroke, color }) => (
    <>
      <Circle cx="12" cy="12" r="8.6" {...stroke} />
      <Path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.8" {...stroke} />
      <Circle cx="12" cy="16.8" r="0.9" fill={color} />
    </>
  ),
  settings: ({ stroke }) => (
    <>
      <Path d="M4 7h9M17 7h3M4 17h3M11 17h9M4 12h3M11 12h9" {...stroke} />
      <Circle cx="15" cy="7" r="2" {...stroke} />
      <Circle cx="9" cy="17" r="2" {...stroke} />
      <Circle cx="9" cy="12" r="0.1" {...stroke} />
    </>
  ),
  cut: ({ stroke }) => (
    <>
      <Circle cx="6.5" cy="17.5" r="2.5" {...stroke} />
      <Circle cx="6.5" cy="6.5" r="2.5" {...stroke} />
      <Path d="M8.3 8.3 20 18M8.3 15.7 20 6" {...stroke} />
    </>
  ),
  paste: ({ stroke }) => (
    <>
      <Rect x="5" y="5" width="14" height="16" rx="2" {...stroke} />
      <Path d="M9 5V4h6v1M8.5 11h7M8.5 15h5" {...stroke} />
    </>
  ),
  alignLeft: ({ stroke }) => <Path d="M4.5 4v16M8 7.5h11M8 14.5h7" {...stroke} />,
  alignCenter: ({ stroke }) => <Path d="M12 4v16M5.5 7.5h13M8 14.5h8" {...stroke} />,
  alignRight: ({ stroke }) => <Path d="M19.5 4v16M5 7.5h11M9 14.5h7" {...stroke} />,
  alignTop: ({ stroke }) => <Path d="M4 4.5h16M7.5 8v11M14.5 8v7" {...stroke} />,
  alignMiddle: ({ stroke }) => <Path d="M4 12h16M7.5 5.5v13M14.5 8v8" {...stroke} />,
  alignBottom: ({ stroke }) => <Path d="M4 19.5h16M7.5 5v11M14.5 9v7" {...stroke} />,
  distributeH: ({ stroke }) => <Path d="M4.5 4v16M19.5 4v16M10 8h4v8h-4z" {...stroke} />,
  distributeV: ({ stroke }) => <Path d="M4 4.5h16M4 19.5h16M8 10h8v4H8z" {...stroke} />,
  fit: ({ stroke }) => <Path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" {...stroke} />,
  search: ({ stroke }) => (
    <>
      <Circle cx="11" cy="11" r="6.5" {...stroke} />
      <Path d="m16 16 4.2 4.2" {...stroke} />
    </>
  ),
  upload: ({ stroke }) => <Path d="M12 15.5v-11m-4.5 4.5L12 4.5 16.5 9M4.5 19.5h15" {...stroke} />,
  book: ({ stroke }) => <Path d="M4.5 5.5A1.5 1.5 0 0 1 6 4h12.5v14.5H6.5a2 2 0 0 0-2 2V5.5ZM8 8h7" {...stroke} />,
  key: ({ stroke }) => (
    <>
      <Circle cx="8" cy="15" r="3.8" {...stroke} />
      <Path d="m10.7 12.3 8.3-8.3M15.5 7.5l2.5 2.5M13 10l2 2" {...stroke} />
    </>
  ),
  square: ({ stroke }) => <Rect x="4.5" y="4.5" width="15" height="15" rx="2" {...stroke} />,
  circle: ({ stroke }) => <Circle cx="12" cy="12" r="7.8" {...stroke} />,
  bold: ({ stroke }) => <Path d="M7 4.5h6a3.5 3.5 0 0 1 0 7H7zM7 11.5h7a3.5 3.5 0 0 1 0 7H7z" {...stroke} />,
  italic: ({ stroke }) => <Path d="M14 4.5h-4M14 4.5 10 19.5m0 0H6M16 19.5h-4" {...stroke} />,
  layers: ({ stroke }) => (
    <>
      <Path d="M12 4 3.5 8.5 12 13l8.5-4.5L12 4Z" {...stroke} />
      <Path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" {...stroke} />
    </>
  ),
  connect: ({ stroke, color }) => (
    <>
      <Circle cx="5.5" cy="17.5" r="2.6" {...stroke} />
      <Circle cx="18.5" cy="6.5" r="2.6" {...stroke} />
      <Path d="M7.5 15.7 16.5 8.3" {...stroke} />
      <Path d="m13.6 7.6 3 .5-.6 3" {...stroke} />
    </>
  ),
  frame: ({ stroke }) => <Path d="M4 8.5V5.5A1.5 1.5 0 0 1 5.5 4h3M15.5 4h3A1.5 1.5 0 0 1 20 5.5v3M20 15.5v3a1.5 1.5 0 0 1-1.5 1.5h-3M8.5 20h-3A1.5 1.5 0 0 1 4 18.5v-3" {...stroke} />,
  contrast: ({ stroke, color }) => (
    <>
      <Circle cx="12" cy="12" r="8" {...stroke} />
      <Path d="M12 4a8 8 0 0 1 0 16Z" fill={color} />
    </>
  ),
  send: ({ stroke }) => (
    <>
      <Path d="M20.2 3.8 3.6 9.9l6.1 2.2 2.2 6.2 8.3-14.5Z" {...stroke} />
      <Path d="M9.9 12.2 20.2 3.8" {...stroke} />
    </>
  ),
}
