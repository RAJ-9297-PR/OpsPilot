import { USE_DEMO_DATA } from './apiClient'

export const DEMO_DECISIONS_STORE_KEY = 'opspilot.demo.decisions.v1'
export const DEMO_REPLENISHMENT_STORE_KEY = 'opspilot.demo.replenishment.v1'
export const DEMO_OUTCOMES_STORE_KEY = 'opspilot.demo.outcomes.v1'

function getSessionStorage(): Storage | null {
  if (!USE_DEMO_DATA || typeof window === 'undefined') return null
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function loadDemoMap<T extends Record<string, unknown>>(key: string): Map<string, T> {
  const storage = getSessionStorage()
  if (!storage) return new Map()
  try {
    const raw = storage.getItem(key)
    if (!raw) return new Map()
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      storage.removeItem(key)
      return new Map()
    }
    const entries = Object.entries(parsed as Record<string, unknown>).filter(
      ([k, v]) => typeof k === 'string' && v !== null && typeof v === 'object' && !Array.isArray(v)
    ) as Array<[string, T]>
    return new Map(entries)
  } catch {
    try {
      storage.removeItem(key)
    } catch {
      // Ignore storage cleanup error
    }
    return new Map()
  }
}

export function saveDemoMap<T>(key: string, map: Map<string, T>): void {
  const storage = getSessionStorage()
  if (!storage) return
  try {
    storage.setItem(key, JSON.stringify(Object.fromEntries(map)))
  } catch {
    // Ignore quota or private-browsing storage errors
  }
}

export function loadDemoList<T>(
  key: string,
  isValid: (item: unknown) => item is T
): T[] {
  const storage = getSessionStorage()
  if (!storage) return []
  try {
    const raw = storage.getItem(key)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      storage.removeItem(key)
      return []
    }
    return parsed.filter(isValid)
  } catch {
    try {
      storage.removeItem(key)
    } catch {
      // Ignore storage cleanup error
    }
    return []
  }
}

export function saveDemoList<T>(key: string, items: T[], maxItems = 50): void {
  const storage = getSessionStorage()
  if (!storage) return
  try {
    storage.setItem(key, JSON.stringify(items.slice(0, maxItems)))
  } catch {
    // Ignore quota or private-browsing storage errors
  }
}
