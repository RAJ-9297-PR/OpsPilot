import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'
import { X } from 'lucide-react'

/**
 * CursorSpotlightOverlay — Updates canvas `--cx` / `--cy` (for subtle internal
 * background line illumination + cursor glow halo) and per-card `--mx` / `--my`
 * sheen once per frame with zero layout thrash.
 */
export function CursorSpotlightOverlay() {
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) return

    let activeCard: HTMLElement | null = null
    let prevCard: HTMLElement | null = null
    let cardLocalX = 0
    let cardLocalY = 0
    let cardRx = 0
    let cardRy = 0
    let canvasEl: HTMLElement | null = null
    let canvasX = -999
    let canvasY = -999
    let rafPending = false

    function flush() {
      rafPending = false
      if (canvasEl) {
        canvasEl.style.setProperty('--cx', `${canvasX}px`)
        canvasEl.style.setProperty('--cy', `${canvasY}px`)
      }
      if (prevCard && prevCard !== activeCard) {
        prevCard.style.setProperty('--rx', '0deg')
        prevCard.style.setProperty('--ry', '0deg')
        prevCard = null
      }
      if (activeCard) {
        activeCard.style.setProperty('--mx', `${cardLocalX}px`)
        activeCard.style.setProperty('--my', `${cardLocalY}px`)
        activeCard.style.setProperty('--rx', `${cardRx.toFixed(2)}deg`)
        activeCard.style.setProperty('--ry', `${cardRy.toFixed(2)}deg`)
        prevCard = activeCard
      }
    }

    function updateFromClient(target: HTMLElement | null, clientX: number, clientY: number) {
      const amb = (target?.closest('.canvas-ambient') as HTMLElement | null) ??
        (document.querySelector('.canvas-ambient') as HTMLElement | null)
      if (amb) {
        const aRect = amb.getBoundingClientRect()
        canvasEl = amb
        canvasX = clientX - aRect.left
        canvasY = clientY - aRect.top
      }

      const card = target?.closest('.card-spotlight') as HTMLElement | null
      if (card) {
        const rect = card.getBoundingClientRect()
        activeCard = card
        cardLocalX = clientX - rect.left
        cardLocalY = clientY - rect.top
        const nx = rect.width ? (cardLocalX / rect.width - 0.5) * 2 : 0
        const ny = rect.height ? (cardLocalY / rect.height - 0.5) * 2 : 0
        cardRy = nx * 1.6
        cardRx = -ny * 1.6
      } else {
        activeCard = null
      }

      if (!rafPending) {
        rafPending = true
        window.requestAnimationFrame(flush)
      }
    }

    function onPointerMove(e: PointerEvent) {
      updateFromClient(e.target as HTMLElement | null, e.clientX, e.clientY)
    }

    function onPointerDown(e: PointerEvent) {
      updateFromClient(e.target as HTMLElement | null, e.clientX, e.clientY)
    }

    function onPointerLeave() {
      activeCard = null
      cardRx = 0
      cardRy = 0
      canvasX = -999
      canvasY = -999
      if (!rafPending) {
        rafPending = true
        window.requestAnimationFrame(flush)
      }
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    document.addEventListener('mouseleave', onPointerLeave)

    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('mouseleave', onPointerLeave)
    }
  }, [])

  return null
}

/**
 * ScrollProgressBar — Thin hairline scroll progress tracker attached to
 * the scrollable `#main-content` pane.
 */
export function ScrollProgressBar({ targetId = 'main-content' }: { targetId?: string }) {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const el = document.getElementById(targetId)
    if (!el) return

    function update() {
      if (!el) return
      const max = el.scrollHeight - el.clientHeight
      if (max <= 4) {
        setProgress(0)
        return
      }
      setProgress(Math.min(100, Math.max(0, (el.scrollTop / max) * 100)))
    }

    update()
    el.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update, { passive: true })
    return () => {
      el.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [targetId])

  if (progress <= 0.5) return null

  return (
    <div
      aria-hidden="true"
      className="h-[2px] w-full bg-white/[0.03] flex-shrink-0 overflow-hidden"
    >
      <div
        className="h-full bg-gradient-to-r from-[#6e6e73] via-[#ededed] to-[#eab308] transition-[width] duration-75 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  )
}

interface ScrollRevealProps {
  children: React.ReactNode
  className?: string
  delayMs?: number
}

/**
 * ScrollReveal — Observes section visibility against `#main-content` (the shell's
 * scroll viewport) and reveals blocks with restrained vertical settle + stagger.
 */
export function ScrollReveal({ children, className, delayMs = 0 }: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )

  useEffect(() => {
    if (visible) return
    const node = ref.current
    if (!node) return

    const root = document.getElementById('main-content') ?? null
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true)
            observer.disconnect()
          }
        }
      },
      { root, threshold: 0.05, rootMargin: '0px 0px -16px 0px' }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [visible])

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={cn('scroll-reveal', visible && 'is-visible', className)}
    >
      {children}
    </div>
  )
}

