import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { AboutStatement } from './AboutStatement'
import { PortraitParticles } from './PortraitParticles'
import { cutHeight, cutTilt } from '../lib/introCut'

export function AstralOpening() {
  const ref = useRef<HTMLElement>(null)
  const artwork = useRef<HTMLDivElement>(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.08])
  const y = useTransform(scrollYProgress, [0, .56, 1], ['0dvh', '-17dvh', '-38dvh'])
  const remaining = useTransform(scrollYProgress, p => 1 - p)
  const clipPath = useTransform(scrollYProgress, p => {
    const edge = cutHeight(p)
    return `polygon(0 0, 100% 0, 100% ${(edge - cutTilt) * 100}%, 0 ${(edge + cutTilt) * 100}%)`
  })
  const cue = useTransform(scrollYProgress, p => Math.max(0, 1 - p * 10))
  const pointerEvents = useTransform(cue, opacity => opacity ? 'auto' : 'none')

  return (
    <>
      <section id="top" ref={ref} className="astral-opening astral-track" aria-labelledby="atelier-title">
        <span id="home" />
        <h1 id="atelier-title" className="sr-only">Astral Atelier</h1>
        <motion.div className="astral-camera" style={reduced ? undefined : { clipPath }}>
          <motion.div ref={artwork} className="astral-art" aria-hidden="true" style={reduced ? undefined : { scale, y }}>
            <picture>
              <source media="(max-aspect-ratio: 1/1)" srcSet="/images/astral-atelier-portrait.webp" />
              <img src="/images/astral-atelier.webp" alt="" fetchPriority="high" draggable={false} />
            </picture>
            <span className="atelier-earring" />
            <span className="atelier-nib" />
          </motion.div>
          <PortraitParticles artwork={artwork} progress={scrollYProgress} reduced={reduced} />
        </motion.div>
        <motion.a className="astral-next" href="#about" aria-label="About Franky Fu"
          style={reduced ? undefined : { opacity: cue, pointerEvents }}>
          <svg viewBox="0 0 30 54" aria-hidden="true">
            <path d="M15 0v34M8 29l7 7 7-7" fill="none" stroke="currentColor" />
            <path d="M15 38q0 7-6 8 6 1 6 8 0-7 6-8-6-1-6-8" fill="currentColor" />
          </svg>
        </motion.a>
      </section>
      <AboutStatement remaining={remaining} />
    </>
  )
}
