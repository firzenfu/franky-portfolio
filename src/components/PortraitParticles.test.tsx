import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { motionValue } from 'framer-motion'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cutEnd } from '../lib/introCut'
import { PortraitParticles } from './PortraitParticles'

vi.mock('./AtelierStardust', () => ({
  AtelierStardust: () => <canvas data-testid="fallback-dust" />,
}))

function mount({ reduced = false, webgl = true, closing = false, reveal = false } = {}) {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('WebGL2RenderingContext', class {})
  const noop = () => {}
  const draw = vi.fn()
  const dispose = vi.fn()
  const trail = new Float32Array(3)
  const gl = {
    createProgram: () => ({}), createShader: () => ({}), getProgramParameter: () => true,
    shaderSource: noop, compileShader: noop, attachShader: noop, deleteShader: noop,
    linkProgram: noop, useProgram: noop, enable: noop, blendFuncSeparate: noop,
    getUniformLocation: noop, viewport: noop, uniform4f: noop, uniform1i: noop,
    uniform3fv: (_location: unknown, wake: Float32Array) => trail.set(wake.subarray(0, 3)),
    clear: noop, drawArrays: draw, deleteProgram: dispose,
  } as unknown as WebGL2RenderingContext
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(webgl ? gl : null)

  let visible!: (value: boolean) => void
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      visible = isIntersecting => callback([{ isIntersecting }])
    }
    observe() {}
    disconnect() {}
  })
  vi.stubGlobal('ResizeObserver', class {
    constructor(private resize: () => void) {}
    observe(canvas: HTMLCanvasElement) {
      Object.defineProperties(canvas, { clientWidth: { value: 800 }, clientHeight: { value: 600 } })
      canvas.getBoundingClientRect = () => new DOMRect(0, closing ? 100 : 0, 800, 600)
      this.resize()
    }
    disconnect() {}
  })
  const progress = motionValue(0)
  const view = render(closing
    ? <PortraitParticles closing artwork={{ current: document.createElement('img') }}
        progress={reveal ? progress : undefined} reduced={reduced} />
    : <PortraitParticles artwork={{ current: document.createElement('div') }} progress={progress} reduced={reduced} />)
  return { ...view, visible, draw, dispose, trail, progress }
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('PortraitParticles', () => {
  it('maps the pointer to the closing canvas after scrolling and ignores moves outside it', () => {
    vi.stubGlobal('scrollY', 5000)
    const { visible, trail } = mount({ closing: true })
    visible(true)
    const move = (clientX: number, clientY: number) => {
      fireEvent.pointerMove(window, { isPrimary: true, clientX, clientY })
      vi.advanceTimersToNextFrame()
      return [trail[0], trail[1]]
    }
    expect(move(400, 400)).toEqual([.5, .5])
    expect(trail[2]).toBeGreaterThan(0)
    expect(move(200, 250)).toEqual([.25, .25])
    expect(move(400, 50)).toEqual([.25, .25])
  })

  it('draws during the closing reveal, responds when fully open and stops behind the GitHub portal', () => {
    const { visible, progress, draw, trail } = mount({ closing: true, reveal: true })
    visible(true)
    vi.advanceTimersByTime(100)
    expect(draw).not.toHaveBeenCalled()

    progress.set(.58)
    vi.advanceTimersToNextFrame()
    expect(draw).toHaveBeenCalledTimes(1)
    progress.set(1)
    fireEvent.pointerMove(window, { isPrimary: true, clientX: 200, clientY: 400 })
    vi.advanceTimersToNextFrame()
    expect(draw).toHaveBeenCalledTimes(2)
    expect([trail[0], trail[1]]).toEqual([.25, .5])
    expect(trail[2]).toBeGreaterThan(0)

    progress.set(0)
    vi.advanceTimersByTime(100)
    expect(draw).toHaveBeenCalledTimes(2)
  })

  it('draws a single closing frame at zero progress with reduced motion', () => {
    const { visible, draw, progress } = mount({ closing: true, reveal: true, reduced: true })
    visible(true)
    vi.advanceTimersByTime(100)
    expect(draw).toHaveBeenCalledTimes(1)
    progress.set(1)
    vi.advanceTimersByTime(100)
    expect(draw).toHaveBeenCalledTimes(1)
  })

  it('draws one static frame for reduced motion', () => {
    const { visible, draw } = mount({ reduced: true })
    visible(true)
    vi.advanceTimersByTime(100)
    expect(draw).toHaveBeenCalledTimes(1)
  })

  it('pauses the pinned portrait at the cut, resumes on reverse scroll and unsubscribes on unmount', () => {
    const { visible, draw, progress, unmount } = mount()
    visible(true)
    vi.advanceTimersToNextFrame()
    progress.set(cutEnd)
    vi.advanceTimersToNextFrame()
    progress.set(1)
    vi.advanceTimersByTime(100)
    expect(draw).toHaveBeenCalledTimes(1)

    progress.set(cutEnd - .01)
    vi.advanceTimersToNextFrame()
    expect(draw).toHaveBeenCalledTimes(2)
    unmount()
    progress.set(1)
    progress.set(0)
    vi.advanceTimersByTime(100)
    expect(draw).toHaveBeenCalledTimes(2)
  })

  it('pauses offscreen, resumes on return and stops on unmount', () => {
    const { visible, draw, dispose, unmount } = mount()
    visible(true)
    vi.advanceTimersToNextFrame()
    visible(false)
    vi.advanceTimersByTime(100)
    expect(draw).toHaveBeenCalledTimes(1)
    visible(true)
    vi.advanceTimersToNextFrame()
    vi.advanceTimersToNextFrame()
    unmount()
    vi.advanceTimersByTime(100)
    expect(draw).toHaveBeenCalledTimes(3)
    expect(dispose).toHaveBeenCalledOnce()
  })

  it('uses the existing canvas effect if WebGL2 is unavailable', () => {
    mount({ webgl: false })
    expect(screen.getByTestId('fallback-dust')).toBeInTheDocument()
  })

  it('switches to the existing canvas effect on context loss and cancels pending draws', () => {
    const { visible, container, draw, dispose } = mount()
    visible(true)
    fireEvent(container.querySelector('canvas')!, new Event('webglcontextlost'))
    vi.advanceTimersByTime(100)
    expect(screen.getByTestId('fallback-dust')).toBeInTheDocument()
    expect(draw).not.toHaveBeenCalled()
    expect(dispose).toHaveBeenCalledOnce()
  })
})
