import { useEffect, useRef, useState, type RefObject } from 'react'
import { motion, useInView, useScroll, useTransform, type MotionStyle, type MotionValue } from 'framer-motion'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { usePinnedPanel } from '../../hooks/usePinnedPanel'
import { Sea } from './Sea'
import { assembly, waterline } from './dive'
import './portal.css'

type Exit = { travel: RefObject<HTMLDivElement | null>; progress?: MotionValue<number> }

export function WorkPortal({ descent, exit }: { descent?: MotionValue<number>; exit?: Exit }) {
  const section = useRef<HTMLElement>(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const panel = usePinnedPanel(!!exit?.progress)
  const near = useInView(panel, { once: true, margin: '65% 0px' })
  const { scrollYProgress: approach } = useScroll({ target: section, offset: ['start end', 'start start'] })
  const dive = useTransform(() => reduced ? 1 : descent?.get() ?? 1)
  const entrance = useTransform(() => descent ? assembly(dive.get()) : approach.get())
  const departure = useTransform(() => exit?.progress?.get() ?? 0)
  const input = useTransform([dive, departure], ([enter, leave]: number[]) =>
    enter < .7 || leave > .43 ? 'none' : 'auto')

  return (
    <section id="contact" ref={section} aria-labelledby="depths-title" className={descent ? 'depths is-diving' : 'depths'}>
      <motion.div className="depths-panel" ref={panel}
        style={reduced ? undefined : { '--dive': entrance, '--exit': departure } as MotionStyle}>
        <Water dive={dive} passage={!!descent && !reduced}>
          {near && <Sea reduced={reduced} departure={departure} dive={dive} />}
          <motion.a className="depths-link" aria-label="Explore my work on GitHub"
            href="https://github.com/firzenfu" target="_blank" rel="noopener noreferrer"
            style={{ pointerEvents: input }}
            onFocus={event => {
              if ((dive.get() < .95 || departure.get() > .2) && event.currentTarget.matches(':focus-visible')) {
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
        </Water>
      </motion.div>
      {exit && <div className="depths-travel" ref={exit.travel} aria-hidden="true" />}
    </section>
  )
}

function Water({ dive, passage, children }: {
  dive: MotionValue<number>; passage: boolean; children: React.ReactNode
}) {
  const surface = useTransform(dive, waterline)
  const clipPath = useTransform(surface, value => value.clip)
  const offset = useTransform(surface, value => value.offset)
  const crest = useTransform(surface, value => value.crest)
  const wake = useTransform(surface, value => value.wake)
  return (
    <>
      <motion.div className="depths-water"
        style={{ clipPath, '--water-offset': offset } as MotionStyle}>
        {children}
      </motion.div>
      {passage && (
        <svg className="depths-surface" aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none" fill="none">
          <defs>
            <linearGradient id="surface-light">
              <stop stopColor="#3db9ca" stopOpacity=".35" />
              <stop offset=".32" stopColor="#81e7ff" />
              <stop offset=".58" stopColor="#f2fffe" />
              <stop offset=".73" stopColor="#89d1ff" />
              <stop offset="1" stopColor="#9583ff" stopOpacity=".4" />
            </linearGradient>
          </defs>
          <motion.path d={crest} stroke="#62dcff" strokeWidth="26" opacity=".48" className="surface-glow" />
          <motion.path d={wake} stroke="url(#surface-light)" strokeWidth="1.2" opacity=".5" />
          <motion.path d={crest} stroke="url(#surface-light)" strokeWidth="2" />
          <motion.path d={wake} stroke="#eaffff" strokeWidth="3" strokeLinecap="round"
            strokeDasharray=".1 8 .4 21 .1 34 .1 1 .1 7 .5 5 .1 26" opacity=".78" />
        </svg>
      )}
    </>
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
