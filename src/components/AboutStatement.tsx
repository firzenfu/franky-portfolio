import { useEffect, useState, type RefObject } from 'react'
import { motion, useTransform, type MotionStyle, type MotionValue } from 'framer-motion'
import { GraduationCap, MapPin } from 'lucide-react'
import { capabilities, experience } from '../data/portfolio'
import { AtelierDialog } from './AtelierDialog'
import { OrbitalStar } from './OrbitalStar'
import { PassageDust } from './PassageDust'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { usePinnedPanel } from '../hooks/usePinnedPanel'
import '../about.css'

function SkillsAndExperience({ onClose }: { onClose: () => void }) {
  return (
    <AtelierDialog title="Skills & experience" variant="cv" onClose={onClose}>
      <h2 className="cv-title">Skills &amp; experience</h2>
      <div className="cv-columns">
        <div>
          <p className="chapter-label">Skills</p>
          <ul>
            {capabilities.map(({ title, description }) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="chapter-label">Experience</p>
          <ol>
            {experience.map(({ company, period, role, description }) => (
              <li key={company}>
                <span>{period}</span>
                <h3>{company}</h3>
                <strong>{role}</strong>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="cv-links">
        <a href="/works">View all works</a>
        <a href="/tools">Tools</a>
      </div>
    </AtelierDialog>
  )
}

export type WorkPassage = { travel: RefObject<HTMLDivElement | null>; progress: MotionValue<number> }

export function AboutStatement({ remaining, passage }: { remaining?: MotionValue<number>; passage?: WorkPassage }) {
  const [showSkills, setShowSkills] = useState(() => window.location.hash === '#skills')
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const panel = usePinnedPanel(!!passage && !reduced)
  const bioInput = useTransform(() => (passage?.progress.get() ?? 0) > .38 ? 'none' : 'auto')

  useEffect(() => {
    const syncSkills = () => setShowSkills(window.location.hash === '#skills')
    window.addEventListener('hashchange', syncSkills)
    return () => window.removeEventListener('hashchange', syncSkills)
  }, [])

  function closeSkills() {
    window.history.replaceState(window.history.state, '', '#about')
    setShowSkills(false)
  }

  if (remaining && passage) {
    return (
      <motion.section id="about" className="astral-about" aria-label="Franky Fu"
        style={reduced ? undefined : { '--remaining': remaining, '--departure': passage.progress } as MotionStyle}
        onFocus={event => {
          if (!reduced && passage.progress.get() > .24 && event.target.matches('a:focus-visible')) {
            event.currentTarget.scrollIntoView?.({ block: 'start', behavior: 'instant' })
          }
        }}>
        <span id="skills" />
        <div className="astral-panel" ref={panel}>
          <h2>Astral{' '}<br />Atelier</h2>
          <div className="astral-star"><OrbitalStar /></div>
          <div className="astral-bio">
            <p>Franky Fu <span>/</span> Edmonton</p>
            <p>Software Developer</p>
            <p>Interactive web experiences, practical AI tools and films.</p>
            <motion.div style={reduced ? undefined : { pointerEvents: bioInput }}>
              <a href="#skills" aria-haspopup="dialog">Skills &amp; experience <span aria-hidden="true">↗</span></a>
              <a href="#contact">Contact <span aria-hidden="true">↓</span></a>
            </motion.div>
          </div>
          {!reduced && <PassageDust progress={passage.progress} />}
        </div>
        <div className="work-passage" ref={passage.travel} aria-hidden="true" />
        {showSkills && <SkillsAndExperience onClose={closeSkills} />}
      </motion.section>
    )
  }

  return (
    <section id="about" className="atelier-about" aria-labelledby="atelier-about-title">
      <span id="skills" />
      <div className="study-scene" aria-hidden="true">
        <div className="study-illustration">
          <img src="/images/atelier-about.webp" width="1672" height="941" alt="" loading="lazy" draggable={false} />
        </div>
      </div>
      <div className="study-bio">
        <p className="chapter-label">About me</p>
        <h2 className="chapter-title" id="atelier-about-title">Franky Fu</h2>
        <p className="study-motto">Developer by training.<br />Designer in spirit.</p>
        <p className="study-intro">I build full-stack products, interactive web experiences and practical AI tools.</p>
        <ul className="study-facts">
          <li><MapPin aria-hidden="true" strokeWidth={1.6} />Edmonton, Alberta</li>
          <li><GraduationCap aria-hidden="true" strokeWidth={1.6} />NAIT · Software Development</li>
        </ul>
        <a className="study-skills" href="#skills" aria-haspopup="dialog">
          Skills &amp; experience <span aria-hidden="true">↓</span>
        </a>
      </div>
      {showSkills && <SkillsAndExperience onClose={closeSkills} />}
    </section>
  )
}
