import { useState, type FormEvent } from 'react'
import { buildMailtoUrl, navigateToMailto } from '../lib/mailto'
import '../contact.css'

export function ContactScene() {
  const [showMailHint, setShowMailHint] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const url = buildMailtoUrl({
      name: String(data.get('name') ?? ''),
      email: String(data.get('email') ?? ''),
      message: String(data.get('message') ?? ''),
    })

    setShowMailHint(true)
    navigateToMailto(url)
  }

  return (
    <section id="contact" className="atelier-contact" aria-labelledby="contact-title">
      <div className="contact-window" aria-hidden="true">
        <div className="contact-illustration">
          <img src="/images/atelier-contact.webp" width="1672" height="941" alt="" loading="lazy" />
        </div>
      </div>
      <div className="contact-letter">
        <p className="chapter-label">Contact</p>
        <h2 className="chapter-title" id="contact-title">Let’s talk.</h2>
        <p className="contact-question">Have a project in mind?</p>
        <form aria-label="Contact Franky Fu" onSubmit={handleSubmit} onInput={() => setShowMailHint(false)}>
          <div className="contact-line">
            <input id="contact-name" name="name" type="text" autoComplete="name" placeholder=" " required />
            <label htmlFor="contact-name">Name</label>
          </div>
          <div className="contact-line">
            <input id="contact-email" name="email" type="email" autoComplete="email" placeholder=" " required />
            <label htmlFor="contact-email">Email</label>
          </div>
          <div className="contact-line">
            <textarea id="contact-message" name="message" rows={3} placeholder=" " required />
            <label htmlFor="contact-message">Message</label>
          </div>
          <button type="submit">Send message <span aria-hidden="true">↗</span></button>
          <p className="contact-hint" role="status">
            {showMailHint && 'Finish sending in your mail app. If it didn’t open, use the address below.'}
          </p>
        </form>
        <footer>
          <a href="mailto:firzenfu@gmail.com">firzenfu@gmail.com</a>
          <a href="https://github.com/firzenfu" target="_blank" rel="noreferrer">
            GitHub <span aria-hidden="true">↗</span>
          </a>
        </footer>
      </div>
    </section>
  )
}
