import { useEffect, useRef, useState, type CSSProperties, type TouchEvent } from 'react'
import { motion, useInView, useMotionValueEvent, useScroll, useTransform, type MotionStyle, type MotionValue } from 'framer-motion'
import { cutPath } from '../lib/introCut'
import { artSource, scenes } from './orbit/projects'
import { OrbitGallery } from './orbit/OrbitGallery'
import { projects } from '../data/portfolio'
import { skyfallProject } from '../data/motionProjects'
import { AtelierDialog } from './AtelierDialog'
import { StarPassage } from './StarPassage'
import { GalleryDust } from './GalleryDust'
import { CardShimmer } from './CardShimmer'
import { useMediaQuery } from '../hooks/useMediaQuery'
import '../gallery.css'

const colors = scenes.map(scene => scene.color)
const starLocations = [[72.25, 16.55], [82, 24.05], [75.8, 34.5], [83, 42.3]]
const hashIndex = () => scenes.findIndex(scene => location.hash === '#work-' + scene.id)
const count = (n: number) => String(n).padStart(2, '0')
const controlsReady = .82
const controlsLeave = .16

function ProjectDetails({ scene, onClose }: { scene: typeof scenes[number]; onClose: () => void }) {
  if (scene.id === skyfallProject.id) {
    return (
      <AtelierDialog title={scene.title} variant="film" onClose={onClose}>
        <video
          controls playsInline autoPlay
          title={skyfallProject.videoTitle}
          src={scene.href}
          poster={scene.image}
          onPlay={() => window.dispatchEvent(new Event('franky-portfolio:foreground-audio'))}
        />
        <a href={scene.href} target="_blank" rel="noreferrer">Open film in a new tab ↗</a>
      </AtelierDialog>
    )
  }
  const project = projects.find(entry => entry.slug === scene.id)!
  return (
    <AtelierDialog title={scene.title} onClose={onClose}>
      <p className="chapter-label">{project.year} · {project.subtitle}</p>
      <h2 className="chapter-title">{scene.title}</h2>
      <img src={scene.image} alt={scene.imageAlt} />
      <p>{project.problem}</p>
      <p>{project.solution}</p>
      <p className="project-tools">{scene.tools.join('  ·  ')}</p>
      <a href={scene.href} target="_blank" rel="noreferrer">View GitHub profile ↗</a>
    </AtelierDialog>
  )
}

function SlideArrow({ previous, onClick }: { previous?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={previous ? 'Previous project' : 'Next project'} onClick={onClick}>
      <svg aria-hidden="true" viewBox="0 0 36 20">
        <path d={previous ? 'M34 10H2m8-8-8 8 8 8' : 'M2 10h32m-8-8 8 8-8 8'} />
      </svg>
    </button>
  )
}

// Orbit around the lake. Adjacent cards share a rotation axis and descend as the
// camera turns. At each stop the card lines up with its full-bleed illustration.
function OrbitCard({ order, position }: { order: number; position: MotionValue<number> }) {
  const distance = useTransform(position, value => Math.abs(order - value))
  const opacity = useTransform(distance, [0, .004, .5, .91, 1], [0, 1, .97, .2, 0])
  const transform = useTransform(position, value => {
    const step = Math.max(-1, Math.min(1, order - value))
    const angle = step * .86
    const x = Math.sin(angle) * 58
    const z = (Math.cos(angle) - 1) * 58
    return `translate3d(${x}%, ${step * 16}%, ${z}cqw) rotateY(${angle}rad)`
  })
  const { art } = scenes[order]
  return <motion.img src={artSource(art)} alt="" data-shape={art} style={{ opacity, transform }} />
}

function LakeScene({ position, order, visited }: {
  position: MotionValue<number>; order: number; visited: boolean
}) {
  const opacity = useTransform(position, value => Math.max(0, 1 - Math.abs(value - order) * 3.8))
  // Cut the moving card out of the backdrop while it travels, so it never
  // leaves a second, stationary copy behind. At rest keep the full illustration.
  const clipPath = useTransform(position, p => p === order ? 'none' : 'var(--outside-card)')
  const art = scenes[order].art
  return (
    <motion.img src={artSource(art)} alt="" data-shape={art} draggable={false} style={{ opacity, clipPath }}
      width="1672" height="941" loading={visited ? 'eager' : 'lazy'} fetchPriority="low" />
  )
}

