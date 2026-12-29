import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { navigateToMailto } from '../lib/mailto'
import { ContactScene } from './ContactScene'

vi.mock('../lib/mailto', async importOriginal => ({
  ...await importOriginal<typeof import('../lib/mailto')>(),
  navigateToMailto: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('ContactScene', () => {
  it('anchors the last chapter and loads its decorative artwork lazily', () => {
    render(<ContactScene />)
    const scene = screen.getByRole('region', { name: 'Let’s talk.' })
    expect(scene).toHaveAttribute('id', 'contact')
    const artwork = scene.querySelector('img')
    expect(artwork).toHaveAttribute('src', '/images/atelier-contact.webp')
    expect(artwork).toHaveAttribute('loading', 'lazy')
    expect(artwork).toHaveAttribute('alt', '')
    expect(scene.querySelector('video')).toBeNull()
  })

  it('keeps direct email and GitHub links available without the form', () => {
    render(<ContactScene />)
    expect(screen.getByRole('link', { name: 'firzenfu@gmail.com' })).toHaveAttribute('href', 'mailto:firzenfu@gmail.com')
    const profile = screen.getByRole('link', { name: 'GitHub' })
    expect(profile).toHaveAttribute('href', 'https://github.com/firzenfu')
    expect(profile).toHaveAttribute('rel', 'noreferrer')
  })

  it('requires all fields and a valid email before opening a draft', async () => {
    const user = userEvent.setup()
    render(<ContactScene />)
    const form = screen.getByRole('form', { name: 'Contact Franky Fu' })
    const submit = screen.getByRole('button', { name: 'Send message' })
    for (const field of ['Name', 'Email', 'Message']) {
      expect(screen.getByRole('textbox', { name: field })).toBeRequired()
    }

    await user.click(submit)
    expect(form).toBeInvalid()
    await user.type(screen.getByLabelText('Name'), 'Ada')
    await user.type(screen.getByLabelText('Email'), 'invalid-email')
    await user.type(screen.getByLabelText('Message'), 'Hello')
    await user.click(submit)
    expect(screen.getByLabelText('Email')).toBeInvalid()
    expect(navigateToMailto).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('keeps the message available if no mail app opens and clears the hint on edit', async () => {
    const user = userEvent.setup()
    render(<ContactScene />)
    await user.tab()
    expect(screen.getByLabelText('Name')).toHaveFocus()
    await user.keyboard('Ada')
    await user.tab()
    await user.keyboard('ada@example.com')
    await user.tab()
    await user.keyboard('Hello & welcome!')
    await user.tab()
    await user.keyboard('{Enter}')

    expect(navigateToMailto).toHaveBeenCalledTimes(1)
    expect(navigateToMailto).toHaveBeenCalledWith(expect.stringContaining('Hello%20%26%20welcome!'))
    expect(screen.getByRole('status')).toHaveTextContent(/finish sending in your mail app/i)
    const message = screen.getByLabelText('Message')
    expect(message).toHaveValue('Hello & welcome!')
    await user.type(message, ' More details')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })
})
