import { DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, type WebGLRenderTarget } from 'three';
import { screenCode } from '../../content/copy';
import type { SceneComponent, Stage } from '../Canvas';
import { CodeTexture } from '../CodeTexture';
import type { Laptop } from './Laptop';

const SIZE = { width: 2.62, height: 1.69 };

export class ScreenContent implements SceneComponent {
  private readonly code = new CodeTexture(screenCode, { fontSize: 25, lineHeight: 35, typing: true });
  private readonly surface = new Mesh(
    new PlaneGeometry(SIZE.width, SIZE.height),
    new MeshBasicMaterial({ map: this.code.texture }),
  );
  private readonly depthOnly = new MeshBasicMaterial({ colorWrite: false, side: DoubleSide });

  constructor(
    private readonly stage: Stage,
    private readonly laptop: Laptop,
  ) {
    const panel = laptop.parts.get('display_panel')?.object;
    if (!panel) return;
    this.surface.rotation.x = Math.PI / 2;
    this.surface.position.y = -0.013;
    this.surface.visible = false;
    panel.add(this.surface);
    laptop.screen = { object: this.surface, ...SIZE };
    laptop.screenPass = (target) => this.draw(target);
  }

  onResize(): void {
  }

  render(dt: number): void {
    if (this.laptop.active) this.code.update(dt);
  }

  private draw(target: WebGLRenderTarget): void {
    const materials = this.laptop.meshes.map((mesh) => mesh.material);
    for (const mesh of this.laptop.meshes) mesh.material = this.depthOnly;
    this.surface.visible = true;
    this.stage.renderer.setRenderTarget(target);
    this.stage.renderer.render(this.laptop.root, this.stage.camera);
    this.surface.visible = false;
    this.laptop.meshes.forEach((mesh, i) => {
      mesh.material = materials[i]!;
    });
  }
}
