import { Platform, StyleSheet, View } from 'react-native'

import { colors, radius } from '../core/theme'
import { AppText } from './AppText'
import { Sheet } from './Sheet'

export const isMac = Platform.OS === 'web' && typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
export const MOD = isMac ? '⌘' : 'Ctrl'

type Row = [label: string, keys: string[]]
const GROUPS: { title: string; rows: Row[] }[] = [
  {
    title: 'Tools',
    rows: [
      ['Select and move', ['V']],
      ['Hand, to pan', ['H']],
      ['Pan while held', ['Space', '+ drag']],
      ['Pan with the mouse', ['Middle button', '+ drag']],
      ['Add pictures', ['I']],
      ['Add a note', ['N']],
      ['Add a heading', ['T']],
      ['Add a shape', ['S']],
      ['Add a colour strip', ['C']],
      ['Add a section (frame)', ['Shift', 'F']],
      ['Connect two items', ['L', '+ drag']],
      ['Find pictures online', ['Shift', 'I']],
      ['Ask for ideas', ['A']],
    ],
  },
  {
    title: 'Select',
    rows: [
      ['Select several', ['Drag on empty board']],
      ['Add to selection', ['Shift', '+ click']],
      ['Select everything', [MOD, 'A']],
      ['Next item', ['Tab']],
      ['First item', ['Enter']],
      ['Deselect', ['Esc']],
      ['Open context menu', ['Right click']],
    ],
  },
  {
    title: 'Edit',
    rows: [
      ['Undo', [MOD, 'Z']],
      ['Redo', [MOD, 'Shift', 'Z']],
      ['Copy, cut, paste', [MOD, 'C / X / V']],
      ['Paste pictures from the clipboard', [MOD, 'V']],
      ['Duplicate', [MOD, 'D']],
      ['Duplicate by dragging', ['Alt', '+ drag']],
      ['Delete', ['Backspace']],
      ['Nudge (10 with Shift)', ['Arrow keys']],
      ['Move without snapping', [MOD, '+ drag']],
      ['Free resize, or keep the shape', ['Shift', '+ drag a corner']],
      ['Rotate in 15° steps', ['Shift', '+ drag the knob']],
      ['Rotate 90°', ['R']],
      ['Lock or unlock', [MOD, 'L']],
    ],
  },
  {
    title: 'Arrange',
    rows: [
      ['Bring forward / send backward', [']', '[']],
      ['Bring to front / send to back', ['Shift', ']  /  [']],
      ['Group / ungroup', [MOD, 'G  /  Shift G']],
      ['Tidy into a grid', [MOD, 'Alt', 'G']],
      ['Layers panel', ['Y']],
      ['Format panel', ['F']],
    ],
  },
  {
    title: 'View',
    rows: [
      ['Zoom in / out', [MOD, '+  /  −']],
      ['Zoom with the wheel', [MOD, '+ scroll']],
      ['Zoom to 100%', ['Shift', '0']],
      ['Zoom to fit', ['Shift', '1']],
      ['Zoom to selection', ['Shift', '2']],
      ['Minimap', ['M']],
      ['Snapping on or off', ['Shift', 'S']],
      ['Present', ['P']],
      ['Export a picture', [MOD, 'E']],
      ['This list', ['?']],
    ],
  },
]

type Props = { visible: boolean; onClose: () => void }

export function ShortcutsSheet({ visible, onClose }: Props) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Keyboard and mouse">
      <AppText variant="bodySm" tone="soft">
        Scroll or drag with two fingers to pan. Hold {MOD} and scroll, or pinch, to zoom.
      </AppText>
      {GROUPS.map((g) => (
        <View key={g.title} style={{ gap: 2 }}>
          <AppText variant="label" tone="muted" style={{ marginTop: 6 }}>
            {g.title}
          </AppText>
          {g.rows.map(([label, keys]) => (
            <View key={label} style={styles.row}>
              <AppText variant="bodySm" tone="ink" style={{ flex: 1 }}>
                {label}
              </AppText>
              <View style={styles.keys}>
                {keys.map((k, i) =>
                  k.startsWith('+') || k.includes('/') || k.includes('click') || k.includes('Drag') || k.includes('button') ? (
                    <AppText key={i} variant="meta" tone="muted">
                      {k}
                    </AppText>
                  ) : (
                    <View key={i} style={styles.key}>
                      <AppText variant="meta" tone="ink">
                        {k}
                      </AppText>
                    </View>
                  ),
                )}
              </View>
            </View>
          ))}
        </View>
      ))}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.cardLine },
  keys: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1, flexWrap: 'wrap', justifyContent: 'flex-end' },
  key: { minWidth: 24, paddingHorizontal: 6, height: 24, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.mount, alignItems: 'center', justifyContent: 'center' },
})
