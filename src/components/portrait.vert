#version 300 es
precision highp float;
precision highp int;

uniform vec4 view;   // CSS width and height, display scale, portrait flag
uniform vec4 art;    // displayed image rectangle, in canvas coordinates
uniform vec4 motion; // seconds, scroll progress and camera offset
uniform vec4 cut;    // diagonal midpoint, slope, progress and visible side
uniform vec3 trail[6];
uniform bool closing;
out vec4 light;
out vec3 lens;

// A repeatable seed per grain and per small group. No particle data needs to
// cross from the CPU to the GPU between frames, even during pointer movement.
vec3 random3(uint n) {
  uvec3 v = n * uvec3(2654435761u, 2246822519u, 3266489917u) + uvec3(243u, 13u, 592u);
  v ^= v >> 16u;
  v *= 2246822519u;
  v ^= v >> 13u;
  v *= 3266489917u;
  v ^= v >> 16u;
  return vec3(v) / 4294967296.;
}

// Anchor the masks in the two illustrations, not the window. This keeps
// the eyes and lips clear even when the picture zooms or switches crops.
float portraitMask(vec2 p) {
  vec2 ratio = vec2(1., art.w * view.y / (art.z * view.x));
  vec2 uv = (p - art.xy) / art.zw;
  if (closing) {
    // Coordinates on the moonlit artwork, including its narrow mobile crop.
    float leftFace = length((uv - vec2(.391, .289)) * ratio);
    float rightFace = length((uv - vec2(.695, .17)) * ratio);
    return smoothstep(.053, .107, min(leftFace, rightFace));
  }
  vec2 a = mix(vec2(.736, .18), vec2(.706, .168), view.w);
  vec2 b = mix(vec2(.862, .33), vec2(.888, .226), view.w);
  vec2 mouth = mix(vec2(.77, .435), vec2(.743, .263), view.w);
  vec2 q = (uv - a) * ratio;
  vec2 axis = (b - a) * ratio;
  float eyes = length(q - axis * clamp(dot(q, axis) / dot(axis, axis), -.16, 1.16));
  float lips = length((uv - mouth) * ratio * vec2(.87, 1.14));
  return smoothstep(.032, .106, min(eyes, lips) / (1. + .35 * view.w));
}

