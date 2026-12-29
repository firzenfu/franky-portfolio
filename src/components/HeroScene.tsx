import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { StarTrail } from './StarTrail'

export function HeroScene() {
  const hero = useRef<HTMLElement>(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start start', 'end start'] })
  const zoom = useTransform(scrollYProgress, [0, 0.35, 1], [1, 1.06, 1.65])
  const opacity = useTransform(scrollYProgress, [0.3, 1], [1, 0])

  return (
    <section className="hero-scene" id="top" ref={hero} aria-labelledby="atelier-title">
      <div className="atelier-window" aria-hidden="true">
        <motion.div className="atelier-illustration" style={reduced ? undefined : { scale: zoom, opacity }}>
          <picture>
            <source media="(max-aspect-ratio: 1/1)" srcSet="/images/astral-atelier-portrait.webp" />
            <img src="/images/astral-atelier.webp" alt="" fetchPriority="high" draggable={false} />
          </picture>
          <span className="atelier-nib" />
          <span className="atelier-earring" />
        </motion.div>
      </div>
      {!reduced && <StarTrail />}
      <div className="hero-copy">
        <p>Software Developer <span>/</span> Edmonton</p>
        <h1 id="atelier-title"><span>Astral</span>{' '}<span>Atelier</span></h1>
        <a className="atelier-explore" href="#work">
          <span>Explore work</span> <span aria-hidden="true">↓</span>
        </a>
      </div>
    </section>
  )
}
