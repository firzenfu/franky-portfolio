// Each instance is a solid hexagon. Coordinates are in units of the
// panel width so the cells and ripple stay round on narrow screens.
uniform vec2 grid;
uniform float aspect, clockTime, travel, hover, assembly;
uniform vec2 cursor;
varying vec2 photoUV;
varying vec3 light;
varying float exposure;

void main() {
  float col = mod(float(gl_InstanceID), grid.x);
  float row = floor(float(gl_InstanceID) / grid.x);
  float seed = fract(52.982 * fract(.06711 * col + .00584 * row));
  float pitch = .933 / (grid.x - .5);
  float radius = pitch * .57735;
  vec2 center = vec2(col - .5 * (grid.x - .5) + .5 * mod(row, 2.),
                     (row - (grid.y - 1.) * .5) * .8660254) * pitch;
  vec2 surface = center * vec2(1., aspect);
  // The inner tiles lock first. Each loose cell follows a short spiral
  // into position as the water passes, independent of elapsed time.
  float delay = .46 * length(surface) + .14 * seed;
  float loose = 1. - smoothstep(delay, delay + .54, assembly);
  float border = max(abs(surface.x) * 2.12, abs(surface.y) * 2.24);
  float fray = smoothstep(.81, 1., border);
  float width = min(1., 1. / aspect);
  vec2 delta = (center - cursor * vec2(1., 1./aspect) * hover * .48) / width;
  float r = length(delta);
  vec2 radial = delta / max(r, .0001);
  float phase = r * 31. - clockTime * 1.36 + 6. * travel;
  float ring = .40 + .061 * sin(clockTime * .72) + .17 * travel;
  float swell = exp(-pow(abs(r - ring) * 6., 2.));
  float outside = smoothstep(.52, .98, r);
  float strength = (.10 + .9 * swell + .32 * outside) * (1. + hover * .38);
  // Anchor the quieter patches to the portrait and astrolabe in the
  // artwork, so they stay in place when the mobile crop changes.
  vec2 extent = aspect > 1. ? vec2(1.045,1.855) : vec2(.55,.976);
  vec2 focus = aspect > 1. ? vec2(.5, .575) : vec2(.611,.54);
  vec2 photoCenter = focus + center * extent;
  vec2 scale = vec2(1.777, 1.);
  float portrait = length((photoCenter - vec2(.612, .856)) * scale);
  float star = length((photoCenter - vec2(.762, .85)) * scale);
  float still = max(1. - smoothstep(.072, .179, portrait),
                    .85 * (1. - smoothstep(.062, .167, star)));
  still *= 1. - smoothstep(.05, .45, travel);
  strength *= 1. - still;
  float tilt = strength * (sin(phase) * 1.12 + .3 * (seed - .5))
             + fray * (.35 + .92 * seed) + .09 * (seed - .5);
  tilt = tilt * (1. - still) + travel * (1.4 + seed * .9) - loose * (1.1 + seed * .62);
  float c = cos(tilt), s = sin(tilt);
  vec3 local = position * radius * (1. - .15 * fray - .045 * strength + .034 * still);
  local *= 1. - .48 * loose;
  float axis = dot(local.xy, radial);
  vec2 offset = local.xy + radial * (axis * (c - 1.) - s * local.z);
  float z = axis * s + local.z * c + width * strength * .037 * cos(phase);
  vec2 xy = center + offset + radial * radius * (fray * seed + travel * (seed * 6. + 4.));
  xy += loose * width * (.08 + .14 * seed) * (radial * .52 + vec2(-radial.y, radial.x));
  z -= .22 * loose;
  photoUV = photoCenter + local.xy * extent + radial * s * .021;
  vec3 normal = vec3(-s * radial, c);
  float sparkle = pow(max(0., dot(normal, normalize(vec3(-.44,.58,.69)))), 16.);
  float edge = uv.x * (1. - still);
  vec3 hue = mix(vec3(.32,.72,.98),vec3(1.,.73,.42),smoothstep(.31,.84,seed));
  light = hue * (edge * (.16 + strength * .52) * (.22 + .77 * seed)
           + (1. - still) * sparkle * (.13 + strength * .55));
  exposure = (.73 + .10 * seed + hover * .09) * (1. - .65 * abs(s))
           * (1. - .66 * fray) * mix(1., .16, uv.y);
  exposure = mix(exposure, .99, still);
  light += vec3(.32, .83, 1.) * loose * (1. - loose) * (.4 + edge);
  gl_Position = vec4(xy * vec2(2., 2. * aspect), -z, 1. - .62 * z);
}
