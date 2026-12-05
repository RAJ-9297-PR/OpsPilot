import { USE_DEMO_DATA } from '@/services/api/apiClient'

/**
 * Mode indicator badge shown in TopBar.
 * Displays amber DEMO DATA when VITE_USE_DEMO_DATA=true, or teal LIVE MODE
 * when configured for live n8n + read-server integration.
 */
export function DemoBanner() {
  if (USE_DEMO_DATA) {
    return (
      <div
        className="demo-badge flex items-center gap-2 px-3 py-1.5 rounded-full
                   bg-amber-100 border border-amber-300 text-amber-800 text-xs font-medium"
        role="status"
        aria-label="Demo data mode active"
      >
        <span className="inline-block w-2 h-2 rounded-full bg-amber-400" aria-hidden="true" />
        DEMO DATA — Not live operational results
      </div>
    )
  }

  return (
    <div
      className="flex items-center gap-2 px-3 py-1.5 rounded-full
                 bg-teal-50 border border-teal-200 text-teal-800 text-xs font-medium"
      role="status"
      aria-label="Live backend mode active"
    >
      <span className="inline-block w-2 h-2 rounded-full bg-teal-500" aria-hidden="true" />
      LIVE MODE — n8n + SQLite Bridge
    </div>
  )
}
