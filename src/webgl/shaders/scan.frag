#include <common>

uniform sampler2D uTexture;
uniform sampler2D uFixed;
uniform vec2 uTexel;
uniform vec4 uHotspot;
uniform float uProgress;
uniform vec3 uAccent;
uniform vec3 uWarn;
varying vec2 vUv;

float edge(vec2 uv) {
  float tl = luminance(texture2D(uTexture, uv + uTexel * vec2(-1.0, 1.0)).rgb);
  float tc = luminance(texture2D(uTexture, uv + uTexel * vec2(0.0, 1.0)).rgb);
  float tr = luminance(texture2D(uTexture, uv + uTexel * vec2(1.0, 1.0)).rgb);
  float ml = luminance(texture2D(uTexture, uv + uTexel * vec2(-1.0, 0.0)).rgb);
  float mr = luminance(texture2D(uTexture, uv + uTexel * vec2(1.0, 0.0)).rgb);
  float bl = luminance(texture2D(uTexture, uv + uTexel * vec2(-1.0, -1.0)).rgb);
  float bc = luminance(texture2D(uTexture, uv + uTexel * vec2(0.0, -1.0)).rgb);
  float br = luminance(texture2D(uTexture, uv + uTexel * vec2(1.0, -1.0)).rgb);
  float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
  float gy = tl + 2.0 * tc + tr - bl - 2.0 * bc - br;
  return clamp(length(vec2(gx, gy)) * 2.0, 0.0, 1.0);
}

vec3 toDisplay(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
vec3 toLinear(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }

void main() {
  vec3 tx = texture2D(uTexture, vUv).rgb;
  float grain = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453) * 0.05;

  vec3 raw = toLinear((mix(1.0 - toDisplay(tx), toDisplay(uAccent), 0.6) + grain - 0.5) * 1.3 + 0.5);
  vec3 recon = vec3(edge(vUv)) * 0.8 + vec3(0.012) * (0.5 + 0.5 * sin(vUv.y * 900.0));
  float hot = step(uHotspot.x, vUv.x) * step(vUv.x, uHotspot.z) * step(uHotspot.y, vUv.y) * step(vUv.y, uHotspot.w);
  vec3 vuln = mix(vec3(luminance(tx)) * 0.55, uWarn * 0.16, hot) + tx * hot * 0.6;
  vec3 fixd = toLinear((toDisplay(texture2D(uFixed, vUv).rgb) - 0.5) * 1.05 + 0.5);

  float p = uProgress * 3.0;
  float a = clamp(p, 0.0, 1.0);
  float b = clamp(p, 1.0, 2.0) - 1.0;
  float c = clamp(p, 2.0, 3.0) - 2.0;
  vec3 col = raw * step(a, vUv.y)
    + recon * (1.0 - step(a, vUv.y)) * step(b, vUv.y)
    + vuln * (1.0 - step(b, vUv.y)) * step(c, vUv.y)
    + fixd * (1.0 - step(c, vUv.y));

  float front = p < 1.0 ? a : (p < 2.0 ? b : c);
  float d = abs(vUv.y - front) / max(fwidth(vUv.y), 0.0001);
  float visible = step(0.001, front) * step(front, 0.999);
  col = mix(col, uAccent, (1.0 - step(1.0, d)) * visible);

  gl_FragColor = vec4(max(col, 0.0), 1.0);
  #include <colorspace_fragment>
}
