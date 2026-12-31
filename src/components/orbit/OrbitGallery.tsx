import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { useInView, type MotionValue } from 'framer-motion'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Ring } from './ring'
import { scenes } from './projects'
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
  const pending = useRef<number | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [opening, setOpening] = useState(false)
  const near = useInView(canvas, { margin: '80% 0px', once: true })
  const active = scenes[index]
  const { x, y, w, h, fit } = active.preview
  const animated = ready && !reduced && !failed
  const action = film ? 'Watch film' : 'View project'
  const selection = useRef<(n: number) => void>(() => {})

  function activate(event?: MouseEvent) {
    if (event && !onOpen && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return
    event?.preventDefault()
    if (pending.current !== null) return
    function open() {
      if (onOpen) onOpen()
      else window.location.assign(active.href)
    }
    if (!animated) return open()
    ring.current?.focus(true)
    setOpening(true)
    pending.current = window.setTimeout(() => {
      pending.current = null
      open()
      if (!onOpen) {
        ring.current?.focus(false)
        setOpening(false)
      }
    }, 325)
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
    if (!paused) {
      ring.current?.focus(false)
      setOpening(false)
    }
    return () => {
      if (pending.current !== null) window.clearTimeout(pending.current)
      pending.current = null
    }
  }, [index, paused])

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
