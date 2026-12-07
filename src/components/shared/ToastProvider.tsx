import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ToastContext, type ToastInput, type ToastType } from './toast'

interface ToastItem extends ToastInput {
  id: number
  durationMs: number
}

const TOAST_ACCENT: Record<ToastType, { border: string; icon: string; bar: string }> = {
  success: {
    border: 'border-[#4cc38a]/30',
    icon: 'text-[#4cc38a]',
    bar: '#4cc38a',
  },
  error: {
    border: 'border-[#e5484d]/35',
    icon: 'text-[#e5484d]',
    bar: '#e5484d',
  },
  info: {
    border: 'border-white/[0.16]',
    icon: 'text-[#60a5fa]',
    bar: '#60a5fa',
  },
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const idRef = useRef(0)
  const timersRef = useRef<Map<number, number>>(new Map())

  const dismiss = useCallback((id: number) => {
    const timer = timersRef.current.get(id)
    if (timer !== undefined) {
      window.clearTimeout(timer)
      timersRef.current.delete(id)
    }
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const showToast = useCallback(
    (input: ToastInput) => {
      const id = ++idRef.current
      const durationMs = input.durationMs ?? 4200
      setToasts(prev => [...prev.slice(-3), { ...input, id, durationMs }])
      const timer = window.setTimeout(() => {
        timersRef.current.delete(id)
        setToasts(prev => prev.filter(t => t.id !== id))
      }, durationMs)
      timersRef.current.set(id, timer)
    },
    []
  )

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      timers.forEach(t => window.clearTimeout(t))
      timers.clear()
    }
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toasts.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed bottom-5 right-5 z-[115] flex flex-col gap-2.5 w-[min(360px,calc(100vw-2rem))] pointer-events-none"
            role="region"
            aria-label="Notifications"
          >
            {toasts.map(toast => {
              const style = TOAST_ACCENT[toast.type]
              const Icon =
                toast.type === 'success'
                  ? CheckCircle2
                  : toast.type === 'error'
                  ? AlertCircle
                  : Info

              return (
                <div
                  key={toast.id}
                  role="status"
                  className={cn(
                    'pointer-events-auto glass-floating animate-pop-morph overflow-hidden px-4 py-3 space-y-2.5',
                    style.border
                  )}
                >
                  <div className="flex items-start gap-3">
                    <Icon size={16} strokeWidth={1.6} className={cn('mt-0.5 flex-shrink-0', style.icon)} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[#ededed] leading-snug">{toast.title}</p>
                      {toast.description && (
                        <p className="text-[11px] text-[#9e9ea4] mt-0.5 leading-relaxed break-words">
                          {toast.description}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => dismiss(toast.id)}
                      aria-label="Dismiss notification"
                      className="w-6 h-6 -mr-1 -mt-0.5 rounded-md flex items-center justify-center text-[#6e6e73] hover:text-[#ededed] hover:bg-white/[0.06] transition-colors flex-shrink-0"
                    >
                      <X size={13} strokeWidth={1.6} />
                    </button>
                  </div>

                  {/* Established 12-segment shrinking timer bar */}
                  <div className="h-[7px] w-full rounded-[4px] border border-white/[0.14] bg-black/35 p-[1.5px] flex items-stretch gap-[2px]">
                    {Array.from({ length: 12 }).map((_, segIdx) => {
                      const ratio = segIdx / 11
                      const mixPct = Math.round(28 + ratio * 72)
                      const stepMs = Math.round(toast.durationMs / 12)
                      const delayMs = (11 - segIdx) * stepMs

                      return (
                        <span
                          key={segIdx}
                          className={cn(
                            'toast-seg-drain flex-1 h-full',
                            segIdx === 0 && 'rounded-l-[2px]',
                            segIdx === 11 && 'rounded-r-[2px]',
                            segIdx > 0 && segIdx < 11 && 'rounded-[1px]'
                          )}
                          style={{
                            backgroundColor: `color-mix(in srgb, ${style.bar} ${mixPct}%, rgba(255,255,255,0.06))`,
                            animationDuration: `${stepMs}ms`,
                            animationDelay: `${delayMs}ms`,
                          }}
                        />
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  )
}
