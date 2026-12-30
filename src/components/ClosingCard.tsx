import { useRef } from 'react'
import { motion, useInView, useScroll, useTransform, type MotionStyle, type MotionValue } from 'framer-motion'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { cutPath } from '../lib/introCut'
import { WorkPortal } from './depths/WorkPortal'
import { PortraitParticles } from './PortraitParticles'
import './ClosingCard.css'

export function ClosingSequence({ descent }: { descent: MotionValue<number> }) {
  const travel = useRef<HTMLDivElement>(null)
  // The reveal begins after the GitHub portal fills the viewport.
  const { scrollYProgress: progress } = useScroll({ target: travel, offset: ['start end', 'end end'] })
  const remaining = useTransform(progress, p => 1 - p)
  const clipPath = useTransform(progress, p => cutPath(p, 'below'))
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  // A clipped image can stay lazy until the first visible strip. Warm it up
  // from the portal so the first scroll already has its artwork.
  const nearCard = useInView(travel, { margin: '500px 0px', once: true })

  return (
    <>
      <WorkPortal descent={descent} exit={{ travel, progress: reduced ? undefined : progress }} />
      <section className="closing-arrival" id="card" aria-labelledby="closing-title"
        onFocus={event => {
          if (!reduced && progress.get() < .98 && event.target.matches(':focus-visible')) {
            event.currentTarget.scrollIntoView({ block: 'end', behavior: 'instant' })
          }
        }}>
        <div className="closing-track">
          <motion.div className="closing-card"
            style={reduced ? undefined : { clipPath, '--remaining': remaining } as MotionStyle}>
            <ClosingArtwork progress={progress} reduced={reduced} nearCard={nearCard} />
            <Signature />
          </motion.div>
        </div>
      </section>
    </>
  )
}

function ClosingArtwork({ progress, reduced, nearCard }: {
  progress: MotionValue<number>; reduced: boolean; nearCard: boolean
}) {
  const artwork = useRef<HTMLImageElement>(null)

  return (
    <div className="closing-card__sky" aria-hidden="true">
      <img
        ref={artwork}
        src="/images/atelier-moonlit-pair.jpg"
        width="1672"
        height="941"
        alt=""
        loading={nearCard ? 'eager' : 'lazy'}
        decoding="async"
      />
      {nearCard && <PortraitParticles artwork={artwork} progress={progress} reduced={reduced} closing />}
    </div>
  )
}

function Signature() {
  return (
    <>
      <h2 className="closing-card__signoff" id="closing-title">
        <svg viewBox="0 0 84 68" aria-hidden="true" fill="none" stroke="currentColor">
          <ellipse cx="42" cy="34" rx="39" ry="12" transform="rotate(-23 42 34)" />
          <path d="M42 2Q44 31 62 34Q44 37 42 66Q40 37 22 34Q40 31 42 2Z" fill="#18384f" />
          <path d="M42 2L46 34L42 66L38 34ZM22 34L42 30L62 34L42 38Z" fill="white" stroke="none" />
          <circle cx="74" cy="16" r="2" fill="white" />
        </svg>
        Every idea begins <em>with a spark.</em>
      </h2>
      <div className="closing-card__baseline">
        <div className="closing-card__identity">
          <strong>Franky Fu</strong>
          <span>Software Developer</span>
        </div>
        <div className="closing-card__orbit" aria-hidden="true" />
        <nav aria-label="Contact links">
          <a href="mailto:firzenfu@gmail.com" title="firzenfu@gmail.com">
            Email <span aria-hidden="true">↗</span>
          </a>
          <a href="https://github.com/firzenfu" target="_blank" rel="noreferrer">
            GitHub <span aria-hidden="true">↗</span>
          </a>
          <a href="#home">Back to top <span aria-hidden="true">↑</span></a>
        </nav>
      </div>
    </>
  )
}