interface GlassModalProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  maxWidth?: string
  children: React.ReactNode
}

/**
 * GlassModal — Reusable frosted graphite glassmorphic pop-up overlay.
 * Handles Escape key, click-outside backdrop dismissal, and pop-morph entrance.
 */
export function GlassModal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-2xl',
  children,
}: GlassModalProps) {
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Dimmed frosted backdrop */}
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm animate-backdrop-fade"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Floating Glass Panel */}
      <div
        className={cn(
          'relative z-10 w-full glass-panel animate-pop-morph max-h-[86vh] flex flex-col overflow-hidden',
          maxWidth
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-white/[0.08] flex-shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-medium text-[#ededed] truncate">{title}</h2>
            {subtitle && (
              <p className="text-xs font-mono text-[#6e6e73] mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#9e9ea4] hover:text-[#ededed] hover:bg-white/[0.08] active:scale-95 transition-all duration-150 flex-shrink-0"
          >
            <X size={15} strokeWidth={1.6} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">{children}</div>
      </div>
    </div>,
    document.body
  )
}

export interface StatGlassTooltipRow {
  label: string
  value: string
  dot: string
}

export interface StatGlassItem {
  id: string
  label: string
  value: string | number
  sublabel?: string
  tone?: string
  dotColor?: string
  barPct?: number
  active?: boolean
  onClick?: () => void
  tooltip?: {
    subtitle: string
    rows: StatGlassTooltipRow[]
  }
}

function AnimatedStatValue({ value }: { value: string | number }) {
  const numeric = typeof value === 'number' ? value : null
  const [display, setDisplay] = useState<number>(numeric ?? 0)
  const prevRef = useRef<number>(numeric ?? 0)

  useEffect(() => {
    if (numeric === null) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      const raf = window.requestAnimationFrame(() => setDisplay(numeric))
      return () => window.cancelAnimationFrame(raf)
    }
    const startVal = prevRef.current
    const diff = numeric - startVal
    if (diff === 0) return
    const duration = 420
    let startTime = 0
    let rafId = 0

    function step(ts: number) {
      if (!startTime) startTime = ts
      const t = Math.min(1, (ts - startTime) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const current = Math.round(startVal + diff * eased)
      setDisplay(current)
      if (t < 1) {
        rafId = window.requestAnimationFrame(step)
      } else {
        prevRef.current = numeric as number
      }
    }

    rafId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(rafId)
  }, [numeric])

  if (numeric === null) return <>{value}</>
  return <>{display}</>
}

/**
 * StatGlassGrid — Separated interactive frosted-glass stat tiles replacing
 * flat divided summary rectangles. Renders hover pop-ups via a portal above
 * the card (`z-[80]`) so ScrollReveal transforms or table headers never clip them.
 */
export function StatGlassGrid({
  items,
  colsClass = 'grid-cols-2 sm:grid-cols-5',
}: {
  items: StatGlassItem[]
  colsClass?: string
}) {
  const [hovered, setHovered] = useState<{
    item: StatGlassItem
    left: number
    top: number
    placeBelow: boolean
  } | null>(null)

  function showTooltip(item: StatGlassItem, el: HTMLElement) {
    if (!item.tooltip) return
    const rect = el.getBoundingClientRect()
    const placeBelow = rect.top < 140
    const left = Math.min(window.innerWidth - 224, Math.max(12, rect.left))
    const top = placeBelow ? rect.bottom + 8 : rect.top - 8
    setHovered({ item, left, top, placeBelow })
  }

  return (
    <>
      <div className={cn('grid gap-3.5 items-stretch', colsClass)}>
        {items.map((item, idx) => {
          const dot = item.dotColor ?? '#ededed'
          const InteractiveTag = item.onClick ? 'button' : 'div'

          return (
            <div
              key={item.id}
              className="relative h-full"
              onMouseEnter={e => showTooltip(item, e.currentTarget)}
              onMouseLeave={() => setHovered(null)}
              onClick={
                !item.onClick && item.tooltip
                  ? e => {
                      if (hovered?.item.id === item.id) {
                        setHovered(null)
                      } else {
                        showTooltip(item, e.currentTarget)
                      }
                    }
                  : undefined
              }
            >
              <InteractiveTag
                {...(item.onClick ? { type: 'button' as const, onClick: item.onClick } : {})}
                data-interactive={item.onClick || item.tooltip ? true : undefined}
                className={cn(
                  'group w-full h-full text-left glass-panel card-spotlight card-hover px-4 py-3.5 flex flex-col justify-between gap-2.5',
                  item.onClick && 'cursor-pointer',
                  item.active && 'border-white/[0.28] bg-white/[0.06]'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[#9e9ea4] group-hover:text-[#c7c7cc] transition-colors duration-200 truncate">{item.label}</span>
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0 transition-transform duration-200 group-hover:scale-125"
                    style={{ backgroundColor: dot }}
                  />
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <span className={cn('text-xl sm:text-2xl font-medium tabular-nums whitespace-nowrap', item.tone ?? 'text-[#ededed]')}>
                    <AnimatedStatValue value={item.value} />
                  </span>
                  {item.sublabel && (
                    <span className="font-mono text-[10.5px] text-[#6e6e73] tabular-nums truncate">
                      {item.sublabel}
                    </span>
                  )}
                </div>

                <div className="py-0.5">
                  <div
                    className="stat-glow-line h-[8px] w-full rounded-[4px] border border-white/[0.15] bg-black/40 p-[1.5px] flex items-stretch gap-[2px]"
                    style={{
                      '--line-color': dot,
                      animationDelay: `${idx * 240}ms`,
                    } as React.CSSProperties}
                  >
                    {Array.from({ length: 12 }).map((_, segIdx) => {
                      const pct = Math.min(100, Math.max(8, item.barPct ?? 100))
                      const filledCount = Math.max(1, Math.round((pct / 100) * 12))
                      const isFilled = segIdx < filledCount
                      const ratio = filledCount === 1 ? 1 : segIdx / (filledCount - 1)
                      const mixPct = Math.round(24 + ratio * 76)

                      return (
                        <span
                          key={segIdx}
                          className={cn(
                            'flex-1 h-full transition-colors duration-300',
                            segIdx === 0 && 'rounded-l-[2px]',
                            segIdx === 11 && 'rounded-r-[2px]',
                            segIdx > 0 && segIdx < 11 && 'rounded-[1px]'
                          )}
                          style={
                            isFilled
                              ? {
                                  backgroundColor: `color-mix(in srgb, ${dot} ${mixPct}%, rgba(255,255,255,0.06))`,
                                  boxShadow:
                                    segIdx === filledCount - 1
                                      ? `0 0 6px color-mix(in srgb, ${dot} 65%, transparent)`
                                      : undefined,
                                }
                              : undefined
                          }
                        />
                      )
                    })}
                  </div>
                </div>
              </InteractiveTag>
            </div>
          )
        })}
      </div>

      {hovered?.item.tooltip &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{
              left: hovered.left,
              top: hovered.top,
              transform: hovered.placeBelow ? 'none' : 'translateY(-100%)',
            }}
            className="fixed w-48 glass-panel animate-pop-morph px-2.5 py-1.5 text-[11px] text-[#ededed] pointer-events-none z-[80]"
          >
            <p className="font-mono text-[10px] text-[#6e6e73] mb-0.5 truncate">
              {hovered.item.tooltip.subtitle}
            </p>
            {hovered.item.tooltip.rows.map((r, i) => (
              <div key={i} className="flex items-center justify-between gap-2 py-0.5 tabular-nums">
                <span className="flex items-center gap-1.5 text-[#9e9ea4] truncate">
                  <span
                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: r.dot }}
                  />
                  {r.label}
                </span>
                <span className="font-mono font-medium text-[#ededed]">{r.value}</span>
              </div>
            ))}
          </div>,
          document.body
        )}
    </>
  )
}

export interface SegmentedFilterTab<T extends string> {
  key: T
  label: string
  count: number
}

/**
 * SegmentedFilterTabs — Filter tab strip with a smoothly gliding frosted
 * glass bubble behind the active tab, measured asynchronously on animation frames.
 */
export function SegmentedFilterTabs<T extends string>({
  tabs,
  activeKey,
  onChange,
}: {
  tabs: SegmentedFilterTab<T>[]
  activeKey: T
  onChange: (key: T) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [indicator, setIndicator] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  })

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      const container = containerRef.current
      if (!container) return
      const activeBtn = container.querySelector('[data-active-tab="true"]') as HTMLElement | null
      if (!activeBtn) return
      setIndicator({
        left: activeBtn.offsetLeft,
        width: activeBtn.offsetWidth,
      })
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [activeKey, tabs])

  return (
    <div
      ref={containerRef}
      role="tablist"
      className="relative flex items-center gap-1 px-4 py-2 overflow-x-auto"
    >
      {indicator.width > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-1.5 bottom-1.5 z-0 rounded-lg bg-white/[0.045] border border-white/[0.1] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-[transform,width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{
            width: indicator.width,
            transform: `translateX(${indicator.left}px)`,
          }}
        />
      )}
      {tabs.map(tab => {
        const active = activeKey === tab.key
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            data-active-tab={active ? 'true' : undefined}
            onClick={() => onChange(tab.key)}
            className={cn(
              'relative z-10 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-200 whitespace-nowrap',
              active ? 'text-[#ededed]' : 'text-[#6e6e73] hover:text-[#9e9ea4]'
            )}
          >
            {tab.label}
            {tab.count > 0 && (
              <span className={cn('ml-1.5 font-mono tabular-nums', active ? 'text-[#a1a1aa]' : 'text-[#6e6e73]')}>
                {tab.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
