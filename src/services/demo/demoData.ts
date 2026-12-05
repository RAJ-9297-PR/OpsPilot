/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  DEMO DATA SERVICE                                               ║
 * ║  ─────────────────────────────────────────────────────────────── ║
 * ║  All data in this file is SIMULATED for UI development only.     ║
 * ║  It does NOT reflect live operational data or real decisions.    ║
 * ║  Replace these stubs with real n8n webhook responses when URLs   ║
 * ║  and response schemas are provided.                              ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import type {
  KpiMetric,
  OperationalSummary,
  ChartDataPoint,
  AnalysisResult,
  Decision,
  ReplenishmentRequest,
  OutcomeRecord,
  AuditEntry,
} from '@/types'

// ─── Simulated network delay ──────────────────────────────────────────────────
const delay = (ms = 800) => new Promise(resolve => setTimeout(resolve, ms))

// ─── Executive Overview ───────────────────────────────────────────────────────
export async function fetchKpiMetrics(): Promise<KpiMetric[]> {
  await delay()
  return [
    {
      id: 'ops-total',
      label: 'Total Operations',
      value: 1_284,
      trend: 'up',
      trendValue: '+12%',
      description: 'Operations processed this month',
    },
    {
      id: 'pending-approvals',
      label: 'Pending Approvals',
      value: 23,
      trend: 'up',
      trendValue: '+3',
      description: 'Awaiting governance review',
    },
    {
      id: 'success-rate',
      label: 'Success Rate',
      value: 94.7,
      unit: '%',
      trend: 'up',
      trendValue: '+1.2%',
      description: 'Operations completed successfully',
    },
    {
      id: 'avg-resolution',
      label: 'Avg Resolution',
      value: 2.4,
      unit: 'hrs',
      trend: 'down',
      trendValue: '-0.3 hrs',
      description: 'Average time to resolution',
    },
    {
      id: 'critical-alerts',
      label: 'Critical Alerts',
      value: 4,
      trend: 'down',
      trendValue: '-2',
      description: 'Active critical-level issues',
    },
    {
      id: 'replenishment',
      label: 'Replenishment Items',
      value: 17,
      trend: 'stable',
      trendValue: '0',
      description: 'Items below reorder threshold',
    },
  ]
}

export async function fetchOperationalSummary(): Promise<OperationalSummary> {
  await delay(400)
  return {
    totalOperations: 1_284,
    pendingApprovals: 23,
    completedToday: 47,
    avgResolutionHours: 2.4,
    successRate: 94.7,
    criticalAlerts: 4,
  }
}

export async function fetchOperationsTimeline(): Promise<ChartDataPoint[]> {
  await delay(600)
  return [
    { label: 'Mon', value: 42, secondary: 38 },
    { label: 'Tue', value: 58, secondary: 55 },
    { label: 'Wed', value: 51, secondary: 49 },
    { label: 'Thu', value: 67, secondary: 62 },
    { label: 'Fri', value: 73, secondary: 69 },
    { label: 'Sat', value: 29, secondary: 27 },
    { label: 'Sun', value: 35, secondary: 32 },
  ]
}

export async function fetchRiskDistribution(): Promise<ChartDataPoint[]> {
  await delay(500)
  return [
    { label: 'Low',      value: 58 },
    { label: 'Medium',   value: 28 },
    { label: 'High',     value: 11 },
    { label: 'Critical', value: 3  },
  ]
}

export async function fetchOutcomeTrend(): Promise<ChartDataPoint[]> {
  await delay(600)
  return [
    { label: 'Week 1', value: 91.2, secondary: 3.1 },
    { label: 'Week 2', value: 92.8, secondary: 2.8 },
    { label: 'Week 3', value: 90.5, secondary: 4.2 },
    { label: 'Week 4', value: 94.7, secondary: 2.4 },
  ]
}

