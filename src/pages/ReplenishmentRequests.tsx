import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ALLOWED_REPLENISHMENT_STATUSES,
  fetchReplenishmentRequests,
  updateReplenishmentStatus,
} from '@/services/api/replenishmentApi'
import type { BackendReplenishmentRequest, ReplenishmentStatusValue } from '@/types'
import { PageLoadingState } from '@/components/shared/LoadingSpinner'
import { EmptyState, ErrorState } from '@/components/shared/EmptyState'
import { GlassModal, ScrollReveal, SegmentedFilterTabs, StatGlassGrid } from '@/components/shared/InteractivePrimitives'
import { useToast } from '@/components/shared/toast'
import { useRowKeyboardNav } from '@/components/shared/useRowKeyboardNav'
import { cn, formatDateTime, replenishmentStatusStyle, severityPillStyle } from '@/lib/utils'
import {
  Edit3,
  PackageOpen,
  RefreshCw,
  Search,
} from 'lucide-react'

type StatusFilter = 'ALL' | ReplenishmentStatusValue

const FILTER_TABS: Array<{ key: StatusFilter; label: string }> = [
  { key: 'ALL',          label: 'All' },
  { key: 'ORDER_PLACED', label: 'Order placed' },
  { key: 'IN_PROGRESS',  label: 'In progress' },
  { key: 'RECEIVED',     label: 'Received' },
  { key: 'COMPLETED',    label: 'Completed' },
  { key: 'REJECTED',     label: 'Rejected' },
  { key: 'CANCELLED',    label: 'Cancelled' },
]

