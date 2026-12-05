import { cn } from '@/lib/utils'
import type { KpiMetric } from '@/types'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface KpiCardProps {
  metric: KpiMetric
  className?: string
}

/**
 * KpiCard — compact key performance indicator.
 * Shows the primary value, unit, trend indicator, and description.
 *
 * Design decisions:
 * - White card on light canvas for contrast.
 * - Teal left border accent to brand the card.
 * - Trend arrow colour: green = good change, red = bad change.
 *   Note: "up" is not always good (e.g. Pending Approvals ↑ is bad).
 *   For now we keep it directional; a `trendPositive` prop can refine later.
 */
export function KpiCard({ metric, className }: KpiCardProps) {
  const TrendIcon =
    metric.trend === 'up'
      ? TrendingUp
      : metric.trend === 'down'
        ? TrendingDown
        : Minus

  const trendClass =
    metric.trend === 'up'
      ? 'text-success-500'
      : metric.trend === 'down'
        ? 'text-danger-500'
        : 'text-slate-400'

  return (
    <div
      className={cn(
        'card-hover bg-white rounded-xl border border-slate-200 p-5',
        'border-l-4 border-l-teal-500',
        'animate-fade-in',
        className
      )}
    >
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
        {metric.label}
      </p>
      <div className="flex items-end gap-2 mb-2">
        <span className="text-3xl font-semibold text-slate-900 leading-none">
          {typeof metric.value === 'number'
            ? metric.value.toLocaleString()
            : metric.value}
        </span>
        {metric.unit && (
          <span className="text-sm text-slate-500 mb-0.5">{metric.unit}</span>
        )}
      </div>
      <div className={cn('flex items-center gap-1 text-xs font-medium', trendClass)}>
        <TrendIcon size={13} aria-hidden="true" />
        <span>{metric.trendValue} vs last period</span>
      </div>
      <p className="text-xs text-slate-400 mt-2">{metric.description}</p>
    </div>
  )
}
