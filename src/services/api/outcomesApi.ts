import { fetchTableRows, sendWebhookJson, USE_DEMO_DATA } from './apiClient'
import type {
  BackendOutcomeRecord,
  OutcomeEvaluationInput,
  OutcomeEvaluationResponse,
} from '@/types'

/** Fetch evaluated operational outcomes from n8n Data Table via read-server. */
export async function fetchOutcomes(): Promise<{
  data: BackendOutcomeRecord[]
  isDemo: boolean
}> {
  return fetchTableRows('outcomes', DEMO_OUTCOMES)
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
    return {
      request_id: input.request_id,
      request_status: 'COMPLETED',
      update_reason: 'Simulated demo outcome evaluation completed',
      updated_at: new Date().toISOString(),
      outcome: 'SUCCESS',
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
