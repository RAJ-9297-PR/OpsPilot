/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  OPERATIONS API SERVICE                                          ║
 * ║  ─────────────────────────────────────────────────────────────── ║
 * ║  Connects the OpsPilot frontend to the n8n operations webhook.   ║
 * ║  Routes through the Vite proxy (/api/n8n) to prevent CORS blocks.║
 * ║  Preserves demo fallback when VITE_USE_DEMO_DATA=true.           ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import type { OperationAnalysisFormInput, BackendOperationDecision } from '@/types'
import { isHtmlFallbackResponse } from './apiClient'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/n8n'
const USE_DEMO_DATA = import.meta.env.VITE_USE_DEMO_DATA === 'true'
const WEBHOOK_PATH = import.meta.env.VITE_OPERATIONS_WEBHOOK_PATH || '/webhook/operations'

/**
 * Submit operational metrics to n8n operations webhook for KPI calculation,
 * Ollama AI bottleneck diagnosis, and governance risk scoring.
 */
export async function submitOperationAnalysis(
  input: OperationAnalysisFormInput
): Promise<BackendOperationDecision> {
  // If demo mode is explicitly enabled, return simulated decision
  if (USE_DEMO_DATA) {
    return simulateDemoDecision(input)
  }

  const endpoint = `${BASE_URL}${WEBHOOK_PATH}`

  // Payload structure required by n8n "code for kpi and calc." node
  const payload = {
    orders_today: Number(input.orders_today),
    orders_yesterday: Number(input.orders_yesterday),
    avg_processing_time: Number(input.avg_processing_time),
    normal_processing_time: Number(input.normal_processing_time),
    inventory_shortage_percent: Number(input.inventory_shortage_percent),
    staff_availability_percent: Number(input.staff_availability_percent),
    customer_complaints_change_percent: Number(input.customer_complaints_change_percent),
    // Additional contextual fields
    operation_title: input.operationTitle || undefined,
    notes: input.notes || undefined,
    requested_by: input.requestedBy || undefined,
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    const rawText = await response.text()

    if (isHtmlFallbackResponse(response, rawText)) {
      throw new Error(
        'Backend webhook endpoint is not connected in this hosted preview environment.'
      )
    }

    if (!response.ok) {
      let parsedError: string | null = null
      try {
        const errorJson = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null
        parsedError =
          (errorJson?.message as string | undefined) ||
          (errorJson?.error as string | undefined) ||
          (errorJson?.error_code as string | undefined) ||
          null
      } catch {
        // Not JSON
      }

      const detail = rawText.trim() ? `: ${rawText.trim().slice(0, 150)}` : ' (empty response body)'
      throw new Error(
        parsedError ||
          `Backend request failed with HTTP ${response.status} (${response.statusText || 'Error'})${detail}`
      )
    }

    if (!rawText.trim()) {
      throw new Error(
        'n8n returned an empty response body. Verify that Ollama (127.0.0.1:11434) and the operations webhook workflow are running.'
      )
    }

    let data: Record<string, unknown>
    try {
      data = JSON.parse(rawText) as Record<string, unknown>
    } catch {
      throw new Error(
        `Backend returned a non-JSON response: ${rawText.trim().slice(0, 120)}`
      )
    }
    return normalizeOperationDecision(data)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown communication error'
    // Log for debugging in development
    console.error('[OperationsApi] Submission error:', err)
    throw new Error(message)
  }
}

/**
 * Normalize live n8n responses (which may return PascalCase Data Table columns
 * like `Bottleneck`, `Root_cause`, `Confidence` (0..1), `Execution_statud` OR
 * snake_case intermediate payloads) into the unified BackendOperationDecision shape.
 */
