import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fetchAuditLog } from '@/services/api/auditApi'
import type { BackendAuditEntry } from '@/types'
import { PageLoadingState } from '@/components/shared/LoadingSpinner'
import { EmptyState, ErrorState } from '@/components/shared/EmptyState'
import { GlassModal, ScrollReveal, SegmentedFilterTabs, StatGlassGrid } from '@/components/shared/InteractivePrimitives'
import { useToast } from '@/components/shared/toast'
import { useRowKeyboardNav } from '@/components/shared/useRowKeyboardNav'
import { cn, formatDateTime } from '@/lib/utils'
import { ClipboardList, Download, RefreshCw, Search } from 'lucide-react'

type EventFilter = 'ALL' | 'AI_DECISION' | 'APPROVAL' | 'EXECUTION' | 'OUTCOME'

const EVENT_PILLS: EventFilter[] = ['ALL', 'AI_DECISION', 'APPROVAL', 'EXECUTION', 'OUTCOME']

const TYPE_STYLE: Record<string, string> = {
  AI_DECISION: 'bg-[#3b82f6]/12 text-[#60a5fa] border border-[#3b82f6]/25',
  APPROVAL:    'bg-[#eab308]/12 text-[#eab308] border border-[#eab308]/25',
  EXECUTION:   'bg-white/[0.06] text-[#ededed] border border-white/[0.12]',
  OUTCOME:     'bg-[#4cc38a]/12 text-[#4cc38a] border border-[#4cc38a]/25',
}

const STATUS_STYLE: Record<string, string> = {
  SUCCESS:         'bg-[#4cc38a]/12 text-[#4cc38a] border border-[#4cc38a]/25',
  APPROVED:        'bg-[#4cc38a]/12 text-[#4cc38a] border border-[#4cc38a]/25',
  REJECTED:        'bg-[#e5484d]/12 text-[#e5484d] border border-[#e5484d]/25',
  FAILED:          'bg-[#e5484d]/12 text-[#e5484d] border border-[#e5484d]/25',
  PARTIAL_SUCCESS: 'bg-[#eab308]/12 text-[#eab308] border border-[#eab308]/25',
}

