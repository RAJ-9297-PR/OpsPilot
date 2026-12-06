import { useCallback, useEffect, useState } from 'react'
import { fetchAuditLog } from '@/services/api/auditApi'
import type { BackendAuditEntry } from '@/types'
import { PageLoadingState } from '@/components/shared/LoadingSpinner'
import { EmptyState, ErrorState } from '@/components/shared/EmptyState'
import { cn, formatDateTime } from '@/lib/utils'
import { ClipboardList, Database, Download, RefreshCw, Search } from 'lucide-react'

type EventFilter = 'ALL' | 'AI_DECISION' | 'APPROVAL' | 'EXECUTION' | 'OUTCOME'

const EVENT_PILLS: EventFilter[] = ['ALL', 'AI_DECISION', 'APPROVAL', 'EXECUTION', 'OUTCOME']

const TYPE_STYLE: Record<string, string> = {
  AI_DECISION: 'bg-sky-100 text-sky-700',
  APPROVAL:    'bg-amber-100 text-amber-700',
  EXECUTION:   'bg-teal-100 text-teal-700',
  OUTCOME:     'bg-indigo-100 text-indigo-700',
}

const STATUS_STYLE: Record<string, string> = {
  SUCCESS:         'bg-emerald-100 text-emerald-700',
  APPROVED:        'bg-emerald-100 text-emerald-700',
  REJECTED:        'bg-red-100 text-red-700',
  FAILED:          'bg-red-100 text-red-700',
  PARTIAL_SUCCESS: 'bg-amber-100 text-amber-700',
}

export default function AuditTrail() {
  const [entries, setEntries] = useState<BackendAuditEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isDemo, setIsDemo] = useState(false)
  const [eventFilter, setEventFilter] = useState<EventFilter>('ALL')
  const [search, setSearch] = useState('')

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

  if (loading) return <PageLoadingState label="Loading audit trail…" />
  if (error) return <ErrorState message={error} retry={() => void reload()} />

  const q = search.trim().toLowerCase()
  const filtered = entries.filter(e => {
    if (eventFilter !== 'ALL' && e.event_type !== eventFilter) return false
    if (!q) return true
    return (
      e.audit_id.toLowerCase().includes(q) ||
      e.case_id.toLowerCase().includes(q) ||
      String(e.execution_id).toLowerCase().includes(q) ||
      e.description.toLowerCase().includes(q)
    )
  })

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
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {isDemo && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
          <Database size={14} />
          <span>
            <strong>DEMO DATA</strong> — Start <code className="text-xs bg-amber-100 px-1 rounded">backend-reference/read-server.cjs</code> to load live audit entries.
          </span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Audit Trail</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {filtered.length} of {entries.length} entries — sorted newest first
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Filter by case, audit ID, text…"
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-teal-500 w-56"
              />
            </div>

            <button
              type="button"
              onClick={exportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 text-xs text-slate-600 transition-colors"
            >
              <Download size={12} /> Export CSV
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

        {/* Event Type Tabs */}
        <div className="flex gap-1 px-5 pt-3 pb-0 border-b border-slate-100 overflow-x-auto">
          {EVENT_PILLS.map(pill => {
            const count =
              pill === 'ALL'
                ? entries.length
                : entries.filter(e => e.event_type === pill).length
            return (
              <button
                key={pill}
                type="button"
                onClick={() => setEventFilter(pill)}
                className={cn(
                  'px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap',
                  eventFilter === pill
                    ? 'border-teal-500 text-teal-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                )}
              >
                {pill} {count > 0 && <span className="ml-1 opacity-60">({count})</span>}
              </button>
            )
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="py-14">
            <EmptyState
              title="No matching audit entries"
              icon={<ClipboardList size={22} className="text-slate-400" />}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" role="table">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  {['Timestamp', 'Audit ID', 'Case ID', 'Execution', 'Event Type', 'Status', 'Description'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map(e => (
                  <tr key={e.audit_id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap font-mono text-xs">
                      {formatDateTime(e.timestamp || e.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {e.audit_id}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-teal-700 whitespace-nowrap">
                      {e.case_id}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {e.execution_id}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={cn('inline-flex px-2 py-0.5 rounded-full text-xs font-mono font-medium', TYPE_STYLE[e.event_type] ?? 'bg-slate-100 text-slate-600')}>
                        {e.event_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={cn('inline-flex px-2 py-0.5 rounded-full text-xs font-medium', STATUS_STYLE[e.event_status] ?? 'bg-slate-100 text-slate-600')}>
                        {e.event_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 text-xs max-w-md">
                      <span className="line-clamp-2">{e.description}</span>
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
