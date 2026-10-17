/* eslint-disable react-hooks/refs, react-hooks/set-state-in-effect --
   The keyboard listener reads the latest board state through a ref so it can be installed once, and the
   selection is pruned when items disappear (undo, delete). Both are deliberate. */
import { router, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Image as RNImage, Linking, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AddSheet } from '../../components/AddSheet'
import { AgentSheet } from '../../components/AgentSheet'
import { AppText } from '../../components/AppText'
import { Button } from '../../components/Button'
import { Canvas, type CanvasApi, type CanvasView, type CommitInfo, type MenuRequest, type Tool } from '../../components/canvas/Canvas'
import { ContextMenu, type MenuEntry } from '../../components/ContextMenu'
import { ExportSheet } from '../../components/ExportSheet'
import { Field } from '../../components/Field'
import { ImageSearchSheet, type FoundPicture } from '../../components/ImageSearchSheet'
import { LayersPanel } from '../../components/LayersPanel'
import { VersionSheet } from '../../components/VersionSheet'
import { Icon, type IconName } from '../../components/Icon'
import { IconButton } from '../../components/IconButton'
import { Inspector, type InspectorActions } from '../../components/Inspector'
import { ItemSheet } from '../../components/ItemSheet'
import { Minimap } from '../../components/Minimap'
import { Onboarding } from '../../components/Onboarding'
import { PressableScale } from '../../components/PressableScale'
import { ProviderSheet } from '../../components/ProviderSheet'
import { Sheet } from '../../components/Sheet'
import { ShortcutsSheet, MOD } from '../../components/ShortcutsSheet'
import { SyncPill } from '../../components/SyncPill'
import { useToast } from '../../components/Toast'
import { TutorialCard } from '../../components/TutorialCard'
import { align as alignItems, cloneItems, groupItems, makeConnector, makeFrame, makeLink, ungroupItems, distribute as distributeItems, gridArrange, makeImage, makeNote, makeShape, makeSwatch, makeText, matchSize, newId, reorder, type AlignOp, type ZOp } from '../../core/arrange'
import { useA11y } from '../../core/a11y'
import { copyItems, heldItems, parseClipboardText } from '../../core/clipboard'
import { describeItem } from '../../core/describe'
import { resolveUri } from '../../core/imageStore'
import { paletteFromUri } from '../../core/palette'
import { buildShareHtml } from '../../core/shareHtml'
import { downloadBlob, downloadItemImage, exportBoardJson, parseBoardJson, renderBoard, slug, canExportImage, type ExportOptions } from '../../core/export'
import { imageSource } from '../../core/library'
import { bounds, readingOrder, unionBounds, type Pt } from '../../core/geometry'
import { fileToImage, pickImages } from '../../core/images'
import { KEYS, storage } from '../../core/storage'
import { useBoard, useLoom } from '../../core/store'
import { colors, radius, shadow, space } from '../../core/theme'
import { useTutorial } from '../../core/tutorial'
import type { BoardSpec, ImageFilters, Item, NoteColor } from '../../core/types'

const isWeb = Platform.OS === 'web'

