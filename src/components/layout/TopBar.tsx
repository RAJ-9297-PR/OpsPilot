import { useLocation } from 'react-router-dom'
import { DemoBanner } from '@/components/shared/DemoBanner'
import { Bell, User } from 'lucide-react'

const pageTitles: Record<string, { title: string; subtitle: string }> = {
  '/':              { title: 'Executive Overview',    subtitle: 'Operational health at a glance'          },
  '/analyze':       { title: 'Analyze Operation',     subtitle: 'Submit an operation for AI-assisted review' },
  '/decisions':     { title: 'Decisions & Approvals', subtitle: 'Governance queue and decision log'       },
  '/replenishment': { title: 'Replenishment Requests', subtitle: 'Inventory and procurement management'   },
  '/outcomes':      { title: 'Outcome Monitoring',    subtitle: 'Post-execution performance tracking'     },
  '/audit':         { title: 'Audit Trail',           subtitle: 'Full activity log for compliance'        },
  '/settings':      { title: 'Settings',              subtitle: 'Platform configuration'                  },
}

/**
 * TopBar — fixed header bar for each page.
 * Shows the page title, the demo banner (always), and a placeholder
 * for future user profile / notifications.
 */
export function TopBar() {
  const { pathname } = useLocation()
  const page = pageTitles[pathname] ?? { title: 'OpsPilot', subtitle: '' }

  return (
    <header
      className="sticky top-0 z-20 flex items-center justify-between
                 px-6 py-4 bg-white border-b border-slate-200"
      role="banner"
    >
      {/* Page identity */}
      <div>
        <h1 className="text-lg font-semibold text-slate-900 leading-tight">{page.title}</h1>
        {page.subtitle && (
          <p className="text-xs text-slate-500 mt-0.5">{page.subtitle}</p>
        )}
      </div>

      {/* Right-side controls */}
      <div className="flex items-center gap-3">
        <DemoBanner />

        {/* Notification bell — placeholder for future implementation */}
        <button
          className="relative w-9 h-9 flex items-center justify-center rounded-lg
                     hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors"
          aria-label="Notifications (coming soon)"
          title="Notifications"
        >
          <Bell size={18} aria-hidden="true" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-teal-500" aria-hidden="true" />
        </button>

        {/* User avatar — placeholder */}
        <button
          className="w-9 h-9 rounded-full bg-navy-700 flex items-center justify-center
                     hover:ring-2 hover:ring-teal-400 transition-all"
          aria-label="User profile (coming soon)"
          title="User profile"
        >
          <User size={16} className="text-white" aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}
