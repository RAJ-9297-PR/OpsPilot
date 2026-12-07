import { fetchTableRows, sendWebhookJson, USE_DEMO_DATA } from './apiClient'
import { DEMO_REPLENISHMENT_STORE_KEY, loadDemoMap, saveDemoMap } from './demoSessionStore'
import type { BackendReplenishmentRequest, ReplenishmentStatusValue } from '@/types'

export const ALLOWED_REPLENISHMENT_STATUSES: ReplenishmentStatusValue[] = [
  'CREATED',
  'IN_PROGRESS',
  'ORDER_PLACED',
  'RECEIVED',
  'COMPLETED',
  'CANCELLED',
  'REJECTED',
]

export interface UpdateReplenishmentStatusInput {
  request_id: string
  request_status: ReplenishmentStatusValue
  update_reason: string
}

export interface UpdateReplenishmentStatusResponse {
  success: boolean
  request_id: string
  request_status: string
  updated_at: string
  message: string
}

// Session-scoped demo overrides so status updates persist across reloads in Demo Mode
const demoRequestOverrides = loadDemoMap<Partial<BackendReplenishmentRequest>>(DEMO_REPLENISHMENT_STORE_KEY)

/** Fetch live replenishment requests from n8n Data Table via read-server. */
export async function fetchReplenishmentRequests(): Promise<{
  data: BackendReplenishmentRequest[]
  isDemo: boolean
}> {
  return fetchTableRows('replenishment-requests', DEMO_REPLENISHMENT_ROWS, row => {
    const override = USE_DEMO_DATA ? demoRequestOverrides.get(row.request_id) : undefined
    return override ? { ...row, ...override } : row
  })
}

/**
 * Update a replenishment request status via n8n webhook:
 * PATCH /api/n8n/webhook/replenishment-requests/status
 */
export async function updateReplenishmentStatus(
  input: UpdateReplenishmentStatusInput
): Promise<UpdateReplenishmentStatusResponse> {
  if (USE_DEMO_DATA) {
    await new Promise(r => setTimeout(r, 500))
    const now = new Date().toISOString()
    demoRequestOverrides.set(input.request_id, {
      request_status: input.request_status,
      update_reason: input.update_reason,
      updated_at: now,
      updatedAt: now,
    })
    saveDemoMap(DEMO_REPLENISHMENT_STORE_KEY, demoRequestOverrides)
    return {
      success: true,
      request_id: input.request_id,
      request_status: input.request_status,
      updated_at: now,
      message: 'Simulated demo replenishment status update',
    }
  }

  return sendWebhookJson<UpdateReplenishmentStatusResponse>(
    '/webhook/replenishment-requests/status',
    'PATCH',
    input
  )
}

export const DEMO_REPLENISHMENT_ROWS: BackendReplenishmentRequest[] = [
  {
    id: 19,
    request_id: 'REQ-384',
    case_id: 'CASE-1795944552241',
    bottleneck: 'inventory',
    shortage_percent: 12,
    recommended_action: 'Increase inventory levels to address shortage and stabilize processing time',
    priority: 'Normal',
    approval_status: 'APPROVED',
    request_status: 'ORDER_PLACED',
    created_at: '2026-11-29T09:29:30.663Z',
    updated_at: '2026-11-29T09:29:30.746Z',
    createdAt: '2026-11-29 09:29:30.727',
    updatedAt: '2026-11-29 09:29:30.813',
    update_reason: 'Mock replenishment order created successfully',
  },
]
