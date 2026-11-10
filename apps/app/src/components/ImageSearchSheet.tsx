import { Image } from 'expo-image'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native'

import { creditFor, searchImages, type SearchHit } from '../core/imageSearch'
import { fileToImage, type PickedImage } from '../core/images'
import { colors, font, radius } from '../core/theme'
import { AppText } from './AppText'
import { Button } from './Button'
import { Icon } from './Icon'
import { PressableScale } from './PressableScale'
import { Sheet } from './Sheet'

export type FoundPicture = PickedImage & { caption: string; credit: string; alt: string }

type Props = { visible: boolean; onClose: () => void; onAdd: (pictures: FoundPicture[]) => void }

/** Search a library of freely licensed pictures and pin the ones you like. Credits are kept. */
export function ImageSearchSheet({ visible, onClose, onAdd }: Props) {
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<SearchHit[]>([])
  const [more, setMore] = useState(false)
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState(false)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const abort = useRef<AbortController | null>(null)

  const [wasVisible, setWasVisible] = useState(visible)
  if (visible !== wasVisible) {
    setWasVisible(visible)
    if (!visible) setPicked([])
  }
  useEffect(() => {
    if (!visible) abort.current?.abort()
  }, [visible])

  const run = async (nextPage: number) => {
    if (!q.trim()) return
    abort.current?.abort()
    abort.current = new AbortController()
    setBusy(true)
    setError(null)
    try {
      const r = await searchImages(q.trim(), nextPage, abort.current.signal)
      setHits((h) => (nextPage === 1 ? r.hits : [...h, ...r.hits]))
      setMore(r.more)
      setPage(nextPage)
      if (nextPage === 1 && !r.hits.length) setError('No pictures found. Try different words.')
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError(e instanceof Error ? e.message : 'The search failed.')
    } finally {
      setBusy(false)
    }
  }

  const add = async () => {
    setAdding(true)
    try {
      const chosen = hits.filter((h) => picked.includes(h.id))
      const out: FoundPicture[] = []
      for (const h of chosen) {
        const c = creditFor(h)
        let img: PickedImage = { uri: h.thumb, width: h.width, height: h.height }
        if (Platform.OS === 'web') {
          try {
            const blob = await (await fetch(h.thumb)).blob()
            img = await fileToImage(blob)
          } catch {
            /* keep the remote address */
          }
        }
        out.push({ ...img, caption: c.caption, credit: c.credit, alt: h.title })
      }
      onAdd(out)
      onClose()
    } finally {
      setAdding(false)
    }
  }

  return (
    <Sheet visible={visible} onClose={onClose} title="Find pictures">
      <View style={styles.searchRow}>
        <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => void run(1)} placeholder="Try “linen sofa” or “autumn coat”" placeholderTextColor={colors.faint} returnKeyType="search" autoFocus style={styles.input} accessibilityLabel="Search for pictures" />
        <Button label="Search" icon="search" variant="primary" onPress={() => void run(1)} loading={busy && page === 1} disabled={!q.trim()} />
      </View>
      <AppText variant="meta" tone="muted">
        Free pictures from Openverse. Each one keeps its creator and licence as a credit.
      </AppText>
      {error ? (
        <AppText variant="bodySm" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
      <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        {hits.map((h) => {
          const on = picked.includes(h.id)
          return (
            <PressableScale key={h.id} haptic="none" onPress={() => setPicked((p) => (on ? p.filter((x) => x !== h.id) : [...p, h.id]))} style={[styles.cell, on && styles.cellOn]} accessibilityLabel={`${h.title} by ${h.creator}`} tip={`${h.title} · ${creditFor(h).caption}`} tipSide="top">
              <Image source={{ uri: h.thumb }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={h.title} />
              {on ? (
                <View style={styles.check}>
                  <Icon name="check" size={13} color="#fff" strokeWidth={2.4} />
                </View>
              ) : null}
            </PressableScale>
          )
        })}
        {busy && page > 1 ? <ActivityIndicator color={colors.pin} /> : null}
      </ScrollView>
      <View style={styles.actions}>
        {more ? <Button label="More results" onPress={() => void run(page + 1)} disabled={busy} /> : null}
        <Button label={adding ? 'Adding…' : picked.length ? `Add ${picked.length} to the board` : 'Pick pictures to add'} variant="primary" onPress={() => void add()} disabled={!picked.length || adding} loading={adding} />
      </View>
    </Sheet>
  )
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, minHeight: 44, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.lineStrong, backgroundColor: colors.mount, paddingHorizontal: 12, fontFamily: font.regular, fontSize: 15, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '31.5%', aspectRatio: 1, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: 'rgba(36,29,21,0.08)', borderWidth: 2, borderColor: 'transparent' },
  cellOn: { borderColor: colors.pin },
  check: { position: 'absolute', right: 5, top: 5, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.pin, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
})