// ─── Decisions ────────────────────────────────────────────────────────────────
export async function fetchDecisions(): Promise<Decision[]> {
  await delay()
  return [
    {
      id: 'dec-001',
      title: 'Emergency cooling system shutdown — Plant B',
      operationType: 'Maintenance',
      status: 'awaiting_approval',
      riskLevel: 'high',
      submittedBy: 'E. Torres',
      submittedAt: '2026-10-27T07:42:00Z',
      notes: 'Coolant pressure dropped 18% below threshold. Requires Level-2 approval.',
      isDemoData: true,
    },
    {
      id: 'dec-002',
      title: 'Inventory reorder — Hydraulic fluid (Grade 46)',
      operationType: 'Replenishment',
      status: 'approved',
      riskLevel: 'medium',
      submittedBy: 'S. Patel',
      submittedAt: '2026-10-26T14:15:00Z',
      reviewedBy: 'R. Chen',
      reviewedAt: '2026-10-26T16:30:00Z',
      isDemoData: true,
    },
    {
      id: 'dec-003',
      title: 'Shift schedule override — Q4 production surge',
      operationType: 'Scheduling',
      status: 'completed',
      riskLevel: 'low',
      submittedBy: 'M. Okafor',
      submittedAt: '2026-10-25T09:00:00Z',
      reviewedBy: 'R. Chen',
      reviewedAt: '2026-10-25T11:45:00Z',
      isDemoData: true,
    },
    {
      id: 'dec-004',
      title: 'Network segment isolation — SCADA zone',
      operationType: 'Security',
      status: 'awaiting_approval',
      riskLevel: 'critical',
      submittedBy: 'A. Kim',
      submittedAt: '2026-10-27T10:05:00Z',
      notes: 'Potential lateral movement detected. Requires CISO sign-off.',
      isDemoData: true,
    },
    {
      id: 'dec-005',
      title: 'Software patch deployment — PLC firmware v3.2.1',
      operationType: 'IT/OT',
      status: 'pending',
      riskLevel: 'medium',
      submittedBy: 'B. Singh',
      submittedAt: '2026-10-27T11:22:00Z',
      isDemoData: true,
    },
    {
      id: 'dec-006',
      title: 'Waste disposal route change — Sector 7',
      operationType: 'Logistics',
      status: 'rejected',
      riskLevel: 'low',
      submittedBy: 'L. Vasquez',
      submittedAt: '2026-10-24T08:30:00Z',
      reviewedBy: 'R. Chen',
      reviewedAt: '2026-10-24T13:00:00Z',
      notes: 'Route does not meet updated compliance requirements.',
      isDemoData: true,
    },
  ]
}

// ─── Replenishment ────────────────────────────────────────────────────────────
export async function fetchReplenishmentRequests(): Promise<ReplenishmentRequest[]> {
  await delay()
  return [
    {
      id: 'rep-001',
      itemName: 'Hydraulic Fluid — Grade 46',
      category: 'Fluids & Lubricants',
      currentStock: 12,
      reorderPoint: 50,
      requestedQty: 200,
      supplier: 'Allied Industrial Supply',
      estimatedCost: 4_400,
      urgency: 'high',
      status: 'approved',
      createdAt: '2026-10-26T14:15:00Z',
      isDemoData: true,
    },
    {
      id: 'rep-002',
      itemName: 'Safety Gloves — Class 2 (L)',
      category: 'PPE',
      currentStock: 30,
      reorderPoint: 100,
      requestedQty: 500,
      supplier: 'Protective Gear Co.',
      estimatedCost: 1_250,
      urgency: 'medium',
      status: 'pending',
      createdAt: '2026-10-27T08:00:00Z',
      isDemoData: true,
    },
    {
      id: 'rep-003',
      itemName: 'Filter Cartridges — HEPA 12"',
      category: 'Filtration',
      currentStock: 5,
      reorderPoint: 20,
      requestedQty: 80,
      supplier: 'CleanAir Systems',
      estimatedCost: 6_800,
      urgency: 'critical',
      status: 'awaiting_approval',
      createdAt: '2026-10-27T09:30:00Z',
      isDemoData: true,
    },
    {
      id: 'rep-004',
      itemName: 'Network Patch Cables — Cat6A',
      category: 'IT Infrastructure',
      currentStock: 45,
      reorderPoint: 60,
      requestedQty: 150,
      supplier: 'TechNet Supplies',
      estimatedCost: 890,
      urgency: 'low',
      status: 'pending',
      createdAt: '2026-10-27T10:45:00Z',
      isDemoData: true,
    },
    {
      id: 'rep-005',
      itemName: 'Coolant Concentrate — Industrial',
      category: 'Fluids & Lubricants',
      currentStock: 8,
      reorderPoint: 40,
      requestedQty: 120,
      supplier: 'Allied Industrial Supply',
      estimatedCost: 3_200,
      urgency: 'high',
      status: 'pending',
      createdAt: '2026-10-27T07:15:00Z',
      isDemoData: true,
    },
  ]
}

// ─── Outcome Monitoring ───────────────────────────────────────────────────────
export async function fetchOutcomeRecords(): Promise<OutcomeRecord[]> {
  await delay()
  return [
    {
      id: 'out-001',
      operationTitle: 'Pump seal replacement — Line 3',
      completedAt: '2026-10-27T06:00:00Z',
      plannedDuration: '4h',
      actualDuration: '3h 45m',
      outcome: 'success',
      variance: -6.25,
      notes: 'Completed ahead of schedule. No secondary issues.',
      isDemoData: true,
    },
    {
      id: 'out-002',
      operationTitle: 'Network infrastructure upgrade',
      completedAt: '2026-10-26T22:30:00Z',
      plannedDuration: '6h',
      actualDuration: '8h 10m',
      outcome: 'partial',
      variance: 36.1,
      notes: 'Core migration complete. Secondary VLAN config deferred to next window.',
      isDemoData: true,
    },
    {
      id: 'out-003',
      operationTitle: 'Q4 inventory audit — Warehouse A',
      completedAt: '2026-10-26T17:00:00Z',
      plannedDuration: '8h',
      actualDuration: '7h 30m',
      outcome: 'success',
      variance: -6.25,
      notes: 'All 2,847 SKUs counted. 3 discrepancies logged for investigation.',
      isDemoData: true,
    },
    {
      id: 'out-004',
      operationTitle: 'Emergency power failover test',
      completedAt: '2026-10-25T14:00:00Z',
      plannedDuration: '2h',
      actualDuration: '2h 55m',
      outcome: 'partial',
      variance: 47.5,
      notes: 'Generator 2 failed to start on first attempt. RCA opened.',
      isDemoData: true,
    },
  ]
}

