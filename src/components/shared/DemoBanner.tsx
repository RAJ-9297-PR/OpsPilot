import { USE_DEMO_DATA } from '@/services/api/apiClient'

export function DemoBanner() {
  if (USE_DEMO_DATA) {
    return (
      <div
        className="inline-flex items-center gap-1.5 sm:gap-2 h-7 px-2 sm:px-2.5 rounded-lg
                   bg-[#141418]/80 border border-white/[0.08] text-[#9e9ea4] text-[11px] sm:text-xs font-normal whitespace-nowrap"
        role="status"
        aria-label="Preview Environment active"
      >
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#9e9ea4]" aria-hidden="true" />
        <span className="sm:hidden">Preview</span>
        <span className="hidden sm:inline">Preview Environment</span>
      </div>
    )
  }

  return (
    <div
      className="inline-flex items-center gap-1.5 sm:gap-2 h-7 px-2 sm:px-2.5 rounded-lg
                 bg-[#141418]/80 border border-white/[0.08] text-[#9e9ea4] text-[11px] sm:text-xs font-normal whitespace-nowrap"
      role="status"
      aria-label="Live backend mode active"
    >
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#4cc38a]" aria-hidden="true" />
      <span className="sm:hidden">Live</span>
      <span className="hidden sm:inline">Live telemetry</span>
    </div>
  )
}
