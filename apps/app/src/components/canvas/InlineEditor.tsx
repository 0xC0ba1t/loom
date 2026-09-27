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

