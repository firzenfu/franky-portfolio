import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { buildMailtoUrl, navigateToMailto } from './lib/mailto'

vi.mock('./lib/mailto', async () => {
  const actual = await vi.importActual<typeof import('./lib/mailto')>('./lib/mailto')
  return {
    ...actual,
    buildMailtoUrl: vi.fn(actual.buildMailtoUrl),
    navigateToMailto: vi.fn(),
  }
})

class ObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// jsdom exposes the open property but does not yet implement modal methods.
beforeAll(() => {
  const dialog = HTMLDialogElement.prototype
  if (typeof dialog.showModal === 'function') return
  dialog.showModal = function () { this.open = true }
  dialog.close = function () { this.open = false }
  return () => {
    Reflect.deleteProperty(dialog, 'showModal')
    Reflect.deleteProperty(dialog, 'close')
  }
})

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', ObserverStub)
  vi.stubGlobal('ResizeObserver', ObserverStub)
  window.history.replaceState({}, '', '/')
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.clearAllMocks()
  vi.restoreAllMocks()
  localStorage.removeItem('franky-portfolio:background-music-muted')
})

describe('portfolio shell', () => {
  it('opens on the portrait and keeps the orbital biography, portfolio and moonlit card on the public route', () => {
    const { container } = render(<App />)
    expect([...container.querySelectorAll('main > section')].map(section => section.id)).toEqual([
      'top', 'about', 'work', 'contact', 'card',
    ])
    expect(container.querySelector('#top .astral-art img')).toHaveAttribute('fetchpriority', 'high')
    expect(container.querySelector('#top canvas')).toBeInTheDocument()
    expect(container.querySelector('#about [data-crystal]')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Astral Atelier home' })).toHaveAttribute('href', '#top')
    expect(container.querySelector('a[href^="/2d"]')).toBeNull()
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', '#about')
    expect(screen.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '#work')
    const card = within(screen.getByRole('region', { name: 'Every idea begins with a spark.' }))
    expect(container.querySelector('#card img')).toHaveAttribute('src', '/images/atelier-moonlit-pair.jpg')
    expect(card.getByRole('link', { name: 'Back to top' })).toHaveAttribute('href', '#home')
    expect(document.getElementById('home')).toBeInTheDocument()
    expect(card.getByRole('link', { name: 'Email' })).toHaveAttribute('href', 'mailto:firzenfu@gmail.com')
    expect(card.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/firzenfu')
  })

  it('links back from 2D to the public opening unless the local paired preview is running', () => {
    window.history.replaceState({}, '', '/2d')
    const { unmount } = render(<App />)
    expect(screen.getByRole('link', { name: 'Open the 3D portfolio' })).toHaveAttribute('href', '/')
    unmount()
    vi.stubEnv('VITE_ATELIER_3D', 'http://127.0.0.1:4199')
    render(<App />)
    expect(screen.getByRole('link', { name: 'Open the 3D portfolio' })).toHaveAttribute('href', 'http://127.0.0.1:4199/')
  })

  it('mounts one accessible background music control', () => {
    const { container } = render(<App />)

    expect(screen.getByRole('button', { name: 'Play background music' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ctrl K — Open command menu/ })).toBeInTheDocument()
    expect(container.querySelectorAll('audio[src="/audio/title-arcana-ver2.mp3"]')).toHaveLength(1)
  })

  it('connects the intro and chapter links to the corresponding sections', () => {
    window.history.replaceState({}, '', '/2d')
    const { container } = render(<App />)

    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', '#about')
    expect(screen.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '#work')
    expect(screen.getByRole('link', { name: 'Explore work' })).toHaveAttribute('href', '#work')
    expect(screen.getByRole('link', { name: 'Selected works' })).toHaveAttribute('href', '/works')
    expect(screen.getByRole('link', { name: 'Skills & experience' })).toHaveAttribute('href', '#skills')
    expect(screen.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '#contact')
    expect(screen.getByRole('link', { name: 'Franky Fu' })).toHaveAttribute('href', '#top')
    expect([...container.querySelectorAll('main > section')].map(section => section.id)).toEqual([
      'top', 'work', 'about', 'contact',
    ])
    const chapters = screen.getByRole('navigation', { name: 'Chapters' })
    expect(screen.getByRole('link', { name: 'Go to Home' })).toHaveAttribute('aria-current', 'location')
    expect([...chapters.querySelectorAll('a')].map(link => link.hash)).toEqual(['#top', '#work', '#about', '#contact'])

    expect(container.querySelector('#about #skills')).toBeInTheDocument()
  })

  it('states Franky’s role without decorative numbering in the introduction', () => {
    window.history.replaceState({}, '', '/2d')
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Astral Atelier', level: 1 })).toBeInTheDocument()
    expect(screen.getByText(/Software Developer/, { selector: '.hero-copy p' })).toHaveTextContent('Software Developer / Edmonton')
    expect(screen.getByRole('region', { name: 'Astral Atelier' })).not.toHaveTextContent(/\d+ \/|scroll to explore/i)
  })

  it('balances the two hero lines for narrow viewports', () => {
    window.history.replaceState({}, '', '/2d')
    const { container } = render(<App />)
    const lines = [...container.querySelectorAll('.hero-copy h1 span')]

    expect(lines.map((line) => line.textContent)).toEqual(['Astral', 'Atelier'])
  })

  it('uses local, responsive artwork without loading the old video at the top', () => {
    window.history.replaceState({}, '', '/2d')
    const { container } = render(<App />)
    const hero = container.querySelector('#top')
    expect(hero?.querySelector('video')).toBeNull()
    expect(hero?.querySelector('picture img')).toHaveAttribute('src', '/images/astral-atelier.webp')
    expect(hero?.querySelector('picture img')).toHaveAttribute('fetchpriority', 'high')
    expect(hero?.querySelector('source')).toHaveAttribute('srcset', '/images/astral-atelier-portrait.webp')
    expect(hero?.querySelector('canvas')).toBeInTheDocument()
    for (const scene of ['lunar', 'about', 'contact']) {
      expect(container.querySelector(`img[src="/images/atelier-${scene}.webp"]`)).toHaveAttribute('loading', 'lazy')
    }
  })

  it('keeps the opening illustration and skips the pointer trail with reduced motion', () => {
    window.history.replaceState({}, '', '/2d')
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    const { container } = render(<App />)
    expect(container.querySelector('#top picture img')).toBeInTheDocument()
    expect(container.querySelector('#top canvas')).toBeNull()
  })

  it('shows one selected project and links its other four stars to the matching scenes', async () => {
    const user = userEvent.setup()
    render(<App />)
    const gallery = within(screen.getByRole('region', { name: 'Selected works' }))
    const stars = within(gallery.getByRole('navigation', { name: 'Other projects' }))
    expect(gallery.getByRole('heading')).toHaveTextContent('Lunar Veil')
    expect(gallery.getByRole('link', { name: 'View project' })).toHaveAttribute('href', '/star-card/')
    expect(stars.getAllByRole('button')).toHaveLength(4)
    for (const [title, slug] of [
      ['Monica Everett', 'monica-everett'],
      ['Bikes R Us', 'bikes-r-us'],
      ['Job Board', 'job-board'],
      ['Lunar Veil', 'star-card'],
      ['AI Support', 'ai-support-assistant'],
    ]) {
      await user.click(stars.getByRole('button', { name: title }))
      expect(gallery.getByRole('heading')).toHaveTextContent(title)
      expect(stars.queryByRole('button', { name: title })).not.toBeInTheDocument()
      expect(window.location.hash).toBe('#work-' + slug)
      expect(document.getElementById('work-' + slug)).toBeInTheDocument()
    }
    expect(gallery.getByRole('link', { name: 'View project' })).toHaveAttribute('href', '/projects/ai-support-assistant')
  })

  it('keeps the visible card and URL in sync after choosing a filter result or searching by alias', async () => {
    const user = userEvent.setup()
    render(<App />)
    const gallery = within(screen.getByRole('region', { name: 'Selected works' }))
    await user.click(gallery.getByRole('button', { name: 'Data' }))
    expect(gallery.getByRole('heading')).toHaveTextContent('Bikes R Us')
    await user.click(gallery.getByRole('button', { name: 'Show Job Board' }))
    expect(gallery.getByRole('heading')).toHaveTextContent('Job Board')
    expect(window.location.hash).toBe('#work-job-board')
    expect(gallery.queryByRole('group', { name: 'Matching projects' })).not.toBeInTheDocument()
    await user.type(gallery.getByRole('searchbox'), '月镰{Enter}')
    expect(gallery.getByRole('heading')).toHaveTextContent('Lunar Veil')
    expect(window.location.hash).toBe('#work-star-card')
    expect(gallery.getByRole('link', { name: 'View project' })).toHaveAttribute('href', '/star-card/')
  })

  it('restores the linked project and wraps both slide arrows at the ends of the gallery', async () => {
    const user = userEvent.setup()
    window.history.replaceState({}, '', '/#work-monica-everett')
    render(<App />)
    const work = screen.getByRole('region', { name: 'Selected works' })
    expect(work).toHaveTextContent('05 / 05')
    expect(within(work).getByRole('heading')).toHaveTextContent('Monica Everett')
    await user.click(within(work).getByRole('button', { name: 'Next project' }))
    expect(work).toHaveTextContent('01 / 05')
    expect(window.location.hash).toBe('#work-star-card')
    await user.click(within(work).getByRole('button', { name: 'Previous project' }))
    expect(window.location.hash).toBe('#work-monica-everett')
    expect(work).toHaveTextContent('05 / 05')
  })

  it('accepts horizontal swipes while leaving vertical scrolling and pinch gestures alone', () => {
    const { container } = render(<App />)
    const stage = container.querySelector('.gallery-stage')!
    const start = { clientX: 250, clientY: 180 }
    const swipe = (clientX: number, clientY: number, touches = [start]) => {
      fireEvent.touchStart(stage, { touches })
      fireEvent.touchEnd(stage, { changedTouches: [{ clientX, clientY }] })
    }
    swipe(180, 40)
    swipe(50, 185, [start, { clientX: 40, clientY: 180 }])
    expect(window.location.hash).toBe('')
    swipe(90, 190)
    expect(window.location.hash).toBe('#work-ai-support-assistant')
    swipe(310, 182)
    expect(window.location.hash).toBe('#work-star-card')
  })

  it('opens Bikes R Us details and returns to the same scene on dismiss', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Bikes R Us' }))
    await user.click(screen.getByRole('button', { name: 'View project' }))
    const details = within(screen.getByRole('dialog', { name: 'Bikes R Us' }))
    expect(details.getByText(/sales and returns workflows needed/i)).toBeInTheDocument()
    expect(details.getByRole('img', { name: 'Bikes R Us sales and returns interface' })).toBeInTheDocument()
    expect(details.getByRole('link', { name: /View GitHub profile/ })).toHaveAttribute('href', 'https://github.com/firzenfu')
    await user.click(details.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bikes R Us' })).toBeInTheDocument()
  })

  it('loads the film on demand and removes the player when the dialog is cancelled', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    await user.click(screen.getByRole('button', { name: 'Monica Everett' }))
    expect(container.querySelector('video')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Watch film' }))
    const dialog = screen.getByRole('dialog', { name: 'Monica Everett' })
    const film = within(dialog).getByTitle('Monica Everett cinematic anime edit')
    expect(film).toHaveAttribute('src', '/videos/monica-everett-cinematic-edit.mp4')
    expect(film).toHaveAttribute('controls')
    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    expect(dialog).not.toBeInTheDocument()
    expect(film).not.toBeInTheDocument()
  })

  it('renders the complete filterable archive at the works path', async () => {
    const user = userEvent.setup()
    window.history.replaceState({}, '', '/works')
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Built across product, AI, and motion.' })).toBeInTheDocument()
    for (const title of ['Reconciliation Lab', 'Bikes R Us', 'Job Board', 'AI Support', '月镰', 'Monica Everett']) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument()
    }
    expect(screen.getByRole('link', { name: 'View Monica Everett' })).toHaveAttribute(
      'href',
      '/videos/monica-everett-cinematic-edit.mp4',
    )
    expect(screen.getByRole('link', { name: 'Works' })).toHaveAttribute('aria-current', 'page')

    expect(screen.queryByRole('heading', { name: '术式边界' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Game' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Motion' }))
    expect(screen.getByRole('heading', { name: '月镰' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Bikes R Us' })).not.toBeInTheDocument()
  })

  it('renders the AI support case study at its project path', () => {
    window.history.replaceState({}, '', '/projects/ai-support-assistant')
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Resolve IT issues faster.' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'AI Support Assistant conversation and ticket interface' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Try live demo' })).toHaveAttribute(
      'href',
      'https://ai-support-assistant-demo.vercel.app',
    )
    expect(screen.getByRole('heading', { name: 'Follow one request.' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Try the support flow.' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to selected work' })).toHaveAttribute('href', '/#work-ai-support-assistant')
  })

  it('keeps utilities on a separate tools route with a read-only access notice', () => {
    window.history.replaceState({}, '', '/tools/')
    const { unmount } = render(<App />)
    expect(screen.getByRole('heading', { name: 'GPU Ticker' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tools' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Works' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: /Open private preview/ })).toHaveAttribute(
      'href', 'https://gpu-ticker-kakei.tiny-mint-7638.chatgpt.site',
    )
    expect(screen.getByText(/Public read-only access/)).toHaveTextContent(/management are restricted to the owner/)
    unmount()
    window.history.replaceState({}, '', '/works')
    render(<App />)
    expect(screen.queryByRole('heading', { name: 'GPU Ticker' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Tools' })).not.toBeInTheDocument()
  })

  it('opens skills and experience from About and restores the chapter hash on close', async () => {
    const user = userEvent.setup()
    render(<App />)
    const about = within(screen.getByRole('region', { name: 'Franky Fu' }))
    expect(about.getByText(/Edmonton/)).toBeInTheDocument()
    expect(about.getByText('Software Developer')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(about.getByRole('link', { name: 'Skills & experience' }))
    const skills = within(await screen.findByRole('dialog', { name: 'Skills & experience' }))
    expect(window.location.hash).toBe('#skills')
    for (const name of ['Frontend Engineering', 'Backend Systems', 'NAIT']) {
      expect(skills.getByRole('heading', { name })).toBeInTheDocument()
    }
    expect(skills.getByRole('link', { name: 'View all works' })).toHaveAttribute('href', '/works')
    expect(skills.getByRole('link', { name: 'Tools' })).toHaveAttribute('href', '/tools')
    await user.click(skills.getByRole('button', { name: 'Close' }))
    expect(window.location.hash).toBe('#about')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('offers direct email and GitHub links alongside the contact form', () => {
    render(<App />)
    const contact = within(screen.getByRole('region', { name: 'Let’s talk.' }))
    expect(contact.getByRole('form', { name: 'Contact Franky Fu' })).toBeInTheDocument()
    expect(contact.getByRole('link', { name: 'firzenfu@gmail.com' })).toHaveAttribute('href', 'mailto:firzenfu@gmail.com')
    expect(contact.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/firzenfu')
  })

  it('submits the accessible contact form through the mailto builder', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('Name'), 'Ada Wong')
    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Message'), 'A product role in Edmonton.')
    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(buildMailtoUrl).toHaveBeenCalledWith({
      name: 'Ada Wong',
      email: 'ada@example.com',
      message: 'A product role in Edmonton.',
    })
    expect(navigateToMailto).toHaveBeenCalledWith(
      'mailto:firzenfu@gmail.com?subject=Portfolio%20enquiry%20from%20Ada%20Wong&body=Name%3A%20Ada%20Wong%0AEmail%3A%20ada%40example.com%0A%0AA%20product%20role%20in%20Edmonton.',
    )
  })
})
