import { Box3, Group, Matrix4, type Raycaster, Vector3 } from 'three';
import { type HoverPart, hoverParts, partLabels, skills } from '../../content/copy';
import { coarsePointer, reducedMotion } from '../../scripts/motion';
import type { SceneComponent, Stage } from '../Canvas';
import { rectToWorld } from '../units';
import { query } from '../utils/dom';
import type { Laptop } from './Laptop';

const TOUR_SECONDS = 3;

export class PartViewer implements SceneComponent {
  private readonly container = query('#part-viewer-container');
  private readonly viewer = query('#part-viewer');
  private readonly name = query('#part-viewer-name');
  private readonly skill = query('#part-viewer-skill');
  private readonly description = query('#part-viewer-description');
  private readonly cta = query('[data-cta]');
  private readonly pivot = new Group();
  private hoverable = false;
  private userPicked = false;
  private current: HoverPart | null = null;
  private tourTime = 0;

  constructor(
    private readonly stage: Stage,
    private readonly laptop: Laptop,
  ) {}

  setHoverable(hoverable: boolean): void {
    if (hoverable === this.hoverable) return;
    this.hoverable = hoverable;
    this.userPicked = false;
    this.tourTime = 0;
    this.container.classList.toggle('visible', hoverable);
    this.cta.classList.toggle('visible', hoverable);
    this.select(hoverable ? 'cpu' : null);
  }

  onPointer(raycaster: Raycaster, event: PointerEvent): void {
    if (!this.hoverable) return;
    if (event.target instanceof Element && event.target.closest('a, button, dialog')) return;
    const touch = event.pointerType === 'touch';
    if (touch && event.type !== 'pointerdown') return;
    const part = this.laptop.hitTest(raycaster);
    if (part) {
      this.userPicked = true;
      this.tourTime = 0;
      this.select(part);
    } else if (this.userPicked && !touch) {
      this.select(null);
    }
  }

  onResize(): void {
    const current = this.current;
    this.current = null;
    this.select(current);
  }

  render(dt: number): void {
    if (!this.hoverable) return;
    if (coarsePointer && !reducedMotion) {
      this.tourTime += dt;
      if (this.tourTime >= TOUR_SECONDS) {
        this.tourTime = 0;
        const next = (hoverParts.indexOf(this.current ?? 'cpu') + 1) % hoverParts.length;
        this.select(hoverParts[next]!);
      }
    }
    const { x, y } = rectToWorld(this.viewer.getBoundingClientRect(), this.stage.sizes);
    this.pivot.position.set(x, y, 0);
    if (!reducedMotion) this.pivot.rotation.y += 0.02 * dt * 60;
  }

  private select(part: HoverPart | null): void {
    if (part === this.current) return;
    this.current = part;
    this.laptop.selected = part ? this.laptop.meshes.filter((mesh) => mesh.userData.part === part) : [];
    this.laptop.preview = null;
    this.pivot.clear();

    const info = part ? skills[part] : null;
    this.name.textContent = part ? partLabels[part] : '';
    this.skill.textContent = info?.skill ?? '';
    this.description.textContent = info?.description ?? '';
    if (part) this.buildPreview();
  }

  private buildPreview(): void {
    const meshes = this.laptop.selected;
    if (!meshes.length) return;
    this.laptop.root.updateMatrixWorld(true);
    const toModel = new Matrix4().copy(this.laptop.root.matrixWorld).invert();
    const copy = new Group();
    for (const mesh of meshes) {
      const clone = mesh.clone(false);
      new Matrix4().multiplyMatrices(toModel, mesh.matrixWorld).decompose(clone.position, clone.quaternion, clone.scale);
      clone.visible = true;
      copy.add(clone);
    }
    copy.updateMatrixWorld(true);
    const box = new Box3().setFromObject(copy);
    const size = box.getSize(new Vector3());
    copy.position.sub(box.getCenter(new Vector3()));

    const tilt = new Group();
    tilt.add(copy);
    this.pivot.add(tilt);
    tilt.rotation.x = 0;
    const rect = rectToWorld(this.viewer.getBoundingClientRect(), this.stage.sizes);
    this.pivot.scale.setScalar((Math.min(rect.width, rect.height) * 0.8) / Math.max(size.x, size.y, size.z));
    this.pivot.rotation.set(0.6, this.pivot.rotation.y, 0);
    this.laptop.preview = this.pivot;
  }
}
