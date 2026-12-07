import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Sidebar, type SidebarCounts } from './Sidebar'
import { TopBar } from './TopBar'
import { CursorSpotlightOverlay, ScrollProgressBar } from '@/components/shared/InteractivePrimitives'
import { CommandPalette } from '@/components/shared/CommandPalette'
import { fetchDecisions } from '@/services/api/decisionsApi'
import { fetchReplenishmentRequests } from '@/services/api/replenishmentApi'
import { fetchOutcomes } from '@/services/api/outcomesApi'
import { fetchAuditLog } from '@/services/api/auditApi'

interface AppLayoutProps {
  children: React.ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [counts, setCounts] = useState<SidebarCounts>({
    pending: 0,
    approved: 0,
    replenishments: 0,
    outcomes: 0,
    audits: 0,
  })

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen(prev => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    let active = true
    void Promise.all([
      fetchDecisions(),
      fetchReplenishmentRequests(),
      fetchOutcomes(),
      fetchAuditLog(),
    ])
      .then(([dec, rep, out, aud]) => {
        if (!active) return
        setCounts({
          pending: dec.data.filter(d => d.Approval_status === 'AWAITING_APPROVAL').length,
          approved: dec.data.filter(d => d.Approval_status === 'APPROVED' || d.Approval_status === 'NOT_REQUIRED').length,
          replenishments: rep.data.length,
          outcomes: out.data.length,
          audits: aud.data.length,
        })
      })
      .catch(() => {
        // Non-blocking sidebar counter refresh
      })
    return () => { active = false }
  }, [pathname])

  return (
    <div className="flex h-screen overflow-hidden canvas-ambient text-[#ededed] animate-fade-in">
      <div className="canvas-texture-glow" aria-hidden="true" />
      <CursorSpotlightOverlay />
      <div className="relative z-10 flex flex-1 min-w-0 h-full overflow-hidden">
        <Sidebar
          counts={counts}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onOpenPalette={() => setPaletteOpen(true)}
        />
        <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          <TopBar onOpenMobileMenu={() => setMobileOpen(true)} />
          <ScrollProgressBar targetId="main-content" />
          <main
            className="flex-1 overflow-y-auto px-3.5 sm:px-6 pb-6 pt-1"
            id="main-content"
            tabIndex={-1}
            aria-label="Page content"
          >
            <div className="max-w-[1440px] mx-auto h-full">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
