import { DATA_BASE_URL, N8N_BASE_URL } from './apiClient'
import type { ServiceHealthItem } from '@/types'

/**
 * Check liveness of local backend dependencies (read-only health probes).
 * Never exposes credentials or sensitive tokens.
 */
export async function checkPlatformHealth(): Promise<ServiceHealthItem[]> {
  const probes: Array<{ name: string; url: string; endpoint: string }> = [
    {
      name: 'n8n Workflow Engine',
      url: `${N8N_BASE_URL}/healthz`,
      endpoint: `${N8N_BASE_URL}/healthz`,
    },
    {
      name: 'SQLite Data Read Bridge',
      url: `${DATA_BASE_URL}/health`,
      endpoint: `${DATA_BASE_URL}/health`,
    },
  ]

  return Promise.all(
    probes.map(async (p): Promise<ServiceHealthItem> => {
      try {
        const res = await fetch(p.url, { signal: AbortSignal.timeout(4000) })
        if (!res.ok) {
          return {
            name: p.name,
            endpoint: p.endpoint,
            status: 'offline',
            detail: `HTTP ${res.status}`,
          }
        }
        const text = await res.text()
        return {
          name: p.name,
          endpoint: p.endpoint,
          status: 'online',
          detail: text.slice(0, 80) || 'OK',
        }
      } catch (err) {
        return {
          name: p.name,
          endpoint: p.endpoint,
          status: 'offline',
          detail: err instanceof Error ? err.message : 'Unreachable',
        }
      }
    })
  )
}
