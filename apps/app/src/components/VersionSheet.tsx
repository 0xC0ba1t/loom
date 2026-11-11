import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { colors, radius } from '../core/theme'
import type { Board } from '../core/types'
import type { Version } from '../core/versions'
import { AppText } from './AppText'
import { BoardPreview } from './BoardCard'
import { Button } from './Button'
import { Sheet } from './Sheet'

type Props = {
  visible: boolean
  onClose: () => void
  board: Board
  load: () => Promise<Version[]>
  onSaveNow: () => Promise<boolean>
  onRestore: (v: Version) => void
}

const when = (at: number) => new Date(at).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })

/** Earlier states of this board. Restoring one can be undone with Undo. */
export function VersionSheet({ visible, onClose, board, load, onSaveNow, onRestore }: Props) {
  const [list, setList] = useState<Version[]>([])
  const [msg, setMsg] = useState<string | null>(null)

  const refresh = () => void load().then(setList)
  const [wasVisible, setWasVisible] = useState(visible)
  if (visible !== wasVisible) {
    setWasVisible(visible)
    if (visible) setMsg(null)
  }
  useEffect(() => {
    if (visible) void load().then(setList)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  return (
    <Sheet visible={visible} onClose={onClose} title="Earlier versions">
      <AppText variant="bodySm" tone="soft">
        Loom keeps a copy of this board every few minutes while you edit. Restoring one replaces what is on the board now, and you can undo it.
      </AppText>
      <Button
        label="Save a version now"
        onPress={() =>
          void onSaveNow().then((ok) => {
            setMsg(ok ? 'Saved.' : 'This board is too large to keep a copy of.')
            refresh()
          })
        }
      />
      {msg ? (
        <AppText variant="bodySm" tone="muted" accessibilityLiveRegion="polite">
          {msg}
        </AppText>
      ) : null}
      {list.length === 0 ? (
        <AppText variant="body" tone="muted">
          No earlier versions yet. They appear as you keep working.
        </AppText>
      ) : null}
      {list.map((v) => (
        <View key={v.id} style={styles.row}>
          <View style={styles.thumb}>
            <BoardPreview board={{ ...board, items: v.items }} width={92} height={62} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="h3">{v.label ?? when(v.at)}</AppText>
            <AppText variant="meta" tone="muted">
              {v.label ? `${when(v.at)} · ` : ''}
              {v.count} {v.count === 1 ? 'item' : 'items'}
            </AppText>
          </View>
          <Button
            label="Restore"
            size="sm"
            onPress={() => {
              onRestore(v)
              onClose()
            }}
          />
        </View>
      ))}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.cardLine },
  thumb: { width: 92, height: 62, borderRadius: radius.sm, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
})