export default function AuditTrail() {
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [entries, setEntries] = useState<BackendAuditEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isDemo, setIsDemo] = useState(false)
  const [eventFilter, setEventFilter] = useState<EventFilter>('ALL')
  const urlQuery = searchParams.get('q') ?? ''
  const [localSearch, setLocalSearch] = useState('')
  const [selectedEntry, setSelectedEntry] = useState<BackendAuditEntry | null>(null)
  const search = urlQuery || localSearch

  const reload = useCallback(async () => {
    try {
      const res = await fetchAuditLog()
      setEntries(res.data)
      setIsDemo(res.isDemo)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load audit log')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void fetchAuditLog()
      .then(res => {
        if (!active) return
        setEntries(res.data)
        setIsDemo(res.isDemo)
        setError(null)
      })
      .catch(err => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load audit log')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const q = search.trim().toLowerCase()
  const filtered = entries.filter(e => {
    if (eventFilter !== 'ALL' && e.event_type !== eventFilter) return false
    if (!q) return true
    return (
      String(e.audit_id ?? '').toLowerCase().includes(q) ||
      String(e.case_id ?? '').toLowerCase().includes(q) ||
      String(e.execution_id ?? '').toLowerCase().includes(q) ||
      String(e.description ?? '').toLowerCase().includes(q)
    )
  })

  const { activeIndex, setActiveIndex } = useRowKeyboardNav({
    itemCount: filtered.length,
    disabled: loading || Boolean(error) || Boolean(selectedEntry),
    onActivate: idx => {
      const target = filtered[idx]
      if (target) setSelectedEntry(target)
    },
    onRefresh: () => {
      showToast({ type: 'info', title: 'Refreshing audit log…' })
      void reload()
    },
  })

  if (loading) return <PageLoadingState label="Loading audit trail…" />
  if (error) return <ErrorState message={error} retry={() => void reload()} />

  function exportCsv() {
    const header = ['timestamp', 'audit_id', 'case_id', 'execution_id', 'event_type', 'event_status', 'description']
    const lines = [
      header.join(','),
      ...filtered.map(r =>
        [r.timestamp, r.audit_id, r.case_id, r.execution_id, r.event_type, r.event_status, r.description]
          .map(val => `"${String(val ?? '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `opspilot-audit-log-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    showToast({
      type: 'success',
      title: 'Audit log exported',
      description: `${filtered.length} entries saved to CSV`,
    })
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-normal text-[#ededed] tracking-tight">
            Audit <span className="text-[#6e6e73]">Trail</span>
          </h1>
          <p className="text-xs text-[#6e6e73] mt-1">
            Immutable compliance log across AI diagnostics, approvals, executions, and outcomes
          </p>
        </div>
        {isDemo && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-white/[0.08] bg-[#141418]/80 text-[11px] text-[#9e9ea4]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#9e9ea4]" aria-hidden="true" />
            Preview Environment · Sample log
          </span>
        )}
      </div>

      <ScrollReveal>
        <StatGlassGrid
          colsClass="grid-cols-2 sm:grid-cols-4"
          items={[
            {
              id: 'all',
              label: 'Audit events',
              value: entries.length,
              sublabel: 'Chronological',
              tone: 'text-[#ededed]',
              dotColor: '#ededed',
              barPct: 100,
              active: eventFilter === 'ALL',
              onClick: () => setEventFilter('ALL'),
              tooltip: {
                subtitle: 'audit_log stream',
                rows: [
                  { label: 'AI events', value: `${entries.filter(x => x.event_type === 'AI_DECISION').length}`, dot: '#3b82f6' },
                  { label: 'Outcomes', value: `${entries.filter(x => x.event_type === 'OUTCOME').length}`, dot: '#4cc38a' },
                ],
              },
            },
            {
              id: 'ai',
              label: 'AI diagnoses',
              value: entries.filter(x => x.event_type === 'AI_DECISION').length,
              sublabel: 'qwen3:4b',
              tone: 'text-[#60a5fa]',
              dotColor: '#3b82f6',
              barPct: entries.length ? Math.round((entries.filter(x => x.event_type === 'AI_DECISION').length / entries.length) * 100) : 0,
              active: eventFilter === 'AI_DECISION',
              onClick: () => setEventFilter(eventFilter === 'AI_DECISION' ? 'ALL' : 'AI_DECISION'),
              tooltip: {
                subtitle: 'LLM trace logs',
                rows: [
                  { label: 'Share', value: `${entries.length ? Math.round((entries.filter(x => x.event_type === 'AI_DECISION').length / entries.length) * 100) : 0}%`, dot: '#3b82f6' },
                  { label: 'Click to filter', value: 'AI_DECISION', dot: '#ededed' },
                ],
              },
            },
            {
              id: 'approvals',
              label: 'Human approvals',
              value: entries.filter(x => x.event_type === 'APPROVAL').length,
              sublabel: 'Wait resume',
              tone: 'text-[#eab308]',
              dotColor: '#eab308',
              barPct: entries.length ? Math.round((entries.filter(x => x.event_type === 'APPROVAL').length / entries.length) * 100) : 0,
              active: eventFilter === 'APPROVAL',
              onClick: () => setEventFilter(eventFilter === 'APPROVAL' ? 'ALL' : 'APPROVAL'),
              tooltip: {
                subtitle: 'Reviewer actions',
                rows: [
                  { label: 'Approvals logged', value: `${entries.filter(x => x.event_type === 'APPROVAL').length}`, dot: '#eab308' },
                  { label: 'Click to filter', value: 'APPROVAL', dot: '#ededed' },
                ],
              },
            },
            {
              id: 'outcomes',
              label: 'Outcome records',
              value: entries.filter(x => x.event_type === 'OUTCOME').length,
              sublabel: 'SLA checks',
              tone: 'text-[#4cc38a]',
              dotColor: '#4cc38a',
              barPct: entries.length ? Math.round((entries.filter(x => x.event_type === 'OUTCOME').length / entries.length) * 100) : 0,
              active: eventFilter === 'OUTCOME',
              onClick: () => setEventFilter(eventFilter === 'OUTCOME' ? 'ALL' : 'OUTCOME'),
              tooltip: {
                subtitle: 'SLA verifications',
                rows: [
                  { label: 'Outcome logs', value: `${entries.filter(x => x.event_type === 'OUTCOME').length}`, dot: '#4cc38a' },
                  { label: 'Click to filter', value: 'OUTCOME', dot: '#ededed' },
                ],
              },
            },
          ]}
        />
      </ScrollReveal>

      <ScrollReveal delayMs={40}>
        <div className="space-y-3">
          <div className="card-surface card-spotlight overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-medium text-[#ededed]">Event log</h2>
                <p className="text-xs text-[#6e6e73] mt-0.5 tabular-nums">
                  {filtered.length} of {entries.length} entries, newest first
                  <span className="hidden sm:inline text-[#52525b]"> · ↑↓ navigate · Enter open · R refresh</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial min-w-[140px]">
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
                  onClick={exportCsv}
                  disabled={filtered.length === 0}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-white/[0.08] bg-[#232328] hover:border-white/[0.16] disabled:opacity-50 text-xs text-[#9e9ea4] hover:text-[#ededed] transition-colors duration-150"
                >
                  <Download size={13} strokeWidth={1.5} /> Export CSV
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

            <SegmentedFilterTabs
              tabs={EVENT_PILLS.map(pill => ({
                key: pill,
                label: pill === 'ALL' ? 'All' : pill,
                count:
                  pill === 'ALL'
                    ? entries.length
                    : entries.filter(e => e.event_type === pill).length,
              }))}
              activeKey={eventFilter}
              onChange={setEventFilter}
            />
          </div>

          {filtered.length === 0 ? (
            <div className="card-surface">
              <EmptyState
                title="No matching audit entries"
                icon={<ClipboardList size={18} strokeWidth={1.5} className="text-[#6e6e73]" />}
              />
            </div>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div key={`${eventFilter}-${q}`} className="min-w-[890px] space-y-2" role="table">
                <div
                  className="grid grid-cols-[118px_185px_168px_98px_112px_92px_minmax(200px,1fr)] items-center gap-3 px-4 py-1.5 text-xs text-[#6e6e73]"
                  role="row"
                >
                  {['Timestamp', 'Audit ID', 'Case ID', 'Execution', 'Event type', 'Status', 'Description'].map(h => (
                    <span key={h} className="font-normal whitespace-nowrap" role="columnheader">
                      {h}
                    </span>
                  ))}
                </div>

                {filtered.map((e, idx) => (
                  <div
                    key={e.audit_id}
                    role="row"
                    data-clickable
                    data-row-index={idx}
                    style={{ '--row-delay': `${Math.min(idx, 12) * 26}ms` } as React.CSSProperties}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => setSelectedEntry(e)}
                    className={cn(
                      'glass-row glass-row-stagger card-spotlight grid grid-cols-[118px_185px_168px_98px_112px_92px_minmax(200px,1fr)] items-center gap-3 px-4 py-2.5 cursor-pointer text-sm',
                      idx === activeIndex && 'border-white/[0.28] bg-white/[0.06] ring-1 ring-white/[0.18]'
                    )}
                  >
                    <span className="text-[#6e6e73] whitespace-nowrap font-mono text-xs tabular-nums" role="cell">
                      {formatDateTime(e.timestamp || e.createdAt)}
                    </span>
                    <span className="font-mono text-xs text-[#9e9ea4] whitespace-nowrap truncate" role="cell">
                      {e.audit_id}
                    </span>
                    <span className="font-mono text-xs text-[#ededed] whitespace-nowrap truncate" role="cell">
                      {e.case_id}
                    </span>
                    <span className="font-mono text-xs text-[#6e6e73] whitespace-nowrap truncate" role="cell">
                      {e.execution_id}
                    </span>
                    <span className="whitespace-nowrap" role="cell">
                      <span className={cn('inline-flex px-2 py-0.5 rounded-md text-[11px] font-mono font-medium', TYPE_STYLE[e.event_type] ?? 'bg-white/[0.06] text-[#9e9ea4]')}>
                        {e.event_type}
                      </span>
                    </span>
                    <span className="whitespace-nowrap" role="cell">
                      <span className={cn('inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium', STATUS_STYLE[e.event_status] ?? 'bg-white/[0.06] text-[#9e9ea4]')}>
                        {e.event_status}
                      </span>
                    </span>
                    <span className="text-[#9e9ea4] text-xs line-clamp-1" role="cell">
                      {e.description}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollReveal>

      <GlassModal
        open={Boolean(selectedEntry)}
        onClose={() => setSelectedEntry(null)}
        title={selectedEntry?.audit_id ?? 'Audit event'}
        subtitle={selectedEntry ? `${selectedEntry.case_id} · Exec ${selectedEntry.execution_id}` : undefined}
        maxWidth="max-w-lg"
      >
        {selectedEntry && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <span className={cn('inline-flex px-2 py-0.5 rounded-md text-[11px] font-mono font-medium', TYPE_STYLE[selectedEntry.event_type] ?? 'bg-white/[0.06] text-[#9e9ea4]')}>
                  {selectedEntry.event_type}
                </span>
                <span className={cn('inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium', STATUS_STYLE[selectedEntry.event_status] ?? 'bg-white/[0.06] text-[#9e9ea4]')}>
                  {selectedEntry.event_status}
                </span>
              </div>
              <span className="font-mono text-[#6e6e73] tabular-nums">
                {formatDateTime(selectedEntry.timestamp || selectedEntry.createdAt)}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#141416]/75 border border-white/[0.08] leading-relaxed text-[#ededed]">
              {selectedEntry.description}
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  )
}
