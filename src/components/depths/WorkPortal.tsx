import { useEffect, useRef, useState, type RefObject } from 'react'
import { motion, useInView, useScroll, useTransform, type MotionStyle, type MotionValue } from 'framer-motion'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { usePinnedPanel } from '../../hooks/usePinnedPanel'
import { Sea } from './Sea'
import './portal.css'

type Exit = { travel: RefObject<HTMLDivElement | null>; progress?: MotionValue<number> }

export function WorkPortal({ exit }: { exit?: Exit }) {
  const section = useRef<HTMLElement>(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const panel = usePinnedPanel(!!exit?.progress)
  const near = useInView(panel, { once: true, margin: '65% 0px' })
  const { scrollYProgress: entrance } = useScroll({ target: section, offset: ['start end', 'start start'] })
  const departure = useTransform(() => exit?.progress?.get() ?? 0)
  const input = useTransform(departure, p => p > .43 ? 'none' : 'auto')

  return (
    <section id="contact" ref={section} aria-labelledby="depths-title" className="depths">
      <motion.div className="depths-panel" ref={panel}
        style={reduced ? undefined : { '--dive': entrance, '--exit': departure } as MotionStyle}>
        {near && <Sea reduced={reduced} departure={departure} />}
        <motion.a className="depths-link" aria-label="Explore my work on GitHub"
          href="https://github.com/firzenfu" target="_blank" rel="noopener noreferrer"
          style={{ pointerEvents: input }}
          onFocus={event => {
            if (departure.get() > .2 && event.currentTarget.matches(':focus-visible')) {
              section.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' })
            }
          }}>
          <Tiles active={near && !!exit} reduced={reduced} entrance={entrance} departure={departure} />
          <div className="depths-type">
            <h2 id="depths-title"><span aria-hidden="true">// </span>My{' '}<br />work <span aria-hidden="true">→</span></h2>
            <svg viewBox="-84 -46 168 92" fill="none" aria-hidden="true">
              <g transform="rotate(-15)">
                <ellipse rx="77" ry="16" stroke="#d7f6ff" strokeWidth="1.25" opacity=".65" />
                <circle cx="75" cy="-3" r="2.3" fill="white" />
              </g>
              <path fill="currentColor" fillRule="evenodd"
                d="M0-40Q4-6 54 0Q4 5 0 40Q-4 5-54 0Q-4-6 0-40ZM0-14Q-2-5-11 0Q-2 5 0 14Q2 5 11 0Q2-5 0-14Z"/>
            </svg>
            <p>Software, motion and<br /> light. Explore the<br /> projects on <strong>GitHub.</strong></p>
          </div>
        </motion.a>
      </motion.div>
      {exit && <div className="depths-travel" ref={exit.travel} aria-hidden="true" />}
    </section>
  )
}

function Tiles({ active, reduced, entrance, departure }: {
  active: boolean; reduced: boolean; entrance: MotionValue<number>; departure: MotionValue<number>
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const image = useRef<HTMLImageElement>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const node = canvas.current
    const art = image.current
    if (!active || !node || !art || !window.WebGL2RenderingContext || !window.ResizeObserver) return
    let alive = true
    let release: (() => void) | undefined
    const fail = () => { if (alive) setReady(false) }
    const load = () => import('./tiles').then(({ renderTiles }) => {
      if (alive) release = renderTiles(node, art, reduced, entrance, departure, () => setReady(true), fail)
    }).catch(fail)
    if (art.complete && art.naturalWidth) load()
    else art.addEventListener('load', load, { once: true })
    return () => {
      alive = false
      art.removeEventListener('load', load)
      release?.()
      setReady(false)
    }
  }, [active, reduced, entrance, departure])

  return (
    <div className="depths-tiles" aria-hidden="true" data-ready={ready}>
      <img ref={image} src="/images/atelier-orbits.png" width="1672" height="941" loading="lazy" alt="" draggable={false} />
      <canvas ref={canvas} />
    </div>
  )
}
