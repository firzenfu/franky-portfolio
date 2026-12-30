// Both hit testing and the shader use the same staggered centres, in panel
// widths. One impulse per tile lets even a fast stroke settle in place.
export class TileWake {
  readonly centers: Float32Array
  readonly motion: Float32Array
  private readonly impulse: Float32Array
  private readonly unit: number
  private x = 0
  private y = 0
  private tracking = false
  private remaining = 0

  constructor(cols: number, rows: number, aspect: number) {
    this.centers = new Float32Array(cols * rows * 2)
    this.impulse = new Float32Array(cols * rows * 2)
    this.motion = new Float32Array(cols * rows * 4)
    this.unit = Math.min(1, 1 / aspect)
    const pitch = .933 / (cols - .5)
    const step = pitch * Math.sqrt(3) / 2
    const origin = -.05 / aspect
    for (let i = 0; i < cols * rows; i++) {
      const row = Math.floor(i / cols) - (rows - 1) / 2 - Math.round(origin / step)
      this.centers[2 * i] = (i % cols - (cols - 1) / 2 + .5 * (row & 1)) * pitch
      this.centers[2 * i + 1] = origin + row * step
    }
  }

  stroke(x: number, y: number, dt: number) {
    const dx = this.tracking ? x - this.x : 0
    const dy = this.tracking ? y - this.y : 0
    const length = Math.hypot(dx, dy)
    if (this.tracking && !length) return
    const vx = length ? dx / length : 0
    const vy = length ? dy / length : 1
    const speed = length / (this.unit * Math.max(dt, 1 / 120))
    const strength = this.tracking ? 1 - Math.exp(-1.65 * speed) : .54
    const radius = this.unit * (.23 + .14 * strength)

    // Sweep the entire segment between rendered frames. Fast passes should
    // throw a wider reflection without leaving gaps on lower refresh rates.
    for (let i = 0; i < this.centers.length; i += 2) {
      const rx = this.centers[i] - x, ry = this.centers[i + 1] - y
      const along = Math.max(-length, Math.min(0, rx * vx + ry * vy))
      const d2 = (rx - along * vx) ** 2 + (ry - along * vy) ** 2
      const falloff = 1 - d2 / (radius * radius)
      if (falloff <= 0) continue
      const hit = strength * falloff ** 3
      if (hit * hit >= this.impulse[i] ** 2 + this.impulse[i + 1] ** 2) {
        this.impulse[i] = vx * hit
        this.impulse[i + 1] = vy * hit
      }
    }
    this.x = x
    this.y = y
    this.tracking = true
    this.remaining = 1.6
  }

  leave() { this.tracking = false }

  clear() {
    this.leave()
    this.settle()
  }

  private settle() {
    this.remaining = 0
    this.impulse.fill(0)
    this.motion.fill(0)
  }

  advance(dt: number) {
    if (this.remaining <= 0) return false
    this.remaining -= dt
    if (this.remaining <= 0) {
      this.settle()
      return true
    }
    // A fast lean follows the hand. The slower return swings back through
    // neutral, exposing the opposite bevel in the wake of the highlight.
    // Subdivide long frames so a dropped frame cannot snap the tile upright.
    const steps = Math.max(1, Math.round(dt * 60))
    const decay = Math.exp(-7 * dt / steps)
    const rise = 1 - Math.exp(-13 * dt / steps)
    const release = 1 - Math.exp(-5 * dt / steps)
    for (let step = 0; step < steps; step++) {
      for (let i = 0, j = 0; i < this.impulse.length; i += 2, j += 4) {
        this.motion[j] += (this.impulse[i] - this.motion[j]) * rise
        this.motion[j + 1] += (this.impulse[i + 1] - this.motion[j + 1]) * rise
        this.motion[j + 2] += (this.motion[j] - this.motion[j + 2]) * release
        this.motion[j + 3] += (this.motion[j + 1] - this.motion[j + 3]) * release
        this.impulse[i] *= decay
        this.impulse[i + 1] *= decay
      }
    }
    return true
  }
}
