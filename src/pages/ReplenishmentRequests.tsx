import { useCallback, useEffect, useState } from 'react'
import {
  ALLOWED_REPLENISHMENT_STATUSES,
  fetchReplenishmentRequests,
  updateReplenishmentStatus,
} from '@/services/api/replenishmentApi'
import type { BackendReplenishmentRequest, ReplenishmentStatusValue } from '@/types'
import { PageLoadingState } from '@/components/shared/LoadingSpinner'
import { EmptyState, ErrorState } from '@/components/shared/EmptyState'
import { formatDateTime } from '@/lib/utils'
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Edit3,
  PackageOpen,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'

type StatusFilter = 'ALL' | ReplenishmentStatusValue

const STATUS_STYLE: Record<string, string> = {
  CREATED:      'bg-slate-100 text-slate-700 border border-slate-200',
  ORDER_PLACED: 'bg-sky-100 text-sky-700 border border-sky-200',
  IN_PROGRESS:  'bg-amber-100 text-amber-700 border border-amber-200',
  RECEIVED:     'bg-indigo-100 text-indigo-700 border border-indigo-200',
  COMPLETED:    'bg-emerald-100 text-emerald-700 border border-emerald-200',
  CANCELLED:    'bg-slate-100 text-slate-500 border border-slate-200',
  REJECTED:     'bg-red-100 text-red-700 border border-red-200',
}

const PRIORITY_STYLE: Record<string, string> = {
  Low:      'bg-slate-100 text-slate-600',
  Normal:   'bg-sky-50 text-sky-700',
  High:     'bg-orange-100 text-orange-700',
  Critical: 'bg-red-100 text-red-700 font-semibold',
}

const FILTER_TABS: Array<{ key: StatusFilter; label: string }> = [
  { key: 'ALL',          label: 'All' },
  { key: 'ORDER_PLACED', label: 'Order Placed' },
  { key: 'IN_PROGRESS',  label: 'In Progress' },
  { key: 'RECEIVED',     label: 'Received' },
  { key: 'COMPLETED',    label: 'Completed' },
  { key: 'REJECTED',     label: 'Rejected' },
  { key: 'CANCELLED',    label: 'Cancelled' },
]

