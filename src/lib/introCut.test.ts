import { describe, expect, it } from 'vitest'
import { cutEnd, cutHeight, cutTilt } from './introCut'

describe('portrait to About reveal', () => {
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
