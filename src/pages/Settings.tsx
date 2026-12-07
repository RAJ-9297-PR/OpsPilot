import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { checkPlatformHealth } from '@/services/api/healthApi'
import { DATA_BASE_URL, isHtmlFallbackResponse, N8N_BASE_URL, USE_DEMO_DATA } from '@/services/api/apiClient'
import { ScrollReveal } from '@/components/shared/InteractivePrimitives'
import { cn } from '@/lib/utils'
import type { ServiceHealthItem } from '@/types'
import {
  ArrowRight,
  Check,
  Copy,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'

const PREFS_KEY = 'opspilot_ui_prefs'

interface UiPrefs {
  defaultFilterPendingOnly: boolean
  compactTables: boolean
  lightMode: boolean
}

type GearSpeed = 'paused' | 'calm' | 'normal' | 'turbo'

const DEFAULT_PREFS: UiPrefs = {
  defaultFilterPendingOnly: false,
  compactTables: false,
  lightMode: false,
}

function loadPrefs(): UiPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (raw) return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<UiPrefs>) }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_PREFS
}

interface ProbeEntry extends ServiceHealthItem {
  latencyMs?: number
}

/**
 * Generates an involute-style machined gear silhouette path with curved flanks,
 * chamfered tips, and smooth root fillets.
 */
function buildInvoluteGearPath(
  cx: number,
  cy: number,
  outerR: number,
  rootR: number,
  teeth: number
): string {
  const step = (Math.PI * 2) / teeth
  const parts: string[] = []

  for (let i = 0; i < teeth; i++) {
    const base = i * step
    const aRootStart = base
    const aFlankUp = base + step * 0.18
    const aTipStart = base + step * 0.28
    const aTipEnd = base + step * 0.52
    const aFlankDown = base + step * 0.62
    const aRootEnd = base + step * 0.8

    const pt = (r: number, a: number) =>
      `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`

    if (i === 0) {
      parts.push(`M ${pt(rootR, aRootStart)}`)
    } else {
      parts.push(`L ${pt(rootR, aRootStart)}`)
    }
    parts.push(`Q ${pt(rootR + (outerR - rootR) * 0.35, aFlankUp)} ${pt(outerR, aTipStart)}`)
    parts.push(`L ${pt(outerR, aTipEnd)}`)
    parts.push(`Q ${pt(rootR + (outerR - rootR) * 0.35, aFlankDown)} ${pt(rootR, aRootEnd)}`)
  }
  parts.push('Z')
  return parts.join(' ')
}

function RealisticGear({
  id,
  size,
  teeth,
  spokes = 5,
  accent,
  phaseDeg = 0,
  className,
  style,
}: {
  id: string
  size: number
  teeth: number
  spokes?: number
  accent: string
  phaseDeg?: number
  className?: string
  style?: React.CSSProperties
}) {
  const cx = 50
  const cy = 50
  const outerR = 46
  const rootR = 37
  const rimInnerR = 29
  const hubR = 13

  const gearPath = buildInvoluteGearPath(cx, cy, outerR, rootR, teeth)

  // Machined spoke cutouts inside web
  const spokeAngles = Array.from({ length: spokes }, (_, i) => (i * 360) / spokes)

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      style={{
        ...style,
        filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.65))',
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`metal-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#52525b" />
          <stop offset="45%" stopColor="#27272d" />
          <stop offset="100%" stopColor="#141418" />
        </linearGradient>
        <linearGradient id={`bevel-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.03)" />
        </linearGradient>
        <radialGradient id={`hub-${id}`} cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#71717a" />
          <stop offset="60%" stopColor="#27272c" />
          <stop offset="100%" stopColor="#0f0f13" />
        </radialGradient>
      </defs>

      <g transform={`rotate(${phaseDeg} 50 50)`}>
        {/* Main CNC gear body */}
        <path
          d={gearPath}
          fill={`url(#metal-${id})`}
          stroke={`url(#bevel-${id})`}
          strokeWidth="1.25"
        />

        {/* Recessed web groove */}
        <circle
          cx={cx}
          cy={cy}
          r={rimInnerR}
          fill="#101014"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1.1"
        />

        {/* Machined radial spokes */}
        {spokeAngles.map(deg => (
          <g key={deg} transform={`rotate(${deg} 50 50)`}>
            <rect
              x={46.5}
              y={22}
              width={7}
              height={24}
              rx={2}
              fill={`url(#metal-${id})`}
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="0.7"
            />
          </g>
        ))}

        {/* Precision pitch ring accent */}
        <circle
          cx={cx}
          cy={cy}
          r={33}
          fill="none"
          stroke={accent}
          strokeOpacity="0.4"
          strokeWidth="0.9"
          strokeDasharray="3 2"
        />

        {/* Center machined hub + hex axle + bolts */}
        <circle
          cx={cx}
          cy={cy}
          r={hubR}
          fill={`url(#hub-${id})`}
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1"
        />
        <circle
          cx={cx}
          cy={cy}
          r={5.2}
          fill="#070709"
          stroke={accent}
          strokeOpacity="0.65"
          strokeWidth="1.2"
        />
        {[0, 90, 180, 270].map(deg => {
          const rad = (deg * Math.PI) / 180
          return (
            <circle
              key={deg}
              cx={cx + 9.2 * Math.cos(rad)}
              cy={cy + 9.2 * Math.sin(rad)}
              r={1.15}
              fill="rgba(255,255,255,0.42)"
            />
          )
        })}
      </g>
    </svg>
  )
}

