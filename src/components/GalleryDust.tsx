import { useEffect, useRef } from 'react'
import { cancelFrame, frame, type MotionValue } from 'framer-motion'
import { useMediaQuery } from '../hooks/useMediaQuery'

type DustProps = { position: MotionValue<number>; colors: string[] }

// Keep each mote on a fixed orbit so reversing the scroll retraces the same path.
const motes = Array.from({ length: 720 }, (_, i) => {
  const scatter = Math.random() ** 3
  return {
    phase: Math.random(),
    strand: i % 2,
    angle: (Math.random() - 0.5) * (0.32 + scatter * 4),
    radius: 0.9 + Math.random() * 0.2 + scatter * 0.5,
    size: 4 + Math.random() ** 3 * 11,
    flare: i % 39 === 0,
  }
})

// Each palette entry holds both a soft pin of light and a four-point star.
function makeSprite(color: string) {
  const sprite = document.createElement('canvas')
  sprite.width = 96
  sprite.height = 48
  const ctx = sprite.getContext('2d')
  if (!ctx) return sprite
  const glow = ctx.createRadialGradient(24, 24, 0, 24, 24, 24)
  glow.addColorStop(0, '#fff')
  glow.addColorStop(0.12, color)
  glow.addColorStop(1, 'transparent')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 48, 48)
  ctx.drawImage(sprite, 0, 0, 48, 48, 48, 0, 48, 48)
  ctx.translate(72, 24)
  ctx.fillStyle = '#f7ffff'
  ctx.beginPath()
  ctx.moveTo(0, -24)
  ctx.quadraticCurveTo(1, -1, 16, 0)
  ctx.quadraticCurveTo(1, 1, 0, 24)
  ctx.quadraticCurveTo(-1, 1, -16, 0)
  ctx.quadraticCurveTo(-1, -1, 0, -24)
  ctx.fill()
  return sprite
}

export function GalleryDust({ position, colors }: DustProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const palette = colors.join('|')

  useEffect(() => {
    const canvas = ref.current
    const stage = canvas?.parentElement
    if (!canvas || !stage || reduced || !palette) return

    const sky = stage.querySelector('.gallery-sky') ?? canvas
    let sprites: HTMLCanvasElement[] | undefined
    let resize = true
    let visible = false
    let width = 0, height = 0, left = 0, top = 0
    let center = 0, span = 0, artHeight = 0
    let mouseX = Infinity, mouseY = Infinity

    const paint = () => {
      const p = Math.max(0, position.get())
      const index = Math.floor(p)
      const strength = Math.sin(Math.PI * (p - index)) ** 1.5
      if (!visible && strength < 0.001) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      if (resize) {
        const rect = canvas.getBoundingClientRect()
        const art = sky.getBoundingClientRect()
        width = rect.width
        height = rect.height
        if (!width || !height) return
        left = rect.left
        top = rect.top
        artHeight = art.height
        center = art.top - top + artHeight / 2
        span = Math.min(width, art.width)
        const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3000000 / (width * height)))
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(height * dpr)
        ctx.scale(canvas.width / width, canvas.height / height)
        ctx.globalCompositeOperation = 'lighter'
        resize = false
      }
      ctx.clearRect(0, 0, width, height)
      visible = strength >= 0.001
      if (!visible) return
      sprites ??= palette.split('|').map(makeSprite)
      const reach = Math.min(width, height) * 0.2
      const count = Math.min(motes.length, 140 + width * 0.42)
      for (let i = 0; i < count; i++) {
        const m = motes[i]
        const rise = (m.phase + p * 0.43) % 1
        const arc = Math.sin(Math.PI * rise)
        const angle = Math.PI * (2.25 * rise + 0.33 * p + m.strand) + m.angle
        const radius = (0.055 + 0.19 * rise + 0.21 * arc) * m.radius
        const z = Math.sin(angle) * radius
        const perspective = 1.3 / (1.3 + z)
        let x = width / 2 + Math.cos(angle) * radius * span * perspective
        let y = center + (0.39 - 0.8 * rise - 0.13 * z) * artHeight * perspective
        const dx = mouseX - left - x, dy = mouseY - top - y
        const falloff = 1 - (dx * dx + dy * dy) / (reach * reach)
        if (falloff > 0) {
          const pull = 0.32 * falloff * falloff
          x += dx * pull
          y += dy * pull
        }
        const size = (m.flare ? 24 : m.size) * perspective
        const sprite = sprites[(index + m.strand) % sprites.length]
        ctx.globalAlpha = strength * Math.sqrt(arc) * Math.min(1, 0.74 * perspective ** 2)
        ctx.drawImage(sprite, m.flare ? 48 : 0, 0, 48, 48, x - size / 2, y - size / 2, size, size)
      }
    }

    const schedule = () => {
      if (visible || !Number.isInteger(position.get())) frame.render(paint)
    }
    const pointer = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      mouseX = event.type === 'pointerleave' ? Infinity : event.clientX
      mouseY = event.clientY
      schedule()
    }
    const observer = new ResizeObserver(() => {
      resize = true
      schedule()
    })
    observer.observe(canvas)
    if (sky !== canvas) observer.observe(sky)
    const unsubscribe = position.on('change', schedule)
    stage.addEventListener('pointermove', pointer, { passive: true })
    stage.addEventListener('pointerleave', pointer)
    schedule()
    return () => {
      unsubscribe()
      observer.disconnect()
      cancelFrame(paint)
      stage.removeEventListener('pointermove', pointer)
      stage.removeEventListener('pointerleave', pointer)
      canvas.width = canvas.height = 1
    }
  }, [position, palette, reduced])

  return <canvas ref={ref} className="gallery-dust" aria-hidden="true" />
}
