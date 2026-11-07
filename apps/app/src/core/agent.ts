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

