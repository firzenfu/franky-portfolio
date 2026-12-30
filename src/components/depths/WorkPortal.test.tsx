import { createRef } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { motionValue } from 'framer-motion'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WorkPortal } from './WorkPortal'

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('WorkPortal', () => {
  it('enables the link between the two cuts, including on the way back', async () => {
    const descent = motionValue(0)
    const progress = motionValue(0)
    const travel = createRef<HTMLDivElement>()
    render(<WorkPortal descent={descent} exit={{ travel, progress }} />)
    const link = screen.getByRole('link', { name: 'Explore my work on GitHub' })
    const input = (value: string) => waitFor(() => expect(link.style.pointerEvents).toBe(value))
    await input('none')
    descent.set(1)
    await input('auto')
    progress.set(.8)
    await input('none')
    progress.set(0)
    await input('auto')
    descent.set(.32)
    await input('none')
  })

  it('does not mask the portal behind the gallery when motion is reduced', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    const { container } = render(<WorkPortal descent={motionValue(0)} />)
    expect(container.querySelector('.depths-surface')).toBeNull()
    expect(container.querySelector('.depths-water')).toHaveStyle({ clipPath: 'none' })
    expect(screen.getByRole('link').style.pointerEvents).toBe('auto')
  })

  it('updates the sticky inset for a resized panel without measuring on every scroll', () => {
    let resize!: () => void
    const disconnect = vi.fn()
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) { resize = callback }
      observe() {}
      disconnect = disconnect
    })
    const travel = createRef<HTMLDivElement>()
    const progress = motionValue(0)
    const { container, rerender } = render(<WorkPortal exit={{ travel, progress }} />)
    const panel = container.querySelector<HTMLElement>('.depths-panel')!
    const bounds = vi.spyOn(panel, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 390, 974.5))
    resize()
    expect(panel.style.getPropertyValue('--panel-height')).toBe('974.5px')
    progress.set(.38)
    progress.set(.72)
    expect(bounds).toHaveBeenCalledTimes(1)
    bounds.mockReturnValue(new DOMRect(0, 0, 390, 1070))
    resize()
    expect(panel.style.getPropertyValue('--panel-height')).toBe('1070px')
    rerender(<WorkPortal exit={{ travel }} />)
    expect(disconnect).toHaveBeenCalled()
    expect(panel.style.getPropertyValue('--panel-height')).toBe('')
  })

  it('keeps a single usable GitHub link and the supplied artwork without WebGL', () => {
    const { container } = render(<WorkPortal />)
    const link = screen.getByRole('link', { name: 'Explore my work on GitHub' })
    expect(link).toHaveAttribute('href', 'https://github.com/firzenfu')
    expect(link.querySelector('img')).toHaveAttribute('src', '/images/atelier-orbits.png')
    expect(container.querySelector('[data-ready="false"]')).toBeInTheDocument()
    expect(container.querySelector('form')).toBeNull()
    expect(container.querySelector('.depths-travel')).toBeNull()
  })
})
