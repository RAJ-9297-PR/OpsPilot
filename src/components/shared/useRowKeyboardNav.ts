import { useEffect, useState } from 'react'

interface UseRowKeyboardNavOptions {
  itemCount: number
  disabled?: boolean
  onActivate: (index: number) => void
  onRefresh?: () => void
}

/**
 * Enables ↑ / ↓ (or J / K) row selection, Enter to open the highlighted item,
 * R to refresh the list, and Escape to clear selection.
 */
export function useRowKeyboardNav({
  itemCount,
  disabled = false,
  onActivate,
  onRefresh,
}: UseRowKeyboardNavOptions) {
  const [activeIndex, setActiveIndex] = useState<number>(-1)

  useEffect(() => {
    if (disabled) return

    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return
      }

      if (e.key === 'ArrowDown' || e.key.toLowerCase() === 'j') {
        if (itemCount === 0) return
        e.preventDefault()
        setActiveIndex(prev => {
          const next = prev < itemCount - 1 ? prev + 1 : 0
          const row = document.querySelector(`[data-row-index="${next}"]`) as HTMLElement | null
          row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
          return next
        })
      } else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'k') {
        if (itemCount === 0) return
        e.preventDefault()
        setActiveIndex(prev => {
          const next = prev > 0 ? prev - 1 : itemCount - 1
          const row = document.querySelector(`[data-row-index="${next}"]`) as HTMLElement | null
          row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
          return next
        })
      } else if (e.key === 'Enter' && activeIndex >= 0 && activeIndex < itemCount) {
        e.preventDefault()
        onActivate(activeIndex)
      } else if (e.key.toLowerCase() === 'r' && onRefresh) {
        e.preventDefault()
        onRefresh()
      } else if (e.key === 'Escape' && activeIndex >= 0) {
        setActiveIndex(-1)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeIndex, disabled, itemCount, onActivate, onRefresh])

  const clampedIndex = activeIndex >= itemCount ? -1 : activeIndex
  return { activeIndex: clampedIndex, setActiveIndex }
}
