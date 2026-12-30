// Each instance is a solid hexagon. Coordinates use the panel width as
// the unit so the same lattice works in both landscape and portrait.
uniform vec2 grid;
uniform float aspect, cycle, travel, hover, assembly;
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
  float width = min(1., 1. / aspect);

  // Put a cell directly under the fixed star. Neighbours at the same
  // lattice distance turn together, forming six sides at each crest.
  vec2 origin = vec2(0., -.05 / aspect);
  float rowStep = pitch * .8660254;
  float j = row - (grid.y - 1.) * .5 - round(origin.y / rowStep);
  vec2 center = origin + vec2((col - (grid.x - 1.) * .5 + .5 * mod(j, 2.)) * pitch, j * rowStep);
  vec2 surface = center * vec2(1., aspect);
  vec2 delta = (center - origin) / width;
  vec2 radial = delta / max(length(delta), .0001);
  vec2 q = abs(delta);
  float hex = max(q.x + .57735 * q.y, 1.1547 * q.y);
  float distanceOut = mix(hex, length(q) * 1.07, .35 * smoothstep(.12, .94, hex));
  // The signed distance to the nearest pulse wraps only where the
  // lattice is flat. Both the rise and the slope vanish at that seam.
  float spacing = aspect > 1. ? .79 : .59;
  float d = spacing * (fract(distanceOut / spacing - cycle) - .5);
  float slope = d / .098;
  float ridge = exp(-.5 * slope * slope);
  float gilding = exp(-.5 * d * d / (.052 * .052));
  float bank = slope * ridge * 1.64872;
  float pulse = smoothstep(0., .073, length(delta)) * (1. - .75 * travel);
  vec2 touch = (center - cursor * vec2(1., 1. / aspect)) / width;
  float pressure = hover * exp(-dot(touch, touch) * 13.);

  // Preserve the portrait and her star without breaking the moving ring.
  vec2 extent = aspect > 1. ? vec2(1.045,1.855) : vec2(.55,.976);
  vec2 focus = aspect > 1. ? vec2(.5, .575) : vec2(.611,.54);
  vec2 photoCenter = focus + center * extent;
  vec2 scale = vec2(1.777, 1.);
  float portrait = length((photoCenter - vec2(.612, .856)) * scale);
  float star = length((photoCenter - vec2(.762, .85)) * scale);
  float still = max(1. - smoothstep(.062, .148, portrait),
                    .82 * (1. - smoothstep(.05, .135, star)));
  still *= 1. - smoothstep(.05, .45, travel);

  // Scrub only the arrival and departure. Once assembled the surface
  // breathes slowly, independently of the outward pulse and hover.
  float delay = .46 * length(surface) + .14 * seed;
  float loose = 1. - smoothstep(delay, delay + .54, assembly);
  float border = max(abs(surface.x) * 2.12, abs(surface.y) * 2.24);
  float fray = smoothstep(.86, 1.03, border);
  float tilt = bank * pulse * (1.2 + .14 * seed) * (1. - .84 * still)
             + .08 * (seed - .5) + fray * (.36 + .63 * seed)
             + pressure * .26 * sin(16. * length(touch) - 8. * cycle)
             + travel * (1.4 + seed * .9) - loose * (1.1 + seed * .62);
  float c = cos(tilt), s = sin(tilt);
  vec3 local = position * radius * (1. - .11 * fray - .05 * abs(bank) * (1. - still) + .059 * still);
  local *= 1. - .48 * loose;
  float axis = dot(local.xy, radial);
  vec2 offset = local.xy + radial * (axis * (c - 1.) - s * local.z);
  float lift = (.054 * ridge - .013 * abs(bank)) * (1. - .67 * still) + .022 * pressure;
  float z = axis * s + local.z * c + width * lift;
  vec2 xy = center + offset + radial * radius * (fray * seed + travel * (seed * 6. + 4.));
  xy += loose * width * (.08 + .14 * seed) * (radial * .52 + vec2(-radial.y, radial.x));
  z -= .22 * loose;
  float breath = cycle * 3.141593;
  xy -= origin;
  xy *= vec2(.958 - .043 * cos(breath - .69), .954 - .055 * cos(breath + .44));
  xy.y += width * (.019 * sin(7. * center.x + breath * 2.) + .025 * center.x * sin(breath));
  xy += origin;
  photoUV = photoCenter + local.xy * extent + radial * s * .009;
  photoUV += vec2(.006 * sin(breath), .013 * cos(breath + 4. * center.x));

  // Gold rides on the bevels. The two slopes turn edge-on into shadow,
  // leaving the illustration continuous between successive wavefronts.
  float turn = abs(s);
  float facet = dot(local.xy / radius, vec2(-.45, .89));
  float glint = .55 + .45 * sin(3.6 * cycle + seed * 15. + 3. * radial.y);
  vec3 metal = mix(vec3(.98,.69,.34), vec3(.64,.86,1.), smoothstep(.67,.92,seed));
  float edge = uv.x * (1. - .88 * still);
  float polish = gilding * (.72 + .28 * glint) * (1. - .45 * still);
  light = metal * (edge * (.045 + polish * (.7 + .55 * facet) + turn * (.045 + .18 * glint))
         + polish * glint * glint * .22 + uv.y * turn * (.021 + .17 * glint * glint));
  light *= 1. - .8 * fray;
  exposure = (.69 + .07 * seed + hover * .06 + .12 * pressure) * (1. - .78 * turn)
           * (1. - .66 * fray) * mix(1., .13, uv.y);
  exposure = mix(exposure, .96, still * .91);
  light += vec3(.32, .83, 1.) * loose * (1. - loose) * (.4 + edge);
  gl_Position = vec4(xy * vec2(2., 2. * aspect), -z, 1. - .62 * z);
}
