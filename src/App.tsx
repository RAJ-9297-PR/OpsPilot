import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { IntroSplash } from '@/components/shared/IntroSplash'
import { ToastProvider } from '@/components/shared/ToastProvider'
import { Component, type ReactNode } from 'react'
import ExecutiveOverview from '@/pages/ExecutiveOverview'
import AnalyzeOperation from '@/pages/AnalyzeOperation'
import DecisionsApprovals from '@/pages/DecisionsApprovals'
import ReplenishmentRequests from '@/pages/ReplenishmentRequests'
import OutcomeMonitoring from '@/pages/OutcomeMonitoring'
import AuditTrail from '@/pages/AuditTrail'
import BackendArchitecture from '@/pages/BackendArchitecture'
import Settings from '@/pages/Settings'

class RouteErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="glass-panel rounded-lg p-6 max-w-lg mx-auto mt-12 text-center space-y-3">
          <p className="text-[14px] font-medium text-[#ededed]">Something went wrong rendering this view</p>
          <p className="text-[12px] text-[#78787d]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="btn btn-secondary text-[12px]"
          >
            Retry view
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

function AppRoutes() {
  const location = useLocation()
  return (
    <RouteErrorBoundary key={`${location.pathname}${location.search}`}>
      <div key={location.pathname} className="animate-fade-in">
        <Routes>
          <Route path="/"              element={<ExecutiveOverview />}     />
          <Route path="/analyze"       element={<AnalyzeOperation />}      />
          <Route path="/decisions"     element={<DecisionsApprovals />}    />
          <Route path="/replenishment" element={<ReplenishmentRequests />} />
          <Route path="/outcomes"      element={<OutcomeMonitoring />}     />
          <Route path="/audit"         element={<AuditTrail />}            />
          <Route path="/architecture"  element={<BackendArchitecture />}   />
          <Route path="/settings"      element={<Settings />}              />
          {/* 404 fallback */}
          <Route path="*" element={
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <p className="text-4xl font-bold text-slate-200 mb-2">404</p>
              <p className="text-sm text-slate-500">Page not found</p>
            </div>
          } />
        </Routes>
      </div>
    </RouteErrorBoundary>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <IntroSplash>
          <AppLayout>
            <AppRoutes />
          </AppLayout>
        </IntroSplash>
      </ToastProvider>
    </BrowserRouter>
  )
}
