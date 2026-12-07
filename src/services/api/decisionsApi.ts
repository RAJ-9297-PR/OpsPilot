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
import { fetchTableRows, isHtmlFallbackResponse, N8N_BASE_URL, USE_DEMO_DATA } from './apiClient'
import { DEMO_DECISIONS_STORE_KEY, loadDemoMap, saveDemoMap } from './demoSessionStore'
export { fetchReplenishmentRequests } from './replenishmentApi'

// Session-scoped demo mutations so Approve/Reject persist across reloads in Demo Mode
const demoDecisionOverrides = loadDemoMap<Partial<BackendDecision>>(DEMO_DECISIONS_STORE_KEY)

// ─── Decisions ──────────────────────────────────────────────────────────────

export async function fetchDecisions(): Promise<{ data: BackendDecision[]; isDemo: boolean }> {
  return fetchTableRows('decisions', DEMO_DECISIONS, row => {
    const override = USE_DEMO_DATA ? demoDecisionOverrides.get(row.case_id) : undefined
    return {
      ...row,
      ...(override ?? {}),
      Execution_status: override?.Execution_status ?? row.Execution_status ?? row.Execution_statud,
    }
  })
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
  if (USE_DEMO_DATA) {
    await new Promise(r => setTimeout(r, 450))
    demoDecisionOverrides.set(caseId, {
      Approval_status: 'APPROVED',
      Execution_status: 'EXECUTED',
      updatedAt: new Date().toISOString(),
    })
    saveDemoMap(DEMO_DECISIONS_STORE_KEY, demoDecisionOverrides)
    return
  }

  const url = buildWaitResumeUrl(
    executionId,
    { approval: 'approved', case_id: caseId, approved_by: 'OpsPilot UI' },
    resumeUrl
  )
  const res = await fetch(url, {
    method: 'GET',
    signal: AbortSignal.timeout(15000),
  })
  const text = await res.text()
  if (isHtmlFallbackResponse(res, text)) {
    throw new Error('Approval failed: backend webhook unavailable (received HTML fallback)')
  }
  if (!res.ok) {
    throw new Error(`Approval failed (${res.status}): ${text.slice(0, 200)}`)
  }
}

export async function rejectDecision(
  executionId: string,
  caseId: string,
  reason: string,
  resumeUrl?: string | null
): Promise<void> {
  if (USE_DEMO_DATA) {
    await new Promise(r => setTimeout(r, 450))
    demoDecisionOverrides.set(caseId, {
      Approval_status: 'REJECTED',
      Execution_status: 'CANCELLED',
      updatedAt: new Date().toISOString(),
    })
    saveDemoMap(DEMO_DECISIONS_STORE_KEY, demoDecisionOverrides)
    return
  }

  const url = buildWaitResumeUrl(
    executionId,
    { approval: 'rejected', case_id: caseId, rejected_by: 'OpsPilot UI', reason },
    resumeUrl
  )
  const res = await fetch(url, {
    method: 'GET',
    signal: AbortSignal.timeout(15000),
  })
  const text = await res.text()
  if (isHtmlFallbackResponse(res, text)) {
    throw new Error('Rejection failed: backend webhook unavailable (received HTML fallback)')
  }
  if (!res.ok) {
    throw new Error(`Rejection failed (${res.status}): ${text.slice(0, 200)}`)
  }
}

// ─── Demo fixtures (derived from actual DB column names) ───────────────────

const DEMO_DECISIONS: BackendDecision[] = [
  {
    id: 45, case_id: 'CASE-1796601420815', Bottleneck: 'inventory', severity: 'High',
    Root_cause: 'inventory_shortage_percent:18.4% exceeds 10% threshold across Sector B SKUs',
    Business_impact: '18.4% stockout risk on high-velocity fulfillment lines',
    recommended_action: 'Trigger expedited replenishment order (450 units) from primary regional hub',
    Confidence: 0.91, risk_level: 'High', action_risk: 'Medium',
    Approval_status: 'AWAITING_APPROVAL', Execution_statud: 'WAITING_APPROVAL',
    executed_at: '', createdAt: '2026-12-07T08:15:12.000Z',
    updatedAt: '2026-12-07T08:15:12.000Z', Execution_id: '402',
    action_type: 'EXPEDITED_RESTOCK', action_id: undefined, action_status: undefined,
  },
  {
    id: 44, case_id: 'CASE-1796602190442', Bottleneck: 'processing_delay', severity: 'Critical',
    Root_cause: 'avg_processing_time:46m exceeds 30m SLA target (+53.3%) with 78% staff availability',
    Business_impact: 'Cycle time SLA breach impacting same-day dispatch cutoff',
    recommended_action: 'Reallocate 2 cross-trained operators from receiving bay to packing line B',
    Confidence: 0.88, risk_level: 'High', action_risk: 'High',
    Approval_status: 'AWAITING_APPROVAL', Execution_statud: 'WAITING_APPROVAL',
    executed_at: '', createdAt: '2026-12-07T07:42:05.000Z',
    updatedAt: '2026-12-07T07:42:05.000Z', Execution_id: '403',
    action_type: 'REALLOCATE_SHIFT_CREW', action_id: undefined, action_status: undefined,
  },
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

