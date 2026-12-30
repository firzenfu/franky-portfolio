import { useEffect, useState } from 'react'
import { useScroll } from 'framer-motion'
import { useMediaQuery } from '../hooks/useMediaQuery'

const home = { id: 'top', title: 'Home' }
const work = { id: 'work', title: 'Work' }
const about = { id: 'about', title: 'About' }
const portal = { id: 'contact', title: 'My work' }
const illustratedChapters = [home, work, about, portal]
const immersiveChapters = [home, about, work, portal, { id: 'card', title: 'Closing card' }]

function DigitLabel({ title }: { title: string }) {
  const [label, setLabel] = useState(title)
  useEffect(() => {
    const tick = () => {
      const index = Math.floor(Math.random() * title.length)
      const digit = Math.floor(Math.random() * 10)
      setLabel(title.slice(0, index) + digit + title.slice(index + 1))
    }
    tick()
    const timer = window.setInterval(tick, 110)
    return () => window.clearInterval(timer)
  }, [title])
  return <span aria-hidden="true">{label}</span>
}

function AstralLinks({ active }: { active: string }) {
  const [hovered, setHovered] = useState('')
  const [focused, setFocused] = useState('')
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const animated = reduced ? '' : hovered || focused

  return (
    <nav className="astral-links" aria-label="Main navigation">
      {[work, about].map(({ id, title }) => (
        <a key={id} href={`#${id}`} aria-label={title} aria-current={active === id ? 'location' : undefined}
          onPointerEnter={event => { if (event.pointerType !== 'touch') setHovered(id) }}
          onPointerLeave={() => setHovered('')}
          onPointerCancel={() => setHovered('')}
          onFocus={event => { if (event.currentTarget.matches(':focus-visible')) setFocused(id) }}
          onBlur={() => setFocused('')}>
          {animated === id ? <DigitLabel title={title} /> : title}
        </a>
      ))}
    </nav>
  )
}

export function AtelierNav({ immersive }: { immersive: boolean }) {
  const chapters = immersive ? immersiveChapters : illustratedChapters
  const [active, setActive] = useState('top')
  const { scrollY } = useScroll()
  const studio = import.meta.env.DEV && import.meta.env.VITE_ATELIER_3D

  useEffect(() => {
    const sections = chapters.map(({ id }) => document.getElementById(id)).reverse()
    const currentChapter = () => {
      if (window.scrollY <= 0) return 'top'
      return sections.find(section => section && section.getBoundingClientRect().top <= window.innerHeight * 0.4)?.id ?? 'top'
    }
    const update = () => setActive(currentChapter())
    const syncChapter = () => {
      const id = currentChapter()
      // The gallery manages its own per-project links. Preserve modal links too.
      if (id === 'work' || document.querySelector('dialog[open]')) return
      if (id === 'top' && !location.hash) return
      if (location.hash !== '#' + id) history.replaceState(history.state, '', '#' + id)
    }
    update()
    const unsubscribe = scrollY.on('change', update)
    window.addEventListener('resize', update)
    window.addEventListener('scrollend', syncChapter)
    return () => {
      unsubscribe()
      window.removeEventListener('resize', update)
      window.removeEventListener('scrollend', syncChapter)
    }
  }, [scrollY, chapters])

  if (immersive) {
    return (
      <header className="atelier-header astral-header" data-chapter={active}>
        <a className="astral-identity" href="#top" aria-label="Astral Atelier home">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <ellipse cx="24" cy="24" rx="23" ry="8" transform="rotate(-26 24 24)" fill="none" stroke="currentColor" />
            <path fill="currentColor" fillRule="evenodd" d="M24 3Q26 22 40 24Q26 26 24 45Q22 26 8 24Q22 22 24 3M24 18L21 24L24 30L27 24Z" />
            <circle cx="43" cy="13" r="1.7" fill="currentColor" />
          </svg>
          <span>Astral Atelier</span>
        </a>
        <AstralLinks active={active} />
      </header>
    )
  }

  return (
    <header className="atelier-header" data-chapter={active}>
      <a className="atelier-brand" href="#top">Franky Fu</a>
      <nav className="atelier-links" aria-label="Main navigation">
        <a className="atelier-3d" href={studio
          ? studio + (active === 'work' ? '/work' : '/')
          : active === 'top' ? '/' : '/#' + active}
          aria-label="Open the 3D portfolio">3D</a>
        {chapters.slice(1).map(({ id, title }) => (
          <a key={id} href={`#${id}`} aria-current={active === id ? 'location' : undefined}>
            {title}{id === portal.id && <span aria-hidden="true"> ↓</span>}
          </a>
        ))}
      </nav>
      <nav className="atelier-chapters" aria-label="Chapters">
        {chapters.map(({ id, title }) => (
          <a key={id} href={`#${id}`} aria-label={`Go to ${title}`} aria-current={active === id ? 'location' : undefined}>
            <span aria-hidden="true">{title}</span>
          </a>
        ))}
      </nav>
    </header>
  )
}
