import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { InteractiveN8nCanvas } from '@/components/workflow/InteractiveN8nCanvas'
import { GlassModal, ScrollReveal } from '@/components/shared/InteractivePrimitives'
import { checkPlatformHealth } from '@/services/api/healthApi'
import { cn } from '@/lib/utils'
import type { ServiceHealthItem } from '@/types'
import {
  ArrowUpRight,
  Bot,
  Check,
  Copy,
  Database,
  Layers,
  RefreshCw,
  Webhook,
  Workflow,
} from 'lucide-react'

type DetailTab = 'tools' | 'webhooks' | 'tables'

interface StackItem {
  id: string
  category: string
  title: string
  badge: string
  icon: React.ElementType
  accent: string
  summary: string
  details: string[]
  endpoint?: string
  route?: string
}

const TOOLS_ITEMS: StackItem[] = [
  {
    id: 'n8n',
    category: 'Orchestration',
    title: 'n8n Workflow Engine',
    badge: '79 nodes · :5678',
    icon: Workflow,
    accent: '#eab308',
    summary:
      'Self-hosted workflow automation driving all webhook ingestion, JavaScript KPI calculation, governance gating, webhook-resumed Wait approvals, and native Data Table writes.',
    details: [
      'Consolidated 79-node graph (68 connections) running in the n8n backend',
      'Wait node suspends high-risk decisions until human approval webhook resumes',
      'Deterministic responseMode: responseNode across all channels',
    ],
  },
  {
    id: 'ollama',
    category: 'Local AI',
    title: 'Ollama · qwen3:4b',
    badge: '127.0.0.1:11434',
    icon: Bot,
    accent: '#a855f7',
    summary:
      'Private local LLM inference node generating structured root-cause diagnoses, business impact assessments, confidence scores, and recommended actions.',
    details: [
      'Enforces JSON Schema response format for strict downstream parsing',
      'Runs fully locally with zero outbound data transfer',
      'Evaluated alongside quantitative KPI anomaly counts',
    ],
  },
  {
    id: 'sqlite',
    category: 'Persistence',
    title: 'SQLite & Read Bridge',
    badge: '4 tables · :3002',
    icon: Database,
    accent: '#4cc38a',
    summary:
      'n8n writes directly into ~/.n8n/database.sqlite across 4 Data Tables. A lightweight Node.js bridge (read-server.cjs) serves read queries over /api/data.',
    details: [
      'Clean read/write separation: UI never mutates SQLite directly',
      'Instant sub-10ms reads proxied cleanly by Vite',
      'Powers live counts in Sidebar, Overview charts, and compliance logs',
    ],
  },
  {
    id: 'frontend',
    category: 'Dashboard',
    title: 'React 19 · Vite 8 · Tailwind',
    badge: 'TS 7 · Recharts',
    icon: Layers,
    accent: '#3b82f6',
    summary:
      'Control-room UI crafted with React 19, TypeScript, Tailwind CSS v4, Radix UI, Recharts, Lucide icons, Oxlint, and Unslop true-graphite glass tokens.',
    details: [
      'Dual Vite reverse proxy (/api/n8n & /api/data) avoids CORS friction',
      'IBM Plex Sans & JetBrains Mono tabular telemetry typography',
      'Cursor spotlight + frosted glassmorphism modals across operational views',
    ],
  },
]

const WEBHOOK_ITEMS: StackItem[] = [
  {
    id: 'wh-ops',
    category: 'POST Webhook',
    title: '/webhook/operations',
    badge: 'ASYNC / WAIT',
    icon: Webhook,
    accent: '#eab308',
    endpoint: '/webhook/operations',
    route: '/analyze',
    summary:
      'Main analysis trigger: computes KPI ratios, invokes Ollama qwen3:4b, checks high-risk rules, and either pauses at the Wait checkpoint or creates a replenishment request.',
    details: [
      'Reads 7 baseline inputs from the Analyze operation form',
      'Logs AI_DECISION, APPROVAL, and EXECUTION events to audit_log',
      'Deduplicates active case_id entries before supplier PO creation',
    ],
  },
  {
    id: 'wh-rep',
    category: 'PATCH Webhook',
    title: '/webhook/replenishment-requests/status',
    badge: 'SYNC',
    icon: Webhook,
    accent: '#3b82f6',
    endpoint: '/webhook/replenishment-requests/status',
    route: '/replenishment',
    summary:
      'Validates and commits lifecycle status updates (CREATED → IN_PROGRESS → ORDER_PLACED → RECEIVED → COMPLETED / CANCELLED / REJECTED) cleanly inside n8n.',
    details: [
      'Verifies target request exists in replenishment_requests before update',
      'Requires explicit audit reason string on every transition',
      'Returns HTTP 404 JSON envelope if request_id is unknown',
    ],
  },
  {
    id: 'wh-out',
    category: 'POST Webhook',
    title: '/webhook/operations_outcome',
    badge: 'SYNC',
    icon: Webhook,
    accent: '#4cc38a',
    endpoint: '/webhook/operations_outcome',
    route: '/outcomes',
    summary:
      'Evaluates before vs after operational KPIs against SLA thresholds (<= 5% shortage, <= 6m cycle, <= 10% complaints), persists outcome quality, and closes linked requests.',
    details: [
      'Calculates shortage, processing time, and complaint improvement deltas',
      'Classifies attainment across target thresholds automatically',
      'Closes out completed replenishment_requests rows atomically',
    ],
  },
]

