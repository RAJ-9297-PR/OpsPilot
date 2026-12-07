import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { PageLoadingState } from '@/components/shared/LoadingSpinner'
import { ErrorState } from '@/components/shared/EmptyState'
import { fetchExecutiveOverview } from '@/services/api/overviewApi'
import { cn, formatDateTime } from '@/lib/utils'
import type {
  BackendDecision,
  BackendOutcomeRecord,
  BackendReplenishmentRequest,
  ChartDataPoint,
  KpiMetric,
} from '@/types'
import { ArrowUpRight, ChevronRight, RefreshCw } from 'lucide-react'

type InsightMode = 'sla' | 'severity'
type PipelineFilter = 'all' | 'gate' | 'stock' | 'verified'

const SEVERITY_COLOR: Record<string, string> = {
  Low:      '#4cc38a',
  Medium:   '#eab308',
  High:     '#f97316',
  Critical: '#e5484d',
}

interface TooltipEntry {
  dataKey?: string
  name?: string
  value?: number
  color?: string
}

function GlassTooltip({
  active,
  payload,
  label,
  suffix = '',
}: {
  active?: boolean
  payload?: TooltipEntry[]
  label?: string
  suffix?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-panel animate-pop-morph px-3 py-2 text-xs text-[#ededed]">
      <p className="font-mono text-[11px] text-[#6e6e73] mb-1">{label}</p>
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 tabular-nums py-0.5">
          <span className="flex items-center gap-1.5 text-[#9e9ea4]">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: entry.color || '#ededed' }}
            />
            {entry.name}
          </span>
          <span className="font-mono font-medium text-[#ededed]">
            {entry.value ?? 0}
            {suffix}
          </span>
        </div>
      ))}
    </div>
  )
}

interface PipelineItem {
  decision: BackendDecision
  rep?: BackendReplenishmentRequest
  out?: BackendOutcomeRecord
  pendingGate: boolean
  openStock: boolean
  verified: boolean
  stage: number
  targetRoute: string
}

function humanizeCopy(text: string): string {
  const cleaned = text.replace(/\b[a-z]+(?:_[a-z]+)+\b/g, m => m.replace(/_/g, ' '))
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
}

function quietStatusText(status: string): { label: string; tone: string } {
  const s = status.toUpperCase()
  if (s === 'COMPLETED' || s === 'RECEIVED' || s === 'APPROVED' || s === 'SUCCESS') {
    return { label: s === 'COMPLETED' ? 'Completed' : s === 'RECEIVED' ? 'Received' : s === 'APPROVED' ? 'Approved' : 'Passed SLA', tone: 'text-[#4cc38a]' }
  }
  if (s === 'ORDER_PLACED' || s === 'IN_PROGRESS' || s === 'CREATED') {
    return { label: s === 'ORDER_PLACED' ? 'Order placed' : s === 'IN_PROGRESS' ? 'In progress' : 'Open request', tone: 'text-[#9e9ea4]' }
  }
  if (s === 'AWAITING_APPROVAL') {
    return { label: 'Pending review', tone: 'text-[#eab308]' }
  }
  if (s === 'REJECTED' || s === 'CANCELLED' || s === 'FAILED') {
    return { label: s === 'REJECTED' ? 'Rejected' : s === 'CANCELLED' ? 'Cancelled' : 'Failed', tone: 'text-[#e5484d]' }
  }
  return { label: 'Auto-approved', tone: 'text-[#9e9ea4]' }
}

type DetailTab = 'diagnosis' | 'inventory' | 'sla'

