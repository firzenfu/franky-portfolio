import { afterEach, expect, it, vi } from 'vitest'
import { fillDistance, returnsFromProject } from './flight'
import { scenes } from './projects'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  history.replaceState(null, '', '/')
})

it.each([390 / 844, 1, 16 / 9, 32 / 9])('fills a viewport of aspect %f without exposing the glass edges', aspect => {
  const width = 7 * Math.min(.46 * aspect, .84)
  for (const { preview } of scenes) {
    const height = fillDistance(width, aspect, preview.fit) * 2 / 3
    expect(height).toBeLessThan(width * preview.fit / 1.55)
    expect(height * aspect).toBeLessThan(width)
  }
})

it('only reverses matching returns, not ordinary deep links, reloads or unrelated history', () => {
  const { id, href } = scenes[0]
  const navigation = { type: 'navigate' }
  vi.stubGlobal('performance', { getEntriesByType: () => [navigation] })
  const referrer = vi.spyOn(document, 'referrer', 'get')
  history.replaceState(null, '', '/#work-' + id)
  expect(returnsFromProject(id, href)).toBe(false)
  referrer.mockReturnValue('https://other.example' + href)
  expect(returnsFromProject(id, href)).toBe(false)
  referrer.mockReturnValue(location.origin + href)
  expect(returnsFromProject(id, href)).toBe(true)
  expect(returnsFromProject(scenes[1].id, scenes[1].href)).toBe(false)
  navigation.type = 'back_forward'
  expect(returnsFromProject(id, href)).toBe(false)
  history.replaceState({ astralProject: id }, '')
  expect(returnsFromProject(id, href)).toBe(true)
  navigation.type = 'reload'
  expect(returnsFromProject(id, href)).toBe(false)
})
