import { useEffect, useRef } from 'react'

type Star = { x: number; y: number; time: number }

const lifetime = 1050
const spacing = 42

// One short-lived constellation per gesture. The canvas stays idle between gestures.
export function StarTrail() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const scene = canvas?.parentElement
    if (!canvas || !scene) return
    const stars: Star[] = []
    let tip: Star | undefined
    let frame = 0

    function draw(now: number) {
      frame = 0
      const ctx = canvas?.getContext('2d')
      if (!ctx || !canvas || !tip) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.round(canvas.clientWidth * dpr)
      const h = Math.round(canvas.clientHeight * dpr)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      ctx.clearRect(0, 0, w, h)
      while (stars.length && now - stars[0].time >= lifetime) stars.shift()
      if (now - tip.time >= lifetime) return

      ctx.strokeStyle = '#91e9ff'
      ctx.fillStyle = '#ebffff'
      ctx.lineWidth = 0.8
      const points = stars.at(-1) === tip ? stars : [...stars, tip]
      for (const [i, star] of points.entries()) {
        const next = points[i + 1]
        const fade = Math.min(1, 1 - (now - star.time) / lifetime)
        if (next) {
          ctx.globalAlpha = fade * 0.56
          ctx.beginPath()
          ctx.moveTo(star.x, star.y)
          ctx.lineTo(next.x, next.y)
          ctx.stroke()
        }
        const r = star === tip ? 2.4 : 1.6
        ctx.globalAlpha = fade
        ctx.shadowColor = '#45deff'
        ctx.shadowBlur = 8 * dpr
        ctx.beginPath()
        ctx.arc(star.x, star.y, r, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowBlur = 0
      }
      frame = requestAnimationFrame(draw)
    }

    function trace(event: PointerEvent) {
      if (!canvas || !event.isPrimary) return
      const bounds = canvas.getBoundingClientRect()
      tip = { x: event.clientX - bounds.left, y: event.clientY - bounds.top, time: performance.now() }
      const previous = stars.at(-1)
      const distance = previous ? Math.hypot(tip.x - previous.x, tip.y - previous.y) : 0
      if (distance > spacing * 5) stars.length = 0
      if (!stars.length || distance >= spacing) stars.push(tip)
      if (stars.length > 15) stars.shift()
      if (!frame) frame = requestAnimationFrame(draw)
    }

    scene.addEventListener('pointermove', trace, { passive: true })
    scene.addEventListener('pointerdown', trace, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      scene.removeEventListener('pointermove', trace)
      scene.removeEventListener('pointerdown', trace)
    }
  }, [])

  return <canvas ref={ref} className="atelier-trail" aria-hidden="true" />
}