const TABLE_ITEMS: StackItem[] = [
  {
    id: 'tbl-dec',
    category: 'SQLite Table',
    title: 'operations_decisions',
    badge: 'ID: A7FbIqNQIwiifI2w',
    icon: Database,
    accent: '#eab308',
    route: '/decisions',
    summary: 'Stores every AI diagnosis, severity classification, confidence score, recommended action, and approval state.',
    details: ['Queried live via read-server.cjs', 'Drives Overview metrics and human approval queue'],
  },
  {
    id: 'tbl-rep',
    category: 'SQLite Table',
    title: 'replenishment_requests',
    badge: 'ID: I0IRp7rRoPOkKZZj',
    icon: Database,
    accent: '#3b82f6',
    route: '/replenishment',
    summary: 'Tracks generated supplier PO queues, shortage percentages, order IDs, and lifecycle transition reasons.',
    details: ['Updated exclusively via PATCH /webhook/replenishment-requests/status', 'Linked cleanly via case_id'],
  },
  {
    id: 'tbl-out',
    category: 'SQLite Table',
    title: 'operations_outcomes',
    badge: 'ID: x1NbwAuVVQ1vlqkR',
    icon: Database,
    accent: '#4cc38a',
    route: '/outcomes',
    summary: 'Captures post-execution SLA evaluations, improvement percentages, and target attainment scores.',
    details: ['Evaluated inside Evaluate Outcome node', 'Displayed in ExecutiveOverview SLA charts'],
  },
  {
    id: 'tbl-aud',
    category: 'SQLite Table',
    title: 'audit_log',
    badge: 'ID: NTgBB7BJVDIL4dP5',
    icon: Database,
    accent: '#a855f7',
    route: '/audit',
    summary: 'Immutable chronological event ledger across AI inference, human approvals, supplier execution, and outcome checks.',
    details: ['Searchable and CSV-exportable in Audit Trail', 'Written automatically at each workflow milestone'],
  },
]

