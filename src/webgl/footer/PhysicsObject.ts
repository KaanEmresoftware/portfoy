import { type Body, Vec3 } from 'cannon-es';
import type { Group } from 'three';

export class PhysicsObject {
  waiting = false;

  constructor(
    readonly body: Body,
    readonly mesh: Group,
    readonly command: string,
  ) {
    this.sync();
  }

  place(x: number, y: number, tilt: number): void {
    this.body.position.set(x, y, 0);
    this.body.previousPosition.copy(this.body.position);
    this.body.interpolatedPosition.copy(this.body.position);
    this.body.quaternion.setFromEuler(0, 0, tilt);
    this.body.velocity.setZero();
    this.body.angularVelocity.setZero();
    this.body.aabbNeedsUpdate = true;
    this.sync();
  }

  wait(): void {
    this.waiting = true;
    this.mesh.visible = false;
    this.body.sleep();
  }

  wake(): void {
    if (!this.waiting) return;
    this.waiting = false;
    this.mesh.visible = true;
    this.body.wakeUp();
  }

  poke(): void {
    this.body.wakeUp();
    const kick = new Vec3((Math.random() - 0.5) * 3, 5 + Math.random() * 2, 0);
    this.body.applyImpulse(kick.scale(this.body.mass), new Vec3((Math.random() - 0.5) * 0.2, 0, 0));
  }

  sync(): void {
    const { position, quaternion } = this.body;
    this.mesh.position.set(position.x, position.y, position.z);
    this.mesh.quaternion.set(quaternion.x, quaternion.y, quaternion.z, quaternion.w);
  }
}