// ─── Audit Trail ──────────────────────────────────────────────────────────────
export async function fetchAuditEntries(): Promise<AuditEntry[]> {
  await delay()
  return [
    {
      id: 'aud-001',
      timestamp: '2026-10-27T11:05:00Z',
      actor: 'A. Kim',
      action: 'SUBMITTED',
      resource: 'Decision',
      resourceId: 'dec-004',
      details: 'Submitted network isolation request for SCADA zone.',
      ipAddress: '10.0.4.22',
      isDemoData: true,
    },
    {
      id: 'aud-002',
      timestamp: '2026-10-27T10:30:00Z',
      actor: 'system@opspilot',
      action: 'AUTO_FLAGGED',
      resource: 'ReplenishmentRequest',
      resourceId: 'rep-003',
      details: 'Stock level fell below reorder threshold. Auto-request created.',
      isDemoData: true,
    },
    {
      id: 'aud-003',
      timestamp: '2026-10-26T16:30:00Z',
      actor: 'R. Chen',
      action: 'APPROVED',
      resource: 'Decision',
      resourceId: 'dec-002',
      details: 'Approved hydraulic fluid reorder. PO will be issued.',
      ipAddress: '10.0.1.5',
      isDemoData: true,
    },
    {
      id: 'aud-004',
      timestamp: '2026-10-26T14:15:00Z',
      actor: 'S. Patel',
      action: 'SUBMITTED',
      resource: 'Decision',
      resourceId: 'dec-002',
      details: 'Submitted inventory reorder request.',
      ipAddress: '10.0.3.14',
      isDemoData: true,
    },
    {
      id: 'aud-005',
      timestamp: '2026-10-25T11:45:00Z',
      actor: 'R. Chen',
      action: 'APPROVED',
      resource: 'Decision',
      resourceId: 'dec-003',
      details: 'Approved Q4 scheduling override.',
      ipAddress: '10.0.1.5',
      isDemoData: true,
    },
    {
      id: 'aud-006',
      timestamp: '2026-10-24T13:00:00Z',
      actor: 'R. Chen',
      action: 'REJECTED',
      resource: 'Decision',
      resourceId: 'dec-006',
      details: 'Route does not comply with updated Reg. 2026-ENV-44.',
      ipAddress: '10.0.1.5',
      isDemoData: true,
    },
    {
      id: 'aud-007',
      timestamp: '2026-10-27T07:42:00Z',
      actor: 'E. Torres',
      action: 'SUBMITTED',
      resource: 'Decision',
      resourceId: 'dec-001',
      details: 'Emergency cooling shutdown submitted. Pressure: 82 PSI (threshold: 100 PSI).',
      ipAddress: '10.0.2.88',
      isDemoData: true,
    },
  ]
}

// ─── Analysis (stub — n8n webhook will replace) ───────────────────────────────
export async function submitAnalysis(_request: unknown): Promise<AnalysisResult> {
  await delay(2000) // simulate n8n processing time
  return {
    id: `result-${Date.now()}`,
    requestId: `req-${Date.now()}`,
    status: 'awaiting_approval',
    riskLevel: 'medium',
    summary:
      'The submitted operation has been evaluated against current operational parameters. ' +
      'No immediate blockers identified. Governance review is recommended before execution ' +
      'due to the medium impact on downstream systems.',
    recommendations: [
      {
        id: 'rec-1',
        action: 'Notify affected system owners before proceeding',
        rationale: 'Three dependent services share the same resource pool.',
        confidence: 87,
        requiresApproval: false,
      },
      {
        id: 'rec-2',
        action: 'Schedule execution during low-traffic window (02:00–04:00 UTC)',
        rationale: 'Reduces blast radius if rollback is needed.',
        confidence: 92,
        requiresApproval: false,
      },
      {
        id: 'rec-3',
        action: 'Obtain Level-2 approval prior to live execution',
        rationale: 'Estimated impact score exceeds auto-approve threshold (65 > 60).',
        confidence: 95,
        requiresApproval: true,
      },
    ],
    estimatedDuration: '2–3 hours',
    analysedAt: new Date().toISOString(),
    isDemoData: true,
  }
}
