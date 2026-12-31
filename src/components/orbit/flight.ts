// The ring camera sees two thirds of its distance in world units. Leave the
// bevel and the blank strips above and below wide captures outside the frame.
export function fillDistance(cardWidth: number, aspect: number, fit: number) {
  return 1.5 * cardWidth / (Math.max(aspect, 1.55 / fit) * 1.1)
}

// An ordinary deep link should show a settled carousel. Only fly back from
// a matching project document or a history entry we marked on the way out.
export function returnsFromProject(id: string, href: string) {
  if (location.hash !== '#work-' + id) return false
  const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined
  if (nav?.type === 'reload') return false
  if (nav?.type === 'back_forward') return history.state?.astralProject === id
  if (!document.referrer) return false
  const from = new URL(document.referrer)
  return from.origin === location.origin && from.pathname.replace(/\/$/, '') === href.replace(/\/$/, '')
}
