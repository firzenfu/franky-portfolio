import type { RefObject } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { useMediaQuery } from '../hooks/useMediaQuery'
import '../passage.css'

type PassageProps = { target: RefObject<HTMLElement | null> }

const stars = [
  [-804, 92, 0.5], [-626, 33, 0.8], [-537, 99, 0.4], [-338, 62, 0.6],
  [-248, -49, 1], [-149, -62, 0.4], [0, 0, 2.2], [129, 63, 0.6],
  [224, 26, 0.4], [286, -103, 0.9], [436, -54, 0.5], [629, -146, 0.8],
]
const ribbon = 'M-1300 370 C-580 -93 -452 195 0 0 S723 111 1180 -397'

export function StarPassage({ target }: PassageProps) {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  return reduced ? null : <StarMap target={target} />
}

function StarMap({ target }: PassageProps) {
  const { scrollYProgress } = useScroll({ target, offset: ['start end', 'start start'] })
  const opacity = useTransform(scrollYProgress, [0, 0.4, 0.55, 1], [0, 1, 1, 0])
  const sweep = useTransform(scrollYProgress, [0, 1], [0.06, 0.78])
  const glint = useTransform(scrollYProgress, [0, 0.5, 1], [0, 0.13, 0])
  const plane = {
    '--from-nib': useTransform(scrollYProgress, [0.1, 0.5, 1], [1, 0, -0.55]),
    scale: useTransform(scrollYProgress, [0, 0.5, 1], [0.38, 1.05, 2.6]),
    rotateX: useTransform(scrollYProgress, [0, 1], [52, -18]),
    rotate: useTransform(scrollYProgress, [0, 1], [-11, 14]),
  }

  return (
    <motion.div className="star-passage" aria-hidden="true" style={{ opacity }}>
      <motion.div className="star-passage-map" style={plane}>
        <svg viewBox="-800 -450 1600 900" fill="none">
          <defs>
            <radialGradient id="passage-glow">
              <stop stopColor="white" />
              <stop offset=".18" stopColor="#67faff" stopOpacity=".64" />
              <stop offset="1" stopColor="#1cbbff" stopOpacity="0" />
            </radialGradient>
            <g id="passage-star">
              <circle r="33" fill="url(#passage-glow)" />
              <path fill="#efffff" d="M0 -23 Q1 -1 17 0 Q1 1 0 23 Q-1 1 -17 0 Q-1 -1 0 -23" />
            </g>
            <pattern id="passage-dust" width="281" height="187" patternUnits="userSpaceOnUse">
              <path stroke="#adeeff" strokeLinecap="round" strokeWidth="1.5"
                d="M26 93h.2 M61 153h.2 M243 42h.2 M214 107h.1 M135 27h.1 M101 12h.1 M128 84h.3" />
            </pattern>
          </defs>
          <rect x="-1400" y="-1150" width="2800" height="2300" fill="url(#passage-dust)" opacity=".65" />
          <g stroke="#79deff" strokeWidth=".8" opacity=".46">
            <ellipse rx="802" ry="274" transform="rotate(-16)" />
            <ellipse rx="817" ry="289" transform="rotate(-16)" strokeDasharray="1 6" />
            <ellipse rx="488" ry="241" transform="rotate(31)" />
            <circle r="393" strokeDasharray="2 9" />
          </g>
          <polyline points={stars.map(([x, y]) => `${x},${y}`).join(' ')} stroke="#98e8ff" opacity=".72" />
          <path d={ribbon} stroke="#5af6ef" strokeOpacity=".65" />
          <motion.path d={ribbon} stroke="#dbffff" strokeWidth="2" style={{ pathLength: glint, pathOffset: sweep }} />
          {stars.map(([x, y, size]) => (
            <use key={x} href="#passage-star" transform={`translate(${x} ${y}) scale(${size})`} />
          ))}
        </svg>
      </motion.div>
    </motion.div>
  )
}
