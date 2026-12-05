import { cn } from '@/lib/utils'
import type { RiskLevel, OperationStatus } from '@/types'
import { riskColors, statusColors, statusLabel } from '@/lib/utils'

// ─── Generic Badge ────────────────────────────────────────────────────────────
interface BadgeProps {
  children: React.ReactNode
  className?: string
  variant?: 'default' | 'outline'
}

export function Badge({ children, className, variant = 'default' }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
        variant === 'outline' && 'border border-current bg-transparent',
        className
      )}
    >
      {children}
    </span>
  )
}

// ─── Risk Level Badge ─────────────────────────────────────────────────────────
interface RiskBadgeProps {
  level: RiskLevel
  className?: string
}

export function RiskBadge({ level, className }: RiskBadgeProps) {
  const labels: Record<RiskLevel, string> = {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    critical: 'Critical',
  }
  return (
    <Badge className={cn(riskColors(level), className)}>
      {labels[level]}
    </Badge>
  )
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
interface StatusBadgeProps {
  status: OperationStatus
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <Badge className={cn(statusColors(status), className)}>
      {statusLabel(status)}
    </Badge>
  )
}
