uniform sampler2D artwork, lettering, behind;
uniform vec4 crop;
uniform vec3 accent;
uniform vec2 screenSize, pointer;
uniform float facing, time, loaded, hover, fit;
varying vec2 vUv;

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
  vec2 offset = normal * bevel * .036 + p * .024 + pointer * .005;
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
  // Soften small UI lettering only under the foreground title.
  float shade = smoothstep(.18, .64, length(p * vec2(.73, 1.66)));
  float frost = (1. - shade) * 2.45 * (1. - step(.99, fit));
  vec3 photo = texture2D(artwork, crop.xy + crop.zw * clamp(photoUV, 0., 1.), frost).rgb;
  float diagonal = p.x + .51 * p.y + .17 * pointer.x;
  float band = diagonal - .58 * sin(.51 * time + .3);
  float glint = exp(-34. * band * band);
  float shine = .35 + .65 * pow(.5 + .5 * cos(6. * diagonal + .57 * time), 3.);
  vec3 tint = mix(vec3(.055,.09,.15), accent, .09);
  float brightness = mix(.15, .73 + .13 * hover, shade);
  vec3 face = mix(tint, photo, (.49 + .43 * facing) * coverage * brightness);
  face += through * (.46 - .33 * coverage + .33 * bevel) * (.51 + .49 * shade);
  face += accent * (.04 + .038 * glint + .012 * cos(30. * diagonal));
  face += vec3(.62,.83,1.) * glint * (.03 + .07 * hover);
  face *= mix(vec3(1.), accent, .18) * (.36 + .64 * facing);
  face += mix(accent, vec3(1.), shine * .5) * (rim * .73 + lip * .18 + bevel * .27) * (.26 + .74 * shine);
  vec4 ink = texture2D(lettering, uv);
  face = mix(face, ink.rgb * (.5 + .5 * facing), ink.a * (gl_FrontFacing ? 1. : .08));
  float alpha = (.86 + .06 * facing + .16 * rim) * smoothstep(-aa, aa, dist);
  gl_FragColor = vec4(face, min(1., alpha) * (gl_FrontFacing ? 1. : .5));
}