function normalizeOperationDecision(raw: Record<string, unknown>): BackendOperationDecision {
  const approvalStatus = String(raw.approval_status ?? raw.Approval_status ?? 'NOT_REQUIRED')
  const executionStatus = String(
    raw.execution_status ?? raw.Execution_status ?? raw.Execution_statud ?? 'RECORDED'
  )
  const rawConf = Number(raw.confidence ?? raw.Confidence ?? 0)
  const confidence = rawConf > 0 && rawConf <= 1 ? Math.round(rawConf * 1000) / 10 : rawConf
  const riskLevel = String(raw.risk_level ?? raw.severity ?? 'Low')
  const actionRisk = String(raw.action_risk ?? 'Low')
  const existingGov = raw.governance as BackendOperationDecision['governance'] | undefined
  const humanApprovalRequired =
    existingGov?.human_approval_required ?? approvalStatus === 'AWAITING_APPROVAL'

  return {
    case_id: String(raw.case_id ?? ''),
    execution_id: String(raw.execution_id ?? raw.Execution_id ?? ''),
    workflow_id: raw.workflow_id ? String(raw.workflow_id) : undefined,
    resume_url: raw.resume_url ? String(raw.resume_url) : undefined,
    bottleneck: String(raw.bottleneck ?? raw.Bottleneck ?? 'Unknown bottleneck'),
    severity: (raw.severity as BackendOperationDecision['severity']) ?? 'Medium',
    root_cause: String(raw.root_cause ?? raw.Root_cause ?? 'Not provided'),
    business_impact: String(raw.business_impact ?? raw.Business_impact ?? 'Not provided'),
    recommended_action: String(raw.recommended_action ?? 'No recommendation returned'),
    confidence,
    risk_level: riskLevel,
    action_risk: actionRisk,
    approval_status: approvalStatus,
    execution_status: executionStatus,
    action_type: raw.action_type ? String(raw.action_type) : undefined,
    action_id: raw.action_id ? String(raw.action_id) : undefined,
    action_status: raw.action_status ? String(raw.action_status) : undefined,
    executed_at: raw.executed_at ? String(raw.executed_at) : null,
    created_at: String(raw.created_at ?? raw.createdAt ?? new Date().toISOString()),
    updated_at: String(raw.updated_at ?? raw.updatedAt ?? new Date().toISOString()),
    isDemoData: false,
    governance: existingGov ?? {
      risk_level: riskLevel,
      action_risk: actionRisk,
      execution_mode: humanApprovalRequired ? 'HUMAN_APPROVAL' : 'AUTO',
      human_approval_required: humanApprovalRequired,
    },
  }
}

/**
 * Fallback simulator when VITE_USE_DEMO_DATA=true.
 */
async function simulateDemoDecision(
  input: OperationAnalysisFormInput
): Promise<BackendOperationDecision> {
  await new Promise(r => setTimeout(r, 1200))

  const isShortage = input.inventory_shortage_percent > 10
  const isHighProcessing = input.avg_processing_time > input.normal_processing_time * 1.2
  const timestamp = new Date().toISOString()
  const caseId = `CASE-SIM-${Date.now()}`

  return {
    case_id: caseId,
    execution_id: 'sim-exec-001',
    workflow_id: 'sim-w8SlKs3vqN6A4SpL',
    bottleneck: isShortage
      ? 'Hydraulic fluid replenishment backlog in Sector 4'
      : isHighProcessing
      ? 'Fulfillment pick-pack latency exceeding threshold'
      : 'Normal operational variance',
    severity: isShortage ? 'High' : 'Medium',
    root_cause: isShortage
      ? 'Supplier lead time lengthened from 48h to 96h without inventory reorder point adjustment'
      : 'Peak shift staffing deficit leading to station buffering',
    business_impact: isShortage
      ? 'Estimated $12,400 daily loss in delayed order shipments across Line 2'
      : 'SLA breach risk elevated by 14%',
    recommended_action: isShortage
      ? 'Order replacement Grade 46 hydraulic fluid immediately'
      : 'Reallocate 2 pickers from sorting bay to packaging',
    confidence: 93.4,
    risk_level: isShortage ? 'HIGH' : 'MEDIUM',
    action_risk: isShortage ? 'High' : 'Low',
    approval_status: isShortage ? 'AWAITING_APPROVAL' : 'NOT_REQUIRED',
    execution_status: isShortage ? 'ACTION_CREATED' : 'MONITORING',
    action_type: isShortage ? 'REPLENISHMENT_REQUEST' : undefined,
    action_id: isShortage ? `REQ-${Date.now()}` : undefined,
    action_status: isShortage ? 'ORDER_PLACED' : 'NOT_REQUIRED',
    executed_at: timestamp,
    created_at: timestamp,
    updated_at: timestamp,
    isDemoData: true,
    governance: {
      risk_level: isShortage ? 'HIGH' : 'MEDIUM',
      action_risk: isShortage ? 'High' : 'Low',
      execution_mode: isShortage ? 'HUMAN_APPROVAL' : 'AUTO',
      human_approval_required: isShortage,
    },
  }
}

