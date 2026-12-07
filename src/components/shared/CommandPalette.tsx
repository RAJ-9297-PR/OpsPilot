import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CheckSquare,
  ClipboardList,
  FlaskConical,
  LayoutGrid,
  LineChart,
  Moon,
  PackageOpen,
  Search,
  Settings,
  Sun,
  Workflow,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useToast } from './toast'

interface PaletteAction {
  id: string
  group: 'Navigation' | 'Search' | 'Actions'
  label: string
  hint: string
  icon: React.ElementType
  run: () => void
}

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

const PREFS_KEY = 'opspilot.ui.prefs.v1'

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [isLight, setIsLight] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('opspilot-light')
  )
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const { showToast } = useToast()

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => {
      setIsLight(document.documentElement.classList.contains('opspilot-light'))
      inputRef.current?.focus()
    }, 20)
    return () => window.clearTimeout(timer)
  }, [open])

  const actions = useMemo<PaletteAction[]>(() => {
    const trimmed = query.trim()
    const go = (path: string) => {
      navigate(path)
      onClose()
      setQuery('')
    }

    const searchActions: PaletteAction[] = trimmed
      ? [
          {
            id: 'search-decisions',
            group: 'Search',
            label: `Search Decisions for "${trimmed}"`,
            hint: 'Decisions & approvals',
            icon: CheckSquare,
            run: () => go(`/decisions?q=${encodeURIComponent(trimmed)}`),
          },
          {
            id: 'search-replenishment',
            group: 'Search',
            label: `Search Replenishment for "${trimmed}"`,
            hint: 'Procurement queue',
            icon: PackageOpen,
            run: () => go(`/replenishment?q=${encodeURIComponent(trimmed)}`),
          },
          {
            id: 'search-audit',
            group: 'Search',
            label: `Search Audit Trail for "${trimmed}"`,
            hint: 'Compliance events',
            icon: ClipboardList,
            run: () => go(`/audit?q=${encodeURIComponent(trimmed)}`),
          },
        ]
      : []

    const navActions: PaletteAction[] = [
      { id: 'nav-overview', group: 'Navigation', label: 'Executive Overview', hint: 'KPIs & live flow', icon: LayoutGrid, run: () => go('/') },
      { id: 'nav-analyze', group: 'Navigation', label: 'Analyze Operation', hint: 'Run qwen3:4b triage', icon: FlaskConical, run: () => go('/analyze') },
      { id: 'nav-decisions', group: 'Navigation', label: 'Decisions & Approvals', hint: 'Human governance', icon: CheckSquare, run: () => go('/decisions') },
      { id: 'nav-replenishment', group: 'Navigation', label: 'Replenishment Requests', hint: 'Order lifecycle', icon: PackageOpen, run: () => go('/replenishment') },
      { id: 'nav-outcomes', group: 'Navigation', label: 'Outcome Monitoring', hint: 'SLA verification', icon: LineChart, run: () => go('/outcomes') },
      { id: 'nav-audit', group: 'Navigation', label: 'Audit Trail', hint: 'Immutable log', icon: ClipboardList, run: () => go('/audit') },
      { id: 'nav-arch', group: 'Navigation', label: 'Backend & Workflow', hint: 'Interactive n8n canvas', icon: Workflow, run: () => go('/architecture') },
      { id: 'nav-settings', group: 'Navigation', label: 'Settings', hint: 'Health & runtime config', icon: Settings, run: () => go('/settings') },
    ]

    const utilActions: PaletteAction[] = [
      {
        id: 'act-theme',
        group: 'Actions',
        label: isLight ? 'Switch to Obsidian Dark theme' : 'Switch to Light Paper theme',
        hint: 'Appearance',
        icon: isLight ? Moon : Sun,
        run: () => {
          const next = !document.documentElement.classList.contains('opspilot-light')
          document.documentElement.classList.toggle('opspilot-light', next)
          setIsLight(next)
          try {
            const raw = localStorage.getItem(PREFS_KEY)
            const parsed = raw ? JSON.parse(raw) : {}
            localStorage.setItem(PREFS_KEY, JSON.stringify({ ...parsed, lightMode: next }))
          } catch {
            // Ignore storage errors
          }
          showToast({
            type: 'info',
            title: next ? 'Light theme activated' : 'Obsidian Dark theme activated',
          })
          onClose()
          setQuery('')
        },
      },
    ]

    const q = trimmed.toLowerCase()
    const filteredNav = q
      ? navActions.filter(
          a => a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q)
        )
      : navActions
    const filteredUtil = q
      ? utilActions.filter(
          a => a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q)
        )
      : utilActions

    return [...searchActions, ...filteredNav, ...filteredUtil]
  }, [isLight, navigate, onClose, query, showToast])

  useEffect(() => {
    if (!open) return

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        setQuery('')
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIdx(prev => (actions.length ? (prev + 1) % actions.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIdx(prev => (actions.length ? (prev - 1 + actions.length) % actions.length : 0))
      } else if (e.key === 'Enter' && actions.length > 0) {
        e.preventDefault()
        const target = actions[selectedIdx] ?? actions[0]
        target?.run()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [actions, onClose, open, selectedIdx])

  if (!open || typeof document === 'undefined') return null

  const safeIdx = selectedIdx >= actions.length ? 0 : selectedIdx

  return createPortal(
    <div
      className="fixed inset-0 z-[105] flex items-start justify-center pt-[14vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div className="fixed inset-0 bg-black/55 backdrop-blur-md animate-backdrop-fade"
        onClick={() => {
          onClose()
          setQuery('')
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl space-y-2.5">
        <div className="glass-floating animate-pop-morph flex items-center gap-3 px-4 py-3.5">
          <Search size={15} strokeWidth={1.6} className="text-[#6e6e73] flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => {
              setQuery(e.target.value)
              setSelectedIdx(0)
            }}
            placeholder="Jump to view, search Case/Req/Audit ID, or run command…"
            className="flex-1 bg-transparent text-sm text-[#ededed] placeholder:text-[#6e6e73] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setSelectedIdx(0)
                inputRef.current?.focus()
              }}
              className="text-[#6e6e73] hover:text-[#ededed] transition-colors"
              aria-label="Clear query"
            >
              <X size={14} strokeWidth={1.6} />
            </button>
          )}
          <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-[#6e6e73] bg-white/[0.05] border border-white/[0.08] rounded">
            Esc
          </kbd>
        </div>

        <div className="max-h-[58vh] overflow-y-auto pr-0.5 space-y-2">
          {actions.length === 0 ? (
            <div className="glass-floating py-8 text-center text-xs text-[#6e6e73]">
              No matching commands
            </div>
          ) : (
            actions.map((action, idx) => {
              const Icon = action.icon
              const active = idx === safeIdx
              return (
                <button
                  key={action.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={action.run}
                  style={{ '--row-delay': `${Math.min(idx, 10) * 16}ms` } as React.CSSProperties}
                  className={cn(
                    'glass-row glass-row-stagger card-spotlight w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left',
                    active && 'bg-white/[0.08] border-white/[0.2] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_10px_28px_rgba(0,0,0,0.5)]'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center flex-shrink-0">
                      <Icon size={14} strokeWidth={1.6} className={active ? 'text-[#ededed]' : 'text-[#6e6e73]'} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#ededed] truncate">{action.label}</p>
                      <p className="text-[11px] text-[#6e6e73] truncate">{action.hint}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-[10px] font-mono text-[#6e6e73]">{action.group}</span>
                    <ArrowRight size={13} strokeWidth={1.5} className={cn('transition-transform', active ? 'text-[#ededed] translate-x-0.5' : 'text-[#6e6e73]')} />
                  </div>
                </button>
              )
            })
          )}
        </div>

        <div className="glass-row px-4 py-2 flex items-center justify-between text-[11px] text-[#6e6e73]">
          <span>↑↓ Navigate · Enter Select</span>
          <span className="font-mono">⌘K Quick Palette</span>
        </div>
      </div>
    </div>,
    document.body
  )
}