void main() {
  uint id = uint(gl_VertexID);
  vec3 group = random3(id / 13u + 20000u);
  vec3 r = random3(id + 40000u);
  vec3 s = random3(id + 80000u);
  vec3 f = random3(id + 120000u);
  float t = motion.x * .72;
  float phase = 6.28318 * group.y;
  float depth = .7 * group.z + .3 * s.z;
  float spread = .012 + .105 * r.z * r.z;
  vec2 drift = (r.xy + s.xy - 1.) * spread;
  float u = group.y * 1.24 - .12;
  float wave = sin(phase * 2.7 + t * .24) + .54 * cos(phase * 5.1 - t * .31);
  float pulse = .5 + .5 * sin(.28 * t + 1.9 * phase);
  float layer = group.z - .5;
  vec2 p;
  float energy = 1.;

  // A fold of gold above the hair and a second, deeper bank below the nib.
  // Their crests trade prominence as the waves move past the camera.
  if (group.x < .51) {
    bool upper = group.x < .265;
    float slope = upper ? -1. : 1.;
    float swell = sin(.28 * t + 1.3);
    float edge = .128 + slope * (.063 * wave - .075 * swell);
    float fold = layer * (.135 + .165 * pulse) + .037 * sin(layer * 8. + phase * 3. + .43 * t);
    p = vec2(u, (upper ? edge : 1. - edge) + fold);
    energy = .63 + .54 * pulse - slope * .28 * swell;
    drift.y *= 1.2;
  } else if (group.x < .76) {
    // Breaking curls at the sides, in front of and behind the figure.
    float side = group.x < .635 ? -1. : 1.;
    float curl = .58 * sin(phase * 2. + .28 * t) + .4 * sin(phase * 4. - .19 * t);
    float arc = .39 - .09 * curl + .14 * layer + .047 * view.w;
    p = vec2(.5 + side * arc, u + .06 * wave);
    energy = .72 + .3 * curl;
  } else if (group.x < .92) {
    // Narrow streams through the raised hand and around the collar.
    float loop = phase + .105 * t + .32 * layer;
    p = vec2(.51 + .34 * cos(loop) + .09 * layer,
             .465 + .145 * sin(loop * 2.) - .085 * cos(loop) + .067 * wave);
    p.y += view.w * .13;
    energy = .48 + .42 * pulse;
    drift *= .74;
  } else {
    p = r.xy;
    drift = vec2(0.);
    energy = .58;
  }

  // Curl each cluster at a different speed, then project by distance.
  float angle = .27 * t + 4. * depth + phase;
  p += mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * drift;
  p += .007 * sin(6.28 * s.xy + t * (.32 + .33 * f.xy));
  float focus = depth - .52;
  float zoom = 1. / (1. - .235 * focus - motion.y * (.22 + .34 * depth));
  p = .5 + (p - .5) * zoom + motion.zw * focus * vec2(.11, .14);
  p.y += motion.y * (.09 + .18 * depth);

  // Each wake sample bends the flow sideways. Its glints cool to blue,
  // then settle back to gold once the wake passes.
  vec2 aspect = view.xy / min(view.x, view.y);
  // A pair of fine, twisting filaments runs through the drifting dust.
  // The strands meet at the pen on the opening or the star on the card.
  bool thread = id % 11u == 0u;
  float glint = 0.;
  if (thread) {
    vec2 anchor = closing ? vec2(.5, .61) : art.xy + art.zw * mix(vec2(.5575, .875), vec2(.665, .525), view.w);
    float h = r.x * 1.04 - .18;
    float turn = h * 8.4 + .47 * t;
    float side = (id % 2u == 0u ? 1. : -1.);
    float width = .12 * sin(7. * h);
    float twist = width * side * sin(turn);
    glint = pow(.5 + .5 * cos(turn * 2. + .9 * t), 4.);
    p = anchor + vec2(twist - .033 * h, -h) / aspect + .035 * drift;
    p.x += motion.z * width * cos(turn) * side / aspect.x;
    p.x -= .12 * view.w * h;
    energy = .34 + .82 * glint;
  }
  float spark = 0.;
  vec2 bend = vec2(0.);
  for (int i = 0; i < 6; ++i) {
    vec2 delta = (p - trail[i].xy) * aspect;
    float proximity = max(0., 1. - dot(delta, delta) * 11.);
    float weight = trail[i].z * proximity * proximity * (1. - float(i) * .12);
    spark = max(spark, weight);
    bend += weight * (delta + .8 * vec2(-delta.y, delta.x));
  }
  p += bend / aspect * (.048 + .17 * depth);

  // Gather grains on the visible side of the opening or closing cut.
  float sweep = smoothstep(.14, .38, cut.z) * (1. - smoothstep(.79, .93, cut.z));
  float fringe = sweep * (1. - smoothstep(.06, .19, f.x));
  float edge = cut.x + cut.y * (1. - 2. * p.x);
  p.y = mix(p.y, edge + cut.w * (.002 + .055 * s.x * s.x) + .009 * wave, fringe);
  energy += fringe * .52;

  float mask = portraitMask(p);
  float glimmer = .5 + .5 * sin(6.283 * s.y + (1.1 + f.x * 1.35) * t);
  float flash = pow(glimmer, 7.) * pow(f.y, 10.);
  float size = (2.65 + 6.4 * depth * depth + 1.8 * r.x + 19. * pow(s.z, 21.)) * zoom;
  if (thread) size = (1.8 + 2.1 * f.x + 1.5 * flash) * zoom;
  float alpha = (.085 + .25 * f.z * f.z + .095 * glimmer + .77 * flash) * energy;
  alpha *= (1. - .57 * smoothstep(9., 21., size)) * (.42 + .58 * smoothstep(.02, .29, p.x));
  alpha *= 1. - .63 * smoothstep(.82, 1., p.x);
  alpha *= 1. - .63 * smoothstep(.80, 1., p.y);
  alpha *= .34 + .66 * smoothstep(.01, .20, p.y);
  alpha *= 1. - .68 * smoothstep(.65, .96, p.y) * (1. - smoothstep(.0, .095, abs(p.x - .5)));
  alpha *= 1. - smoothstep(.59, .96, motion.y);
  vec3 gold = mix(vec3(.45, .69, .17), vec3(1., .86, .48), s.x);
  vec3 cool = mix(vec3(.11, .34, .96), vec3(.32, 1., .95), r.x);
  float blue = smoothstep(.76, .98, .66 * f.x + .34 * pulse);
  vec3 color = mix(gold, cool, min(1., blue + 2. * spark + .58 * fringe));
  color = mix(color, vec3(.95, 1., .91), .4 * f.z + .36 * flash);
  if (thread) color = mix(vec3(.2, .6, .93), vec3(.88, 1., 1.), glint);
  light = vec4(color, min(.94, alpha * (1. + 1.7 * spark)) * mask);
  lens = vec3(focus, f.x * 6.28, flash);
  gl_Position = vec4(2. * p.x - 1., 1. - 2. * p.y, 0., 1.);
  gl_PointSize = max(1., view.z * size * (1. + .38 * spark));
}
