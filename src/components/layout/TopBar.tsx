import { Link, useLocation } from 'react-router-dom'
import { DemoBanner } from '@/components/shared/DemoBanner'
import {
  CheckSquare,
  ClipboardList,
  FlaskConical,
  LayoutGrid,
  LineChart,
  Menu,
  PackageOpen,
  Plus,
  Settings,
  Workflow,
} from 'lucide-react'

const routeMeta: Record<string, { label: string; icon: React.ElementType }> = {
  '/':              { label: 'Overview',              icon: LayoutGrid },
  '/analyze':       { label: 'Analyze operation',     icon: FlaskConical },
  '/decisions':     { label: 'Decisions & approvals', icon: CheckSquare },
  '/replenishment': { label: 'Replenishment',         icon: PackageOpen },
  '/outcomes':      { label: 'Outcome monitoring',    icon: LineChart },
  '/audit':         { label: 'Audit trail',           icon: ClipboardList },
  '/architecture':  { label: 'Backend & workflow',    icon: Workflow },
  '/settings':      { label: 'Settings',              icon: Settings },
}

interface TopBarProps {
  onOpenMobileMenu?: () => void
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const { pathname } = useLocation()
  const meta = routeMeta[pathname] ?? { label: 'OpsPilot', icon: LayoutGrid }
  const Icon = meta.icon

  return (
    <header
      className="flex items-center justify-between gap-2.5 sm:gap-4 px-3.5 sm:px-6 pt-3 pb-1.5 bg-transparent flex-shrink-0"
      role="banner"
    >
      <div className="flex items-center gap-2.5 text-xs text-[#9e9ea4]">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden w-8 h-8 flex items-center justify-center rounded-lg bg-[#1A1A1D]/80 backdrop-blur-md border border-white/[0.08] text-[#9e9ea4] hover:text-[#ededed]"
          aria-label="Open navigation menu"
        >
          <Menu size={16} strokeWidth={1.5} />
        </button>
        <Icon size={14} strokeWidth={1.5} className="text-[#6e6e73]" aria-hidden="true" />
        <span className="font-normal">{meta.label}</span>
      </div>

      <div className="flex items-center gap-2">
        <DemoBanner />
        {pathname !== '/analyze' && (
          <Link
            to="/analyze"
            className="group inline-flex items-center gap-1.5 h-7 px-3 rounded-lg
                       bg-[#ededed] hover:bg-white text-[#111113] text-xs font-medium
                       transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]
                       hover:-translate-y-[1px] hover:shadow-[0_6px_18px_rgba(255,255,255,0.16)] active:scale-95"
          >
            <Plus size={13} strokeWidth={1.75} className="transition-transform duration-200 group-hover:rotate-90" aria-hidden="true" />
            <span>Analyze</span>
          </Link>
        )}
      </div>
    </header>
  )
}
