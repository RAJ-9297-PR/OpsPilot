import { useMemo, useRef, useState } from 'react'
import { N8N_WORKFLOW_EDGES, N8N_WORKFLOW_NODES, type N8nWorkflowNode } from '@/data/n8nWorkflowGraph'
import { cn } from '@/lib/utils'
import {
  Check,
  GitBranch,
  Globe,
  Hourglass,
  Maximize2,
  Plus,
  RotateCcw,
  Send,
  Table2,
  Webhook,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'

type FlowFilter = 'all' | 'operations' | 'replenishment' | 'outcomes'
type N8nEditorTab = 'Editor' | 'Executions' | 'Evaluations'

interface NodeVisual {
  label: string
  accent: string
  renderGlyph: () => React.ReactNode
}

// Strict 1:1 square proportions matching real n8n canvas tiles
const TILE_SIZE = 72

const NODE_VISUAL: Record<string, NodeVisual> = {
  webhook: {
    label: 'n8n · Webhook Trigger',
    accent: '#fb7185',
    renderGlyph: () => <Webhook size={24} strokeWidth={1.65} className="text-[#fb7185]" />,
  },
  code: {
    label: 'n8n · Code (JS)',
    accent: '#f59e0b',
    renderGlyph: () => (
      <span className="font-mono text-[22px] font-semibold tracking-tighter text-[#f59e0b] leading-none">
        {'{ }'}
      </span>
    ),
  },
  httpRequest: {
    label: 'n8n · HTTP / Ollama AI',
    accent: '#818cf8',
    renderGlyph: () => <Globe size={24} strokeWidth={1.65} className="text-[#818cf8]" />,
  },
  if: {
    label: 'n8n · IF Condition',
    accent: '#4cc38a',
    renderGlyph: () => <GitBranch size={24} strokeWidth={1.7} className="text-[#4cc38a]" />,
  },
  wait: {
    label: 'n8n · Wait Checkpoint',
    accent: '#f472b6',
    renderGlyph: () => <Hourglass size={22} strokeWidth={1.65} className="text-[#f472b6]" />,
  },
  dataTable: {
    label: 'n8n · Data Table',
    accent: '#f97316',
    renderGlyph: () => <Table2 size={23} strokeWidth={1.65} className="text-[#f97316]" />,
  },
  respondToWebhook: {
    label: 'n8n · Respond Webhook',
    accent: '#fb7185',
    renderGlyph: () => <Send size={22} strokeWidth={1.65} className="text-[#fb7185]" />,
  },
}

const CHANNEL_SEEDS: Record<Exclude<FlowFilter, 'all'>, string[]> = {
  operations: ['Webhook'],
  replenishment: ['Webhook1'],
  outcomes: ['Operations Outcome Monitoring'],
}

const NODE_ROLE_HINTS: Record<string, string> = {
  Webhook: 'Entry POST /webhook/operations',
  'adding exe id & case id': 'Assigns execution_id & CASE id',
  'code for kpi and calc.': 'Computes KPIs & anomaly counts',
  'HTTP Request for my ollama AI': 'Queries Ollama qwen3:4b JSON',
  'AI string to json obj ': 'Parses structured LLM JSON',
  'RIsk and human intervention analyzer': 'Classifies severity & risk rules',
  'human approval required ??': 'Routes to Wait gate or auto mode',
  Wait: 'Pauses for human resume signal',
  'Approval request ': 'Reads ?approval decision query',
  'got approval ??': 'Branches approved vs rejected',
  'If req already exists': 'Checks duplicate case_id rows',
  'Insert Replenishment Request': 'Inserts queue row in SQLite',
  'Mock Replenishment Execution': 'Generates supplier PO confirmation',
  'add executions to database': 'Saves record to operations_decisions',
  'Respond to Webhook': 'Returns structured API JSON reply',
  Webhook1: 'Entry PATCH status lifecycle hook',
  'Validate Status Update': 'Sanitizes request_id & reason',
  'Validate Status type': 'Checks 7 allowed status enums',
  'Find Replenishment Request': 'Finds request in SQLite table',
  'Update Replenishment Request': 'Persists new lifecycle status',
  'Operations Outcome Monitoring': 'Entry POST /operations_outcome',
  'Prepare Outcome Data': 'Normalizes before/after SLA metrics',
  'Evaluate Outcome': 'Evaluates <=5% shortage & <=6m SLA',
  'Insert Outcome Record to operatioms outcome': 'Saves evaluation to outcomes table',
  'Update Replenishment Request1': 'Marks linked request COMPLETED',
}

function getNodeRoleSummary(node: N8nWorkflowNode): string {
  const exact = NODE_ROLE_HINTS[node.name]
  if (exact) return exact
  if (node.type === 'dataTable') return 'Reads or writes SQLite Data Table'
  if (node.type === 'if') return 'Boolean conditional routing split'
  if (node.type === 'respondToWebhook') return 'Returns HTTP JSON response'
  if (node.type === 'code') return 'JavaScript item transform'
  return 'Workflow automation step'
}

function collectReachable(startNames: string[]): Set<string> {
  const visited = new Set<string>(startNames)
  const queue = [...startNames]
  while (queue.length > 0) {
    const cur = queue.shift()!
    for (const edge of N8N_WORKFLOW_EDGES) {
      if (edge.from === cur && !visited.has(edge.to)) {
        visited.add(edge.to)
        queue.push(edge.to)
      }
    }
  }
  return visited
}

const FILTER_PRESETS: Array<{ id: FlowFilter; label: string; view: { x: number; y: number; scale: number } }> = [
  { id: 'all',           label: 'Full workflow',  view: { x: 26, y: 265, scale: 0.19 } },
  { id: 'operations',    label: 'Ops AI lane',    view: { x: 42, y: 345, scale: 0.44 } },
  { id: 'replenishment', label: 'Replenish lane', view: { x: 56, y: 190, scale: 0.62 } },
  { id: 'outcomes',      label: 'Outcome lane',   view: { x: 56, y: -70, scale: 0.48 } },
]

interface HoverState {
  node: N8nWorkflowNode
  x: number
  y: number
  vpW: number
  vpH: number
}

export function InteractiveN8nCanvas() {
  const [editorTab, setEditorTab] = useState<N8nEditorTab>('Executions')
  const [filter, setFilter] = useState<FlowFilter>('all')
  const [view, setView] = useState(FILTER_PRESETS[0].view)
  const [isDragging, setIsDragging] = useState(false)
  const [isWheelZooming, setIsWheelZooming] = useState(false)
  const [hoverInfo, setHoverInfo] = useState<HoverState | null>(null)
  const draggingRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null)
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map())
  const pinchRef = useRef<{ dist: number; midX: number; midY: number; origView: { x: number; y: number; scale: number } } | null>(null)
  const panRafRef = useRef<number | null>(null)
  const pendingViewRef = useRef<{ x: number; y: number; scale: number } | null>(null)
  const wheelTimeoutRef = useRef<number | null>(null)
  const viewportRef = useRef<HTMLDivElement>(null)

  const traceActive = editorTab === 'Executions'

  const nodeByName = useMemo(() => {
    const map = new Map<string, N8nWorkflowNode>()
    for (const n of N8N_WORKFLOW_NODES) map.set(n.name, n)
    return map
  }, [])

  const reachableByFilter = useMemo(() => {
    if (editorTab === 'Evaluations') {
      return new Set(N8N_WORKFLOW_NODES.filter(n => n.type === 'dataTable').map(n => n.name))
    }
    if (filter === 'all') return null
    return collectReachable(CHANNEL_SEEDS[filter])
  }, [editorTab, filter])

  const hoveredName = hoverInfo?.node.name ?? null

  const connectedFocusSet = useMemo(() => {
    if (!hoveredName) return null
    const s = new Set<string>([hoveredName])
    for (const e of N8N_WORKFLOW_EDGES) {
      if (e.from === hoveredName) s.add(e.to)
      if (e.to === hoveredName) s.add(e.from)
    }
    return s
  }, [hoveredName])

  const hoverEdges = useMemo(() => {
    if (!hoveredName) return { upstream: 0, downstream: 0 }
    return {
      upstream: N8N_WORKFLOW_EDGES.filter(e => e.to === hoveredName).length,
      downstream: N8N_WORKFLOW_EDGES.filter(e => e.from === hoveredName).length,
    }
  }, [hoveredName])

  function handlePresetClick(preset: (typeof FILTER_PRESETS)[number]) {
    setFilter(preset.id)
    setView(preset.view)
  }

  function adjustZoom(delta: number) {
    const rect = viewportRef.current?.getBoundingClientRect()
    const cx = (rect?.width ?? 900) / 2
    const cy = (rect?.height ?? 500) / 2
    setView(prev => {
      const nextScale = Math.min(1.3, Math.max(0.15, Number((prev.scale + delta).toFixed(3))))
      const ratio = nextScale / prev.scale
      return {
        scale: nextScale,
        x: Math.max(-3000, Math.min(950, cx - (cx - prev.x) * ratio)),
        y: Math.max(-1000, Math.min(1150, cy - (cy - prev.y) * ratio)),
      }
    })
  }

  function scheduleViewUpdate(next: { x: number; y: number; scale: number }) {
    pendingViewRef.current = next
    if (panRafRef.current !== null) return
    panRafRef.current = window.requestAnimationFrame(() => {
      panRafRef.current = null
      if (pendingViewRef.current) {
        setView(pendingViewRef.current)
        pendingViewRef.current = null
      }
    })
  }

  function onCanvasPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest('button, a')) return
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    setHoverInfo(null)
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Ignore synthetic capture failures
    }

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values())
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1
      const rect = viewportRef.current?.getBoundingClientRect()
      const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0)
      const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0)
      pinchRef.current = { dist, midX, midY, origView: { ...view } }
      draggingRef.current = null
      setIsDragging(true)
      return
    }

    draggingRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: view.x,
      origY: view.y,
    }
    setIsDragging(true)
  }

  function onCanvasPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    }

    if (pointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(pointersRef.current.values())
      const newDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1
      const rect = viewportRef.current?.getBoundingClientRect()
      const curMidX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0)
      const curMidY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0)
      const { dist, midX, midY, origView } = pinchRef.current
      const nextScale = Math.min(1.4, Math.max(0.14, origView.scale * (newDist / dist)))
      const ratio = nextScale / origView.scale
      scheduleViewUpdate({
        scale: nextScale,
        x: Math.max(-3000, Math.min(950, curMidX - (midX - origView.x) * ratio)),
        y: Math.max(-1000, Math.min(1150, curMidY - (midY - origView.y) * ratio)),
      })
      return
    }

    const drag = draggingRef.current
    if (!drag) return
    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY
    scheduleViewUpdate({
      scale: view.scale,
      x: Math.max(-3000, Math.min(950, drag.origX + dx)),
      y: Math.max(-1000, Math.min(1150, drag.origY + dy)),
    })
  }

  function endDrag(e?: React.PointerEvent<HTMLDivElement>) {
    if (e) {
      pointersRef.current.delete(e.pointerId)
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId)
        }
      } catch {
        // Ignore release errors
      }
    } else {
      pointersRef.current.clear()
    }
    if (pointersRef.current.size < 2) {
      pinchRef.current = null
    }
    if (pointersRef.current.size === 0) {
      draggingRef.current = null
      setIsDragging(false)
    }
  }

  // Cursor-anchored smooth wheel zoom (zero CSS transition fight while scrolling)
  function onCanvasWheel(e: React.WheelEvent<HTMLDivElement>) {
    e.preventDefault()
    const rect = viewportRef.current?.getBoundingClientRect()
    if (!rect) return
    const cursorX = e.clientX - rect.left
    const cursorY = e.clientY - rect.top
    const zoomFactor = Math.exp(-e.deltaY * 0.0014)

    setIsWheelZooming(true)
    if (wheelTimeoutRef.current) window.clearTimeout(wheelTimeoutRef.current)
    wheelTimeoutRef.current = window.setTimeout(() => setIsWheelZooming(false), 120)

    setView(prev => {
      const nextScale = Math.min(1.3, Math.max(0.15, prev.scale * zoomFactor))
      const ratio = nextScale / prev.scale
      return {
        scale: nextScale,
        x: Math.max(-3000, Math.min(950, cursorX - (cursorX - prev.x) * ratio)),
        y: Math.max(-1000, Math.min(1150, cursorY - (cursorY - prev.y) * ratio)),
      }
    })
  }

  function handleNodeEnter(node: N8nWorkflowNode, e: React.MouseEvent<HTMLDivElement>) {
    if (draggingRef.current) return
    const vpRect = viewportRef.current?.getBoundingClientRect()
    const nodeRect = e.currentTarget.getBoundingClientRect()
    if (!vpRect) return
    setHoverInfo({
      node,
      x: nodeRect.left - vpRect.left + nodeRect.width / 2,
      y: nodeRect.top - vpRect.top,
      vpW: vpRect.width,
      vpH: vpRect.height,
    })
  }

  const stickyNotes = N8N_WORKFLOW_NODES.filter(n => n.type === 'stickyNote')
  const actionNodes = N8N_WORKFLOW_NODES.filter(n => n.type !== 'stickyNote')

  // Position frosted pop-up cleanly centered ABOVE hovered node tile
  const tooltipLeft = hoverInfo
    ? Math.max(12, Math.min(hoverInfo.vpW - 220, hoverInfo.x - 104))
    : 0
  const placeBelow = hoverInfo ? hoverInfo.y < 125 : false
  const tooltipTop = hoverInfo
    ? placeBelow
      ? hoverInfo.y + 84
      : hoverInfo.y - 10
    : 0

  return (
    <section className="card-surface card-spotlight overflow-hidden">
      {/* Authentic n8n Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-2.5 border-b border-white/[0.08] bg-[#161619]/90 backdrop-blur-md">
        <div className="flex items-center gap-2 text-xs text-[#9e9ea4]">
          <span>Personal</span>
          <span className="text-[#6e6e73]">/</span>
          <span>OpsPilot</span>
          <span className="text-[#6e6e73]">/</span>
          <span className="text-[#ededed] font-medium">n8n Workflow</span>
          <span className="inline-flex items-center gap-1 ml-2 px-2 py-0.5 rounded-full bg-[#4cc38a]/12 border border-[#4cc38a]/25 text-[10.5px] text-[#4cc38a]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a]" /> Active
          </span>
        </div>

        {/* Center Editor / Executions / Evaluations Pill */}
        <div className="inline-flex items-center p-0.5 rounded-lg bg-[#111113] border border-white/[0.08]">
          {(['Editor', 'Executions', 'Evaluations'] as const).map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => setEditorTab(tab)}
              className={cn(
                'h-6 px-3 rounded-md text-[11px] font-medium transition-colors duration-150',
                editorTab === tab
                  ? 'bg-[#2a2a30] text-[#ededed]'
                  : 'text-[#6e6e73] hover:text-[#9e9ea4]'
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Quick Lane Focus Pills */}
        <div className="flex flex-wrap items-center gap-1">
          {FILTER_PRESETS.map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => handlePresetClick(p)}
              className={cn(
                'h-6 px-2.5 rounded-md text-[11px] font-medium transition-colors duration-150',
                filter === p.id
                  ? 'bg-[#2a2a30] text-[#ededed] border border-white/[0.12]'
                  : 'text-[#6e6e73] hover:text-[#9e9ea4]'
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* n8n Dark Dot-Grid Canvas */}
      <div
        ref={viewportRef}
        onPointerDown={onCanvasPointerDown}
        onPointerMove={onCanvasPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={() => endDrag()}
        onMouseLeave={() => setHoverInfo(null)}
        onWheel={onCanvasWheel}
        className="relative aspect-[16/10] min-h-[240px] max-h-[540px] sm:aspect-[16/9] sm:h-[490px] w-full n8n-dot-grid overflow-hidden cursor-grab active:cursor-grabbing select-none touch-none"
      >
        <div
          className={cn(
            'absolute top-0 left-0 origin-top-left will-change-transform',
            !isDragging && !isWheelZooming && 'transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]'
          )}
          style={{
            transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})`,
          }}
        >
          {/* Subtle Obsidian-Tinted Matte Sticky Notes */}
          {stickyNotes.map(note => {
            const color = note.stickyColor ?? '#9C8B4F'
            return (
              <div
                key={note.id}
                style={{
                  left: note.x,
                  top: note.y,
                  width: note.width ?? 280,
                  height: note.height ?? 110,
                  backgroundColor: `${color}1a`,
                  borderColor: `${color}55`,
                }}
                className={cn(
                  'absolute rounded-xl border px-4 py-3 pointer-events-none backdrop-blur-xs transition-opacity duration-200',
                  filter !== 'all' ? 'opacity-30' : 'opacity-90'
                )}
              >
                <p className="text-xs font-medium text-[#e4e4e7]/85 whitespace-pre-wrap line-clamp-5 leading-snug">
                  {note.note?.replace(/^#+\s*/gm, '')}
                </p>
              </div>
            )
          })}

          {/* Crisp n8n Bezier Connector Wires */}
          <svg className="absolute overflow-visible pointer-events-none" width={1} height={1}>
            <defs>
              <marker
                id="n8n-dot-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="rgba(255,255,255,0.45)" />
              </marker>
            </defs>

            {N8N_WORKFLOW_EDGES.map((edge, idx) => {
              const src = nodeByName.get(edge.from)
              const dst = nodeByName.get(edge.to)
              if (!src || !dst) return null

              const sx = src.x + TILE_SIZE
              const sy =
                src.y +
                (edge.branch === 1
                  ? TILE_SIZE * 0.72
                  : src.type === 'if'
                  ? TILE_SIZE * 0.28
                  : TILE_SIZE / 2)
              const tx = dst.x
              const ty = dst.y + TILE_SIZE / 2
              const dx = Math.max(Math.abs(tx - sx) * 0.45, 42)
              const d = `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`

              const inChannel =
                !reachableByFilter ||
                (reachableByFilter.has(edge.from) && reachableByFilter.has(edge.to))
              const touchesFocus =
                connectedFocusSet && (edge.from === hoveredName || edge.to === hoveredName)

              return (
                <path
                  key={`${edge.from}->${edge.to}-${idx}`}
                  d={d}
                  fill="none"
                  stroke={
                    touchesFocus
                      ? '#ededed'
                      : traceActive && inChannel
                      ? '#4cc38a'
                      : edge.branch === 1
                      ? '#a1a1aa'
                      : '#71717a'
                  }
                  strokeWidth={touchesFocus ? 3.5 : 2.2}
                  strokeOpacity={!inChannel && !touchesFocus ? 0.16 : touchesFocus ? 1 : 0.78}
                  markerEnd="url(#n8n-dot-arrow)"
                  className={cn(traceActive && inChannel && 'animate-edge-flow')}
                />
              )
            })}
          </svg>

          {/* Exact 1:1 Square n8n Node Tiles with Label Centered Underneath */}
          {actionNodes.map(node => {
            const style = NODE_VISUAL[node.type] ?? NODE_VISUAL.code
            const isWebhook = node.type === 'webhook'
            const isIf = node.type === 'if'
            const isHovered = hoveredName === node.name
            const inChannel = !reachableByFilter || reachableByFilter.has(node.name)
            const highlightedByFocus = !connectedFocusSet || connectedFocusSet.has(node.name)

            return (
              <div
                key={node.id}
                data-node-card
                onMouseEnter={e => handleNodeEnter(node, e)}
                onMouseLeave={() => setHoverInfo(null)}
                onClick={e => {
                  e.stopPropagation()
                  if (hoverInfo?.node.name === node.name) {
                    setHoverInfo(null)
                  } else {
                    handleNodeEnter(node, e)
                  }
                }}
                style={{ left: node.x, top: node.y, width: TILE_SIZE }}
                className={cn(
                  'absolute flex flex-col items-center transition-opacity duration-200 ease-out',
                  (!inChannel || !highlightedByFocus) && !isHovered && 'opacity-25',
                  isHovered && 'z-20'
                )}
              >
                {/* Exact 1:1 Square Tile (72x72) with smooth obsidian border glow */}
                <div
                  style={{
                    width: TILE_SIZE,
                    height: TILE_SIZE,
                    borderColor: isHovered ? style.accent : 'rgba(255,255,255,0.12)',
                    boxShadow: isHovered
                      ? `0 0 22px ${style.accent}2e, 0 10px 24px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.16)`
                      : '0 6px 16px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.06)',
                  }}
                  className={cn(
                    'relative flex items-center justify-center border-[1.5px] bg-[#131317]/95 transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    isWebhook ? 'rounded-l-[36px] rounded-r-[14px]' : 'rounded-[14px]',
                    isHovered && '-translate-y-0.5 scale-[1.06]'
                  )}
                >
                  {!isWebhook && (
                    <span
                      aria-hidden="true"
                      className="absolute -left-[6px] top-1/2 -translate-y-1/2 w-2.5 h-3.5 rounded-sm bg-[#71717a] border border-[#141416]"
                    />
                  )}

                  {traceActive && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#192b21] border border-[#4cc38a] flex items-center justify-center text-[#4cc38a]"
                    >
                      <Check size={9} strokeWidth={2.5} />
                    </span>
                  )}

                  {style.renderGlyph()}

                  {isIf ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute -right-[6px] top-[28%] -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#71717a] border border-[#141416]"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -right-[6px] top-[72%] -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#71717a] border border-[#141416]"
                      />
                    </>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="absolute -right-[6px] top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#2e2e35] border border-[#71717a] flex items-center justify-center text-[#a1a1aa]"
                    >
                      <Plus size={7} strokeWidth={2.5} />
                    </span>
                  )}
                </div>

                {/* Centered Title Below Square */}
                <p className="mt-1.5 w-[132px] text-center text-[11px] font-medium text-[#d4d4d8] leading-tight line-clamp-2">
                  {node.name.trim()}
                </p>
              </div>
            )
          })}
        </div>

        {/* Aesthetic Frosted Glass Pop-Up Positioned Cleanly Above Cursor */}
        {hoverInfo && (
          <div
            style={{
              left: tooltipLeft,
              top: tooltipTop,
              transform: placeBelow ? 'none' : 'translateY(-100%)',
            }}
            className="glass-panel animate-pop-morph px-2.5 py-2 text-[11px] text-[#ededed] w-52 absolute pointer-events-none z-40"
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-mono text-[10.5px] text-[#6e6e73]">
                {NODE_VISUAL[hoverInfo.node.type]?.label ?? hoverInfo.node.type}
              </span>
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: NODE_VISUAL[hoverInfo.node.type]?.accent ?? '#ededed' }}
              />
            </div>

            <p className="text-xs font-medium text-[#ededed] mb-2 leading-snug">
              {hoverInfo.node.name.trim()}
            </p>

            <div className="space-y-1 border-t border-white/[0.08] pt-1.5">
              <div className="flex items-center justify-between gap-3 tabular-nums">
                <span className="flex items-center gap-1.5 text-[#9e9ea4]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a]" />
                  Flow links
                </span>
                <span className="font-mono font-medium text-[#ededed]">
                  {hoverEdges.upstream} in · {hoverEdges.downstream} out
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-1.5 text-[#9e9ea4] flex-shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3b82f6]" />
                  Task
                </span>
                <span className="text-right text-[11px] text-[#d4d4d8] leading-snug">
                  {getNodeRoleSummary(hoverInfo.node)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Right Floating Vertical Zoom Rail */}
        <div className="absolute top-3 right-3 flex flex-col items-center gap-1 glass-panel p-1 z-20">
          <button
            type="button"
            onClick={() => adjustZoom(0.14)}
            title="Zoom in"
            className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-[#9e9ea4] hover:text-[#ededed] hover:bg-white/[0.08] active:scale-90 transition-all duration-150"
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(-0.14)}
            title="Zoom out"
            className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-[#9e9ea4] hover:text-[#ededed] hover:bg-white/[0.08] active:scale-90 transition-all duration-150"
          >
            <ZoomOut size={14} />
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('all')
              setView(FILTER_PRESETS[0].view)
            }}
            title="Fit full workflow"
            className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-[#9e9ea4] hover:text-[#ededed] hover:bg-white/[0.08] active:scale-90 transition-all duration-150"
          >
            <Maximize2 size={13} />
          </button>
          <button
            type="button"
            onClick={() => {
              const preset = FILTER_PRESETS.find(p => p.id === filter) ?? FILTER_PRESETS[0]
              setView(preset.view)
            }}
            title="Reset position"
            className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-[#9e9ea4] hover:text-[#ededed] hover:bg-white/[0.08] active:scale-90 transition-all duration-150"
          >
            <RotateCcw size={13} />
          </button>
          <span className="font-mono text-[9.5px] text-[#6e6e73] py-0.5 tabular-nums">
            {Math.round(view.scale * 100)}%
          </span>
        </div>
      </div>
    </section>
  )
}
