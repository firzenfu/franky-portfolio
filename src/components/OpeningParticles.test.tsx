import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { motionValue } from 'framer-motion'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { OpeningParticles } from './OpeningParticles'

vi.mock('./AtelierStardust', () => ({
  AtelierStardust: () => <canvas data-testid="fallback-dust" />,
}))

function mount({ reduced = false, webgl = true } = {}) {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('WebGL2RenderingContext', class {})
  const noop = () => {}
  const draw = vi.fn()
  const dispose = vi.fn()
  const gl = {
    createProgram: () => ({}), createShader: () => ({}), getProgramParameter: () => true,
    shaderSource: noop, compileShader: noop, attachShader: noop, deleteShader: noop,
    linkProgram: noop, useProgram: noop, enable: noop, blendFuncSeparate: noop,
    getUniformLocation: noop, viewport: noop, uniform4f: noop, uniform3fv: noop,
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
      canvas.getBoundingClientRect = () => new DOMRect(0, 0, 800, 600)
      this.resize()
    }
    disconnect() {}
  })
  const artwork = { current: document.createElement('div') }
  const view = render(<OpeningParticles artwork={artwork} progress={motionValue(0)} reduced={reduced} />)
  return { ...view, visible, draw, dispose }
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('OpeningParticles', () => {
  it('draws one static frame for reduced motion', () => {
    const { visible, draw } = mount({ reduced: true })
    visible(true)
    vi.advanceTimersByTime(100)
    expect(draw).toHaveBeenCalledTimes(1)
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
