import { useEffect, useRef } from 'react'
import type { MotionValue } from 'framer-motion'

// Integer frequencies give a seamless tile. Two interfering wave fields
// bend the light into fine, irregular folds with a soft halo.
function caustics() {
  const tile = document.createElement('canvas')
  const size = tile.width = tile.height = 512
  const ctx = tile.getContext('2d')
  if (!ctx) return
  const light = ctx.createImageData(size, size)
  const { sin, cos } = Math
  for (let i = 0; i < size * size; i++) {
    const x = (i % size) * 2 * Math.PI / size
    const y = Math.floor(i / size) * 2 * Math.PI / size
    const u = x + .14 * sin(2 * y - x) + .048 * cos(4 * x + 5 * y)
    const v = y + .17 * cos(2 * x + y) + .055 * sin(5 * x - 4 * y)
    const swell = cos(4 * u - 2 * v) + .78 * sin(3 * u + 4 * v) + .48 * cos(u - 6 * v)
    const ripple = sin(10 * u + 5 * v) + .63 * cos(9 * v - 7 * u) + .35 * sin(17 * u + 15 * v)
    const d = Math.abs(swell + .18 * ripple + .022 * sin(39 * x - 53 * y))
    const ray = .65 / (1 + 115 * d * d) + .35 / (1 + 7 * d * d)
    light.data[i * 4] = 129
    light.data[i * 4 + 1] = 193
    light.data[i * 4 + 2] = 228
    light.data[i * 4 + 3] = ray * (98 + 27 * ripple)
  }
  ctx.putImageData(light, 0, 0)
  return tile
}

function airLens() {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 64
  const ctx = sprite.getContext('2d')
  if (!ctx) return
  const rim = ctx.createRadialGradient(32, 32, 0, 32, 32, 31)
  rim.addColorStop(0, '#08152c00')
  rim.addColorStop(.61, '#18223833')
  rim.addColorStop(.83, '#577a9760')
  rim.addColorStop(.94, '#96bad766')
  rim.addColorStop(1, '#7095bb00')
  ctx.fillStyle = rim
  ctx.fillRect(0, 0, 64, 64)
  const gleam = ctx.createRadialGradient(20, 11, 0, 20, 11, 15)
  gleam.addColorStop(0, '#edfcff')
  gleam.addColorStop(.3, '#bce7ffc4')
  gleam.addColorStop(1, '#a4cbff00')
  ctx.fillStyle = gleam
  ctx.fillRect(0, 0, 64, 64)
  ctx.beginPath()
  ctx.arc(32, 32, 25, .64, 1.39)
  ctx.strokeStyle = '#c4eeff9c'
  ctx.lineWidth = 2
  ctx.stroke()
  return sprite
}

export function Sea({ reduced, departure, dive }: {
  reduced: boolean; departure: MotionValue<number>; dive: MotionValue<number>
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !window.CanvasRenderingContext2D || !window.ResizeObserver || !window.IntersectionObserver) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let seed = 3571
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
    const motes = Array.from({ length: 225 }, (_, i) => ({
      x: rand(), y: rand(), phase: rand() * Math.PI * 2,
      depth: rand(), radius: i < 70 ? 1.5 + 14 * rand() ** 4 : .3 + rand(),
    }))
    let water: HTMLCanvasElement | undefined
    let lens: HTMLCanvasElement | undefined
    function prepare() {
      water ??= caustics()
      lens ??= airLens()
    }
    // Generate the light texture between frames while the last card is
    // still in view. Direct links also prepare it synchronously in sync().
    const warmup = window.requestIdleCallback?.(prepare)
    let frame = 0, previous = 0, time = 0, visible = false
    const hidden = () => !reduced && (dive.get() <= .05 || departure.get() >= .9)
    let covered = hidden()
    function paint(now: number) {
      if (!ctx || !canvas || !water || !lens) return
      if (!reduced) frame = requestAnimationFrame(paint)
      if (previous && now - previous < 39) return
      if (previous) time += Math.min(.1, (now - previous) / 1000)
      previous = now
      const { width: w, height: h } = canvas
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      const unit = Math.min(h, w * 1.35)
      // Project strips of the surface towards the distant horizon. Ripples
      // converge as they recede and each layer drifts at a different speed.
      for (let layer = 0; layer < 2; layer++) {
        const extent = h * (.21 + .035 * layer)
        const stretch = unit * (.9 + .29 * layer)
        for (let y = 0; y < extent; y += 2) {
          const t = y / extent
          const z = 1 / (1 - t * .67)
          const row = (z * (.78 + .28 * layer) + time * (.024 + layer * .012)) % 1
          const width = stretch / z
          const shift = time * (layer ? -.019 : .013) + .019 * Math.sin(t * 7 + time * .52)
          const start = (w * .5 + shift * width) % width - width
          ctx.globalAlpha = (layer ? .4 : .62) * (1 - t * t * (3 - 2 * t))
          for (let x = start; x < w; x += width) {
            ctx.drawImage(water, 0, row * 506, 512, 6, x, y, width + .5, 2)
          }
        }
      }
      ctx.fillStyle = '#87bcdb75'
      for (const p of motes) {
        const r = p.radius * unit / 800
        const x = w * p.x + unit * .014 * Math.sin(p.phase + time * (.24 + p.depth * .35))
        const y = (p.y + 1 - (time * (.008 + p.radius * .0015)) % 1) % 1
        ctx.globalAlpha = (.09 + .28 * p.depth) * Math.min(1, 16 * y, 12 * (1 - y))
        if (r < 1.5) ctx.fillRect(x, y * h, r, r)
        else ctx.drawImage(lens, x - r, y * h - r, r * 2, r * 2)
      }
    }
    function sync() {
      cancelAnimationFrame(frame)
      previous = 0
      if (!canvas || !visible || covered || document.hidden || !canvas.clientWidth || !canvas.clientHeight) return
      const area = canvas.clientWidth * canvas.clientHeight
      const scale = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1_400_000 / area))
      canvas.width = Math.round(canvas.clientWidth * scale)
      canvas.height = Math.round(canvas.clientHeight * scale)
      prepare()
      frame = requestAnimationFrame(paint)
    }
    // The sticky canvas intersects the viewport even while fully clipped.
    function checkCoverage() {
      const next = hidden()
      if (covered === next) return
      covered = next
      sync()
    }
    const stopDive = dive.on('change', checkCoverage)
    const stopExit = departure.on('change', checkCoverage)
    const view = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    const size = new ResizeObserver(sync)
    view.observe(canvas)
    size.observe(canvas)
    document.addEventListener('visibilitychange', sync)
    return () => {
      if (warmup !== undefined) window.cancelIdleCallback(warmup)
      stopDive()
      stopExit()
      view.disconnect()
      size.disconnect()
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [reduced, departure, dive])

  return <canvas ref={ref} aria-hidden="true"
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
}
