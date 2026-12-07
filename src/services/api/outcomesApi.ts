import { fetchTableRows, sendWebhookJson, USE_DEMO_DATA } from './apiClient'
import { DEMO_OUTCOMES_STORE_KEY, loadDemoList, saveDemoList } from './demoSessionStore'
import type {
  BackendOutcomeRecord,
  OutcomeEvaluationInput,
  OutcomeEvaluationResponse,
} from '@/types'

function isValidOutcomeRecord(item: unknown): item is BackendOutcomeRecord {
  if (!item || typeof item !== 'object') return false
  const rec = item as Record<string, unknown>
  return (
    typeof rec.request_id === 'string' &&
    typeof rec.case_id === 'string' &&
    typeof rec.outcome === 'string'
  )
}

const demoAddedOutcomes: BackendOutcomeRecord[] = loadDemoList(
  DEMO_OUTCOMES_STORE_KEY,
  isValidOutcomeRecord
)

/** Fetch evaluated operational outcomes from n8n Data Table via read-server. */
export async function fetchOutcomes(): Promise<{
  data: BackendOutcomeRecord[]
  isDemo: boolean
}> {
  const res = await fetchTableRows('outcomes', DEMO_OUTCOMES)
  if (res.isDemo && demoAddedOutcomes.length > 0) {
    return { data: [...demoAddedOutcomes, ...res.data], isDemo: true }
  }
  return res
}

/**
 * Submit post-execution operational metrics to n8n for target evaluation and
 * automatic replenishment request closure:
 * POST /api/n8n/webhook/operations_outcome
 */
export async function submitOutcomeEvaluation(
  input: OutcomeEvaluationInput
): Promise<OutcomeEvaluationResponse> {
  if (USE_DEMO_DATA) {
    await new Promise(r => setTimeout(r, 600))
    const now = new Date().toISOString()
    const shortageImp = Number((input.before_metrics.shortage_percent - input.after_metrics.shortage_percent).toFixed(2))
    const timeImp = Number((input.before_metrics.processing_time - input.after_metrics.processing_time).toFixed(2))
    const complaintImp = Number((input.before_metrics.complaints_change_percent - input.after_metrics.complaints_change_percent).toFixed(2))
    const metCount = [
      input.after_metrics.shortage_percent <= 5,
      input.after_metrics.processing_time <= 6,
      input.after_metrics.complaints_change_percent <= 5,
    ].filter(Boolean).length
    const quality = metCount === 3 ? 'SUCCESS' : metCount > 0 ? 'PARTIAL_SUCCESS' : 'FAILED'

    demoAddedOutcomes.unshift({
      id: Date.now(),
      request_id: input.request_id,
      case_id: input.case_id,
      shortage_before: input.before_metrics.shortage_percent,
      shortage_after: input.after_metrics.shortage_percent,
      processing_time_before: input.before_metrics.processing_time,
      processing_time_after: input.after_metrics.processing_time,
      complaints_before: input.before_metrics.complaints_change_percent,
      complaints_after: input.after_metrics.complaints_change_percent,
      shortage_improvement: shortageImp,
      processing_time_improvement: timeImp,
      complaint_improvement: complaintImp,
      successful_metrics: metCount,
      total_metrics: 3,
      outcome: quality,
      outcome_quality: quality,
      evaluated_at: now,
      createdAt: now,
      updatedAt: now,
    })
    saveDemoList(DEMO_OUTCOMES_STORE_KEY, demoAddedOutcomes)

    return {
      request_id: input.request_id,
      request_status: 'COMPLETED',
      update_reason: 'Simulated demo outcome evaluation completed',
      updated_at: now,
      outcome: quality,
    }
  }

  return sendWebhookJson<OutcomeEvaluationResponse>(
    '/webhook/operations_outcome',
    'POST',
    input,
    30000
  )
}

export const DEMO_OUTCOMES: BackendOutcomeRecord[] = [
  {
    id: 16,
    request_id: 'REQ-200',
    case_id: 'CASE-1789466718361',
    shortage_before: 12,
    shortage_after: 4,
    processing_time_before: 7.8,
    processing_time_after: 5.6,
    complaints_before: 27,
    complaints_after: 8,
    shortage_improvement: 8,
    processing_time_improvement: 2.2,
    complaint_improvement: 19,
    outcome: 'SUCCESS',
    outcome_quality: 'SUCCESS',
    successful_metrics: 3,
    total_metrics: 3,
    evaluated_at: '2026-10-27T07:12:14.242Z',
    createdAt: '2026-10-27 07:12:14.340',
    updatedAt: '2026-10-27 07:12:14.340',
  },
]
