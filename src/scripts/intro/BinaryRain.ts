import { cssColor } from '../../webgl/utils/colors';

interface Layer {
  size: number;
  speed: readonly [number, number];
  range: readonly [string, string];
  spacing: number;
  density: number;
  soft: boolean;
}

const LAYERS: readonly Layer[] = [
  { size: 10, speed: [40, 70], range: ['#1E2427', '#2E3538'], spacing: 12, density: 1, soft: false },
  { size: 14, speed: [80, 130], range: ['#2E3538', '#565F66'], spacing: 18, density: 1, soft: false },
  { size: 20, speed: [150, 220], range: ['#565F66', '#9AA3A9'], spacing: 20, density: 0.35, soft: true },
];
const LEVELS = 6;
const TAIL = [8, 28] as const;
const FLIP = 0.04;
const MAX_WAIT = 0.6;
const SEED = 0x5eed;

interface Column {
  x: number;
  y: number;
  speed: number;
  wait: number;
  length: number;
  digits: Uint8Array;
}

function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hex = (colour: string): number[] => [1, 3, 5].map((i) => Number.parseInt(colour.slice(i, i + 2), 16));

interface Atlas {
  image: HTMLCanvasElement;
  cell: number;
}

function createAtlas(layer: Layer, ratio: number): Atlas {
  const cell = Math.ceil(layer.size * 1.4 * ratio);
  const image = document.createElement('canvas');
  image.width = cell * LEVELS * 2;
  image.height = cell;
  const ctx = image.getContext('2d')!;
  ctx.font = `500 ${layer.size * ratio}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const [from, to] = [hex(layer.range[0]), hex(layer.range[1])];
  const blur = 0.8 * ratio;
  const offsets = layer.soft ? [[0, 0], [blur, 0], [-blur, 0], [0, blur], [0, -blur]] : [[0, 0]];
  ctx.globalAlpha = layer.soft ? 0.4 : 1;
  for (let level = 0; level < LEVELS; level++) {
    const mix = level / (LEVELS - 1);
    ctx.fillStyle = `rgb(${from.map((v, i) => Math.round(v + (to[i]! - v) * mix)).join(' ')})`;
    for (let digit = 0; digit < 2; digit++) {
      for (const [dx = 0, dy = 0] of offsets) ctx.fillText(String(digit), (level * 2 + digit + 0.5) * cell + dx, cell / 2 + dy);
    }
  }
  return { image, cell };
}

export interface QuietZone {
  x: number;
  y: number;
  width: number;
  height: number;
}

export class BinaryRain {
  speedMul = 1;

  private readonly ctx: CanvasRenderingContext2D;
  private readonly next = random(SEED);
  private layers: { layer: Layer; atlas: Atlas; columns: Column[] }[] = [];
  private frame = 0;
  private last = 0;
  private width = 0;
  private height = 0;
  private ratio = 1;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly textBox: () => QuietZone,
  ) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  start(): void {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.loop);
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  destroy(): void {
    this.stop();
    window.removeEventListener('resize', this.resize);
    this.layers = [];
    this.canvas.width = this.canvas.height = 0;
  }

  private readonly resize = (): void => {
    this.ratio = Math.min(window.devicePixelRatio, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * this.ratio);
    this.canvas.height = Math.round(this.height * this.ratio);
    const layers = this.width < 768 ? LAYERS.slice(1) : LAYERS;
    this.layers = layers.map((layer) => ({
      layer,
      atlas: createAtlas(layer, this.ratio),
      columns: Array.from({ length: Math.ceil(this.width / layer.spacing) }, (_, i) => i)
        .filter(() => this.next() < layer.density)
        .map((i) => this.column(layer, (i + 0.5) * layer.spacing, this.next() * (this.height + 200))),
    }));
    this.draw(0);
  };

  private column(layer: Layer, x: number, y: number): Column {
    const [slow, fast] = layer.speed;
    return {
      x,
      y,
      speed: slow + this.next() * (fast - slow),
      wait: 0,
      length: TAIL[0] + Math.floor(this.next() * (TAIL[1] - TAIL[0] + 1)),
      digits: Uint8Array.from({ length: TAIL[1] }, () => (this.next() < 0.5 ? 0 : 1)),
    };
  }

  private readonly loop = (now: number): void => {
    const dt = Math.min(Math.max((now - this.last) / 1000, 0), 0.05);
    this.last = now;
    this.draw(dt);
    this.frame = requestAnimationFrame(this.loop);
  };

  private draw(dt: number): void {
    const { ctx, ratio } = this;
    ctx.globalAlpha = 1;
    ctx.fillStyle = cssColor('bg');
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const box = this.textBox();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const rx = Math.max(box.width * 0.7, 1);
    const ry = Math.max(box.height * 0.7, 1);

    this.layers.forEach(({ layer, atlas, columns }) => {
      const line = layer.size * 1.15;
      const half = atlas.cell / 2;
      const quiet = layer.size > LAYERS[0]!.size;
      for (const column of columns) {
        if (column.wait > 0) {
          column.wait -= dt * this.speedMul;
          continue;
        }
        column.y += column.speed * this.speedMul * dt;
        if (column.y > this.height + layer.size) {
          column.y = -layer.size;
          column.wait = this.next() * MAX_WAIT;
          continue;
        }
        for (let k = 0; k < column.length; k++) {
          const y = column.y - k * line;
          if (y < -line) break;
          if (y > this.height + line) continue;
          if (k > 0 && dt > 0 && this.next() < FLIP) column.digits[k]! ^= 1;
          let alpha = Math.min(1, (column.length - k) / 4);
          if (quiet) {
            const d = Math.hypot((column.x - cx) / rx, (y - cy) / ry);
            const t = Math.min(Math.max((d - 0.8) / 0.5, 0), 1);
            alpha *= 0.25 + 0.75 * t * t * (3 - 2 * t);
          }
          const level = Math.round((1 - k / column.length) * (LEVELS - 1));
          ctx.globalAlpha = alpha;
          ctx.drawImage(
            atlas.image,
            (level * 2 + column.digits[k]!) * atlas.cell,
            0,
            atlas.cell,
            atlas.cell,
            Math.round(column.x * ratio - half),
            Math.round(y * ratio - half),
            atlas.cell,
            atlas.cell,
          );
        }
      }
    });
  }
}
