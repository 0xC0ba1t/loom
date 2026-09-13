import { API_CONFIGURED, ENDPOINTS } from './config'
import type { Board, BoardSpec } from './types'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  token?: string | null
  body?: unknown
  signal?: AbortSignal
}

async function request<T>(url: string, { method = 'GET', token, body, signal }: RequestOptions): Promise<T> {
  if (!API_CONFIGURED) {
    throw new ApiError('This build has no server address. Set EXPO_PUBLIC_API_ORIGIN and rebuild.', 0)
  }
  let response: Response
  try {
    response = await fetch(url, {
      method,
      signal,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Could not reach the server. Check your connection.', 0)
  }

  const text = await response.text().catch(() => '')
  let payload: (T & { error?: string }) | null = null
  try {
    payload = text ? (JSON.parse(text) as T & { error?: string }) : null
  } catch {
    payload = null
  }
  if (!response.ok) {
    throw new ApiError(payload?.error ?? `The server answered ${response.status}.`, response.status)
  }
  // A 200 that is not JSON usually means the address points at a website, not at Loom's API.
  if (payload === null || typeof payload !== 'object') {
    const host = url.replace(/^https?:\/\//, '').split('/')[0]
    throw new ApiError(`${host} did not answer like Loom's server (HTTP ${response.status}, ${response.headers.get('content-type') ?? 'no type'}). Check EXPO_PUBLIC_API_ORIGIN.`, 502)
  }
  return payload as T
}

export const api = {
  health: () => request<{ ok: boolean }>(ENDPOINTS.health, {}),

  listBoards: (token: string) => request<{ boards: Board[] }>(ENDPOINTS.boards, { token }),

  saveBoard: (token: string, board: Board) =>
    request<{ board: Board }>(ENDPOINTS.board(board.id), {
      method: 'PUT',
      token,
      body: { board, baseRev: board.rev ?? 0 },
    }),

  deleteBoard: (token: string, id: string) =>
    request<{ ok: true }>(ENDPOINTS.board(id), { method: 'DELETE', token }),

  agent: (token: string, input: { prompt: string; library: string[]; boardTitle?: string }) =>
    request<{ message: string; spec: BoardSpec }>(ENDPOINTS.agent, {
      method: 'POST',
      token,
      body: input,
    }),
}
