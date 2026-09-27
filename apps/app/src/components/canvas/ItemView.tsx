import { Image } from 'expo-image'
import { memo } from 'react'
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native'

import { imageSource } from '../../core/library'
import { useResolvedUri } from '../../core/imageStore'
import { NOTE_HEX, colors, font, shadow } from '../../core/theme'
import type { ImageFilters, Item } from '../../core/types'
import { AppText } from '../AppText'
import { Pin } from '../Pin'
import { Rules } from '../Rules'

/** CSS filter string (web) from the item's filter settings. */
export function cssFilter(f?: ImageFilters): string | undefined {
  if (!f) return undefined
  const parts: string[] = []
  if (f.brightness !== undefined && f.brightness !== 1) parts.push(`brightness(${f.brightness})`)
  if (f.contrast !== undefined && f.contrast !== 1) parts.push(`contrast(${f.contrast})`)
  if (f.saturate !== undefined && f.saturate !== 1) parts.push(`saturate(${f.saturate})`)
  if (f.grayscale) parts.push(`grayscale(${f.grayscale})`)
  if (f.sepia) parts.push(`sepia(${f.sepia})`)
  if (f.hue) parts.push(`hue-rotate(${f.hue}deg)`)
  if (f.blur) parts.push(`blur(${f.blur}px)`)
  return parts.length ? parts.join(' ') : undefined
}

function nativeFilter(f?: ImageFilters) {
  if (!f) return undefined
  const out: Record<string, number>[] = []
  if (f.brightness !== undefined && f.brightness !== 1) out.push({ brightness: f.brightness })
  if (f.contrast !== undefined && f.contrast !== 1) out.push({ contrast: f.contrast })
  if (f.saturate !== undefined && f.saturate !== 1) out.push({ saturate: f.saturate })
  if (f.grayscale) out.push({ grayscale: f.grayscale })
  if (f.sepia) out.push({ sepia: f.sepia })
  if (f.hue) out.push({ hueRotate: f.hue as never })
  if (f.blur) out.push({ blur: f.blur })
  return out.length ? out : undefined
}

function filterStyle(f?: ImageFilters): object {
  if (Platform.OS === 'web') {
    const css = cssFilter(f)
    return css ? { filter: css } : {}
  }
  const n = nativeFilter(f)
  return n ? { filter: n } : {}
}

const MOUNT = 8

/** A near-invisible hairline gives Android something to anti-alias on rotated cards. */
const EDGE = { borderWidth: 0.75, borderColor: 'rgba(36,29,21,0.08)' } as const

/** The picture source for an image item: bundled artwork, a stored picture, or any other address. */
export function useImageSource(item: Item): number | { uri: string } | undefined {
  const lib = item.src?.startsWith('lib:') ? imageSource(item) : null
  const uri = useResolvedUri(lib ? undefined : item.src)
  if (lib) return lib ?? undefined
  return uri ? { uri } : undefined
}

type Props = { item: Item }

