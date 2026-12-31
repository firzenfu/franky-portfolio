import './scenes.css'
import { useRef } from 'react'
import { useScroll } from 'framer-motion'
import { AboutStatement } from './components/AboutStatement'
import { AiSupportCaseStudy } from './components/AiSupportCaseStudy'
import { AtelierNav } from './components/AtelierNav'
import { BackgroundMusic } from './components/BackgroundMusic'
import { ClosingSequence } from './components/ClosingCard'
import { CommandPalette } from './components/CommandPalette'
import { WorkPortal } from './components/depths/WorkPortal'
import { HeroScene } from './components/HeroScene'
import { AstralOpening } from './components/AstralOpening'
import { SelectedWorks } from './components/SelectedWorks'
import { SiteNav } from './components/SiteNav'
import { StarlightCursor } from './components/StarlightCursor'
import { ToolsPage } from './components/ToolsPage'
import { WorksIndex } from './components/WorksIndex'

function ImmersiveChapters() {
  const travel = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: travel, offset: ['start end', 'end end'] })
  const dive = useRef<HTMLDivElement>(null)
  const { scrollYProgress: descent } = useScroll({ target: dive, offset: ['start start', 'end start'] })
  return (
    <>
      <AstralOpening passage={{ travel, progress: scrollYProgress }} />
      <SelectedWorks arrival={scrollYProgress} descent={descent} />
      <div className="dive-distance" ref={dive} aria-hidden="true" />
      <ClosingSequence descent={descent} />
    </>
  )
}

function App() {
  const path = window.location.pathname.replace(/\/$/, '')
  if (path === '/projects/ai-support-assistant') {
    return (
      <>
        <AiSupportCaseStudy />
        <CommandPalette />
        <StarlightCursor />
      </>
    )
  }

  const archive = path === '/works' || path === '/tools'
  const immersive = path === '' && !(import.meta.env.DEV && import.meta.env.VITE_ATELIER_3D)
  return (
    <>
      {archive ? <SiteNav /> : <AtelierNav immersive={immersive} />}
      <BackgroundMusic />
      {archive ? (
        path === '/tools' ? <ToolsPage /> : <WorksIndex />
      ) : (
        <main className="atelier-story">
          {immersive ? <ImmersiveChapters /> : (
            <>
              <HeroScene />
              <SelectedWorks />
              <AboutStatement />
              <WorkPortal />
            </>
          )}
        </main>
      )}
      <CommandPalette />
      <StarlightCursor />
    </>
  )
}

export default App
