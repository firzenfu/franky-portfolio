import { useEffect, useRef, useState, type RefObject } from 'react'
import type { MotionValue } from 'framer-motion'
import { cutEnd, cutHeight, cutTilt } from '../lib/introCut'
import { AtelierStardust } from './AtelierStardust'
import vertex from './portrait.vert?raw'
import fragment from './portrait.frag?raw'

type Props = {
  artwork: RefObject<HTMLElement | null>
  progress?: MotionValue<number>
  closing?: boolean
  reduced: boolean
}

function makeProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram()
  if (!program) return
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)
    if (!shader) {
      gl.deleteProgram(program)
      return
    }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  gl.enable(gl.BLEND)
  gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  return program
}

export function PortraitParticles({ artwork, progress, reduced, closing = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const canvas = ref.current
    const art = artwork.current
    if (!canvas || !art || fallback) return
    if (!window.ResizeObserver || !window.IntersectionObserver || !window.WebGL2RenderingContext) {
      setFallback(true)
      return
    }
    const gl = canvas.getContext('webgl2', {
      depth: false, antialias: false, powerPreference: 'low-power',
    })
    const program = gl && makeProgram(gl)
    if (!gl || !program) {
      setFallback(true)
      return
    }

    const uniform = (name: string) => gl.getUniformLocation(program, name)
    const view = uniform('view')
    const bounds = uniform('art')
    const cut = uniform('cut')
    const motion = uniform('motion')
    const trail = uniform('trail[0]')
    gl.uniform1i(uniform('closing'), closing ? 1 : 0)
    // Each sample stores a position in viewport units and the remaining impulse.
    const wake = new Float32Array(6 * 3)
    let width = 0, height = 0, count = 0, lastScroll = -1
    let x = .5, y = .5, cameraX = .5, cameraY = .5, strength = 0
    let frame = 0, previous = 0, time = 0, visible = false

    // The cut always travels up. The portrait recedes at the opening and
    // approaches at the end, returning to the same interactive resting state.
    const rest = closing ? 1 : 0
    const readProgress = () => reduced ? rest : progress?.get() ?? rest
    const displacement = (value: number) => closing ? 1 - value : value

    const paint = (now: number) => {
      frame = 0
      const dt = previous ? Math.min((now - previous) / 1000, .06) : 0
      previous = now
      time += dt
      const scroll = readProgress()
      if (scroll !== lastScroll) {
        // Both face masks follow their own image's responsive crop.
        const picture = art.getBoundingClientRect()
        const rect = canvas.getBoundingClientRect()
        gl.uniform4f(bounds, (picture.left - rect.left) / rect.width, (picture.top - rect.top) / rect.height,
          picture.width / rect.width, picture.height / rect.height)
        gl.uniform4f(cut, cutHeight(scroll), cutTilt, scroll, closing ? 1 : -1)
        lastScroll = scroll
      }
      const follow = 1 - Math.exp(-dt * 15)
      for (let i = wake.length - 1; i >= 3; --i) wake[i] += (wake[i - 3] - wake[i]) * follow
      wake[0] = x
      wake[1] = y
      wake[2] = strength
      strength *= Math.exp(-dt * 2.4)
      const ease = 1 - Math.exp(-dt * 3.2)
      cameraX += (x - cameraX) * ease
      cameraY += (y - cameraY) * ease
      gl.uniform4f(motion, time, displacement(scroll), .5 - cameraX, .5 - cameraY)
      gl.uniform3fv(trail, wake)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.POINTS, 0, count)
      if (!reduced) frame = requestAnimationFrame(paint)
    }

    const isCovered = (p: number) => closing ? cutHeight(p) - cutTilt >= 1 : p >= cutEnd
    let covered = isCovered(readProgress())
    const sync = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = previous = 0
      if (visible && !covered && !document.hidden && count) frame = requestAnimationFrame(paint)
    }
    // The pinned layer can be in the viewport even when its entire face is clipped.
    const unsubscribe = reduced ? undefined : progress?.on('change', value => {
      const next = isCovered(value)
      if (covered === next) return
      covered = next
      sync()
    })
    const resize = () => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      if (!width || !height) {
        count = 0
        sync()
        return
      }
      const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3_000_000 / (width * height)))
      const unit = Math.max(.62, Math.min(1.55, Math.min(width, height) / 760))
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform4f(view, width, height, dpr * unit, window.matchMedia('(max-aspect-ratio: 1/1)').matches ? 1 : 0)
      count = Math.min(26000, Math.round(3500 + width * height / (75 * unit)))
      lastScroll = -1
      sync()
    }
    const move = (event: PointerEvent) => {
      if (!count || !visible || !event.isPrimary || displacement(readProgress()) > .2) return
      const rect = canvas.getBoundingClientRect()
      const nextX = (event.clientX - rect.left) / rect.width
      const nextY = (event.clientY - rect.top) / rect.height
      if (nextX < 0 || nextX > 1 || nextY < 0 || nextY > 1) return
      if (strength < .02) {
        for (let i = 0; i < wake.length; i += 3) {
          wake[i] = nextX
          wake[i + 1] = nextY
          wake[i + 2] = 0
        }
      }
      strength = Math.min(1, strength + .16 + Math.hypot(nextX - x, nextY - y) * 4)
      x = nextX
      y = nextY
    }
    const lose = () => setFallback(true)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    const sizes = new ResizeObserver(resize)
    observer.observe(canvas)
    sizes.observe(canvas)
    document.addEventListener('visibilitychange', sync)
    canvas.addEventListener('webglcontextlost', lose)
    if (!reduced) {
      window.addEventListener('pointermove', move, { passive: true })
      window.addEventListener('pointerdown', move, { passive: true })
    }
    return () => {
      observer.disconnect()
      unsubscribe?.()
      sizes.disconnect()
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', sync)
      canvas.removeEventListener('webglcontextlost', lose)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
      gl.deleteProgram(program)
    }
  }, [artwork, progress, reduced, closing, fallback])

  return fallback ? <AtelierStardust /> : <canvas className="portrait-particles" ref={ref} aria-hidden="true" />
}