/** Draws one item filling its own box. Position and rotation are applied by the caller. */
export const ItemView = memo(function ItemView({ item }: Props) {
  const imgSource = useImageSource(item)
  const flip: ViewStyle = {
    opacity: item.opacity ?? 1,
    transform: [{ scaleX: item.flipX ? -1 : 1 }, { scaleY: item.flipY ? -1 : 1 }],
  }
  const lift = item.shadow === 'none' ? null : item.shadow === 'lifted' ? shadow('md') : item.shadow === 'soft' ? shadow('sm') : null
  const border: ViewStyle = item.borderWidth ? { borderWidth: item.borderWidth, borderColor: item.borderColor ?? colors.ink } : {}
  const showPin = item.pin ?? (item.kind === 'image' || item.kind === 'note' || item.kind === 'swatch' || item.kind === 'link')

  let body: React.ReactNode = null

  if (item.kind === 'image') {
    const mount = item.mount !== false
    const source = imgSource
    const frame: ViewStyle = mount
      ? { padding: MOUNT, paddingBottom: item.caption ? 34 : MOUNT * 2.4, backgroundColor: colors.mount, ...EDGE }
      : { backgroundColor: 'rgba(0,0,0,0.04)' }
    body = (
      <View style={[styles.fill, frame, border, { borderRadius: item.radius ?? 0, overflow: 'hidden' }, lift ?? (item.shadow === undefined ? shadow(mount ? 'md' : 'sm') : null)]}>
        <Image
          source={source}
          style={[styles.fill, filterStyle(item.filters), { borderRadius: mount ? Math.max(0, (item.radius ?? 0) - MOUNT) : 0 }]}
          contentFit={item.fit ?? 'cover'}
          transition={120}
          accessibilityLabel={item.alt}
        />
        {mount && item.caption ? (
          <AppText variant="meta" tone="blue" numberOfLines={1} style={styles.caption}>
            {item.caption}
          </AppText>
        ) : null}
      </View>
    )
  } else if (item.kind === 'note') {
    const size = item.fontSize ?? 16
    const bg = item.fill ?? NOTE_HEX[item.color ?? 'butter']
    body = (
      <View style={[styles.fill, { backgroundColor: bg, padding: 16, paddingTop: 22, borderRadius: item.radius ?? 0, overflow: 'hidden' }, border, lift ?? shadow('sm')]}>
        {item.color === 'paper' && !item.fill ? <Rules top={36} gap={size * (item.lineHeight ?? 1.5)} /> : null}
        <AppText
          style={{
            fontFamily: item.bold ? font.bold : item.italic ? font.italic : font.regular,
            fontStyle: item.italic ? 'italic' : 'normal',
            fontSize: size,
            lineHeight: size * (item.lineHeight ?? 1.5),
            letterSpacing: item.tracking ?? 0,
            textAlign: item.align ?? 'left',
            color: item.textColor ?? colors.blue,
          }}
        >
          {item.text}
        </AppText>
      </View>
    )
  } else if (item.kind === 'swatch') {
    body = (
      <View style={[styles.fill, { flexDirection: 'row', padding: MOUNT, backgroundColor: colors.mount, borderRadius: item.radius ?? 0 }, EDGE, border, lift ?? shadow('sm')]}>
        {(item.colors ?? []).map((hex, i) => (
          <View key={`${hex}-${i}`} style={{ flex: 1, backgroundColor: hex }} />
        ))}
      </View>
    )
  } else if (item.kind === 'link') {
    body = (
      <View style={[styles.fill, { backgroundColor: colors.card, borderRadius: item.radius ?? 4, padding: 14, justifyContent: 'center', gap: 3, overflow: 'hidden' }, border, lift ?? shadow('sm')]}>
        <AppText variant="meta" tone="muted" numberOfLines={1}>
          Link
        </AppText>
        <AppText variant="h3" tone="blue" numberOfLines={2} style={{ textDecorationLine: 'underline' }}>
          {item.text || item.url}
        </AppText>
        <AppText variant="bodySm" tone="muted" numberOfLines={1}>
          {item.caption || item.url}
        </AppText>
      </View>
    )
  } else if (item.kind === 'frame') {
    body = (
      <View style={[styles.fill, { backgroundColor: item.fill ?? 'rgba(243,233,218,0.28)', borderRadius: item.radius ?? 6, borderWidth: item.borderWidth ?? 2, borderColor: item.borderColor ?? '#F3E9DA', borderStyle: item.dash ? 'dashed' : 'solid' }]}>
        <View style={styles.frameTitle}>
          <AppText variant="label" style={{ color: item.textColor ?? colors.walnut, fontFamily: font.bold, fontSize: item.fontSize ?? 15 }} numberOfLines={1}>
            {item.text || 'Section'}
          </AppText>
        </View>
      </View>
    )
  } else if (item.kind === 'shape') {
    const ellipse = item.shapeKind === 'ellipse'
    body = (
      <View
        style={[
          styles.fill,
          { backgroundColor: item.fill ?? '#8A6540', borderRadius: ellipse ? 9999 : (item.radius ?? 0) },
          border,
          lift,
        ]}
      />
    )
  } else {
    const size = item.fontSize ?? 34
    body = (
      <View style={[styles.fill, item.fill ? { backgroundColor: item.fill, padding: 10 } : null, { borderRadius: item.radius ?? 0 }, border, lift]}>
        <AppText
          style={{
            fontFamily: item.italic ? font.italic : item.bold === false ? font.medium : font.black,
            fontStyle: item.italic ? 'italic' : 'normal',
            fontSize: size,
            lineHeight: size * (item.lineHeight ?? 1.1),
            letterSpacing: item.tracking ?? -size * 0.03,
            textAlign: item.align ?? 'left',
            color: item.textColor ?? colors.walnut,
          }}
        >
          {item.text}
        </AppText>
      </View>
    )
  }

  return (
    <View style={[styles.fill, flip]} pointerEvents="none">
      {body}
      {showPin ? <Pin /> : null}
    </View>
  )
})

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  caption: { position: 'absolute', left: MOUNT + 2, right: MOUNT, bottom: 8 },
  frameTitle: { position: 'absolute', left: 10, top: 6, right: 10, height: 24, justifyContent: 'center' },
})