export function SelectedWorks({ arrival, descent }: {
  arrival: MotionValue<number>; descent: MotionValue<number>
} | { arrival?: undefined; descent?: undefined }) {
  const immersive = !!arrival
  const ref = useRef<HTMLElement>(null)
  const touch = useRef<{x: number; y: number} | null>(null)
  const [index, setIndex] = useState(() => Math.max(0, hashIndex()))
  const stage = useRef<HTMLDivElement>(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const cut = useTransform(() => {
    const p = arrival?.get() ?? 1
    return p >= .92 ? 'none' : cutPath(.1 + p * .91, 'below')
  })
  const canInteract = useTransform(() => {
    const entered = (arrival?.get() ?? 1) >= controlsReady
    const leaving = (descent?.get() ?? 0) >= controlsLeave
    return entered && !leaving ? 'auto' : 'none'
  })
  // The last stop starts one panel before the end, including on short screens.
  const lastStop = (scenes.length - 1) / scenes.length
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', [lastStop, 0]] })
  const position = useTransform(scrollYProgress, value => {
    const p = value * (scenes.length - 1)
    // Browser zoom and fractional pixels can put the resting point just off an integer.
    return reduced || Math.abs(p - Math.round(p)) < .004 ? Math.round(p) : p
  })
  const readability = useTransform(position, value => {
    const travel = Math.abs(value - Math.round(value))
    return Math.max(0, 1 - travel * 6.5)
  })
  const [details, setDetails] = useState<typeof scenes[number] | null>(null)
  const active = scenes[index]
  const isFilm = active.id === skyfallProject.id
  const opensDialog = isFilm || active.external
  const others = scenes.filter(scene => scene !== active)
  const inView = useInView(stage, { amount: 0.55 })
  const [visited, setVisited] = useState(false)

  useMotionValueEvent(position, 'change', value => {
    setIndex(Math.round(value))
  })

  function choose(next: number) {
    const slide = (next + scenes.length) % scenes.length
    const id = 'work-' + scenes[slide].id
    const target = document.getElementById(id)
    history.replaceState(history.state, '', '#' + id)
    if (immersive || reduced || !target?.scrollIntoView) setIndex(slide)
    target?.scrollIntoView?.({ block: 'start', behavior: immersive || reduced ? 'instant' : 'smooth' })
  }

  useEffect(() => {
    function onHashChange() {
      const slide = hashIndex()
      if (slide >= 0) {
        setIndex(slide)
      }
      setDetails(null)
    }
    function syncPosition() {
      const rect = ref.current?.getBoundingClientRect()
      if (!rect || rect.top > 1) return
      // The stage remains pinned past the last anchor. Hand its hash to
      // AtelierNav only once the portal reaches the chapter threshold.
      if (rect.bottom < window.innerHeight - 1) {
        const portal = document.getElementById('contact')
        if (!immersive || !portal || portal.getBoundingClientRect().top <= window.innerHeight * .4) return
      }
      // Instant jumps can fire scrollend before Motion paints the new frame.
      const slide = Math.min(scenes.length - 1, Math.max(0, Math.round(-rect.top * scenes.length / rect.height)))
      const hash = '#work-' + scenes[slide].id
      if (location.hash !== hash && !(slide === 0 && location.hash === '#work')) {
        history.replaceState(history.state, '', hash)
      }
    }
    window.addEventListener('hashchange', onHashChange)
    window.addEventListener('scrollend', syncPosition)
    return () => {
      window.removeEventListener('hashchange', onHashChange)
      window.removeEventListener('scrollend', syncPosition)
    }
  }, [immersive])

  useEffect(() => {
    if (!inView || details) return
    setVisited(true)
    function keyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return
      if (!reduced && canInteract.get() === 'none') return
      if (document.querySelector('[aria-modal="true"], dialog[open]')) return
      if ((event.target as Element)?.closest?.('input, textarea, select, [contenteditable]')) return
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
      event.preventDefault()
      choose(index + (event.key === 'ArrowLeft' ? -1 : 1))
    }
    window.addEventListener('keydown', keyDown)
    return () => window.removeEventListener('keydown', keyDown)
  }, [inView, index, details, reduced, canInteract])

  function onTouchEnd(event: TouchEvent) {
    const start = touch.current
    touch.current = null
    if (!start || !event.changedTouches.length) return
    if (!reduced && descent && descent.get() >= controlsLeave) return
    const dx = event.changedTouches[0].clientX - start.x
    const dy = event.changedTouches[0].clientY - start.y
    if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) choose(index + (dx < 0 ? 1 : -1))
  }

  const action = <>{isFilm ? 'Watch film' : 'View project'} <span aria-hidden="true">↗</span></>
  const artLabel = (isFilm ? 'Play ' : 'Open ') + active.title
  const galleryStage = (
    <motion.div
      className="gallery-stage" ref={stage}
      style={arrival && !reduced ? {
        clipPath: cut, '--arrival': arrival, '--descent-progress': descent, '--work-input': canInteract,
      } as MotionStyle : undefined}
      onFocus={event => {
        if (!arrival || reduced || !event.target.matches(':focus-visible')) return
        if (descent.get() >= controlsLeave) {
          ref.current?.querySelector('.gallery-anchor:last-of-type')?.scrollIntoView?.({ block: 'start', behavior: 'instant' })
        } else if (arrival.get() < controlsReady) {
          ref.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' })
        }
      }}
      onTouchStart={event => {
        if ((event.target as Element).closest?.('.project-finder')) return
        const point = event.touches[0]
        touch.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null
      }}
      onTouchEnd={onTouchEnd}
      onTouchCancel={() => { touch.current = null }}
    >
      {immersive ? (
        <OrbitGallery index={index} position={position} arrival={arrival} departure={descent} choose={choose} reduced={reduced}
          onOpen={opensDialog ? () => setDetails(active) : undefined}
          film={isFilm} paused={!!details} />
      ) : <>
        <div className="gallery-sky">
          {visited && !reduced && <img src="/images/atelier-lake.webp" alt="" draggable={false} />}
          {scenes.map((scene, i) => (visited || active === scene) && (
            <LakeScene key={scene.id} position={position} order={i} visited={visited} />
          ))}
          {visited && !reduced && (
            <div className="card-orbit" aria-hidden="true">
              {scenes.map((scene, i) => <OrbitCard key={scene.id} position={position} order={i} />)}
            </div>
          )}
          <CardShimmer src={artSource(active.art)} position={position} />
          <motion.span className="sky-flare" style={{ opacity: readability }} aria-hidden="true" />
          {opensDialog
            ? <button className="art-target" type="button" tabIndex={-1} aria-label={artLabel} onClick={() => setDetails(active)} />
            : <a className="art-target" tabIndex={-1} aria-label={artLabel} href={active.href} />}
        </div>

        <GalleryDust position={position} colors={colors} />
        <motion.div className="work-copy" style={{ opacity: readability }}>
          <div aria-live="polite" aria-atomic="true">
            <p className="gallery-kicker">
              <a href="/works">Selected works</a>
              <span>{count(index + 1)} <span>/</span> {count(scenes.length)}</span>
            </p>
            <div className="work-caption" key={active.id}>
              <h2>{active.title}</h2>
              <p>{index === 0 && <><span lang="zh">月镰</span> <span aria-hidden="true"> · </span></>}{active.subtitle}</p>
            </div>
          </div>
          <div className="work-actions">
            {opensDialog
              ? <button className="view-work" type="button" onClick={() => setDetails(active)}>{action}</button>
              : <a className="view-work" href={active.href}>{action}</a>}
            <div className="slide-arrows">
              <SlideArrow previous onClick={() => choose(index - 1)} />
              <SlideArrow onClick={() => choose(index + 1)} />
            </div>
          </div>
        </motion.div>

        <motion.nav className="star-menu" style={{ opacity: readability }} aria-label="Other projects">
          <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
            {index < 2 && <path d={index === 0 ? 'M639 245Q682 245 722.5 165.5' : 'M633 208Q680 255 722.5 165.5'} />}
            <polyline points={starLocations.map(([x, y]) => x * 10 + ',' + y * 10).join(' ')} />
          </svg>
          {others.map((scene, position) => (
            <button
              type="button" key={position}
              style={{ left: starLocations[position][0] + '%', top: starLocations[position][1] + '%' }}
              onClick={() => choose(scenes.indexOf(scene))}
            >
              <span className="menu-star" aria-hidden="true" />
              {scene.title}
            </button>
          ))}
        </motion.nav>
      </>}
    </motion.div>
  )

  return (
    <section
      className={immersive ? 'gallery is-orbit' : 'gallery'} id="work" ref={ref}
      aria-label="Selected works" aria-roledescription="carousel"
      data-art={active.art}
      style={{ '--starlight': active.color, '--slides': scenes.length } as CSSProperties}
    >
      {scenes.map((scene, i) => (
        <span className="gallery-anchor" id={'work-' + scene.id} key={scene.id} style={{ top: (100 * i / scenes.length) + '%' }} />
      ))}
      {!immersive && <StarPassage target={ref} />}
      <div className="gallery-track">{galleryStage}</div>
      {details && <ProjectDetails scene={details} onClose={() => setDetails(null)} />}
    </section>
  )
}
