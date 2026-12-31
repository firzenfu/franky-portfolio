// A damped wave on a small grid with the same aspect ratio as the glass.
// Store just the two surface slopes for the shader. Flat water is (128,128).
export class GlassWake {
  readonly width = 124
  readonly height = 80
  private readonly size = this.width * this.height
  readonly slopes = new Uint8Array(this.size * 2).fill(128)
  private current = new Float32Array(this.size)
  private previous = new Float32Array(this.size)
  private x = 0
  private y = 0
  private tracking = false
  private remaining = 0
  private elapsed = 0

  get active() { return this.remaining > 0 }

  stroke(u: number, v: number) {
    const { width, height } = this
    const x = u * (width - 1), y = v * (height - 1)
    const dx = this.tracking ? x - this.x : 0
    const dy = this.tracking ? y - this.y : 0
    const distance = Math.hypot(dx, dy)
    if (this.tracking && distance < .25) return

    // Sweep between frames so a quick movement leaves one continuous wake.
    const steps = Math.max(1, Math.ceil(distance / 2))
    const depth = this.tracking ? Math.min(1, distance / 2) : 1
    const radius = 6
    for (let s = 0; s < steps; s++) {
      const cx = x - dx * s / steps, cy = y - dy * s / steps
      for (let j = Math.max(1, Math.ceil(cy - radius)); j <= Math.min(height - 2, cy + radius); j++) {
        for (let i = Math.max(1, Math.ceil(cx - radius)); i <= Math.min(width - 2, cx + radius); i++) {
          const weight = 1 - ((i - cx) ** 2 + (j - cy) ** 2) / (radius * radius)
          if (weight <= 0) continue
          const k = j * width + i
          this.current[k] = Math.max(-2, this.current[k] - depth * weight ** 3)
        }
      }
    }
    this.x = x
    this.y = y
    this.tracking = true
    this.remaining = 1.25
  }

  leave() { this.tracking = false }

  clear() {
    this.leave()
    this.remaining = this.elapsed = 0
    this.previous.fill(0)
    this.current.fill(0)
    this.slopes.fill(128)
  }

  advance(dt: number) {
    if (!this.active) return false
    this.remaining -= dt
    if (this.remaining <= 0) {
      this.clear()
      return true
    }

    // Fixed steps keep the wave speed and damping independent of the display.
    const { width, size, slopes } = this
    this.elapsed += dt
    while (this.elapsed >= 1 / 120) {
      this.elapsed -= 1 / 120
      const h = this.current, next = this.previous
      for (let row = width; row < size - width; row += width) {
        for (let i = row + 1; i < row + width - 1; i++) {
          const laplacian = h[i - 1] + h[i + 1] + h[i - width] + h[i + width] - 4 * h[i]
          next[i] = h[i] + .92 * (h[i] - next[i]) + .36 * laplacian
        }
      }
      this.previous = h
      this.current = next
    }
    const h = this.current
    for (let i = width; i < size - width; i++) {
      slopes[i * 2] = Math.round(128 + 127 * Math.max(-1, Math.min(1, (h[i + 1] - h[i - 1]) * .45)))
      slopes[i * 2 + 1] = Math.round(128 + 127 * Math.max(-1, Math.min(1, (h[i + width] - h[i - width]) * .45)))
    }
    return true
  }
}
