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

/** Check that the address, model and key work. Resolves with the model's short reply. */
export async function testProvider(config: ProviderConfig): Promise<string> {
  const text = await complete(config, 'You are a connection test.', 'Reply with the single word: ready', { json: false, maxTokens: 16 })
  return text.trim().slice(0, 40) || 'ready'
}

/* ------------------------------------------------------------------ composing a board */

const NOTE_COLORS: NoteColor[] = ['butter', 'blush', 'sky', 'mint', 'lilac', 'paper']
const PORTRAIT = new Set(['sitters', 'portrait', 'vase', 'carafe', 'lamp', 'mugs', 'profile'])

type Piece =
  | { type: 'image'; image: string; caption?: string }
  | { type: 'note'; text: string; color?: string }
  | { type: 'text'; text: string }
  | { type: 'palette'; colors: string[] }

type Payload = { message?: string; title?: string; pieces?: Piece[] }

/** Curated slots in a 1400 x 1020 frame. The model never chooses coordinates. */
const SLOTS = [
  { x: -640, y: -400, w: 330, h: 330, r: -3 },
  { x: -270, y: -430, w: 300, h: 230, r: 2 },
  { x: 80, y: -450, w: 290, h: 380, r: -1.5 },
  { x: 410, y: -400, w: 300, h: 400, r: 2.5 },
  { x: -620, y: -20, w: 340, h: 250, r: 1.5 },
  { x: -230, y: -160, w: 300, h: 300, r: -2 },
  { x: 610, y: 40, w: 220, h: 200, r: 3 },
  { x: 130, y: -20, w: 300, h: 210, r: -1 },
  { x: 440, y: 90, w: 250, h: 300, r: 1 },
  { x: -600, y: 280, w: 320, h: 210, r: -1.5 },
  { x: -230, y: 190, w: 300, h: 96, r: 0 },
  { x: 100, y: 240, w: 280, h: 220, r: 2 },
]

const SYSTEM = `You are the Loom moodboard assistant. You compose a moodboard from a fixed image library for someone planning something personal (a room, a trip, an outfit, a project).

Return ONLY JSON:
{
  "message": "one or two plain, friendly sentences to the user (no markdown)",
  "title": "a short board title, 2-4 words",
  "pieces": [
    {"type":"image","image":"<library key>","caption":"optional, a few words"},
    {"type":"note","text":"a short note, max 18 words","color":"butter|blush|sky|mint|lilac|paper"},
    {"type":"text","text":"a short heading, 2-5 words"},
    {"type":"palette","colors":["#RRGGBB", ... exactly 5]}
  ]
}

Rules:
- 7 to 11 pieces. At least 4 images, exactly 2 notes, 1 heading, 1 palette.
- Use only the image keys you are given.
- Choose images that genuinely share a mood. Vary scale and orientation.
- Notes sound like a person thinking out loud, not a brand deck. Plain words.
- Palette colours are valid 6-digit hex and fit the images chosen.
- No extra keys, no markdown, nothing outside the JSON.`

function extractJson(text: string): Payload | null {
  const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim()
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start === -1 || end === -1) return null
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as Payload
  } catch {
    return null
  }
}

const validHex = (v: unknown) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : null)
const rid = (n: number) => `a_${n}_${Math.random().toString(36).slice(2, 6)}`

function compose(pieces: Piece[]): Item[] {
  const items: Item[] = []
  let slot = 0
  const next = () => SLOTS[slot++ % SLOTS.length]!
  for (const piece of pieces) {
    if (piece.type === 'image') {
      const key = piece.image in LIBRARY ? (piece.image as keyof typeof LIBRARY) : null
      if (!key) continue
      const p = next()
      const ratio = PORTRAIT.has(key) ? 0.78 : 1.35
      items.push({ id: rid(items.length), kind: 'image', x: p.x, y: p.y, w: p.w, h: Math.round(p.w / ratio), rotation: p.r, src: `lib:${key}`, alt: LIBRARY[key].alt, caption: piece.caption?.slice(0, 40) })
    } else if (piece.type === 'note') {
      const p = next()
      const color = NOTE_COLORS.includes(piece.color as NoteColor) ? (piece.color as NoteColor) : 'butter'
      items.push({ id: rid(items.length), kind: 'note', x: p.x, y: p.y - 40, w: 210, h: 190, rotation: p.r + (Math.random() > 0.5 ? 1.5 : -1.5), color, fontSize: 15, text: String(piece.text ?? '').slice(0, 220) })
    } else if (piece.type === 'text') {
      items.push({ id: rid(items.length), kind: 'text', x: -640, y: -520, w: 560, h: 80, rotation: 0, fontSize: 46, text: String(piece.text ?? 'A new idea').slice(0, 60) })
    } else if (piece.type === 'palette') {
      const colors = (piece.colors ?? []).map(validHex).filter((c): c is string => !!c).slice(0, 5)
      if (colors.length < 3) continue
      items.push({ id: rid(items.length), kind: 'swatch', x: -230, y: 340, w: 320, h: 100, rotation: 0, colors })
    }
  }
  return items
}

export type AgentReply = { message: string; spec: BoardSpec }

export async function runAgent(config: ProviderConfig, input: { prompt: string; boardTitle?: string }): Promise<AgentReply> {
  const library = LIBRARY_KEYS.map((k) => `- ${k}: ${LIBRARY[k].alt}`).join('\n')
  const user = [input.boardTitle ? `The board is called "${input.boardTitle}".` : '', `What they are planning: ${input.prompt}`, `Available images:\n${library}`].filter(Boolean).join('\n\n')

  const text = await complete(config, SYSTEM, user, { json: true, maxTokens: 1800 })
  const payload = extractJson(text)
  if (!payload?.pieces?.length) throw new AgentError('The model did not send back something Loom could use. Try again, or pick a more capable model.')
  const items = compose(payload.pieces.slice(0, 14))
  if (!items.length) throw new AgentError('The model did not send back something Loom could use. Try again, or pick a more capable model.')
  return {
    message: String(payload.message ?? 'Here is a starting point. Move things around and make it yours.').slice(0, 400),
    spec: { title: String(payload.title ?? 'New board').slice(0, 60), summary: String(payload.message ?? '').slice(0, 300), items },
  }
}
