import { useLayoutEffect, useRef } from 'react'

// Sticky scenes must scroll to their last link before pinning. Only update
// the inset on layout changes (including a resized textarea), never on scroll.
export function usePinnedPanel(enabled: boolean) {
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const node = panel.current
    if (!enabled || !node) return
    const measure = () => node.style.setProperty('--panel-height', node.getBoundingClientRect().height + 'px')
    measure()
    const observer = window.ResizeObserver && new ResizeObserver(measure)
    observer?.observe(node, { box: 'border-box' })
    return () => {
      observer?.disconnect()
      node.style.removeProperty('--panel-height')
    }
  }, [enabled])
  return panel
}
