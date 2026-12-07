import { useId } from 'react'
import { cn } from '@/lib/utils'

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  label?: string
}

const sizePx = {
  sm: 16,
  md: 26,
  lg: 36,
}

export function LoadingSpinner({ size = 'md', className, label = 'Loading…' }: LoadingSpinnerProps) {
  const px = sizePx[size]
  const gradId = useId()

  return (
    <div className={cn('flex flex-col items-center justify-center gap-2.5', className)} role="status">
      <svg
        width={px}
        height={px}
        viewBox="0 0 24 24"
        fill="none"
        className="spinner will-change-transform"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ededed" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#ededed" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#ededed" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="2"
        />
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke={`url(#${gradId})`}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="40 20"
        />
      </svg>
      {label && <span className="text-xs text-[#6e6e73]">{label}</span>}
    </div>
  )
}

export function PageLoadingState({ label: _label }: { label?: string }) {
  return null
}
