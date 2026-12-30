import {
  Camera, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry,
  Mesh, Scene, ShaderMaterial, Texture, Vector2, WebGLRenderer,
} from 'three'
import type { MotionValue } from 'framer-motion'
import { TileWake } from './TileWake'
import vertexShader from './tiles.vert?raw'
import fragmentShader from './tiles.frag?raw'

const pulsePeriod = 2.77

function hexagon() {
  const geometry = new InstancedBufferGeometry()
  // Share the centre and the six vertices on each rim across all 30
  // triangles. The water displacement runs once per shared vertex.
  const position = [0, 0, 0], uv = [0, 0], indices: number[] = []
  for (let i = 0; i < 6; i++) {
    const a = (i + .5) * Math.PI / 3
    const x = Math.cos(a), y = Math.sin(a)
    position.push(x * .884, y * .884, 0, x * .956, y * .956, -.075, x * .956, y * .956, -.48)
    uv.push(0, 0, 1, .2, 0, 1)
    const face = 1 + i * 3, next = 1 + ((i + 1) % 6) * 3
    indices.push(0, face, next)
    for (let j = 0; j < 2; j++) {
      const b = face + j, c = next + j
      indices.push(b, b + 1, c + 1, c + 1, c, b)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return geometry
}

export function renderTiles(canvas: HTMLCanvasElement, image: HTMLImageElement, reduced: boolean,
  entrance: MotionValue<number>, departure: MotionValue<number>, ready: () => void, fail: () => void) {
  const link = canvas.closest('a')!
  const star = link.querySelector<SVGPathElement>('.depths-type svg path')
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  const camera = new Camera()
  const scene = new Scene()
  const texture = new Texture(image)
  texture.needsUpdate = true
  const uniforms = {
    artwork: { value: texture }, grid: { value: new Vector2() }, aspect: { value: 2 },
    travel: { value: 0 }, cycle: { value: 0 }, assembly: { value: 1 },
  }
  const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: DoubleSide })
  const mesh = new Mesh(hexagon(), material)
  mesh.frustumCulled = false
  scene.add(mesh)
  let frame = 0, last = 0, visible = false, shown = false, failed = false
  let wake: TileWake | undefined
  let pointer: PointerEvent | undefined
  function point(event: PointerEvent) {
    if (!reduced && event.pointerType !== 'touch' && event.isPrimary) pointer = event
  }
  function leave() {
    pointer = undefined
    wake?.leave()
  }
  function clearWake() {
    pointer = undefined
    if (!wake) return
    wake.clear()
    mesh.geometry.getAttribute('wake').needsUpdate = true
  }
  const fallback = () => {
    failed = true
    cancelAnimationFrame(frame)
    star?.style.removeProperty('fill-opacity')
    fail()
  }
  renderer.debug.onShaderError = fallback
  function paint(now: number) {
    frame = 0
    if (failed || !wake || document.hidden) return
    // Warm the shaders and photo once near the last slide, before a fast
    // scroll can expose the static fallback. Stay idle until the reveal.
    const inShot = visible && (reduced || entrance.get() > 0)
    if (departure.get() >= .9 || (shown && !inShot)) {
      clearWake()
      return
    }
    if (inShot && !reduced) frame = requestAnimationFrame(paint)
    // The travelling edge crosses individual rows even without pointer input.
    if (last && now - last < 15) return
    const dt = last ? Math.min((now - last) / 1000, .2) : 0
    last = now
    // Start mid-wave even on a still frame. The star and honeycomb
    // share one clock so they stay in sync after the page is hidden.
    const cycle = uniforms.cycle.value += dt / pulsePeriod
    if (pointer) {
      // Use the transformed rectangle once per frame, including while the
      // portal is still scaling up from the gallery.
      const rect = canvas.getBoundingClientRect()
      if (rect.width && rect.height) {
        wake.stroke((pointer.clientX - rect.left - rect.width / 2) / rect.width,
          (rect.top + rect.height / 2 - pointer.clientY) / rect.width, dt)
      }
      pointer = undefined
    }
    if (wake.advance(dt)) mesh.geometry.getAttribute('wake').needsUpdate = true
    if (star && !reduced) {
      const flash = .5 - .5 * Math.cos(2 * Math.PI * cycle)
      star.style.fillOpacity = (.64 + .36 * flash ** 4).toFixed(2)
    }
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
    frame = 0
    if (document.hidden || !visible) clearWake()
    last = 0
    if ((visible || !shown) && !document.hidden && !failed) frame = requestAnimationFrame(paint)
  }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const cols = Math.max(23, Math.min(43, Math.round(w / 18))) | 1
    const rows = Math.round(.89 * (cols - .5) / (.933 * .866 * w / h)) | 1
    const grid = uniforms.grid.value
    if (!wake || grid.x !== cols || grid.y !== rows || uniforms.aspect.value !== w / h) {
      if (wake) {
        mesh.geometry.dispose()
        mesh.geometry = hexagon()
      }
      grid.set(cols, rows)
      uniforms.aspect.value = w / h
      wake = new TileWake(cols, rows, w / h)
      mesh.geometry.instanceCount = cols * rows
      mesh.geometry.setAttribute('center', new InstancedBufferAttribute(wake.centers, 2))
      mesh.geometry.setAttribute('wake', new InstancedBufferAttribute(wake.motion, 4).setUsage(DynamicDrawUsage))
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(1_550_000 / (w * h))))
    renderer.setSize(w, h, false)
    sync()
  }
  const resize = new ResizeObserver(size)
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
  const stop = departure.on('change', value => { if (!frame && value < .9) sync() })
  const stopAssembly = entrance.on('change', value => { if (!frame && value > 0) sync() })
  size()
  resize.observe(canvas)
  observer.observe(canvas)
  document.addEventListener('visibilitychange', sync)
  canvas.addEventListener('webglcontextlost', fallback)
  link.addEventListener('pointerenter', point)
  link.addEventListener('pointermove', point)
  link.addEventListener('pointerleave', leave)
  link.addEventListener('pointercancel', leave)
  window.addEventListener('blur', leave)
  return () => {
    star?.style.removeProperty('fill-opacity')
    stop()
    stopAssembly()
    cancelAnimationFrame(frame)
    observer.disconnect()
    resize.disconnect()
    document.removeEventListener('visibilitychange', sync)
    canvas.removeEventListener('webglcontextlost', fallback)
    link.removeEventListener('pointerenter', point)
    link.removeEventListener('pointermove', point)
    link.removeEventListener('pointerleave', leave)
    link.removeEventListener('pointercancel', leave)
    window.removeEventListener('blur', leave)
    mesh.geometry.dispose()
    material.dispose()
    texture.dispose()
    renderer.dispose()
  }
}
