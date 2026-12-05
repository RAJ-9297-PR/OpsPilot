import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { Suspense, lazy } from 'react'
import { PageLoadingState } from '@/components/shared/LoadingSpinner'

/**
 * Lazy-load pages so the initial bundle is small.
 * Each page is only downloaded when the user navigates to it.
 * React.lazy + Suspense handles this automatically.
 */
const ExecutiveOverview    = lazy(() => import('@/pages/ExecutiveOverview'))
const AnalyzeOperation     = lazy(() => import('@/pages/AnalyzeOperation'))
const DecisionsApprovals   = lazy(() => import('@/pages/DecisionsApprovals'))
const ReplenishmentRequests = lazy(() => import('@/pages/ReplenishmentRequests'))
const OutcomeMonitoring    = lazy(() => import('@/pages/OutcomeMonitoring'))
const AuditTrail           = lazy(() => import('@/pages/AuditTrail'))
const Settings             = lazy(() => import('@/pages/Settings'))

function PageFallback() {
  return <PageLoadingState label="Loading page…" />
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/"              element={<ExecutiveOverview />}     />
            <Route path="/analyze"       element={<AnalyzeOperation />}      />
            <Route path="/decisions"     element={<DecisionsApprovals />}    />
            <Route path="/replenishment" element={<ReplenishmentRequests />} />
            <Route path="/outcomes"      element={<OutcomeMonitoring />}     />
            <Route path="/audit"         element={<AuditTrail />}            />
            <Route path="/settings"      element={<Settings />}              />
            {/* 404 fallback */}
            <Route path="*" element={
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <p className="text-4xl font-bold text-slate-200 mb-2">404</p>
                <p className="text-sm text-slate-500">Page not found</p>
              </div>
            } />
          </Routes>
        </Suspense>
      </AppLayout>
    </BrowserRouter>
  )
}
