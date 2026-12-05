import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'

interface AppLayoutProps {
  children: React.ReactNode
}

/**
 * AppLayout — the master shell.
 * Sidebar + main content area.
 * The `overflow-hidden` on the outer div prevents double scrollbars.
 * Only the main content area scrolls.
 */
export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-slate-100">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <TopBar />
        <main
          className="flex-1 overflow-y-auto p-6"
          id="main-content"
          tabIndex={-1}
          aria-label="Page content"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
