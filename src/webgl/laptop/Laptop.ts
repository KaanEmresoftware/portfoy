import { gsap } from 'gsap';
import {
  DataTexture,
  DoubleSide,
  FloatType,
  Group,
  HalfFloatType,
  Mesh,
  type Material,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
  NearestFilter,
  type Object3D,
  type Raycaster,
  RGBAFormat,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { asset } from '../../scripts/asset';
import type { HoverPart } from '../../content/copy';
import type { SceneComponent, Stage } from '../Canvas';
import partFrag from '../shaders/part.frag?raw';
import partVert from '../shaders/part.vert?raw';
import sobelFrag from '../shaders/sobel.frag?raw';
import sobelVert from '../shaders/sobel.vert?raw';
import { pixelRatio, rectToWorld } from '../units';
import { paletteColor } from '../utils/colors';
import { query, watchVisibility } from '../utils/dom';
import { createLaptop, type Finish } from './LaptopFactory';
import { explodeOffsets, hoverOf, LID_OPEN, MODEL_WIDTH, type PartName, partNames, USE_GLB } from './parts';

export const HERO = { rx: 0.32, ry: -0.45, x: 0, y: -0.35, z: 0 };

export interface LaptopState {
  pose: { rx: number; ry: number; x: number; y: number; z: number };
  dive: number;
  lid: number;
  explode: Record<PartName, number>;
  screenMix: number;
  blueprint: number;
  hero: number;
}

interface Part {
  object: Object3D;
  base: Vector3;
}

export async function loadLaptopModel(): Promise<Group> {
  if (!USE_GLB) return createLaptop();
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  return (await new GLTFLoader().loadAsync(asset('models/laptop.glb'))).scene;
}

export class Laptop implements SceneComponent {
  readonly state: LaptopState = {
    pose: { ...HERO },
    dive: 0,
    lid: 0,
    explode: Object.fromEntries(partNames.map((name) => [name, 0])) as Record<PartName, number>,
    screenMix: 0,
    blueprint: 0,
    hero: 1,
  };
  readonly root = new Group();
  readonly parts = new Map<PartName, Part>();
  readonly sectionDone = { value: 0 };
  selected: Mesh[] = [];
  preview: Object3D | null = null;
  screenPass: ((target: WebGLRenderTarget) => void) | null = null;
  screen: { object: Object3D; width: number; height: number } | null = null;
  readonly meshes: Mesh[] = [];
  private readonly decals: Mesh[] = [];
  private readonly finishes: Record<Finish, MeshStandardMaterial>;
  private readonly shadedTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
  private readonly fit = { scale: 1, y: 0 };
  private readonly title = query('#section-hero-laptop h1');
  private readonly heroText = query('#section-hero-laptop [data-hero-text]');

  private readonly rig = new Group();
  private readonly model: Group;
  private readonly lidGroup: Object3D | undefined;
  private readonly scaler = query('#laptop-scaler');
  private readonly section = watchVisibility('#section-hero-laptop');
  private readonly targetA = Laptop.createTarget();
  private readonly targetB = Laptop.createTarget();
  private readonly screenTarget = Laptop.createTarget();
  private readonly material: ShaderMaterial;
  private readonly pass: ShaderPass;
  private baseScale = 1;
  private readonly screenCentre = new Vector3();

  constructor(
    private readonly stage: Stage,
    model: Group,
    finishes: Record<Finish, MeshStandardMaterial>,
  ) {
    this.model = model;
    this.finishes = finishes;
    this.replaceMaterials();
    this.rig.add(model);
    this.root.add(this.rig);
    stage.scene.add(this.root);

    for (const name of partNames) {
      const object = model.getObjectByName(name);
      if (!object) {
        console.warn(`Laptop model has no node called "${name}"`);
        continue;
      }
      this.parts.set(name, { object, base: object.position.clone() });
      object.traverse((child) => {
        child.userData.part = hoverOf[name];
      });
    }
    this.lidGroup = model.getObjectByName('lid');

    const empty = new DataTexture(new Uint8Array(4), 1, 1);
    empty.needsUpdate = true;
    this.material = new ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        tDiffuse1: { value: this.targetA.texture },
        tDiffuse2: { value: this.targetB.texture },
        tScreen: { value: empty },
        resolution: { value: new Vector2(1, 1) },
        uYprogress: this.sectionDone,
        uScreenMix: { value: 0 },
        tShaded: { value: this.shadedTarget.texture },
        uBlueprint: { value: 0 },
        uScanColor: { value: paletteColor('accent') },
        uBackgroundColor: { value: paletteColor('bg') },
        uSelectionColor: { value: paletteColor('accent') },
      },
      vertexShader: sobelVert,
      fragmentShader: sobelFrag,
    });
    this.pass = new ShaderPass(this.material);
    stage.composer.addPass(this.pass);

    const folder = stage.gui?.addFolder('laptop');
    if (folder) {
      for (const key of ['rx', 'ry', 'x', 'y', 'z'] as const) folder.add(this.state.pose, key, -8, 8).listen();
      folder.add(this.state, 'lid', 0, LID_OPEN).listen();
      folder.add(this.state, 'dive', 0, 1).listen();
      folder.add(this.state, 'blueprint', 0, 1).listen();
    }
  }

  prepareIn(): void {
    Object.assign(this.state.pose, { y: -this.stage.sizes.height * 0.7, ry: Math.PI * 1.3 });
  }

  animateIn(): gsap.core.Timeline {
    const duration = 0.9;
    return gsap
      .timeline()
      .to(this.state.pose, { y: HERO.y, ry: HERO.ry, duration, ease: 'power2.out' }, 0)
      .fromTo(this.state, { lid: 0 }, { lid: LID_OPEN, duration: 0.8, ease: 'power3.out' }, duration)
      .fromTo(this.state, { screenMix: 0 }, { screenMix: 1, duration: 0.5 }, duration + 0.3);
  }

  onResize(): void {
    this.baseScale = rectToWorld(this.scaler.getBoundingClientRect(), this.stage.sizes).width / MODEL_WIDTH;
    const ratio = Math.ceil(pixelRatio());
    const width = window.innerWidth * ratio;
    const height = window.innerHeight * ratio;
    for (const target of [this.targetA, this.targetB, this.screenTarget]) target.setSize(width, height);
    (this.material.uniforms.resolution!.value as Vector2).set(width, height);
    this.shadedTarget.setSize(window.innerWidth * pixelRatio(), window.innerHeight * pixelRatio());
    this.fitHero();
  }

  async warmUp(): Promise<void> {
    const { renderer, camera } = this.stage;
    const restore = this.useFinishes();
    renderer.setRenderTarget(this.shadedTarget);
    const compiled = renderer.compileAsync(this.root, camera);
    renderer.setRenderTarget(null);
    restore();
    await compiled;
  }

  private fitHero(): void {
    const { pose, explode, dive, lid, hero } = this.state;
    const saved = { dive, lid, hero, pose: { ...HERO }, explode: partNames.map((name) => explode[name]) };
    for (const key of ['rx', 'ry', 'x', 'y', 'z'] as const) saved.pose[key] = pose[key];
    Object.assign(pose, HERO);
    Object.assign(this.state, { dive: 0, lid: LID_OPEN, hero: 1 });
    for (const name of partNames) explode[name] = 0;
    Object.assign(this.fit, { scale: 1, y: 0 });

    const height = window.innerHeight;
    const top = this.title.offsetTop + this.title.offsetHeight + Math.max(32, height * 0.07);
    const bottom = window.innerWidth < 768 ? this.heroText.offsetTop - 16 : height - Math.max(24, height * 0.06);
    const [first, last] = this.verticalBounds();
    this.fit.scale = Math.min(1, Math.max(bottom - top, 1) / (last - first));
    const [a, b] = this.verticalBounds();
    this.fit.y = -(((top + bottom) / 2 - (a + b) / 2) * this.stage.sizes.height) / height;

    Object.assign(pose, saved.pose);
    Object.assign(this.state, { dive: saved.dive, lid: saved.lid, hero: saved.hero });
    partNames.forEach((name, i) => (explode[name] = saved.explode[i]!));
  }

  private verticalBounds(): [number, number] {
    this.apply();
    const { camera } = this.stage;
    camera.updateMatrixWorld();
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    const point = new Vector3();
    for (const mesh of this.meshes) {
      mesh.geometry.computeBoundingBox();
      const box = mesh.geometry.boundingBox!;
      for (let corner = 0; corner < 8; corner++) {
        point.set(corner & 1 ? box.max.x : box.min.x, corner & 2 ? box.max.y : box.min.y, corner & 4 ? box.max.z : box.min.z);
        const y = ((1 - point.applyMatrix4(mesh.matrixWorld).project(camera).y) / 2) * window.innerHeight;
        min = Math.min(min, y);
        max = Math.max(max, y);
      }
    }
    return [min, max];
  }

  private useFinishes(): () => void {
    const drawn: Material[] = this.meshes.map((mesh) => mesh.material as Material);
    for (const mesh of this.meshes) mesh.material = this.finishes[(mesh.userData.finish as Finish | undefined) ?? 'metal'];
    for (const decal of this.decals) decal.visible = true;
    return () => {
      this.meshes.forEach((mesh, i) => (mesh.material = drawn[i]!));
      for (const decal of this.decals) decal.visible = false;
    };
  }

  get active(): boolean {
    return this.section.visible && this.sectionDone.value < 1;
  }

  render(): void {
    this.pass.enabled = this.active;
    this.root.visible = false;
    if (!this.active) return;

    this.apply();
    this.root.visible = true;
    const { renderer, camera } = this.stage;
    const { blueprint } = this.state;
    if (blueprint < 1) {
      const restore = this.useFinishes();
      renderer.setRenderTarget(this.shadedTarget);
      renderer.render(this.root, camera);
      restore();
    }
    if (blueprint > 0) this.renderDrawing();

    this.material.uniforms.uScreenMix!.value = this.state.screenMix;
    this.material.uniforms.uBlueprint!.value = blueprint;
    if (this.screenPass) {
      this.material.uniforms.tScreen!.value = this.screenTarget.texture;
      this.screenPass(this.screenTarget);
    }

    renderer.setRenderTarget(null);
    this.root.visible = false;
  }

  private renderDrawing(): void {
    const { renderer, camera } = this.stage;
    const selected = new Set(this.selected);

    for (const mesh of this.meshes) mesh.visible = !selected.has(mesh);
    renderer.setRenderTarget(this.targetA);
    renderer.render(this.root, camera);

    for (const mesh of this.meshes) mesh.visible = selected.has(mesh);
    renderer.setRenderTarget(this.targetB);
    renderer.render(this.root, camera);
    if (this.preview) {
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(this.preview, camera);
      renderer.autoClear = true;
    }
    for (const mesh of this.meshes) mesh.visible = true;
  }

  apply(): void {
    const { state } = this;
    let exploded = 0;
    for (const name of partNames) {
      const part = this.parts.get(name);
      exploded += state.explode[name];
      if (!part) continue;
      part.object.position.copy(part.base);
      part.object.position.y += state.explode[name] * explodeOffsets[name];
    }
    exploded /= partNames.length;
    if (this.lidGroup) this.lidGroup.rotation.x = -state.lid;

    const open = state.lid / LID_OPEN;
    this.rig.position.y = -(0.2 + 0.7 * open) * (1 - exploded) - 3.35 * exploded;

    const { rx, ry, x, y, z } = state.pose;
    const distance = this.stage.camera.position.z - z;
    const { camera } = this.stage;
    const visibleHeight = (this.stage.sizes.height * distance) / camera.position.z;
    const fit = Math.min(1, (0.74 * visibleHeight) / (6.9 * this.baseScale));
    const resting = 1 + (this.fit.scale - 1) * state.hero;
    this.root.scale.setScalar(this.baseScale * (1 + (fit - 1) * exploded) * resting);
    this.root.rotation.set(rx, ry, 0);
    this.root.position.set(x, y + this.fit.y * state.hero, z);
    if (state.dive > 0) this.applyDive(state.dive);
    this.root.updateMatrixWorld(true);
  }

  private applyDive(amount: number): void {
    if (!this.screen) return;
    this.root.updateMatrixWorld(true);
    const scale = this.root.scale.x;
    const { camera } = this.stage;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const fitAxis = camera.aspect < 1 ? Math.max : Math.min;
    const distance =
      0.98 * fitAxis((this.screen.height * scale) / (2 * tan), (this.screen.width * scale) / (2 * tan * camera.aspect));
    this.screen.object.getWorldPosition(this.screenCentre);
    const offset = new Vector3(0, 0, camera.position.z - distance).sub(this.screenCentre);
    this.root.position.addScaledVector(offset, amount);
  }

  private replaceMaterials(): void {
    this.model.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      if (object.userData.decal) {
        this.decals.push(object);
        return;
      }
      const original = (Array.isArray(object.material) ? object.material[0] : object.material) as MeshBasicMaterial;
      object.material = new ShaderMaterial({
        uniforms: { uColor: { value: original.color.clone() } },
        vertexShader: partVert,
        fragmentShader: partFrag,
        side: DoubleSide,
      });
      object.frustumCulled = false;
      this.meshes.push(object);
    });
  }

  hitTest(raycaster: Raycaster): HoverPart | undefined {
    const [hit] = raycaster.intersectObjects(this.meshes, false);
    return hit?.object.userData.part as HoverPart | undefined;
  }

  private static createTarget(): WebGLRenderTarget {
    return new WebGLRenderTarget(1, 1, { format: RGBAFormat, type: FloatType, minFilter: NearestFilter, magFilter: NearestFilter });
  }
}
