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

