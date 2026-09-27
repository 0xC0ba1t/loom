import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { ActivityIndicator, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'

import { AgentSheet } from '../components/AgentSheet'
import { AppText } from '../components/AppText'
import { Avatar } from '../components/Avatar'
import { BoardCard } from '../components/BoardCard'
import { Button } from '../components/Button'
import { Field } from '../components/Field'
import { Icon } from '../components/Icon'
import { PressableScale } from '../components/PressableScale'
import { Onboarding } from '../components/Onboarding'
import { ProviderSheet } from '../components/ProviderSheet'
import { Reveal } from '../components/Reveal'
import { Screen } from '../components/Screen'
import { Sheet } from '../components/Sheet'
import { SyncPill } from '../components/SyncPill'
import { useToast } from '../components/Toast'
import { Wordmark } from '../components/Wordmark'
import { useLoom, useSession } from '../core/store'
import { Rules } from '../components/Rules'
import { Pin } from '../components/Pin'
import { colors, radius, shadow, space } from '../core/theme'
import type { Board, BoardSpec } from '../core/types'

const corkGrain = (Platform.OS === 'web'
  ? { backgroundImage: 'radial-gradient(#b48d63 1.4px, transparent 1.8px)', backgroundSize: '14px 14px' }
  : {}) as object

export default function BoardsScreen() {
  const { width } = useWindowDimensions()
  const session = useSession()
  const store = useLoom()
  const toast = useToast()

  const [menuBoard, setMenuBoard] = useState<Board | null>(null)
  const [renaming, setRenaming] = useState<Board | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [agentOpen, setAgentOpen] = useState(false)
  const [providerOpen, setProviderOpen] = useState(false)

  const columns = width >= 1100 ? 3 : width >= 680 ? 2 : 1
  const gutter = 26
  const pad = width >= 680 ? 36 : 22
  const contentWidth = Math.min(width, 1180) - space.xl * 2 - pad * 2 - 16
  const cardWidth = Math.floor((contentWidth - gutter * (columns - 1)) / columns)

  const sorted = useMemo(() => [...store.boards].sort((a, b) => b.updatedAt - a.updatedAt), [store.boards])

  const openBoard = (id: string) => {
    store.setActiveId(id)
    router.push(`/board/${id}`)
  }

  const newBoard = () => {
    const board = store.createBoard()
    router.push(`/board/${board.id}`)
  }

  const remove = (board: Board) => {
    const index = store.boards.findIndex((b) => b.id === board.id)
    store.deleteBoard(board.id)
    setMenuBoard(null)
    toast({ message: `Deleted “${board.name}”.`, action: { label: 'Undo', onPress: () => store.restoreBoard(board, index) } })
  }

  const duplicate = (board: Board) => {
    const copy = store.duplicateBoard(board.id)
    setMenuBoard(null)
    if (copy) toast({ message: `Made a copy: “${copy.name}”.` })
  }

  const handleAgentResult = (spec: BoardSpec) => {
    const board = store.createBoard(spec.title ?? 'New board', spec.items)
    setAgentOpen(false)
    router.push(`/board/${board.id}`)
  }

  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.shell}>
          <View style={styles.topBar}>
            <PressableScale onPress={() => router.push('/')} haptic="none" accessibilityLabel="Loom home">
              <Wordmark size={22} />
            </PressableScale>
            <View style={{ flex: 1 }} />
            <SyncPill
              status={store.sync}
              guest={store.guest}
              onPress={() => {
                if (store.sync === 'error') {
                  toast({ message: store.syncError ?? 'Your boards have not been saved yet.', tone: 'error' })
                  store.retrySync()
                }
              }}
            />
            {session.signedIn ? (
              <PressableScale onPress={() => router.push('/account')} haptic="none" accessibilityLabel="Your account">
                <Avatar name={session.name} imageUrl={session.imageUrl} size={34} />
              </PressableScale>
            ) : (
              <Button label="Sign in" size="sm" variant="onDark" onPress={() => router.push('/sign-in')} />
            )}
          </View>

          <View style={styles.heading}>
            <View style={{ flex: 1, minWidth: 220 }}>
              <AppText variant="h1" tone="light">
                Your boards
              </AppText>
              <AppText variant="body" tone="lightMuted" style={{ marginTop: 4 }}>
                {store.guest
                  ? 'You are not signed in, so these boards are saved on this device only.'
                  : `Signed in as ${session.email ?? session.name ?? 'you'}. Boards are saved to your account.`}
              </AppText>
            </View>
            <View style={styles.headingActions}>
              <Button label="Ideas" icon="pencil" variant="onDark" onPress={() => setAgentOpen(true)} />
              <Button label="New board" icon="plus" variant="primary" onPress={newBoard} />
            </View>
          </View>

          {!store.ready ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.pin} />
            </View>
          ) : (
            <View style={[styles.cork, corkGrain, { padding: pad }]}>
              <View style={[styles.grid, { gap: gutter }]}>
                <Reveal kind="rise" style={{ width: cardWidth }}>
                <PressableScale onPress={newBoard} scaleTo={0.99} hoverStyle={{ transform: [{ translateY: -3 }] }} style={[styles.newCard, shadow('md'), { width: cardWidth, minHeight: Math.round(cardWidth * 0.68) + 74 }]}>
                  <Rules top={80} />
                  <Pin />
                  <View style={styles.cardMargin} />
                  <View style={{ paddingLeft: 26, gap: 6 }}>
                    <AppText variant="h2" tone="blue">
                      Start a new board
                    </AppText>
                    <AppText variant="body" tone="soft">
                      Begin with an empty board and pin pictures and notes as you find them.
                    </AppText>
                    <View style={styles.newRow}>
                      <Icon name="plus" size={16} color={colors.pin} />
                      <AppText variant="label" tone="pin">
                        Empty board
                      </AppText>
                    </View>
                  </View>
                </PressableScale>
                </Reveal>

                {sorted.map((board, n) => (
                  <Reveal key={board.id} kind="drop" delay={90 + n * 70} tilt={n % 2 ? 2.5 : -2.5}>
                    <BoardCard board={board} width={cardWidth} onPress={() => openBoard(board.id)} onMore={() => setMenuBoard(board)} />
                  </Reveal>
                ))}
              </View>
            </View>
          )}

          {store.guest ? (
            <PressableScale onPress={() => router.push('/sign-in')} haptic="none" style={styles.guestNote}>
              <AppText variant="bodySm" tone="lightMuted" style={{ flex: 1 }}>
                Want these on your phone and your computer too? Sign in and they are saved to your account.
              </AppText>
              <Icon name="arrowRight" size={16} color={colors.light} />
            </PressableScale>
          ) : null}
        </View>
      </ScrollView>

      <Sheet visible={!!menuBoard} onClose={() => setMenuBoard(null)} title={menuBoard?.name ?? ''}>
        <View>
          <MenuRow
            icon="arrowRight"
            label="Open"
            onPress={() => {
              if (menuBoard) {
                const id = menuBoard.id
                setMenuBoard(null)
                openBoard(id)
              }
            }}
          />
          <MenuRow
            icon="text"
            label="Rename"
            onPress={() => {
              if (menuBoard) {
                setRenameValue(menuBoard.name)
                setRenaming(menuBoard)
                setMenuBoard(null)
              }
            }}
          />
          <MenuRow icon="copy" label="Make a copy" onPress={() => menuBoard && duplicate(menuBoard)} />
          <MenuRow icon="trash" label="Delete" danger onPress={() => menuBoard && remove(menuBoard)} />
        </View>
      </Sheet>

      <Sheet visible={!!renaming} onClose={() => setRenaming(null)} title="Rename board">
        <Field label="Name" value={renameValue} onChangeText={setRenameValue} autoFocus placeholder="Living room" />
        <Button
          label="Save"
          variant="primary"
          onPress={() => {
            if (renaming) store.renameBoard(renaming.id, renameValue)
            setRenaming(null)
          }}
        />
      </Sheet>

      <AgentSheet
        visible={agentOpen}
        onClose={() => setAgentOpen(false)}
        mode="new-board"
        onResult={handleAgentResult}
      />
      <ProviderSheet visible={providerOpen} onClose={() => setProviderOpen(false)} />
      <Onboarding onOpenProvider={() => setProviderOpen(true)} />
    </Screen>
  )
}

function MenuRow({ icon, label, onPress, danger }: { icon: 'arrowRight' | 'text' | 'copy' | 'trash'; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <PressableScale onPress={onPress} style={styles.menuRow}>
      <Icon name={icon} size={18} color={danger ? colors.danger : colors.ink} />
      <AppText variant="body" style={{ color: danger ? colors.danger : colors.ink, flex: 1 }}>
        {label}
      </AppText>
    </PressableScale>
  )
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingBottom: 48 },
  shell: { width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: space.xl },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 68 },
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 16, paddingTop: 20, paddingBottom: 24 },
  headingActions: { flexDirection: 'row', gap: 10 },
  loading: { paddingVertical: 80, alignItems: 'center' },
  cork: {
    backgroundColor: colors.cork,
    borderWidth: 8,
    borderColor: colors.corkDark,
    borderRadius: radius.md,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  newCard: { backgroundColor: colors.card, padding: 20, justifyContent: 'center', borderRadius: radius.xs },
  cardMargin: { position: 'absolute', top: 0, bottom: 0, left: 22, width: 1.5, backgroundColor: 'rgba(210,56,43,0.45)' },
  newRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  guestNote: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 18 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.line },
})
