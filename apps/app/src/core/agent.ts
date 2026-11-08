import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

import { LIBRARY, LIBRARY_KEYS } from './library'
import { KEYS, storage } from './storage'
import type { BoardSpec, Item, NoteColor } from './types'

/**
 * "Ideas" is bring-your-own-provider. You choose a provider, a model and paste your own API key.
 * The key is kept on this device (the OS keystore on Android, browser storage on the web) and is sent
 * only to the provider you picked. Loom's own server never sees it.
 */

export type ProviderId = 'openai' | 'anthropic' | 'gemini' | 'openrouter' | 'groq' | 'ollama' | 'custom'

export type ProviderInfo = {
  id: ProviderId
  label: string
  baseUrl: string
  /** 'openai' = /chat/completions, 'anthropic' = /v1/messages. */
  protocol: 'openai' | 'anthropic'
  models: string[]
  needsKey: boolean
  keyHelp: string
}

export const PROVIDERS: ProviderInfo[] = [
  { id: 'openai', label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', protocol: 'openai', models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'], needsKey: true, keyHelp: 'platform.openai.com/api-keys' },
  { id: 'anthropic', label: 'Anthropic', baseUrl: 'https://api.anthropic.com', protocol: 'anthropic', models: ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5'], needsKey: true, keyHelp: 'console.anthropic.com/settings/keys' },
  { id: 'gemini', label: 'Google Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', protocol: 'openai', models: ['gemini-2.0-flash', 'gemini-1.5-flash'], needsKey: true, keyHelp: 'aistudio.google.com/apikey' },
  { id: 'openrouter', label: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', protocol: 'openai', models: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-haiku', 'meta-llama/llama-3.3-70b-instruct'], needsKey: true, keyHelp: 'openrouter.ai/keys' },
  { id: 'groq', label: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', protocol: 'openai', models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'], needsKey: true, keyHelp: 'console.groq.com/keys' },
  { id: 'ollama', label: 'Ollama (on your computer)', baseUrl: 'http://localhost:11434/v1', protocol: 'openai', models: ['llama3.2', 'qwen2.5', 'mistral'], needsKey: false, keyHelp: 'No key needed. Ollama must be running.' },
  { id: 'custom', label: 'Other (OpenAI compatible)', baseUrl: '', protocol: 'openai', models: [], needsKey: false, keyHelp: 'Any server that speaks the OpenAI chat API.' },
]

export const providerInfo = (id: ProviderId) => PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0]!

export type ProviderConfig = { id: ProviderId; baseUrl: string; model: string; apiKey: string }

/* ------------------------------------------------------------------ storage */

const KEY_NAME = 'loom.provider.key.v1'

async function readKey(): Promise<string> {
  try {
    if (Platform.OS === 'web') return (typeof localStorage !== 'undefined' && localStorage.getItem(KEY_NAME)) || ''
    return (await SecureStore.getItemAsync(KEY_NAME)) ?? ''
  } catch {
    return ''
  }
}

async function writeKey(value: string) {
  try {
    if (Platform.OS === 'web') {
      if (value) localStorage.setItem(KEY_NAME, value)
      else localStorage.removeItem(KEY_NAME)
    } else if (value) await SecureStore.setItemAsync(KEY_NAME, value)
    else await SecureStore.deleteItemAsync(KEY_NAME)
  } catch {
    /* storage unavailable */
  }
}

export async function loadProvider(): Promise<ProviderConfig | null> {
  const meta = await storage.get<Omit<ProviderConfig, 'apiKey'>>(KEYS.provider)
  if (!meta) return null
  return { ...meta, apiKey: await readKey() }
}

export async function saveProvider(config: ProviderConfig) {
  await storage.set(KEYS.provider, { id: config.id, baseUrl: config.baseUrl.trim().replace(/\/+$/, ''), model: config.model.trim() })
  await writeKey(config.apiKey.trim())
}

export async function clearProvider() {
  await storage.remove(KEYS.provider)
  await writeKey('')
}

export const isConfigured = (c: ProviderConfig | null): c is ProviderConfig =>
  !!c && !!c.baseUrl && !!c.model && (!providerInfo(c.id).needsKey || !!c.apiKey)

/* ------------------------------------------------------------------ talking to the provider */

export class AgentError extends Error {}

async function complete(config: ProviderConfig, system: string, user: string, opts: { json: boolean; maxTokens: number }): Promise<string> {
  const info = providerInfo(config.id)
  const base = config.baseUrl.replace(/\/+$/, '')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 60_000)

  const send = async (url: string, headers: Record<string, string>, body: unknown) => {
    try {
      return await fetch(url, { method: 'POST', signal: controller.signal, headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) })
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw new AgentError('The provider took too long to answer.')
      throw new AgentError(
        Platform.OS === 'web'
          ? `Could not reach ${base}. Check the address and your connection. Some providers block requests from a web page; the Android app and desktop app are not affected by that.`
          : `Could not reach ${base}. Check the address and your connection.`,
      )
    }
  }

  const fail = async (res: Response): Promise<never> => {
    const detail = (await res.text().catch(() => '')).slice(0, 220)
    if (res.status === 401 || res.status === 403) throw new AgentError('The provider did not accept this key. Check it and try again.')
    if (res.status === 404) throw new AgentError(`The provider does not know the model "${config.model}", or the address is wrong.`)
    if (res.status === 429) throw new AgentError('The provider says you are out of quota or going too fast. Try again in a bit.')
    throw new AgentError(`The provider returned ${res.status}. ${detail}`)
  }

  try {
    if (info.protocol === 'anthropic') {
      const res = await send(
        `${base}/v1/messages`,
        { 'x-api-key': config.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        { model: config.model, max_tokens: opts.maxTokens, temperature: 0.85, system, messages: [{ role: 'user', content: user }] },
      )
      if (!res.ok) await fail(res)
      const data = (await res.json()) as { content?: { type: string; text?: string }[] }
      return data.content?.filter((c) => c.type === 'text').map((c) => c.text ?? '').join('') ?? ''
    }

    const headers: Record<string, string> = config.apiKey ? { authorization: `Bearer ${config.apiKey}` } : {}
    const body = { model: config.model, temperature: 0.85, max_tokens: opts.maxTokens, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }
    let res = await send(`${base}/chat/completions`, headers, opts.json ? { ...body, response_format: { type: 'json_object' } } : body)
    // Some servers do not know response_format; ask again without it.
    if (res.status === 400 && opts.json) res = await send(`${base}/chat/completions`, headers, body)
    if (!res.ok) await fail(res)
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
    return data.choices?.[0]?.message?.content ?? ''
  } finally {
    clearTimeout(timer)
  }
}

