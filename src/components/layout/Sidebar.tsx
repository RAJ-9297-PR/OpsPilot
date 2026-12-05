import { NavLink, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  FlaskConical,
  CheckSquare,
  PackageOpen,
  LineChart,
  ClipboardList,
  Settings,
  ChevronLeft,
  ChevronRight,
  Zap,
} from 'lucide-react'
import { useState } from 'react'

interface NavItem {
  path: string
  label: string
  icon: React.ElementType
  badge?: number
}

const navItems: NavItem[] = [
  { path: '/',                  label: 'Executive Overview',   icon: LayoutDashboard },
  { path: '/analyze',           label: 'Analyze Operation',    icon: FlaskConical   },
  { path: '/decisions',         label: 'Decisions & Approvals', icon: CheckSquare, badge: 2 },
  { path: '/replenishment',     label: 'Replenishment',        icon: PackageOpen    },
  { path: '/outcomes',          label: 'Outcome Monitoring',   icon: LineChart      },
  { path: '/audit',             label: 'Audit Trail',          icon: ClipboardList  },
  { path: '/settings',          label: 'Settings',             icon: Settings       },
]

/**
 * Sidebar — dark navy collapsible navigation.
 *
 * Why collapsible? On smaller screens or when focused on work,
 * a collapsed sidebar gives back horizontal space.
 * The icon-only mode keeps navigation accessible without labels.
 */
export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()

  return (
    <aside
      className={cn(
        'flex flex-col h-screen bg-navy-900 border-r border-navy-700',
        'transition-all duration-300 ease-in-out flex-shrink-0',
        collapsed ? 'w-16' : 'w-64'
      )}
      aria-label="Main navigation"
    >
      {/* Logo / Brand */}
      <div
        className={cn(
          'flex items-center gap-3 px-4 py-5 border-b border-navy-700',
          collapsed && 'justify-center px-2'
        )}
      >
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-teal-500 flex items-center justify-center">
          <Zap size={16} className="text-white" aria-hidden="true" />
        </div>
        {!collapsed && (
          <div>
            <span className="text-white font-semibold text-sm tracking-tight">OpsPilot</span>
            <p className="text-navy-400 text-xs">Operations Platform</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2" role="navigation">
        {!collapsed && (
          <p className="px-3 mb-2 text-xs font-medium text-navy-400 uppercase tracking-widest">
            Navigation
          </p>
        )}
        <ul className="space-y-1" role="list">
          {navItems.map((item) => {
            const isActive =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.path)
            const Icon = item.icon
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg',
                    'text-sm font-medium transition-all duration-150',
                    'group relative',
                    collapsed && 'justify-center px-2',
                    isActive
                      ? 'bg-teal-600 text-white'
                      : 'text-navy-400 hover:bg-navy-700 hover:text-white'
                  )}
                  aria-current={isActive ? 'page' : undefined}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon
                    size={18}
                    className={cn(
                      'flex-shrink-0 transition-colors',
                      isActive ? 'text-white' : 'text-navy-400 group-hover:text-teal-400'
                    )}
                    aria-hidden="true"
                  />
                  {!collapsed && (
                    <>
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-teal-400 text-navy-900 text-xs font-bold">
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                  {/* Tooltip when collapsed */}
                  {collapsed && (
                    <span
                      className="absolute left-full ml-3 px-2 py-1 text-xs text-white bg-navy-700
                                 rounded opacity-0 group-hover:opacity-100 pointer-events-none
                                 whitespace-nowrap transition-opacity z-50"
                    >
                      {item.label}
                    </span>
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Collapse toggle */}
      <div className="border-t border-navy-700 p-2">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            'flex items-center gap-2 w-full px-3 py-2.5 rounded-lg',
            'text-navy-400 hover:bg-navy-700 hover:text-white',
            'text-sm transition-all duration-150',
            collapsed && 'justify-center'
          )}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={16} /> : (
            <>
              <ChevronLeft size={16} />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  )
}
