uniform sampler2D artwork;
varying vec2 photoUV;
varying vec3 light;
varying float exposure;

void main() {
  vec3 photo = texture2D(artwork, photoUV).rgb;
  gl_FragColor = vec4(photo * exposure + light, 1.);
}
