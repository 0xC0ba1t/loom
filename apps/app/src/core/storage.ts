import AsyncStorage from '@react-native-async-storage/async-storage'

/** Tiny async key-value wrapper. Web uses localStorage underneath. */
export const storage = {
  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await AsyncStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : null
    } catch {
      return null
    }
  },
  async set(key: string, value: unknown): Promise<void> {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* quota or private mode — keep working in memory */
    }
  },
  async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key)
    } catch {
      /* ignore */
    }
  },
}

export const KEYS = {
  boards: (scope: string) => `loom.boards.v2.${scope}`,
  active: (scope: string) => `loom.active.v2.${scope}`,
  pendingDeletes: (scope: string) => `loom.deletes.v2.${scope}`,
  agentLog: (scope: string) => `loom.agent.v2.${scope}`,
  onboarded: 'loom.onboarded.v1',
  tutorial: 'loom.tutorial.v1',
  provider: 'loom.provider.v1',
  minimap: 'loom.minimap.v1',
  versionsPrefix: 'loom.versions.v1.',
  a11y: 'loom.a11y.v1',
}
