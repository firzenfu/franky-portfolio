import { workItems } from '../../data/works'

export const categories = ['WebGL', 'AI', 'Product', 'Data', 'Motion'] as const
export type Category = typeof categories[number]

// Source rectangle in screenshot pixels, measured from the top left. Fit
// wide interfaces inside the glass without cropping either side of the UI.
function frame(width: number, height: number, x = 0, y = 0, w = width, h = height - y) {
  return { x: x / width, y: y / height, w: w / width, h: h / height, fit: 1.55 * h / w }
}

// The same identifiers drive deep links, artwork and the accessible controls.
const exhibits = [
  { id: 'star-card', art: 'lunar', title: 'Lunar Veil', subtitle: 'Interactive holographic card', color: '#8adfff',
    tags: ['WebGL', 'Motion'], preview: frame(1440, 1000, 228, 150, 868, 560) },
  { id: 'ai-support-assistant', art: 'ai', subtitle: 'Intelligent IT help desk', color: '#91ffea',
    tags: ['AI', 'Product'], preview: frame(1280, 720) },
  { id: 'bikes-r-us', art: 'bikes', color: '#ffba78', tags: ['Product', 'Data'], preview: frame(1907, 1000, 0, 92) },
  { id: 'job-board', art: 'job', color: '#ebadff', tags: ['Product', 'Data'], preview: frame(1887, 906) },
  { id: 'skyfall', art: 'skyfall', color: '#ffcf92', tags: ['Motion'], preview: frame(1280, 720, 82, 0, 1116) },
] satisfies {id: string; art: string; color: string; tags: Category[]; title?: string; subtitle?: string; preview: ReturnType<typeof frame>}[]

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
