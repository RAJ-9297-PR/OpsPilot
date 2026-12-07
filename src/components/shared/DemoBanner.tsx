import { USE_DEMO_DATA } from '@/services/api/apiClient'

export function DemoBanner() {
  if (USE_DEMO_DATA) {
    return (
      <div
        className="hidden sm:inline-flex items-center gap-2 h-7 px-2.5 rounded-lg
                   bg-[#141418]/80 border border-white/[0.08] text-[#9e9ea4] text-xs font-normal"
        role="status"
        aria-label="Preview Environment active"
      >
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#9e9ea4]" aria-hidden="true" />
        Preview Environment
      </div>
    )
  }

  return (
    <div
      className="hidden sm:inline-flex items-center gap-2 h-7 px-2.5 rounded-lg
                 bg-[#141418]/80 border border-white/[0.08] text-[#9e9ea4] text-xs font-normal"
      role="status"
      aria-label="Live backend mode active"
    >
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#4cc38a]" aria-hidden="true" />
      Live telemetry
    </div>
  )
}
