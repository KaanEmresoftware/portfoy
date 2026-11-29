import { gsap } from 'gsap';
import {
  AddEquation,
  type CanvasTexture,
  CustomBlending,
  DoubleSide,
  Mesh,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  type Raycaster,
  ShaderMaterial,
  SrcAlphaFactor,
} from 'three';
import { projects } from '../content/copy';
import type { SceneComponent, Stage } from './Canvas';
import { FRAMES } from './ProjectAtlas';
import helixFrag from './shaders/helix.frag?raw';
import helixVert from './shaders/helix.vert?raw';
import { rectToWorld } from './units';
import { paletteColor } from './utils/colors';
import { query, watchVisibility } from './utils/dom';

const REPEAT = 4;
const HEIGHT = 2;
const WIDTH = FRAMES * HEIGHT * REPEAT;
const HELIX = { radius: 2, xzFreq: 3.525, yFreq: 2.155 };

export class ProjectHelix implements SceneComponent {
  private readonly geometry = new PlaneGeometry(WIDTH, HEIGHT, 100 * REPEAT, 4);
  private readonly flat: Float32Array;
  private readonly material: ShaderMaterial;
  private readonly mesh: Mesh;
  private readonly scaler = query('#helix-scaler');
  private readonly section = watchVisibility('#section-projects');
  private readonly rows = [...document.querySelectorAll<HTMLElement>('[data-project-row]')];
  private readonly motion = { travel: 0, offset: 0 };
  private bentOffset = Number.NaN;
  private hovered = -1;
  private pointerFrame = -1;

  constructor(
    private readonly stage: Stage,
    atlas: CanvasTexture,
  ) {
    this.flat = Float32Array.from(this.geometry.getAttribute('position').array);
    this.material = new ShaderMaterial({
      uniforms: {
        uAtlas: { value: atlas },
        uRepeat: { value: REPEAT },
        uImagesCount: { value: FRAMES * REPEAT },
        uHover: { value: -1 },
        uAccent: { value: paletteColor('accent') },
        uAccentDim: { value: paletteColor('accentDim') },
      },
      vertexShader: helixVert,
      fragmentShader: helixFrag,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: CustomBlending,
      blendSrc: SrcAlphaFactor,
      blendDst: OneMinusSrcAlphaFactor,
      blendEquation: AddEquation,
    });
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.renderOrder = 1;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    stage.scene.add(this.mesh);

    this.rows.forEach((row, i) => {
      row.addEventListener('pointerenter', () => this.highlight(i));
      row.addEventListener('pointerleave', () => this.highlight(-1));
      row.addEventListener('focusin', () => this.highlight(i));
      row.addEventListener('focusout', () => this.highlight(-1));
    });
    window.addEventListener('click', (event) => {
      if (this.pointerFrame < 0 || (event.target instanceof Element && event.target.closest('a, button, table, dialog'))) return;
      const repo = projects[this.pointerFrame]?.repo;
      if (repo) window.open(repo, '_blank', 'noopener,noreferrer');
    });

    stage.gui?.addFolder('helix').add(this.mesh.scale, 'x', 0.1, 3).name('scale').listen().onChange((v: number) => this.mesh.scale.setScalar(v));
  }

  setupScroll(): void {
    gsap
      .timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: '#section-projects', start: 'top bottom', end: 'bottom top', scrub: true },
      })
      .fromTo(this.motion, { travel: 0, offset: 0 }, { travel: 1, offset: 10 });
  }

  onResize(): void {
    const share = rectToWorld(this.scaler.getBoundingClientRect(), this.stage.sizes).width / this.stage.sizes.width;
    this.mesh.scale.setScalar(share * 2.2);
    this.mesh.position.x = window.innerWidth >= 768 ? -this.stage.sizes.width * 0.08 : 0;
  }

  render(): void {
    this.mesh.visible = this.section.visible;
    if (!this.mesh.visible) {
      this.setPointerFrame(-1);
      return;
    }
    this.bend(this.motion.offset);
    const scale = this.mesh.scale.x;
    const total = HEIGHT * scale + 2 * Math.PI * HELIX.yFreq;
    const from = -0.5 * this.stage.sizes.height * scale - total * Math.max(0.6 * scale, 0.5);
    this.mesh.position.y = from * (1 - 2 * this.motion.travel);
  }

  onPointer(raycaster: Raycaster, event: PointerEvent): void {
    if (!this.mesh.visible) return;
    const overDom = event.target instanceof Element && event.target.closest('a, button, table, dialog');
    this.mesh.updateMatrixWorld();
    const uv = overDom ? undefined : raycaster.intersectObject(this.mesh, false)[0]?.uv;
    this.setPointerFrame(uv ? Math.floor(((uv.x * REPEAT) % 1) * FRAMES) : -1);
  }

  private setPointerFrame(index: number): void {
    if (index === this.pointerFrame) return;
    this.pointerFrame = index;
    query('#scroll-container').style.cursor = projects[index]?.repo ? 'pointer' : '';
    this.highlight(index);
  }

  private highlight(index: number): void {
    if (index === this.hovered) return;
    this.hovered = index;
    this.material.uniforms.uHover!.value = index;
    this.rows.forEach((row, i) => {
      if (i === index) row.dataset.active = 'true';
      else delete row.dataset.active;
    });
  }

  private bend(offset: number): void {
    if (offset === this.bentOffset) return;
    this.bentOffset = offset;
    const position = this.geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      const x = this.flat[i * 3]!;
      const y = this.flat[i * 3 + 1]!;
      const th = -(Math.PI * x) / (WIDTH * 0.5);
      const angle = HELIX.xzFreq * th + offset;
      position.setXYZ(i, Math.cos(angle) * HELIX.radius, y + th * HELIX.yFreq, Math.sin(angle) * HELIX.radius);
    }
    position.needsUpdate = true;
    this.geometry.computeBoundingSphere();
    this.geometry.computeBoundingBox();
  }
}
