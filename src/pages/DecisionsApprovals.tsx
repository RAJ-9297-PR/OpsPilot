import { useEffect, useState, useCallback } from 'react'
import { fetchDecisions, approveDecision, rejectDecision } from '@/services/api/decisionsApi'
import type { BackendDecision } from '@/types'
import { PageLoadingState } from '@/components/shared/LoadingSpinner'
import { ErrorState, EmptyState } from '@/components/shared/EmptyState'
import { formatDateTime } from '@/lib/utils'
import { CheckSquare, ThumbsUp, ThumbsDown, ChevronDown, ChevronUp, AlertCircle, Database, RefreshCw } from 'lucide-react'

// ─── Approval Status helpers ────────────────────────────────────────────────

type ApprovalFilter = 'ALL' | 'AWAITING_APPROVAL' | 'APPROVED' | 'NOT_REQUIRED' | 'REJECTED'

const STATUS_META: Record<string, { label: string; pill: string }> = {
  AWAITING_APPROVAL: { label: 'Awaiting Approval', pill: 'bg-amber-100 text-amber-700 border border-amber-200' },
  APPROVED:          { label: 'Approved',           pill: 'bg-emerald-100 text-emerald-700 border border-emerald-200' },
  NOT_REQUIRED:      { label: 'Auto-Approved',      pill: 'bg-sky-100 text-sky-700 border border-sky-200' },
  REJECTED:          { label: 'Rejected',           pill: 'bg-red-100 text-red-700 border border-red-200' },
  AUTO_APPROVED:     { label: 'Auto-Approved',      pill: 'bg-sky-100 text-sky-700 border border-sky-200' },
}

const SEVERITY_PILL: Record<string, string> = {
  Low:      'bg-slate-100 text-slate-600',
  Medium:   'bg-amber-50 text-amber-700',
  High:     'bg-orange-100 text-orange-700',
  Critical: 'bg-red-100 text-red-700 font-semibold',
}

