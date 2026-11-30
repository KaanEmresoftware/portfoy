import {
  type BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  Path,
  PlaneGeometry,
  Shape,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PartName } from './parts';

export type Finish = 'metal' | 'trackpad' | 'key' | 'dark' | 'glass' | 'lens' | 'board' | 'chip' | 'copper' | 'battery';

function mesh(geometry: BufferGeometry, grey: number, finish: Finish, x = 0, y = 0, z = 0): Mesh {
  const material = new MeshBasicMaterial();
  material.color.setRGB(grey, grey, grey);
  const result = new Mesh(geometry, material);
  result.position.set(x, y, z);
  result.userData.finish = finish;
  return result;
}

function box(w: number, h: number, d: number, grey: number, finish: Finish, x = 0, y = 0, z = 0): Mesh {
  const radius = Math.min(0.02, Math.min(w, h, d) * 0.3);
  return mesh(new RoundedBoxGeometry(w, h, d, 2, radius), grey, finish, x, y, z);
}

function roundedRect<T extends Path>(path: T, w: number, d: number, r: number): T {
  const x = w / 2;
  const y = d / 2;
  path.moveTo(-x + r, -y);
  path.lineTo(x - r, -y);
  path.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x, y - r);
  path.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  path.lineTo(-x + r, y);
  path.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(-x, -y + r);
  path.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}

function slabGeometry(shape: Shape, h: number, bevel: number): BufferGeometry {
  const geometry = new ExtrudeGeometry(shape, {
    depth: h - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -h / 2 + bevel, 0);
  return toCreasedNormals(geometry, Math.PI / 5);
}

const slab = (w: number, h: number, d: number, r: number, grey: number, finish: Finish, x = 0, y = 0, z = 0, bevel = Math.min(0.012, h / 3)): Mesh =>
  mesh(slabGeometry(roundedRect(new Shape(), w, d, r), h, bevel), grey, finish, x, y, z);

function decal(w: number, d: number, pixels: number, draw: (ctx: CanvasRenderingContext2D, scale: number) => void): Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * pixels);
  canvas.height = Math.round(d * pixels);
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, pixels);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const geometry = new PlaneGeometry(w, d);
  geometry.rotateX(-Math.PI / 2);
  const result = new Mesh(geometry, new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  result.userData.decal = true;
  result.visible = false;
  return result;
}

function part(name: PartName, x: number, y: number, z: number, ...children: Object3D[]): Group {
  const group = new Group();
  group.name = name;
  group.position.set(x, y, z);
  group.add(...children);
  return group;
}

const OUTER = new Set(['bottom_case', 'top_case', 'keyboard', 'trackpad', 'lid']);

const ROWS = [
  'esc:1.5 F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 ⏻',
  '" 1 2 3 4 5 6 7 8 9 0 * - ⌫:1.5',
  'tab:1.5 Q W E R T Y U I O P Ğ Ü ,',
  'caps:1.75 A S D F G H J K L Ş İ enter:1.75',
  'shift:2.25 Z X C V B N M Ö Ç . shift:2.25',
  'fn ctrl alt cmd:1.25 _:5 cmd:1.25 alt ◀ ▲ ▶',
];
const KEYS = { width: 2.5, depth: 0.865, functionRow: 0.09, row: 0.155, gap: 0.022, height: 0.012 };

