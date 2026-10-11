import { useState } from 'react'
import { StyleSheet, TextInput, View } from 'react-native'

import { colors, font, radius, space } from '../core/theme'
import type { Item } from '../core/types'
import { AppText } from './AppText'
import { Button } from './Button'
import { Sheet } from './Sheet'

type Props = {
  item: Item | null
  onClose: () => void
  onSave: (id: string, patch: Partial<Item>) => void
  onDelete: (id: string) => void
}

export function ItemSheet({ item, onClose, onSave, onDelete }: Props) {
  const [text, setText] = useState('')

  // Load the item's text when a different item opens.
  const [loadedFor, setLoadedFor] = useState<Item | null>(null)
  if (item !== loadedFor) {
    setLoadedFor(item)
    setText(item?.text ?? '')
  }

  const editable = item?.kind === 'note' || item?.kind === 'text'

  return (
    <Sheet
      visible={!!item}
      onClose={onClose}
      title={item?.kind === 'note' ? 'Edit note' : item?.kind === 'text' ? 'Edit heading' : item?.kind === 'image' ? 'Picture' : 'Colour strip'}
      footer={
        <View style={styles.footerRow}>
          <Button label="Remove" variant="danger" icon="trash" onPress={() => item && onDelete(item.id)} />
          {editable ? (
            <Button
              label="Save"
              variant="primary"
              onPress={() => {
                if (item) onSave(item.id, { text })
                onClose()
              }}
            />
          ) : (
            <Button label="Done" onPress={onClose} />
          )}
        </View>
      }
    >
      {editable ? (
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          autoFocus
          placeholder="Write it down"
          placeholderTextColor={colors.faint}
          selectionColor="rgba(210,56,43,0.3)"
          style={styles.input}
        />
      ) : (
        <AppText variant="body" tone="soft">
          {item?.kind === 'image' ? item.alt || 'A picture on this board.' : 'Drag it next to the things it goes with.'}
        </AppText>
      )}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  input: {
    minHeight: 140,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
    backgroundColor: colors.mount,
    padding: 12,
    fontFamily: font.regular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.blue,
    textAlignVertical: 'top',
  },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
})
