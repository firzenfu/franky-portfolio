import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { animate, useInView, type MotionValue } from 'framer-motion'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Ring } from './ring'
import { scenes } from './projects'
import { returnsFromProject } from './flight'
import { ProjectFinder } from './ProjectFinder'
import './orbit.css'

type Props = {
  index: number
  position: MotionValue<number>
  arrival: MotionValue<number>
  departure: MotionValue<number>
  choose: (index: number) => void
  onOpen?: () => void
  reduced: boolean
  film: boolean
  paused: boolean
}

const number = (n: number) => String(n).padStart(2, '0')

export function OrbitGallery({ index, position, arrival, departure, choose, onOpen, reduced, film, paused }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const ring = useRef<Ring | null>(null)
  const pending = useRef<{ stop: () => void } | null>(null)
  const [returnIndex] = useState(() => reduced || !window.WebGL2RenderingContext || !window.ResizeObserver
    ? -1 : scenes.findIndex(scene => returnsFromProject(scene.id, scene.href)))
  const returning = useRef(returnIndex)
  const outbound = useRef(false)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [opening, setOpening] = useState(returnIndex >= 0)
  const near = useInView(canvas, { margin: '80% 0px', once: true })
  // Scroll progress can report an adjacent slide for a frame as the page
  // mounts. Keep the loading image tied to the document we just left.
  const active = scenes[opening && !ready && returnIndex >= 0 ? returnIndex : index]
  const { x, y, w, h, fit } = active.preview
  const animated = ready && !reduced && !failed
  const action = film ? 'Watch film' : 'View project'
  const selection = useRef<(n: number) => void>(() => {})

  const fly = useCallback((inward: boolean, complete: () => void) => {
    const engine = ring.current
    if (!engine) return complete()
    pending.current?.stop()
    setOpening(true)
    engine.focus(index, inward ? 0 : 1)
    pending.current = animate(inward ? 0 : 1, inward ? 1 : 0, {
      duration: inward ? .76 : .64,
      ease: inward ? [.32, .1, .19, 1] : [.48, 0, .28, 1],
      onUpdate: progress => engine.focus(index, progress),
      onComplete: () => {
        pending.current = null
        complete()
      },
    })
  }, [index])

  function activate(event?: MouseEvent) {
    if (event && !onOpen && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return
    event?.preventDefault()
    if (opening || paused || pending.current) return
    function open() {
      if (onOpen) onOpen()
      else {
        history.replaceState({ ...history.state, astralProject: active.id }, '', '#work-' + active.id)
        window.location.assign(active.href)
      }
    }
    if (!animated) return open()
    outbound.current = true
    fly(true, open)
  }

  useEffect(() => {
    selection.current = n => {
      if (paused || opening) return
      if (n === index) activate()
      else choose(n)
    }
  })
  useEffect(() => {
    ring.current?.pause(paused)
    if (paused) return
    // Show the filled capture while a cold return compiles the glass. A slow
    // or unavailable GPU must never keep the static links locked.
    if (returning.current >= 0 && !animated && !failed && !reduced) {
      const timeout = window.setTimeout(() => {
        returning.current = -1
        ring.current?.focus(index, 0)
        setOpening(false)
      }, 1400)
      return () => window.clearTimeout(timeout)
    }

    function restore() {
      outbound.current = false
      returning.current = -1
      fly(false, () => setOpening(false))
    }
    function resume(event: PageTransitionEvent) {
      if (event.persisted && outbound.current) restore()
    }
    function cancel(event: KeyboardEvent) {
      if (event.key !== 'Escape' || !pending.current) return
      pending.current.stop()
      pending.current = null
      outbound.current = false
      ring.current?.focus(index, 0)
      setOpening(false)
    }
    if (animated && (returning.current === index || outbound.current)) restore()
    else {
      returning.current = -1
      outbound.current = false
      ring.current?.focus(index, 0)
      setOpening(false)
    }
    window.addEventListener('pageshow', resume)
    window.addEventListener('keydown', cancel)
    return () => {
      window.removeEventListener('pageshow', resume)
      window.removeEventListener('keydown', cancel)
      pending.current?.stop()
      pending.current = null
    }
  }, [index, paused, animated, failed, reduced, fly])

  useEffect(() => {
    const node = canvas.current
    if (!node || !near || reduced || failed || !window.WebGL2RenderingContext || !window.ResizeObserver) return
    let alive = true
    const fail = () => { if (alive) setFailed(true) }
    import('./ring').then(({ createRing }) => {
      if (!alive) return
      ring.current = createRing(node, position, arrival, departure, n => selection.current(n), () => {
        if (alive) setReady(true)
      }, fail)
      if (returning.current >= 0) ring.current.focus(returning.current, 1)
    }).catch(fail)
    return () => {
      alive = false
      ring.current?.dispose()
      ring.current = null
      setReady(false)
    }
  }, [position, arrival, departure, near, reduced, failed])

  return (
    <div className="orbit" data-ready={animated} data-opening={opening}>
      <canvas ref={canvas} className="orbit-canvas" aria-hidden="true" />
      {!animated && (
        <button className="orbit-still" type="button" onClick={activate} tabIndex={-1}
          aria-label={(film ? 'Play ' : 'Open ') + active.title}>
          <picture style={{ height: (100 * fit) + '%' }}>
            <img src={active.image} alt="" loading="lazy" draggable={false}
              style={{
                width: (100 / w) + '%', height: (100 / h) + '%',
                left: (-100 * x / w) + '%', top: (-100 * y / h) + '%',
              }} />
          </picture>
          <span>{active.title}</span>
        </button>
      )}
      <ProjectFinder choose={choose} />
      <div className="orbit-status" aria-live="polite" aria-atomic="true">
        <h2 className="sr-only">{active.title}</h2>
        <a href="/works">Selected works <span aria-hidden="true">↗</span></a>
        <span>{number(index + 1)} / {number(scenes.length)}</span>
      </div>
      <div className="orbit-controls">
        <div className="orbit-actions">
          <button type="button" aria-label="Previous project" onClick={() => choose(index - 1)}>
            <ArrowLeft aria-hidden="true" strokeWidth={1.25} />
          </button>
          {onOpen
            ? <button type="button" onClick={activate}>{action}<span aria-hidden="true"> ↗</span></button>
            : <a href={active.href} onClick={activate}>{action}<span aria-hidden="true"> ↗</span></a>}
          <button type="button" aria-label="Next project" onClick={() => choose(index + 1)}>
            <ArrowRight aria-hidden="true" strokeWidth={1.25} />
          </button>
        </div>
        <nav className="orbit-stops" aria-label="Other projects">
          {scenes.map((scene, i) => i === index
            ? <span className="on-axis" key={scene.id} aria-hidden="true" />
            : <button key={scene.id} type="button" onClick={() => choose(i)} aria-label={scene.title} title={scene.title} />)}
        </nav>
      </div>
    </div>
  )
}