function keyboard(): Group {
  const unit = KEYS.width / 14.5;
  const keys: { label: string; x: number; z: number; w: number; d: number; shade: number }[] = [];
  let top = -KEYS.depth / 2;
  ROWS.forEach((row, r) => {
    const depth = r === 0 ? KEYS.functionRow : KEYS.row;
    let left = -KEYS.width / 2;
    for (const [i, entry] of row.split(' ').entries()) {
      const [label = '', units = '1'] = entry.split(':');
      const width = Number(units) * unit;
      keys.push({ label: label === '_' ? '' : label, x: left + width / 2, z: top + depth / 2, w: width - KEYS.gap, d: depth - KEYS.gap, shade: (r % 2) * 2 + (i % 2) });
      left += width;
    }
    top += depth;
  });

  const legends = decal(KEYS.width, KEYS.depth, 560, (ctx, scale) => {
    ctx.fillStyle = '#b9c0c5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const key of keys) {
      ctx.font = `500 ${key.label.length > 1 || key.d < 0.1 ? 26 : 40}px "JetBrains Mono", monospace`;
      ctx.fillText(key.label, (key.x + KEYS.width / 2) * scale, (key.z + KEYS.depth / 2) * scale, key.w * scale - 6);
    }
  });
  legends.position.y = KEYS.height / 2 + 0.001;
  const caps = [0.48, 0.52, 0.56, 0.6].map((grey, shade) => {
    const group = keys.filter((key) => key.shade === shade);
    const geometries = group.map((key) => new RoundedBoxGeometry(key.w, KEYS.height, key.d, 2, 0.008).translate(key.x, 0, key.z));
    const merged = mergeGeometries(geometries);
    for (const geometry of geometries) geometry.dispose();
    return mesh(merged, grey, 'key');
  });
  return part('keyboard', 0, 0.264, -0.38, ...caps, legends);
}

