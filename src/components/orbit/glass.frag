uniform sampler2D artwork, lettering, behind, slopes;
uniform vec4 crop;
uniform vec3 accent;
uniform vec2 screenSize, pointer, spot;
uniform float facing, time, loaded, hover, fit, flight;
uniform bool rippling;
varying vec2 vUv;

// One inset star per cell, with sparse four-point reflections. The field
// shifts behind the screenshot while the lettering slides in front of it.
float stardust(vec2 p) {
  vec2 grid = p * 15.;
  vec3 seed = fract(floor(grid).xyx * vec3(.1031, .1030, .0973));
  seed += dot(seed, seed.yzx + 33.33);
  seed = fract((seed.xxy + seed.yzz) * seed.zyx);
  vec2 d = abs(fract(grid) - .5 + .78 * (seed.xy - .5));
  float flash = pow(.5 + .5 * sin(time * 2.4 + seed.z * 62.), 4.);
  float core = 1. - smoothstep(.006, .065, length(d));
  float rays = exp(-105. * min(d.x, d.y) - 15. * max(d.x, d.y));
  return (.14 + .86 * flash) * (core + 1.6 * rays * step(.87, seed.z));
}

vec3 hologram(vec3 base, vec2 p, vec2 focus, float shade, float rim, float bevel) {
  // A curved strip of reflected sky travels across the foil with the hand.
  float angle = .45 + .36 * focus.y;
  float sweep = dot(p - focus, vec2(1., angle));
  float fold = sweep + .064 * sin(5. * p.y + 2. * focus.x + .6 * time);
  float veil = exp(-9. * fold * fold);
  float silk = exp(-115. * fold * fold) + .5 * exp(-570. * (fold + .16) * (fold + .16));
  float hue = .5 + .5 * sin(11. * fold - p.y * 5.2 + 3. * focus.x);
  vec3 light = mix(vec3(.53,.22,1.), vec3(.05,.97,1.), hue);
  // Replace some transmitted light where the foil reflects. Bright UI
  // captures keep their colour and detail even at the peak of the sweep.
  vec3 sky = (light - .82 * base) * (.15 * veil + .18 * silk);
  sky += stardust(p + focus * .079) * (.21 + .74 * veil) * mix(light, vec3(1.), .67);

  // Colour separation along the bevel is strongest on the near edge.
  vec2 toLight = p - focus;
  float edge = .16 + .84 * exp(-4. * dot(toLight, toLight));
  vec3 spectrum = .5 + .5 * cos(13. * sweep + vec3(0., 2.1, 4.2));
  return sky * (.24 + .76 * shade) + (.14 + .86 * spectrum) * edge * (.55 * rim + .46 * bevel);
}

vec3 capture(vec2 uv, float frost) {
  return texture2D(artwork, crop.xy + crop.zw * clamp(uv, 0., 1.), frost).rgb;
}

// Distort the title texture independently of the preview underneath.
void printTitle(inout vec3 glass, vec2 uv) {
  float side = 1. - smoothstep(.045, .72, facing);
  if (side == 0.) {
    vec4 ink = texture2D(lettering, uv);
    glass = mix(glass, ink.rgb * (.5 + .5 * facing), ink.a);
    return;
  }

  // Anchor the strokes to the centre of the title. Let neighbouring
  // letters lengthen at slightly different rates as the light passes.
  vec2 p = uv - vec2(.5, .44);
  float wave = sin(21. * p.x - 1.7 * time);
  p.x *= 1. + .16 * side;
  p.y /= 1. + (.38 + .06 * wave) * side;
  p.y += .003 * wave * side;
  vec2 glyph = p + vec2(.5, .44);

  // Thin, moving scan bands interrupt the strokes. Size the colour
  // separation in screen pixels so the narrowest cards keep their shape.
  float pixel = clamp(fwidth(uv.x), .003, .011);
  float scan = 1. - smoothstep(.01, .075, abs(fract(uv.y * 15. - time * .29) - .5));
  glyph.x += pixel * scan * side * sin(89. * uv.y + time);
  vec2 split = vec2(pixel * (1.55 + .3 * wave), .002 * wave) * side;
  vec4 ink = texture2D(lettering, glyph);
  vec4 red = texture2D(lettering, glyph + split);
  vec4 blue = texture2D(lettering, glyph - split);
  vec3 rgb = vec3(red.r * red.a, ink.g * ink.a, blue.b * blue.a);
  float strength = (1. - .68 * scan) * (gl_FrontFacing ? .85 + .15 * hover : .61);
  vec3 fringe = glass * (1. - .65 * max(max(rgb.r, rgb.g), rgb.b)) + rgb * strength;
  glass = mix(mix(glass, ink.rgb * (.5 + .5 * facing), ink.a), fringe, side);
}

