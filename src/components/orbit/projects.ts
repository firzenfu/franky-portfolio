import { workItems } from '../../data/works'

export const categories = ['WebGL', 'AI', 'Product', 'Data', 'Motion'] as const
export type Category = typeof categories[number]

// The same identifiers drive deep links, artwork and the accessible controls.
const exhibits = [
  { id: 'star-card', art: 'lunar', title: 'Lunar Veil', subtitle: 'Interactive holographic card', color: '#8adfff', tags: ['WebGL', 'Motion'] },
  { id: 'ai-support-assistant', art: 'ai', subtitle: 'Intelligent IT help desk', color: '#91ffea', tags: ['AI', 'Product'] },
  { id: 'bikes-r-us', art: 'bikes', color: '#ffba78', tags: ['Product', 'Data'] },
  { id: 'job-board', art: 'job', color: '#ebadff', tags: ['Product', 'Data'] },
  { id: 'monica-everett', art: 'monica', color: '#ffcf92', tags: ['Motion'] },
] satisfies {id: string; art: string; color: string; tags: Category[]; title?: string; subtitle?: string}[]

export const scenes = exhibits.map(scene => {
  const item = workItems.find(work => work.id === scene.id)!
  return { ...item, ...scene, tags: scene.tags as Category[], alias: item.title }
})

export const artSource = (art: string) => '/images/atelier-' + art + '.webp'

export function findProjects(query: string, tag: Category | null) {
  const words = query.trim().toLowerCase().split(/\s+/)
  return scenes.filter(scene => {
    if (tag && !scene.tags.includes(tag)) return false
    const copy = [scene.title, scene.alias, scene.subtitle, scene.summary, ...scene.tags, ...scene.tools].join(' ').toLowerCase()
    return words.every(word => copy.includes(word))
  })
}
