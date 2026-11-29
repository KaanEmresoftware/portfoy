uniform sampler2D uAtlas;
uniform float uRepeat;
uniform float uImagesCount;
uniform float uHover;
uniform vec3 uAccent;
uniform vec3 uAccentDim;
varying vec2 vUv;

void main() {
  float u = vUv.x * uRepeat;
  float frame = fract(u) * (uImagesCount / uRepeat);

  float hole = step(abs(fract(frame * 6.0) - 0.5), 0.22) * step(abs(abs(vUv.y - 0.5) - 0.44), 0.028);
  if (hole > 0.5) discard;

  vec3 tex = texture2D(uAtlas, vec2(u, vUv.y)).rgb;
  bool inImage = abs(vUv.y - 0.5) < 128.0 / 340.0 && abs(fract(frame) - 0.5) < 62.0 / 128.0;
  bool hovered = uHover >= 0.0 && floor(frame) == uHover;

  vec3 color = uAccentDim;
  if (inImage) color = (1.0 - tex) * ceil(tex) * uAccent * (hovered ? 1.2 : 0.45);
  float border = max(step(0.472, abs(fract(frame) - 0.5)), step(abs(abs(vUv.y - 0.5) - 0.39), 0.008));
  color = mix(color, hovered ? uAccent : uAccentDim * 2.0, border);

  if (!gl_FrontFacing) color *= 0.3;
  gl_FragColor = vec4(color, 0.96);
  #include <colorspace_fragment>
}
