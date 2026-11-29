import { DoubleSide, MeshStandardMaterial, PMREMGenerator, type WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Finish } from './LaptopFactory';

const LOOKS: Record<Finish, [number, number, number, number]> = {
  metal: [0x8d9298, 0.9, 0.42, 0.75],
  trackpad: [0x767b81, 0.85, 0.3, 0.65],
  key: [0x17191c, 0.15, 0.55, 0.7],
  dark: [0x0c0e10, 0.3, 0.6, 0.5],
  glass: [0x050607, 0.1, 0.12, 0.35],
  lens: [0x14202c, 0.8, 0.08, 0.9],
  board: [0x1f2a27, 0.2, 0.7, 0.7],
  chip: [0x121315, 0.3, 0.45, 0.8],
  copper: [0xa8744c, 0.95, 0.4, 0.7],
  battery: [0x26292d, 0.2, 0.75, 0.7],
};

export function createFinishes(renderer: WebGLRenderer): Record<Finish, MeshStandardMaterial> {
  const generator = new PMREMGenerator(renderer);
  const environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
  generator.dispose();
  return Object.fromEntries(
    Object.entries(LOOKS).map(([name, [color, metalness, roughness, envMapIntensity]]) => [
      name,
      new MeshStandardMaterial({ color, metalness, roughness, envMap: environment, envMapIntensity, side: DoubleSide }),
    ]),
  ) as Record<Finish, MeshStandardMaterial>;
}
