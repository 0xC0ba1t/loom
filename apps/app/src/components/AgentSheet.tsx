import { useEffect, useState } from 'react'
import { StyleSheet, TextInput, View } from 'react-native'

import { AgentError, isConfigured, loadProvider, providerInfo, runAgent, type ProviderConfig } from '../core/agent'
import { colors, font, radius } from '../core/theme'
import type { BoardSpec } from '../core/types'
import { AppText } from './AppText'
import { Button } from './Button'
import { PressableScale } from './PressableScale'
import { ProviderSheet } from './ProviderSheet'
import { Sheet } from './Sheet'

const IDEAS = ['A calm bedroom: linen, oak and one green plant', 'Autumn outfits in rust, olive and cream', 'A weekend trip to the coast', 'Colours for a small kitchen']

type Props = {
  visible: boolean
  onClose: () => void
  mode: 'new-board' | 'extend-board'
  boardTitle?: string
  onResult: (spec: BoardSpec, message: string) => void
}

export function AgentSheet({ visible, onClose, mode, boardTitle, onResult }: Props) {
  const [provider, setProvider] = useState<ProviderConfig | null>(null)
  const [settings, setSettings] = useState(false)
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reply, setReply] = useState<string | null>(null)
  const [wasVisible, setWasVisible] = useState(visible)

  if (visible !== wasVisible) {
    setWasVisible(visible)
    if (!visible) {
      setError(null)
      setReply(null)
      setBusy(false)
    }
  }

  useEffect(() => {
    if (visible) void loadProvider().then(setProvider)
  }, [visible, settings])

  const ready = isConfigured(provider)

  const run = async () => {
    if (!prompt.trim() || busy || !isConfigured(provider)) return
    setBusy(true)
    setError(null)
    setReply(null)
    try {
      const result = await runAgent(provider, { prompt: prompt.trim(), boardTitle: mode === 'extend-board' ? boardTitle : undefined })
      setReply(result.message)
      onResult(result.spec, result.message)
      setPrompt('')
    } catch (err) {
      setError(err instanceof AgentError ? err.message : err instanceof Error ? err.message : 'That did not work. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Sheet visible={visible && !settings} onClose={onClose} title={mode === 'new-board' ? 'Start a board from an idea' : 'Add ideas to this board'}>
        {!ready ? (
          <View style={styles.notice}>
            <AppText variant="body" tone="soft">
              Ideas uses an AI provider that you choose. Add yours once, and it works in every board.
            </AppText>
            <Button label="Choose a provider" variant="primary" onPress={() => setSettings(true)} />
          </View>
        ) : (
          <View style={styles.using}>
            <AppText variant="meta" tone="muted" style={{ flex: 1 }}>
              Using {providerInfo(provider!.id).label}, {provider!.model}
            </AppText>
            <PressableScale haptic="none" onPress={() => setSettings(true)} hitSlop={8}>
              <AppText variant="label" tone="blue" style={{ textDecorationLine: 'underline' }}>
                Change
              </AppText>
            </PressableScale>
          </View>
        )}

        <View style={{ gap: 6 }}>
          <AppText variant="label" tone="soft">
            What are you planning?
          </AppText>
          <TextInput value={prompt} onChangeText={setPrompt} multiline editable={ready} placeholder="Describe it in a sentence" placeholderTextColor={colors.faint} selectionColor="rgba(210,56,43,0.3)" style={[styles.input, !ready && { opacity: 0.5 }]} />
        </View>

        <View style={{ gap: 2 }}>
          {IDEAS.map((idea) => (
            <PressableScale key={idea} onPress={() => setPrompt(idea)} disabled={!ready} style={styles.idea} haptic="none" hoverStyle={{ backgroundColor: 'rgba(36,29,21,0.05)' }}>
              <AppText variant="bodySm" tone="blue">
                {idea}
              </AppText>
            </PressableScale>
          ))}
        </View>

        {error ? (
          <AppText variant="bodySm" tone="danger" accessibilityLiveRegion="polite">
            {error}
          </AppText>
        ) : null}
        {reply ? (
          <AppText variant="body" tone="soft">
            {reply}
          </AppText>
        ) : null}

        <Button label={busy ? 'Working…' : mode === 'new-board' ? 'Make a board' : 'Add to board'} variant="primary" onPress={() => void run()} loading={busy} disabled={!ready || !prompt.trim()} fullWidth />
      </Sheet>
      <ProviderSheet visible={visible && settings} onClose={() => setSettings(false)} onSaved={setProvider} />
    </>
  )
}

const styles = StyleSheet.create({
  notice: { gap: 12, padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.mount },
  using: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { minHeight: 96, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.lineStrong, backgroundColor: colors.mount, padding: 12, fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: colors.blue, textAlignVertical: 'top' },
  idea: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.cardLine },
})
