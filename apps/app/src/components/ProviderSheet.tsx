import { useEffect, useState } from 'react'
import { StyleSheet, TextInput, View } from 'react-native'

import { AgentError, PROVIDERS, clearProvider, isConfigured, loadProvider, providerInfo, saveProvider, testProvider, type ProviderConfig, type ProviderId } from '../core/agent'
import { colors, font, radius } from '../core/theme'
import { AppText } from './AppText'
import { Button } from './Button'
import { PressableScale } from './PressableScale'
import { Sheet } from './Sheet'

type Props = { visible: boolean; onClose: () => void; onSaved?: (config: ProviderConfig | null) => void }

/** Choose a provider, a model and paste your own key. Stored on this device only. */
export function ProviderSheet({ visible, onClose, onSaved }: Props) {
  const [cfg, setCfg] = useState<ProviderConfig>({ id: 'openai', baseUrl: providerInfo('openai').baseUrl, model: providerInfo('openai').models[0]!, apiKey: '' })
  const [state, setState] = useState<{ kind: 'idle' | 'testing' | 'ok' | 'error'; text?: string }>({ kind: 'idle' })
  const [show, setShow] = useState(false)
  const [loadedFor, setLoadedFor] = useState(false)

  useEffect(() => {
    if (!visible) return
    let live = true
    void loadProvider().then((c) => {
      if (!live) return
      if (c) setCfg(c)
      setState({ kind: 'idle' })
      setLoadedFor(true)
    })
    return () => {
      live = false
      setLoadedFor(false)
    }
  }, [visible])

  const info = providerInfo(cfg.id)
  const pick = (id: ProviderId) => {
    const p = providerInfo(id)
    setCfg({ id, baseUrl: p.baseUrl, model: p.models[0] ?? '', apiKey: id === cfg.id ? cfg.apiKey : '' })
    setState({ kind: 'idle' })
  }

  const test = async () => {
    setState({ kind: 'testing' })
    try {
      await testProvider(cfg)
      setState({ kind: 'ok', text: 'Connected. This provider and model work.' })
    } catch (e) {
      setState({ kind: 'error', text: e instanceof AgentError ? e.message : 'That did not work. Check the details and try again.' })
    }
  }

  const save = async () => {
    await saveProvider(cfg)
    onSaved?.(cfg)
    onClose()
  }

  const remove = async () => {
    await clearProvider()
    onSaved?.(null)
    onClose()
  }

  return (
    <Sheet visible={visible} onClose={onClose} title="Ideas: your AI provider">
      <AppText variant="bodySm" tone="soft">
        Loom does not come with an AI of its own. Pick a provider you already use and paste your own key. It stays on this device and is sent only to that provider.
      </AppText>

      <View style={styles.chips}>
        {PROVIDERS.map((p) => (
          <PressableScale key={p.id} haptic="none" onPress={() => pick(p.id)} style={[styles.chip, cfg.id === p.id && styles.chipOn]}>
            <AppText variant="bodySm" style={{ color: cfg.id === p.id ? '#fff' : colors.ink }}>
              {p.label}
            </AppText>
          </PressableScale>
        ))}
      </View>

      <Labeled label="Address">
        <TextInput value={cfg.baseUrl} onChangeText={(t) => setCfg({ ...cfg, baseUrl: t })} autoCapitalize="none" autoCorrect={false} editable={cfg.id === 'custom' || cfg.id === 'ollama'} placeholder="https://…/v1" placeholderTextColor={colors.faint} style={[styles.input, !(cfg.id === 'custom' || cfg.id === 'ollama') && { opacity: 0.6 }]} />
      </Labeled>

      <Labeled label="Model">
        <TextInput value={cfg.model} onChangeText={(t) => setCfg({ ...cfg, model: t })} autoCapitalize="none" autoCorrect={false} style={styles.input} placeholder="model name" placeholderTextColor={colors.faint} />
        {info.models.length ? (
          <View style={styles.chips}>
            {info.models.map((m) => (
              <PressableScale key={m} haptic="none" onPress={() => setCfg({ ...cfg, model: m })} style={[styles.mini, cfg.model === m && styles.chipOn]}>
                <AppText variant="meta" style={{ color: cfg.model === m ? '#fff' : colors.inkSoft }}>
                  {m}
                </AppText>
              </PressableScale>
            ))}
          </View>
        ) : null}
      </Labeled>

      <Labeled label={info.needsKey ? 'API key' : 'API key (optional)'}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput value={cfg.apiKey} onChangeText={(t) => setCfg({ ...cfg, apiKey: t })} secureTextEntry={!show} autoCapitalize="none" autoCorrect={false} style={[styles.input, { flex: 1 }]} placeholder={info.needsKey ? 'Paste your key' : 'Leave empty if not needed'} placeholderTextColor={colors.faint} />
          <Button label={show ? 'Hide' : 'Show'} size="sm" onPress={() => setShow((s) => !s)} style={{ height: 44 }} />
        </View>
        <AppText variant="meta" tone="muted">
          {info.keyHelp}
        </AppText>
      </Labeled>

      {state.kind === 'ok' || state.kind === 'error' ? (
        <AppText variant="bodySm" tone={state.kind === 'ok' ? 'success' : 'danger'} accessibilityLiveRegion="polite">
          {state.text}
        </AppText>
      ) : null}

      <View style={styles.actions}>
        <Button label={state.kind === 'testing' ? 'Testing…' : 'Test connection'} onPress={() => void test()} loading={state.kind === 'testing'} disabled={!loadedFor || !cfg.baseUrl || !cfg.model} />
        <Button label="Save" variant="primary" onPress={() => void save()} disabled={!isConfigured(cfg)} />
        {loadedFor ? <Button label="Remove key" variant="danger" onPress={() => void remove()} /> : null}
      </View>
    </Sheet>
  )
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label" tone="soft">
        {label}
      </AppText>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 12, height: 34, borderRadius: radius.md, borderWidth: 1, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.walnut, borderColor: colors.walnut },
  mini: { paddingHorizontal: 8, height: 26, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 44, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.lineStrong, backgroundColor: colors.mount, paddingHorizontal: 12, fontFamily: font.regular, fontSize: 15, color: colors.ink },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
})