function InventoryPipelineExplorer({
  pipelineItems,
  replenishmentsCount,
  outcomesCount,
}: {
  pipelineItems: PipelineItem[]
  replenishmentsCount: number
  outcomesCount: number
}) {
  const [pipelineFilter, setPipelineFilter] = useState<PipelineFilter>('all')
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null)
  const [detailTab, setDetailTab] = useState<DetailTab>('diagnosis')
  const [hovered, setHovered] = useState<{
    item: PipelineItem
    left: number
    top: number
    placeBelow: boolean
  } | null>(null)

  const filteredPipeline = pipelineItems
    .filter(item => {
      if (pipelineFilter === 'gate') return item.pendingGate
      if (pipelineFilter === 'stock') return item.openStock
      if (pipelineFilter === 'verified') return item.verified
      return true
    })
    .slice(0, 4)

  const selected =
    filteredPipeline.find(i => i.decision.case_id === selectedCaseId) ??
    filteredPipeline[0] ??
    null

  const confPct = selected
    ? selected.decision.Confidence <= 1
      ? Math.round(selected.decision.Confidence * 100)
      : Math.round(selected.decision.Confidence)
    : 0

  function showCompactTooltip(item: PipelineItem, el: HTMLElement) {
    const rect = el.getBoundingClientRect()
    const placeBelow = rect.top < 140
    const left = Math.min(window.innerWidth - 240, Math.max(16, rect.left + 16))
    const top = placeBelow ? rect.bottom + 6 : rect.top - 6
    setHovered({ item, left, top, placeBelow })
  }

  return (
    <>
      <section className="card-surface card-spotlight px-4 sm:px-5 py-3 flex-shrink-0 lg:h-[208px] flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 flex-shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-xs font-medium text-[#ededed]">Operations &amp; inventory overview</h2>
            <span className="hidden md:inline font-mono text-[11px] text-[#6e6e73] tabular-nums">
              {pipelineItems.length} cases · {replenishmentsCount} stock orders · {outcomesCount} SLA checks
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#141416]/80 border border-white/[0.08]">
              {[
                { key: 'all' as const,      label: 'All' },
                { key: 'gate' as const,     label: `Gate (${pipelineItems.filter(i => i.pendingGate).length})` },
                { key: 'stock' as const,    label: `Stock (${pipelineItems.filter(i => i.openStock).length})` },
                { key: 'verified' as const, label: `Verified (${pipelineItems.filter(i => i.verified).length})` },
              ].map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPipelineFilter(tab.key)}
                  className={cn(
                    'h-5 px-2 rounded-md text-[10.5px] font-medium transition-colors duration-150',
                    pipelineFilter === tab.key
                      ? 'bg-[#2a2a30] text-[#ededed]'
                      : 'text-[#6e6e73] hover:text-[#9e9ea4]'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <Link
              to="/replenishment"
              className="inline-flex items-center gap-0.5 text-xs text-[#9e9ea4] hover:text-[#ededed] transition-colors duration-150"
            >
              Stock queue <ChevronRight size={13} strokeWidth={1.5} />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 flex-1 min-h-0">
          {/* Left: Clean Clickable Operations & Inventory Rows */}
          <div className="lg:col-span-7 overflow-y-auto pr-1 divide-y divide-white/[0.06]">
            {filteredPipeline.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#6e6e73]">No items in this pipeline stage</p>
            ) : (
              filteredPipeline.map(item => {
                const { decision: d, rep, out, pendingGate } = item
                const isSelected = selected?.decision.case_id === d.case_id
                const statusMeta = out
                  ? { label: `${out.successful_metrics}/${out.total_metrics} SLA`, tone: 'text-[#4cc38a]' }
                  : quietStatusText(rep ? rep.request_status : d.Approval_status)

                return (
                  <button
                    key={d.case_id}
                    type="button"
                    onClick={() => setSelectedCaseId(d.case_id)}
                    onMouseEnter={e => showCompactTooltip(item, e.currentTarget)}
                    onMouseLeave={() => setHovered(null)}
                    className={cn(
                      'w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between gap-3 transition-colors duration-150 text-xs',
                      isSelected
                        ? 'bg-white/[0.06] text-[#ededed]'
                        : 'hover:bg-white/[0.03] text-[#9e9ea4]'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="font-mono text-[11px] text-[#9e9ea4] whitespace-nowrap">
                        CASE-{d.case_id.slice(-5)}
                      </span>
                      <span className="capitalize truncate text-[#ededed]">{d.Bottleneck}</span>
                    </div>

                    <span className="hidden sm:inline font-mono text-[11px] text-[#9e9ea4] tabular-nums w-20 text-right flex-shrink-0">
                      {rep ? `${rep.shortage_percent}%` : 'Monitor'}
                    </span>

                    <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap w-28 justify-end flex-shrink-0', statusMeta.tone)}>
                      {pendingGate && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#eab308] animate-pulse" />
                      )}
                      {statusMeta.label}
                    </span>
                  </button>
                )
              })
            )}
          </div>

          {/* Right: Live Frosted Case & Inventory Inspector */}
          <div className="lg:col-span-5 glass-panel px-3.5 py-2.5 flex flex-col justify-between min-h-[132px]">
            {selected ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-[#9e9ea4]">
                    CASE-{selected.decision.case_id.slice(-5)}
                  </span>
                  <div className="inline-flex items-center gap-0.5 rounded-md bg-white/[0.04] p-0.5 border border-white/[0.06]">
                    {[
                      { key: 'diagnosis' as const, label: 'Diagnosis' },
                      { key: 'inventory' as const, label: 'Stock PO' },
                      { key: 'sla' as const,       label: 'Outcome' },
                    ].map(t => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => setDetailTab(t.key)}
                        className={cn(
                          'h-5 px-2 rounded text-[10px] font-medium transition-colors',
                          detailTab === t.key
                            ? 'bg-[#2a2a30] text-[#ededed]'
                            : 'text-[#6e6e73] hover:text-[#9e9ea4]'
                        )}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {detailTab === 'diagnosis' && (
                  <div className="space-y-2 my-1">
                    <p className="text-xs text-[#ededed] line-clamp-1 leading-snug">
                      {humanizeCopy(selected.decision.Root_cause)}
                    </p>
                    <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#141416]/65 border border-white/[0.06] px-2.5 py-1.5 text-[11px] tabular-nums">
                      <div>
                        <p className="text-[10px] text-[#6e6e73]">Severity</p>
                        <p className="font-medium text-[#ededed] capitalize">{selected.decision.severity}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#6e6e73]">Confidence</p>
                        <p className="font-mono text-[#4cc38a]">{confPct}%</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#6e6e73]">Approval</p>
                        <p className={cn('font-medium truncate', quietStatusText(selected.decision.Approval_status).tone)}>
                          {quietStatusText(selected.decision.Approval_status).label}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {detailTab === 'inventory' && (
                  selected.rep ? (
                    <div className="space-y-2 my-1">
                      <p className="text-xs text-[#ededed] line-clamp-1">
                        {humanizeCopy(selected.rep.recommended_action)}
                      </p>
                      <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#141416]/65 border border-white/[0.06] px-2.5 py-1.5 text-[11px] tabular-nums">
                        <div>
                          <p className="text-[10px] text-[#6e6e73]">Request</p>
                          <p className="font-mono text-[#ededed]">{selected.rep.request_id}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#6e6e73]">Shortage</p>
                          <p className="font-mono text-[#eab308]">{selected.rep.shortage_percent}%</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#6e6e73]">State</p>
                          <p className={cn('truncate', quietStatusText(selected.rep.request_status).tone)}>
                            {quietStatusText(selected.rep.request_status).label}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#6e6e73] my-auto">
                      No replenishment PO needed ({quietStatusText(selected.decision.Approval_status).label}).
                    </p>
                  )
                )}

                {detailTab === 'sla' && (
                  selected.out ? (
                    <div className="space-y-2 my-1">
                      <p className="text-xs text-[#ededed]">
                        Post-execution KPI verification ({quietStatusText(selected.out.outcome_quality || selected.out.outcome).label})
                      </p>
                      <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#141416]/65 border border-white/[0.06] px-2.5 py-1.5 text-[11px] tabular-nums">
                        <div>
                          <p className="text-[10px] text-[#6e6e73]">Shortage</p>
                          <p className="font-mono text-[#4cc38a]">
                            {selected.out.shortage_before}% → {selected.out.shortage_after}%
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#6e6e73]">Cycle time</p>
                          <p className="font-mono text-[#ededed]">
                            {selected.out.processing_time_before}m → {selected.out.processing_time_after}m
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#6e6e73]">Targets</p>
                          <p className="font-mono text-[#4cc38a]">
                            {selected.out.successful_metrics}/{selected.out.total_metrics} met
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#6e6e73] my-auto">
                      Outcome evaluation pending post-execution measurement.
                    </p>
                  )
                )}

                <div className="flex items-center justify-between text-[11px] pt-1 border-t border-white/[0.06]">
                  <span className="font-mono text-[#6e6e73] tabular-nums">
                    {formatDateTime(selected.decision.createdAt)}
                  </span>
                  <Link
                    to={selected.targetRoute}
                    className="inline-flex items-center gap-1 text-[#ededed] hover:text-white transition-colors"
                  >
                    Open queue <ArrowUpRight size={11} />
                  </Link>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#6e6e73] m-auto">Select a case to inspect</p>
            )}
          </div>
        </div>
      </section>

      {/* Small Compact Portal Frosted Hover Pop-Up */}
      {hovered &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{
              left: hovered.left,
              top: hovered.top,
              transform: hovered.placeBelow ? 'none' : 'translateY(-100%)',
            }}
            className="fixed w-56 glass-panel animate-pop-morph px-2.5 py-1.5 text-[11px] text-[#ededed] pointer-events-none z-[80]"
          >
            <p className="font-mono text-[10px] text-[#6e6e73] mb-0.5 truncate">
              {hovered.item.decision.case_id}
            </p>
            <div className="flex items-center justify-between gap-2 py-0.5 tabular-nums">
              <span className="flex items-center gap-1.5 text-[#9e9ea4]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#eab308]" />
                Confidence
              </span>
              <span className="font-mono text-[#ededed]">
                {hovered.item.decision.Confidence <= 1
                  ? Math.round(hovered.item.decision.Confidence * 100)
                  : Math.round(hovered.item.decision.Confidence)}%
              </span>
            </div>
            {hovered.item.rep && (
              <div className="flex items-center justify-between gap-2 py-0.5 tabular-nums">
                <span className="flex items-center gap-1.5 text-[#9e9ea4]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3b82f6]" />
                  Stock PO
                </span>
                <span className="font-mono text-[#ededed]">
                  {hovered.item.rep.request_id} · {hovered.item.rep.shortage_percent}%
                </span>
              </div>
            )}
            {hovered.item.out && (
              <div className="flex items-center justify-between gap-2 py-0.5 tabular-nums">
                <span className="flex items-center gap-1.5 text-[#9e9ea4]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a]" />
                  SLA Delta
                </span>
                <span className="font-mono text-[#4cc38a]">
                  {hovered.item.out.shortage_before}% → {hovered.item.out.shortage_after}%
                </span>
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  )
}

export default function ExecutiveOverview() {
  const [metrics, setMetrics] = useState<KpiMetric[]>([])
  const [timeline, setTimeline] = useState<ChartDataPoint[]>([])
  const [riskDist, setRiskDist] = useState<ChartDataPoint[]>([])
  const [outcomeStats, setOutcomeStats] = useState<ChartDataPoint[]>([])
  const [decisions, setDecisions] = useState<BackendDecision[]>([])
  const [replenishments, setReplenishments] = useState<BackendReplenishmentRequest[]>([])
  const [outcomes, setOutcomes] = useState<BackendOutcomeRecord[]>([])
  const [isDemo, setIsDemo] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [insightMode, setInsightMode] = useState<InsightMode>('sla')

  const reload = useCallback(async () => {
    try {
      const data = await fetchExecutiveOverview()
      setMetrics(data.metrics)
      setTimeline(data.timeline)
      setRiskDist(data.riskDist)
      setOutcomeStats(data.outcomeStats)
      setDecisions(data.decisions)
      setReplenishments(data.replenishments)
      setOutcomes(data.outcomes)
      setIsDemo(data.isDemo)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void fetchExecutiveOverview()
      .then(data => {
        if (!active) return
        setMetrics(data.metrics)
        setTimeline(data.timeline)
        setRiskDist(data.riskDist)
        setOutcomeStats(data.outcomeStats)
        setDecisions(data.decisions)
        setReplenishments(data.replenishments)
        setOutcomes(data.outcomes)
        setIsDemo(data.isDemo)
        setError(null)
      })
      .catch(err => {
        if (active) setError(err instanceof Error ? err.message : 'Unknown error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const pipelineItems = useMemo(() => {
    const repByCase = new Map<string, BackendReplenishmentRequest>()
    for (const r of replenishments) repByCase.set(r.case_id, r)

    const outByCase = new Map<string, BackendOutcomeRecord>()
    const outByReq = new Map<string, BackendOutcomeRecord>()
    for (const o of outcomes) {
      outByCase.set(o.case_id, o)
      outByReq.set(o.request_id, o)
    }

    return decisions.map(d => {
      const rep = repByCase.get(d.case_id)
      const out = outByCase.get(d.case_id) ?? (rep ? outByReq.get(rep.request_id) : undefined)
      const pendingGate = d.Approval_status === 'AWAITING_APPROVAL'
      const openStock = Boolean(rep && !['COMPLETED', 'CANCELLED', 'REJECTED'].includes(rep.request_status))
      const verified = Boolean(out || rep?.request_status === 'COMPLETED')
      const stage = verified ? 4 : rep ? 3 : pendingGate ? 2 : 1
      const targetRoute = pendingGate
        ? `/decisions?q=${encodeURIComponent(d.case_id)}`
        : out
        ? '/outcomes'
        : rep
        ? `/replenishment?q=${encodeURIComponent(rep.request_id)}`
        : `/decisions?q=${encodeURIComponent(d.case_id)}`

      return {
        decision: d,
        rep,
        out,
        pendingGate,
        openStock,
        verified,
        stage,
        targetRoute,
      }
    })
  }, [decisions, replenishments, outcomes])

  if (loading) return <PageLoadingState label="Loading overview…" />
  if (error) return <ErrorState message={error} retry={() => void reload()} />

  const findMetric = (id: string) => metrics.find(m => m.id === id)
  const totalDecisions = findMetric('total-decisions')
  const pendingApprovals = findMetric('pending-approvals')
  const activeReplenishments = findMetric('active-replenishments')
  const outcomeSuccess = findMetric('outcome-success')
  const avgConfidence = findMetric('avg-confidence')
  const auditEvents = findMetric('audit-events')

  const pendingNum = Number(pendingApprovals?.value ?? 0)
  const latestCaseSuffix = decisions[0]?.case_id?.slice(-4) ?? '0000'

  // Combine timeline with outcome volume for rich translucent multi-area comparison
  const throughputData = timeline.map((pt, idx) => ({
    label: pt.label,
    decisions: Number(pt.value ?? 0),
    replenishments: Number(pt.secondary ?? 0),
    outcomes: outcomeStats[idx] ? Math.round((Number(outcomeStats[idx].value ?? 0) / 100) * Math.max(Number(pt.value ?? 0), 2)) : 0,
  }))

  const slaBarData = outcomeStats.slice(-6).map(o => ({
    label: o.label,
    targetsMet: Number(o.value ?? 0),
    shortageSaved: Number(o.secondary ?? 0),
  }))

  const severityBarData = riskDist.map(r => ({
    label: r.label,
    count: Number(r.secondary ?? 0),
    pct: Number(r.value ?? 0),
    fill: SEVERITY_COLOR[r.label] ?? '#9e9ea4',
  }))

  return (
    /* Zero-scroll desktop layout: fits inside remaining viewport height cleanly */
    <div className="lg:h-[calc(100vh-4.25rem)] lg:overflow-hidden flex flex-col gap-3.5 animate-fade-in">
      {isDemo && (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border border-white/[0.06] bg-[#0e0e12]/70 text-[11px] text-[#9e9ea4] flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#9e9ea4]" aria-hidden="true" />
            <span>Preview Environment · Simulated operational dataset</span>
          </div>
          <button
            type="button"
            onClick={() => void reload()}
            className="inline-flex items-center gap-1 h-5 px-2 rounded text-[11px] text-[#9e9ea4] hover:text-[#ededed] hover:bg-white/[0.06] transition-colors"
          >
            <RefreshCw size={10} strokeWidth={1.5} /> Refresh
          </button>
        </div>
      )}

      {/* Compact Editorial Header */}
      <div className="flex items-center justify-between gap-4 flex-shrink-0">
        <h1 className="text-2xl font-normal tracking-tight text-[#ededed]">
          Executive <span className="text-[#6e6e73]">Overview</span>
        </h1>
        <button
          type="button"
          onClick={() => void reload()}
          className="inline-flex items-center gap-1.5 h-7 px-3 rounded-lg bg-[#1A1A1D]/80 backdrop-blur-md border border-white/[0.08] hover:border-white/[0.16] text-xs text-[#9e9ea4] hover:text-[#ededed] transition-colors duration-150"
        >
          <RefreshCw size={12} strokeWidth={1.5} /> Refresh
        </button>
      </div>

      {/* Band 1: Compact Glass KPI Strip (4 cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-12 gap-3.5 flex-shrink-0">
        <section className="col-span-2 lg:col-span-5 card-surface card-spotlight card-hover px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-[#9e9ea4]">Evaluated decisions</p>
            <div className="flex items-baseline gap-2.5 mt-1">
              <span className="text-2xl sm:text-3xl font-medium text-[#ededed] tabular-nums">
                {totalDecisions?.value ?? 0}
              </span>
              <span className="text-xs text-[#4cc38a] font-medium tabular-nums">
                {avgConfidence?.value ?? 0}% conf.
              </span>
            </div>
          </div>

          {/* Interactive frosted glass trace chip linking to Backend & n8n canvas */}
          <Link
            to="/architecture"
            title="Inspect live n8n workflow & stack"
            className="hidden sm:flex flex-col justify-between w-40 h-[72px] glass-panel px-3 py-2 hover:border-white/[0.24] flex-shrink-0 transition-all duration-150 group"
          >
            <div className="flex items-center justify-between">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a]" />
              <span className="font-mono text-[10px] text-[#9e9ea4] group-hover:text-[#ededed] transition-colors">
                qwen3:4b →
              </span>
            </div>
            <div>
              <p className="font-mono text-[10px] text-[#6e6e73]">n8n · 79 nodes</p>
              <p className="font-mono text-[11px] text-[#ededed] tabular-nums">
                CASE-{latestCaseSuffix}
              </p>
            </div>
          </Link>
        </section>

        <Link to="/decisions" className="lg:col-span-2 card-surface card-spotlight card-hover px-4 py-3.5 flex flex-col justify-between">
          <p className="text-xs text-[#9e9ea4]">Pending approval</p>
          <p className="text-2xl sm:text-3xl font-medium text-[#ededed] mt-1 tabular-nums">
            {String(pendingNum).padStart(2, '0')}
          </p>
          <p className={cn('text-[11px] mt-1 font-medium', pendingNum > 0 ? 'text-[#eab308]' : 'text-[#4cc38a]')}>
            {pendingNum > 0 ? `${pendingNum} waiting` : 'Queue clear'}
          </p>
        </Link>

        <Link to="/replenishment" className="lg:col-span-2 card-surface card-spotlight card-hover px-4 py-3.5 flex flex-col justify-between">
          <p className="text-xs text-[#9e9ea4]">Open replenish</p>
          <p className="text-2xl sm:text-3xl font-medium text-[#ededed] mt-1 tabular-nums">
            {activeReplenishments?.value ?? 0}
          </p>
          <p className="text-[11px] text-[#6e6e73] mt-1 tabular-nums">
            {activeReplenishments?.trendValue ?? '0 total'}
          </p>
        </Link>

        <Link to="/outcomes" className="col-span-2 lg:col-span-3 card-surface card-spotlight card-hover px-4 py-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#9e9ea4]">SLA target rate</p>
            <span className="font-mono text-[11px] text-[#6e6e73] tabular-nums">
              {auditEvents?.value ?? 0} logs
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-medium text-[#ededed] mt-1 tabular-nums">
            {outcomeSuccess?.value ?? 0}%
          </p>
          <p className="text-[11px] text-[#4cc38a] mt-1 tabular-nums">
            {outcomeSuccess?.trendValue ?? '0/0'} passed
          </p>
        </Link>
      </div>

      {/* Band 2: Dual Insightful Glass Charts (flex-1 shares height cleanly on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:flex-1 lg:min-h-0">
        {/* Left Graph: Operational Throughput (Multi-Series Translucent Area) */}
        <section className="lg:col-span-7 card-surface card-spotlight p-4 sm:p-5 flex flex-col min-h-[230px] lg:min-h-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 flex-shrink-0">
            <div>
              <h2 className="text-sm font-medium text-[#ededed]">Operational throughput</h2>
              <p className="text-[11px] text-[#6e6e73]">
                Decisions vs replenishment actions over active dates
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#9e9ea4]">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#eab308]" /> Decisions
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#3b82f6]" /> Replenishments
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#4cc38a]" /> Outcomes
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-[160px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={throughputData} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradAmber" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#eab308" stopOpacity={0.26} />
                    <stop offset="100%" stopColor="#eab308" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradCobalt" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradEmerald" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4cc38a" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#4cc38a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: '#6e6e73', fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#6e6e73', fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ stroke: 'rgba(237, 237, 237, 0.22)', strokeWidth: 1, strokeDasharray: '4 4' }}
                  content={<GlassTooltip />}
                />
                <Area
                  type="monotone"
                  dataKey="decisions"
                  name="Decisions"
                  stroke="#eab308"
                  strokeWidth={2}
                  fill="url(#gradAmber)"
                  activeDot={{ r: 4, fill: '#eab308', stroke: '#141416', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="replenishments"
                  name="Replenishments"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fill="url(#gradCobalt)"
                  activeDot={{ r: 4, fill: '#3b82f6', stroke: '#141416', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="outcomes"
                  name="Outcomes"
                  stroke="#4cc38a"
                  strokeWidth={1.75}
                  fill="url(#gradEmerald)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Right Graph: Outcome SLA Attainment & Severity Toggle */}
        <section className="lg:col-span-5 card-surface card-spotlight p-4 sm:p-5 flex flex-col min-h-[230px] lg:min-h-0">
          <div className="flex items-center justify-between gap-2 mb-3 flex-shrink-0">
            <div>
              <h2 className="text-sm font-medium text-[#ededed]">
                {insightMode === 'sla' ? 'SLA target & shortage delta' : 'Decision severity mix'}
              </h2>
              <p className="text-[11px] text-[#6e6e73]">
                {insightMode === 'sla'
                  ? 'Targets met (%) vs shortage reduction per request'
                  : 'Case count across risk classification levels'}
              </p>
            </div>

            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#141416]/80 border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setInsightMode('sla')}
                className={cn(
                  'h-6 px-2.5 rounded-md text-[11px] font-medium transition-colors duration-150',
                  insightMode === 'sla' ? 'bg-[#2a2a30] text-[#ededed]' : 'text-[#6e6e73] hover:text-[#9e9ea4]'
                )}
              >
                SLA
              </button>
              <button
                type="button"
                onClick={() => setInsightMode('severity')}
                className={cn(
                  'h-6 px-2.5 rounded-md text-[11px] font-medium transition-colors duration-150',
                  insightMode === 'severity' ? 'bg-[#2a2a30] text-[#ededed]' : 'text-[#6e6e73] hover:text-[#9e9ea4]'
                )}
              >
                Severity
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-[160px]">
            <ResponsiveContainer width="100%" height="100%">
              {insightMode === 'sla' ? (
                <BarChart data={slaBarData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="barCyanGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.28} />
                    </linearGradient>
                    <linearGradient id="barVioletGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#a78bfa" stopOpacity={0.28} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: '#6e6e73', fontFamily: 'JetBrains Mono' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#6e6e73', fontFamily: 'JetBrains Mono' }}
                    tickLine={false}
                    axisLine={false}
                    domain={[0, 100]}
                  />
                  <Tooltip
                    cursor={{
                      fill: '#ffffff',
                      fillOpacity: 0.045,
                      stroke: '#ffffff',
                      strokeOpacity: 0.14,
                      strokeWidth: 1,
                      rx: 8,
                    }}
                    content={<GlassTooltip suffix="%" />}
                  />
                  <Bar
                    dataKey="targetsMet"
                    name="Targets met"
                    fill="url(#barCyanGrad)"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={22}
                    activeBar={{ fill: '#7dd3fc', stroke: 'rgba(255, 255, 255, 0.28)', strokeWidth: 1 }}
                  />
                  <Bar
                    dataKey="shortageSaved"
                    name="Shortage Δ"
                    fill="url(#barVioletGrad)"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={22}
                    activeBar={{ fill: '#c4b5fd', stroke: 'rgba(255, 255, 255, 0.28)', strokeWidth: 1 }}
                  />
                </BarChart>
              ) : (
                <BarChart data={severityBarData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: '#6e6e73', fontFamily: 'JetBrains Mono' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#6e6e73', fontFamily: 'JetBrains Mono' }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{
                      fill: '#ffffff',
                      fillOpacity: 0.045,
                      stroke: '#ffffff',
                      strokeOpacity: 0.14,
                      strokeWidth: 1,
                      rx: 8,
                    }}
                    content={<GlassTooltip />}
                  />
                  <Bar
                    dataKey="count"
                    name="Cases"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={32}
                    activeBar={{ stroke: 'rgba(255, 255, 255, 0.35)', strokeWidth: 1 }}
                  >
                    {severityBarData.map((entry, index) => (
                      <Cell key={index} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <InventoryPipelineExplorer
        pipelineItems={pipelineItems}
        replenishmentsCount={replenishments.length}
        outcomesCount={outcomes.length}
      />
    </div>
  )
}
