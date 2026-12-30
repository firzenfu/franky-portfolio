import { useId, useLayoutEffect, useRef } from 'react'
import type { MotionValue } from 'framer-motion'

export function PassageDust({ progress }: { progress: MotionValue<number> }) {
  const id = useId()
  const field = useRef<SVGSVGElement>(null)
  const mask = useRef<SVGFEFuncAElement>(null)
  const drift = useRef<SVGFEDisplacementMapElement>(null)

  useLayoutEffect(() => {
    const text = field.current?.parentElement?.querySelectorAll<HTMLElement>('h2, .astral-bio p')
    if (!text) return
    let active = ''
    const paint = (p: number) => {
      const t = Math.max(0, Math.min(1, (p - .32) / .52))
      // Bypass the filter at both stops. Only the grain threshold and
      // displacement change in flight, so reverse scroll retraces each fleck.
      const filter = t === 0 ? '' : t === 1 ? 'opacity(0)' : `url(#${id})`
      if (filter !== active) {
        active = filter
        text.forEach(node => { node.style.filter = filter })
      }
      if (t === 0 || t === 1) return
      mask.current?.setAttribute('intercept', String(-24 * (.19 + .68 * t)))
      drift.current?.setAttribute('scale', String(76 * t * t))
    }
    paint(progress.get())
    const unsubscribe = progress.on('change', paint)
    return () => {
      unsubscribe()
      text.forEach(node => node.style.removeProperty('filter'))
    }
  }, [id, progress])

  return (
    <svg ref={field} aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
      <defs>
        <filter id={id} x="-15%" y="-45%" width="130%" height="190%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".005 .019" seed="7" result="ribbons" />
          <feTurbulence type="fractalNoise" baseFrequency=".64 .53" seed="29" result="dust" />
          <feComposite in="ribbons" in2="dust" operator="arithmetic" k2=".68" k3=".32" result="field" />
          <feComponentTransfer result="grains">
            <feFuncA ref={mask} type="linear" slope="24" intercept="-4.56" />
          </feComponentTransfer>
          <feDisplacementMap ref={drift} in="SourceGraphic" in2="field" xChannelSelector="R" yChannelSelector="G" />
          <feComposite in2="grains" operator="in" />
        </filter>
      </defs>
    </svg>
  )
}
