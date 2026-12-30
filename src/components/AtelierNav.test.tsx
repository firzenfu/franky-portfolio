import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AtelierNav } from './AtelierNav'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('immersive navigation', () => {
  it('cycles a single digit only on the hovered link and restores it on leave', () => {
    vi.useFakeTimers()
    render(<AtelierNav immersive />)
    const work = screen.getByRole('link', { name: 'Work' })
    const about = screen.getByRole('link', { name: 'About' })
    const random = vi.spyOn(Math, 'random').mockReturnValue(.5)
    fireEvent.pointerEnter(work, { pointerType: 'mouse' })
    expect(work).toHaveTextContent('Wo5k')
    expect(work).toHaveAccessibleName('Work')
    expect(work).toHaveAttribute('href', '#work')
    expect(about).toHaveTextContent('About')
    random.mockReturnValue(.8)
    act(() => vi.advanceTimersByTime(120))
    expect(work).toHaveTextContent('Wor8')
    fireEvent.pointerLeave(work)
    expect(work).toHaveTextContent('Work')
    fireEvent.pointerEnter(about, { pointerType: 'mouse' })
    expect(about).toHaveTextContent('Abou8')
    fireEvent.pointerCancel(about)
    act(() => vi.advanceTimersByTime(250))
    expect(about).toHaveTextContent('About')
  })

  it('follows keyboard focus without changing link names', async () => {
    const user = userEvent.setup()
    render(<AtelierNav immersive />)
    const work = screen.getByRole('link', { name: 'Work' })
    const about = screen.getByRole('link', { name: 'About' })
    // jsdom does not infer :focus-visible from simulated Tab input.
    for (const link of [work, about]) {
      const matches = link.matches.bind(link)
      vi.spyOn(link, 'matches').mockImplementation(selector => selector === ':focus-visible' || matches(selector))
    }
    await user.tab()
    await user.tab()
    expect(work).toHaveFocus()
    expect(work).toHaveAccessibleName('Work')
    expect(work).toHaveTextContent(/\d/)
    await user.tab()
    expect(work).toHaveTextContent('Work')
    expect(about).toHaveAccessibleName('About')
    expect(about).toHaveTextContent(/\d/)
  })

  it('keeps labels still for touch input and reduced motion', () => {
    const { unmount } = render(<AtelierNav immersive />)
    const work = screen.getByRole('link', { name: 'Work' })
    fireEvent.pointerEnter(work, { pointerType: 'touch' })
    expect(work).toHaveTextContent('Work')
    unmount()
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    render(<AtelierNav immersive />)
    const about = screen.getByRole('link', { name: 'About' })
    fireEvent.pointerEnter(about, { pointerType: 'mouse' })
    expect(about).toHaveTextContent('About')
  })
})
