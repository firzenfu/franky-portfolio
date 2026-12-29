import { useEffect, useRef } from 'react'
import { useMediaQuery } from '../hooks/useMediaQuery'

const colors = ['#4d94ff', '#57e5ff', '#a7fff3', '#cee87a', '#ffda86', '#fff3d2']
const tile = 64

// Prepaint each color as a pin of light, an out-of-focus grain, and a glint.
function createAtlas() {
  const atlas = document.createElement('canvas')
  atlas.width = tile * colors.length
  atlas.height = tile * 3
  const ctx = atlas.getContext('2d')
  if (!ctx) return
  colors.forEach((color, i) => {
    for (let row = 0; row < 3; row++) {
      ctx.setTransform(1, 0, 0, 1, (i + 0.5) * tile, (row + 0.5) * tile)
      const light = ctx.createRadialGradient(0, 0, 0, 0, 0, tile / 2)
      if (row === 1) {
        light.addColorStop(0, color + '88')
        light.addColorStop(0.44, color + 'bb')
        light.addColorStop(0.63, color + '27')
      } else {
        light.addColorStop(0, '#ffffff')
        light.addColorStop(0.14, color)
        light.addColorStop(0.25, color + '72')
        light.addColorStop(0.48, color + '21')
      }
      light.addColorStop(1, color + '00')
      ctx.fillStyle = light
      ctx.fillRect(-32, -32, tile, tile)
      if (row === 2) {
        ctx.fillStyle = '#fffffa'
        ctx.beginPath()
        ctx.moveTo(0, -32)
        ctx.quadraticCurveTo(1.4, -1.4, 24, 0)
        ctx.quadraticCurveTo(1.4, 1.4, 0, 32)
        ctx.quadraticCurveTo(-1.4, 1.4, -24, 0)
        ctx.quadraticCurveTo(-1.4, -1.4, 0, -32)
        ctx.fill()
      }
    }
  })
  return atlas
}

function createField(count: number) {
  // A stable seed keeps existing stars in place on resize and orientation changes.
  let seed = 3971
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  return Array.from({ length: count }, (_, i) => {
    const strand = i % 4
    const spread = 0.035 + random() ** 3 * 0.44
    const kind = i % 173 === 0 ? 2 : random() < 0.15 ? 1 : 0
    const warm = random() < (strand === 0 ? 0.8 : 0.22)
    return {
      strand,
      angle: random() * Math.PI * 2,
      radius: 1 + spread * (random() + random() - 1),
      depth: random() * 2 - 1,
      phase: random() * Math.PI * 2,
      speed: 0.6 + random() * 1.9,
      size: kind === 2 ? 15 + random() * 19 : 4 + random() ** 2 * 10,
      alpha: kind === 2 ? 1 : kind === 1 ? 0.24 : 0.3 + random() * 0.62,
      sx: tile * (Math.floor(random() * 3) + (warm ? 3 : 0)),
      sy: tile * kind,
    }
  })
}

export function AtelierStardust() {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !window.CanvasRenderingContext2D || !window.IntersectionObserver || !window.ResizeObserver) return
    const ctx = canvas.getContext('2d')
    const atlas = createAtlas()
    if (!ctx || !atlas) return
    let stars: ReturnType<typeof createField> = []
    let width = 0, height = 0, frame = 0, previous = 0, time = 0
    let visible = true
    let pointerX = 0, pointerY = 0, cameraX = 0, cameraY = 0

    const paint = (now: number) => {
      const dt = previous ? Math.min((now - previous) / 1000, 0.06) : 0
      previous = now
      time += dt
      const ease = 1 - Math.exp(-dt * 4)
      cameraX += (pointerX - cameraX) * ease
      cameraY += (pointerY - cameraY) * ease
      const portrait = width < height
      const unit = Math.min(1.15, Math.max(0.74, Math.min(width, height) / 800))
      ctx.clearRect(0, 0, width, height)
      for (const star of stars) {
        // Four slowly drifting ribbons wind around a tilted elliptical orbit.
        const a = star.angle + time * (0.008 + star.strand * 0.003)
        const wave = 3 * a + star.strand * 1.64 + time * 0.075
        const z = 0.68 * star.depth + 0.32 * Math.sin(wave)
        const scale = 1 / (1 - z * 0.22)
        const radius = star.radius * scale + 0.1 * Math.cos(wave) + 0.055 * Math.sin(7 * a)
        const x = 0.5 + (portrait ? 0.48 : 0.42) * radius * Math.cos(a) + cameraX * z
        const y = 0.49 + 0.37 * radius * Math.sin(a) + 0.05 * Math.sin(wave) + cameraY * z
        if (x < -0.04 || x > 1.04 || y < -0.04 || y > 1.04) continue

        // Keep the portrait clear even when a nearby strand moves inward.
        const dx = (x - (portrait ? 0.55 : 0.64)) / (portrait ? 0.29 : 0.18)
        const dy = (y - 0.4) / 0.21
        const fade = Math.min(1, dx * dx + dy * dy - 0.78)
        if (fade <= 0) continue
        const pulse = 0.5 + 0.5 * Math.sin(star.phase + time * star.speed)
        const size = star.size * unit * scale * (0.8 + pulse * 0.28)
        ctx.globalAlpha = star.alpha * fade * (0.25 + 0.75 * pulse ** 2)
        ctx.drawImage(atlas, star.sx, star.sy, tile, tile, x * width - size / 2, y * height - size / 2, size, size)
      }
      if (!reduced) frame = requestAnimationFrame(paint)
    }

    const sync = () => {
      cancelAnimationFrame(frame)
      previous = 0
      if (visible && !document.hidden && width && height) frame = requestAnimationFrame(paint)
    }
    const resize = () => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      if (width && height) {
        const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3_000_000 / (width * height)))
        canvas.width = Math.round(width * ratio)
        canvas.height = Math.round(height * ratio)
        ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
        ctx.globalCompositeOperation = 'lighter'
        stars = createField(Math.min(3400, Math.round(550 + width * height / 480)))
      }
      sync()
    }
    const pointer = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      pointerX = (0.5 - event.clientX / window.innerWidth) * 0.06
      pointerY = (0.5 - event.clientY / window.innerHeight) * 0.08
    }
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    const dimensions = new ResizeObserver(resize)
    visibility.observe(canvas)
    dimensions.observe(canvas)
    document.addEventListener('visibilitychange', sync)
    if (!reduced) window.addEventListener('pointermove', pointer, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      visibility.disconnect()
      dimensions.disconnect()
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('pointermove', pointer)
    }
  }, [reduced])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    />
  )
}
