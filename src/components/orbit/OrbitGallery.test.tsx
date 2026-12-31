import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { motionValue } from 'framer-motion'
import { afterEach, expect, it, vi } from 'vitest'
import { OrbitGallery } from './OrbitGallery'
import { scenes } from './projects'

const engine = vi.hoisted(() => ({ focus: vi.fn(), pause: vi.fn(), dispose: vi.fn() }))
vi.mock('./ring', () => ({
  createRing: (...args: Parameters<typeof import('./ring').createRing>) => {
    args[5]()
    return engine
  },
}))
vi.mock('framer-motion', async importOriginal => ({
  ...await importOriginal<typeof import('framer-motion')>(),
  useInView: () => true,
}))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.clearAllMocks()
  history.replaceState(null, '', '/')
})

it('keeps the project preview and title together when switching reduced-motion cards', () => {
  const props = {
    position: motionValue(0), arrival: motionValue(1), departure: motionValue(0),
    choose: vi.fn(), reduced: true, paused: false,
  }
  const { rerender } = render(<OrbitGallery {...props} index={0} film={false} />)
  scenes.forEach((scene, index) => {
    const film = scene.id === 'skyfall'
    rerender(<OrbitGallery {...props} index={index} film={film} />)
    const card = screen.getByRole('button', { name: (film ? 'Play ' : 'Open ') + scene.title })
    expect(card).toHaveTextContent(scene.title)
    expect(card.querySelector('img')).toHaveAttribute('src', scene.image)
  })
})

it('cancels with Escape and reverses only the selected pane after closing its detail', async () => {
  vi.stubGlobal('WebGL2RenderingContext', class {})
  vi.stubGlobal('ResizeObserver', class {})
  const props = {
    index: 2, position: motionValue(2), arrival: motionValue(1), departure: motionValue(0),
    choose: vi.fn(), onOpen: vi.fn(), reduced: false, film: false,
  }
  const { container, rerender } = render(<OrbitGallery {...props} paused={false} />)
  const gallery = container.querySelector('.orbit')
  await waitFor(() => expect(gallery).toHaveAttribute('data-ready', 'true'))
  const view = screen.getByRole('button', { name: 'View project' })
  fireEvent.click(view)
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(gallery).toHaveAttribute('data-opening', 'false')
  expect(engine.focus).toHaveBeenLastCalledWith(2, 0)
  expect(props.onOpen).not.toHaveBeenCalled()
  fireEvent.click(view)
  fireEvent.click(view)
  await waitFor(() => expect(props.onOpen).toHaveBeenCalledOnce(), { timeout: 2500 })
  expect(engine.focus).toHaveBeenLastCalledWith(2, 1)
  rerender(<OrbitGallery {...props} paused />)
  expect(engine.pause).toHaveBeenLastCalledWith(true)
  rerender(<OrbitGallery {...props} paused={false} />)
  expect(engine.pause).toHaveBeenLastCalledWith(false)
  expect(gallery).toHaveAttribute('data-opening', 'true')
  await waitFor(() => expect(gallery).toHaveAttribute('data-opening', 'false'), { timeout: 2500 })
  expect(engine.focus).toHaveBeenLastCalledWith(2, 0)
})

it('keeps the correct full-size preview while scroll restoration catches up on a cold return', () => {
  vi.stubGlobal('WebGL2RenderingContext', class {})
  vi.stubGlobal('ResizeObserver', class {})
  history.replaceState(null, '', '/#work-star-card')
  vi.spyOn(document, 'referrer', 'get').mockReturnValue(location.origin + '/star-card/')
  const { container } = render(<OrbitGallery index={1} position={motionValue(1)} arrival={motionValue(1)}
    departure={motionValue(0)} choose={vi.fn()} reduced={false} film={false} paused={false} />)
  expect(container.querySelector('.orbit')).toHaveAttribute('data-opening', 'true')
  expect(container.querySelector('.orbit-still img')).toHaveAttribute('src', scenes[0].image)
})