export default function BackendArchitecture() {
  const [health, setHealth] = useState<ServiceHealthItem[]>([])
  const [checking, setChecking] = useState(true)
  const [activeTab, setActiveTab] = useState<DetailTab>('tools')
  const [selectedItem, setSelectedItem] = useState<StackItem | null>(null)
  const [copied, setCopied] = useState(false)

  const probe = useCallback(async () => {
    setChecking(true)
    try {
      const items = await checkPlatformHealth()
      setHealth(items)
    } finally {
      setChecking(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void checkPlatformHealth()
      .then(items => {
        if (active) setHealth(items)
      })
      .finally(() => {
        if (active) setChecking(false)
      })
    return () => { active = false }
  }, [])

  const currentItems =
    activeTab === 'tools' ? TOOLS_ITEMS : activeTab === 'webhooks' ? WEBHOOK_ITEMS : TABLE_ITEMS

  function handleCopy(text: string) {
    void navigator.clipboard?.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1400)
  }

  return (
    <div className="space-y-4 animate-fade-in pb-4">
      {/* Compact Header & Live Service Telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-normal tracking-tight text-[#ededed]">
              Backend & <span className="text-[#6e6e73]">workflow</span>
            </h1>
            {health.some(h => h.status === 'not_connected') && (
              <span className="inline-flex items-center gap-1.5 h-6 px-2 rounded-md border border-white/[0.08] bg-[#141418]/80 text-[11px] text-[#9e9ea4]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#9e9ea4]" aria-hidden="true" />
                Preview Environment
              </span>
            )}
          </div>
          {health.some(h => h.status === 'not_connected') && (
            <p className="text-[11px] text-[#6e6e73] mt-1">
              Local automation services are not exposed in this hosted environment.
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
          {health.map(item => {
            const label =
              item.status === 'online'
                ? 'Online'
                : item.status === 'not_connected'
                ? 'Not Connected'
                : 'Offline'
            const dotCls =
              item.status === 'online'
                ? 'bg-[#4cc38a]'
                : item.status === 'not_connected'
                ? 'bg-[#6e6e73]'
                : 'bg-[#e5484d]'
            return (
              <div
                key={item.name}
                title={item.detail}
                className="inline-flex items-center justify-between gap-2 h-8 sm:h-7 px-2.5 rounded-lg card-surface text-[11px] min-w-0"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', dotCls)} />
                  <span className="text-[#9e9ea4] truncate">{item.name}</span>
                </span>
                <span className="font-mono text-[10px] text-[#6e6e73] flex-shrink-0">
                  {label}
                </span>
              </div>
            )
          })}
          <button
            type="button"
            onClick={() => void probe()}
            className="inline-flex items-center justify-center gap-1.5 h-8 sm:h-7 px-2.5 rounded-lg glass-panel text-[11px] text-[#9e9ea4] hover:text-[#ededed] active:scale-95 transition-all duration-150"
          >
            <RefreshCw size={11} className={checking ? 'spinner' : ''} />
            Probe
          </button>
        </div>
      </div>

      {/* Hero Stage: Real-feel Interactive n8n Workflow */}
      <ScrollReveal>
        <InteractiveN8nCanvas />
      </ScrollReveal>

      {/* Compact Clickable Frosted-Glass Architecture Dock */}
      <ScrollReveal delayMs={40}>
        <section className="glass-panel card-spotlight p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#141416]/70 backdrop-blur-md border border-white/[0.08]">
              {[
                { key: 'tools' as const,    label: 'Tools & stack (4)' },
                { key: 'webhooks' as const, label: 'Webhook API (3)' },
                { key: 'tables' as const,   label: 'Data tables (4)' },
              ].map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    'h-7 px-3 rounded-md text-xs font-medium transition-colors duration-150',
                    activeTab === tab.key
                      ? 'bg-[#2a2a30]/90 text-[#ededed]'
                      : 'text-[#6e6e73] hover:text-[#9e9ea4]'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <span className="font-mono text-[11px] text-[#6e6e73]">
              Click any card to inspect details
            </span>
          </div>

          <div
            className={cn(
              'grid gap-2.5',
              currentItems.length === 3
                ? 'grid-cols-1 md:grid-cols-3'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            )}
          >
            {currentItems.map(item => {
              const Icon = item.icon
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="text-left rounded-xl bg-[#141416]/55 backdrop-blur-md hover:bg-white/[0.06] border border-white/[0.09] hover:border-white/[0.2] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] px-3.5 py-3 flex items-center justify-between gap-3 transition-all duration-150 group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${item.accent}18`, color: item.accent }}
                    >
                      <Icon size={15} strokeWidth={1.6} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#ededed] truncate group-hover:text-white">
                        {item.title}
                      </p>
                      <p className="font-mono text-[10px] text-[#6e6e73] truncate">{item.badge}</p>
                    </div>
                  </div>
                  <ArrowUpRight
                    size={13}
                    className="text-[#6e6e73] group-hover:text-[#ededed] transition-colors flex-shrink-0"
                  />
                </button>
              )
            })}
          </div>
        </section>
      </ScrollReveal>

      {/* Frosted Glassmorphism Detail Modal */}
      <GlassModal
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={selectedItem?.title ?? ''}
        subtitle={selectedItem ? `${selectedItem.category} · ${selectedItem.badge}` : undefined}
        maxWidth="max-w-lg"
      >
        {selectedItem && (
          <div className="space-y-4 text-xs">
            <p className="text-[#d4d4d8] leading-relaxed">{selectedItem.summary}</p>

            {selectedItem.endpoint && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#141416]/75 border border-white/[0.08]">
                <code className="font-mono text-[#eab308]">{selectedItem.endpoint}</code>
                <button
                  type="button"
                  onClick={() => handleCopy(selectedItem.endpoint!)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-[#ededed] text-[11px]"
                >
                  {copied ? <Check size={11} className="text-[#4cc38a]" /> : <Copy size={11} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}

            <ul className="space-y-2 p-3.5 rounded-xl bg-[#141416]/70 border border-white/[0.07]">
              {selectedItem.details.map(d => (
                <li key={d} className="flex items-start gap-2 text-[#9e9ea4]">
                  <span
                    className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0"
                    style={{ backgroundColor: selectedItem.accent }}
                  />
                  <span>{d}</span>
                </li>
              ))}
            </ul>

            {selectedItem.route && (
              <div className="flex justify-end">
                <Link
                  to={selectedItem.route}
                  onClick={() => setSelectedItem(null)}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#ededed] hover:bg-white text-[#111113] font-medium transition-colors"
                >
                  Open live view <ArrowUpRight size={13} />
                </Link>
              </div>
            )}
          </div>
        )}
      </GlassModal>
    </div>
  )
}
