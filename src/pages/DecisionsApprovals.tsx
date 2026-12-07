import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { approveDecision, fetchDecisions, rejectDecision } from '@/services/api/decisionsApi'
import type { BackendDecision } from '@/types'
import { PageLoadingState } from '@/components/shared/LoadingSpinner'
import { EmptyState, ErrorState } from '@/components/shared/EmptyState'
import { GlassModal, ScrollReveal, SegmentedFilterTabs, StatGlassGrid, type StatGlassItem } from '@/components/shared/InteractivePrimitives'
import { useToast } from '@/components/shared/toast'
import { useRowKeyboardNav } from '@/components/shared/useRowKeyboardNav'
import { approvalPillStyle, cn, formatDateTime, severityPillStyle } from '@/lib/utils'
import {
  AlertCircle,
  ArrowUpRight,
  CheckSquare,
  RefreshCw,
  Search,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'

type ApprovalFilter = 'ALL' | 'AWAITING_APPROVAL' | 'APPROVED' | 'NOT_REQUIRED' | 'REJECTED'

function SummaryStrip({
  decisions,
  activeFilter,
  onSelectFilter,
}: {
  decisions: BackendDecision[]
  activeFilter: ApprovalFilter
  onSelectFilter: (next: ApprovalFilter) => void
}) {
  const total        = decisions.length || 1
  const pending      = decisions.filter(d => d.Approval_status === 'AWAITING_APPROVAL').length
  const approved     = decisions.filter(d => d.Approval_status === 'APPROVED').length
  const autoApproved = decisions.filter(d => d.Approval_status === 'NOT_REQUIRED' || d.Approval_status === 'AUTO_APPROVED').length
  const rejected     = decisions.filter(d => d.Approval_status === 'REJECTED').length
  const highCrit     = decisions.filter(d => ['high', 'critical'].includes((d.severity || '').toLowerCase())).length

  const items: StatGlassItem[] = [
    {
      id: 'all',
      label: 'Total decisions',
      value: decisions.length,
      sublabel: 'Click for all',
      tone: 'text-[#ededed]',
      dotColor: '#ededed',
      barPct: 100,
      active: activeFilter === 'ALL',
      onClick: () => onSelectFilter('ALL'),
      tooltip: {
        subtitle: 'operations_decisions',
        rows: [
          { label: 'High / Critical', value: `${highCrit}`, dot: '#f97316' },
          { label: 'Resolved rate', value: `${Math.round(((approved + autoApproved) / total) * 100)}%`, dot: '#4cc38a' },
        ],
      },
    },
    {
      id: 'pending',
      label: 'Pending review',
      value: pending,
      sublabel: `${Math.round((pending / total) * 100)}% share`,
      tone: pending > 0 ? 'text-[#eab308]' : 'text-[#ededed]',
      dotColor: '#eab308',
      barPct: Math.round((pending / total) * 100),
      active: activeFilter === 'AWAITING_APPROVAL',
      onClick: () => onSelectFilter(activeFilter === 'AWAITING_APPROVAL' ? 'ALL' : 'AWAITING_APPROVAL'),
      tooltip: {
        subtitle: 'Human Wait gate',
        rows: [
          { label: 'Awaiting click', value: `${pending}`, dot: '#eab308' },
          { label: 'Share of queue', value: `${Math.round((pending / total) * 100)}%`, dot: '#ededed' },
        ],
      },
    },
    {
      id: 'approved',
      label: 'Approved',
      value: approved,
      sublabel: `${Math.round((approved / total) * 100)}% share`,
      tone: 'text-[#4cc38a]',
      dotColor: '#4cc38a',
      barPct: Math.round((approved / total) * 100),
      active: activeFilter === 'APPROVED',
      onClick: () => onSelectFilter(activeFilter === 'APPROVED' ? 'ALL' : 'APPROVED'),
      tooltip: {
        subtitle: 'Human executed',
        rows: [
          { label: 'Resumed POs', value: `${approved}`, dot: '#4cc38a' },
          { label: 'Share', value: `${Math.round((approved / total) * 100)}%`, dot: '#3b82f6' },
        ],
      },
    },
    {
      id: 'auto',
      label: 'Auto-approved',
      value: autoApproved,
      sublabel: `${Math.round((autoApproved / total) * 100)}% share`,
      tone: 'text-[#60a5fa]',
      dotColor: '#3b82f6',
      barPct: Math.round((autoApproved / total) * 100),
      active: activeFilter === 'NOT_REQUIRED',
      onClick: () => onSelectFilter(activeFilter === 'NOT_REQUIRED' ? 'ALL' : 'NOT_REQUIRED'),
      tooltip: {
        subtitle: 'Low-risk auto mode',
        rows: [
          { label: 'Policy passed', value: `${autoApproved}`, dot: '#3b82f6' },
          { label: 'Share', value: `${Math.round((autoApproved / total) * 100)}%`, dot: '#4cc38a' },
        ],
      },
    },
    {
      id: 'rejected',
      label: 'Rejected',
      value: rejected,
      sublabel: `${Math.round((rejected / total) * 100)}% share`,
      tone: rejected > 0 ? 'text-[#e5484d]' : 'text-[#ededed]',
      dotColor: '#e5484d',
      barPct: Math.round((rejected / total) * 100),
      active: activeFilter === 'REJECTED',
      onClick: () => onSelectFilter(activeFilter === 'REJECTED' ? 'ALL' : 'REJECTED'),
      tooltip: {
        subtitle: 'Blocked by reviewer',
        rows: [
          { label: 'Halted actions', value: `${rejected}`, dot: '#e5484d' },
          { label: 'Share', value: `${Math.round((rejected / total) * 100)}%`, dot: '#9e9ea4' },
        ],
      },
    },
  ]

  return (
    <ScrollReveal>
      <StatGlassGrid items={items} colsClass="grid-cols-2 sm:grid-cols-5" />
    </ScrollReveal>
  )
}

function DecisionDetailModal({
  decision,
  onClose,
  onApprove,
  onReject,
  actionLoading,
}: {
  decision: BackendDecision | null
  onClose: () => void
  onApprove: (d: BackendDecision) => void
  onReject: (d: BackendDecision) => void
  actionLoading: string | null
}) {
  const isPending = decision?.Approval_status === 'AWAITING_APPROVAL'
  const isLoading = decision ? actionLoading === decision.case_id : false
  const confPct = decision
    ? decision.Confidence <= 1
      ? Math.round(decision.Confidence * 100)
      : Math.round(decision.Confidence)
    : 0

  return (
    <GlassModal
      open={Boolean(decision)}
      onClose={onClose}
      title={decision?.Bottleneck ?? 'Decision detail'}
      subtitle={decision ? `${decision.case_id} · Exec ${decision.Execution_id}` : undefined}
    >
      {decision && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-2">
              <span className={cn('px-2 py-0.5 rounded-md text-[11px] font-medium', severityPillStyle(decision.severity))}>
                {decision.severity}
              </span>
              <span className={cn('px-2 py-0.5 rounded-md text-[11px] font-medium', approvalPillStyle(decision.Approval_status).cls)}>
                {approvalPillStyle(decision.Approval_status).label}
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono text-[#ededed]">
              <span className="text-[#6e6e73]">Confidence</span>
              <span>{confPct}%</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <Detail label="Root cause" value={decision.Root_cause} />
            <Detail label="Business impact" value={decision.Business_impact} />
            <Detail label="Recommendation" value={decision.recommended_action} />
          </div>

          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#141416]/75 border border-white/[0.08]">
            <Detail label="Action type" value={decision.action_type ?? '—'} />
            <Detail label="Action ID" value={decision.action_id || '—'} mono />
            <Detail label="Action status" value={decision.action_status ?? '—'} />
            <Detail label="Execution status" value={decision.Execution_status ?? decision.Execution_statud ?? '—'} mono />
            <Detail label="Created" value={formatDateTime(decision.createdAt)} />
            <Detail label="Executed at" value={decision.executed_at ? formatDateTime(decision.executed_at) : 'Pending'} />
          </div>

          {isPending && (
            <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#eab308] flex items-center gap-1.5">
                <AlertCircle size={14} strokeWidth={1.5} /> Paused at n8n Wait gate
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onReject(decision)}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#e5484d]/15 hover:bg-[#e5484d]/25 border border-[#e5484d]/30 disabled:opacity-50 text-[#e5484d] text-xs font-medium transition-colors duration-150"
                >
                  <ThumbsDown size={14} strokeWidth={1.5} />
                  {isLoading ? 'Processing…' : 'Reject'}
                </button>
                <button
                  type="button"
                  onClick={() => onApprove(decision)}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#4cc38a] hover:bg-[#5cd099] disabled:opacity-50 text-[#111113] text-xs font-medium transition-colors duration-150"
                >
                  <ThumbsUp size={14} strokeWidth={1.5} />
                  {isLoading ? 'Processing…' : 'Approve & execute'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </GlassModal>
  )
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <span className="text-[#6e6e73]">{label}: </span>
      <span className={`text-[#ededed] ${mono ? 'font-mono text-xs' : ''}`}>{value}</span>
    </div>
  )
}

const FILTERS: { key: ApprovalFilter; label: string }[] = [
  { key: 'ALL',               label: 'All' },
  { key: 'AWAITING_APPROVAL', label: 'Pending' },
  { key: 'APPROVED',          label: 'Approved' },
  { key: 'NOT_REQUIRED',      label: 'Auto-approved' },
  { key: 'REJECTED',          label: 'Rejected' },
]

export default function DecisionsApprovals() {
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [decisions, setDecisions] = useState<BackendDecision[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isDemo, setIsDemo] = useState(false)
  const [filter, setFilter] = useState<ApprovalFilter>('ALL')
  const urlQuery = searchParams.get('q') ?? ''
  const [localSearch, setLocalSearch] = useState('')
  const search = urlQuery || localSearch
  const [selectedDecision, setSelectedDecision] = useState<BackendDecision | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const { data, isDemo } = await fetchDecisions()
      setDecisions(data)
      setIsDemo(isDemo)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load decisions')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void fetchDecisions()
      .then(({ data, isDemo }) => {
        if (!active) return
        setDecisions(data)
        setIsDemo(isDemo)
        setError(null)
      })
      .catch(e => {
        if (active) setError(e instanceof Error ? e.message : 'Failed to load decisions')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const q = search.trim().toLowerCase()
  const filtered = decisions.filter(d => {
    if (filter !== 'ALL') {
      if (filter === 'NOT_REQUIRED') {
        if (d.Approval_status !== 'NOT_REQUIRED' && d.Approval_status !== 'AUTO_APPROVED') return false
      } else if (d.Approval_status !== filter) {
        return false
      }
    }
    if (!q) return true
    return (
      String(d.case_id ?? '').toLowerCase().includes(q) ||
      String(d.Bottleneck ?? '').toLowerCase().includes(q) ||
      String(d.recommended_action ?? '').toLowerCase().includes(q) ||
      String(d.action_id ?? '').toLowerCase().includes(q)
    )
  })

  const { activeIndex, setActiveIndex } = useRowKeyboardNav({
    itemCount: filtered.length,
    disabled: loading || Boolean(error) || Boolean(selectedDecision),
    onActivate: idx => {
      const target = filtered[idx]
      if (target) setSelectedDecision(target)
    },
    onRefresh: () => {
      showToast({ type: 'info', title: 'Refreshing decisions…' })
      void load()
    },
  })

  async function handleApprove(decision: BackendDecision) {
    setActionLoading(decision.case_id)
    try {
      await approveDecision(decision.Execution_id, decision.case_id, decision.resume_url)
      showToast({
        type: 'success',
        title: `Decision ${decision.case_id} approved`,
        description: 'n8n workflow execution resumed',
      })
      setSelectedDecision(null)
      setTimeout(() => void load(), 2000)
    } catch (e) {
      showToast({
        type: 'error',
        title: 'Approval failed',
        description: e instanceof Error ? e.message : 'Could not approve decision',
      })
    } finally {
      setActionLoading(null)
    }
  }

  async function handleReject(decision: BackendDecision) {
    const reason = window.prompt('Enter rejection reason (required):')
    if (!reason?.trim()) return
    setActionLoading(decision.case_id)
    try {
      await rejectDecision(decision.Execution_id, decision.case_id, reason, decision.resume_url)
      showToast({
        type: 'info',
        title: `Decision ${decision.case_id} rejected`,
        description: reason.trim(),
      })
      setSelectedDecision(null)
      setTimeout(() => void load(), 2000)
    } catch (e) {
      showToast({
        type: 'error',
        title: 'Rejection failed',
        description: e instanceof Error ? e.message : 'Could not reject decision',
      })
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) return <PageLoadingState label="Loading decisions…" />
  if (error) return <ErrorState message={error} retry={() => void load()} />

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-normal text-[#ededed] tracking-tight">
            Decisions <span className="text-[#6e6e73]">&amp; Approvals</span>
          </h1>
          <p className="text-xs text-[#6e6e73] mt-1">
            Human-in-the-loop governance queue and AI execution history
          </p>
        </div>
        {isDemo && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-white/[0.08] bg-[#141418]/80 text-[11px] text-[#9e9ea4]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#9e9ea4]" aria-hidden="true" />
            Preview Environment · Sample queue
          </span>
        )}
      </div>

      <SummaryStrip
        decisions={decisions}
        activeFilter={filter}
        onSelectFilter={setFilter}
      />

      <ScrollReveal delayMs={60}>
        <div className="space-y-3">
          <div className="card-surface card-spotlight overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1">
                <h2 className="text-sm font-medium text-[#ededed]">Decision queue</h2>
                <p className="text-xs text-[#6e6e73] mt-0.5 tabular-nums">
                  {filtered.length} of {decisions.length} decisions
                  <span className="hidden sm:inline text-[#52525b]"> · ↑↓ navigate · Enter open · R refresh</span>
                </p>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <Search size={14} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6e6e73]" />
                  <input
                    type="text"
                    value={search}
                    onChange={e => {
                      const v = e.target.value
                      setLocalSearch(v)
                      if (urlQuery) setSearchParams({}, { replace: true })
                    }}
                    placeholder="Search"
                    className="h-8 pl-8 pr-3 text-xs text-[#ededed] placeholder:text-[#6e6e73] bg-[#232328] border border-white/[0.08] rounded-lg focus:outline-none focus:border-white/[0.24] w-full sm:w-48"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void load()}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-white/[0.08] bg-[#232328] hover:border-white/[0.16] text-xs text-[#9e9ea4] hover:text-[#ededed] transition-colors duration-150 flex-shrink-0"
                >
                  <RefreshCw size={13} strokeWidth={1.5} /> Refresh
                </button>
              </div>
            </div>

            <SegmentedFilterTabs
              tabs={FILTERS.map(f => ({
                key: f.key,
                label: f.label,
                count:
                  f.key === 'ALL'
                    ? decisions.length
                    : f.key === 'NOT_REQUIRED'
                    ? decisions.filter(d => d.Approval_status === 'NOT_REQUIRED' || d.Approval_status === 'AUTO_APPROVED').length
                    : decisions.filter(d => d.Approval_status === f.key).length,
              }))}
              activeKey={filter}
              onChange={setFilter}
            />
          </div>

          {filtered.length === 0 ? (
            <div className="card-surface">
              <EmptyState
                title={`No ${filter === 'ALL' ? '' : filter.toLowerCase().replace('_', ' ')} decisions`}
                icon={<CheckSquare size={18} strokeWidth={1.5} className="text-[#6e6e73]" />}
              />
            </div>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div key={`${filter}-${q}`} className="min-w-[840px] space-y-2" role="table">
                <div
                  className="grid grid-cols-[168px_100px_82px_82px_minmax(150px,1fr)_118px_120px_24px] items-center gap-3 px-4 py-1.5 text-xs text-[#6e6e73]"
                  role="row"
                >
                  {['Case ID', 'Bottleneck', 'Severity', 'Confidence', 'Action', 'Status', 'Created'].map(h => (
                    <span key={h} className="font-normal whitespace-nowrap" role="columnheader">
                      {h}
                    </span>
                  ))}
                  <span />
                </div>

                {filtered.map((d, idx) => {
                  const pill = approvalPillStyle(d.Approval_status)
                  const confPct = d.Confidence <= 1 ? Math.round(d.Confidence * 100) : Math.round(d.Confidence)
                  const isFocused = idx === activeIndex
                  return (
                    <div
                      key={d.case_id}
                      role="row"
                      data-clickable
                      data-row-index={idx}
                      style={{ '--row-delay': `${Math.min(idx, 12) * 26}ms` } as React.CSSProperties}
                      className={cn(
                        'glass-row glass-row-stagger card-spotlight grid grid-cols-[168px_100px_82px_82px_minmax(150px,1fr)_118px_120px_24px] items-center gap-3 px-4 py-2.5 cursor-pointer group text-sm',
                        isFocused && 'border-white/[0.28] bg-white/[0.06] ring-1 ring-white/[0.18]'
                      )}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => setSelectedDecision(d)}
                    >
                      <span className="font-mono text-xs text-[#ededed] whitespace-nowrap truncate" role="cell">{d.case_id}</span>
                      <span className="text-xs text-[#ededed] capitalize whitespace-nowrap truncate" role="cell">{d.Bottleneck}</span>
                      <span role="cell">
                        <span className={cn('inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium', severityPillStyle(d.severity))}>
                          {d.severity}
                        </span>
                      </span>
                      <span className="font-mono text-[#9e9ea4] tabular-nums text-xs" role="cell">{confPct}%</span>
                      <span className="text-[#6e6e73] text-xs line-clamp-1" role="cell">
                        {d.action_type ?? '—'}
                      </span>
                      <span role="cell">
                        <span className={cn('inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap', pill.cls)}>
                          {pill.label}
                        </span>
                      </span>
                      <span className="text-[#6e6e73] font-mono text-xs whitespace-nowrap tabular-nums" role="cell">
                        {formatDateTime(d.createdAt)}
                      </span>
                      <span className="text-[#6e6e73] group-hover:text-[#ededed] transition-colors flex justify-end" role="cell">
                        <ArrowUpRight size={14} strokeWidth={1.5} />
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </ScrollReveal>

      <DecisionDetailModal
        decision={selectedDecision}
        onClose={() => setSelectedDecision(null)}
        onApprove={handleApprove}
        onReject={handleReject}
        actionLoading={actionLoading}
      />
    </div>
  )
}
