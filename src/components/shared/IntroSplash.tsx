import { useCallback, useEffect, useRef, useState } from 'react'
import { CursorSpotlightOverlay } from '@/components/shared/InteractivePrimitives'
import { cn } from '@/lib/utils'

type LandingPhase = 'landing' | 'zoomin' | 'entered'

/**
 * IntroSplash — Minimal obsidian landing screen showing the large OpsPilot
 * centerpiece over subtle textured obsidian black, smoothly zooming in at the
 * end into the Overview workspace.
 */
export function IntroSplash({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<LandingPhase>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return 'entered'
    }
    return 'landing'
  })
  const exitingRef = useRef(false)

  const triggerZoomIn = useCallback(() => {
    if (exitingRef.current) return
    exitingRef.current = true
    setPhase('zoomin')
    window.setTimeout(() => setPhase('entered'), 640)
  }, [])

  useEffect(() => {
    if (phase === 'entered') return

    const autoTimer = window.setTimeout(triggerZoomIn, 1850)

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        triggerZoomIn()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(autoTimer)
      window.removeEventListener('keydown', onKey)
    }
  }, [phase, triggerZoomIn])

  if (phase === 'entered') {
    return <>{children}</>
  }

  const isZoomingIn = phase === 'zoomin'

  return (
    <div
      onClick={triggerZoomIn}
      aria-label="OpsPilot intro"
      className={cn(
        'relative h-screen w-screen overflow-hidden bg-[#050507] canvas-ambient flex items-center justify-center select-none',
        'transition-opacity duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]',
        isZoomingIn ? 'opacity-0' : 'opacity-100'
      )}
    >
      <CursorSpotlightOverlay />
      <div className="canvas-texture-glow" aria-hidden="true" />

      {/* Simple bold OpsPilot centerpiece that smoothly zooms IN at the end */}
      <div
        className={cn(
          'relative z-10 flex flex-col items-center gap-4 will-change-transform',
          'transition-transform duration-650 ease-[cubic-bezier(0.16,1,0.3,1)]',
          isZoomingIn ? 'scale-[2.8]' : 'scale-100 animate-fade-in'
        )}
      >
        <div className="flex items-center gap-4">
          <svg viewBox="0 0 24 24" className="w-11 h-11 sm:w-14 sm:h-14 text-[#ededed]" fill="currentColor" aria-hidden="true">
            <circle cx="9" cy="12" r="5" className="animate-mark-left" />
            <circle cx="15" cy="12" r="5" className="animate-mark-right" />
          </svg>
          <h1 className="text-5xl sm:text-7xl font-medium tracking-tight text-[#ededed]">
            OpsPilot
          </h1>
        </div>
      </div>
    </div>
  )
}
