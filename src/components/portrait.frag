#version 300 es
precision highp float;
in vec4 light;
in vec3 lens;
out vec4 pixel;

void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  float radius = length(p);
  if (radius > 1.) discard;

  // Slightly faceted aperture, brighter at the rim on defocused grains.
  float theta = atan(p.y, p.x + .0001) + lens.y;
  float d = radius * (1. + .045 * cos(7. * theta) + .018 * sin(11. * theta));
  float blur = smoothstep(.07, .5, abs(lens.x));
  float disk = 1. - smoothstep(.65 - .07 * blur, .84 + .15 * blur, d);
  float rim = 1. - smoothstep(.02, .19, abs(d - .59));
  float center = 1. - smoothstep(.04, .48, d);
  float grain = fract(52.982 * fract(dot(floor(p * 10.), vec2(.06711, .00584)) + lens.y));
  float value = disk * (.61 + .46 * grain + .24 * sin(3. * theta + 5. * d)
                        + rim * (.21 + .33 * blur) + center * (.56 - .51 * blur));
  float alpha = min(1., light.a * (value + center * lens.z));
  pixel = vec4(light.rgb * alpha, alpha);
}
