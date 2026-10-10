import { useState } from 'react'
import { ScrollView, StyleSheet, TextInput, View } from 'react-native'

import { describeItem } from '../core/describe'
import { colors, font, radius, shadow } from '../core/theme'
import type { Item } from '../core/types'
import { AppText } from './AppText'
import { Icon, type IconName } from './Icon'
import { IconButton } from './IconButton'
import { PressableScale } from './PressableScale'
import { Reveal } from './Reveal'

const KIND_ICON: Record<Item['kind'], IconName> = { image: 'image', note: 'note', text: 'text', swatch: 'palette', shape: 'shapes', link: 'arrowRight', frame: 'square', connector: 'arrowRight' }

type Props = {
  items: Item[]
  selectedIds: string[]
  onSelect: (ids: string[], focus?: boolean) => void
  onPatch: (id: string, patch: Partial<Item>) => void
  onMove: (id: string, dir: 'forward' | 'backward') => void
  onClose: () => void
  floating?: boolean
}

/** Every item on the board, top first. Find, rename, hide, lock and reorder them. */
export function LayersPanel({ items, selectedIds, onSelect, onPatch, onMove, onClose, floating }: Props) {
  const [query, setQuery] = useState('')
  const [renaming, setRenaming] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const rows = [...items].reverse().filter((i) => !query.trim() || describeItem(i).toLowerCase().includes(query.trim().toLowerCase()))

  const panel = (
    <View style={[styles.panel, floating && styles.floating, floating && shadow('lg')]}>
      <View style={styles.head}>
        <AppText variant="h3" tone="blue" style={{ flex: 1 }}>
          Layers
        </AppText>
        <IconButton name="close" label="Close layers" tone="light" size={32} onPress={onClose} keys="Y" />
      </View>
      <View style={styles.search}>
        <Icon name="search" size={15} color={colors.faint} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Search by name or text" placeholderTextColor={colors.faint} style={styles.searchInput} accessibilityLabel="Search layers" />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flex: 1 }}>
        {rows.length === 0 ? (
          <AppText variant="bodySm" tone="muted" style={{ padding: 14 }}>
            {items.length ? 'Nothing matches.' : 'The board is empty.'}
          </AppText>
        ) : null}
        {rows.map((item) => {
          const on = selectedIds.includes(item.id)
          return (
            <View key={item.id} style={[styles.row, on && { backgroundColor: colors.pinSoft }]}>
              <PressableScale
                haptic="none"
                scaleTo={1}
                onPress={() => onSelect([item.id], true)}
                onLongPress={() => {
                  setDraft(item.name ?? describeItem(item))
                  setRenaming(item.id)
                }}
                hoverStyle={{ backgroundColor: on ? colors.pinSoft : 'rgba(36,29,21,0.05)' }}
                style={styles.rowMain}
                accessibilityLabel={`${describeItem(item)}${item.hidden ? ', hidden' : ''}${item.locked ? ', locked' : ''}`}
              >
                <Icon name={KIND_ICON[item.kind]} size={16} color={item.hidden ? colors.faint : colors.inkSoft} />
                {renaming === item.id ? (
                  <TextInput
                    autoFocus
                    value={draft}
                    onChangeText={setDraft}
                    onBlur={() => {
                      onPatch(item.id, { name: draft.trim() || undefined })
                      setRenaming(null)
                    }}
                    onSubmitEditing={() => {
                      onPatch(item.id, { name: draft.trim() || undefined })
                      setRenaming(null)
                    }}
                    style={styles.rename}
                  />
                ) : (
                  <AppText variant="bodySm" tone={item.hidden ? 'faint' : 'ink'} numberOfLines={1} style={{ flex: 1, textDecorationLine: item.hidden ? 'line-through' : 'none' }}>
                    {describeItem(item)}
                  </AppText>
                )}
              </PressableScale>
              <View style={styles.tools}>
                <IconButton name="pencil" label="Rename" tone="light" size={26} tipSide="left" onPress={() => { setDraft(item.name ?? describeItem(item)); setRenaming(item.id) }} />
                <IconButton name="forward" label="Bring forward" tone="light" size={26} tipSide="left" onPress={() => onMove(item.id, 'forward')} />
                <IconButton name="backward" label="Send backward" tone="light" size={26} tipSide="left" onPress={() => onMove(item.id, 'backward')} />
                <IconButton name={item.hidden ? 'eyeOff' : 'eye'} label={item.hidden ? 'Show' : 'Hide'} tone="light" size={26} tipSide="left" active={!!item.hidden} onPress={() => onPatch(item.id, { hidden: !item.hidden })} />
                <IconButton name={item.locked ? 'lock' : 'unlock'} label={item.locked ? 'Unlock' : 'Lock'} tone="light" size={26} tipSide="left" active={!!item.locked} onPress={() => onPatch(item.id, { locked: !item.locked })} />
              </View>
            </View>
          )
        })}
      </ScrollView>
    </View>
  )
  return floating ? (
    <Reveal kind="slideLeft" pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {panel}
    </Reveal>
  ) : (
    panel
  )
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.card, flex: 1 },
  floating: { position: 'absolute', left: 12, top: 12, bottom: 12, width: 290, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, zIndex: 30 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 10, paddingHorizontal: 10, height: 36, borderRadius: radius.md, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.mount },
  searchInput: { flex: 1, fontFamily: font.regular, fontSize: 14, color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 6, minHeight: 40, borderBottomWidth: 1, borderBottomColor: colors.cardLine },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12, minHeight: 40 },
  tools: { flexDirection: 'row' },
  rename: { flex: 1, height: 30, borderWidth: 1, borderColor: colors.pin, borderRadius: radius.sm, paddingHorizontal: 6, fontFamily: font.regular, fontSize: 13, color: colors.ink, backgroundColor: colors.mount },
})