function speaker(x: number): Mesh {
  const grille = decal(0.13, 0.82, 400, (ctx) => {
    ctx.fillStyle = '#07090a';
    for (let y = 6; y < ctx.canvas.height - 4; y += 11) {
      for (let col = 6; col < ctx.canvas.width - 4; col += 11) {
        ctx.beginPath();
        ctx.arc(col, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  grille.position.set(x, 0.042, -0.38);
  return grille;
}

function ports(): Mesh[] {
  const slots: [number, number, number, number][] = [
    [-1, -0.62, 0.13, 0.03],
    [-1, -0.42, 0.13, 0.03],
    [-1, -0.2, 0.05, 0.05],
    [1, -0.6, 0.2, 0.045],
    [1, -0.34, 0.19, 0.04],
    [1, -0.1, 0.13, 0.03],
  ];
  return slots.map(([side, z, length, height]) => box(0.012, height * 0.7, length, 0.08, 'dark', side * 1.497, 0.162, z));
}

function fan(): Group {
  const blades = Array.from({ length: 7 }, (_, i) => {
    const holder = new Group();
    holder.rotation.y = (i / 7) * Math.PI * 2;
    const blade = box(0.16, 0.008, 0.055, 0.54, 'dark', 0.14, 0.02, 0);
    blade.rotation.set(0.45, 0.35, 0);
    holder.add(blade);
    return holder;
  });
  const rim = mesh(new TorusGeometry(0.26, 0.022, 8, 40), 0.46, 'dark', 0, 0.012, 0);
  rim.rotation.x = Math.PI / 2;
  return part(
    'fan',
    1.12,
    0.17,
    -0.62,
    mesh(new CylinderGeometry(0.26, 0.26, 0.02, 40), 0.36, 'chip', 0, -0.02, 0),
    rim,
    mesh(new CylinderGeometry(0.07, 0.07, 0.06, 24), 0.2, 'metal'),
    ...blades,
  );
}

function heatPipe(): Group {
  const curve = new CatmullRomCurve3([
    new Vector3(-0.1, 0, -0.45),
    new Vector3(0.12, 0, -0.84),
    new Vector3(0.7, 0, -0.9),
    new Vector3(1.0, 0, -0.68),
  ]);
  return part('heat_pipe', 0, 0.215, 0, mesh(new TubeGeometry(curve, 48, 0.025, 10), 0.56, 'copper'));
}

function topCase(): Group {
  const hinge = mesh(new CylinderGeometry(0.022, 0.022, 2.3, 24), 0.18, 'dark', 0, 0.028, -0.99);
  hinge.rotation.z = Math.PI / 2;
  return part(
    'top_case',
    0,
    0.22,
    0,
    slab(3, 0.055, 2.05, 0.13, 0.3, 'metal', 0, 0.0125, 0, 0.005),
    slab(2.54, 0.006, 0.9, 0.03, 0.16, 'dark', 0, 0.039, -0.38),
    slab(0.42, 0.006, 0.035, 0.015, 0.18, 'dark', 0, 0.039, 0.995),
    hinge,
    speaker(-1.37),
    speaker(1.37),
  );
}

function bezel(): Mesh {
  const frame = roundedRect(new Shape(), 2.94, 1.99, 0.09);
  frame.holes.push(roundedRect(new Path(), 2.72, 1.77, 0.02));
  return mesh(slabGeometry(frame, 0.02, 0.005), 0.32, 'glass');
}

export function createLaptop(): Group {
  const root = new Group();
  const feet = [-1.15, 1.15].flatMap((x) => [-0.75, 0.75].map((z) => slab(0.34, 0.016, 0.08, 0.035, 0.1, 'dark', x, 0.11, z)));
  const cells = [-0.4, 0.4].map((x) => box(0.025, 0.006, 0.76, 0.12, 'dark', x, 0.047, 0));
  const lens = mesh(new CylinderGeometry(0.018, 0.018, 0.034, 24), 0.2, 'lens');

  root.add(
    part('bottom_case', 0, 0.05, 0, slab(3, 0.04, 2.05, 0.13, 0.2, 'metal', 0, 0.135, 0, 0.016), ...ports(), ...feet),
    part('battery', 0, 0.145, 0.5, box(2.4, 0.07, 0.8, 0.34, 'battery'), ...cells),
    part('motherboard', 0, 0.12, -0.45, box(2.8, 0.04, 1, 0.27, 'board')),
    part('cpu', -0.1, 0.16, -0.45, box(0.3, 0.04, 0.3, 0.62, 'chip'), box(0.18, 0.008, 0.18, 0.72, 'metal', 0, 0.022, 0)),
    part('ram_1', 0.4, 0.17, -0.42, box(0.2, 0.05, 0.45, 0.48, 'board'), box(0.14, 0.008, 0.34, 0.14, 'chip', 0, 0.027, 0)),
    part('ram_2', 0.67, 0.17, -0.2, box(0.2, 0.05, 0.45, 0.52, 'board'), box(0.14, 0.008, 0.34, 0.14, 'chip', 0, 0.027, 0)),
    part('ssd', -0.85, 0.155, -0.2, box(0.75, 0.03, 0.2, 0.44, 'board'), box(0.2, 0.008, 0.14, 0.68, 'chip', 0.18, 0.018, 0)),
    part('tpm_chip', -0.95, 0.155, -0.66, box(0.14, 0.03, 0.12, 0.7, 'chip')),
    part('wifi_module', 1.15, 0.155, -0.14, box(0.22, 0.03, 0.22, 0.4, 'board'), box(0.1, 0.008, 0.1, 0.64, 'metal', 0, 0.018, 0)),
    heatPipe(),
    part('cold_plate', -0.1, 0.2, -0.45, box(0.4, 0.03, 0.4, 0.58, 'copper')),
    fan(),
    topCase(),
    keyboard(),
    part('trackpad', 0, 0.261, 0.52, slab(1.4, 0.004, 0.82, 0.05, 0.42, 'trackpad')),
  );

  const lid = new Group();
  lid.name = 'lid';
  lid.position.set(0, 0.275, -1);
  lid.add(
    part('lid_back', 0, 0.046, 1, slab(3, 0.03, 2.05, 0.13, 0.24, 'metal')),
    part('bezel', 0, 0.02, 1, bezel()),
    part('display_panel', 0, 0.022, 1, box(2.72, 0.02, 1.77, 0.46, 'glass')),
    part('webcam', 0, 0.006, 1.935, slab(0.16, 0.026, 0.05, 0.022, 0.66, 'glass'), lens),
  );
  root.add(lid);
  for (const child of root.children) {
    if (OUTER.has(child.name)) continue;
    child.position.y = 0.17 + (child.position.y - 0.1) * 0.55;
    child.scale.y = 0.55;
  }
  return root;
}
