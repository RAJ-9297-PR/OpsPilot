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
import { GlassModal, ScrollReveal, StatGlassGrid } from '@/components/shared/InteractivePrimitives'
import { useToast } from '@/components/shared/toast'
import { useRowKeyboardNav } from '@/components/shared/useRowKeyboardNav'
import { cn, formatDateTime, outcomeQualityStyle } from '@/lib/utils'
import {
  LineChart,
  Plus,
  RefreshCw,
} from 'lucide-react'

export default function OutcomeMonitoring() {
  const { showToast } = useToast()
  const [outcomes, setOutcomes] = useState<BackendOutcomeRecord[]>([])
  const [requests, setRequests] = useState<BackendReplenishmentRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isDemo, setIsDemo] = useState(false)

  const [showForm, setShowForm] = useState(false)
  const [selectedOutcome, setSelectedOutcome] = useState<BackendOutcomeRecord | null>(null)
  const [submitting, setSubmitting] = useState(false)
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
      showToast({ type: 'error', title: 'Missing IDs', description: 'Both Request ID and Case ID are required' })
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
      showToast({ type: 'error', title: 'Invalid metric', description: 'All before and after metrics must be 0 or greater' })
      return
    }

    setSubmitting(true)
    try {
      const resp = await submitOutcomeEvaluation({
        ...form,
        request_id: form.request_id.trim(),
        case_id: form.case_id.trim(),
      })
      showToast({
        type: 'success',
        title: `Outcome ${resp.request_id}: ${resp.outcome ?? 'RECORDED'}`,
        description: `Request status set to ${resp.request_status}`,
      })
      setShowForm(false)
      await reload()
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Outcome submission failed',
        description: err instanceof Error ? err.message : 'Check n8n workflow status',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const { activeIndex, setActiveIndex } = useRowKeyboardNav({
    itemCount: outcomes.length,
    disabled: loading || Boolean(error) || showForm || Boolean(selectedOutcome),
    onActivate: idx => {
      const target = outcomes[idx]
      if (target) setSelectedOutcome(target)
    },
    onRefresh: () => {
      showToast({ type: 'info', title: 'Refreshing outcome records…' })
      void reload()
    },
  })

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
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-normal text-[#ededed] tracking-tight">
            Outcome <span className="text-[#6e6e73]">Monitoring</span>
          </h1>
          <p className="text-xs text-[#6e6e73] mt-1">
            Post-execution SLA comparison and automated replenishment closure
          </p>
        </div>
        {isDemo && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-white/[0.08] bg-[#141418]/80 text-[11px] text-[#9e9ea4]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#9e9ea4]" aria-hidden="true" />
            Preview Environment · Simulated SLA records
          </span>
        )}
      </div>

      <ScrollReveal>
        <StatGlassGrid
          colsClass="grid-cols-2 sm:grid-cols-4"
          items={[
            {
              id: 'evaluated',
              label: 'Evaluated outcomes',
              value: outcomes.length,
              sublabel: `${requests.length} requests`,
              tone: 'text-[#ededed]',
              dotColor: '#ededed',
              barPct: 100,
              tooltip: {
                subtitle: 'operations_outcomes',
                rows: [
                  { label: 'Passed SLA', value: `${successCount}`, dot: '#4cc38a' },
                  { label: 'Partial / Other', value: `${outcomes.length - successCount}`, dot: '#eab308' },
                ],
              },
            },
            {
              id: 'hit-rate',
              label: 'Target hit rate',
              value: `${successRate}%`,
              sublabel: `${successCount}/${outcomes.length}`,
              tone: 'text-[#4cc38a]',
              dotColor: '#4cc38a',
              barPct: Math.round(successRate),
              tooltip: {
                subtitle: 'SLA verification rate',
                rows: [
                  { label: 'Shortage <= 5%', value: 'Target', dot: '#4cc38a' },
                  { label: 'Cycle <= 6 min', value: 'Target', dot: '#3b82f6' },
                ],
              },
            },
            {
              id: 'shortage-delta',
              label: 'Mean shortage change',
              value: `${avgShortageDelta > 0 ? '-' : ''}${Math.abs(avgShortageDelta)}%`,
              sublabel: 'Before vs after',
              tone: 'text-[#60a5fa]',
              dotColor: '#3b82f6',
              barPct: Math.min(100, Math.round(Math.abs(avgShortageDelta) * 5)),
              tooltip: {
                subtitle: 'Inventory recovery',
                rows: [
                  { label: 'Mean delta', value: `${avgShortageDelta > 0 ? '-' : ''}${Math.abs(avgShortageDelta)}%`, dot: '#3b82f6' },
                  { label: 'Evaluations', value: `${outcomes.length}`, dot: '#4cc38a' },
                ],
              },
            },
            {
              id: 'time-saved',
              label: 'Mean time saved',
              value: `${avgTimeDelta} min`,
              sublabel: 'Cycle delta',
              tone: 'text-[#ededed]',
              dotColor: '#eab308',
              barPct: Math.min(100, Math.round(Math.abs(avgTimeDelta) * 10)),
              tooltip: {
                subtitle: 'Processing recovery',
                rows: [
                  { label: 'Cycle saved', value: `${avgTimeDelta} min`, dot: '#eab308' },
                  { label: 'Complaint SLA', value: '<= 10%', dot: '#4cc38a' },
                ],
              },
            },
          ]}
        />
      </ScrollReveal>

      <GlassModal
        open={showForm}
        onClose={() => setShowForm(false)}
        title="Record outcome evaluation"
        subtitle="Evaluates SLA targets (5% max shortage, 6 min max cycle, 10% max complaints) in n8n"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#9e9ea4] mb-1.5">
                Existing request
              </label>
              <select
                value={form.request_id}
                onChange={e => handleSelectRequest(e.target.value)}
                className="w-full h-9 px-3 text-sm text-[#ededed] rounded-lg border border-white/[0.08] bg-[#232328] focus:outline-none focus:border-white/[0.24]"
              >
                <option value="" className="bg-[#1A1A1D]">Select request…</option>
                {requests.map(r => (
                  <option key={r.request_id} value={r.request_id} className="bg-[#1A1A1D]">
                    {r.request_id} ({r.request_status} · {r.shortage_percent}%)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#9e9ea4] mb-1.5">
                Request ID <span className="text-[#e5484d]">*</span>
              </label>
              <input
                type="text"
                value={form.request_id}
                onChange={e => setForm(prev => ({ ...prev, request_id: e.target.value }))}
                placeholder="REQ-384"
                className="w-full h-9 px-3 text-sm font-mono text-[#ededed] rounded-lg border border-white/[0.08] bg-[#232328] focus:outline-none focus:border-white/[0.24]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#9e9ea4] mb-1.5">
                Case ID <span className="text-[#e5484d]">*</span>
              </label>
              <input
                type="text"
                value={form.case_id}
                onChange={e => setForm(prev => ({ ...prev, case_id: e.target.value }))}
                placeholder="CASE-..."
                className="w-full h-9 px-3 text-sm font-mono text-[#ededed] rounded-lg border border-white/[0.08] bg-[#232328] focus:outline-none focus:border-white/[0.24]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-white/[0.08]">
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[#6e6e73]">Before execution</p>
              <div className="grid grid-cols-3 gap-2">
                <MetricInput label="Shortage %" value={form.before_metrics.shortage_percent} onChange={v => setForm(p => ({ ...p, before_metrics: { ...p.before_metrics, shortage_percent: v } }))} />
                <MetricInput label="Cycle (min)" value={form.before_metrics.processing_time} onChange={v => setForm(p => ({ ...p, before_metrics: { ...p.before_metrics, processing_time: v } }))} />
                <MetricInput label="Complaints %" value={form.before_metrics.complaints_change_percent} onChange={v => setForm(p => ({ ...p, before_metrics: { ...p.before_metrics, complaints_change_percent: v } }))} />
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[#4cc38a]">After execution</p>
              <div className="grid grid-cols-3 gap-2">
                <MetricInput label="Shortage %" value={form.after_metrics.shortage_percent} onChange={v => setForm(p => ({ ...p, after_metrics: { ...p.after_metrics, shortage_percent: v } }))} />
                <MetricInput label="Cycle (min)" value={form.after_metrics.processing_time} onChange={v => setForm(p => ({ ...p, after_metrics: { ...p.after_metrics, processing_time: v } }))} />
                <MetricInput label="Complaints %" value={form.after_metrics.complaints_change_percent} onChange={v => setForm(p => ({ ...p, after_metrics: { ...p.after_metrics, complaints_change_percent: v } }))} />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="h-8 px-3.5 rounded-lg border border-white/[0.08] text-xs font-medium text-[#9e9ea4] hover:bg-white/[0.05]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-8 px-4 rounded-lg bg-[#ededed] hover:bg-white disabled:opacity-50 text-[#111113] text-xs font-medium transition-colors duration-150"
            >
              {submitting ? 'Evaluating…' : 'Submit evaluation'}
            </button>
          </div>
        </form>
      </GlassModal>

      <ScrollReveal delayMs={60}>
        <div className="space-y-3">
          <div className="card-surface card-spotlight overflow-hidden">
            <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-medium text-[#ededed]">Outcome records</h2>
                <p className="text-xs text-[#6e6e73] mt-0.5 tabular-nums">
                  {outcomes.length} evaluated operations
                  <span className="hidden sm:inline text-[#52525b]"> · ↑↓ navigate · Enter open · R refresh</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(v => !v)}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#ededed] hover:bg-white text-[#111113] text-xs font-medium transition-colors duration-150"
                >
                  <Plus size={14} strokeWidth={1.75} /> Record outcome
                </button>
                <button
                  type="button"
                  onClick={() => void reload()}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-white/[0.08] bg-[#232328] hover:border-white/[0.16] text-xs text-[#9e9ea4] hover:text-[#ededed] transition-colors duration-150"
                >
                  <RefreshCw size={13} strokeWidth={1.5} /> Refresh
                </button>
              </div>
            </div>
          </div>

          {outcomes.length === 0 ? (
            <div className="card-surface">
              <EmptyState title="No outcome records yet" icon={<LineChart size={18} strokeWidth={1.5} className="text-[#6e6e73]" />} />
            </div>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div className="min-w-[840px] space-y-2" role="table">
                <div
                  className="grid grid-cols-[minmax(160px,1.2fr)_minmax(140px,1fr)_minmax(125px,1fr)_minmax(130px,1fr)_80px_96px_120px] items-center gap-3 px-4 py-1.5 text-xs text-[#6e6e73]"
                  role="row"
                >
                  {['Request & case', 'Shortage', 'Cycle time', 'Complaints', 'Targets met', 'Quality', 'Evaluated'].map(h => (
                    <span key={h} className="font-normal whitespace-nowrap" role="columnheader">
                      {h}
                    </span>
                  ))}
                </div>

                {outcomes.map((o, idx) => (
                  <div
                    key={o.id}
                    role="row"
                    data-clickable
                    data-row-index={idx}
                    style={{ '--row-delay': `${Math.min(idx, 12) * 26}ms` } as React.CSSProperties}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => setSelectedOutcome(o)}
                    className={cn(
                      'glass-row glass-row-stagger card-spotlight grid grid-cols-[minmax(160px,1.2fr)_minmax(140px,1fr)_minmax(125px,1fr)_minmax(130px,1fr)_80px_96px_120px] items-center gap-3 px-4 py-2.5 cursor-pointer text-sm',
                      idx === activeIndex && 'border-white/[0.28] bg-white/[0.06] ring-1 ring-white/[0.18]'
                    )}
                  >
                    <div className="whitespace-nowrap min-w-0" role="cell">
                      <div className="font-mono text-xs font-medium text-[#ededed] truncate">{o.request_id}</div>
                      <div className="font-mono text-[11px] text-[#6e6e73] truncate">{o.case_id}</div>
                    </div>
                    <div className="text-xs whitespace-nowrap tabular-nums" role="cell">
                      <span className="font-mono text-[#ededed]">{o.shortage_before}% → {o.shortage_after}%</span>
                      <DeltaBadge value={o.shortage_improvement} unit="%" />
                    </div>
                    <div className="text-xs whitespace-nowrap tabular-nums" role="cell">
                      <span className="font-mono text-[#ededed]">{o.processing_time_before} → {o.processing_time_after}</span>
                      <DeltaBadge value={o.processing_time_improvement} unit="m" />
                    </div>
                    <div className="text-xs whitespace-nowrap tabular-nums" role="cell">
                      <span className="font-mono text-[#ededed]">{o.complaints_before}% → {o.complaints_after}%</span>
                      <DeltaBadge value={o.complaint_improvement} unit="%" />
                    </div>
                    <div className="font-mono text-xs text-[#ededed] tabular-nums" role="cell">
                      {o.successful_metrics}/{o.total_metrics}
                    </div>
                    <div role="cell">
                      <span className={cn('inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap', outcomeQualityStyle(o.outcome_quality || o.outcome))}>
                        {o.outcome_quality || o.outcome}
                      </span>
                    </div>
                    <div className="text-[#6e6e73] whitespace-nowrap font-mono text-xs tabular-nums" role="cell">
                      {formatDateTime(o.evaluated_at || o.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollReveal>

      <GlassModal
        open={Boolean(selectedOutcome)}
        onClose={() => setSelectedOutcome(null)}
        title={selectedOutcome ? `Outcome ${selectedOutcome.request_id}` : 'Outcome detail'}
        subtitle={selectedOutcome ? `${selectedOutcome.case_id} · ${formatDateTime(selectedOutcome.evaluated_at || selectedOutcome.createdAt)}` : undefined}
        maxWidth="max-w-lg"
      >
        {selectedOutcome && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <span className={cn('inline-flex px-2.5 py-0.5 rounded-md text-xs font-medium', outcomeQualityStyle(selectedOutcome.outcome_quality || selectedOutcome.outcome))}>
                {selectedOutcome.outcome_quality || selectedOutcome.outcome}
              </span>
              <span className="font-mono text-[#ededed] tabular-nums">
                {selectedOutcome.successful_metrics}/{selectedOutcome.total_metrics} SLA targets met
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Shortage', before: `${selectedOutcome.shortage_before}%`, after: `${selectedOutcome.shortage_after}%`, delta: selectedOutcome.shortage_improvement, unit: '%' },
                { label: 'Cycle time', before: `${selectedOutcome.processing_time_before}m`, after: `${selectedOutcome.processing_time_after}m`, delta: selectedOutcome.processing_time_improvement, unit: 'm' },
                { label: 'Complaints', before: `${selectedOutcome.complaints_before}%`, after: `${selectedOutcome.complaints_after}%`, delta: selectedOutcome.complaint_improvement, unit: '%' },
              ].map(m => (
                <div key={m.label} className="p-3 rounded-xl bg-[#141416]/75 border border-white/[0.08] space-y-1">
                  <p className="text-[11px] text-[#6e6e73]">{m.label}</p>
                  <p className="font-mono text-[#ededed] tabular-nums">{m.before} → {m.after}</p>
                  <DeltaBadge value={m.delta} unit={m.unit} />
                </div>
              ))}
            </div>
          </div>
        )}
      </GlassModal>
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
      <label className="block text-[11px] text-[#6e6e73] mb-1">{label}</label>
      <input
        type="number"
        min={0}
        step="0.1"
        value={value}
        onChange={e => onChange(parseFloat(e.target.value) || 0)}
        className="w-full h-9 px-2.5 text-sm text-[#ededed] rounded-lg border border-white/[0.08] bg-[#232328] focus:outline-none focus:border-white/[0.24] tabular-nums"
      />
    </div>
  )
}

function DeltaBadge({ value, unit }: { value: number; unit: string }) {
  const n = Number(value || 0)
  return (
    <span
      className={cn(
        'ml-1.5 font-mono text-[11px]',
        n > 0 ? 'text-[#4cc38a]' : n < 0 ? 'text-[#e5484d]' : 'text-[#6e6e73]'
      )}
    >
      ({n > 0 ? `-${n}` : n < 0 ? `+${Math.abs(n)}` : '0'}{unit})
    </span>
  )
}