export default function ReplenishmentRequests() {
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [requests, setRequests] = useState<BackendReplenishmentRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isDemo, setIsDemo] = useState(false)
  const [filter, setFilter] = useState<StatusFilter>('ALL')
  const urlQuery = searchParams.get('q') ?? ''
  const [localSearch, setLocalSearch] = useState('')
  const search = urlQuery || localSearch

  const [editing, setEditing] = useState<BackendReplenishmentRequest | null>(null)
  const [nextStatus, setNextStatus] = useState<ReplenishmentStatusValue>('IN_PROGRESS')
  const [updateReason, setUpdateReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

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
  }

  async function handleStatusSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!editing) return
    if (!updateReason.trim()) {
      showToast({
        type: 'error',
        title: 'Update reason required',
        description: 'Enter a brief note for n8n workflow validation',
      })
      return
    }

    setSubmitting(true)
    try {
      const resp = await updateReplenishmentStatus({
        request_id: editing.request_id,
        request_status: nextStatus,
        update_reason: updateReason.trim(),
      })
      showToast({
        type: 'success',
        title: `${resp.request_id} → ${resp.request_status}`,
        description: updateReason.trim(),
      })
      setEditing(null)
      await reload()
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Could not update request',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const q = search.trim().toLowerCase()
  const filtered = requests.filter(r => {
    if (filter !== 'ALL' && r.request_status !== filter) return false
    if (!q) return true
    return (
      String(r.request_id ?? '').toLowerCase().includes(q) ||
      String(r.case_id ?? '').toLowerCase().includes(q) ||
      String(r.bottleneck ?? '').toLowerCase().includes(q) ||
      String(r.recommended_action ?? '').toLowerCase().includes(q)
    )
  })

  const { activeIndex, setActiveIndex } = useRowKeyboardNav({
    itemCount: filtered.length,
    disabled: loading || Boolean(error) || Boolean(editing),
    onActivate: idx => {
      const target = filtered[idx]
      if (target) openEditor(target)
    },
    onRefresh: () => {
      showToast({ type: 'info', title: 'Refreshing replenishment queue…' })
      void reload()
    },
  })

  if (loading) return <PageLoadingState label="Loading replenishment requests…" />
  if (error) return <ErrorState message={error} retry={() => void reload()} />

  const openCount = requests.filter(
    r => !['COMPLETED', 'CANCELLED', 'REJECTED'].includes(r.request_status)
  ).length
  const completedCount = requests.filter(r => r.request_status === 'COMPLETED').length
  const orderPlacedCount = requests.filter(r => r.request_status === 'ORDER_PLACED').length
  const avgShortage = requests.length
    ? Math.round((requests.reduce((a, r) => a + Number(r.shortage_percent || 0), 0) / requests.length) * 10) / 10
    : 0

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-normal text-[#ededed] tracking-tight">
            Replenishment <span className="text-[#6e6e73]">Requests</span>
          </h1>
          <p className="text-xs text-[#6e6e73] mt-1">
            Inventory procurement lifecycle synced with n8n status transitions
          </p>
        </div>
        {isDemo && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-white/[0.08] bg-[#141418]/80 text-[11px] text-[#9e9ea4]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#9e9ea4]" aria-hidden="true" />
            Preview Environment · Simulated lifecycle
          </span>
        )}
      </div>

      <ScrollReveal>
        <StatGlassGrid
          colsClass="grid-cols-2 sm:grid-cols-5"
          items={[
            {
              id: 'all',
              label: 'Total requests',
              value: requests.length,
              sublabel: 'All statuses',
              tone: 'text-[#ededed]',
              dotColor: '#ededed',
              barPct: 100,
              active: filter === 'ALL',
              onClick: () => setFilter('ALL'),
              tooltip: {
                subtitle: 'replenishment_requests',
                rows: [
                  { label: 'Open active', value: `${openCount}`, dot: '#3b82f6' },
                  { label: 'Completed', value: `${completedCount}`, dot: '#4cc38a' },
                ],
              },
            },
            {
              id: 'open',
              label: 'Open queue',
              value: openCount,
              sublabel: `${requests.length ? Math.round((openCount / requests.length) * 100) : 0}% active`,
              tone: 'text-[#60a5fa]',
              dotColor: '#3b82f6',
              barPct: requests.length ? Math.round((openCount / requests.length) * 100) : 0,
              active: filter === 'CREATED',
              onClick: () => setFilter(filter === 'CREATED' ? 'ALL' : 'CREATED'),
              tooltip: {
                subtitle: 'In-flight restock',
                rows: [
                  { label: 'Unclosed POs', value: `${openCount}`, dot: '#3b82f6' },
                  { label: 'Click to view', value: 'CREATED', dot: '#eab308' },
                ],
              },
            },
            {
              id: 'order-placed',
              label: 'Order placed',
              value: orderPlacedCount,
              sublabel: `${requests.length ? Math.round((orderPlacedCount / requests.length) * 100) : 0}% share`,
              tone: 'text-[#ededed]',
              dotColor: '#a855f7',
              barPct: requests.length ? Math.round((orderPlacedCount / requests.length) * 100) : 0,
              active: filter === 'ORDER_PLACED',
              onClick: () => setFilter(filter === 'ORDER_PLACED' ? 'ALL' : 'ORDER_PLACED'),
              tooltip: {
                subtitle: 'Supplier PO dispatched',
                rows: [
                  { label: 'Orders placed', value: `${orderPlacedCount}`, dot: '#a855f7' },
                  { label: 'Awaiting dock', value: `${orderPlacedCount}`, dot: '#eab308' },
                ],
              },
            },
            {
              id: 'completed',
              label: 'Completed',
              value: completedCount,
              sublabel: `${requests.length ? Math.round((completedCount / requests.length) * 100) : 0}% closed`,
              tone: 'text-[#4cc38a]',
              dotColor: '#4cc38a',
              barPct: requests.length ? Math.round((completedCount / requests.length) * 100) : 0,
              active: filter === 'COMPLETED',
              onClick: () => setFilter(filter === 'COMPLETED' ? 'ALL' : 'COMPLETED'),
              tooltip: {
                subtitle: 'Fulfilled & verified',
                rows: [
                  { label: 'Closed POs', value: `${completedCount}`, dot: '#4cc38a' },
                  { label: 'Completion', value: `${requests.length ? Math.round((completedCount / requests.length) * 100) : 0}%`, dot: '#ededed' },
                ],
              },
            },
            {
              id: 'shortage',
              label: 'Mean shortage',
              value: `${avgShortage}%`,
              sublabel: 'Target <= 5%',
              tone: 'text-[#eab308]',
              dotColor: '#eab308',
              barPct: Math.min(100, Math.round(avgShortage * 4)),
              tooltip: {
                subtitle: 'Inventory gap pressure',
                rows: [
                  { label: 'Mean shortage', value: `${avgShortage}%`, dot: '#eab308' },
                  { label: 'SLA threshold', value: '5.0%', dot: '#4cc38a' },
                ],
              },
            },
          ]}
        />
      </ScrollReveal>

      <GlassModal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Update status — ${editing.request_id}` : 'Update status'}
        subtitle={editing ? `Case ${editing.case_id} · Current: ${editing.request_status}` : undefined}
        maxWidth="max-w-xl"
      >
        {editing && (
          <form onSubmit={handleStatusSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-[#141416]/75 border border-white/[0.08] text-xs space-y-1">
              <p className="text-[#9e9ea4] capitalize">{editing.bottleneck}</p>
              <p className="text-[#6e6e73]">{editing.recommended_action}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="next-status" className="block text-xs font-medium text-[#9e9ea4] mb-1.5">
                  New status
                </label>
                <select
                  id="next-status"
                  value={nextStatus}
                  onChange={e => setNextStatus(e.target.value as ReplenishmentStatusValue)}
                  className="w-full h-9 px-3 text-sm text-[#ededed] rounded-lg border border-white/[0.08] bg-[#232328] focus:outline-none focus:border-white/[0.24]"
                >
                  {ALLOWED_REPLENISHMENT_STATUSES.map(s => (
                    <option key={s} value={s} className="bg-[#1A1A1D]">
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="update-reason" className="block text-xs font-medium text-[#9e9ea4] mb-1.5">
                  Update reason <span className="text-[#e5484d]">*</span>
                </label>
                <input
                  id="update-reason"
                  type="text"
                  value={updateReason}
                  onChange={e => setUpdateReason(e.target.value)}
                  placeholder="Supplier shipment received at Warehouse B"
                  className="w-full h-9 px-3 text-sm text-[#ededed] placeholder:text-[#6e6e73] rounded-lg border border-white/[0.08] bg-[#232328] focus:outline-none focus:border-white/[0.24]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-8 px-3.5 rounded-lg border border-white/[0.08] text-xs font-medium text-[#9e9ea4] hover:bg-white/[0.05]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-8 px-4 rounded-lg bg-[#ededed] hover:bg-white disabled:opacity-50 text-[#111113] text-xs font-medium transition-colors duration-150"
              >
                {submitting ? 'Updating…' : 'Save status'}
              </button>
            </div>
          </form>
        )}
      </GlassModal>

      <ScrollReveal delayMs={60}>
        <div className="space-y-3">
          <div className="card-surface card-spotlight overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1">
                <h2 className="text-sm font-medium text-[#ededed]">Replenishment queue</h2>
                <p className="text-xs text-[#6e6e73] mt-0.5 tabular-nums">
                  {filtered.length} of {requests.length} requests
                  <span className="hidden sm:inline text-[#52525b]"> · ↑↓ navigate · Enter update · R refresh</span>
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
                    className="h-8 pl-8 pr-3 text-xs text-[#ededed] placeholder:text-[#6e6e73] rounded-lg border border-white/[0.08] bg-[#232328] focus:outline-none focus:border-white/[0.24] w-full sm:w-48"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void reload()}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-white/[0.08] bg-[#232328] hover:border-white/[0.16] text-xs text-[#9e9ea4] hover:text-[#ededed] transition-colors duration-150 flex-shrink-0"
                >
                  <RefreshCw size={13} strokeWidth={1.5} /> Refresh
                </button>
              </div>
            </div>

            <SegmentedFilterTabs
              tabs={FILTER_TABS.map(tab => ({
                key: tab.key,
                label: tab.label,
                count:
                  tab.key === 'ALL'
                    ? requests.length
                    : requests.filter(r => r.request_status === tab.key).length,
              }))}
              activeKey={filter}
              onChange={setFilter}
            />
          </div>

          {filtered.length === 0 ? (
            <div className="card-surface">
              <EmptyState
                title="No matching replenishment requests"
                icon={<PackageOpen size={18} strokeWidth={1.5} className="text-[#6e6e73]" />}
              />
            </div>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div key={`${filter}-${q}`} className="min-w-[940px] space-y-2" role="table">
                <div
                  className="grid grid-cols-[105px_168px_95px_70px_80px_122px_minmax(160px,1fr)_118px_88px] items-center gap-3 px-4 py-1.5 text-xs text-[#6e6e73]"
                  role="row"
                >
                  {['Request ID', 'Case ID', 'Bottleneck', 'Shortage', 'Priority', 'Status', 'Note', 'Updated', 'Action'].map(h => (
                    <span key={h} className="font-normal whitespace-nowrap" role="columnheader">
                      {h}
                    </span>
                  ))}
                </div>

                {filtered.map((r, idx) => (
                  <div
                    key={r.request_id}
                    role="row"
                    data-clickable
                    data-row-index={idx}
                    style={{ '--row-delay': `${Math.min(idx, 12) * 26}ms` } as React.CSSProperties}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => openEditor(r)}
                    className={cn(
                      'glass-row glass-row-stagger card-spotlight grid grid-cols-[105px_168px_95px_70px_80px_122px_minmax(160px,1fr)_118px_88px] items-center gap-3 px-4 py-2.5 cursor-pointer text-sm',
                      idx === activeIndex && 'border-white/[0.28] bg-white/[0.06] ring-1 ring-white/[0.18]'
                    )}
                  >
                    <span className="font-mono text-xs font-medium text-[#ededed] whitespace-nowrap truncate" role="cell">
                      {r.request_id}
                    </span>
                    <span className="font-mono text-xs text-[#6e6e73] whitespace-nowrap truncate" role="cell">
                      {r.case_id}
                    </span>
                    <span className="text-xs text-[#ededed] capitalize whitespace-nowrap truncate" role="cell">
                      {r.bottleneck}
                    </span>
                    <span className="font-mono text-xs text-[#ededed] tabular-nums" role="cell">
                      {r.shortage_percent}%
                    </span>
                    <span role="cell">
                      <span className={cn('inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium', severityPillStyle(r.priority === 'Normal' ? 'Low' : r.priority))}>
                        {r.priority}
                      </span>
                    </span>
                    <span role="cell">
                      <span className={cn('inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap', replenishmentStatusStyle(r.request_status))}>
                        {r.request_status}
                      </span>
                    </span>
                    <span className="text-xs text-[#6e6e73] line-clamp-1" role="cell">
                      {r.update_reason || r.recommended_action}
                    </span>
                    <span className="text-[#6e6e73] font-mono text-xs whitespace-nowrap tabular-nums" role="cell">
                      {formatDateTime(r.updated_at || r.updatedAt)}
                    </span>
                    <span className="whitespace-nowrap" role="cell" onClick={e => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => openEditor(r)}
                        className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-white/[0.08] bg-[#232328] hover:border-white/[0.2] text-xs font-medium text-[#9e9ea4] hover:text-[#ededed] transition-colors duration-150"
                      >
                        <Edit3 size={12} strokeWidth={1.5} /> Update
                      </button>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollReveal>
    </div>
  )
}