void main() {
  vec2 uv = gl_FrontFacing ? vUv : vec2(1. - vUv.x, vUv.y);
  vec2 p = (uv - .5) * vec2(1.55, 1.);
  // Rounded slab silhouette with a narrow polished bevel and an inner lip.
  vec2 edge = abs(p) - vec2(.705, .43);
  float dist = .07 - (length(max(edge, 0.)) + min(max(edge.x, edge.y), 0.));
  float aa = max(fwidth(dist), .0001);
  if (dist < -aa) discard;
  float rim = 1. - smoothstep(.003, .006 + aa, dist);
  float lip = 1. - smoothstep(.0007, .002 + aa, abs(dist - .014));
  float bevel = exp(-max(dist, 0.) * 80.);
  vec2 normal = normalize(max(edge, 0.) * sign(p) + .0001);
  vec2 local = gl_FrontFacing ? spot : vec2(1. - spot.x, spot.y);
  vec2 focus = (local - .5) * vec2(1.55, 1.);
  vec2 look = (local - .5) * 2. * hover;
  vec2 titleShift = look * vec2(.034, .045);
  vec2 slope = vec2(0.);
  if (rippling) {
    slope = (texture2D(slopes, vUv).rg * 255. - 128.) / 127.;
    if (!gl_FrontFacing) slope.x *= -1.;
  }
  vec2 delta = p - focus;
  float lens = hover * exp(-18. * dot(delta, delta));
  vec2 bend = .021 * slope - .26 * delta * lens;
  // The star above the title sends a wave through the pane. Reversing
  // the same progress pulls the spectrum back into the returning card.
  float travel = max(flight, 0.);
  vec3 flare = vec3(0.);
  if (travel > 0.) {
    vec2 radial = p - vec2(0., .142);
    float radius = length(radial);
    float d = radius - (.88 * travel - .025);
    float wave = smoothstep(0., .14, travel) * (1. - smoothstep(.64, 1., travel));
    float crest = wave * exp(-92. * d * d);
    bend += radial / max(.002, radius) * (.043 * sin(43. * d) * crest);
    vec3 prism = .5 + .5 * cos(53. * d + vec3(0., 2.1, 4.2));
    flare = crest * (.15 * accent + .12 * prism + .4 * exp(-110. * abs(d)));
    flare += mix(accent, vec3(1.), .67) * crest * stardust(radial * (1.32 - .6 * travel));
  }
  vec2 offset = normal * bevel * .036 + p * .024 + pointer * .005;
  offset += look * .018 + bend * .57;
  vec2 screen = gl_FragCoord.xy / screenSize;
  // Sample the actual sculpture and its dust, slightly splitting the colours
  // as the light crosses the rounded glass.
  vec3 through = vec3(texture2D(behind, screen + offset * 1.28).r,
                      texture2D(behind, screen + offset).g,
                      texture2D(behind, screen + offset * .68).b);
  // Leave clear glass above and below wider screens. Keep all four edges
  // of the capture fixed while the reflected light moves over the surface.
  vec2 photoUV = vec2(uv.x, p.y / fit + .5);
  float coverage = smoothstep(-aa, aa, .5 * fit - abs(p.y)) * loaded;
  vec2 border = smoothstep(vec2(0.), vec2(.09), min(photoUV, 1. - photoUV));
  vec2 warp = bend / vec2(1.55, fit);
  photoUV += (warp - look * vec2(.011, .016)) * border;
  // Soften small UI lettering only under the foreground title.
  float shade = smoothstep(.18, .64, length((p - titleShift * vec2(1.55, 1.)) * vec2(.73, 1.66)));
  float frost = (1. - shade) * 2.45 * (1. - step(.99, fit)) * (1. - travel);
  vec3 photo = capture(photoUV, frost);
  if (hover > .001 || rippling || travel > 0.) {
    vec2 dispersion = warp * border * .21;
    photo.r = capture(photoUV + dispersion, frost).r;
    photo.b = capture(photoUV - dispersion, frost).b;
  }
  float diagonal = p.x + .51 * p.y + .17 * pointer.x;
  float band = diagonal - .58 * sin(.51 * time + .3);
  float glint = exp(-34. * band * band);
  float shine = .35 + .65 * pow(.5 + .5 * cos(6. * diagonal + .57 * time), 3.);
  vec3 tint = mix(vec3(.055,.09,.15), accent, .09);
  float brightness = mix(.15, .73 + .085 * hover, shade);
  vec3 face = mix(tint, photo, (.49 + .43 * facing) * coverage * brightness);
  face += through * (.46 - .33 * coverage + .33 * bevel) * (.51 + .49 * shade);
  face += accent * (.04 + .038 * glint + .012 * cos(30. * diagonal));
  face += vec3(.62,.83,1.) * glint * (.03 + .07 * hover);
  face *= mix(vec3(1.), accent, .18) * (.36 + .64 * facing);
  face += mix(accent, vec3(1.), shine * .5) * (rim * .73 + lip * .18 + bevel * .27) * (.26 + .74 * shine);
  if (hover > .001) face += hover * hologram(face, p + .024 * slope, focus, shade, rim, bevel);
  float reflection = dot(slope, vec2(.6, .8));
  face += vec3(.47,.79,1.) * (.18 * reflection + .23 * reflection * reflection) * (.35 + .65 * shade);
  vec3 plate = face;
  printTitle(face, uv - titleShift);
  face = mix(face, plate, smoothstep(.1, .52, travel));
  if (travel > 0.) {
    face = mix(face, photo, .62 * coverage * smoothstep(.23, .76, travel));
    face += flare * (1. - .68 * face);
    vec3 night = vec3(.014, .028, .06) + accent * (.025 + .08 * exp(-6. * dot(p, p)));
    face = mix(face, night, .97 * smoothstep(.72, 1., travel));
  }
  float alpha = (.86 + .06 * facing + .16 * rim) * smoothstep(-aa, aa, dist);
  alpha = mix(alpha, 1., smoothstep(.66, 1., travel)) * smoothstep(-.5, 0., flight);
  gl_FragColor = vec4(face, min(1., alpha) * (gl_FrontFacing ? 1. : .5));
}
