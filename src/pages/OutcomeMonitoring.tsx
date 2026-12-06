import { useCallback, useEffect, useState } from 'react'
import { fetchOutcomes, submitOutcomeEvaluation } from '@/services/api/outcomesApi'
import { fetchReplenishmentRequests } from '@/services/api/replenishmentApi'
import type {
  BackendOutcomeRecord,
  BackendReplenishmentRequest,
  OutcomeEvaluationInput,
} from '@/types'
import { PageLoadingState } from '@/components/shared/LoadingSpinner'
import { EmptyState, ErrorState } from '@/components/shared/EmptyState'
import { cn, formatDateTime } from '@/lib/utils'
import {
  AlertCircle,
  CheckCircle2,
  Database,
  LineChart,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react'

const QUALITY_STYLE: Record<string, string> = {
  SUCCESS:         'bg-emerald-100 text-emerald-700 border border-emerald-200',
  PARTIAL_SUCCESS: 'bg-amber-100 text-amber-700 border border-amber-200',
  MIXED_RESULTS:   'bg-orange-100 text-orange-700 border border-orange-200',
  REGRESSION:      'bg-red-100 text-red-700 border border-red-200',
  FAILED:          'bg-red-100 text-red-700 border border-red-200',
  NO_IMPROVEMENT:  'bg-slate-100 text-slate-700 border border-slate-200',
}

export default function OutcomeMonitoring() {
  const [outcomes, setOutcomes] = useState<BackendOutcomeRecord[]>([])
  const [requests, setRequests] = useState<BackendReplenishmentRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isDemo, setIsDemo] = useState(false)

  // Evaluation form state
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [form, setForm] = useState<OutcomeEvaluationInput>({
    request_id: '',
    case_id: '',
    before_metrics: {
      shortage_percent: 12,
      processing_time: 8,
      complaints_change_percent: 15,
    },
    after_metrics: {
      shortage_percent: 4,
      processing_time: 5.5,
      complaints_change_percent: 4,
    },
  })

  const reload = useCallback(async () => {
    try {
      const [outRes, reqRes] = await Promise.all([
        fetchOutcomes(),
        fetchReplenishmentRequests(),
      ])
      setOutcomes(outRes.data)
      setRequests(reqRes.data)
      setIsDemo(outRes.isDemo)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load outcomes')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void Promise.all([fetchOutcomes(), fetchReplenishmentRequests()])
      .then(([outRes, reqRes]) => {
        if (!active) return
        setOutcomes(outRes.data)
        setRequests(reqRes.data)
        setIsDemo(outRes.isDemo)
        setError(null)
      })
      .catch(err => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load outcomes')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  function handleSelectRequest(requestId: string) {
    const match = requests.find(r => r.request_id === requestId)
    if (!match) {
      setForm(prev => ({ ...prev, request_id: requestId }))
      return
    }
    setForm(prev => ({
      ...prev,
      request_id: match.request_id,
      case_id: match.case_id,
      before_metrics: {
        ...prev.before_metrics,
        shortage_percent: Number(match.shortage_percent ?? prev.before_metrics.shortage_percent),
      },
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.request_id.trim() || !form.case_id.trim()) {
      setFeedback({ type: 'error', text: 'Both Request ID and Case ID are required.' })
      return
    }
    const nums = [
      form.before_metrics.shortage_percent,
      form.before_metrics.processing_time,
      form.before_metrics.complaints_change_percent,
      form.after_metrics.shortage_percent,
      form.after_metrics.processing_time,
      form.after_metrics.complaints_change_percent,
    ]
    if (nums.some(v => !Number.isFinite(v) || v < 0)) {
      setFeedback({ type: 'error', text: 'All before/after metrics must be non-negative numbers (≥ 0).' })
      return
    }

    setSubmitting(true)
    setFeedback(null)
    try {
      const resp = await submitOutcomeEvaluation({
        ...form,
        request_id: form.request_id.trim(),
        case_id: form.case_id.trim(),
      })
      setFeedback({
        type: 'success',
        text: `Outcome evaluated for ${resp.request_id}: ${resp.outcome ?? 'RECORDED'} — request status updated to ${resp.request_status}.`,
      })
      setShowForm(false)
      await reload()
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Outcome submission failed',
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <PageLoadingState label="Loading outcome monitoring…" />
  if (error) return <ErrorState message={error} retry={() => void reload()} />

  const successCount = outcomes.filter(
    o => o.outcome_quality === 'SUCCESS' || o.outcome === 'SUCCESS'
  ).length
  const successRate = outcomes.length
    ? Math.round((successCount / outcomes.length) * 1000) / 10
    : 0
  const avgShortageDelta = outcomes.length
    ? Math.round((outcomes.reduce((a, o) => a + Number(o.shortage_improvement || 0), 0) / outcomes.length) * 10) / 10
    : 0
  const avgTimeDelta = outcomes.length
    ? Math.round((outcomes.reduce((a, o) => a + Number(o.processing_time_improvement || 0), 0) / outcomes.length) * 10) / 10
    : 0

  return (
    <div className="space-y-5 animate-fade-in">
      {isDemo && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
          <Database size={14} />
          <span>
            <strong>DEMO DATA</strong> — Start <code className="text-xs bg-amber-100 px-1 rounded">backend-reference/read-server.cjs</code> to load live outcome evaluations.
          </span>
        </div>
      )}

      {feedback && (
        <div
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
          role="status"
        >
          {feedback.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Evaluated Outcomes', value: outcomes.length, color: 'text-slate-800' },
          { label: 'Target Success Rate', value: `${successRate}%`, color: 'text-emerald-600' },
          { label: 'Avg Shortage Reduction', value: `${avgShortageDelta > 0 ? '-' : ''}${Math.abs(avgShortageDelta)}%`, color: 'text-teal-600' },
          { label: 'Avg Time Improvement', value: `${avgTimeDelta} min`, color: 'text-sky-600' },
        ].map(c => (
          <div key={c.label} className="bg-white rounded-xl border border-slate-200 px-4 py-3">
            <p className="text-xs text-slate-400 font-medium">{c.label}</p>
            <p className={`text-2xl font-bold mt-0.5 ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* Record Outcome Evaluation Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-teal-200 p-5 shadow-sm space-y-4"
        >
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Record Outcome Evaluation</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Submits before/after metrics to <code className="font-mono">/webhook/operations_outcome</code> to evaluate targets (≤5% shortage, ≤6 min processing, ≤10% complaints) and close the request.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-slate-400 hover:text-slate-600"
              aria-label="Close form"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pick Existing Request
              </label>
              <select
                value={form.request_id}
                onChange={e => handleSelectRequest(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-teal-500"
              >
                <option value="">Select a replenishment request…</option>
                {requests.map(r => (
                  <option key={r.request_id} value={r.request_id}>
                    {r.request_id} ({r.request_status} · {r.shortage_percent}% shortage)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Request ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.request_id}
                onChange={e => setForm(prev => ({ ...prev, request_id: e.target.value }))}
                placeholder="REQ-384"
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 focus:outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Case ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.case_id}
                onChange={e => setForm(prev => ({ ...prev, case_id: e.target.value }))}
                placeholder="CASE-..."
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Before Execution</p>
              <div className="grid grid-cols-3 gap-2">
                <MetricInput
                  label="Shortage %"
                  value={form.before_metrics.shortage_percent}
                  onChange={v => setForm(p => ({ ...p, before_metrics: { ...p.before_metrics, shortage_percent: v } }))}
                />
                <MetricInput
                  label="Proc. Time"
                  value={form.before_metrics.processing_time}
                  onChange={v => setForm(p => ({ ...p, before_metrics: { ...p.before_metrics, processing_time: v } }))}
                />
                <MetricInput
                  label="Complaints %"
                  value={form.before_metrics.complaints_change_percent}
                  onChange={v => setForm(p => ({ ...p, before_metrics: { ...p.before_metrics, complaints_change_percent: v } }))}
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-600">After Execution</p>
              <div className="grid grid-cols-3 gap-2">
                <MetricInput
                  label="Shortage %"
                  value={form.after_metrics.shortage_percent}
                  onChange={v => setForm(p => ({ ...p, after_metrics: { ...p.after_metrics, shortage_percent: v } }))}
                />
                <MetricInput
                  label="Proc. Time"
                  value={form.after_metrics.processing_time}
                  onChange={v => setForm(p => ({ ...p, after_metrics: { ...p.after_metrics, processing_time: v } }))}
                />
                <MetricInput
                  label="Complaints %"
                  value={form.after_metrics.complaints_change_percent}
                  onChange={v => setForm(p => ({ ...p, after_metrics: { ...p.after_metrics, complaints_change_percent: v } }))}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-medium transition-colors"
            >
              {submitting ? 'Evaluating in n8n…' : 'Submit Outcome Evaluation'}
            </button>
          </div>
        </form>
      )}

      {/* Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Outcome Records</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {outcomes.length} evaluated operations from <code className="font-mono">operations_outcomes</code>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowForm(v => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium transition-colors"
            >
              <Plus size={13} /> Record Outcome
            </button>
            <button
              type="button"
              onClick={() => void reload()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs text-slate-600 transition-colors"
            >
              <RefreshCw size={12} /> Refresh
            </button>
          </div>
        </div>

        {outcomes.length === 0 ? (
          <div className="py-14">
            <EmptyState title="No outcome records yet" icon={<LineChart size={22} className="text-slate-400" />} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" role="table">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  {['Request / Case', 'Shortage (Before → After)', 'Time (Before → After)', 'Complaints (Before → After)', 'Targets Met', 'Quality', 'Evaluated'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {outcomes.map(o => (
                  <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-teal-700">{o.request_id}</div>
                      <div className="font-mono text-[11px] text-slate-400">{o.case_id}</div>
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span className="font-mono text-slate-700">{o.shortage_before}% → {o.shortage_after}%</span>
                      <DeltaBadge value={o.shortage_improvement} unit="%" />
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span className="font-mono text-slate-700">{o.processing_time_before} → {o.processing_time_after}</span>
                      <DeltaBadge value={o.processing_time_improvement} unit="m" />
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span className="font-mono text-slate-700">{o.complaints_before}% → {o.complaints_after}%</span>
                      <DeltaBadge value={o.complaint_improvement} unit="%" />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {o.successful_metrics}/{o.total_metrics}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${QUALITY_STYLE[o.outcome_quality] ?? QUALITY_STYLE[o.outcome] ?? 'bg-slate-100 text-slate-600'}`}>
                        {o.outcome_quality || o.outcome}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap font-mono text-xs">
                      {formatDateTime(o.evaluated_at || o.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function MetricInput({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (n: number) => void
}) {
  return (
    <div>
      <label className="block text-[11px] text-slate-500 mb-1">{label}</label>
      <input
        type="number"
        min={0}
        step="0.1"
        value={value}
        onChange={e => onChange(parseFloat(e.target.value) || 0)}
        className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-teal-500"
      />
    </div>
  )
}

function DeltaBadge({ value, unit }: { value: number; unit: string }) {
  const n = Number(value || 0)
  return (
    <span
      className={cn(
        'ml-1.5 font-mono text-[11px] font-medium',
        n > 0 ? 'text-emerald-600' : n < 0 ? 'text-red-600' : 'text-slate-400'
      )}
    >
      ({n > 0 ? `-${n}` : n < 0 ? `+${Math.abs(n)}` : '0'}{unit})
    </span>
  )
}
