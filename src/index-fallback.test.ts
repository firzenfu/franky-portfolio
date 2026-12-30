// @vitest-environment node

// @ts-expect-error The app build intentionally omits test-only Node declarations.
import { readFileSync } from 'node:fs'
// @ts-expect-error The app build intentionally omits test-only jsdom declarations.
import { JSDOM } from 'jsdom'
import { describe, expect, it } from 'vitest'

describe('index fallback', () => {
  it('presents the same Astral Atelier opening before React mounts', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    const document = new JSDOM(html).window.document
    const hero = document.querySelector('#top')
    expect(document.querySelector('a[href^="/2d"]')).toBeNull()
    expect(document.querySelector('link[rel="stylesheet"][href="/src/atelier.css"]')).not.toBeNull()
    expect(hero?.querySelector('h1')?.textContent).toBe('Astral Atelier')
    expect(hero?.querySelector('a[href="#work"]')?.textContent).toContain('Explore work')
    expect(hero?.querySelector('picture source[media="(max-aspect-ratio: 1/1)"]')?.getAttribute('srcset'))
      .toBe('/images/astral-atelier-portrait.webp')
    expect(hero?.querySelector('picture img[fetchpriority="high"]')?.getAttribute('src'))
      .toBe('/images/astral-atelier.webp')
  })

  it('keeps the core portfolio usable outside the noscript-only path', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    const document = new JSDOM(html).window.document
    const root = document.querySelector('#root')

    expect(root).not.toBeNull()
    expect(root?.querySelector('header nav')).not.toBeNull()
    expect(root?.querySelector('main')).not.toBeNull()

    for (const id of ['top', 'work', 'about', 'skills', 'contact']) {
      expect(root?.querySelectorAll(`#${id}`)).toHaveLength(1)
      expect(root?.querySelector(`a[href="#${id}"]`)).not.toBeNull()
    }
    expect(root?.querySelector('a[href="/works"]')).not.toBeNull()
    expect(root?.querySelector('a[href="/tools"]')).not.toBeNull()

    const elementsWithIds = (root?.querySelectorAll('[id]') ?? []) as NodeListOf<Element>
    const ids = Array.from(elementsWithIds, (element) => element.id)
    expect(new Set(ids).size).toBe(ids.length)

    const cards = root?.querySelectorAll('#work article[id^="work-"] h3') as NodeListOf<HTMLElement>
    expect(Array.from(cards, card => card.dataset.project)).toEqual([
      'Lunar Veil', 'AI Support', 'Bikes R Us', 'Job Board', 'Skyfall',
    ])

    const portal = root?.querySelector('#contact')
    expect(portal?.querySelector('h2')?.textContent).toBe('My work')
    expect(portal?.querySelector('.fallback-button')?.getAttribute('href')).toBe('https://github.com/firzenfu')
    expect(portal?.querySelector('a[href="mailto:firzenfu@gmail.com"]')).not.toBeNull()
    expect(root?.textContent).toContain('Software developer')

    const noscriptText = document.querySelector('noscript')?.textContent ?? ''
    expect(noscriptText).not.toContain('Bikes R Us')
  })

  it('keeps fallback links tactile without overriding reduced motion', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    const document = new JSDOM(html).window.document
    const css = document.querySelector('head style')?.textContent ?? ''

    expect(css).toContain('.fallback-app a:hover')
    expect(css).toContain('.fallback-app a:active')
    expect(css).toContain('.fallback-app a:focus-visible')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    expect(css).toMatch(/\.fallback-app a:hover,[\s\S]*?transform:\s*none/)
  })

  it('keeps acid fallback button text dark on hover and active', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    const document = new JSDOM(html).window.document
    const css = document.querySelector('head style')?.textContent ?? ''
    const hoverRule = css.match(/\.fallback-button:hover\s*\{([^}]*)\}/)?.[1] ?? ''
    const activeRule = css.match(/\.fallback-button:active\s*\{([^}]*)\}/)?.[1] ?? ''

    expect(hoverRule).toMatch(/^\s*color:\s*#0d0f10;/m)
    expect(hoverRule).not.toMatch(/^\s*color:\s*#f2f1eb;/m)
    expect(activeRule).toMatch(/^\s*color:\s*#0d0f10;/m)
  })
})
