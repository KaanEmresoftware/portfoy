uniform sampler2D tDiffuse;
uniform sampler2D tDiffuse1;
uniform sampler2D tDiffuse2;
uniform sampler2D tScreen;
uniform sampler2D tShaded;
uniform float uBlueprint;
uniform vec3 uScanColor;
uniform vec2 resolution;
uniform float uYprogress;
uniform float uScreenMix;
uniform vec3 uBackgroundColor;
uniform vec3 uSelectionColor;
varying vec2 vUv;

float sobel(sampler2D tex, vec2 px) {
  float tl = texture2D(tex, vUv + px * vec2(-1.0, 1.0)).r;
  float tc = texture2D(tex, vUv + px * vec2(0.0, 1.0)).r;
  float tr = texture2D(tex, vUv + px * vec2(1.0, 1.0)).r;
  float ml = texture2D(tex, vUv + px * vec2(-1.0, 0.0)).r;
  float mr = texture2D(tex, vUv + px * vec2(1.0, 0.0)).r;
  float bl = texture2D(tex, vUv + px * vec2(-1.0, -1.0)).r;
  float bc = texture2D(tex, vUv + px * vec2(0.0, -1.0)).r;
  float br = texture2D(tex, vUv + px * vec2(1.0, -1.0)).r;
  float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
  float gy = tl + 2.0 * tc + tr - bl - 2.0 * bc - br;
  return length(vec2(gx, gy));
}

void main() {
  vec2 px = 1.0 / resolution;
  vec4 t = texture2D(tDiffuse, vUv);
  vec4 t1 = texture2D(tDiffuse1, vUv);
  vec4 t2 = texture2D(tDiffuse2, vUv);
  if (t1.a == 0.0) t1.a = 1.0;
  if (t2.a == 0.0) t2.a = 1.0;

  float G = step(0.001, sobel(tDiffuse1, px));
  float Gs = step(0.001, sobel(tDiffuse2, px));
  vec4 s1 = vec4(vec3(G) * 0.42, 1.0);
  vec4 s2 = vec4(vec3(Gs) * uSelectionColor, 1.0);

  vec4 drawing = (t1.a > t2.a) ? s2 : s1;
  if (t1.a == 1.0 && t2.a == 1.0) drawing = vec4(0.0);
  if (drawing.a != 0.0 && drawing.rgb == vec3(0.0)) drawing.rgb = uBackgroundColor;
  vec4 shaded = texture2D(tShaded, vUv);

  float front = 1.0 - uBlueprint;
  vec4 col = vUv.y > front ? drawing : shaded;
  if (uBlueprint <= 0.0) col = shaded;
  if (uBlueprint >= 1.0) col = drawing;
  if (uYprogress >= 1.0) col = t;

  vec4 screen = texture2D(tScreen, vUv);
  if (uYprogress < 1.0 && screen.a > 0.0 && col.a > 0.0) col.rgb = mix(col.rgb, screen.rgb, uScreenMix * screen.a);

  bool sweeping = uBlueprint > 0.0 && uBlueprint < 1.0 && uYprogress < 1.0;
  if (sweeping && abs(vUv.y - front) * resolution.y < 2.0 && shaded.a > 0.0) col = vec4(uScanColor, 1.0);

  gl_FragColor = col;
  #include <colorspace_fragment>
}
