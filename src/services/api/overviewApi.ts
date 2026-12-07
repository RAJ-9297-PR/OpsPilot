import { fetchDecisions } from './decisionsApi'
import { fetchReplenishmentRequests } from './replenishmentApi'
import { fetchOutcomes } from './outcomesApi'
import { fetchAuditLog } from './auditApi'
import {
  fetchKpiMetrics,
  fetchOperationsTimeline,
  fetchRiskDistribution,
  fetchOutcomeTrend,
} from '@/services/demo/demoData'
import type {
  KpiMetric,
  ChartDataPoint,
  BackendDecision,
  BackendOutcomeRecord,
  BackendReplenishmentRequest,
  BackendAuditEntry,
} from '@/types'

export interface ExecutiveOverviewData {
  metrics: KpiMetric[]
  timeline: ChartDataPoint[]
  riskDist: ChartDataPoint[]
  outcomeStats: ChartDataPoint[]
  recentDecisions: BackendDecision[]
  decisions: BackendDecision[]
  replenishments: BackendReplenishmentRequest[]
  outcomes: BackendOutcomeRecord[]
  isDemo: boolean
}

function toDayKey(raw?: string | null): string {
  if (!raw) return 'Unknown'
  const iso = raw.includes('T') ? raw : raw.replace(' ', 'T') + 'Z'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return 'Unknown'
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function buildLiveMetrics(
  decisions: BackendDecision[],
  replenishments: BackendReplenishmentRequest[],
  outcomes: BackendOutcomeRecord[],
  audits: BackendAuditEntry[]
): KpiMetric[] {
  const pending = decisions.filter(d => d.Approval_status === 'AWAITING_APPROVAL').length
  const activeRep = replenishments.filter(
    r => !['COMPLETED', 'CANCELLED', 'REJECTED'].includes(r.request_status)
  ).length

  const successOutcomes = outcomes.filter(
    o => o.outcome_quality === 'SUCCESS' || o.outcome === 'SUCCESS'
  ).length
  const successRate = outcomes.length
    ? Math.round((successOutcomes / outcomes.length) * 1000) / 10
    : 0

  const avgConf = decisions.length
    ? Math.round(
        (decisions.reduce((acc, d) => acc + (d.Confidence <= 1 ? d.Confidence * 100 : d.Confidence), 0) /
          decisions.length) *
          10
      ) / 10
    : 0

  return [
    {
      id: 'total-decisions',
      label: 'Total Decisions',
      value: decisions.length,
      trend: 'up',
      trendValue: `${decisions.filter(d => d.Approval_status === 'APPROVED').length} approved`,
      description: 'Live records in operations_decisions',
    },
    {
      id: 'pending-approvals',
      label: 'Pending Approvals',
      value: pending,
      trend: pending > 0 ? 'up' : 'stable',
      trendValue: pending > 0 ? 'Action needed' : 'Queue clear',
      description: 'Decisions paused at n8n Wait gate',
    },
    {
      id: 'active-replenishments',
      label: 'Active Replenishments',
      value: activeRep,
      trend: 'stable',
      trendValue: `${replenishments.length} total`,
      description: 'Open stock & procurement requests',
    },
    {
      id: 'outcome-success',
      label: 'Outcome Success Rate',
      value: successRate,
      unit: '%',
      trend: successRate >= 70 ? 'up' : 'down',
      trendValue: `${successOutcomes}/${outcomes.length} passed`,
      description: 'Evaluations meeting target thresholds',
    },
    {
      id: 'avg-confidence',
      label: 'Avg AI Confidence',
      value: avgConf,
      unit: '%',
      trend: avgConf >= 80 ? 'up' : 'stable',
      trendValue: 'Ollama qwen3:4b',
      description: 'Mean AI diagnostic confidence score',
    },
    {
      id: 'audit-events',
      label: 'Audit Events',
      value: audits.length,
      trend: 'up',
      trendValue: `${audits.filter(a => a.event_type === 'APPROVAL').length} approvals`,
      description: 'Immutable compliance log entries',
    },
  ]
}

function buildTimeline(
  decisions: BackendDecision[],
  replenishments: BackendReplenishmentRequest[]
): ChartDataPoint[] {
  const byDay = new Map<string, { sortTs: number; decisions: number; actions: number }>()

  for (const d of decisions) {
    const raw = d.createdAt || d.executed_at
    const label = toDayKey(raw)
    if (label === 'Unknown') continue
    const ts = new Date(raw.includes('T') ? raw : raw.replace(' ', 'T') + 'Z').getTime()
    const entry = byDay.get(label) ?? { sortTs: ts, decisions: 0, actions: 0 }
    entry.decisions += 1
    byDay.set(label, entry)
  }

  for (const r of replenishments) {
    const raw = r.created_at || r.createdAt
    const label = toDayKey(raw)
    if (label === 'Unknown') continue
    const ts = new Date(raw.includes('T') ? raw : raw.replace(' ', 'T') + 'Z').getTime()
    const entry = byDay.get(label) ?? { sortTs: ts, decisions: 0, actions: 0 }
    entry.actions += 1
    byDay.set(label, entry)
  }

  return Array.from(byDay.entries())
    .sort((a, b) => a[1].sortTs - b[1].sortTs)
    .slice(-10)
    .map(([label, v]) => ({
      label,
      value: v.decisions,
      secondary: v.actions,
    }))
}

function buildRiskDistribution(decisions: BackendDecision[]): ChartDataPoint[] {
  const total = decisions.length || 1
  const counts: Record<string, number> = { Low: 0, Medium: 0, High: 0, Critical: 0 }

  for (const d of decisions) {
    const sev = (d.severity || d.risk_level || 'Low').toLowerCase()
    if (sev === 'critical') counts.Critical += 1
    else if (sev === 'high') counts.High += 1
    else if (sev === 'medium') counts.Medium += 1
    else counts.Low += 1
  }

  return Object.entries(counts).map(([label, count]) => ({
    label,
    value: Math.round((count / total) * 100),
    secondary: count,
  }))
}

function buildOutcomeStats(outcomes: BackendOutcomeRecord[]): ChartDataPoint[] {
  return [...outcomes]
    .slice(0, 8)
    .reverse()
    .map(o => ({
      label: o.request_id,
      value: Math.round((o.successful_metrics / Math.max(o.total_metrics, 1)) * 100),
      secondary: Number(o.shortage_improvement ?? 0),
    }))
}

/**
 * Fetch and aggregate Executive Overview metrics & charts from all 4 live
 * Data Tables via read-server, falling back cleanly to demoData when offline.
 */
export async function fetchExecutiveOverview(): Promise<ExecutiveOverviewData> {
  const [decRes, repRes, outRes, audRes] = await Promise.all([
    fetchDecisions(),
    fetchReplenishmentRequests(),
    fetchOutcomes(),
    fetchAuditLog(),
  ])

  const anyDemo = decRes.isDemo || repRes.isDemo || outRes.isDemo || audRes.isDemo

  if (anyDemo && decRes.isDemo) {
    const [m, t, r, o] = await Promise.all([
      fetchKpiMetrics(),
      fetchOperationsTimeline(),
      fetchRiskDistribution(),
      fetchOutcomeTrend(),
    ])
    return {
      metrics: m,
      timeline: t,
      riskDist: r,
      outcomeStats: o,
      recentDecisions: decRes.data.slice(0, 5),
      decisions: decRes.data,
      replenishments: repRes.data,
      outcomes: outRes.data,
      isDemo: true,
    }
  }

  return {
    metrics: buildLiveMetrics(decRes.data, repRes.data, outRes.data, audRes.data),
    timeline: buildTimeline(decRes.data, repRes.data),
    riskDist: buildRiskDistribution(decRes.data),
    outcomeStats: buildOutcomeStats(outRes.data),
    recentDecisions: decRes.data.slice(0, 5),
    decisions: decRes.data,
    replenishments: repRes.data,
    outcomes: outRes.data,
    isDemo: false,
  }
}