function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  description: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full text-left flex items-center justify-between gap-4 py-2.5 px-2.5 -mx-2.5 rounded-xl hover:bg-white/[0.03] transition-colors duration-150"
    >
      <div>
        <p className="text-sm font-medium text-[#ededed]">{label}</p>
        <p className="text-xs text-[#6e6e73] mt-0.5">{description}</p>
      </div>
      <span
        className={cn(
          'relative inline-flex h-5 w-9 flex-shrink-0 items-center rounded-full border transition-colors duration-200',
          checked
            ? 'bg-[#4cc38a]/25 border-[#4cc38a]/60'
            : 'bg-[#111115] border-white/[0.14]'
        )}
      >
        <span
          className={cn(
            'inline-block h-3.5 w-3.5 rounded-full transition-transform duration-200',
            checked
              ? 'translate-x-[18px] bg-[#4cc38a]'
              : 'translate-x-[3px] bg-[#9e9ea4]'
          )}
        />
      </span>
    </button>
  )
}

export default function Settings() {
  const [services, setServices] = useState<ProbeEntry[]>([])
  const [checking, setChecking] = useState(true)
  const [probingName, setProbingName] = useState<string | null>(null)
  const [prefs, setPrefs] = useState<UiPrefs>(loadPrefs)
  const [gearSpeed, setGearSpeed] = useState<GearSpeed>('normal')
  const [gearHover, setGearHover] = useState(false)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [activeConfigId, setActiveConfigId] = useState<string | null>(null)
  const [hoveredSvc, setHoveredSvc] = useState<{
    svc: ProbeEntry
    left: number
    top: number
    placeBelow: boolean
  } | null>(null)

  const measureServices = useCallback(async (): Promise<ProbeEntry[]> => {
    const base = await checkPlatformHealth()
    return Promise.all(
      base.map(async item => {
        if (item.status !== 'online') return item
        const t0 = performance.now()
        try {
          const res = await fetch(item.endpoint, { signal: AbortSignal.timeout(3000) })
          const text = await res.text()
          if (!res.ok || isHtmlFallbackResponse(res, text)) return item
          return { ...item, latencyMs: Math.max(1, Math.round(performance.now() - t0)) }
        } catch {
          return item
        }
      })
    )
  }, [])

  const runHealthCheck = useCallback(async () => {
    setChecking(true)
    const measured = await measureServices()
    setServices(measured)
    setChecking(false)
  }, [measureServices])

  const pingSingle = useCallback(async (svc: ProbeEntry) => {
    setProbingName(svc.name)
    const fallbackStatus = svc.name.includes('Ollama') ? 'offline' : 'not_connected'
    if (USE_DEMO_DATA) {
      setServices(prev =>
        prev.map(s =>
          s.name === svc.name
            ? {
                ...s,
                status: fallbackStatus,
                detail: 'Local automation services are not exposed in this hosted environment.',
                latencyMs: undefined,
              }
            : s
        )
      )
      setProbingName(null)
      return
    }
    const t0 = performance.now()
    try {
      const res = await fetch(svc.endpoint, { signal: AbortSignal.timeout(3500) })
      const text = await res.text()
      const ms = Math.max(1, Math.round(performance.now() - t0))
      const htmlFallback = isHtmlFallbackResponse(res, text)
      const isOnline = res.ok && !htmlFallback
      setServices(prev =>
        prev.map(s =>
          s.name === svc.name
            ? {
                ...s,
                status: isOnline ? 'online' : htmlFallback ? fallbackStatus : 'offline',
                detail: htmlFallback
                  ? 'Local automation services are not exposed in this hosted environment.'
                  : res.ok
                  ? text.slice(0, 80) || 'OK'
                  : `HTTP ${res.status}`,
                latencyMs: isOnline ? ms : undefined,
              }
            : s
        )
      )
    } catch (err) {
      setServices(prev =>
        prev.map(s =>
          s.name === svc.name
            ? {
                ...s,
                status: fallbackStatus,
                detail: err instanceof Error ? err.message : 'Unreachable',
                latencyMs: undefined,
              }
            : s
        )
      )
    } finally {
      setProbingName(null)
    }
  }, [])

  useEffect(() => {
    let active = true
    void measureServices().then(measured => {
      if (active) {
        setServices(measured)
        setChecking(false)
      }
    })
    return () => {
      active = false
    }
  }, [measureServices])

  useEffect(() => {
    document.documentElement.classList.toggle('opspilot-light', prefs.lightMode)
  }, [prefs.lightMode])

  function updatePref<K extends keyof UiPrefs>(key: K, val: UiPrefs[K]) {
    const next = { ...prefs, [key]: val }
    setPrefs(next)
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage errors
    }
  }

  function resetPrefs() {
    setPrefs(DEFAULT_PREFS)
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(DEFAULT_PREFS))
    } catch {
      // Ignore storage errors
    }
  }

  function copyValue(key: string, value: string) {
    void navigator.clipboard?.writeText(value)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 1300)
  }

  function showServiceTooltip(svc: ProbeEntry, el: HTMLElement) {
    const rect = el.getBoundingClientRect()
    const placeBelow = rect.top < 145
    const left = Math.min(window.innerWidth - 220, Math.max(16, rect.left + 12))
    const top = placeBelow ? rect.bottom + 8 : rect.top - 8
    setHoveredSvc({ svc, left, top, placeBelow })
  }

  const webhookPath = import.meta.env.VITE_OPERATIONS_WEBHOOK_PATH || '/webhook/operations'
  const effectiveSpeed: GearSpeed =
    checking || probingName ? 'turbo' : gearHover && gearSpeed !== 'paused' ? 'turbo' : gearSpeed

  const mult =
    effectiveSpeed === 'paused'
      ? 0
      : effectiveSpeed === 'calm'
      ? 2.2
      : effectiveSpeed === 'turbo'
      ? 0.25
      : 1

  const onlineCount = services.filter(s => s.status === 'online').length

  const runtimeConfigs = [
    {
      id: 'mode',
      envKey: 'VITE_USE_DEMO_DATA',
      label: 'Data mode',
      value: USE_DEMO_DATA ? 'Preview Environment (true)' : 'Live backend (false)',
      copyText: String(USE_DEMO_DATA),
      target: USE_DEMO_DATA ? 'Simulated dataset' : 'Live bridges',
      note: 'Switches pages between live n8n/SQLite bridges or simulated fixtures.',
    },
    {
      id: 'n8n',
      envKey: 'VITE_API_BASE_URL',
      label: 'n8n proxy base',
      value: N8N_BASE_URL,
      copyText: N8N_BASE_URL,
      target: 'localhost:5678',
      note: 'Vite dev proxy forwarding mutation & workflow requests directly to n8n.',
    },
    {
      id: 'data',
      envKey: 'VITE_DATA_API_BASE_URL',
      label: 'SQLite read bridge',
      value: DATA_BASE_URL,
      copyText: DATA_BASE_URL,
      target: 'localhost:3002',
      note: 'Vite dev proxy querying read-server.cjs against ~/.n8n/database.sqlite.',
    },
    {
      id: 'wh',
      envKey: 'VITE_OPERATIONS_WEBHOOK_PATH',
      label: 'Operations webhook',
      value: webhookPath,
      copyText: webhookPath,
      target: 'POST trigger',
      note: 'Primary n8n webhook path executed by Analyze Operation submissions.',
    },
  ]

  return (
    <div className="max-w-5xl space-y-5 animate-fade-in pb-6">
      {/* Header + Realistic CNC Gear Assembly */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <div className="md:col-span-7 flex flex-col justify-center">
          <h1 className="text-2xl sm:text-3xl font-normal text-[#ededed] tracking-tight">
            Settings <span className="text-[#6e6e73]">&amp; Health</span>
          </h1>
          <p className="text-xs text-[#9e9ea4] mt-1.5">
            Live proxy diagnostics, active endpoints, and interactive control-room preferences
          </p>
        </div>

        {/* Realistic Meshed Machined Gear Engine */}
        <div
          onMouseEnter={() => setGearHover(true)}
          onMouseLeave={() => setGearHover(false)}
          className="md:col-span-5 glass-panel card-spotlight px-4 py-3 flex items-center justify-between gap-3"
        >
          {/* Precision 16:12:8 Interlocking CNC Gears */}
          <div className="relative w-32 h-24 flex-shrink-0 overflow-hidden select-none">
            {/* Gear 1: 16-tooth main drive (CW, 16s base) */}
            <div
              className={cn('absolute left-0 top-[14px]', mult !== 0 && 'gear-cw')}
              style={{ '--gear-dur': `${16 * (mult || 1)}s` } as React.CSSProperties}
            >
              <RealisticGear
                id="main"
                size={68}
                teeth={16}
                spokes={5}
                accent="#ededed"
                phaseDeg={0}
              />
            </div>

            {/* Gear 2: 12-tooth counter-driven (CCW, 12s base = 16/12 ratio) */}
            <div
              className={cn('absolute left-[56px] top-[2px]', mult !== 0 && 'gear-ccw')}
              style={{ '--gear-dur': `${12 * (mult || 1)}s` } as React.CSSProperties}
            >
              <RealisticGear
                id="mid"
                size={52}
                teeth={12}
                spokes={4}
                accent="#4cc38a"
                phaseDeg={15}
              />
            </div>

            {/* Gear 3: 8-tooth fast pinion (CW, 8s base = 16/8 ratio) */}
            <div
              className={cn('absolute left-[72px] top-[46px]', mult !== 0 && 'gear-cw')}
              style={{ '--gear-dur': `${8 * (mult || 1)}s` } as React.CSSProperties}
            >
              <RealisticGear
                id="pinion"
                size={38}
                teeth={8}
                spokes={3}
                accent="#38bdf8"
                phaseDeg={22.5}
              />
            </div>
          </div>

          <div className="flex flex-col items-end gap-2 min-w-0">
            <div className="text-right">
              <p className="font-mono text-[10.5px] text-[#6e6e73]">Engine assembly</p>
              <p className="text-xs font-medium text-[#ededed] tabular-nums">
                {checking || probingName
                  ? 'Probing…'
                  : effectiveSpeed === 'paused'
                  ? 'Paused'
                  : `${onlineCount}/${services.length || 3} online`}
              </p>
            </div>

            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#0d0d11] border border-white/[0.08]">
              {(['paused', 'calm', 'normal', 'turbo'] as const).map(sp => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setGearSpeed(sp)}
                  className={cn(
                    'h-5 px-2 rounded text-[10px] font-medium capitalize transition-colors',
                    gearSpeed === sp
                      ? 'bg-[#2a2a30] text-[#ededed]'
                      : 'text-[#6e6e73] hover:text-[#9e9ea4]'
                  )}
                >
                  {sp}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Section 1: Interactive Service Health */}
      <ScrollReveal>
        <div className="card-surface card-spotlight p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-medium text-[#ededed]">Service health</h2>
                {(USE_DEMO_DATA || services.some(s => s.status === 'not_connected')) && (
                  <span className="inline-flex items-center gap-1.5 h-5 px-2 rounded-md border border-white/[0.08] bg-[#141418]/80 text-[10.5px] text-[#9e9ea4]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#9e9ea4]" aria-hidden="true" />
                    Preview Environment
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6e6e73] mt-0.5">
                {USE_DEMO_DATA || services.some(s => s.status === 'not_connected')
                  ? 'Local automation services are not exposed in this hosted environment.'
                  : 'Click any service card to re-ping individually or hover for RTT details'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void runHealthCheck()}
              disabled={checking}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-white/[0.08] bg-[#141418] hover:border-white/[0.18] text-xs text-[#9e9ea4] hover:text-[#ededed] transition-colors duration-150"
            >
              <RefreshCw size={13} strokeWidth={1.5} className={checking ? 'animate-spin' : ''} />
              {checking ? 'Checking…' : 'Re-check all'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {services.map(svc => {
              const isProbing = probingName === svc.name
              const isOnline = svc.status === 'online'
              const isNotConnected = svc.status === 'not_connected'
              const statusLabel = isProbing
                ? 'Pinging'
                : isOnline
                ? 'Online'
                : isNotConnected
                ? 'Not Connected'
                : 'Offline'
              return (
                <button
                  key={svc.name}
                  type="button"
                  onClick={() => void pingSingle(svc)}
                  onMouseEnter={e => showServiceTooltip(svc, e.currentTarget)}
                  onMouseLeave={() => setHoveredSvc(null)}
                  className="text-left flex items-center justify-between gap-3 p-4 rounded-xl border border-white/[0.08] hover:border-white/[0.18] bg-[#0e0e12]/80 hover:bg-[#14141a] transition-all duration-150 group"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#ededed] truncate">{svc.name}</p>
                    <p className="text-xs font-mono text-[#6e6e73] mt-0.5 truncate">{svc.endpoint}</p>
                  </div>
                  <div className="flex items-center gap-2.5 flex-shrink-0">
                    {svc.latencyMs !== undefined && (
                      <span className="font-mono text-[11px] text-[#9e9ea4] tabular-nums">
                        {svc.latencyMs}ms
                      </span>
                    )}
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap',
                        isOnline
                          ? 'text-[#4cc38a]'
                          : isNotConnected
                          ? 'text-[#9e9ea4]'
                          : 'text-[#e5484d]'
                      )}
                    >
                      <span
                        className={cn(
                          'w-1.5 h-1.5 rounded-full',
                          isProbing
                            ? 'bg-[#9e9ea4] animate-pulse'
                            : isOnline
                            ? 'bg-[#4cc38a]'
                            : isNotConnected
                            ? 'bg-[#6e6e73]'
                            : 'bg-[#e5484d]'
                        )}
                      />
                      {statusLabel}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </ScrollReveal>

      {/* Section 2: Interactive 2x2 Runtime Configuration Tiles */}
      <ScrollReveal delayMs={60}>
        <div className="card-surface card-spotlight p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-[#ededed]">Runtime configuration</h2>
              <p className="text-xs text-[#6e6e73] mt-0.5">
                Vite reverse-proxy bindings and webhook routes · click any tile to inspect or copy
              </p>
            </div>
            <span className="font-mono text-[10.5px] text-[#6e6e73]">4 active bindings</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {runtimeConfigs.map(cfg => {
              const isExpanded = activeConfigId === cfg.id
              const isCopied = copiedKey === cfg.id
              return (
                <div
                  key={cfg.id}
                  onClick={() => setActiveConfigId(isExpanded ? null : cfg.id)}
                  data-clickable
                  className={cn(
                    'rounded-xl border p-4 transition-all duration-150 cursor-pointer',
                    isExpanded
                      ? 'bg-[#14141a] border-white/[0.2]'
                      : 'bg-[#0e0e12]/80 border-white/[0.08] hover:border-white/[0.16]'
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-[#ededed]">{cfg.label}</span>
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#6e6e73]">
                          <ArrowRight size={9} /> {cfg.target}
                        </span>
                      </div>
                      <p className="font-mono text-[10.5px] text-[#6e6e73] mt-0.5 truncate">
                        {cfg.envKey}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation()
                        copyValue(cfg.id, cfg.copyText)
                      }}
                      title="Copy value"
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-[#ededed] bg-[#18181f] hover:bg-[#23232c] border border-white/[0.09] hover:border-white/[0.2] px-2.5 py-1 rounded-lg whitespace-nowrap transition-colors flex-shrink-0"
                    >
                      <span>{cfg.value}</span>
                      {isCopied ? (
                        <Check size={11} className="text-[#4cc38a]" />
                      ) : (
                        <Copy size={11} className="text-[#6e6e73]" />
                      )}
                    </button>
                  </div>

                  {isExpanded && (
                    <p className="text-xs text-[#9e9ea4] mt-3 pt-2.5 border-t border-white/[0.07] leading-relaxed animate-fade-in">
                      {cfg.note}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </ScrollReveal>

      {/* Section 3: Interactive Display Preferences */}
      <ScrollReveal delayMs={120}>
        <div className="card-surface card-spotlight p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[#ededed] flex items-center gap-2">
              <SlidersHorizontal size={14} className="text-[#9e9ea4]" />
              Display preferences
            </h2>
            <button
              type="button"
              onClick={resetPrefs}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-white/[0.08] bg-[#141418] hover:border-white/[0.16] text-[11px] text-[#9e9ea4] hover:text-[#ededed] transition-colors"
            >
              <RotateCcw size={11} /> Reset
            </button>
          </div>

          <div className="divide-y divide-white/[0.06]">
            <ToggleSwitch
              checked={prefs.compactTables}
              onChange={v => updatePref('compactTables', v)}
              label="Compact table density"
              description="Reduces row padding across Decisions, Replenishment, and Audit tables"
            />
            <ToggleSwitch
              checked={prefs.defaultFilterPendingOnly}
              onChange={v => updatePref('defaultFilterPendingOnly', v)}
              label="Prioritize pending approvals"
              description="Highlights items waiting at the n8n human approval gate first"
            />
            <ToggleSwitch
              checked={prefs.lightMode}
              onChange={v => updatePref('lightMode', v)}
              label="Light paper mode"
              description="Switch between Obsidian Dark and clean Light surface contrast"
            />
          </div>

          <div className="flex items-start gap-3 p-4 bg-[#0e0e12]/80 border border-white/[0.08] rounded-xl text-xs text-[#9e9ea4] mt-2">
            <ShieldCheck size={16} strokeWidth={1.5} className="text-[#ededed] mt-0.5 flex-shrink-0" />
            <p>
              API keys, n8n encryption keys, and database credentials are never stored in browser code,{' '}
              <code className="font-mono text-[#ededed]">VITE_</code> variables, or{' '}
              <code className="font-mono text-[#ededed]">localStorage</code>. All backend writes execute server-side in n8n.
            </p>
          </div>
        </div>
      </ScrollReveal>

      {/* Compact Portal Glass Hover Tooltip for Service Cards */}
      {hoveredSvc &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{
              left: hoveredSvc.left,
              top: hoveredSvc.top,
              transform: hoveredSvc.placeBelow ? 'none' : 'translateY(-100%)',
            }}
            className="fixed w-56 glass-panel animate-pop-morph px-3 py-2 text-[11px] text-[#ededed] pointer-events-none z-[80]"
          >
            <p className="font-mono text-[10px] text-[#6e6e73] mb-1 truncate">
              {hoveredSvc.svc.name}
            </p>
            <div className="flex items-center justify-between gap-2 py-0.5">
              <span className="flex items-center gap-1.5 text-[#9e9ea4]">
                <span
                  className={cn(
                    'w-1.5 h-1.5 rounded-full',
                    hoveredSvc.svc.status === 'online' ? 'bg-[#4cc38a]' : 'bg-[#e5484d]'
                  )}
                />
                Status
              </span>
              <span className="font-mono text-[#ededed]">
                {hoveredSvc.svc.detail}
              </span>
            </div>
            {hoveredSvc.svc.latencyMs !== undefined && (
              <div className="flex items-center justify-between gap-2 py-0.5 tabular-nums">
                <span className="flex items-center gap-1.5 text-[#9e9ea4]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#38bdf8]" />
                  Probe RTT
                </span>
                <span className="font-mono text-[#ededed]">{hoveredSvc.svc.latencyMs} ms</span>
              </div>
            )}
            <p className="font-mono text-[9.5px] text-[#6e6e73] mt-1">Click card to re-ping</p>
          </div>,
          document.body
        )}
    </div>
  )
}
