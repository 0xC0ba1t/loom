import { Image } from 'expo-image'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native'

import { canExportImage, downloadBlob, exportBoardJson, renderBoard, slug, type ExportOptions } from '../core/export'
import { buildShareHtml } from '../core/shareHtml'
import { unionBounds } from '../core/geometry'
import { colors, radius } from '../core/theme'
import type { Board } from '../core/types'
import { AppText } from './AppText'
import { Button } from './Button'
import { PressableScale } from './PressableScale'
import { Sheet } from './Sheet'

type Props = { visible: boolean; onClose: () => void; board: Board; selectedIds: string[]; onDone?: (what: 'png' | 'backup' | 'copy' | 'page') => void }

const BG: [ExportOptions['background'], string][] = [
  ['cork', 'Cork'],
  ['white', 'White'],
  ['transparent', 'Transparent'],
]
const PAD: [number, string][] = [
  [24, 'Tight'],
  [60, 'Normal'],
  [120, 'Roomy'],
]

/** Save the board as a picture, with a live preview of what you will get. */
export function ExportSheet({ visible, onClose, board, selectedIds, onDone }: Props) {
  const [format, setFormat] = useState<'png' | 'jpeg'>('png')
  const [scale, setScale] = useState<1 | 2 | 3>(2)
  const [background, setBackground] = useState<ExportOptions['background']>('cork')
  const [padding, setPadding] = useState(60)
  const [only, setOnly] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const urlRef = useRef<string | null>(null)

  const ids = only && selectedIds.length ? selectedIds : undefined
  const subject = board.items.filter((i) => !i.hidden && (!ids || ids.includes(i.id)))
  const box = unionBounds(subject)
  const px = box ? { w: Math.round((box.w + padding * 2) * scale), h: Math.round((box.h + padding * 2) * scale) } : null

  useEffect(() => {
    if (!visible || !canExportImage) return
    let live = true
    const t = setTimeout(async () => {
      try {
        const blob = await renderBoard(board, { scale: 1, background, format: 'png', ids, padding })
        if (!live) return
        const url = URL.createObjectURL(blob)
        if (urlRef.current) URL.revokeObjectURL(urlRef.current)
        urlRef.current = url
        setPreview(url)
        setError(null)
      } catch (e) {
        if (live) {
          setPreview(null)
          setError(e instanceof Error ? e.message : 'No preview.')
        }
      }
    }, 160)
    return () => {
      live = false
      clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, background, padding, only, board.items])

  const make = () => renderBoard(board, { scale, background, format, ids, padding })

  const save = async () => {
    setBusy(true)
    try {
      const blob = await make()
      downloadBlob(blob, `${slug(board.name)}.${format === 'jpeg' ? 'jpg' : 'png'}`)
      onDone?.('png')
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The picture could not be saved.')
    } finally {
      setBusy(false)
    }
  }

  const copy = async () => {
    setBusy(true)
    try {
      const blob = await renderBoard(board, { scale, background, format: 'png', ids, padding })
      const Item = (window as unknown as { ClipboardItem?: new (d: Record<string, Blob>) => unknown }).ClipboardItem
      if (!Item || !navigator.clipboard?.write) throw new Error('Copying a picture is not supported in this browser. Use Save instead.')
      await navigator.clipboard.write([new Item({ 'image/png': blob }) as never])
      onDone?.('copy')
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not copy the picture.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet visible={visible} onClose={onClose} title="Export">
      {canExportImage ? (
        <>
          <View style={styles.preview}>
            {preview ? <Image source={{ uri: preview }} style={StyleSheet.absoluteFill} contentFit="contain" /> : <ActivityIndicator color={colors.pin} />}
            {Platform.OS === 'web' && background === 'transparent' ? null : null}
          </View>
          <AppText variant="meta" tone="muted">
            {px ? `${px.w} × ${px.h} pixels` : 'Nothing to export yet'}
          </AppText>

          <Group label="Format">
            <Seg value={format} options={[['png', 'PNG'], ['jpeg', 'JPEG']]} onChange={(v) => setFormat(v as 'png' | 'jpeg')} />
          </Group>
          <Group label="Size">
            <Seg value={String(scale)} options={[['1', 'Small'], ['2', 'Sharp'], ['3', 'Extra sharp']]} onChange={(v) => setScale(Number(v) as 1 | 2 | 3)} />
          </Group>
          <Group label="Background">
            <Seg value={background} options={BG} onChange={(v) => setBackground(v as ExportOptions['background'])} />
          </Group>
          <Group label="Space around">
            <Seg value={String(padding)} options={PAD.map(([n, l]) => [String(n), l])} onChange={(v) => setPadding(Number(v))} />
          </Group>
          {selectedIds.length ? (
            <Group label="What to include">
              <Seg value={only ? 'sel' : 'all'} options={[['all', 'Whole board'], ['sel', `${selectedIds.length} selected`]]} onChange={(v) => setOnly(v === 'sel')} />
            </Group>
          ) : null}
          {format === 'jpeg' && background === 'transparent' ? (
            <AppText variant="bodySm" tone="muted">
              JPEG cannot be transparent, so it will be white.
            </AppText>
          ) : null}
          {error ? (
            <AppText variant="bodySm" tone="danger" accessibilityLiveRegion="polite">
              {error}
            </AppText>
          ) : null}
          <View style={styles.actions}>
            <Button label={busy ? 'Saving…' : `Save ${format.toUpperCase()}`} icon="download" variant="primary" onPress={() => void save()} loading={busy} disabled={!px} />
            <Button label="Copy picture" icon="copy" onPress={() => void copy()} disabled={busy || !px} />
          </View>
        </>
      ) : (
        <AppText variant="body" tone="soft">
          Saving a picture works in the web and desktop apps. Here you can save a backup file that you can open on any device.
        </AppText>
      )}
      {canExportImage ? (
        <View style={styles.backup}>
          <AppText variant="bodySm" tone="muted" style={{ flex: 1 }}>
            A web page anyone can open to look around the board. Pictures are inside the file. Nothing to install.
          </AppText>
          <Button
            label={busy ? 'Building…' : 'Save web page'}
            size="sm"
            loading={busy}
            onPress={() => {
              setBusy(true)
              void buildShareHtml(board)
                .then((html) => {
                  downloadBlob(new Blob([html], { type: 'text/html' }), `${slug(board.name)}.html`)
                  onDone?.('page')
                  onClose()
                })
                .catch((e) => setError(e instanceof Error ? e.message : 'Could not build the page.'))
                .finally(() => setBusy(false))
            }}
          />
        </View>
      ) : null}
      <View style={styles.backup}>
        <AppText variant="bodySm" tone="muted" style={{ flex: 1 }}>
          Backup file with everything on the board, to import later.
        </AppText>
        <Button
          label="Save backup"
          size="sm"
          onPress={() => {
            void exportBoardJson(board).then(() => {
              onDone?.('backup')
              onClose()
            })
          }}
        />
      </View>
    </Sheet>
  )
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 5 }}>
      <AppText variant="label" tone="soft">
        {label}
      </AppText>
      {children}
    </View>
  )
}

function Seg({ value, options, onChange }: { value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <View style={styles.seg}>
      {options.map(([v, text]) => (
        <PressableScale key={v} haptic="none" scaleTo={1} onPress={() => onChange(v)} hoverStyle={{ backgroundColor: value === v ? colors.walnut : 'rgba(36,29,21,0.06)' }} style={[styles.segItem, value === v && styles.segOn]}>
          <AppText variant="bodySm" style={{ color: value === v ? '#fff' : colors.ink }}>
            {text}
          </AppText>
        </PressableScale>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  preview: { height: 190, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#E9E4DA' },
  seg: { flexDirection: 'row', borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radius.md, overflow: 'hidden' },
  segItem: { flex: 1, height: 34, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.walnut },
  actions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  backup: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.cardLine },
})
