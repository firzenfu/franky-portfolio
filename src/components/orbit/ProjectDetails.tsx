import { AtelierDialog } from '../AtelierDialog'
import { skyfallProject } from '../../data/motionProjects'
import { projects } from '../../data/portfolio'
import type { scenes } from './projects'
import './ProjectDetails.css'

type Props = { scene: typeof scenes[number]; onClose: () => void }

export function ProjectDetails({ scene, onClose }: Props) {
  if (scene.id === skyfallProject.id) {
    return (
      <AtelierDialog title={scene.title} variant="film" onClose={onClose}>
        <article className="orbit-film">
          <header>
            <h2 className="chapter-title">{scene.title}</h2>
            <span>{skyfallProject.kicker}</span>
          </header>
          <video
            controls playsInline autoPlay
            title={skyfallProject.videoTitle}
            src={scene.href}
            poster={scene.image}
            onPlay={() => window.dispatchEvent(new Event('franky-portfolio:foreground-audio'))}
          />
          <a href={scene.href} target="_blank" rel="noreferrer">Open film in a new tab ↗</a>
        </article>
      </AtelierDialog>
    )
  }

  const project = projects.find(entry => entry.slug === scene.id)!
  return (
    <AtelierDialog title={scene.title} onClose={onClose}>
      <article className="orbit-project" data-project={scene.id}>
        <header>
          <p className="chapter-label">{project.year} · {project.subtitle}</p>
          <h2 className="chapter-title">{scene.title}</h2>
        </header>
        <figure>
          <div className="orbit-capture">
            <img src={scene.image} alt={scene.imageAlt} />
          </div>
        </figure>
        <div className="orbit-narrative">
          <p>{project.problem}</p>
          <p>{project.solution}</p>
          <p className="project-tools">{scene.tools.join('  ·  ')}</p>
          <a href={scene.href} target="_blank" rel="noreferrer">View GitHub profile ↗</a>
        </div>
      </article>
    </AtelierDialog>
  )
}