function StatusPill({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? { label: status, pill: 'bg-slate-100 text-slate-600' }
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${meta.pill}`}>{meta.label}</span>
}

function SeverityPill({ severity }: { severity: string }) {
  const cls = SEVERITY_PILL[severity] ?? 'bg-slate-100 text-slate-500'
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>{severity}</span>
}

// ─── Summary KPIs ───────────────────────────────────────────────────────────

function KpiRow({ decisions }: { decisions: BackendDecision[] }) {
  const pending    = decisions.filter(d => d.Approval_status === 'AWAITING_APPROVAL').length
  const approved   = decisions.filter(d => d.Approval_status === 'APPROVED').length
  const autoApproved = decisions.filter(d => d.Approval_status === 'NOT_REQUIRED' || d.Approval_status === 'AUTO_APPROVED').length
  const rejected   = decisions.filter(d => d.Approval_status === 'REJECTED').length
  const cards = [
    { label: 'Total Decisions', value: decisions.length,   color: 'text-slate-800' },
    { label: 'Pending Approval', value: pending,            color: pending > 0 ? 'text-amber-600' : 'text-slate-800' },
    { label: 'Approved',         value: approved,           color: 'text-emerald-600' },
    { label: 'Auto-Approved',    value: autoApproved,       color: 'text-sky-600' },
    { label: 'Rejected',         value: rejected,           color: rejected > 0 ? 'text-red-600' : 'text-slate-800' },
  ]
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
      {cards.map(c => (
        <div key={c.label} className="bg-white rounded-xl border border-slate-200 px-4 py-3">
          <p className="text-xs text-slate-400 font-medium">{c.label}</p>
          <p className={`text-2xl font-bold mt-0.5 ${c.color}`}>{c.value}</p>
        </div>
      ))}
    </div>
  )
}

// ─── Detail Panel ───────────────────────────────────────────────────────────

function DetailPanel({ decision, onApprove, onReject, actionLoading }: {
  decision: BackendDecision
  onApprove: (d: BackendDecision) => void
  onReject: (d: BackendDecision) => void
  actionLoading: string | null
}) {
  const isPending = decision.Approval_status === 'AWAITING_APPROVAL'
  const isLoading = actionLoading === decision.case_id

  return (
    <tr>
      <td colSpan={7} className="bg-slate-50 border-b border-slate-100 px-6 py-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="space-y-2">
            <Detail label="Root Cause"       value={decision.Root_cause} />
            <Detail label="Business Impact"  value={decision.Business_impact} />
            <Detail label="Recommendation"   value={decision.recommended_action} />
          </div>
          <div className="space-y-2">
            <Detail label="Action Type"      value={decision.action_type ?? '—'} />
            <Detail label="Action ID"        value={decision.action_id || '—'} />
            <Detail label="Action Status"    value={decision.action_status ?? '—'} />
            <Detail label="Execution Status" value={decision.Execution_status ?? decision.Execution_statud ?? '—'} mono />
            <Detail label="Execution ID"     value={decision.Execution_id} mono />
            <Detail label="Executed At"      value={decision.executed_at ? formatDateTime(decision.executed_at) : 'Pending'} />
          </div>
        </div>
        {isPending && (
          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={() => onApprove(decision)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-medium transition-colors"
            >
              <ThumbsUp size={14} />
              {isLoading ? 'Processing…' : 'Approve'}
            </button>
            <button
              onClick={() => onReject(decision)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-medium transition-colors"
            >
              <ThumbsDown size={14} />
              {isLoading ? 'Processing…' : 'Reject'}
            </button>
            <span className="text-xs text-amber-600 flex items-center gap-1">
              <AlertCircle size={12} /> This decision is awaiting human review in n8n
            </span>
          </div>
        )}
      </td>
    </tr>
  )
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <span className="text-xs text-slate-400 uppercase tracking-wide">{label}: </span>
      <span className={`text-slate-700 ${mono ? 'font-mono text-xs' : ''}`}>{value}</span>
    </div>
  )
}

// ─── Main Page ──────────────────────────────────────────────────────────────

const FILTERS: { key: ApprovalFilter; label: string }[] = [
  { key: 'ALL',               label: 'All' },
  { key: 'AWAITING_APPROVAL', label: 'Pending' },
  { key: 'APPROVED',          label: 'Approved' },
  { key: 'NOT_REQUIRED',      label: 'Auto-Approved' },
  { key: 'REJECTED',          label: 'Rejected' },
]

export default function DecisionsApprovals() {
  const [decisions, setDecisions]       = useState<BackendDecision[]>([])
  const [loading, setLoading]           = useState(true)
  const [error, setError]               = useState<string | null>(null)
  const [isDemo, setIsDemo]             = useState(false)
  const [filter, setFilter]             = useState<ApprovalFilter>('ALL')
  const [expanded, setExpanded]         = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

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

  const filtered = decisions.filter(d => {
    if (filter === 'ALL') return true
    if (filter === 'NOT_REQUIRED') return d.Approval_status === 'NOT_REQUIRED' || d.Approval_status === 'AUTO_APPROVED'
    return d.Approval_status === filter
  })

  async function handleApprove(decision: BackendDecision) {
    setActionLoading(decision.case_id)
    setActionMessage(null)
    try {
      await approveDecision(decision.Execution_id, decision.case_id, decision.resume_url)
      setActionMessage({ type: 'success', text: `Decision ${decision.case_id} approved. n8n workflow resumed.` })
      setTimeout(load, 2000) // refresh after n8n processes
    } catch (e) {
      setActionMessage({ type: 'error', text: e instanceof Error ? e.message : 'Approval failed' })
    } finally {
      setActionLoading(null)
    }
  }

  async function handleReject(decision: BackendDecision) {
    const reason = window.prompt('Enter rejection reason (required):')
    if (!reason?.trim()) return
    setActionLoading(decision.case_id)
    setActionMessage(null)
    try {
      await rejectDecision(decision.Execution_id, decision.case_id, reason, decision.resume_url)
      setActionMessage({ type: 'success', text: `Decision ${decision.case_id} rejected.` })
      setTimeout(load, 2000)
    } catch (e) {
      setActionMessage({ type: 'error', text: e instanceof Error ? e.message : 'Rejection failed' })
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) return <PageLoadingState label="Loading decisions…" />
  if (error)   return <ErrorState message={error} />

  return (
    <div className="space-y-5 animate-fade-in">

      {/* Demo banner */}
      {isDemo && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
          <Database size={14} />
          <span><strong>DEMO DATA</strong> — Start <code className="text-xs bg-amber-100 px-1 rounded">backend-reference/read-server.cjs</code> on port 3002 to load live records.</span>
        </div>
      )}

      {/* Action feedback */}
      {actionMessage && (
        <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm border ${
          actionMessage.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
            : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          <AlertCircle size={14} />
          {actionMessage.text}
        </div>
      )}

      {/* KPI summary */}
      <KpiRow decisions={decisions} />

      {/* Table card */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Header + controls */}
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-slate-800">Decision Queue</h2>
            <p className="text-xs text-slate-400 mt-0.5">{filtered.length} of {decisions.length} decisions</p>
          </div>
          <button
            onClick={load}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs text-slate-600 transition-colors"
          >
            <RefreshCw size={12} /> Refresh
          </button>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 px-5 pt-3 pb-0 border-b border-slate-100 overflow-x-auto">
          {FILTERS.map(f => {
            const count = f.key === 'ALL'
              ? decisions.length
              : f.key === 'NOT_REQUIRED'
              ? decisions.filter(d => d.Approval_status === 'NOT_REQUIRED' || d.Approval_status === 'AUTO_APPROVED').length
              : decisions.filter(d => d.Approval_status === f.key).length
            return (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                  filter === f.key
                    ? 'border-teal-500 text-teal-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                {f.label} {count > 0 && <span className="ml-1 opacity-60">({count})</span>}
              </button>
            )
          })}
        </div>

        {/* Table */}
        {filtered.length === 0 ? (
          <div className="py-16">
            <EmptyState title={`No ${filter === 'ALL' ? '' : filter.toLowerCase().replace('_', ' ')} decisions`} icon={<CheckSquare size={22} className="text-slate-400" />} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" role="table">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  {['Case ID', 'Bottleneck', 'Severity', 'Confidence', 'Action', 'Status', 'Created'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                  <th className="px-4 py-3 w-10" />
                </tr>
              </thead>
              <tbody>
                {filtered.map(d => {
                  const isOpen = expanded === d.case_id
                  return (
                    <>
                      <tr
                        key={d.case_id}
                        className="border-b border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer"
                        onClick={() => setExpanded(isOpen ? null : d.case_id)}
                      >
                        <td className="px-4 py-3 font-mono text-xs text-teal-700 whitespace-nowrap">{d.case_id}</td>
                        <td className="px-4 py-3 text-slate-700 capitalize">{d.Bottleneck}</td>
                        <td className="px-4 py-3"><SeverityPill severity={d.severity} /></td>
                        <td className="px-4 py-3 text-slate-600">{Math.round(d.Confidence * 100)}%</td>
                        <td className="px-4 py-3 text-slate-500 max-w-xs">
                          <span className="line-clamp-1">{d.action_type ?? '—'}</span>
                        </td>
                        <td className="px-4 py-3"><StatusPill status={d.Approval_status} /></td>
                        <td className="px-4 py-3 text-slate-400 font-mono text-xs whitespace-nowrap">{formatDateTime(d.createdAt)}</td>
                        <td className="px-4 py-3 text-slate-400">
                          {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </td>
                      </tr>
                      {isOpen && (
                        <DetailPanel
                          key={`${d.case_id}-detail`}
                          decision={d}
                          onApprove={handleApprove}
                          onReject={handleReject}
                          actionLoading={actionLoading}
                        />
                      )}
                    </>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
