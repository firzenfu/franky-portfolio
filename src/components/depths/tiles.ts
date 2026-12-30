import {
  Camera, DoubleSide, Float32BufferAttribute, InstancedBufferGeometry,
  Mesh, Scene, ShaderMaterial, Texture, Vector2, WebGLRenderer,
} from 'three'
import type { MotionValue } from 'framer-motion'
import vertexShader from './tiles.vert?raw'
import fragmentShader from './tiles.frag?raw'

function hexagon() {
  const geometry = new InstancedBufferGeometry()
  const position: number[] = [], uv: number[] = []
  const vertex = (i: number, radius: number, z: number, edge: number, side: number) => {
    const a = (i + .5) * Math.PI / 3
    position.push(Math.cos(a) * radius, Math.sin(a) * radius, z)
    uv.push(edge, side)
  }
  const face = (i: number) => vertex(i, .908, 0, 0, 0)
  const bevel = (i: number) => vertex(i, .969, -.06, 1, .2)
  const base = (i: number) => vertex(i, .969, -.32, 0, 1)
  const strip = (i: number, a: typeof face, b: typeof face) => {
    a(i); b(i); b(i + 1)
    b(i + 1); a(i + 1); a(i)
  }
  for (let i = 0; i < 6; i++) {
    vertex(0, 0, 0, 0, 0)
    face(i); face(i + 1)
    strip(i, face, bevel)
    strip(i, bevel, base)
  }
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return geometry
}

export function renderTiles(canvas: HTMLCanvasElement, image: HTMLImageElement, reduced: boolean,
  entrance: MotionValue<number>, departure: MotionValue<number>, ready: () => void, fail: () => void) {
  const link = canvas.closest('a')!
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  const camera = new Camera()
  const scene = new Scene()
  const geometry = hexagon()
  const texture = new Texture(image)
  texture.needsUpdate = true
  const target = new Vector2()
  const uniforms = {
    artwork: { value: texture }, grid: { value: new Vector2() }, aspect: { value: 2 },
    cursor: { value: new Vector2() }, hover: { value: 0 }, travel: { value: 0 }, clockTime: { value: 0 },
    assembly: { value: 1 },
  }
  const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: DoubleSide })
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  scene.add(mesh)
  let hover = 0, frame = 0, last = 0, visible = false, shown = false, failed = false
  const fallback = () => { failed = true; cancelAnimationFrame(frame); fail() }
  renderer.debug.onShaderError = fallback
  function paint(now: number) {
    frame = 0
    if (failed || document.hidden || departure.get() >= .9) return
    // Warm the shaders and photo once near the last slide, before a fast
    // scroll can expose the static fallback. Stay idle until the reveal.
    const inShot = visible && (reduced || entrance.get() > 0)
    if (shown && !inShot) return
    if (inShot && !reduced) frame = requestAnimationFrame(paint)
    const moving = hover || entrance.get() < 1 || departure.get() > .001
    if (last && now - last < (moving ? 15 : 32)) return
    const dt = last ? Math.min((now - last) / 1000, .08) : .016
    last = now
    const ease = 1 - Math.exp(-dt * 7)
    uniforms.clockTime.value += dt
    uniforms.hover.value += ease * (hover - uniforms.hover.value)
    uniforms.cursor.value.lerp(target, ease)
    uniforms.assembly.value = reduced ? 1 : entrance.get()
    uniforms.travel.value = reduced ? 0 : departure.get()
    renderer.render(scene, camera)
    if (!shown && !failed) {
      ready()
      shown = true
    }
  }
  function sync() {
    cancelAnimationFrame(frame)
    last = 0
    if ((visible || !shown) && !document.hidden && !failed) frame = requestAnimationFrame(paint)
  }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const cols = Math.max(23, Math.min(49, Math.round(w / 18))) | 1
    const rows = Math.round(.89 * (cols - .5) / (.933 * .866 * w / h)) | 1
    uniforms.grid.value.set(cols, rows)
    uniforms.aspect.value = w / h
    geometry.instanceCount = cols * rows
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(1_550_000 / (w * h))))
    renderer.setSize(w, h, false)
    sync()
  }
  function point(event: PointerEvent) {
    if (reduced) return
    const rect = canvas.getBoundingClientRect()
    target.set((event.clientX - rect.left) / rect.width - .5, .5 - (event.clientY - rect.top) / rect.height)
    hover = 1
  }
  function leave() { hover = 0; target.set(0, 0) }
  const resize = new ResizeObserver(size)
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
  const stop = departure.on('change', value => { if (!frame && value < .9) sync() })
  const stopAssembly = entrance.on('change', value => { if (!frame && value > 0) sync() })
  size()
  resize.observe(canvas)
  observer.observe(canvas)
  document.addEventListener('visibilitychange', sync)
  canvas.addEventListener('webglcontextlost', fallback)
  link.addEventListener('pointermove', point)
  link.addEventListener('pointerleave', leave)
  return () => {
    stop()
    stopAssembly()
    cancelAnimationFrame(frame)
    observer.disconnect()
    resize.disconnect()
    document.removeEventListener('visibilitychange', sync)
    canvas.removeEventListener('webglcontextlost', fallback)
    link.removeEventListener('pointermove', point)
    link.removeEventListener('pointerleave', leave)
    geometry.dispose()
    material.dispose()
    texture.dispose()
    renderer.dispose()
  }
}
