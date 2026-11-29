import { Body, ContactMaterial, Material, Plane, SAPBroadphase, Vec3, World } from 'cannon-es';
import { AmbientLight, BoxGeometry, DirectionalLight, Group, Mesh, MeshBasicMaterial, type Raycaster } from 'three';
import { keycaps } from '../../content/copy';
import type { SceneComponent, Stage } from '../Canvas';
import { pxToWorldY, type Sizes } from '../units';
import { paletteColor } from '../utils/colors';
import { query, watchVisibility } from '../utils/dom';
import { createKey, createSecurityKey, KEY_SIZE, SECURITY_KEY_WIDTH } from './Keycap';
import type { PhysicsObject } from './PhysicsObject';

const FLOOR_LIFT = 0.55;
const WAKE_AT_PX = 100;
const ON_FLOOR = 6;

export class PhysicsFooter implements SceneComponent {
  private readonly world = new World();
  private readonly group = new Group();
  private readonly walls: Body[] = [];
  private readonly objects: { object: PhysicsObject; width: number }[] = [];
  private readonly floorLine = new Mesh(new BoxGeometry(1, 0.008, 0.01), new MeshBasicMaterial());
  private readonly footer = query('#footer');
  private readonly section = watchVisibility('#footer');
  private started = false;
  private awake = false;

  constructor(
    private readonly stage: Stage,
    private readonly onKey: (command: string) => void,
  ) {
    this.world.gravity.set(0, -9.82, 0);
    this.world.broadphase = new SAPBroadphase(this.world);
    this.world.allowSleep = true;

    const surface = new Material('surface');
    const plastic = new Material('plastic');
    const contact = { friction: 0.8, restitution: 0.15 };
    this.world.addContactMaterial(new ContactMaterial(surface, plastic, contact));
    this.world.addContactMaterial(new ContactMaterial(plastic, plastic, contact));

    const floor = new Body({ mass: 0, material: surface, shape: new Plane() });
    floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(floor);
    for (const turn of [Math.PI / 2, -Math.PI / 2]) {
      const wall = new Body({ mass: 0, material: surface, shape: new Plane(), position: new Vec3() });
      wall.quaternion.setFromEuler(0, turn, 0);
      this.walls.push(wall);
      this.world.addBody(wall);
    }

    for (const key of keycaps) this.objects.push({ object: createKey(key, plastic), width: key.width });
    this.objects.push({ object: createSecurityKey(plastic), width: SECURITY_KEY_WIDTH });
    for (const { object } of this.objects) {
      this.world.addBody(object.body);
      this.group.add(object.mesh);
    }

    (this.floorLine.material as MeshBasicMaterial).color = paletteColor('line');
    const light = new DirectionalLight(0xffffff, 2);
    light.position.set(0, 2, 2);
    this.group.add(this.floorLine);
    this.group.visible = false;
    stage.scene.add(this.group, new AmbientLight(0xffffff, 2), light);
    this.arrange(stage.sizes);
  }

  onResize(sizes: Sizes): void {
    this.walls[0]!.position.set(-sizes.width / 2, 0, 0);
    this.walls[1]!.position.set(sizes.width / 2, 0, 0);
    this.walls.forEach((wall) => (wall.aabbNeedsUpdate = true));
    this.floorLine.scale.x = sizes.width;
    this.arrange(sizes);
    this.placeFloor();
  }

  onScroll(): void {
    this.placeFloor();
    if (!this.awake && this.started && this.footer.getBoundingClientRect().top <= WAKE_AT_PX) {
      this.awake = true;
      this.objects.forEach(({ object }) => object.wake());
    }
  }

  render(dt: number): void {
    this.group.visible = this.section.visible;
    if (!this.section.visible) return;
    if (!this.started) {
      this.started = true;
      this.onScroll();
    }
    this.world.step(1 / 60, dt, 3);
    this.objects.forEach(({ object }) => object.sync());
  }

  onPointer(raycaster: Raycaster, event: PointerEvent): void {
    if (!this.group.visible || event.type !== 'pointerdown') return;
    if (event.target instanceof Element && event.target.closest('a, button, input, dialog')) return;
    this.group.updateMatrixWorld(true);
    for (const { object } of this.objects) {
      if (object.waiting || !raycaster.intersectObject(object.mesh, true).length) continue;
      object.poke();
      this.onKey(object.command);
      return;
    }
  }

  private arrange(sizes: Sizes): void {
    const half = sizes.width / 2;
    let x = -half + 0.1;
    let row = 0;
    const slack = Math.max(0, sizes.width - 0.2 - this.objects.slice(0, ON_FLOOR).reduce((sum, o) => sum + o.width, 0)) / ON_FLOOR;
    this.objects.forEach(({ object, width }, i) => {
      if (i < ON_FLOOR) {
        if (this.awake) return;
        if (x + width > half - 0.05) {
          x = -half + 0.1;
          row++;
        }
        object.place(x + width / 2 + slack / 2, KEY_SIZE / 2 + row * (KEY_SIZE + 0.02), 0);
        x += width + Math.max(slack, 0.06);
        return;
      }
      if (this.awake) return;
      const order = i - ON_FLOOR;
      const spread = ((order * 0.381) % 1) - 0.5;
      object.place(spread * Math.max(0, sizes.width - width - 0.6), sizes.height + 0.5 + order * 0.8, spread * 1.2);
      object.wait();
    });
  }

  private placeFloor(): void {
    const rect = this.footer.getBoundingClientRect();
    this.group.position.y = -pxToWorldY(rect.top + rect.height / 2, this.stage.sizes) + FLOOR_LIFT;
  }
}
