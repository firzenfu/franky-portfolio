// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { assembly, submerged, waterline } from './dive'

describe('gallery descent', () => {
  it('keeps both resting frames clear of the waterline', () => {
    expect(waterline(0)).toMatchObject({ clip: 'inset(100% 0 0 0)', crest: '' })
    expect(assembly(0)).toBe(0)
    expect(waterline(submerged)).toMatchObject({ clip: 'none', crest: '', offset: '0%' })
    expect(waterline(1)).toEqual(waterline(submerged))
    expect(assembly(1)).toBe(1)
  })

  it('raises the surface and assembles the tiles in the same positions on reverse', () => {
    const down = Array.from({ length: 101 }, (_, i) => ({
      surface: waterline(i / 100), tiles: assembly(i / 100),
    }))
    for (let i = 99; i >= 0; i--) {
      expect(waterline(i / 100)).toEqual(down[i].surface)
      expect(parseFloat(down[i].surface.offset)).toBeGreaterThanOrEqual(parseFloat(down[i + 1].surface.offset))
      expect(assembly(i / 100)).toBeLessThanOrEqual(down[i + 1].tiles)
    }
    expect(down[45].tiles).toBeGreaterThan(0)
    expect(down[45].tiles).toBeLessThan(1)
    expect(down[45].surface.clip).toContain('polygon(')
  })

  it('covers the last card before pausing its renderer', () => {
    const ys = waterline(submerged - .001).crest.slice(1).split(' ').map(Number).filter((_, i) => i % 2)
    expect(ys.length).toBeGreaterThan(1)
    expect(Math.max(...ys)).toBeLessThan(0)
  })
})
