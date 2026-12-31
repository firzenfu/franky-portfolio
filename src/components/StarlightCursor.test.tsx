import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { StarlightCursor } from './StarlightCursor'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const mouse = { pointerType: 'mouse', clientX: 34, clientY: 48 }

it('tracks the actual WebGL hit and the current project when the mouse is still', async () => {
  const { container } = render(<>
    <section className="gallery"><div className="orbit"><canvas className="orbit-canvas" /></div></section>
    <StarlightCursor />
  </>)
  const canvas = container.querySelector('canvas')!
  const cursor = container.querySelector<HTMLElement>('.starlight-cursor')!
  fireEvent.pointerMove(canvas, mouse)
  expect(cursor).toHaveAttribute('data-mode', 'idle')
  expect(canvas).toHaveAttribute('data-starlight-pointer')
  canvas.style.cursor = 'pointer'
  container.querySelector('section')!.style.setProperty('--starlight', '#91ffea')
  await waitFor(() => expect(cursor).toHaveAttribute('data-mode', 'explore'))
  expect(cursor).toHaveStyle({ color: '#91ffea' })
  canvas.parentElement!.dataset.opening = 'true'
  await waitFor(() => expect(cursor).toHaveAttribute('data-mode', 'idle'))
  fireEvent.blur(window)
  expect(canvas).not.toHaveAttribute('data-starlight-pointer')
  expect(canvas.style.cursor).toBe('pointer')
})

it('yields to native controls, dialogs, keyboard navigation and touch', () => {
  const { container } = render(<>
    <button>Work</button><input /><video /><dialog open>Project</dialog><StarlightCursor />
  </>)
  const button = container.querySelector('button')!
  const cursor = container.querySelector('.starlight-cursor')
  for (const control of container.querySelectorAll('input, video, dialog')) {
    fireEvent.pointerMove(button, mouse)
    expect(cursor).toHaveAttribute('data-mode', 'link')
    fireEvent.pointerMove(control, mouse)
    expect(cursor).toHaveAttribute('hidden')
    expect(control).not.toHaveAttribute('data-starlight-pointer')
  }
  fireEvent.pointerMove(button, mouse)
  fireEvent.keyDown(document, { key: 'Tab' })
  expect(button).not.toHaveAttribute('data-starlight-pointer')
  fireEvent.pointerDown(button, { pointerType: 'touch' })
  expect(cursor).toHaveAttribute('hidden')
})

it('keeps the star on the hotspot and clears the trail and click burst on navigation', () => {
  const { container } = render(<><a href="/works" className="work-card-link">Work</a><StarlightCursor /></>)
  const link = container.querySelector('a')!
  const cancel = vi.fn()
  const animate = vi.fn(() => ({ cancel }))
  for (const node of container.querySelectorAll('.starlight-dust, .starlight-pulse')) {
    Object.defineProperty(node, 'animate', { value: animate })
  }
  fireEvent.pointerMove(link, mouse)
  fireEvent.pointerMove(link, { ...mouse, clientX: 62 })
  expect(animate).toHaveBeenCalledOnce()
  expect(container.querySelector('.starlight-tip')).toHaveStyle({ transform: 'translate3d(62px,48px,0)' })
  fireEvent.pointerDown(link, { ...mouse, clientX: 62, button: 0 })
  expect(animate.mock.calls.length).toBeGreaterThan(2)
  window.dispatchEvent(new Event('pagehide'))
  expect(cancel).toHaveBeenCalledTimes(animate.mock.calls.length)
  expect(link).not.toHaveAttribute('data-starlight-pointer')
})

it('leaves the pointer untouched when reduced motion is requested', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  const { container } = render(<><a href="/works">Work</a><StarlightCursor /></>)
  fireEvent.pointerMove(container.querySelector('a')!, mouse)
  expect(container.querySelector('[data-starlight-pointer], .starlight-cursor')).toBeNull()
})
