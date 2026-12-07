import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import {
  LayoutGrid,
  FlaskConical,
  CheckSquare,
  PackageOpen,
  LineChart,
  ClipboardList,
  Settings,
  Workflow,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from 'lucide-react'
import { useState } from 'react'

interface NavItem {
  path: string
  label: string
  icon: React.ElementType
}

const navItems: NavItem[] = [
  { path: '/',              label: 'Overview',              icon: LayoutGrid },
  { path: '/analyze',       label: 'Analyze operation',     icon: FlaskConical },
  { path: '/decisions',     label: 'Decisions & approvals', icon: CheckSquare },
  { path: '/replenishment', label: 'Replenishment',         icon: PackageOpen },
  { path: '/outcomes',      label: 'Outcome monitoring',    icon: LineChart },
  { path: '/audit',         label: 'Audit trail',           icon: ClipboardList },
  { path: '/architecture',  label: 'Backend & workflow',    icon: Workflow },
  { path: '/settings',      label: 'Settings',              icon: Settings },
]

export interface SidebarCounts {
  pending: number
  approved: number
  replenishments: number
  outcomes: number
  audits: number
}

interface SidebarProps {
  counts: SidebarCounts
  mobileOpen?: boolean
  onCloseMobile?: () => void
  onOpenPalette?: () => void
}

/**
 * Sidebar — Ember-inspired pure charcoal (#111113) navigation rail:
 * flat monochrome OpsPilot mark + collapse toggle, embedded Search + Cmd+K
 * keycaps, tone-shifted active nav row with top hairline, and live Queue
 * breakdown with semantic status dots at the bottom.
 */
export function Sidebar({ counts, mobileOpen = false, onCloseMobile, onOpenPalette }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [query, setQuery] = useState('')
  const location = useLocation()
  const navigate = useNavigate()

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return
    const upper = trimmed.toUpperCase()
    if (upper.startsWith('REQ-')) {
      navigate(`/replenishment?q=${encodeURIComponent(trimmed)}`)
    } else if (upper.startsWith('AUD-')) {
      navigate(`/audit?q=${encodeURIComponent(trimmed)}`)
    } else {
      navigate(`/decisions?q=${encodeURIComponent(trimmed)}`)
    }
    onCloseMobile?.()
  }

  const pipelineRows = [
    { label: 'Pending',       value: counts.pending,        dot: '#eab308', to: '/decisions' },
    { label: 'Approved',      value: counts.approved,       dot: '#4cc38a', to: '/decisions' },
    { label: 'Replenishment', value: counts.replenishments, dot: '#3b82f6', to: '/replenishment' },
    { label: 'Outcomes',      value: counts.outcomes,       dot: '#ec4899', to: '/outcomes' },
    { label: 'Audit events',  value: counts.audits,         dot: '#a855f7', to: '/audit' },
  ]

  const content = (
    <aside
      className={cn(
        'flex flex-col h-full bg-[#09090c]/65 backdrop-blur-2xl border-r border-white/[0.08] shadow-[inset_-1px_0_0_rgba(255,255,255,0.04)] card-spotlight',
        'transition-[width] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] flex-shrink-0 select-none',
        collapsed ? 'w-[72px]' : 'w-64'
      )}
      aria-label="Main navigation"
    >
      {/* Top Brand + Collapse Row */}
      <div
        className={cn(
          'flex items-center justify-between px-4 pt-5 pb-3',
          collapsed && 'justify-center px-2'
        )}
      >
        <NavLink
          to="/"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 min-w-0"
          title="OpsPilot"
        >
          <span className="w-5 h-5 flex items-center justify-center flex-shrink-0 text-[#ededed]">
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
              <circle cx="9" cy="12" r="5" opacity="0.95" />
              <circle cx="15" cy="12" r="5" opacity="0.55" />
            </svg>
          </span>
          {!collapsed && (
            <span className="text-[#ededed] font-medium text-[15px] tracking-tight truncate">
              OpsPilot
            </span>
          )}
        </NavLink>

        {!collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="hidden lg:flex w-7 h-7 items-center justify-center rounded-md text-[#6e6e73] hover:text-[#ededed] hover:bg-white/[0.05] transition-colors duration-150"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <PanelLeftClose size={16} strokeWidth={1.5} />
          </button>
        )}

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden w-7 h-7 flex items-center justify-center rounded-md text-[#9e9ea4] hover:text-[#ededed] hover:bg-white/[0.06]"
            aria-label="Close navigation menu"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        )}
      </div>

      {collapsed && (
        <div className="hidden lg:flex justify-center pb-2">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="w-9 h-8 flex items-center justify-center rounded-md text-[#6e6e73] hover:text-[#ededed] hover:bg-white/[0.06] transition-colors duration-150"
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <PanelLeftOpen size={16} strokeWidth={1.5} />
          </button>
        </div>
      )}

      {/* Embedded Search + Keycaps */}
      {!collapsed && (
        <form onSubmit={handleSearchSubmit} className="px-4 pb-3">
          <div className="relative flex items-center">
            <Search
              size={14}
              strokeWidth={1.5}
              className="absolute left-3 text-[#6e6e73] pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search"
              aria-label="Search cases, requests, or audit logs"
              className="w-full h-9 pl-8 pr-14 text-xs text-[#ededed] placeholder:text-[#6e6e73]
                         bg-[#121216]/75 backdrop-blur-md border border-white/[0.08] rounded-lg
                         focus:outline-none focus:border-white/[0.2] transition-colors duration-150"
            />
            <button
              type="button"
              onClick={onOpenPalette}
              title="Open Command Palette (Ctrl/Cmd+K)"
              className="absolute right-1.5 flex items-center gap-0.5 px-1 py-0.5 rounded hover:bg-white/[0.06] transition-colors"
            >
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-[#6e6e73] bg-[#222226] border border-white/[0.07] rounded">
                ⌘
              </kbd>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-[#6e6e73] bg-[#222226] border border-white/[0.07] rounded">
                K
              </kbd>
            </button>
          </div>
        </form>
      )}

      {/* Navigation Group */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 border-t border-white/[0.06]" role="navigation">
        {!collapsed && (
          <p className="px-2.5 pt-2 pb-2 text-xs font-normal text-[#6e6e73]">
            Navigation
          </p>
        )}
        <ul className="space-y-0.5" role="list">
          {navItems.map((item) => {
            const isActive =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.path)
            const Icon = item.icon
            const showPending = item.path === '/decisions' && counts.pending > 0

            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  onClick={onCloseMobile}
                  className={cn(
                    'group flex items-center gap-2.5 h-9 px-3 rounded-lg text-[13px] font-medium transition-all duration-200 ease-out',
                    collapsed ? 'justify-center px-2' : 'hover:translate-x-[2px]',
                    isActive
                      ? 'nav-active-pill text-[#ededed]'
                      : 'text-[#9e9ea4] hover:bg-white/[0.045] hover:text-[#ededed] border border-transparent'
                  )}
                  aria-current={isActive ? 'page' : undefined}
                  title={collapsed ? item.label : undefined}
                >
                  <span className="w-4 h-4 flex items-center justify-center flex-shrink-0">
                    <Icon
                      size={16}
                      strokeWidth={1.5}
                      className={cn(
                        'transition-colors duration-200',
                        isActive ? 'text-[#ededed]' : 'text-[#6e6e73] group-hover:text-[#c7c7cc]'
                      )}
                      aria-hidden="true"
                    />
                  </span>
                  {!collapsed && (
                    <>
                      <span className="flex-1 truncate">{item.label}</span>
                      {showPending && (
                        <span className="font-mono text-xs text-[#6e6e73] tabular-nums">
                          {counts.pending}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Bottom Pipeline Breakdown (mirrors reference Plans status-dot section) */}
      {!collapsed && (
        <div className="px-4 py-4 border-t border-white/[0.06]">
          <p className="text-xs font-normal text-[#6e6e73] mb-3 px-1">
            Pipeline
          </p>
          <ul className="space-y-2.5 px-1" aria-label="Live operational pipeline counts">
            {pipelineRows.map(row => (
              <li key={row.label}>
                <NavLink
                  to={row.to}
                  onClick={onCloseMobile}
                  className="flex items-center justify-between text-xs text-[#9e9ea4] hover:text-[#ededed] transition-colors duration-150"
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: row.dot }}
                      aria-hidden="true"
                    />
                    <span>{row.label}</span>
                  </span>
                  <span className="font-mono text-xs text-[#6e6e73] tabular-nums">
                    {row.value}
                  </span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  )

  return (
    <>
      <div className="hidden lg:flex h-screen flex-shrink-0">{content}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  )
}
