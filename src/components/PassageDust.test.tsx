import { cleanup, render } from '@testing-library/react'
import { motionValue } from 'framer-motion'
import { afterEach, expect, it } from 'vitest'
import { PassageDust } from './PassageDust'

afterEach(cleanup)

it('retraces the same text fragments when the visitor scrolls back to About', () => {
  const progress = motionValue(0)
  const { container } = render(
    <div>
      <h2>Astral Atelier</h2>
      <div className="astral-bio"><p>Software Developer</p><a href="#skills">Skills</a></div>
      <PassageDust progress={progress} />
    </div>
  )
  const title = container.querySelector('h2')!
  const filter = container.querySelector('filter')!
  expect(title.style.filter).toBe('')
  progress.set(.5)
  const halfway = filter.innerHTML
  expect(title.style.filter).toContain(filter.id)
  expect(container.querySelector('p')!.style.filter).toBe(title.style.filter)
  expect(container.querySelector('a')!.style.filter).toBe('')
  progress.set(.69)
  expect(filter.innerHTML).not.toBe(halfway)
  progress.set(1)
  expect(title.style.filter).toBe('opacity(0)')
  progress.set(.5)
  expect(filter.innerHTML).toBe(halfway)
  progress.set(0)
  expect(title.style.filter).toBe('')
})
