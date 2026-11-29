import { Body, Box, type Material, Vec3 } from 'cannon-es';
import { CanvasTexture, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, TorusGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Keycap } from '../../content/copy';
import { cssColor, paletteColor } from '../utils/colors';
import { PhysicsObject } from './PhysicsObject';

export const KEY_SIZE = 0.55;
const PX = 256;

function createBody(width: number, height: number, mass: number, material: Material): Body {
  return new Body({
    mass,
    material,
    shape: new Box(new Vec3(width / 2, height / 2, KEY_SIZE / 2)),
    linearFactor: new Vec3(1, 1, 0),
    angularFactor: new Vec3(0, 0, 1),
  });
}

function shellMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.6 });
  material.color = paletteColor('surface');
  material.emissive = paletteColor('line');
  material.emissiveIntensity = 0.25;
  return material;
}

function face(key: Keycap): Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((key.width / KEY_SIZE) * PX);
  canvas.height = PX;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = cssColor('lineStrong');
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 30);
    ctx.stroke();
    ctx.fillStyle = cssColor('body');
    ctx.font = '500 66px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(key.label, canvas.width / 2, canvas.height / 2, canvas.width - 40);
  }
  const mesh = new Mesh(new PlaneGeometry(key.width, KEY_SIZE), new MeshBasicMaterial({ map: texture, transparent: true }));
  mesh.position.z = KEY_SIZE / 2 + 0.002;
  return mesh;
}

export function createKey(key: Keycap, material: Material): PhysicsObject {
  const mesh = new Group();
  mesh.add(new Mesh(new RoundedBoxGeometry(key.width, KEY_SIZE, KEY_SIZE, 3, 0.08), shellMaterial()), face(key));
  const mass = Math.min(14, 8 + (key.width - 0.6) * 8);
  return new PhysicsObject(createBody(key.width, KEY_SIZE, mass, material), mesh, key.command);
}

export const SECURITY_KEY_WIDTH = 1.3;

export function createSecurityKey(material: Material): PhysicsObject {
  const mesh = new Group();
  const stick = new Mesh(new RoundedBoxGeometry(0.8, 0.34, 0.2, 2, 0.05), shellMaterial());
  stick.position.x = -0.05;
  const plug = new Mesh(new RoundedBoxGeometry(0.26, 0.22, 0.14, 2, 0.02), new MeshStandardMaterial({ metalness: 0.4, roughness: 0.35 }));
  (plug.material as MeshStandardMaterial).color = paletteColor('dim');
  plug.position.x = 0.48;
  const ringMaterial = new MeshStandardMaterial({ roughness: 0.4 });
  ringMaterial.color = paletteColor('dim');
  const ring = new Mesh(new TorusGeometry(0.13, 0.035, 10, 32), ringMaterial);
  ring.position.x = -0.55;
  mesh.add(stick, plug, ring);
  return new PhysicsObject(createBody(SECURITY_KEY_WIDTH, 0.34, 9, material), mesh, 'whoami');
}
