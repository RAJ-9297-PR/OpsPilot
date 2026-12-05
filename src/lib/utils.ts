import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { RiskLevel, OperationStatus, TrendDirection } from '@/types'

/**
 * cn — merge Tailwind classes intelligently.
 * clsx handles conditional logic, twMerge resolves conflicts (e.g. p-2 + p-4 → p-4).
 * This is the shadcn/ui convention and works great with Tailwind.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format a number with locale-appropriate separators.
 * E.g. 1234567 → "1,234,567"
 */
export function formatNumber(value: number, decimals = 0): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/**
 * Format a currency value.
 * E.g. 12500 → "$12,500"
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value)
}

/**
 * Format an ISO date string for display.
 * E.g. "2026-10-27T09:15:00Z" → "Oct 27, 09:15"
 */
export function formatDateTime(isoString: string): string {
  return new Date(isoString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

/**
 * Return Tailwind background + text colour classes for a risk level.
 * Centralised here so colours are consistent across every component.
 */
export function riskColors(level: RiskLevel): string {
  const map: Record<RiskLevel, string> = {
    low:      'bg-success-100 text-green-700',
    medium:   'bg-warning-100 text-amber-700',
    high:     'bg-orange-100 text-orange-700',
    critical: 'bg-danger-100 text-red-700',
  }
  return map[level]
}

/**
 * Return colour classes for an operation status.
 */
export function statusColors(status: OperationStatus): string {
  const map: Record<OperationStatus, string> = {
    pending:           'bg-slate-100 text-slate-600',
    analyzing:         'bg-info-100 text-blue-700',
    awaiting_approval: 'bg-warning-100 text-amber-700',
    approved:          'bg-success-100 text-green-700',
    rejected:          'bg-danger-100 text-red-700',
    completed:         'bg-teal-100 text-teal-700',
    failed:            'bg-danger-100 text-red-700',
  }
  return map[status]
}

/**
 * Return a human-readable label for an operation status.
 */
export function statusLabel(status: OperationStatus): string {
  const map: Record<OperationStatus, string> = {
    pending:           'Pending',
    analyzing:         'Analyzing',
    awaiting_approval: 'Awaiting Approval',
    approved:          'Approved',
    rejected:          'Rejected',
    completed:         'Completed',
    failed:            'Failed',
  }
  return map[status]
}

/**
 * Return colour class for trend direction.
 */
export function trendColor(direction: TrendDirection): string {
  if (direction === 'up')   return 'text-success-500'
  if (direction === 'down') return 'text-danger-500'
  return 'text-slate-400'
}
