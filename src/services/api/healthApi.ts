import { DATA_BASE_URL, isHtmlFallbackResponse, N8N_BASE_URL, USE_DEMO_DATA } from './apiClient'
import type { ServiceHealthItem } from '@/types'

/**
 * Check liveness of local backend dependencies (read-only health probes).
 * Never exposes credentials or sensitive tokens, and never treats HTML SPA
 * fallback pages (e.g. Netlify catch-all 200) as live backend responses.
 */
export async function checkPlatformHealth(): Promise<ServiceHealthItem[]> {
  const probes: Array<{
    name: string
    url: string
    endpoint: string
    unavailableStatus: 'not_connected' | 'offline'
  }> = [
    {
      name: 'n8n Workflow Engine',
      url: `${N8N_BASE_URL}/healthz`,
      endpoint: `${N8N_BASE_URL}/healthz`,
      unavailableStatus: 'not_connected',
    },
    {
      name: 'Ollama · qwen3:4b',
      url: 'http://127.0.0.1:11434/api/tags',
      endpoint: 'http://127.0.0.1:11434/api/tags',
      unavailableStatus: 'offline',
    },
    {
      name: 'SQLite Data Read Bridge',
      url: `${DATA_BASE_URL}/health`,
      endpoint: `${DATA_BASE_URL}/health`,
      unavailableStatus: 'not_connected',
    },
  ]

  if (USE_DEMO_DATA) {
    return probes.map(p => ({
      name: p.name,
      endpoint: p.endpoint,
      status: p.unavailableStatus,
      detail: 'Local automation services are not exposed in this hosted environment.',
    }))
  }

  return Promise.all(
    probes.map(async (p): Promise<ServiceHealthItem> => {
      try {
        const res = await fetch(p.url, { signal: AbortSignal.timeout(3500) })
        const text = await res.text()
        if (isHtmlFallbackResponse(res, text)) {
          return {
            name: p.name,
            endpoint: p.endpoint,
            status: p.unavailableStatus,
            detail: 'Local automation services are not exposed in this hosted environment.',
          }
        }
        if (!res.ok) {
          return {
            name: p.name,
            endpoint: p.endpoint,
            status: p.unavailableStatus === 'not_connected' ? 'offline' : p.unavailableStatus,
            detail: `HTTP ${res.status}`,
          }
        }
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
          status: p.unavailableStatus,
          detail: err instanceof Error ? err.message : 'Unreachable',
        }
      }
    })
  )
}
