import { useEffect, useRef, useState } from 'react'
import { categories, findProjects, scenes, type Category } from './projects'

export function ProjectFinder({ choose }: { choose: (index: number) => void }) {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState<Category | null>(null)
  const [open, setOpen] = useState(false)
  const finder = useRef<HTMLDivElement>(null)
  const results = findProjects(query, tag)
  useEffect(() => {
    if (!open) return
    // Safari does not always move focus onto a pressed button. Only dismiss
    // for an actual outside interaction, never between pointerdown and click.
    function dismiss(event: Event) {
      if (!finder.current?.contains(event.target as Node)) {
        setOpen(false)
        setTag(null)
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])

  function search(text: string, category: Category | null) {
    setQuery(text)
    setTag(category)
    setOpen(true)
    const first = findProjects(text, category)[0]
    if (first && (text.trim() || category)) choose(scenes.indexOf(first))
  }

  return (
    <div className="project-finder" ref={finder} onKeyDown={event => {
      if (event.key === 'Escape') {
        event.preventDefault()
        search('', null)
        setOpen(false)
      }
    }}>
      <p>What are you looking for?</p>
      <div className="finder-topics" role="group" aria-label="Filter projects">
        {categories.map(name => (
          <button type="button" key={name} aria-pressed={tag === name}
            onClick={() => search('', tag === name ? null : name)}>
            <span aria-hidden="true">→</span>{name}
          </button>
        ))}
      </div>
      <div className="finder-field">
        <input type="search" aria-label="Search projects" placeholder="Search projects..." autoComplete="off"
          onFocus={() => setOpen(true)}
          value={query} onChange={event => search(event.currentTarget.value, null)}
          onKeyDown={event => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing || !results.length) return
            choose(scenes.indexOf(results[0]))
            setOpen(false)
            setTag(null)
            event.currentTarget.blur()
          }} />
        {open && (tag || query.trim()) && (
          <div className="finder-results" role="group" aria-label="Matching projects">
            {results.length === 0 && <span role="status">No projects found</span>}
            {results.map(scene => (
              <button key={scene.id} type="button" aria-label={'Show ' + scene.title}
                onClick={() => { choose(scenes.indexOf(scene)); setOpen(false); setTag(null) }}>
                {scene.title} <span aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
