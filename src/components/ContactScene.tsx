import { useLayoutEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import { motion, useTransform, type MotionStyle, type MotionValue } from 'framer-motion'
import { buildMailtoUrl, navigateToMailto } from '../lib/mailto'
import '../contact.css'

type Exit = { travel: RefObject<HTMLDivElement | null>; progress?: MotionValue<number> }

export function ContactScene({ exit }: { exit?: Exit }) {
  const pointerEvents = useTransform(() => (exit?.progress?.get() ?? 0) > .45 ? 'none' : 'auto')
  return (
    <motion.section id="contact" aria-labelledby="contact-title" className={exit && 'contact-track'}
      style={exit?.progress && { '--exit': exit.progress, pointerEvents } as MotionStyle}
      onFocus={event => {
        // Tab or Shift+Tab can reach a control after the card has covered it.
        if (exit?.progress && exit.progress.get() > .2 && exit.travel.current && event.target.matches(':focus-visible')) {
          // The controls themselves are moving. Align the stationary end of
          // the form instead so the browser doesn't follow the old transform.
          const bottom = exit.travel.current.getBoundingClientRect().top
          window.scrollBy({ top: bottom - window.innerHeight, behavior: 'instant' })
        }
      }}>
      <ContactPanel pin={!!exit?.progress} />
      {exit && <div className="contact-travel" ref={exit.travel} aria-hidden="true" />}
    </motion.section>
  )
}

function ContactPanel({ pin }: { pin: boolean }) {
  const [showMailHint, setShowMailHint] = useState(false)
  const panel = useRef<HTMLDivElement>(null)

  // A tall form must scroll to its last link before sticking. Measure only
  // on layout changes (including a resized textarea), never during scrolling.
  useLayoutEffect(() => {
    const node = panel.current
    if (!pin || !node) return
    const measure = () => node.style.setProperty('--panel-height', node.getBoundingClientRect().height + 'px')
    measure()
    const observer = window.ResizeObserver && new ResizeObserver(measure)
    observer?.observe(node, { box: 'border-box' })
    return () => {
      observer?.disconnect()
      node.style.removeProperty('--panel-height')
    }
  }, [pin])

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
    <div className="atelier-contact" ref={panel}>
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
    </div>
  )
}
