import {
  CanvasTexture, Color, DataTexture, DoubleSide, FramebufferTexture, LinearFilter, Mesh, PerspectiveCamera,
  PlaneGeometry, Quaternion, Raycaster, RGFormat, Scene, ShaderMaterial, TextureLoader, Vector2, WebGLRenderer,
} from 'three'
import type { MotionValue } from 'framer-motion'
import { scenes } from './projects'
import { createPrism } from './prism'
import { GlassWake } from './GlassWake'
import { fillDistance } from './flight'
import { submerged } from '../depths/dive'
import glass from './glass.frag?raw'

const turn = 2 * Math.PI / scenes.length
const colors = scenes.map(scene => new Color(scene.color))
const vertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`

// One small type plate per work, projected onto the glass. The real heading
// and all navigation remain in the DOM even when the GPU is unavailable.
function makeLettering(title: string) {
  const plate = document.createElement('canvas')
  plate.width = 1550
  plate.height = 1000
  const ctx = plate.getContext('2d')!
  ctx.translate(775, 500)
  ctx.fillStyle = '#f3fcff'
  ctx.shadowColor = '#061121'
  ctx.shadowBlur = 18
  ctx.textAlign = 'center'
  ctx.beginPath()
  ctx.moveTo(0, -182)
  ctx.quadraticCurveTo(3, -143, 40, -142)
  ctx.quadraticCurveTo(3, -139, 0, -102)
  ctx.quadraticCurveTo(-3, -139, -40, -142)
  ctx.quadraticCurveTo(-3, -143, 0, -182)
  ctx.fill()
  ctx.font = '400 38px "Manrope Variable", sans-serif'
  ctx.fillText('A S T R A L', 0, -49)
  ctx.font = '400 156px Consolas, "Liberation Mono", monospace'
  ctx.fillText(title.toUpperCase(), 0, 112, 1350)
  const texture = new CanvasTexture(plate)
  texture.anisotropy = 4
  return texture
}

export interface Ring {
  focus: (index: number, progress: number) => void
  pause: (paused: boolean) => void
  dispose: () => void
}

export function createRing(canvas: HTMLCanvasElement, position: MotionValue<number>, arrival: MotionValue<number>,
  departure: MotionValue<number>, select: (index: number) => void, ready: () => void, fail: () => void): Ring {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' })
  renderer.autoClear = false
  renderer.debug.onShaderError = (_gl, program, vs, fs) => {
    console.error('Gallery shader', _gl.getProgramInfoLog(program), _gl.getShaderInfoLog(vs), _gl.getShaderInfoLog(fs))
    fail()
  }
  const camera = new PerspectiveCamera(2 * Math.atan(1 / 3) * 180 / Math.PI, 1, .1, 60)
  camera.position.z = 15
  const backdrop = new Scene()
  const foreground = new Scene()
  const prism = createPrism(canvas.clientWidth < 800)
  backdrop.add(prism.group)
  const plate = new PlaneGeometry(1, 1)
  const loader = new TextureLoader()
  const pointer = new Vector2()
  const target = new Vector2()
  const screenSize = new Vector2()
  const raycaster = new Raycaster()
  const identity = new Quaternion()
  const accent = new Color()
  const behind = { value: new FramebufferTexture(1, 1) }
  const wakes = scenes.map(() => new GlassWake())
  const cards = scenes.map((scene, index) => {
    const wake = wakes[index]
    const slopes = new DataTexture(wake.slopes, wake.width, wake.height, RGFormat)
    slopes.minFilter = slopes.magFilter = LinearFilter
    slopes.needsUpdate = true
    const loaded = { value: 0 }
    const artwork = loader.load(scene.image, () => { loaded.value = 1 }, undefined, fail)
    const { x, y, w, h, fit } = scene.preview
    artwork.anisotropy = 4
    const material = new ShaderMaterial({
      vertexShader: vertex, fragmentShader: glass, side: DoubleSide,
      transparent: true, depthWrite: false, forceSinglePass: true,
      uniforms: {
        behind, loaded, artwork: { value: artwork }, lettering: { value: makeLettering(scene.title) },
        crop: { value: [x, 1 - y - h, w, h] }, fit: { value: fit },
        screenSize: { value: screenSize }, pointer: { value: pointer },
        spot: { value: new Vector2(.5, .5) }, slopes: { value: slopes }, rippling: { value: false },
        accent: { value: colors[index].clone().convertLinearToSRGB() },
        hover: { value: 0 }, time: { value: 0 }, facing: { value: 0 }, flight: { value: 0 },
      },
    })
    const card = new Mesh(plate, material)
    foreground.add(card)
    return card
  })

  let width = 0, height = 0, compact = false, cardWidth = 0, radius = 0
  let frame = 0, previous = 0, time = 0, current = position.get(), zoom = 0, hover = -1
  let tracking = false, moved = false
  let subject = -1
  let visible = false, paused = false, disposed = false, shown = false, compiled = false
  const resize = () => {
    leave()
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    const aspect = width / height
    compact = aspect <= 1.2 || (width <= 735 && height >= 500)
    // Camera sees ten units of height at the spine, seven at the front card.
    const fraction = compact ? Math.min(.78 * aspect, .67) : Math.min(.46 * aspect, .84)
    cardWidth = 7 * fraction
    radius = compact ? 5.05 * aspect : Math.min(3.64 * aspect, 8.25)
    const span = compact ? Math.min(1, aspect * 1.23) : 1.13
    prism.group.scale.set(span, 1, span)
    camera.aspect = aspect
    camera.setViewOffset(width, height, compact ? 0 : -width * .038, height * (compact ? .14 : .014), width, height)
    renderer.setPixelRatio(Math.min(1.75, devicePixelRatio || 1, Math.sqrt(1900000 / (width * height))))
    renderer.setSize(width, height, false)
    renderer.getDrawingBufferSize(screenSize)
    behind.value.dispose()
    behind.value = new FramebufferTexture(screenSize.x, screenSize.y)
    behind.value.minFilter = behind.value.magFilter = LinearFilter
  }
  function paint(now: number) {
    frame = 0
    if (disposed || !visible || paused || document.hidden || !width || !height) return
    const destination = position.get()
    const rising = 1 - arrival.get()
    const descent = departure.get() / submerged
    if (descent >= 1 || (rising > .9 && shown)) {
      if (descent >= 1) current = destination
      resetGlass()
      return
    }
    // Always take the shorter arc, including the seam between cards 5 and 1.
    let delta = destination - current
    delta -= Math.round(delta / scenes.length) * scenes.length
    // Let the slow rotation and dust idle at 30fps. Resume full speed on
    // input and throughout each turn or camera move.
    const idle = Math.abs(delta) < .001 && rising < .001 && descent < .001 && zoom === 0 &&
      !moved && !wakes.some(wake => wake.active) && pointer.distanceToSquared(target) < .0001
    if (previous && now - previous < (idle ? 32 : 15)) {
      frame = requestAnimationFrame(paint)
      return
    }
    const dt = previous ? Math.min(.08, (now - previous) / 1000) : .016
    previous = now
    time += dt
    current += Math.abs(delta) < .0003 ? delta : delta * (1 - Math.exp(-dt * 11))
    pointer.lerp(target, 1 - Math.exp(-dt * 6))
    const phase = (current % scenes.length + scenes.length) % scenes.length
    const lower = Math.floor(phase)
    accent.copy(colors[lower]).lerp(colors[(lower + 1) % scenes.length], phase - lower)
    // Back away and drop below the ring as the water rises. The phone
    // framing already puts the front card higher, so it needs less lift.
    const dive = descent * descent * (3 - 2 * descent)
    camera.position.y = rising * (compact ? 4.9 : 4.55) - dive * (compact ? 2.1 : 3.08)
    camera.position.z = 15 + rising * (compact ? 1.4 : -.35) + dive * 6
    prism.update(time, -current * turn - rising * 2.8 - dive * 2.16, accent, pointer.x, pointer.y)
    cards.forEach((card, index) => {
      const theta = (index - current) * turn - rising * (compact ? .08 : .15) - dive * (compact ? .1 : .23)
      const cos = Math.cos(theta)
      const sin = Math.sin(theta)
      const facing = Math.pow(Math.max(0, cos), 3)
      const drift = Math.sin(time * .57 + index * 2.37)
      const left = compact ? 0 : Math.max(0, -sin)
      card.position.set(sin * radius * (1 - .12 * left), -1.21 * (1 - cos) + .054 * drift, 4.5 - (1 - cos) * (compact ? 4 : 6))
      card.rotation.set(.034 + pointer.y * .085 - rising * .22 + dive * .24, theta - sin * .42 - .05 + .1 * pointer.x,
        -.023 + .011 * drift + pointer.x * .012 + .27 * rising - dive * .16, 'YXZ')
      card.scale.set(cardWidth, cardWidth / 1.55, 1)
      const u = card.material.uniforms
      // Fly only the selected pane to the lens. The camera's off-centre
      // view normally leaves room for the finder and the phone controls.
      const selected = index === subject
      card.visible = selected || zoom < .5
      u.flight.value = selected ? zoom : -zoom
      if (selected && zoom > 0) {
        const distance = fillDistance(cardWidth, camera.aspect, u.fit.value)
        const span = distance * 2 / 3
        card.position.x += ((compact ? 0 : -.038 * camera.aspect * span) - card.position.x) * zoom
        card.position.y += (camera.position.y - (compact ? .14 : .014) * span - card.position.y) * zoom
        card.position.z += (camera.position.z - distance - card.position.z) * zoom
        card.quaternion.slerp(identity, zoom)
      }
      u.time.value = time + index
      u.facing.value = facing
    })

    renderer.clear()
    renderer.render(backdrop, camera)
    // Retain crystal depth for the back cards and refract the exact same
    // frame on the front ones. No CPU readback or external environment map.
    renderer.copyFramebufferToTexture(behind.value)
    updateGlass(dt)
    renderer.render(foreground, camera)
    if (!shown && cards[Math.round(destination)].material.uniforms.loaded.value) {
      shown = true
      ready()
    }
    frame = requestAnimationFrame(paint)
  }

  function sync() {
    cancelAnimationFrame(frame)
    frame = previous = 0
    if (visible && !paused && !disposed && !document.hidden) {
      if (compiled) frame = requestAnimationFrame(paint)
    } else resetGlass()
  }
  function coordinates(event: MouseEvent, point: Vector2) {
    const rect = canvas.getBoundingClientRect()
    return point.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2)
  }
  function pick(point: Vector2) {
    raycaster.setFromCamera(point, camera)
    return raycaster.intersectObjects<typeof cards[number]>(cards, false).find(({ object, uv }) => {
      if (!uv || object.position.z <= -1) return false
      // Match the polished corners cut away in glass.frag.
      const x = Math.max(0, Math.abs(uv.x - .5) * 1.55 - .705)
      const y = Math.max(0, Math.abs(uv.y - .5) - .43)
      return x * x + y * y <= .07 * .07
    })
  }
  function updateGlass(dt: number) {
    // The carousel can move underneath a stationary pointer. Reproject it
    // using this frame's transforms, but only stir the water on real input.
    if (tracking) foreground.updateMatrixWorld()
    const hit = tracking ? pick(target) : undefined
    const next = hit ? cards.indexOf(hit.object) : -1
    if (next !== hover) {
      wakes[hover]?.leave()
      canvas.style.cursor = next < 0 ? '' : 'pointer'
    }
    cards.forEach((card, i) => {
      const u = card.material.uniforms
      const wake = wakes[i]
      if (next === i && hit?.uv) {
        u.spot.value.lerp(hit.uv, hover === next ? 1 - Math.exp(-dt * 32) : 1)
        if (moved) wake.stroke(hit.uv.x, hit.uv.y)
      }
      u.hover.value += ((next === i ? 1 : 0) - u.hover.value) * (1 - Math.exp(-dt * 11))
      if (wake.advance(dt)) u.slopes.value.needsUpdate = true
      u.rippling.value = wake.active
    })
    moved = false
    hover = next
  }
  function point(event: PointerEvent) {
    if (zoom > 0 || !event.isPrimary || event.pointerType === 'touch') return
    coordinates(event, target)
    tracking = moved = true
  }
  function click(event: MouseEvent) {
    const hit = pick(coordinates(event, new Vector2()))
    if (hit) select(cards.indexOf(hit.object))
  }
  function leave() {
    tracking = moved = false
    wakes[hover]?.leave()
    hover = -1
    canvas.style.cursor = ''
    target.set(0, 0)
  }
  function resetGlass() {
    leave()
    pointer.set(0, 0)
    cards.forEach((card, index) => {
      if (wakes[index].active) wakes[index].clear()
      card.material.uniforms.hover.value = 0
      card.material.uniforms.rippling.value = false
    })
  }
  const sizes = new ResizeObserver(resize)
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
  // A sticky canvas can intersect the viewport while completely clipped.
  // Wake it just before the diagonal reaches the first visible pixel.
  const stopArrival = arrival.on('change', p => {
    if (p >= .1 && !frame) sync()
  })
  const stopDeparture = departure.on('change', p => {
    if (p < submerged && !frame) sync()
  })
  resize()
  // Compile both passes while the project captures load. Keep the static
  // preview interactive until the glass and the backdrop can draw together.
  Promise.all([renderer.compileAsync(backdrop, camera), renderer.compileAsync(foreground, camera)]).then(() => {
    if (disposed) return
    compiled = true
    sync()
  }, fail)
  sizes.observe(canvas)
  observer.observe(canvas)
  canvas.addEventListener('pointerenter', point)
  canvas.addEventListener('pointermove', point)
  canvas.addEventListener('pointerleave', leave)
  canvas.addEventListener('pointercancel', leave)
  window.addEventListener('blur', leave)
  canvas.addEventListener('click', click)
  canvas.addEventListener('webglcontextlost', fail)
  document.addEventListener('visibilitychange', sync)
  return {
    focus(index, progress) {
      if (zoom === 0 && progress > 0) leave()
      subject = index
      zoom = progress
    },
    pause(value) { paused = value; sync() },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      stopArrival()
      stopDeparture()
      sizes.disconnect()
      canvas.removeEventListener('pointerenter', point)
      canvas.removeEventListener('pointermove', point)
      canvas.removeEventListener('pointerleave', leave)
      canvas.removeEventListener('pointercancel', leave)
      window.removeEventListener('blur', leave)
      leave()
      canvas.removeEventListener('click', click)
      canvas.removeEventListener('webglcontextlost', fail)
      document.removeEventListener('visibilitychange', sync)
      prism.dispose()
      plate.dispose()
      behind.value.dispose()
      for (const card of cards) {
        card.material.uniforms.slopes.value.dispose()
        card.material.uniforms.artwork.value.dispose()
        card.material.uniforms.lettering.value.dispose()
        card.material.dispose()
      }
      renderer.dispose()
    },
  }
}
