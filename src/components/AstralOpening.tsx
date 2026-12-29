import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { PortraitParticles } from './PortraitParticles'

export function AstralOpening() {
  const ref = useRef<HTMLElement>(null)
  const artwork = useRef<HTMLDivElement>(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.38])
  const opacity = useTransform(scrollYProgress, [0, .9], [1, 0])

  return (
    <section id="top" ref={ref} className="astral-opening" aria-labelledby="atelier-title">
      <span id="home" />
      <h1 id="atelier-title" className="sr-only">Astral Atelier</h1>
      <motion.div ref={artwork} className="astral-art" aria-hidden="true" style={reduced ? undefined : { scale, opacity }}>
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet="/images/astral-atelier-portrait.webp" />
          <img src="/images/astral-atelier.webp" alt="" fetchPriority="high" draggable={false} />
        </picture>
        <span className="atelier-earring" />
        <span className="atelier-nib" />
      </motion.div>
      <PortraitParticles artwork={artwork} progress={scrollYProgress} reduced={reduced} />
      <a className="astral-next" href="#about" aria-label="About Franky Fu">
        <svg viewBox="0 0 30 54" aria-hidden="true">
          <path d="M15 0v34M8 29l7 7 7-7" fill="none" stroke="currentColor" />
          <path d="M15 38q0 7-6 8 6 1 6 8 0-7 6-8-6-1-6-8" fill="currentColor" />
        </svg>
      </a>
    </section>
  )
}
