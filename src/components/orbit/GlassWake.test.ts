// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { GlassWake } from './GlassWake'

const dt = 1 / 60

// A wave can have a flat centre. Check both slopes across its whole width.
function activeColumns(wake: GlassWake) {
  const columns = new Set<number>()
  wake.slopes.forEach((value, i) => {
    if (value !== 128) columns.add(Math.floor(i / 2) % wake.width)
  })
  return columns
}

describe('glass card ripples', () => {
  it('draws a continuous, local wake even when a fast pass skips the centre', () => {
    const wake = new GlassWake()
    wake.stroke(.2, .5)
    wake.stroke(.8, .5)
    expect(wake.advance(dt)).toBe(true)
    const columns = activeColumns(wake)
    for (let x = Math.ceil(.2 * wake.width); x < .8 * wake.width; x++) {
      expect(columns.has(x)).toBe(true)
    }
    expect(columns.has(1)).toBe(false)
    expect(columns.has(wake.width - 2)).toBe(false)
  })

  it('keeps both ripples without drawing a bridge on re-entry', () => {
    const wake = new GlassWake()
    wake.stroke(.15, .5)
    wake.stroke(.25, .5)
    wake.advance(dt)
    wake.leave()
    wake.stroke(.75, .5)
    wake.stroke(.85, .5)
    wake.advance(dt)
    const columns = activeColumns(wake)
    expect(columns.has(Math.round(.2 * wake.width))).toBe(true)
    expect(columns.has(Math.round(.8 * wake.width))).toBe(true)
    expect(columns.has(Math.round(.5 * wake.width))).toBe(false)
    wake.clear()
    expect(wake.slopes.every(v => v === 128)).toBe(true)
    expect(wake.advance(dt)).toBe(false)
  })

  it('spreads after release and uploads the neutral frame before going idle', () => {
    const wake = new GlassWake()
    expect(wake.advance(dt)).toBe(false)
    wake.stroke(.45, .5)
    wake.stroke(.55, .5)
    wake.advance(dt)
    wake.leave()
    const widths = [activeColumns(wake).size]
    for (let i = 0; i < 120 && wake.advance(dt); i++) {
      widths.push(activeColumns(wake).size)
    }
    expect(Math.max(...widths)).toBeGreaterThan(widths[0])
    expect(widths.at(-1)).toBe(0)
    expect(wake.advance(dt)).toBe(false)
  })
})
