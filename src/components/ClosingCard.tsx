import { useRef } from 'react'
import { useInView } from 'framer-motion'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { PortraitParticles } from './PortraitParticles'
import './ClosingCard.css'

export function ClosingCard() {
  const sky = useRef<HTMLDivElement>(null)
  const artwork = useRef<HTMLImageElement>(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const nearCard = useInView(sky, { margin: '400px 0px', once: true })

  return (
    <section className="closing-card" id="card" aria-labelledby="closing-title">
      <div className="closing-card__sky" aria-hidden="true" ref={sky}>
        <img
          ref={artwork}
          src="/images/atelier-moonlit-pair.jpg"
          width="1672"
          height="941"
          alt=""
          loading="lazy"
          decoding="async"
        />
        {nearCard && <PortraitParticles artwork={artwork} reduced={reduced} closing />}
      </div>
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
    </section>
  )
}
