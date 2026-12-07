import { cn } from '@/lib/utils'
import { AlertCircle } from 'lucide-react'

interface EmptyStateProps {
  title?: string
  description?: string
  icon?: React.ReactNode
  action?: React.ReactNode
  className?: string
}

export function EmptyState({
  title = 'No data available',
  description = 'There is nothing to display here yet',
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center py-14 px-6',
        className
      )}
      role="status"
    >
      <div className="w-10 h-10 rounded-xl bg-[#232328] border border-white/[0.08] flex items-center justify-center mb-3">
        {icon ?? <AlertCircle className="text-[#6e6e73]" size={18} strokeWidth={1.5} aria-hidden="true" />}
      </div>
      <h3 className="text-sm font-medium text-[#ededed] mb-1">{title}</h3>
      <p className="text-xs text-[#6e6e73] max-w-xs leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

interface ErrorStateProps {
  message?: string
  retry?: () => void
}

export function ErrorState({ message = 'Something went wrong', retry }: ErrorStateProps) {
  return (
    <div className="card-surface flex flex-col items-center justify-center py-14 px-6 text-center" role="alert">
      <div className="w-10 h-10 rounded-xl bg-[#e5484d]/12 border border-[#e5484d]/25 flex items-center justify-center mb-3">
        <AlertCircle className="text-[#e5484d]" size={18} strokeWidth={1.5} />
      </div>
      <p className="text-sm text-[#ededed] font-medium mb-1">Error loading data</p>
      <p className="text-xs text-[#6e6e73] mb-4 max-w-md">{message}</p>
      {retry && (
        <button
          type="button"
          onClick={retry}
          className="h-8 px-4 rounded-lg bg-[#ededed] hover:bg-white text-[#111113] text-xs font-medium transition-colors duration-150"
        >
          Try again
        </button>
      )}
    </div>
  )
}
