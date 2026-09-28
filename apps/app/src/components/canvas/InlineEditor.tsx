import { useRef, useState } from 'react'
import { StyleSheet, TextInput, View } from 'react-native'

import { colors, font } from '../../core/theme'
import type { Item } from '../../core/types'

type Props = {
  item: Item
  view: { tx: number; ty: number; zoom: number }
  origin: number
  /** Commit the new text, or null to cancel. */
  onDone: (text: string | null) => void
}

/** A text box laid exactly over the item, so you type on the board itself. */
export function InlineEditor({ item, view, origin, onDone }: Props) {
  const [text, setText] = useState(item.text ?? '')
  const done = useRef(false)
  const z = view.zoom
  const cx = (item.x + item.w / 2 + origin) * z + view.tx
  const cy = (item.y + item.h / 2 + origin) * z + view.ty
  const isNote = item.kind === 'note'
  const size = (item.fontSize ?? (isNote ? 16 : item.kind === 'text' ? 34 : item.kind === 'frame' ? 15 : 17)) * z
  const lh = (item.lineHeight ?? (isNote ? 1.5 : 1.1)) * size
  const pad = (isNote ? 16 : item.kind === 'text' && item.fill ? 10 : 0) * z

  const finish = (value: string | null) => {
    if (done.current) return
    done.current = true
    onDone(value)
  }

  // Frames and links only have a short title, so they edit in a one-line strip.
  const strip = item.kind === 'frame' || item.kind === 'link'
  const box = strip
    ? { left: cx - (item.w * z) / 2 + 8 * z, top: cy - (item.h * z) / 2 + (item.kind === 'frame' ? 4 : item.h * z * 0.28) * 1, width: item.w * z - 16 * z, height: Math.max(26, 28 * z) }
    : { left: cx - (item.w * z) / 2, top: cy - (item.h * z) / 2, width: item.w * z, height: item.h * z }

  return (
    <View pointerEvents="box-none" style={[styles.wrap, box, { transform: [{ rotate: `${item.rotation}deg` }] }]}>
      <TextInput
        autoFocus
        multiline={!strip}
        value={text}
        onChangeText={setText}
        onBlur={() => finish(text)}
        onKeyPress={(e) => {
          const k = (e.nativeEvent as unknown as { key?: string; ctrlKey?: boolean; metaKey?: boolean }) 
          if (k.key === 'Escape') finish(null)
          else if (k.key === 'Enter' && (strip || k.ctrlKey || k.metaKey)) finish(text)
        }}
        selectionColor="rgba(210,56,43,0.35)"
        placeholder={isNote ? 'Write it down' : 'Type here'}
        placeholderTextColor="rgba(36,29,21,0.4)"
        style={[
          styles.input,
          {
            fontSize: size,
            lineHeight: lh,
            padding: pad,
            paddingTop: isNote ? 22 * z : pad,
            textAlign: item.align ?? 'left',
            letterSpacing: item.tracking ?? 0,
            fontFamily: item.kind === 'text' ? (item.italic ? font.italic : item.bold === false ? font.medium : font.black) : item.bold || item.kind === 'frame' ? font.bold : font.regular,
            color: item.textColor ?? (item.kind === 'text' ? colors.walnut : colors.blue),
          },
        ]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', zIndex: 15, borderWidth: 2, borderColor: colors.pin, backgroundColor: 'rgba(255,251,234,0.92)' },
  input: { flex: 1, textAlignVertical: 'top', outlineStyle: 'none' } as never,
})
