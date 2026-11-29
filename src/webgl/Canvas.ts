import type GUI from 'lil-gui';
import { HalfFloatType, PerspectiveCamera, Raycaster, Scene, Vector2, WebGLRenderer, WebGLRenderTarget } from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { computeSizes, pixelRatio, pxToWorldY, type Sizes } from './units';
import { query } from './utils/dom';

export interface SceneComponent {
  onResize(sizes: Sizes): void;
  onScroll?(scroll: number, worldScroll: number): void;
  render?(dt: number): void;
  onPointer?(raycaster: Raycaster, event: PointerEvent): void;
}

export interface Stage {
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  composer: EffectComposer;
  gui: GUI | null;
  readonly sizes: Sizes;
}

export class Canvas {
  readonly stage: Stage;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  private readonly renderer: WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly components: SceneComponent[] = [];
  private readonly raycaster = new Raycaster();
  private readonly pointer = new Vector2();
  private sizes: Sizes;
  private scroll = 0;
  private lastTime = performance.now();

  constructor() {
    this.camera.position.z = 10;
    this.sizes = computeSizes(this.camera);
    this.renderer = new WebGLRenderer({ canvas: query<HTMLCanvasElement>('#webgl'), alpha: true, antialias: true });
    this.composer = new EffectComposer(this.renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    const canvas = this;
    this.stage = {
      scene: this.scene,
      camera: this.camera,
      renderer: this.renderer,
      composer: this.composer,
      gui: null,
      get sizes() {
        return canvas.sizes;
      },
    };

    this.resizeRenderer();
    window.addEventListener('resize', () => this.onResize());
    window.addEventListener('pointermove', (event) => this.dispatchPointer(event));
    window.addEventListener('pointerdown', (event) => this.dispatchPointer(event));
  }

  async enableDebug(): Promise<void> {
    if (!import.meta.env.DEV || !new URLSearchParams(location.search).has('debug')) return;
    const { default: Gui } = await import('lil-gui');
    this.stage.gui = new Gui({ title: 'debug' });
    this.stage.gui.domElement.style.top = '16px';
  }

  add<T extends SceneComponent>(component: T): T {
    this.components.push(component);
    component.onResize(this.sizes);
    return component;
  }

  async warmUp(): Promise<void> {
    await this.renderer.compileAsync(this.scene, this.camera);
    this.render();
  }

  render(): void {
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;
    for (const component of this.components) component.render?.(dt);
    this.composer.render();
  }

  onScroll(scroll: number): void {
    this.scroll = scroll;
    const worldScroll = -pxToWorldY(scroll, this.sizes);
    for (const component of this.components) component.onScroll?.(scroll, worldScroll);
  }

  setLens(fov: number, distance: number): void {
    this.camera.fov = fov;
    this.camera.position.z = distance;
    this.onResize();
  }

  private onResize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.sizes = computeSizes(this.camera);
    this.resizeRenderer();
    for (const component of this.components) component.onResize(this.sizes);
    this.onScroll(this.scroll);
  }

  private resizeRenderer(): void {
    const ratio = pixelRatio();
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(window.innerWidth, window.innerHeight);
  }

  private dispatchPointer(event: PointerEvent): void {
    this.pointer.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this.pointer, this.camera);
    for (const component of this.components) component.onPointer?.(this.raycaster, event);
  }
}
