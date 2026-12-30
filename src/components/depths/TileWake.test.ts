// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { TileWake } from './TileWake'

const dt = 1 / 60
const y = -.05 / 2

// The tile directly beneath the star has the same position in every grid.
function atStar(wake: TileWake) {
  const i = wake.centers.findIndex((x, i) =>
    i % 2 === 0 && x === 0 && Math.abs(wake.centers[i + 1] - y) < 1e-6)
  expect(i).toBeGreaterThanOrEqual(0)
  return wake.motion.slice(i * 2, i * 2 + 4)
}

describe('My Work pointer wake', () => {
  it('sweeps all the way across a skipped frame, in the direction of travel', () => {
    const wake = new TileWake(43, 23, 2)
    wake.stroke(-.35, y, dt)
    wake.advance(dt)
    expect(atStar(wake)[0]).toBe(0)
    wake.stroke(.35, y, dt)
    wake.advance(dt)
    expect(atStar(wake)[0]).toBeGreaterThan(0)
    wake.stroke(-.35, y, dt)
    wake.advance(dt)
    expect(atStar(wake)[0]).toBeLessThan(0)
  })

  it('leans farther on a fast pass and rebounds even if the pointer stays put', () => {
    const pass = (distance: number) => {
      const wake = new TileWake(43, 23, 2)
      wake.stroke(-distance, y, dt)
      wake.advance(2)
      wake.stroke(0, y, dt)
      wake.advance(.1)
      return wake
    }
    const fast = pass(.1)
    expect(atStar(fast)[0]).toBeGreaterThan(atStar(pass(.002))[0])
    for (let i = 0; i < 30; i++) {
      fast.stroke(0, y, dt)
      fast.advance(dt)
    }
    const [lean, , echo] = atStar(fast)
    expect(echo).toBeGreaterThan(lean)
    fast.advance(1.2)
    expect(fast.motion.every(v => v === 0)).toBe(true)
    expect(fast.advance(dt)).toBe(false)
  })

  it('leaves the wake in place without connecting opposite edges on re-entry', () => {
    const wake = new TileWake(43, 23, 2)
    wake.stroke(-.35, y, dt)
    wake.leave()
    wake.stroke(.35, y, dt)
    wake.advance(dt)
    expect(wake.motion.some(v => v !== 0)).toBe(true)
    expect(atStar(wake).every(v => v === 0)).toBe(true)
    wake.clear()
    expect(wake.motion.every(v => v === 0)).toBe(true)
    expect(wake.advance(dt)).toBe(false)
  })
})
