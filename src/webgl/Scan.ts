import { gsap } from 'gsap';
import { Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector4 } from 'three';
import { scanCode } from '../content/copy';
import type { SceneComponent, Stage } from './Canvas';
import { CodeTexture } from './CodeTexture';
import scanFrag from './shaders/scan.frag?raw';
import scanVert from './shaders/scan.vert?raw';
import { rectToWorld } from './units';
import { paletteColor } from './utils/colors';
import { query, watchVisibility } from './utils/dom';

export class Scan implements SceneComponent {
  private readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly element = query('#scan-element');
  private readonly finding = query('#scan-finding');
  private readonly fixed = query('#scan-fixed');
  private readonly section = watchVisibility('#section-scan');
  private readonly hotCentre: number;

  constructor(private readonly stage: Stage) {
    const options = { fontSize: 28, lineHeight: 64, lineNumbers: true };
    const vulnerable = new CodeTexture(scanCode.vulnerable, options);
    const patched = new CodeTexture(scanCode.fixed, options);
    const hotspot = vulnerable.uvOfLines(scanCode.hotLines[0], scanCode.hotLines[1]);
    this.hotCentre = (hotspot[1] + hotspot[3]) / 2;

    this.mesh = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        uniforms: {
          uTexture: { value: vulnerable.texture },
          uFixed: { value: patched.texture },
          uTexel: { value: new Vector2(1.5 / CodeTexture.WIDTH, 1.5 / CodeTexture.HEIGHT) },
          uHotspot: { value: new Vector4(...hotspot) },
          uProgress: { value: 0 },
          uAccent: { value: paletteColor('accent') },
          uWarn: { value: paletteColor('warn') },
        },
        vertexShader: scanVert,
        fragmentShader: scanFrag,
      }),
    );
    this.mesh.visible = false;
    stage.scene.add(this.mesh);
  }

  setupScroll(): void {
    gsap.set(this.element, { scale: 4 / 6 });
    const timeline = gsap
      .timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: '#section-scan', start: 'top top', end: 'bottom bottom', scrub: true },
      })
      .to(this.element, { scale: 1, duration: 0.2 }, 0)
      .to('#scan-data-mask', { scaleY: 0, duration: 0.2 }, 0)
      .to(this.mesh.material.uniforms.uProgress!, { value: 1, duration: 0.8 }, 0.2);
    if (window.matchMedia('(max-width: 767px)').matches) timeline.fromTo('#scan-steps', { opacity: 0 }, { opacity: 1, duration: 0.04 }, 0.18);
  }

  onResize(): void {
  }

  render(): void {
    this.mesh.visible = this.section.visible;
    if (!this.mesh.visible) return;
    const { x, y, width, height } = rectToWorld(this.element.getBoundingClientRect(), this.stage.sizes);
    this.mesh.position.set(x, y, 0);
    this.mesh.scale.set(width, height, 1);

    const p = (this.mesh.material.uniforms.uProgress!.value as number) * 3;
    const flagged = p - 1 > this.hotCentre;
    const patched = p - 2 > this.hotCentre;
    this.finding.classList.toggle('visible', flagged && !patched);
    this.fixed.classList.toggle('visible', patched);
  }
}
