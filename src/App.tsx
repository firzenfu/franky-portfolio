import './scenes.css'
import { AboutStatement } from './components/AboutStatement'
import { AiSupportCaseStudy } from './components/AiSupportCaseStudy'
import { AtelierNav } from './components/AtelierNav'
import { BackgroundMusic } from './components/BackgroundMusic'
import { ClosingCard } from './components/ClosingCard'
import { CommandPalette } from './components/CommandPalette'
import { ContactScene } from './components/ContactScene'
import { HeroScene } from './components/HeroScene'
import { AstralOpening } from './components/AstralOpening'
import { SelectedWorks } from './components/SelectedWorks'
import { SiteNav } from './components/SiteNav'
import { ToolsPage } from './components/ToolsPage'
import { WorksIndex } from './components/WorksIndex'

function App() {
  const path = window.location.pathname.replace(/\/$/, '')
  if (path === '/projects/ai-support-assistant') {
    return (
      <>
        <AiSupportCaseStudy />
        <CommandPalette />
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
          {immersive ? <AstralOpening /> : <HeroScene />}
          {immersive && <AboutStatement immersive />}
          <SelectedWorks />
          {!immersive && <AboutStatement />}
          <ContactScene />
          {immersive && <ClosingCard />}
        </main>
      )}
      <CommandPalette />
    </>
  )
}

export default App
