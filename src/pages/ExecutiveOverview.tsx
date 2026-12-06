import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { KpiCard } from '@/components/shared/KpiCard'
import { PageLoadingState } from '@/components/shared/LoadingSpinner'
import { ErrorState } from '@/components/shared/EmptyState'
import { fetchExecutiveOverview } from '@/services/api/overviewApi'
import type { BackendDecision, ChartDataPoint, KpiMetric } from '@/types'
import { ArrowRight, Database, RefreshCw } from 'lucide-react'
import { formatDateTime } from '@/lib/utils'

const RISK_COLORS = ['#22c55e', '#f59e0b', '#f97316', '#ef4444']

export default function ExecutiveOverview() {
  const [metrics, setMetrics] = useState<KpiMetric[]>([])
  const [timeline, setTimeline] = useState<ChartDataPoint[]>([])
  const [riskDist, setRiskDist] = useState<ChartDataPoint[]>([])
  const [outcomeStats, setOutcomeStats] = useState<ChartDataPoint[]>([])
  const [recentDecisions, setRecentDecisions] = useState<BackendDecision[]>([])
  const [isDemo, setIsDemo] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      const data = await fetchExecutiveOverview()
      setMetrics(data.metrics)
      setTimeline(data.timeline)
      setRiskDist(data.riskDist)
      setOutcomeStats(data.outcomeStats)
      setRecentDecisions(data.recentDecisions)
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
        setRecentDecisions(data.recentDecisions)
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

  if (loading) return <PageLoadingState label="Loading executive overview…" />
  if (error) return <ErrorState message={error} retry={() => void reload()} />

  return (
    <div className="space-y-6 animate-fade-in">
      {isDemo && (
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
          <div className="flex items-center gap-2">
            <Database size={14} />
            <span>
              <strong>DEMO DATA</strong> — Start <code className="text-xs bg-amber-100 px-1 rounded">backend-reference/read-server.cjs</code> to aggregate live operational metrics.
            </span>
          </div>
          <button
            type="button"
            onClick={() => void reload()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-xs font-medium"
          >
            <RefreshCw size={11} /> Retry
          </button>
        </div>
      )}

      {/* ── KPI Grid ──────────────────────────────────────────────── */}
      <section aria-labelledby="kpi-heading">
        <div className="flex items-center justify-between mb-3">
          <h2 id="kpi-heading" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Live Operational KPIs
          </h2>
          {!isDemo && (
            <button
              type="button"
              onClick={() => void reload()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs text-slate-600"
            >
              <RefreshCw size={12} /> Refresh
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {metrics.map(m => (
            <KpiCard key={m.id} metric={m} />
          ))}
        </div>
      </section>

      {/* ── Chart Row 1 ───────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section
          className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5"
          aria-labelledby="ops-volume-heading"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 id="ops-volume-heading" className="text-sm font-semibold text-slate-800">
                Decisions &amp; Replenishments Timeline
              </h2>
              <p className="text-xs text-slate-400">
                {isDemo ? 'Demo weekly throughput' : 'Recent active dates — AI decisions vs replenishment actions'}
              </p>
            </div>
            <span className="text-xs bg-slate-100 text-slate-500 px-2 py-1 rounded-full">
              {isDemo ? 'Demo' : 'Live DB'}
            </span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={timeline} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradSubmitted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#14b8a6" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradResolved" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 12 }}
                labelStyle={{ fontWeight: 600, color: '#334155' }}
              />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
              <Area type="monotone" dataKey="value" name={isDemo ? 'Submitted' : 'Decisions'} stroke="#14b8a6" strokeWidth={2} fill="url(#gradSubmitted)" />
              <Area type="monotone" dataKey="secondary" name={isDemo ? 'Resolved' : 'Replenishments'} stroke="#3b82f6" strokeWidth={2} fill="url(#gradResolved)" />
            </AreaChart>
          </ResponsiveContainer>
        </section>

        <section
          className="bg-white rounded-xl border border-slate-200 p-5"
          aria-labelledby="risk-dist-heading"
        >
          <div className="mb-4">
            <h2 id="risk-dist-heading" className="text-sm font-semibold text-slate-800">
              Severity Distribution
            </h2>
            <p className="text-xs text-slate-400">Across recorded AI decisions</p>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie
                data={riskDist}
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={70}
                paddingAngle={3}
                dataKey="value"
              >
                {riskDist.map((_, idx) => (
                  <Cell key={idx} fill={RISK_COLORS[idx % RISK_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 12 }}
                formatter={v => [`${v ?? 0}%`, '']}
              />
            </PieChart>
          </ResponsiveContainer>
          <ul className="space-y-1.5 mt-2" aria-label="Risk level legend">
            {riskDist.map((d, idx) => (
              <li key={d.label} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ background: RISK_COLORS[idx] }}
                    aria-hidden="true"
                  />
                  <span className="text-slate-600">{d.label}</span>
                </span>
                <span className="font-medium text-slate-800">
                  {d.value}% {d.secondary !== undefined ? `(${d.secondary})` : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* ── Chart Row 2 + Recent Decisions ────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section
          className="bg-white rounded-xl border border-slate-200 p-5"
          aria-labelledby="outcome-heading"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 id="outcome-heading" className="text-sm font-semibold text-slate-800">
                {isDemo ? 'Success Rate Trend' : 'Recent Outcome Target Achievement'}
              </h2>
              <p className="text-xs text-slate-400">
                {isDemo ? 'Weekly success % vs avg resolution hours' : 'Targets met (%) vs shortage reduction (%) by request'}
              </p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={outcomeStats} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} domain={[0, 100]} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 12 }}
                labelStyle={{ fontWeight: 600, color: '#334155' }}
              />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
              <Bar yAxisId="left" dataKey="value" name={isDemo ? 'Success Rate (%)' : 'Targets Met (%)'} fill="#14b8a6" radius={[4, 4, 0, 0]} maxBarSize={42} />
              <Bar yAxisId="right" dataKey="secondary" name={isDemo ? 'Avg Resolution (hrs)' : 'Shortage Delta (%)'} fill="#cbd5e1" radius={[4, 4, 0, 0]} maxBarSize={42} />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">Recent AI Decisions</h2>
              <p className="text-xs text-slate-400">Latest cases processed by n8n + Ollama</p>
            </div>
            <Link
              to="/decisions"
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-600 hover:text-teal-700"
            >
              View queue <ArrowRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recentDecisions.map(d => (
              <div key={d.case_id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-teal-700">{d.case_id}</span>
                    <span className="capitalize text-slate-700 font-medium">{d.Bottleneck}</span>
                  </div>
                  <p className="text-slate-400 truncate mt-0.5">{d.recommended_action}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                    {d.Approval_status}
                  </span>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    {formatDateTime(d.createdAt)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
