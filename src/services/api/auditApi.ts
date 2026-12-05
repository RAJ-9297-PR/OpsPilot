import { fetchTableRows } from './apiClient'
import type { BackendAuditEntry } from '@/types'

/** Fetch immutable operational audit log entries via read-server. */
export async function fetchAuditLog(): Promise<{
  data: BackendAuditEntry[]
  isDemo: boolean
}> {
  return fetchTableRows('audit-log', DEMO_AUDIT_ENTRIES)
}

const DEMO_AUDIT_ENTRIES: BackendAuditEntry[] = [
  {
    id: 49,
    audit_id: 'AUD-398-1796504013927',
    case_id: 'CASE-1796504002936',
    execution_id: '398',
    event_type: 'EXECUTION',
    event_status: 'SUCCESS',
    description: 'Mock replenishment order created successfully',
    timestamp: '2026-12-05T20:53:33.913Z',
    createdAt: '2026-12-05 20:53:33.941',
    updatedAt: '2026-12-05 20:53:33.941',
  },
  {
    id: 48,
    audit_id: 'AUD-398-1796504013807',
    case_id: 'CASE-1796504002936',
    execution_id: '398',
    event_type: 'AI_DECISION',
    event_status: 'SUCCESS',
    description: 'AI identified inventory as the operational bottleneck with Medium severity',
    timestamp: '2026-12-05T20:53:33.807Z',
    createdAt: '2026-12-05 20:53:33.825',
    updatedAt: '2026-12-05 20:53:33.825',
  },
]