export default function ReplenishmentRequests() {
  const [requests, setRequests] = useState<BackendReplenishmentRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isDemo, setIsDemo] = useState(false)
  const [filter, setFilter] = useState<StatusFilter>('ALL')
  const [search, setSearch] = useState('')

  // Update-status editor state
  const [editing, setEditing] = useState<BackendReplenishmentRequest | null>(null)
  const [nextStatus, setNextStatus] = useState<ReplenishmentStatusValue>('IN_PROGRESS')
  const [updateReason, setUpdateReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const reload = useCallback(async () => {
    try {
      const res = await fetchReplenishmentRequests()
      setRequests(res.data)
      setIsDemo(res.isDemo)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load replenishment requests')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void fetchReplenishmentRequests()
      .then(res => {
        if (!active) return
        setRequests(res.data)
        setIsDemo(res.isDemo)
        setError(null)
      })
      .catch(err => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load replenishment requests')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  function openEditor(req: BackendReplenishmentRequest) {
    setEditing(req)
    const fallbackNext: ReplenishmentStatusValue =
      req.request_status === 'ORDER_PLACED'
        ? 'IN_PROGRESS'
        : req.request_status === 'IN_PROGRESS'
        ? 'RECEIVED'
        : 'COMPLETED'
    setNextStatus(fallbackNext)
    setUpdateReason('')
    setFeedback(null)
  }

  async function handleStatusSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!editing) return
    if (!updateReason.trim()) {
      setFeedback({ type: 'error', text: 'Update reason is required by n8n workflow validation.' })
      return
    }

    setSubmitting(true)
    setFeedback(null)
    try {
      const resp = await updateReplenishmentStatus({
        request_id: editing.request_id,
        request_status: nextStatus,
        update_reason: updateReason.trim(),
      })
      setFeedback({
        type: 'success',
        text: `${resp.request_id} updated to ${resp.request_status}.`,
      })
      setEditing(null)
      await reload()
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Status update failed',
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <PageLoadingState label="Loading replenishment requests…" />
  if (error) return <ErrorState message={error} retry={() => void reload()} />

  const q = search.trim().toLowerCase()
  const filtered = requests.filter(r => {
    if (filter !== 'ALL' && r.request_status !== filter) return false
    if (!q) return true
    return (
      r.request_id.toLowerCase().includes(q) ||
      r.case_id.toLowerCase().includes(q) ||
      r.bottleneck.toLowerCase().includes(q) ||
      r.recommended_action.toLowerCase().includes(q)
    )
  })

  const openCount = requests.filter(
    r => !['COMPLETED', 'CANCELLED', 'REJECTED'].includes(r.request_status)
  ).length
  const completedCount = requests.filter(r => r.request_status === 'COMPLETED').length
  const orderPlacedCount = requests.filter(r => r.request_status === 'ORDER_PLACED').length
  const avgShortage = requests.length
    ? Math.round((requests.reduce((a, r) => a + Number(r.shortage_percent || 0), 0) / requests.length) * 10) / 10
    : 0

  return (
    <div className="space-y-5 animate-fade-in">
      {isDemo && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
          <Database size={14} />
          <span>
            <strong>DEMO DATA</strong> — Start <code className="text-xs bg-amber-100 px-1 rounded">backend-reference/read-server.cjs</code> to inspect live replenishment records.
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

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total Requests', value: requests.length, color: 'text-slate-800' },
          { label: 'Active / Open', value: openCount, color: 'text-teal-600' },
          { label: 'Order Placed', value: orderPlacedCount, color: 'text-sky-600' },
          { label: 'Completed', value: completedCount, color: 'text-emerald-600' },
          { label: 'Avg Shortage', value: `${avgShortage}%`, color: 'text-amber-600' },
        ].map(card => (
          <div key={card.label} className="bg-white rounded-xl border border-slate-200 px-4 py-3">
            <p className="text-xs text-slate-400 font-medium">{card.label}</p>
            <p className={`text-2xl font-bold mt-0.5 ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Inline Status Update Drawer */}
      {editing && (
        <form
          onSubmit={handleStatusSubmit}
          className="bg-white rounded-xl border border-teal-200 p-5 shadow-sm space-y-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-800">
                Update Replenishment Status — <span className="font-mono text-teal-700">{editing.request_id}</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Case <span className="font-mono">{editing.case_id}</span> · Current status:{' '}
                <strong>{editing.request_status}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-slate-400 hover:text-slate-600"
              aria-label="Close status editor"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="next-status" className="block text-xs font-semibold text-slate-700 mb-1">
                New Status
              </label>
              <select
                id="next-status"
                value={nextStatus}
                onChange={e => setNextStatus(e.target.value as ReplenishmentStatusValue)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              >
                {ALLOWED_REPLENISHMENT_STATUSES.map(s => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="update-reason" className="block text-xs font-semibold text-slate-700 mb-1">
                Update Reason <span className="text-red-500">*</span>
              </label>
              <input
                id="update-reason"
                type="text"
                value={updateReason}
                onChange={e => setUpdateReason(e.target.value)}
                placeholder="e.g., Supplier shipment arrived at Warehouse B"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-medium transition-colors"
            >
              {submitting ? 'Updating via n8n…' : 'Save Status Update'}
            </button>
          </div>
        </form>
      )}

      {/* Main Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-slate-800">Replenishment Requests</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {filtered.length} of {requests.length} requests
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search ID, case, action…"
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-teal-500 w-52"
              />
            </div>
            <button
              type="button"
              onClick={() => void reload()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs text-slate-600 transition-colors"
            >
              <RefreshCw size={12} /> Refresh
            </button>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex gap-1 px-5 pt-3 pb-0 border-b border-slate-100 overflow-x-auto">
          {FILTER_TABS.map(tab => {
            const count =
              tab.key === 'ALL'
                ? requests.length
                : requests.filter(r => r.request_status === tab.key).length
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                  filter === tab.key
                    ? 'border-teal-500 text-teal-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                {tab.label} {count > 0 && <span className="ml-1 opacity-60">({count})</span>}
              </button>
            )
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="py-14">
            <EmptyState
              title="No matching replenishment requests"
              icon={<PackageOpen size={22} className="text-slate-400" />}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" role="table">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  {['Request ID', 'Case ID', 'Bottleneck', 'Shortage', 'Priority', 'Status', 'Reason / Note', 'Updated', 'Action'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map(r => (
                  <tr key={r.request_id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-teal-700 whitespace-nowrap">
                      {r.request_id}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {r.case_id}
                    </td>
                    <td className="px-4 py-3 text-slate-700 capitalize whitespace-nowrap">
                      {r.bottleneck}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-medium text-slate-700">
                      {r.shortage_percent}%
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${PRIORITY_STYLE[r.priority] ?? 'bg-slate-100 text-slate-600'}`}>
                        {r.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${STATUS_STYLE[r.request_status] ?? 'bg-slate-100 text-slate-600'}`}>
                        {r.request_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 max-w-xs">
                      <span className="line-clamp-2">{r.update_reason || r.recommended_action}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 font-mono text-xs whitespace-nowrap">
                      {formatDateTime(r.updated_at || r.updatedAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditor(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:border-teal-400 hover:text-teal-700 text-xs font-medium text-slate-600 transition-colors"
                      >
                        <Edit3 size={12} /> Update
                      </button>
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
