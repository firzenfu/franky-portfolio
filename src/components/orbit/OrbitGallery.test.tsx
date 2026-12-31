import { cleanup, render, screen } from '@testing-library/react'
import { motionValue } from 'framer-motion'
import { afterEach, expect, it, vi } from 'vitest'
import { OrbitGallery } from './OrbitGallery'
import { scenes } from './projects'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('keeps the project preview and title together when switching reduced-motion cards', () => {
  vi.stubGlobal('IntersectionObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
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
