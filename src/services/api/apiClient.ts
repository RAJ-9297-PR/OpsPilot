/**
 * Shared API Client Helpers
 * ─────────────────────────────────────────────────────────────────────────────
 * Centralizes Vite proxy base URLs, error parsing, and read-server fallback
 * handling so individual API modules never duplicate transport logic.
 */

export const N8N_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/n8n'
export const DATA_BASE_URL = import.meta.env.VITE_DATA_API_BASE_URL || '/api/data'
export const USE_DEMO_DATA = import.meta.env.VITE_USE_DEMO_DATA === 'true'

/**
 * Detect SPA static-host HTML fallback responses (e.g. Netlify `/* -> /index.html` 200)
 * so they are never mistaken for live API / health responses.
 */
export function isHtmlFallbackResponse(res: Response, bodyText?: string): boolean {
  const ct = res.headers.get('content-type')?.toLowerCase() ?? ''
  if (ct.includes('text/html')) return true
  if (!bodyText) return false
  const trimmed = bodyText.trimStart().toLowerCase()
  return trimmed.startsWith('<!doctype') || trimmed.startsWith('<html')
}

/**
 * Fetch rows from the local read-server (`GET /api/data/<route>`).
 * Falls back cleanly to provided demo fixtures when demo mode is active or
 * the read-server is unreachable, always marking `isDemo`.
 */
export async function fetchTableRows<T>(
  route: string,
  demoFallback: T[],
  mapRow?: (row: T) => T
): Promise<{ data: T[]; isDemo: boolean }> {
  if (USE_DEMO_DATA) {
    return { data: mapRow ? demoFallback.map(mapRow) : demoFallback, isDemo: true }
  }

  try {
    const res = await fetch(`${DATA_BASE_URL}/${route}`, {
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) {
      throw new Error(`Read server returned HTTP ${res.status}`)
    }
    if (isHtmlFallbackResponse(res)) {
      throw new Error('Received HTML SPA fallback instead of JSON from read server')
    }
    const json = (await res.json()) as { data?: T[] }
    const raw = Array.isArray(json.data) ? json.data : []
    const data = mapRow ? raw.map(mapRow) : raw
    return { data, isDemo: false }
  } catch (err) {
    console.warn(`[apiClient] Read server unavailable for /${route}, using demo data:`, err)
    return { data: mapRow ? demoFallback.map(mapRow) : demoFallback, isDemo: true }
  }
}

/**
 * Send a JSON mutation to an n8n webhook via Vite proxy and parse error bodies
 * consistently without ever falling back to fake success.
 */
export async function sendWebhookJson<TResponse>(
  path: string,
  method: 'POST' | 'PATCH',
  payload: unknown,
  timeoutMs = 20000
): Promise<TResponse> {
  const res = await fetch(`${N8N_BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  })

  const rawText = await res.text()
  if (isHtmlFallbackResponse(res, rawText)) {
    throw new Error('Backend webhook endpoint unavailable (received HTML SPA fallback)')
  }
  let parsed: Record<string, unknown> | null = null
  try {
    parsed = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null
  } catch {
    parsed = null
  }

  if (!res.ok) {
    const errMsg =
      (parsed?.message as string | undefined) ||
      (parsed?.error as string | undefined) ||
      (parsed?.error_code as string | undefined) ||
      `Request failed (${res.status}): ${rawText.slice(0, 180)}`
    throw new Error(errMsg)
  }

  return (parsed ?? {}) as TResponse
}
