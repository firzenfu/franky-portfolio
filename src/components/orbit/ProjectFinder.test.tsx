import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ProjectFinder } from './ProjectFinder'

afterEach(cleanup)

function setup() {
  const user = userEvent.setup()
  const choose = vi.fn()
  render(<ProjectFinder choose={choose} />)
  return { user, choose, search: screen.getByRole('searchbox', { name: 'Search projects' }) }
}

describe('ProjectFinder', () => {
  it('offers all categories and toggles the Data filter without jumping twice', async () => {
    const { user, choose } = setup()
    for (const name of ['WebGL', 'AI', 'Product', 'Data', 'Motion']) {
      expect(screen.getByRole('button', { name })).toBeVisible()
    }
    const data = screen.getByRole('button', { name: 'Data' })
    await user.click(data)
    expect(choose).toHaveBeenLastCalledWith(2)
    choose.mockClear()
    await user.click(data)
    expect(choose).not.toHaveBeenCalledWith(2)
    await user.click(data)
    expect(choose).toHaveBeenLastCalledWith(2)
  })

  it.each([['job', 3], ['月镰', 0]] as const)('finds the project matching “%s”', async (query, index) => {
    const { user, choose, search } = setup()
    await user.type(search, query)
    expect(choose).toHaveBeenLastCalledWith(index)
  })

  it('shows an empty result and clears the search with Escape', async () => {
    const { user, search } = setup()
    await user.type(search, 'zzzzzz')
    expect(screen.getByText('No projects found')).toBeVisible()
    await user.keyboard('{Escape}')
    expect(search).toHaveValue('')
    expect(screen.queryByText('No projects found')).not.toBeInTheDocument()
  })
})
