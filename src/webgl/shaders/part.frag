#include <common>

varying vec3 vPosition;
uniform vec3 uColor;

void main() {
  float d = distance(vPosition, cameraPosition);
  gl_FragColor = vec4(vec3(luminance(uColor)), clamp(d / 20.0, 0.0, 1.0));
  #include <colorspace_fragment>
}
