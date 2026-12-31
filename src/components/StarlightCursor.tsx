import { useEffect, useRef } from 'react'
import { useMediaQuery } from '../hooks/useMediaQuery'
import './StarlightCursor.css'

const native = 'input, textarea, select, label, [contenteditable], [role="textbox"], :disabled, video, audio, iframe, dialog, .command-overlay'
const project = '.work-card-link, .orbit-still, .art-target'
const position = (x: number, y: number) => `translate3d(${x}px,${y}px,0)`

export function StarlightCursor() {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce), (forced-colors: active)')

  useEffect(() => {
    if (!ref.current || reduced) return
    const cursor = ref.current
    const tip = cursor.querySelector<HTMLElement>('.starlight-tip')!
    const pulse = cursor.querySelector<HTMLElement>('.starlight-pulse')!
    const dust = cursor.querySelectorAll<HTMLElement>('.starlight-dust')
    const flashes = new Map<HTMLElement, Animation>()
    let target: Element | null = null
    let lastX = 0, lastY = 0, next = 0

    // The raycaster changes the canvas cursor as cards turn under a still
    // pointer. Observe only its hit state and the active project's accent.
    function update() {
      if (!target) return
      const gallery = target.closest<HTMLElement>('.gallery')
      cursor.style.color = gallery?.style.getPropertyValue('--starlight') || ''
      const onCard = target instanceof HTMLCanvasElement && target.matches('.orbit-canvas') && target.style.cursor === 'pointer'
      const explore = (onCard || target.closest(project)) && !target.closest('.orbit[data-opening="true"]')
      cursor.dataset.mode = explore ? 'explore' : target.closest('a[href], button, [role="button"]') ? 'link' : 'idle'
    }
    const observer = new MutationObserver(update)
    function hide() {
      if (!target) return
      target.removeAttribute('data-starlight-pointer')
      target = null
      observer.disconnect()
      cursor.hidden = true
      flashes.forEach(effect => effect.cancel())
      flashes.clear()
    }

    // A bounded pool of short compositor animations leaves no idle frame loop.
    function flash(node: HTMLElement, from: string, to: string) {
      if (!node.animate) return
      flashes.get(node)?.cancel()
      flashes.set(node, node.animate([
        { transform: from, opacity: .95 },
        { transform: to, opacity: 0 },
      ], { duration: 420, easing: 'ease-out' }))
    }
    function sparkle(x: number, y: number, dx: number, dy: number, scale: number) {
      flash(dust[next++ % dust.length], position(x, y) + ` scale(${scale})`, position(x + dx, y + dy) + ' scale(.1)')
    }
    function point(event: PointerEvent) {
      const { target: element, clientX: x, clientY: y } = event
      if (event.pointerType !== 'mouse' || !(element instanceof Element)) return hide()
      if (element !== target) {
        if (element.closest(native)) return hide()
        if (!target) { lastX = x; lastY = y }
        target?.removeAttribute('data-starlight-pointer')
        observer.disconnect()
        target = element
        const gallery = target.closest('.gallery')
        if (gallery) observer.observe(gallery, { attributeFilter: ['style'] })
        if (target.matches('.orbit-canvas')) {
          observer.observe(target, { attributeFilter: ['style'] })
          const orbit = target.closest('.orbit')
          if (orbit) observer.observe(orbit, { attributeFilter: ['data-opening'] })
        }
        update()
        cursor.hidden = false
        // Leave the system pointer intact everywhere except this exact hit.
        target.setAttribute('data-starlight-pointer', '')
      }
      tip.style.transform = position(x, y)
      tip.toggleAttribute('data-left', x > window.innerWidth - 116)
      tip.toggleAttribute('data-above', y > window.innerHeight - 58)
      if (event.type === 'pointerdown' && event.button === 0) {
        flash(pulse, position(x, y) + ' scale(.16)', position(x, y) + ' scale(1)')
        for (let i = 0; i < 8; i++) {
          const angle = i * Math.PI / 4
          const radius = i % 2 ? 32 : 53
          sparkle(x, y, Math.cos(angle) * radius, Math.sin(angle) * radius, 1)
        }
        lastX = x
        lastY = y
      }
      const distance = Math.hypot(x - lastX, y - lastY)
      if (distance < 18) return
      const count = distance > 220 ? 0 : Math.min(4, Math.floor(distance / 18))
      for (let i = 0; i < count; i++) {
        sparkle(lastX + (x - lastX) * i / count, lastY + (y - lastY) * i / count,
          Math.random() * 16 - 8, Math.random() * 13 - 5, .42 + Math.random() * .7)
      }
      lastX = x
      lastY = y
    }
    const events = new AbortController()
    const options = { capture: true, passive: true, signal: events.signal }
    document.addEventListener('pointerover', point, options)
    document.addEventListener('pointermove', point, options)
    document.addEventListener('pointerdown', point, options)
    document.addEventListener('pointerout', event => { if (!event.relatedTarget) hide() }, options)
    document.addEventListener('pointercancel', hide, options)
    document.addEventListener('dragstart', hide, options)
    document.addEventListener('visibilitychange', hide, options)
    document.addEventListener('keydown', hide, options)
    document.addEventListener('focusin', event => {
      if (event.target instanceof Element && event.target.closest(native)) hide()
    }, options)
    window.addEventListener('blur', hide, { signal: events.signal })
    window.addEventListener('pagehide', hide, { signal: events.signal })
    return () => { events.abort(); hide() }
  }, [reduced])

  if (reduced) return null
  return (
    <div ref={ref} className="starlight-cursor" aria-hidden="true" hidden>
      {Array.from({ length: 14 }, (_, i) => <span className="starlight-dust" key={i} />)}
      <span className="starlight-pulse" />
      <span className="starlight-tip"><span>EXPLORE ↗</span></span>
    </div>
  )
}
