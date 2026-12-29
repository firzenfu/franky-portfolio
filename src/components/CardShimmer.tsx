import { useLayoutEffect, useRef } from 'react'
import type { MotionValue } from 'framer-motion'
import { useMediaQuery } from '../hooks/useMediaQuery'

const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(p, 0., 1.);
  uv = p * vec2(.5, -.5) + .5;
}`

const fragment = `#version 300 es
precision highp float;
uniform sampler2D art;
uniform vec2 trail[5];
uniform float fade;
in vec2 uv;
out vec4 pixel;
void main() {
  const vec2 aspect = vec2(1.777, 1.);
  vec2 bend = vec2(0.);
  float light = 0.;
  for (int i = 0; i < 4; ++i) {
    vec2 offset = (uv - trail[i]) * aspect;
    vec2 velocity = (trail[i] - trail[i + 1]) * aspect;
    vec2 flow = velocity / (.036 + length(velocity));
    float lens = max(0., 1. - 48. * dot(offset, offset));
    float weight = lens * lens * (1. - .19 * float(i));
    light += weight * (.11 + .43 * length(flow));
    bend += weight * (offset * (.009 + .035 * length(flow)) - .003 * flow);
  }
  if (light < .002) discard;
  vec2 refractUV = fade * bend / aspect;
  vec3 col = vec3(texture(art, uv + refractUV * 1.6).r,
                  texture(art, uv + refractUV).g,
                  texture(art, uv + refractUV * .4).b);
  vec3 sheen = .5 + .5 * cos(vec3(2., 0., -1.4) + (bend.x - bend.y) * 670.);
  float alpha = fade * min(.78, light);
  pixel = vec4((col + .115 * sheen) * alpha, alpha);
}`

function createRenderer(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false })
  if (!gl) return
  const program = gl.createProgram()
  if (!program) return
  const texture = gl.createTexture()
  const dispose = () => {
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(null)
    gl.deleteProgram(program)
    gl.deleteTexture(texture)
  }
  try {
    const attach = (type: number, source: string) => {
      const shader = gl.createShader(type)
      if (!shader) return
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    attach(gl.VERTEX_SHADER, vertex)
    attach(gl.FRAGMENT_SHADER, fragment)
    gl.linkProgram(program)
    if (!texture || !gl.getProgramParameter(program, gl.LINK_STATUS)) return dispose()
    gl.useProgram(program)
    const points = gl.getUniformLocation(program, 'trail[0]')
    const opacity = gl.getUniformLocation(program, 'fade')
    const w = canvas.width = image.naturalWidth
    const h = canvas.height = image.naturalHeight
    gl.viewport(0, 0, w, h)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    if (gl.getError() !== gl.NO_ERROR) return dispose()

    const draw = (trail: Float32Array, fade: number) => {
      gl.clear(gl.COLOR_BUFFER_BIT)
      if (fade <= 0) return
      // Only shade the small area covered by the moving lens and its wake.
      let left = 1, right = 0, top = 1, bottom = 0
      for (let i = 0; i < trail.length; i += 2) {
        left = Math.min(left, trail[i])
        right = Math.max(right, trail[i])
        top = Math.min(top, trail[i + 1])
        bottom = Math.max(bottom, trail[i + 1])
      }
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor((left - .09) * w, (1 - bottom - .15) * h, (right - left + .18) * w, (bottom - top + .3) * h)
      gl.uniform2fv(points, trail)
      gl.uniform1f(opacity, fade)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.disable(gl.SCISSOR_TEST)
    }
    return { draw, dispose }
  } catch {
    dispose()
  }
}

export function CardShimmer({ src, position }: { src: string; position: MotionValue<number> }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const enabled = useMediaQuery('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')

  useLayoutEffect(() => {
    const canvas = ref.current
    const sky = canvas?.parentElement
    if (!enabled || !canvas || !sky) return
    const trail = new Float32Array(10)
    let renderer: ReturnType<typeof createRenderer>
    let frame = 0, previous = 0, lastMove = 0
    const animate = (now: number) => {
      frame = 0
      const fade = Number.isInteger(position.get()) ? Math.max(0, 1 - Math.max(0, now - lastMove) / 460) : 0
      renderer?.draw(trail, fade * fade)
      if (fade <= 0) return
      const follow = 1 - Math.exp(-Math.max(0, now - previous) / 35)
      previous = now
      for (let i = trail.length - 1; i >= 2; --i) trail[i] += (trail[i - 2] - trail[i]) * follow
      frame = requestAnimationFrame(animate)
    }
    const image = new Image()
    image.onload = () => {
      renderer = createRenderer(canvas, image)
      if (renderer) frame = requestAnimationFrame(animate)
    }
    const move = (event: PointerEvent) => {
      if (!event.isPrimary || event.pointerType === 'touch' || !Number.isInteger(position.get())) return
      const rect = sky.getBoundingClientRect()
      const x = (event.clientX - rect.left) / rect.width
      const y = (event.clientY - rect.top) / rect.height
      if (x < .2 || x > .8 || y < .04 || y > .94) return
      const now = performance.now()
      if (now - lastMove > 250 || !lastMove) {
        for (let i = 2; i < trail.length; i += 2) trail.set([x, y], i)
        previous = now
      }
      if (!lastMove) image.src = src
      lastMove = now
      trail.set([x, y])
      if (renderer && !frame) frame = requestAnimationFrame(animate)
    }
    sky.addEventListener('pointermove', move, { passive: true })
    return () => {
      sky.removeEventListener('pointermove', move)
      image.onload = null
      cancelAnimationFrame(frame)
      renderer?.dispose()
    }
  }, [enabled, src, position])

  return enabled ? <canvas ref={ref} className="card-shimmer" aria-hidden="true" /> : null
}
