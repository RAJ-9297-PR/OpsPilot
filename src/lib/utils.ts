import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { RiskLevel, OperationStatus, TrendDirection } from '@/types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatNumber(value: number, decimals = 0): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatDateTime(raw?: string | null): string {
  if (!raw) return '—'
  const normalized = raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`
  const date = new Date(normalized)
  if (isNaN(date.getTime())) return String(raw)
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function riskColors(level: RiskLevel): string {
  const map: Record<RiskLevel, string> = {
    low:      'bg-[#4cc38a]/12 text-[#4cc38a] border border-[#4cc38a]/25',
    medium:   'bg-[#eab308]/12 text-[#eab308] border border-[#eab308]/25',
    high:     'bg-[#f97316]/12 text-[#fb923c] border border-[#f97316]/25',
    critical: 'bg-[#e5484d]/12 text-[#e5484d] border border-[#e5484d]/25',
  }
  return map[level]
}

export function statusColors(status: OperationStatus): string {
  const map: Record<OperationStatus, string> = {
    pending:           'bg-white/[0.06] text-[#9e9ea4] border border-white/[0.08]',
    analyzing:         'bg-[#3b82f6]/12 text-[#60a5fa] border border-[#3b82f6]/25',
    awaiting_approval: 'bg-[#eab308]/12 text-[#eab308] border border-[#eab308]/25',
    approved:          'bg-[#4cc38a]/12 text-[#4cc38a] border border-[#4cc38a]/25',
    rejected:          'bg-[#e5484d]/12 text-[#e5484d] border border-[#e5484d]/25',
    completed:         'bg-[#4cc38a]/12 text-[#4cc38a] border border-[#4cc38a]/25',
    failed:            'bg-[#e5484d]/12 text-[#e5484d] border border-[#e5484d]/25',
  }
  return map[status]
}

export function statusLabel(status: OperationStatus): string {
  const map: Record<OperationStatus, string> = {
    pending:           'Pending',
    analyzing:         'Analyzing',
    awaiting_approval: 'Awaiting approval',
    approved:          'Approved',
    rejected:          'Rejected',
    completed:         'Completed',
    failed:            'Failed',
  }
  return map[status]
}

export function trendColor(direction: TrendDirection): string {
  if (direction === 'up')   return 'text-[#4cc38a]'
  if (direction === 'down') return 'text-[#e5484d]'
  return 'text-[#6e6e73]'
}

export function approvalPillStyle(status: string): { label: string; cls: string } {
  const map: Record<string, { label: string; cls: string }> = {
    AWAITING_APPROVAL: {
      label: 'Awaiting approval',
      cls: 'bg-[#eab308]/12 text-[#eab308] border border-[#eab308]/25',
    },
    APPROVED: {
      label: 'Approved',
      cls: 'bg-[#4cc38a]/12 text-[#4cc38a] border border-[#4cc38a]/25',
    },
    NOT_REQUIRED: {
      label: 'Auto-approved',
      cls: 'bg-[#3b82f6]/12 text-[#60a5fa] border border-[#3b82f6]/25',
    },
    AUTO_APPROVED: {
      label: 'Auto-approved',
      cls: 'bg-[#3b82f6]/12 text-[#60a5fa] border border-[#3b82f6]/25',
    },
    REJECTED: {
      label: 'Rejected',
      cls: 'bg-[#e5484d]/12 text-[#e5484d] border border-[#e5484d]/25',
    },
  }
  return map[status] ?? {
    label: status,
    cls: 'bg-white/[0.06] text-[#9e9ea4] border border-white/[0.08]',
  }
}

export function severityPillStyle(severity: string): string {
  const s = (severity || '').toLowerCase()
  if (s === 'critical') return 'bg-[#e5484d]/12 text-[#e5484d] border border-[#e5484d]/25'
  if (s === 'high')     return 'bg-[#f97316]/12 text-[#fb923c] border border-[#f97316]/25'
  if (s === 'medium')   return 'bg-[#eab308]/12 text-[#eab308] border border-[#eab308]/25'
  return 'bg-[#4cc38a]/12 text-[#4cc38a] border border-[#4cc38a]/25'
}

export function replenishmentStatusStyle(status: string): string {
  const map: Record<string, string> = {
    CREATED:      'bg-white/[0.06] text-[#9e9ea4] border border-white/[0.08]',
    ORDER_PLACED: 'bg-[#3b82f6]/12 text-[#60a5fa] border border-[#3b82f6]/25',
    IN_PROGRESS:  'bg-[#eab308]/12 text-[#eab308] border border-[#eab308]/25',
    RECEIVED:     'bg-[#a855f7]/12 text-[#c084fc] border border-[#a855f7]/25',
    COMPLETED:    'bg-[#4cc38a]/12 text-[#4cc38a] border border-[#4cc38a]/25',
    CANCELLED:    'bg-white/[0.05] text-[#6e6e73] border border-white/[0.07]',
    REJECTED:     'bg-[#e5484d]/12 text-[#e5484d] border border-[#e5484d]/25',
  }
  return map[status] ?? 'bg-white/[0.06] text-[#9e9ea4] border border-white/[0.08]'
}

export function outcomeQualityStyle(quality: string): string {
  const map: Record<string, string> = {
    SUCCESS:         'bg-[#4cc38a]/12 text-[#4cc38a] border border-[#4cc38a]/25',
    PARTIAL_SUCCESS: 'bg-[#eab308]/12 text-[#eab308] border border-[#eab308]/25',
    MIXED_RESULTS:   'bg-[#f97316]/12 text-[#fb923c] border border-[#f97316]/25',
    REGRESSION:      'bg-[#e5484d]/12 text-[#e5484d] border border-[#e5484d]/25',
    FAILED:          'bg-[#e5484d]/12 text-[#e5484d] border border-[#e5484d]/25',
    NO_IMPROVEMENT:  'bg-white/[0.06] text-[#9e9ea4] border border-white/[0.08]',
  }
  return map[quality] ?? 'bg-white/[0.06] text-[#9e9ea4] border border-white/[0.08]'
}
