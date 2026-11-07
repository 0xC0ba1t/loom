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

  /* ------------------------------------------------------------ context menus */

  const replacePicture = async (item: Item) => {
    const { images, error } = await pickImages()
    if (error) return toast({ message: error, tone: 'error' })
    const img = images[0]
    if (!img) return
    patch([item.id], { src: img.uri, h: Math.round(item.w * (img.height / Math.max(img.width, 1))) })
  }

  const fitToPicture = async (item: Item) => {
    if (!isWeb || !item.src || item.src.startsWith('lib:')) return
    const src = item.src
    const dims = await new Promise<{ w: number; h: number } | null>((resolve) => {
      const probe = new window.Image()
      probe.onload = () => resolve({ w: probe.naturalWidth, h: probe.naturalHeight })
      probe.onerror = () => resolve(null)
      probe.src = src
    })
    if (dims) patch([item.id], { h: Math.round(item.w * (dims.h / dims.w)) - 0 })
  }

  const itemEntries = (ids: string[]): MenuEntry[] => {
    const src = items.filter((i) => ids.includes(i.id))
    const first = src[0]
    if (!first) return []
    const isLocked = src.every((i) => i.locked)
    const multiple = src.length > 1
    const e: MenuEntry[] = []
    if (!multiple && ['note', 'text', 'frame', 'link'].includes(first.kind)) e.push({ type: 'item', label: first.kind === 'frame' ? 'Rename section' : first.kind === 'link' ? 'Edit title' : 'Edit text', icon: 'pencil', keys: 'Enter', onPress: () => startEdit(first) })
    if (!multiple && first.kind === 'link') e.push({ type: 'item', label: 'Open link', icon: 'arrowRight', onPress: () => openLink(first.url ?? '') })
    e.push({ type: 'item', label: 'Format…', icon: 'settings', keys: 'F', onPress: () => { setInspector(true); tutorial.mark('format') } })
    e.push({ type: 'sep' })
    e.push({ type: 'item', label: 'Cut', icon: 'cut', keys: `${MOD}+X`, onPress: cut })
    e.push({ type: 'item', label: 'Copy', icon: 'copy', keys: `${MOD}+C`, onPress: () => copy(ids) })
    e.push({ type: 'item', label: 'Duplicate', icon: 'copy', keys: `${MOD}+D`, onPress: () => duplicate(ids) })
    e.push({ type: 'sep' })
    e.push({ type: 'item', label: 'Bring to front', icon: 'front', keys: 'Shift+]', onPress: () => arrange('front') })
    e.push({ type: 'item', label: 'Bring forward', icon: 'forward', keys: ']', onPress: () => arrange('forward') })
    e.push({ type: 'item', label: 'Send backward', icon: 'backward', keys: '[', onPress: () => arrange('backward') })
    e.push({ type: 'item', label: 'Send to back', icon: 'back', keys: 'Shift+[', onPress: () => arrange('back') })
    e.push({ type: 'sep' })
    e.push({ type: 'item', label: 'Rotate 90°', icon: 'rotate', keys: 'R', onPress: rotate90 })
    e.push({ type: 'item', label: 'Reset rotation', icon: 'rotate', onPress: () => patch(ids, { rotation: 0 }) })
    e.push({ type: 'item', label: 'Flip horizontally', icon: 'flipH', onPress: () => patchMany(Object.fromEntries(src.map((i) => [i.id, { flipX: !i.flipX }]))) })
    e.push({ type: 'item', label: 'Flip vertically', icon: 'flipV', onPress: () => patchMany(Object.fromEntries(src.map((i) => [i.id, { flipY: !i.flipY }]))) })
    if (multiple && src.filter((i) => i.kind !== 'connector').length >= 2) e.push({ type: 'item', label: 'Group', icon: 'layers', keys: `${MOD}+G`, onPress: groupSelected })
    if (src.some((i) => i.group)) e.push({ type: 'item', label: 'Ungroup', icon: 'layers', keys: `${MOD}+Shift+G`, onPress: () => void ungroupSelected() })
    if (src.filter((i) => i.kind !== 'connector').length === 2) e.push({ type: 'item', label: 'Connect the two', icon: 'connect', onPress: connectSelected })
    if (!multiple && first.kind !== 'connector' && first.kind !== 'frame') e.push({ type: 'item', label: 'Connect to…', icon: 'connect', keys: 'L', onPress: () => { setTool('connect'); toast({ message: 'Drag from this item to another to connect them.' }) } })
    if (src.length) e.push({ type: 'item', label: 'Add a section around', icon: 'frame', keys: 'Shift+F', onPress: () => addFrame() })
    e.push({ type: 'item', label: isLocked ? 'Unlock' : 'Lock in place', icon: isLocked ? 'unlock' : 'lock', keys: `${MOD}+L`, onPress: () => toggleLock(ids) })
    if (!multiple && first.kind === 'image') {
      e.push({ type: 'sep' })
      e.push({ type: 'item', label: 'Replace picture…', icon: 'image', onPress: () => void replacePicture(first) })
      if (isWeb) e.push({ type: 'item', label: 'Pull its colours into a strip', icon: 'palette', onPress: () => void pullColours(first) })
      if (isWeb) e.push({ type: 'item', label: 'Match frame to picture', icon: 'fit', onPress: () => void fitToPicture(first) })
      if (isWeb) e.push({ type: 'item', label: 'Save picture', icon: 'download', onPress: () => void downloadItemImage(first).catch((x: Error) => toast({ message: x.message, tone: 'error' })) })
      e.push({ type: 'item', label: 'Reset look', icon: 'undo', onPress: () => patch(ids, { filters: undefined }) })
    }
    if (multiple) {
      e.push({ type: 'sep' })
      e.push({ type: 'title', label: 'Arrange selection' })
      e.push({ type: 'item', label: 'Align left', icon: 'alignLeft', onPress: () => inspectorActions.align('left') })
      e.push({ type: 'item', label: 'Align centres', icon: 'alignCenter', onPress: () => inspectorActions.align('center') })
      e.push({ type: 'item', label: 'Align top', icon: 'alignTop', onPress: () => inspectorActions.align('top') })
      e.push({ type: 'item', label: 'Space evenly across', icon: 'distributeH', disabled: src.length < 3, onPress: () => inspectorActions.distribute('h') })
      e.push({ type: 'item', label: 'Tidy into a grid', icon: 'grid', keys: `${MOD}+Alt+G`, onPress: inspectorActions.grid })
    }
    e.push({ type: 'sep' })
    e.push({ type: 'item', label: multiple ? `Delete ${src.length} items` : 'Delete', icon: 'trash', danger: true, keys: 'Del', onPress: () => remove(ids) })
    return e
  }

  const canvasEntries = (world: Pt): MenuEntry[] => [
    { type: 'item', label: 'Paste', icon: 'paste', keys: `${MOD}+V`, disabled: !heldItems().length, onPress: () => pasteItems(heldItems(), world) },
    { type: 'sep' },
    { type: 'item', label: 'Add note here', icon: 'note', keys: 'N', onPress: () => addNote(world) },
    { type: 'item', label: 'Add heading here', icon: 'text', keys: 'T', onPress: () => addText(world) },
    { type: 'item', label: 'Add shape here', icon: 'shapes', keys: 'S', onPress: () => addShape(world) },
    { type: 'item', label: 'Add colour strip here', icon: 'palette', keys: 'C', onPress: () => addSwatch(world) },
    { type: 'item', label: 'Add pictures here…', icon: 'image', keys: 'I', onPress: () => void addPictures(world) },
    { type: 'item', label: 'Find pictures online…', icon: 'search', keys: 'Shift+I', onPress: () => setSearchOpen(true) },
    { type: 'item', label: 'Add a section here', icon: 'frame', keys: 'Shift+F', onPress: () => addFrame(world) },
    { type: 'item', label: 'Add a link…', icon: 'arrowRight', onPress: () => { const u = isWeb ? window.prompt('Paste a link') : null; if (u) add([makeLink(world, u.trim())]) } },
    { type: 'item', label: 'Layers', icon: 'layers', keys: 'Y', checked: layers, onPress: () => setLayers((l) => !l) },
    { type: 'sep' },
    { type: 'item', label: 'Select all', icon: 'pointer', keys: `${MOD}+A`, onPress: selectAll },
    { type: 'item', label: 'Zoom to fit', icon: 'fit', keys: 'Shift+1', onPress: () => api.current?.fit() },
    { type: 'item', label: 'Minimap', icon: 'map', keys: 'M', checked: minimap, onPress: toggleMinimap },
    { type: 'item', label: 'Snapping', icon: 'grid', keys: 'Shift+S', checked: snap, onPress: () => setSnap((s) => !s) },
    { type: 'item', label: 'Present', icon: 'play', keys: 'P', onPress: present },
  ]

  const openMenu = (req: MenuRequest) => {
    if (req.itemId) tutorial.mark('menu')
    const ids = req.itemId ? (selectedIds.includes(req.itemId) ? selectedIds : [req.itemId]) : []
    const one = ids.length === 1 ? items.find((i) => i.id === ids[0]) : null
    setMenu({ at: req.screen, entries: req.itemId ? itemEntries(ids) : canvasEntries(req.world), title: req.itemId ? (one ? describeItem(one) : `${ids.length} items`) : undefined })
  }

  const boardMenu = (at = { x: 56, y: 54 + insets.top }) => {
    if (!board) return
    const e: MenuEntry[] = [{ type: 'title', label: 'Boards' }]
    store.boards.forEach((b) => e.push({ type: 'item', label: b.name, checked: b.id === board.id, onPress: () => b.id !== board.id && router.replace(`/board/${b.id}`) }))
    e.push({ type: 'sep' })
    e.push({ type: 'item', label: 'New board', icon: 'plus', onPress: () => router.replace(`/board/${store.createBoard().id}`) })
    e.push({ type: 'item', label: 'Rename…', icon: 'pencil', onPress: () => { setRenameValue(board.name); setRenaming(true) } })
    e.push({ type: 'item', label: 'Duplicate', icon: 'copy', onPress: () => { const c = store.duplicateBoard(board.id); if (c) router.replace(`/board/${c.id}`) } })
    e.push({ type: 'item', label: 'All boards', icon: 'grid', onPress: () => router.replace('/boards') })
    e.push({ type: 'sep' })
    e.push({ type: 'item', label: 'Earlier versions…', icon: 'undo', onPress: () => setVersionsOpen(true) })
    e.push({ type: 'item', label: 'Import a backup…', icon: 'upload', onPress: importBackup })
    e.push({ type: 'item', label: 'Export backup (.json)', icon: 'download', onPress: () => void doBackup() })
    e.push({ type: 'sep' })
    e.push({ type: 'item', label: store.guest ? 'Sign in to save to an account' : 'Save now', icon: 'sync', onPress: () => (store.guest ? router.push('/sign-in') : store.retrySync()) })
    e.push({ type: 'item', label: 'Delete board', icon: 'trash', danger: true, onPress: () => { store.deleteBoard(board.id); router.replace('/boards') } })
    setMenu({ at, entries: e, title: board.name })
  }

  const exportMenu = () => setExportOpen(true)

  const helpMenu = () => {
    const e: MenuEntry[] = [
      ...(isWeb && !compact ? ([{ type: 'item', label: 'Keyboard and mouse', icon: 'keyboard', keys: '?', onPress: () => { setShortcutsOpen(true); tutorial.mark('shortcuts') } }] as MenuEntry[]) : []),
      { type: 'item', label: tutorial.tour === 'on' ? 'Restart the tour' : 'Take the tour', icon: 'book', onPress: tutorial.startTour },
      { type: 'item', label: 'Show the welcome again', icon: 'help', onPress: tutorial.replayOnboarding },
      { type: 'sep' },
      { type: 'item', label: 'High contrast', icon: 'contrast', checked: a11y.highContrast, onPress: () => a11y.setHighContrast(!a11y.highContrast) },
      { type: 'item', label: 'Ideas: AI provider…', icon: 'key', onPress: () => setProviderOpen(true) },
    ]
    setMenu({ at: { x: Math.max(8, width - 270), y: 56 + insets.top }, entries: e })
  }

  /** Phones: the actions that do not fit in the top bar. */
  const moreMenu = () => {
    const e: MenuEntry[] = [
      { type: 'item', label: 'Present', icon: 'play', onPress: present },
      { type: 'item', label: 'Layers', icon: 'layers', onPress: () => setLayers(true) },
      { type: 'item', label: 'Find pictures online', icon: 'search', onPress: () => setSearchOpen(true) },
      { type: 'item', label: 'Export and share', icon: 'download', onPress: () => setExportOpen(true) },
      { type: 'item', label: 'Earlier versions', icon: 'undo', onPress: () => setVersionsOpen(true) },
      { type: 'item', label: store.guest ? 'Sign in to save to an account' : 'Save now', icon: 'sync', onPress: () => (store.guest ? router.push('/sign-in') : (store.sync === 'error' && toast({ message: store.syncError ?? 'Not saved yet.', tone: 'error' }), store.retrySync())) },
      { type: 'sep' },
      { type: 'item', label: tutorial.tour === 'on' ? 'Restart the tour' : 'Take the tour', icon: 'book', onPress: tutorial.startTour },
      { type: 'item', label: 'High contrast', icon: 'contrast', checked: a11y.highContrast, onPress: () => a11y.setHighContrast(!a11y.highContrast) },
      { type: 'item', label: 'Ideas: AI provider', icon: 'key', onPress: () => setProviderOpen(true) },
    ]
    setMenu({ at: { x: 0, y: 0 }, entries: e, title: 'More' })
  }

  /* ------------------------------------------------------------ commit from the canvas */

  const onCommit = (info: CommitInfo) => {
    if (!board) return
    if (info.copy && info.kind === 'move') {
      // Alt-drag: leave the originals, drop copies where the drag ended.
      const src = items.filter((i) => info.patches[i.id])
      add(src.map((i) => ({ ...JSON.parse(JSON.stringify(i)), id: newId(), ...info.patches[i.id] })))
      return
    }
    store.patchItems(board.id, info.patches)
  }

  /* ------------------------------------------------------------ keyboard (web and desktop) */

  const keyHandler = useRef<(e: KeyboardEvent) => void>(() => {})
  keyHandler.current = (e: KeyboardEvent) => {
    const st = S.current
    if (!st?.board) return
    const t = e.target as HTMLElement | null
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
    const key = e.key
    const mod = e.ctrlKey || e.metaKey
    const k = key.toLowerCase()
    const overlayOpen = !!editing || addOpen || agentOpen || providerOpen || renaming
    const stop = () => e.preventDefault()

    if (presenting !== null) {
      if (key === 'Escape') leavePresent()
      else if (key === 'ArrowRight' || key === 'PageDown' || key === ' ' || key === 'Enter') setPresenting((p) => Math.min((p ?? 0) + 1, ordered.length - 1))
      else if (key === 'ArrowLeft' || key === 'PageUp' || key === 'Backspace') setPresenting((p) => Math.max((p ?? 0) - 1, 0))
      else return
      stop()
      return
    }

    if (key === 'Escape') {
      if (menu) setMenu(null)
      else if (shortcutsOpen) setShortcutsOpen(false)
      else if (!overlayOpen) {
        setSelectedIds([])
        setTool('select')
      }
      return
    }
    if ((key === '?' || (key === '/' && e.shiftKey)) && !mod) {
      stop()
      setShortcutsOpen((o) => !o)
      tutorial.mark('shortcuts')
      return
    }
    if (overlayOpen || shortcutsOpen) return

    if (key === ' ' && !mod) {
      stop()
      if (!e.repeat) setSpaceHeld(true)
      return
    }

    if (mod) {
      const run = (fn: () => void) => {
        stop()
        fn()
      }
      if (k === 'z') return run(() => (e.shiftKey ? store.redo(st.board!.id) : store.undo(st.board!.id)))
      if (k === 'y') return run(() => store.redo(st.board!.id))
      if (k === 'c') return st.selectedIds.length ? run(() => copy()) : undefined
      if (k === 'x') return st.selectedIds.length ? run(cut) : undefined
      if (k === 'v') return // the paste event does the work
      if (k === 'd') return run(() => duplicate())
      if (k === 'a') return run(selectAll)
      if (k === 'e') return run(() => void doExport())
      if (k === 'l') return run(() => toggleLock())
      if (k === 'g' && e.altKey) return run(inspectorActions.grid)
      if (k === 'g' && e.shiftKey) return run(() => void ungroupSelected())
      if (k === 'g') return run(groupSelected)
      if (key === '=' || key === '+') return run(() => api.current?.zoomBy(1.25))
      if (key === '-' || key === '_') return run(() => api.current?.zoomBy(0.8))
      if (key === '0') return run(() => api.current?.zoomTo(1))
      return
    }

    if (e.shiftKey && e.code === 'Digit0') return void (stop(), api.current?.zoomTo(1))
    if (e.shiftKey && e.code === 'Digit1') return void (stop(), api.current?.fit())
    if (e.shiftKey && e.code === 'Digit2') return void (stop(), zoomSelection())

    if (key === 'Delete' || key === 'Backspace') {
      if (st.selectedIds.length) {
        stop()
        remove()
      }
      return
    }
    if (key.startsWith('Arrow') && st.selectedIds.length) {
      stop()
      const step = e.shiftKey ? 10 : 1
      const dx = key === 'ArrowLeft' ? -step : key === 'ArrowRight' ? step : 0
      const dy = key === 'ArrowUp' ? -step : key === 'ArrowDown' ? step : 0
      const p: Record<string, Partial<Item>> = {}
      st.selected.filter((i) => !i.locked).forEach((i) => (p[i.id] = { x: i.x + dx, y: i.y + dy }))
      patchMany(p, 'nudge')
      return
    }
    if (key === 'Tab') {
      if (!st.items.some((i) => i.kind !== 'connector')) return
      stop()
      const list = st.items.filter((i) => i.kind !== 'connector')
      const cur = st.selectedIds.length === 1 ? list.findIndex((i) => i.id === st.selectedIds[0]) : -1
      const next = list[(cur + (e.shiftKey ? -1 : 1) + list.length) % list.length]
      if (next) {
        setSelectedIds([next.id])
        api.current?.focus(bounds(next), { pad: 220, maxZoom: Math.max(view.zoom, 0.6) })
      }
      return
    }
    if (key === 'Enter') {
      if (!st.selectedIds.length && st.items[0]) setSelectedIds([st.items[0].id])
      else if (st.selected.length === 1 && ['note', 'text', 'frame', 'link'].includes(st.selected[0]!.kind)) startEdit(st.selected[0]!)
      return
    }
    if (key === ']' || key === '}') return void (stop(), arrange(e.shiftKey ? 'front' : 'forward'))
    if (key === '[' || key === '{') return void (stop(), arrange(e.shiftKey ? 'back' : 'backward'))

    // From here on, a single key opens something or starts typing: do not let the letter leak into it.
    if (!e.altKey && !e.ctrlKey && !e.metaKey && k.length === 1) stop()
    if (e.shiftKey && k === 's') return setSnap((s) => !s)
    if (e.shiftKey && k === 'f') return addFrame()
    if (e.shiftKey && k === 'i') return setSearchOpen(true)
    if (e.altKey) return
    if (k === 'v') return setTool('select')
    if (k === 'h') return setTool('hand')
    if (k === 'i') return void addPictures()
    if (k === 'n') return addNote()
    if (k === 't') return addText()
    if (k === 's') return addShape()
    if (k === 'c') return addSwatch()
    if (k === 'a') return setAgentOpen(true)
    if (k === 'f') return openInspector()
    if (k === 'l') return setTool((t) => (t === 'connect' ? 'select' : 'connect'))
    if (k === 'y') return setLayers((l) => !l)
    if (k === 'm') return toggleMinimap()
    if (k === 'p') return present()
    if (k === 'r' && st.selectedIds.length) return rotate90()
  }

  useEffect(() => {
    if (!isWeb) return
    const onKey = (e: KeyboardEvent) => keyHandler.current(e)
    const onUp = (e: KeyboardEvent) => e.key === ' ' && setSpaceHeld(false)
    const onBlur = () => setSpaceHeld(false)
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      if (!S.current?.board) return
      const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'))
      if (files.length) {
        e.preventDefault()
        void Promise.all(files.map(fileToImage)).then((imgs) => placeImages(imgs))
        return
      }
      const text = e.clipboardData?.getData('text/plain') ?? ''
      const parsed = parseClipboardText(text)
      e.preventDefault()
      if (parsed) pasteItems(parsed)
      else if (/^https?:\/\/\S+$/i.test(text.trim())) {
        const url = text.trim()
        if (/\.(png|jpe?g|gif|webp|avif)(\?.*)?$/i.test(url)) add([{ ...makeImage(centerPoint(), url, 4, 3), alt: 'Picture from a link' }])
        else add([makeLink(centerPoint(), url)])
      } else if (text.trim()) add([{ ...makeNote(centerPoint()), text: text.slice(0, 600), color: 'paper' }])
      else if (heldItems().length) pasteItems(heldItems())
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', onBlur)
    window.addEventListener('paste', onPaste)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('paste', onPaste)
    }
    // Everything the handlers need is read through refs; install once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ------------------------------------------------------------ loading and missing */

  if (!store.ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.pin} />
      </View>
    )
  }
  if (!board) {
    return (
      <View style={styles.center}>
        <AppText variant="h2" tone="light">
          This board is gone.
        </AppText>
        <AppText variant="body" tone="lightMuted" style={{ marginTop: 6, marginBottom: 18 }}>
          It was deleted, or it belongs to a different account.
        </AppText>
        <Button label="Back to boards" variant="onDark" onPress={() => router.replace('/boards')} />
      </View>
    )
  }

  const allLocked = selected.length > 0 && selected.every((i) => i.locked)
  const panelOnSide = inspector && selected.length > 0 && width > 820 && !compact

  /* ------------------------------------------------------------ render */

  return (
    <View style={styles.root}>
      {presenting === null ? (
        compact ? (
          <View style={[styles.topBar, styles.topBarCompact, { paddingTop: insets.top + 6 }]}>
            <IconButton name="chevronLeft" label="All boards" onPress={() => router.replace('/boards')} size={44} />
            <PressableScale onPress={() => boardMenu()} haptic="light" style={styles.titleCompact} accessibilityLabel={`${board.name}. Open board menu`}>
              <AppText variant="h3" numberOfLines={1} tone="light" style={{ flexShrink: 1 }}>
                {board.name}
              </AppText>
              <Icon name="chevronDown" size={16} color={colors.lightMuted} />
            </PressableScale>
            <IconButton name="undo" label="Undo" onPress={() => store.undo(board.id)} disabled={!hist.canUndo} size={44} />
            <IconButton name="redo" label="Redo" onPress={() => store.redo(board.id)} disabled={!hist.canRedo} size={44} />
            <IconButton name="more" label="More" onPress={moreMenu} size={44} />
          </View>
        ) : (
        <View style={[styles.topBar, { paddingTop: insets.top + 6 }]}>
          <IconButton name="chevronLeft" label="All boards" onPress={() => router.replace('/boards')} />
          <PressableScale onPress={() => boardMenu()} haptic="none" style={styles.titleWrap} hoverStyle={{ backgroundColor: colors.walnutRaised }} accessibilityLabel="Board menu">
            <View style={{ flex: 1 }}>
              <AppText variant="h3" numberOfLines={1} tone="light">
                {board.name}
              </AppText>
              <AppText variant="meta" tone="lightMuted">
                {items.length} {items.length === 1 ? 'piece' : 'pieces'}
              </AppText>
            </View>
            <Icon name="chevronDown" size={14} color={colors.lightMuted} />
          </PressableScale>
          <View style={{ flex: 1 }} />
          <IconButton name="undo" label="Undo" keys={`${MOD} Z`} onPress={() => store.undo(board.id)} disabled={!hist.canUndo} />
          <IconButton name="redo" label="Redo" keys={`${MOD} Shift Z`} onPress={() => store.redo(board.id)} disabled={!hist.canRedo} />
          {wide ? <SyncPill status={store.sync} guest={store.guest} onPress={() => { if (store.sync === 'error') toast({ message: store.syncError ?? 'Not saved yet.', tone: 'error' }); store.retrySync() }} /> : null}
          {wide ? <IconButton name="keyboard" label="Keyboard and mouse" keys="?" onPress={() => { setShortcutsOpen(true); tutorial.mark('shortcuts') }} /> : null}
          <IconButton name="layers" label="Layers" keys="Y" active={layers} onPress={() => setLayers((l) => !l)} />
          <IconButton name="download" label="Export" keys={`${MOD} E`} onPress={exportMenu} />
          <IconButton name="help" label="Help and tour" onPress={helpMenu} />
          <Button label="Present" icon="play" variant="primary" size="sm" onPress={present} />
        </View>
        )
      ) : null}

      <View style={styles.body}>
        <View style={{ flex: 1 }}>
          <Canvas
            board={board}
            apiRef={api}
            selectedIds={selectedIds}
            tool={tool}
            panHeld={spaceHeld}
            snap={snap}
            multiSelect={multi}
            onSelect={select}
            onEdit={startEdit}
            onConnect={connect}
            inlineEditId={inlineId}
            onInlineCommit={(id, text) => {
              setInlineId(null)
              if (text === null || !board) return
              const item = items.find((i) => i.id === id)
              if (item && item.text !== text) store.patchItem(board.id, id, { text })
            }}
            onCommit={onCommit}
            onCameraChange={(camera) => store.setCamera(board.id, camera)}
            onViewChange={setView}
            onDraftChange={setDrafts}
            onContextMenu={openMenu}
            onDropFiles={(files, at) => void Promise.all(files.map(fileToImage)).then((imgs) => placeImages(imgs, at))}
            onAction={(name) => tutorial.mark(name === 'rotate' ? 'resize' : name)}
            renderSelectionBar={compact ? undefined : () => (
              <View style={[styles.floatBar, shadow('md')]}>
                <IconButton name="settings" label="Format" keys="F" size={34} active={inspector} onPress={openInspector} />
                <Sep />
                <IconButton name="rotate" label="Rotate 90°" keys="R" size={34} onPress={rotate90} />
                <IconButton name="front" label="Bring to front" keys="Shift ]" size={34} onPress={() => arrange('front')} />
                <IconButton name="back" label="Send to back" keys="Shift [" size={34} onPress={() => arrange('back')} />
                <IconButton name="copy" label="Duplicate" keys={`${MOD} D`} size={34} onPress={() => duplicate()} />
                <IconButton name={allLocked ? 'unlock' : 'lock'} label={allLocked ? 'Unlock' : 'Lock in place'} keys={`${MOD} L`} size={34} onPress={() => toggleLock()} />
                <IconButton name="more" label="More" size={34} onPress={() => setMenu({ at: { x: Math.max(8, view.w / 2), y: 150 }, entries: itemEntries(selectedIds) })} />
                <Sep />
                <IconButton name="trash" label="Delete" keys="Del" size={34} onPress={() => remove()} />
              </View>
            )}
            renderHoverBar={compact ? undefined : (item) => (
              <View style={[styles.floatBar, styles.hoverBar, shadow('md')]}>
                <IconButton name="copy" label="Duplicate" size={30} tipSide="top" onPress={() => duplicate([item.id])} />
                <IconButton name={item.locked ? 'unlock' : 'lock'} label={item.locked ? 'Unlock' : 'Lock'} size={30} tipSide="top" onPress={() => toggleLock([item.id])} />
                <IconButton name="front" label="Bring to front" size={30} tipSide="top" onPress={() => store.update(board.id, (l) => reorder(l, [item.id], 'front'))} />
                <IconButton name="trash" label="Delete" size={30} tipSide="top" onPress={() => remove([item.id])} />
              </View>
            )}
          >
            {presenting === null && tutorial.tour === 'on' ? (
              <View style={styles.tourWrap} pointerEvents="box-none">
                <TutorialCard />
              </View>
            ) : null}

            {presenting === null ? (
              compact ? (
                <View style={[styles.viewCol, { bottom: 12, right: 12 }]} pointerEvents="box-none">
                  <PressableScale onPress={() => api.current?.fit()} haptic="light" style={styles.fab} accessibilityLabel="Fit everything on screen">
                    <Icon name="fit" size={22} color={colors.light} />
                  </PressableScale>
                </View>
              ) : (
              <View style={[styles.viewCol, panelOnSide && { right: 324 }]} pointerEvents="box-none">
                {minimap ? <Minimap items={items.map((i) => (drafts[i.id] ? { ...i, ...drafts[i.id] } : i))} view={view} selectedIds={selectedIds} onNavigate={(x, y) => api.current?.panTo(x, y)} /> : null}
                <View style={[styles.zoomBar, shadow('md')]}>
                  <IconButton name="minus" label="Zoom out" keys={`${MOD} −`} size={34} onPress={() => api.current?.zoomBy(0.8)} />
                  <PressableScale haptic="none" onPress={() => api.current?.zoomTo(1)} tip="Zoom to 100%" tipKeys="Shift 0" style={styles.zoomText} hoverStyle={{ backgroundColor: colors.walnutRaised }}>
                    <AppText variant="meta" tone="light">
                      {Math.round(view.zoom * 100)}%
                    </AppText>
                  </PressableScale>
                  <IconButton name="plus" label="Zoom in" keys={`${MOD} +`} size={34} onPress={() => api.current?.zoomBy(1.25)} />
                  <IconButton name="fit" label="Zoom to fit" keys="Shift 1" size={34} onPress={() => api.current?.fit()} />
                  <IconButton name="map" label={minimap ? 'Hide minimap' : 'Show minimap'} keys="M" size={34} active={minimap} onPress={toggleMinimap} />
                </View>
              </View>
              )
            ) : null}

            {presenting !== null ? (
              <View style={styles.presentBar} pointerEvents="box-none">
                <View style={[styles.floatBar, shadow('lg')]}>
                  <IconButton name="chevronLeft" label="Previous" keys="←" size={38} onPress={() => setPresenting((p) => Math.max((p ?? 0) - 1, 0))} disabled={presenting === 0} />
                  <AppText variant="label" tone="light" style={{ minWidth: 64, textAlign: 'center' }}>
                    {presenting + 1} of {ordered.length}
                  </AppText>
                  <IconButton name="chevronRight" label="Next" keys="→" size={38} onPress={() => setPresenting((p) => Math.min((p ?? 0) + 1, ordered.length - 1))} disabled={presenting >= ordered.length - 1} />
                  <Sep />
                  <IconButton name="close" label="Leave presenting" keys="Esc" size={38} onPress={leavePresent} />
                </View>
              </View>
            ) : null}

            {busy ? (
              <View style={styles.busy} pointerEvents="none">
                <ActivityIndicator color={colors.light} />
              </View>
            ) : null}
          </Canvas>

          {panelOnSide ? <Inspector items={selected} actions={inspectorActions} floating /> : null}
          {layers && wide && !compact ? (
            <LayersPanel items={items} selectedIds={selectedIds} floating onClose={() => setLayers(false)} onSelect={layerSelect} onPatch={(id, p) => patch([id], p)} onMove={(id, dir) => store.update(board.id, (l) => reorder(l, [id], dir))} />
          ) : null}
        </View>
      </View>

      {presenting === null && compact ? (
        selected.length > 0 ? (
          <View style={[styles.dock, { paddingBottom: insets.bottom + 8 }]}>
            {selected.length === 1 && ['note', 'text', 'frame', 'link'].includes(selected[0]!.kind) ? <DockButton icon="pencil" label="Edit" onPress={() => startEdit(selected[0]!)} /> : null}
            <DockButton icon="settings" label="Format" on={inspector} onPress={openInspector} />
            <DockButton icon="copy" label="Duplicate" onPress={() => duplicate()} />
            <DockButton icon="front" label="To front" onPress={() => arrange('front')} />
            <DockButton icon={allLocked ? 'unlock' : 'lock'} label={allLocked ? 'Unlock' : 'Lock'} onPress={() => toggleLock()} />
            <DockButton icon="trash" label="Delete" danger onPress={() => remove()} />
            <DockButton icon="more" label="More" onPress={() => setMenu({ at: { x: 0, y: 0 }, entries: itemEntries(selectedIds), title: selected.length === 1 ? describeItem(selected[0]!) : `${selected.length} items` })} />
          </View>
        ) : (
          <View style={[styles.dock, { paddingBottom: insets.bottom + 8 }]}>
            <DockButton icon="pointer" label="Select" on={tool === 'select'} onPress={() => setTool('select')} />
            <DockButton icon="hand" label="Hand" on={tool === 'hand'} onPress={() => setTool('hand')} />
            <PressableScale onPress={() => setAddOpen(true)} haptic="medium" style={styles.addFab} accessibilityLabel="Add to the board">
              <Icon name="plus" size={28} color="#fff" strokeWidth={2.2} />
            </PressableScale>
            <DockButton icon="connect" label="Connect" on={tool === 'connect'} onPress={() => setTool((t) => (t === 'connect' ? 'select' : 'connect'))} />
            <DockButton icon="grid" label="Multi" on={multi} onPress={() => setMulti((m) => !m)} />
          </View>
        )
      ) : null}

      {presenting === null && !compact ? (
        <View style={[styles.toolbar, { paddingBottom: insets.bottom + 8 }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.toolbarInner}>
            <Tool icon="pointer" label="Select" keys="V" on={tool === 'select'} onPress={() => setTool('select')} />
            <Tool icon="hand" label="Hand" keys="H" on={tool === 'hand'} onPress={() => setTool('hand')} />
            {!isWeb ? <Tool icon="grid" label="Multi" on={multi} onPress={() => setMulti((m) => !m)} tip="Tap items to select several" /> : null}
            <ToolSep />
            <Tool icon="image" label="Picture" keys="I" onPress={() => void addPictures()} />
            <Tool icon="note" label="Note" keys="N" onPress={() => addNote()} />
            <Tool icon="text" label="Heading" keys="T" onPress={() => addText()} />
            <Tool icon="shapes" label="Shape" keys="S" onPress={() => addShape()} />
            <Tool icon="palette" label="Colours" keys="C" onPress={() => addSwatch()} />
            <Tool icon="frame" label="Section" keys="Shift F" onPress={() => addFrame()} />
            <Tool icon="connect" label="Connect" keys="L" on={tool === 'connect'} onPress={() => setTool((t) => (t === 'connect' ? 'select' : 'connect'))} />
            <Tool icon="search" label="Find" keys="Shift I" onPress={() => setSearchOpen(true)} />
            <ToolSep />
            <Tool icon="pencil" label="Ideas" keys="A" onPress={() => setAgentOpen(true)} />
            {!wide ? <Tool icon="plus" label="More" onPress={() => setAddOpen(true)} /> : null}
          </ScrollView>
        </View>
      ) : null}

      <ContextMenu at={menu?.at ?? null} entries={menu?.entries ?? []} onClose={resetMenu} sheet={compact} title={menu?.title} />

      <AddSheet visible={addOpen} onClose={() => setAddOpen(false)} onNote={(c) => addNote(undefined, c)} onText={() => addText()} onSwatch={() => addSwatch()} onImage={() => void addPictures()} onAgent={() => { setAddOpen(false); setAgentOpen(true) }} onFind={() => { setAddOpen(false); setSearchOpen(true) }} onShape={() => addShape()} onSection={() => { setAddOpen(false); addFrame() }} onConnect={() => { setAddOpen(false); setTool('connect'); toast({ message: 'Drag from one item to another to connect them.' }) }} />

      <ItemSheet
        item={editing}
        onClose={() => setEditing(null)}
        onSave={(itemId, p) => store.patchItem(board.id, itemId, p)}
        onDelete={(itemId) => {
          store.removeItem(board.id, itemId)
          setEditing(null)
          setSelectedIds([])
        }}
      />

      <AgentSheet visible={agentOpen} onClose={() => setAgentOpen(false)} mode="extend-board" boardTitle={board.name} onResult={applyAgent} />
      <ProviderSheet visible={providerOpen} onClose={() => setProviderOpen(false)} />
      <ShortcutsSheet visible={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <ImageSearchSheet visible={searchOpen} onClose={() => setSearchOpen(false)} onAdd={addFound} />
      <VersionSheet
        visible={versionsOpen}
        onClose={() => setVersionsOpen(false)}
        board={board}
        load={() => store.versions(board.id)}
        onSaveNow={() => store.saveVersion(board.id, 'Saved by hand')}
        onRestore={(v) => {
          store.restoreVersion(board.id, v)
          setSelectedIds([])
          toast({ message: 'Restored. Undo brings back what was here.', action: { label: 'Undo', onPress: () => store.undo(board.id) } })
        }}
      />
      {!wide || compact ? (
        <Sheet visible={layers} onClose={() => setLayers(false)} scroll={false}>
          <View style={{ height: 460, marginLeft: -52, marginRight: -space.xl, marginBottom: -space.xl }}>
            <LayersPanel items={items} selectedIds={selectedIds} onClose={() => setLayers(false)} onSelect={layerSelect} onPatch={(id, p) => patch([id], p)} onMove={(id, dir) => store.update(board.id, (l) => reorder(l, [id], dir))} />
          </View>
        </Sheet>
      ) : null}
      <ExportSheet
        visible={exportOpen}
        onClose={() => setExportOpen(false)}
        board={board}
        selectedIds={selectedIds}
        onDone={(what) => {
          tutorial.mark('export')
          toast({ message: what === 'copy' ? 'Copied the picture. Paste it anywhere.' : what === 'backup' ? 'Saved a backup file.' : what === 'page' ? `Saved ${slug(board.name)}.html. Open it in any browser.` : `Saved ${slug(board.name)}.png.` })
        }}
      />

      {!panelOnSide ? (
        <Sheet visible={inspector && selected.length > 0} onClose={() => setInspector(false)} scroll={false}>
          <View style={{ height: 520, marginLeft: -52, marginRight: -space.xl, marginBottom: -space.xl }}>
            <Inspector items={selected} actions={inspectorActions} />
          </View>
        </Sheet>
      ) : null}

      <Sheet visible={renaming} onClose={() => setRenaming(false)} title="Rename board">
        <Field label="Name" value={renameValue} onChangeText={setRenameValue} autoFocus />
        <Button
          label="Save"
          variant="primary"
          onPress={() => {
            store.renameBoard(board.id, renameValue)
            setRenaming(false)
          }}
        />
      </Sheet>

      <Onboarding onOpenProvider={() => setProviderOpen(true)} />
    </View>
  )
}

function DockButton({ icon, label, onPress, on, danger }: { icon: IconName; label: string; onPress: () => void; on?: boolean; danger?: boolean }) {
  return (
    <PressableScale onPress={onPress} haptic="light" style={[styles.dockBtn, on && styles.dockBtnOn]} accessibilityLabel={label}>
      <Icon name={icon} size={22} color={danger ? '#F29B90' : on ? '#fff' : colors.light} />
      <AppText variant="meta" style={{ color: danger ? '#F29B90' : on ? '#fff' : colors.lightMuted, fontSize: 11 }} numberOfLines={1}>
        {label}
      </AppText>
    </PressableScale>
  )
}

function Sep() {
  return <View style={{ width: 1, height: 20, backgroundColor: colors.walnutLine, marginHorizontal: 3 }} />
}
function ToolSep() {
  return <View style={{ width: 1, height: 26, backgroundColor: colors.walnutLine, marginHorizontal: 6, alignSelf: 'center' }} />
}

function Tool({ icon, label, keys, on, onPress, tip }: { icon: IconName; label: string; keys?: string; on?: boolean; onPress: () => void; tip?: string }) {
  return (
    <PressableScale onPress={onPress} haptic="light" tip={tip ?? label} tipKeys={keys} tipSide="top" style={[styles.tool, on && styles.toolOn]} hoverStyle={{ backgroundColor: on ? colors.pinDeep : colors.walnutRaised }}>
      <Icon name={icon} size={19} color={on ? '#fff' : colors.light} />
      <AppText variant="meta" style={{ color: on ? '#fff' : colors.lightMuted, fontSize: 11 }}>
        {label}
      </AppText>
    </PressableScale>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.walnut },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: colors.walnut },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.md, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.walnutLine, zIndex: 40 },
  topBarCompact: { gap: 2, paddingHorizontal: 8 },
  titleCompact: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 10 },
  dock: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingTop: 6, paddingHorizontal: 6, borderTopWidth: 1, borderTopColor: colors.walnutLine, backgroundColor: colors.walnut },
  dockBtn: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: radius.lg, marginHorizontal: 2 },
  dockBtnOn: { backgroundColor: colors.pin },
  addFab: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.pin, alignItems: 'center', justifyContent: 'center', marginHorizontal: 8, marginTop: -18, borderWidth: 3, borderColor: colors.walnut },
  fab: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.walnut, borderWidth: 1, borderColor: colors.walnutLine, alignItems: 'center', justifyContent: 'center' },
  titleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.md, maxWidth: 340 },
  body: { flex: 1, flexDirection: 'row' },
  floatBar: { flexDirection: 'row', alignItems: 'center', gap: 2, padding: 4, backgroundColor: colors.walnut, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.walnutLine },
  hoverBar: { padding: 3 },
  toolbar: { borderTopWidth: 1, borderTopColor: colors.walnutLine, paddingTop: 6 },
  toolbarInner: { gap: 4, paddingHorizontal: space.md, alignItems: 'center', flexGrow: 1, justifyContent: 'center' },
  tool: { minWidth: 62, height: 48, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: radius.md, paddingHorizontal: 6 },
  toolOn: { backgroundColor: colors.pin },
  tourWrap: { position: 'absolute', left: 14, bottom: 14, zIndex: 25 },
  viewCol: { position: 'absolute', right: 14, bottom: 14, alignItems: 'flex-end', gap: 8, zIndex: 25 },
  zoomBar: { flexDirection: 'row', alignItems: 'center', gap: 2, padding: 3, backgroundColor: colors.walnut, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.walnutLine },
  zoomText: { minWidth: 52, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  presentBar: { position: 'absolute', left: 0, right: 0, bottom: 22, alignItems: 'center', zIndex: 30 },
  busy: { position: 'absolute', top: 14, alignSelf: 'center', padding: 10, borderRadius: radius.lg, backgroundColor: colors.walnut },
})
