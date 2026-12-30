import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute,
  Group, Mesh, Points, ShaderMaterial, Vector2,
} from 'three'

const tau = Math.PI * 2

// Stitch uneven rings together, sharing normals across the polished ridges.
// The core and all the blades use one mesh, with a second one for the debris.
function crystalGeometry(random: () => number, debris: boolean) {
  const vertices: number[] = []
  const indices: number[] = []
  function loft(rows: number, sides: number, addPoint: (row: number, phi: number) => void) {
    const start = vertices.length / 3
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < sides; i++) {
        addPoint(row, tau * i / sides)
        if (row === 0) continue
        const a = start + row * sides + i
        const b = start + row * sides + (i + 1) % sides
        indices.push(a - sides, a, b, b, b - sides, a - sides)
      }
    }
  }

  if (!debris) {
    loft(52, 9, (row, phi) => {
      const y = (row - 25.5) * .3
      const theta = phi + y * 1.1 + .13 * random()
      const r = .48 + .1 * Math.cos(3 * phi + y) + .17 * random() + .08 * Math.sin(6.4 * y)
      vertices.push(r * Math.cos(theta) + .1 * Math.sin(y), y + random() * .16, r * Math.sin(theta))
    })
  }

  const sections = [0, .32, .72, .93, 1]
  const profile = [.01, 1, .54, .19, .002]
  const count = debris ? 47 : 39
  for (let i = 0; i < count; i++) {
    const y = debris ? 13 * (random() - .5) : (i - count / 2) * .37
    const theta = i * 2.4 + random() * .4
    const base = debris ? 1.15 + 1.4 * random() : .19
    const scale = debris ? .036 + .17 * random() ** 3 : .7 + .49 * random()
    const rise = debris ? 1 - 2 * random() : .24 + .64 * random()
    const sweep = random() * .63 - .18
    loft(sections.length, 5, (row, phi) => {
      const t = sections[row]
      const width = profile[row] * scale * (.77 + random() * .41)
      const r = base + scale * t
      const angle = phi + .85 * t
      const side = -.39 * width * Math.sin(angle) + sweep * t * t * scale
      vertices.push(
        r * Math.cos(theta) - side * Math.sin(theta),
        y + .25 * width * Math.cos(angle) + rise * t * t * scale,
        r * Math.sin(theta) + side * Math.cos(theta),
      )
    })
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

// Analytic strip lights reflected in both the sharp and rounded faces. The
// colour shift follows the view ray, so the ribbon of light moves with depth.
const crystalVertex = /* glsl */ `
  varying vec3 eye, smoothNormal, stone;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.);
    eye = -mv.xyz;
    smoothNormal = normalMatrix * normal;
    stone = position;
    gl_Position = projectionMatrix * mv;
  }
`
const crystalFragment = /* glsl */ `
  varying vec3 eye, smoothNormal, stone;
  uniform vec3 accent;
  uniform vec2 pointer;
  uniform float time;
  void main() {
    vec3 face = normalize(cross(dFdx(eye), dFdy(eye)));
    vec3 soft = normalize(smoothNormal);
    if (dot(soft, face) < 0.) soft *= -1.;
    vec3 normal = normalize(mix(face, soft, .43));
    vec3 viewRay = normalize(eye);
    vec3 ray = reflect(-viewRay, normal);
    ray.xy += .13 * pointer;
    float rim = pow(1. - abs(dot(viewRay, normal)), 3.);
    float grain = dot(stone, vec3(5.1, 9., -7.));
    float fold = .42 * sin(grain) + .28 * sin(2.6 * grain + stone.z);
    float film = .5 + .5 * cos(5. * ray.x - 3. * ray.y + fold + .19 * time);
    vec3 orchid = mix(vec3(.2,.09,.54), vec3(.89,.27,.49), .5 + .5 * sin(grain * .35));
    vec3 cyan = mix(vec3(.12,.73,.97), accent, .41);
    vec3 tint = mix(orchid, cyan, film);
    float a = abs(ray.y - .48 * ray.x - .49 + .11 * fold);
    float b = abs(ray.x + .31 * ray.z + .36);
    float c = abs(ray.y + .74 + .18 * ray.x);
    float broad = .23 * exp(-6. * a) + .21 * exp(-5. * b) + .1 * exp(-9. * c);
    float shine = .53 * exp(-110. * a) + .32 * exp(-92. * b) + .17 * exp(-73. * c);
    vec3 colour = vec3(.003, .005, .011) + tint * (.013 + broad + .26 * rim);
    colour += shine * mix(tint, vec3(.86, .96, 1.), .73);
    colour *= (.58 + .42 * smoothstep(.4, 1.06, length(stone.xz))) * (.84 + .28 * fold);
    gl_FragColor = vec4(colour * 1.56, 1.);
    #include <colorspace_fragment>
  }
`

// A close double helix and a loose, wider ribbon use the same seed buffer.
// Keep the outer ribbon shallow so it curls behind the active card.
const dustVertex = /* glsl */ `
  attribute float seed;
  uniform float time, turn, pixelScale;
  uniform vec2 pointer;
  uniform vec3 accent;
  varying vec3 tint;
  varying float energy, glint;
  void main() {
    float phase = 6.283185 * position.x;
    float lane = step(.5, seed);
    float width = position.z * position.z;
    vec3 p;
    if (position.y < .56) {
      float h = 14. * fract(position.x + time * .009) - 7.;
      float theta = 1.55 * h + 3.14 * lane + .18 * time + .7 * turn + width * 1.2;
      float r = 1. + .23 * sin(h * 2.4 + time * .21) + .66 * width;
      p = vec3(cos(theta) * r, h, sin(theta) * r);
    } else {
      float theta = phase + .09 * time + turn * .25 + width * .5;
      float r = 6.2 + 2.5 * width;
      p = vec3(r * cos(theta), (lane - .5) * 5.9 + 1.7 * sin(theta * 2. + .3 * time)
              + 1.3 * sin(theta) + (position.y - .78) * (1.4 + 5. * width), 2.3 * sin(theta));
    }
    p += vec3(sin(phase * 13. + time), cos(seed * 97. + time * .54), 0.) * (.06 + width * .24);
    p.xy += pointer * .072 * p.z;
    float flash = .5 + .5 * sin(seed * 71. + time * (1. + position.x * 1.5));
    glint = pow(width, 14.) * pow(flash, 5.);
    vec3 cool = mix(vec3(.075, .51, .94), accent, .68);
    vec3 warm = mix(vec3(.83,.17,.36), vec3(1.,.7,.28), position.x);
    tint = mix(cool, warm, smoothstep(.45,.88,seed));
    energy = (.17 + .38 * flash + .45 * glint) * mix(1., .46, smoothstep(1.,5.,abs(p.x)));
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = pixelScale * (1.8 + 5.5 * width + 16. * glint);
  }
`
const dustFragment = /* glsl */ `
  varying vec3 tint;
  varying float energy, glint;
  void main() {
    vec2 p = abs(gl_PointCoord * 2. - 1.);
    float d = dot(p,p);
    float star = exp(-30. * min(p.x, p.y)) * max(0., 1. - d);
    float alpha = energy * (exp(-d * (3.5 + glint * 31.)) + glint * star);
    gl_FragColor = vec4(tint + glint * .62, alpha);
    #include <colorspace_fragment>
  }
`

export function createPrism(compact: boolean) {
  let seed = 8217
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const group = new Group()
  const uniforms = {
    time: { value: 0 }, turn: { value: 0 }, accent: { value: new Color(0x8adfff) },
    pointer: { value: new Vector2() }, pixelScale: { value: 1 },
  }
  const surface = new ShaderMaterial({
    uniforms, vertexShader: crystalVertex, fragmentShader: crystalFragment, side: DoubleSide,
  })
  const spine = new Mesh(crystalGeometry(random, false), surface)
  const shards = new Mesh(crystalGeometry(random, true), surface)
  const count = compact ? 1800 : 4200
  const grains = new BufferGeometry()
  grains.setAttribute('position', new Float32BufferAttribute(Array.from({ length: count * 3 }, random), 3))
  grains.setAttribute('seed', new Float32BufferAttribute(Array.from({ length: count }, random), 1))
  const glow = new ShaderMaterial({
    uniforms, vertexShader: dustVertex, fragmentShader: dustFragment,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  })
  const dust = new Points(grains, glow)
  dust.frustumCulled = false
  const size = new Vector2()
  dust.onBeforeRender = renderer => {
    uniforms.pixelScale.value = Math.max(.72, Math.min(2, renderer.getDrawingBufferSize(size).y / 830))
  }
  group.add(spine, shards, dust)

  return {
    group,
    update(time: number, angle: number, accent: Color, pointerX: number, pointerY: number) {
      uniforms.time.value = time
      uniforms.turn.value = angle
      uniforms.accent.value.copy(accent)
      uniforms.pointer.value.set(pointerX, pointerY)
      spine.rotation.y = .13 * time + angle * .56 + .09 * pointerX
      shards.rotation.y = -.094 * time + angle * .8 - .12 * pointerX
      shards.position.y = .13 * Math.sin(time * .44)
    },
    dispose() {
      group.clear()
      spine.geometry.dispose()
      shards.geometry.dispose()
      grains.dispose()
      surface.dispose()
      glow.dispose()
    },
  }
}
