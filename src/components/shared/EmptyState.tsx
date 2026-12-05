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
  description = 'There is nothing to display here yet.',
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center py-16 px-6',
        className
      )}
      role="status"
    >
      <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
        {icon ?? <AlertCircle className="text-slate-400" size={22} aria-hidden="true" />}
      </div>
      <h3 className="text-sm font-semibold text-slate-700 mb-1">{title}</h3>
      <p className="text-xs text-slate-400 max-w-xs">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

interface ErrorStateProps {
  message?: string
  retry?: () => void
}

export function ErrorState({ message = 'Something went wrong.', retry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center" role="alert">
      <AlertCircle className="text-danger-500 mb-3" size={28} />
      <p className="text-sm text-slate-700 font-medium mb-1">Error loading data</p>
      <p className="text-xs text-slate-400 mb-4">{message}</p>
      {retry && (
        <button
          onClick={retry}
          className="text-xs text-teal-600 underline hover:text-teal-800 transition-colors"
        >
          Try again
        </button>
      )}
    </div>
  )
}
