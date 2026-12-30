uniform sampler2D artwork, lettering, behind;
uniform vec3 accent;
uniform vec2 screenSize, pointer;
uniform float facing, time, loaded, hover;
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
  vec2 photoUV = (uv - .5) * vec2(.83, .95) + .5 + .018 * pointer;
  vec3 photo = texture2D(artwork, photoUV + offset * .21).rgb * loaded;
  float diagonal = p.x + .51 * p.y + .17 * pointer.x;
  float band = diagonal - .58 * sin(.51 * time + .3);
  float glint = exp(-34. * band * band);
  float shine = .35 + .65 * pow(.5 + .5 * cos(6. * diagonal + .57 * time), 3.);
  vec3 tint = mix(vec3(.11,.16,.22), accent, .21);
  vec3 face = mix(tint, photo, .49 + .24 * facing);
  float shade = smoothstep(.03, .34, abs(p.y));
  face *= mix(.52, 1.06, shade) + .13 * hover;
  face += through * (.48 + .32 * bevel) * (.47 + .53 * shade);
  face += accent * (.04 + .038 * glint + .012 * cos(30. * diagonal));
  face += vec3(.62,.83,1.) * glint * (.035 + .16 * hover);
  face *= mix(vec3(1.), accent, .26) * (.42 + .58 * facing);
  face += mix(accent, vec3(1.), shine * .5) * (rim * .73 + lip * .18 + bevel * .27) * (.26 + .74 * shine);
  vec4 ink = texture2D(lettering, uv);
  face = mix(face, ink.rgb * (.5 + .5 * facing), ink.a * (gl_FrontFacing ? 1. : .08));
  float alpha = (.86 + .06 * facing + .16 * rim) * smoothstep(-aa, aa, dist);
  gl_FragColor = vec4(face, min(1., alpha) * (gl_FrontFacing ? 1. : .5));
}
