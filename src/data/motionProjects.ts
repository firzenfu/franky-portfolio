export type MotionProject = {
  id: string
  title: string
  subtitle: string
  kicker: string
  brief: string
  craft: string
  disciplines: string[]
  year: string
  video: string
  poster: string
  posterAlt: string
  videoTitle: string
  duration: number
}

export const skyfallProject: MotionProject = {
  id: 'skyfall',
  title: 'Skyfall',
  subtitle: 'Fantasy short film',
  kicker: 'Motion direction / 00:12 / 2026',
  brief: 'A figure drops through a vaulted ruin and lands in front of a startled traveler.',
  craft: 'Wide shots trace the fall through the arches. A cut to ground level follows the stranger from her landing to the first glimpse of her face.',
  disciplines: ['AI Direction', 'Editing', 'Sound Design', 'Visual Storytelling'],
  year: '2026',
  video: '/videos/skyfall.mp4',
  poster: '/images/skyfall-poster.jpg',
  posterAlt: 'Silver-haired woman with feline ears standing among sunlit ruins',
  videoTitle: 'Skyfall fantasy short film',
  duration: 12.03,
}
