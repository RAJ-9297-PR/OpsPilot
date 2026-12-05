/**
 * Decisions & Replenishment API Service
 * ─────────────────────────────────────────────────────────────────────────────
 * Reads operational decisions and replenishment requests from the local
 * SQLite read-server via the Vite proxy (/api/data → http://localhost:3002).
 *
 * Falls back to demo data when VITE_USE_DEMO_DATA=true or when the read
 * server is not running (shows a clear banner, never silently succeeds).
 *
 * Approve / Reject actions resume n8n Wait node executions via the n8n
 * production webhook path.
 */

import type { BackendDecision } from '@/types'
import { fetchTableRows, N8N_BASE_URL } from './apiClient'
export { fetchReplenishmentRequests } from './replenishmentApi'

// ─── Decisions ──────────────────────────────────────────────────────────────

export async function fetchDecisions(): Promise<{ data: BackendDecision[]; isDemo: boolean }> {
  return fetchTableRows('decisions', DEMO_DECISIONS, row => ({
    ...row,
    Execution_status: row.Execution_status ?? row.Execution_statud,
  }))
}

// ─── Approval Actions ───────────────────────────────────────────────────────
// n8n Wait nodes with default GET webhook resume URLs include a signed
// `?signature=...` token and read `$json.query?.approval`.

function buildWaitResumeUrl(
  executionId: string,
  extraParams: Record<string, string>,
  resumeUrl?: string | null
): string {
  let path = `/webhook-waiting/${encodeURIComponent(executionId)}`
  const params = new URLSearchParams()

  if (resumeUrl) {
    try {
      const parsed = new URL(resumeUrl)
      path = parsed.pathname
      parsed.searchParams.forEach((v, k) => params.set(k, v))
    } catch {
      // Fall back to executionId path
    }
  }

  for (const [k, v] of Object.entries(extraParams)) {
    params.set(k, v)
  }

  return `${N8N_BASE_URL}${path}?${params.toString()}`
}

export async function approveDecision(
  executionId: string,
  caseId: string,
  resumeUrl?: string | null
): Promise<void> {
  const url = buildWaitResumeUrl(
    executionId,
    { approval: 'approved', case_id: caseId, approved_by: 'OpsPilot UI' },
    resumeUrl
  )
  const res = await fetch(url, {
    method: 'GET',
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Approval failed (${res.status}): ${text.slice(0, 200)}`)
  }
}

export async function rejectDecision(
  executionId: string,
  caseId: string,
  reason: string,
  resumeUrl?: string | null
): Promise<void> {
  const url = buildWaitResumeUrl(
    executionId,
    { approval: 'rejected', case_id: caseId, rejected_by: 'OpsPilot UI', reason },
    resumeUrl
  )
  const res = await fetch(url, {
    method: 'GET',
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Rejection failed (${res.status}): ${text.slice(0, 200)}`)
  }
}

// ─── Demo fixtures (derived from actual DB column names) ───────────────────

const DEMO_DECISIONS: BackendDecision[] = [
  {
    id: 43, case_id: 'CASE-1795944552241', Bottleneck: 'inventory', severity: 'Medium',
    Root_cause: 'inventory_shortage_percent:12% exceeds normal threshold',
    Business_impact: '12% inventory shortage causing processing time increase and customer complaints',
    recommended_action: 'Increase inventory levels to address shortage and stabilize processing time',
    Confidence: 0.85, risk_level: 'Low', action_risk: 'Low',
    Approval_status: 'APPROVED', Execution_statud: 'ACTION_CREATED',
    executed_at: '2026-11-29T09:29:30.820Z', createdAt: '2026-11-29T09:29:30.861Z',
    updatedAt: '2026-11-29T09:29:30.861Z', Execution_id: '384',
    action_type: 'REPLENISHMENT_REQUEST', action_id: 'REQ-384', action_status: 'ORDER_PLACED',
  },
  {
    id: 42, case_id: 'CASE-1792762811804', Bottleneck: 'inventory_shortage', severity: 'Low',
    Root_cause: 'inventory_shortage_percent:2',
    Business_impact: '2% inventory shortage may cause delayed order fulfillment',
    recommended_action: 'Review inventory levels and implement real-time inventory tracking',
    Confidence: 0.85, risk_level: 'Low', action_risk: 'Low',
    Approval_status: 'NOT_REQUIRED', Execution_statud: 'ACTION_CREATED',
    executed_at: '2026-10-30T05:00:00.000Z', createdAt: '2026-10-30T05:00:00.000Z',
    updatedAt: '2026-10-30T05:00:00.000Z', Execution_id: '350',
    action_type: undefined, action_id: undefined, action_status: undefined,
  },
]

const DEMO_REPLENISHMENT: BackendReplenishmentRequest[] = [
  {
    id: 19, request_id: 'REQ-384', case_id: 'CASE-1795944552241', bottleneck: 'inventory',
    shortage_percent: 12,
    recommended_action: 'Increase inventory levels to address shortage and stabilize processing time',
    priority: 'Normal', approval_status: 'APPROVED', request_status: 'ORDER_PLACED',
    created_at: '2026-11-29T09:29:30.663Z', updated_at: '2026-11-29T09:29:30.746Z',
    createdAt: '2026-11-29 09:29:30.727', updatedAt: '2026-11-29 09:29:30.813',
    update_reason: 'Mock replenishment order created successfully',
  },
]

