import { cn } from '@/lib/utils'

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  label?: string
}

const sizeMap = {
  sm: 'w-4 h-4 border-2',
  md: 'w-8 h-8 border-2',
  lg: 'w-12 h-12 border-3',
}

export function LoadingSpinner({ size = 'md', className, label = 'Loading…' }: LoadingSpinnerProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3', className)} role="status">
      <div
        className={cn(
          'rounded-full border-slate-200 border-t-teal-500 spinner',
          sizeMap[size]
        )}
        aria-hidden="true"
      />
      <span className="text-sm text-slate-500">{label}</span>
    </div>
  )
}

export function PageLoadingState({ label = 'Loading data…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center h-64">
      <LoadingSpinner size="lg" label={label} />
    </div>
  )
}
