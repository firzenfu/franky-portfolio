import { useEffect, useId, useRef } from 'react'
import { useMediaQuery } from '../hooks/useMediaQuery'

const glass = [
  ['#fafaff', '#8eeafa', '#275969', '#1a2b48', '#6c72aa', '#cffdff'],
  ['#ccf8ff', '#3d6080', '#17213b', '#3b3b66', '#183b59', '#64979f'],
  ['#d4d7ff', '#6362ab', '#2c384e', '#242843', '#276470', '#baeafb'],
  ['#faffff', '#92b6de', '#573493', '#214264', '#15223c', '#4c719a'],
]

// The two arcs share one pivot but pass on opposite sides of the crystal.
const rearArc = 'M-224 0 A224 79 0 0 1 224 0'
const nearArc = 'M-224 0 A224 79 0 0 0 224 0'

export function OrbitalStar() {
  const id = useId()
  const ref = useRef<SVGSVGElement>(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const paint = (name: string) => `url(#${id}-${name})`

  useEffect(() => {
    const svg = ref.current
    if (reduced || !svg?.animate || !window.IntersectionObserver) return

    const animations: Animation[] = []
    function oscillate(selector: string, frames: Keyframe[], duration: number) {
      svg?.querySelectorAll(selector).forEach((element) => {
        animations.push(element.animate(frames, {
          duration, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out',
        }))
      })
    }
    oscillate('[data-orbit]', [
      { transform: 'rotate(-32deg) scaleY(0.84)' },
      { transform: 'rotate(-21deg) scaleY(1.14)' },
    ], 7800)
    oscillate('[data-crystal]', [
      { transform: 'perspective(900px) rotateY(-21deg) rotateX(5deg)' },
      { transform: 'perspective(900px) rotateY(28deg) rotateX(-6deg)' },
    ], 6400)
    oscillate('[data-glint]', [{ opacity: 0.28 }, { opacity: 1 }], 2200)
    let visible = false
    const sync = () => {
      for (const animation of animations) {
        if (visible && !document.hidden) animation.play()
        else animation.pause()
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(svg)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      animations.forEach((animation) => animation.cancel())
    }
  }, [reduced])

  return (
    <svg ref={ref} aria-hidden="true" viewBox="-256 -256 512 512"
      style={{ display: 'block', width: '100%', height: 'auto', pointerEvents: 'none' }}>
      <defs>
        {glass.map((colors, i) => (
          <linearGradient id={`${id}-glass${i}`} key={i} gradientUnits="userSpaceOnUse"
            x1="0" y1="-240" x2="25" y2="6">
            {colors.map((color, j) => (
              <stop key={j} offset={[0, 0.16, 0.52, 0.8, 0.94, 1][j]} stopColor={color} />
            ))}
          </linearGradient>
        ))}
        <linearGradient id={`${id}-silver`}>
          <stop stopColor="#f6ffff" />
          <stop offset=".04" stopColor="#b6afff" />
          <stop offset=".19" stopColor="#5e809b" />
          <stop offset=".42" stopColor="#d8ffff" />
          <stop offset=".52" stopColor="#f8ffff" />
          <stop offset=".63" stopColor="#91dded" />
          <stop offset=".78" stopColor="#7061b8" />
          <stop offset=".91" stopColor="#99fff9" />
          <stop offset=".945" stopColor="white" />
          <stop offset="1" stopColor="#e0f6ff" />
        </linearGradient>
        <radialGradient id={`${id}-light`}>
          <stop stopColor="white" />
          <stop offset=".14" stopColor="#9bfaff" stopOpacity=".72" />
          <stop offset="1" stopColor="#5ecdfc" stopOpacity="0" />
        </radialGradient>
        <g id={`${id}-glint`}>
          <circle r="26" fill={paint('light')} />
          <path d="M0 -21 Q1 -1 17 0 Q1 1 0 21 Q-1 1 -17 0 Q-1 -1 0 -21" fill="white" />
        </g>
      </defs>

      <g data-orbit="" transform="rotate(-27)" fill="none">
        <path d={rearArc} stroke={paint('silver')} strokeWidth="4" opacity=".61" />
        <path d={rearArc} stroke="white" strokeWidth="1" opacity=".64" transform="translate(0 -2)" />
      </g>
      <g data-crystal="" strokeLinejoin="round">
        {[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, y], i) => (
          <g key={i} transform={`scale(${x} ${y})`}>
            <path d="M0 -240 C17 -77 37 -30 137 0 H16 L0 -76 Z" fill={paint('glass' + i)} />
            <path d="M0 -240 Q10 -93 43 -44 L0 -76 Z" fill={paint('glass' + (3 - i))} />
            <path d="M0 -76 L43 -44 16 0 Z" fill={i % 3 ? '#628aaf' : '#16152a'} opacity=".52" />
            <path d="M16 0 L43 -44 Q73 -14 137 0 Z" fill={paint('silver')} opacity={i % 3 ? .12 : .32} />
            <path d="M0 -240 C17 -77 37 -30 137 0 M16 0 L0 -76" fill="none"
              stroke={paint('silver')} opacity=".8" strokeWidth="1.35" />
            <path d="M0 -240 Q10 -93 43 -44 L16 0 M0 -76 L43 -44 Q73 -14 137 0"
              fill="none" stroke="#bdffff" opacity=".46" strokeWidth=".75" />
          </g>
        ))}
        <use href={`#${id}-glint`} transform="translate(0 -231) scale(.62)" data-glint="" />
        <use href={`#${id}-glint`} transform="translate(-130 0) scale(.42)" />
      </g>
      <g data-orbit="" transform="rotate(-27)" fill="none">
        <path d={nearArc} stroke="#91edff" strokeWidth="12" opacity=".08" />
        <path d={nearArc} stroke={paint('silver')} strokeWidth="5" strokeLinecap="round" />
        <path d={nearArc} stroke="white" strokeWidth="1.2" />
        <use href={`#${id}-glint`} transform="translate(198 37) rotate(21)" data-glint="" />
        <use href={`#${id}-glint`} transform="translate(-50 77) scale(.53)" />
      </g>
    </svg>
  )
}