export default function BoardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const board = useBoard(id)
  const store = useLoom()
  const toast = useToast()
  const tutorial = useTutorial()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const wide = width > 900
  // Phones and narrow windows get a touch layout: sheets instead of popovers, a dock instead of a toolbar.
  const compact = !isWeb || width < 720

  const api = useRef<CanvasApi>(null)
  const [view, setView] = useState<CanvasView>({ tx: 0, ty: 0, zoom: 1, w: 0, h: 0 })
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [tool, setTool] = useState<Tool>('select')
  const [spaceHeld, setSpaceHeld] = useState(false)
  const [snap, setSnap] = useState(true)
  const [multi, setMulti] = useState(false)
  const [minimap, setMinimap] = useState(true)
  const [inspector, setInspector] = useState(false)
  const [menu, setMenu] = useState<{ at: { x: number; y: number }; entries: MenuEntry[]; title?: string } | null>(null)
  const [editing, setEditing] = useState<Item | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [agentOpen, setAgentOpen] = useState(false)
  const [providerOpen, setProviderOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [layers, setLayers] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [versionsOpen, setVersionsOpen] = useState(false)
  const [inlineId, setInlineId] = useState<string | null>(null)
  const a11y = useA11y()
  const [renaming, setRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [presenting, setPresenting] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [drafts, setDrafts] = useState<Record<string, Partial<Item>>>({})
  const beforePresent = useRef<{ tx: number; ty: number; zoom: number } | null>(null)

  const items = useMemo(() => board?.items ?? [], [board?.items])
  const selected = useMemo(() => items.filter((i) => selectedIds.includes(i.id)), [items, selectedIds])
  const hist = board ? store.history(board.id) : { canUndo: false, canRedo: false }

  useEffect(() => {
    void storage.get<boolean>(KEYS.minimap).then((v) => v !== null && setMinimap(v))
  }, [])

  // Drop selected ids that no longer exist (undo, delete elsewhere).
  useEffect(() => {
    const live = new Set(items.map((i) => i.id))
    setSelectedIds((ids) => (ids.every((x) => live.has(x)) ? ids : ids.filter((x) => live.has(x))))
  }, [items])

  /* Keep the latest state reachable from the single keyboard listener. */
  const S = useRef<{ board: typeof board; items: Item[]; selected: Item[]; selectedIds: string[] } | null>(null)
  S.current = { board, items, selected, selectedIds }

  const ordered = useMemo(() => readingOrder(items.filter((i) => !i.hidden)), [items])

  /* ------------------------------------------------------------ helpers */

  const centerPoint = (): Pt => api.current?.viewCenter() ?? { x: 0, y: 0 }
  const resetMenu = useCallback(() => setMenu(null), [])
  const select = useCallback((ids: string[]) => setSelectedIds(ids), [])

  const patch = (ids: string[], p: Partial<Item>, key?: string) => {
    if (!board || !ids.length) return
    const patches: Record<string, Partial<Item>> = {}
    ids.forEach((i) => (patches[i] = p))
    store.patchItems(board.id, patches, key)
  }

  const patchMany = (p: Record<string, Partial<Item>>, key?: string) => {
    if (board && Object.keys(p).length) store.patchItems(board.id, p, key)
  }

  /** Edit an item's words: right on the board on web and desktop, in a sheet on a phone. */
  const startEdit = (item: Item) => {
    if (item.kind === 'note' || item.kind === 'text' || item.kind === 'frame' || item.kind === 'link') {
      if (isWeb) return setInlineId(item.id)
      if (item.kind === 'note' || item.kind === 'text') return setEditing(item)
    }
    setSelectedIds([item.id])
    setInspector(true)
  }

  const add = (list: Item[], opts?: { edit?: boolean }) => {
    if (!board || !list.length) return
    store.addItems(board.id, list)
    setSelectedIds(list.map((i) => i.id))
    if (opts?.edit && list.length === 1) setTimeout(() => startEdit(list[0]!), 160)
  }

  const addNote = (at?: Pt, color: NoteColor = 'butter') => {
    add([makeNote(at ?? centerPoint(), color)], { edit: true })
    tutorial.mark('note')
    setAddOpen(false)
  }
  const addText = (at?: Pt) => {
    add([makeText(at ?? centerPoint())], { edit: true })
    setAddOpen(false)
  }
  const addShape = (at?: Pt, kind: 'rect' | 'ellipse' = 'rect') => {
    add([makeShape(at ?? centerPoint(), kind)])
    setAddOpen(false)
  }
  const addSwatch = (at?: Pt) => {
    add([makeSwatch(at ?? centerPoint())])
    setAddOpen(false)
  }

  const placeImages = (images: { uri: string; width: number; height: number }[], at?: Pt) => {
    if (!images.length) return
    const c = at ?? centerPoint()
    add(images.map((img, n) => makeImage({ x: c.x + (n % 4) * 36, y: c.y + n * 28 }, img.uri, img.width, img.height)))
    tutorial.mark('picture')
  }

  const addPictures = async (at?: Pt) => {
    setAddOpen(false)
    const { images, error } = await pickImages()
    if (error) return toast({ message: error, tone: 'error' })
    placeImages(images, at)
  }

  const connect = (from: string, to: string) => {
    if (!board) return
    const exists = items.some((i) => i.kind === 'connector' && ((i.from === from && i.to === to) || (i.from === to && i.to === from)))
    if (exists) return toast({ message: 'Those two are already connected.' })
    const c = makeConnector(from, to)
    store.addItems(board.id, [c])
    setSelectedIds([c.id])
    tutorial.mark('connect')
  }

  const connectSelected = () => {
    const two = selected.filter((i) => i.kind !== 'connector')
    if (two.length === 2) connect(two[0]!.id, two[1]!.id)
    else toast({ message: 'Select exactly two items to connect them.' })
  }

  const addFrame = (at?: Pt) => {
    if (!board) return
    const around = selected.filter((i) => i.kind !== 'connector' && i.kind !== 'frame')
    const box = unionBounds(around)
    const f = box ? { ...makeFrame({ x: 0, y: 0 }), x: Math.round(box.x - 36), y: Math.round(box.y - 52), w: Math.round(box.w + 72), h: Math.round(box.h + 88) } : makeFrame(at ?? centerPoint())
    // Sections sit behind everything.
    store.update(board.id, (list) => [f, ...list])
    setSelectedIds([f.id])
    setTimeout(() => startEdit(f), 200)
  }

  const groupSelected = () => {
    if (!board) return
    if (selected.filter((i) => i.kind !== 'connector').length < 2) return toast({ message: 'Select two or more items to group them.' })
    store.update(board.id, (list) => groupItems(list, selectedIds))
    toast({ message: 'Grouped. They now move together.', action: { label: 'Undo', onPress: () => store.undo(board.id) } })
  }

  const ungroupSelected = () => board && store.update(board.id, (list) => ungroupItems(list, selectedIds))

  const pullColours = async (item: Item) => {
    if (!isWeb || !item.src) return toast({ message: 'Pulling colours works in the web and desktop apps.', tone: 'error' })
    try {
      const src = item.src.startsWith('lib:') ? imageSource(item) : null
      const uri = src ? (typeof src === 'number' ? RNImage.resolveAssetSource(src)?.uri : src.uri) : await resolveUri(item.src)
      if (!uri) throw new Error('Could not read that picture.')
      const colors = await paletteFromUri(uri, 5)
      if (!colors.length) throw new Error('No colours found in that picture.')
      const strip = { ...makeSwatch({ x: 0, y: 0 }), w: Math.max(200, Math.min(item.w, 340)), h: 78, x: item.x, y: item.y + item.h + 28, colors }
      store.addItems(board!.id, [strip])
      setSelectedIds([strip.id])
      toast({ message: `Pulled ${colors.length} colours from the picture.` })
    } catch (e) {
      toast({ message: e instanceof Error ? e.message : 'Could not pull colours.', tone: 'error' })
    }
  }

  const openLink = (url: string) => {
    const full = /^https?:\/\//i.test(url) ? url : `https://${url}`
    void Linking.openURL(full).catch(() => toast({ message: 'Could not open that link.', tone: 'error' }))
  }

  const addFound = (list: FoundPicture[]) => {
    if (!list.length) return
    const c = centerPoint()
    add(list.map((p, n) => ({ ...makeImage({ x: c.x + (n % 3) * 40, y: c.y + n * 30 }, p.uri, p.width, p.height), caption: p.caption, credit: p.credit, alt: p.alt })))
    tutorial.mark('picture')
  }

  const duplicate = (ids = selectedIds) => {
    const src = items.filter((i) => ids.includes(i.id))
    if (src.length) add(cloneItems(src))
  }

  const remove = (ids = selectedIds) => {
    if (!board || !ids.length) return
    store.removeItems(board.id, ids)
    setSelectedIds([])
    toast({ message: ids.length === 1 ? 'Removed.' : `Removed ${ids.length} items.`, action: { label: 'Undo', onPress: () => store.undo(board.id) } })
  }

  const copy = (ids = selectedIds) => {
    const src = items.filter((i) => ids.includes(i.id))
    if (src.length) {
      copyItems(src)
      toast({ message: src.length === 1 ? 'Copied.' : `Copied ${src.length} items.` })
    }
  }

  const cut = () => {
    copy()
    if (board && selectedIds.length) store.removeItems(board.id, selectedIds)
    setSelectedIds([])
  }

  const pasteItems = (list: Item[], at?: Pt) => {
    if (!list.length) return
    const box = unionBounds(list)
    const target = at ?? centerPoint()
    const dx = box ? target.x - (box.x + box.w / 2) : 0
    const dy = box ? target.y - (box.y + box.h / 2) : 0
    add(list.map((i) => ({ ...JSON.parse(JSON.stringify(i)), id: newId(), x: Math.round(i.x + dx), y: Math.round(i.y + dy) })))
  }

  const layerSelect = (ids: string[], focus?: boolean) => {
    setSelectedIds(ids)
    const it = items.find((i) => i.id === ids[0])
    if (focus && it && it.kind !== 'connector') api.current?.focus(bounds(it), { pad: 260, maxZoom: Math.max(view.zoom, 0.7) })
  }

  const arrange = (op: ZOp) => {
    if (board && selectedIds.length) store.update(board.id, (list) => reorder(list, selectedIds, op))
  }

  const rotate90 = () => {
    const p: Record<string, Partial<Item>> = {}
    selected.forEach((i) => (p[i.id] = { rotation: ((Math.round(i.rotation / 90) * 90 + 90 + 180) % 360) - 180 }))
    patchMany(p)
  }

  const toggleLock = (ids = selectedIds) => {
    const src = items.filter((i) => ids.includes(i.id))
    const lock = !src.every((i) => i.locked)
    patch(ids, { locked: lock })
    toast({ message: lock ? 'Locked in place.' : 'Unlocked.' })
  }

  const selectAll = () => setSelectedIds(items.filter((i) => !i.hidden).map((i) => i.id))

  const zoomSelection = () => {
    const box = unionBounds(selected)
    if (box) api.current?.focus(box, { maxZoom: 2 })
  }

  const doExport = async (over?: Partial<ExportOptions>, only?: boolean) => {
    if (!board) return
    if (!canExportImage) {
      toast({ message: 'Saving a picture works in the web and desktop apps. Use "Backup file" here.', tone: 'error' })
      return
    }
    setBusy(true)
    try {
      const blob = await renderBoard(board, { scale: 2, background: 'cork', format: 'png', ...over, ids: only && selectedIds.length ? selectedIds : undefined })
      const name = `${slug(board.name)}.${over?.format === 'jpeg' ? 'jpg' : 'png'}`
      downloadBlob(blob, name)
      toast({ message: `Saved ${name}.` })
      tutorial.mark('export')
    } catch (e) {
      toast({ message: e instanceof Error ? e.message : 'The picture could not be saved.', tone: 'error' })
    } finally {
      setBusy(false)
    }
  }

  const doBackup = async () => {
    if (!board) return
    await exportBoardJson(board)
    tutorial.mark('export')
    if (isWeb) toast({ message: 'Saved a backup file.' })
  }

  const importBackup = () => {
    if (!isWeb) return toast({ message: 'Importing a backup works in the web and desktop apps.', tone: 'error' })
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json,application/json'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      const parsed = parseBoardJson(await file.text())
      if (!parsed) return toast({ message: 'That file is not a Loom backup.', tone: 'error' })
      const created = store.createBoard(parsed.name, parsed.items)
      toast({ message: `Imported “${created.name}”.` })
      router.replace(`/board/${created.id}`)
    }
    input.click()
  }

  const applyAgent = (spec: BoardSpec) => {
    if (!board || !spec.items.length) return
    const box = unionBounds(items)
    const specBox = unionBounds(spec.items)!
    const dx = (box ? box.x : -300) - specBox.x
    const dy = (box ? box.y + box.h + 140 : -240) - specBox.y
    const moved = spec.items.map((i) => ({ ...i, x: Math.round(i.x + dx), y: Math.round(i.y + dy) }))
    store.addItems(board.id, moved)
    setSelectedIds(moved.map((i) => i.id))
    setTimeout(() => api.current?.focus(unionBounds(moved)!, { maxZoom: 1 }), 80)
    toast({ message: 'Added a few pieces to the board.' })
  }

  const present = () => {
    if (!ordered.length) return toast({ message: 'Add something to the board first.' })
    setSelectedIds([])
    setInspector(false)
    const v = api.current?.getView()
    beforePresent.current = v ? { tx: v.tx, ty: v.ty, zoom: v.zoom } : null
    setPresenting(0)
  }

  const leavePresent = () => {
    setPresenting(null)
    if (beforePresent.current) api.current?.restore(beforePresent.current)
  }

  useEffect(() => {
    if (presenting === null) return
    const item = ordered[presenting]
    if (item) api.current?.focus(bounds(item), { pad: Math.min(160, view.w * 0.12), maxZoom: 2.2 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presenting])

  const toggleMinimap = () =>
    setMinimap((m) => {
      void storage.set(KEYS.minimap, !m)
      return !m
    })

  /* ------------------------------------------------------------ inspector wiring */

  const inspectorActions: InspectorActions = {
    patch: (p, key) => patch(selectedIds, p, key ?? `i:${Object.keys(p).join()}`),
    patchFilters: (f: Partial<ImageFilters>) => {
      const patches: Record<string, Partial<Item>> = {}
      selected.filter((i) => i.kind === 'image').forEach((i) => (patches[i.id] = { filters: { ...(i.filters ?? {}), ...f } }))
      patchMany(patches, `filters:${Object.keys(f).join()}`)
    },
    align: (op: AlignOp) => patchMany(alignItems(items, selectedIds, op)),
    distribute: (axis) => patchMany(distributeItems(items, selectedIds, axis)),
    matchSize: (what) => patchMany(matchSize(items, selectedIds, what)),
    grid: () => patchMany(gridArrange(items, selectedIds)),
    group: groupSelected,
    ungroup: () => void ungroupSelected(),
    connect: connectSelected,
    pullColours: () => selected[0] && void pullColours(selected[0]),
    openLink,
    close: () => setInspector(false),
  }

  const openInspector = () => {
    setInspector((o) => {
      if (!o) tutorial.mark('format')
      return !o
    })
  }

