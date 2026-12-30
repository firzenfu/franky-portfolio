import { describe, expect, it } from 'vitest'
import { cutEnd, cutHeight, cutPath, cutTilt } from './introCut'

describe('diagonal scene transitions', () => {
  it('reveals the closing artwork below the same moving edge that hides the opening portrait', () => {
    for (const p of [0, .32, .58, .75, 1]) {
      const above = cutPath(p, 'above')
      const below = cutPath(p, 'below')
      expect(above).toMatch(/^polygon\(0 0, 100% 0, /)
      expect(below).toMatch(/^polygon\(0 100%, 100% 100%, /)
      expect(below.split(', ').slice(2)).toEqual(above.split(', ').slice(2))
    }
  })

  it('starts with the whole portrait visible and clears both corners before painting stops', () => {
    expect(cutHeight(0) - cutTilt).toBeGreaterThan(1)
    expect(cutHeight(cutEnd) + cutTilt).toBeLessThan(0)
    expect(cutHeight(1)).toBe(cutHeight(cutEnd))
  })

  it('uncovers the right side first, then sweeps continuously up past the star', () => {
    const middle = cutHeight(.58)
    expect(middle + cutTilt).toBeCloseTo(.6, 1)
    expect(middle - cutTilt).toBeCloseTo(.31, 1)
    for (let i = 1; i <= 100; i++) {
      const step = cutHeight((i - 1) / 100) - cutHeight(i / 100)
      expect(step).toBeGreaterThanOrEqual(0)
      expect(step).toBeLessThan(.03)
    }
  })
})
