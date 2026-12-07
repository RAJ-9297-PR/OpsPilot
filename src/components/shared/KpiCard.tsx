import { cn } from '@/lib/utils'
import type { KpiMetric } from '@/types'

interface KpiCardProps {
  metric: KpiMetric
  className?: string
}

/**
 * KpiCard — stat card without decorative icons or mini charts.
 * Label, tabular figure, and plain comparison context.
 */
export function KpiCard({ metric, className }: KpiCardProps) {
  const deltaTone =
    metric.trend === 'up'
      ? 'text-[#4cc38a]'
      : metric.trend === 'down'
      ? 'text-[#e5484d]'
      : 'text-[#7a8296]'

  return (
    <div className={cn('card-surface card-spotlight card-hover p-5 animate-fade-in', className)}>
      <p className="text-xs font-normal text-[#a3a9b8] mb-2">
        {metric.label}
      </p>
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-medium text-[#eef0f5] tabular-nums">
            {typeof metric.value === 'number'
              ? metric.value.toLocaleString()
              : metric.value}
          </span>
          {metric.unit && (
            <span className="text-xs text-[#7a8296] font-normal">{metric.unit}</span>
          )}
        </div>
        <span className={cn('font-mono text-xs font-normal tabular-nums', deltaTone)}>
          {metric.trendValue}
        </span>
      </div>
      <p className="text-xs text-[#7a8296] mt-2 truncate">{metric.description}</p>
    </div>
  )
}
