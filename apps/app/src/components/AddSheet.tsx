import { StyleSheet, View } from 'react-native'

import { NOTE_COLORS } from '../core/seed'
import { colors, radius } from '../core/theme'
import type { NoteColor } from '../core/types'
import { AppText } from './AppText'
import { Icon, type IconName } from './Icon'
import { PressableScale } from './PressableScale'
import { Sheet } from './Sheet'

type Props = {
  visible: boolean
  onClose: () => void
  onNote: (color: NoteColor) => void
  onText: () => void
  onSwatch: () => void
  onImage: () => void
  onAgent: () => void
  onFind?: () => void
  onShape?: () => void
  onSection?: () => void
  onConnect?: () => void
}

/** What to pin: a grid of large tiles you can hit with a thumb. */
export function AddSheet({ visible, onClose, onNote, onText, onSwatch, onImage, onAgent, onFind, onShape, onSection, onConnect }: Props) {
  const tiles = ([
    { label: 'Picture', icon: 'image', run: onImage },
    { label: 'Find online', icon: 'search', run: onFind },
    { label: 'Heading', icon: 'text', run: onText },
    { label: 'Shape', icon: 'shapes', run: onShape },
    { label: 'Colours', icon: 'palette', run: onSwatch },
    { label: 'Section', icon: 'frame', run: onSection },
    { label: 'Connect', icon: 'connect', run: onConnect },
    { label: 'Ideas', icon: 'pencil', run: onAgent },
  ] as { label: string; icon: IconName; run?: () => void }[]).filter((t) => t.run)

  return (
    <Sheet visible={visible} onClose={onClose} title="Pin something">
      <View style={{ gap: 10 }}>
        <AppText variant="label" tone="soft">
          Note
        </AppText>
        <View style={styles.colors}>
          {NOTE_COLORS.map((note) => (
            <PressableScale key={note.id} onPress={() => onNote(note.id)} style={[styles.color, { backgroundColor: note.hex }]} accessibilityLabel={`${note.label} note`} />
          ))}
        </View>
      </View>

      <View style={styles.grid}>
        {tiles.map((t) => (
          <PressableScale key={t.label} onPress={t.run} style={styles.tile} accessibilityLabel={t.label}>
            <Icon name={t.icon} size={26} color={colors.blue} />
            <AppText variant="label" tone="ink">
              {t.label}
            </AppText>
          </PressableScale>
        ))}
      </View>
    </Sheet>
  )
}

const styles = StyleSheet.create({
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  color: { width: 48, height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '31%', minHeight: 88, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.mount, alignItems: 'center', justifyContent: 'center', gap: 8 },
})
