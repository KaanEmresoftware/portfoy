import { CanvasTexture, SRGBColorSpace } from 'three';
import { reducedMotion } from '../scripts/motion';
import { cssColor } from './utils/colors';

const CHARS_PER_SECOND = 18;
const FRAME = 1 / 30;

interface Options {
  fontSize: number;
  lineHeight: number;
  typing?: boolean;
  lineNumbers?: boolean;
}

export class CodeTexture {
  readonly texture: CanvasTexture;
  static readonly WIDTH = 1024;
  static readonly HEIGHT = 640;
  static readonly PADDING = 36;

  private readonly canvas = document.createElement('canvas');
  private readonly ctx: CanvasRenderingContext2D;
  private typed = 0;
  private clock = 0;
  private sinceDraw = 0;

  constructor(
    private readonly lines: readonly string[],
    private readonly options: Options,
  ) {
    this.canvas.width = CodeTexture.WIDTH;
    this.canvas.height = CodeTexture.HEIGHT;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas is not available');
    this.ctx = ctx;
    this.texture = new CanvasTexture(this.canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 4;
    if (!options.typing || reducedMotion) this.typed = Number.POSITIVE_INFINITY;
    this.draw();
  }

  uvOfLines(first: number, last: number): [number, number, number, number] {
    const top = CodeTexture.PADDING + first * this.options.lineHeight;
    const bottom = CodeTexture.PADDING + (last + 1) * this.options.lineHeight;
    return [0.02, 1 - bottom / CodeTexture.HEIGHT, 0.98, 1 - top / CodeTexture.HEIGHT];
  }

  update(dt: number): void {
    this.clock += dt;
    this.sinceDraw += dt;
    this.typed += dt * CHARS_PER_SECOND;
    const total = this.lines.reduce((sum, line) => sum + line.length + 1, 0);
    if (this.typed > total + CHARS_PER_SECOND * 6 && !reducedMotion) this.typed = 0;
    if (this.sinceDraw < FRAME) return;
    this.sinceDraw = 0;
    this.draw();
  }

  private draw(): void {
    const { ctx, options } = this;
    const { fontSize, lineHeight } = options;
    const pad = CodeTexture.PADDING;
    ctx.fillStyle = cssColor('surface');
    ctx.fillRect(0, 0, CodeTexture.WIDTH, CodeTexture.HEIGHT);
    ctx.font = `500 ${fontSize}px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'middle';

    let left = this.typed;
    let cursor: [number, number] = [pad, pad + lineHeight / 2];
    for (const [i, line] of this.lines.entries()) {
      if (left < 0) break;
      const visible = line.slice(0, Math.floor(Math.min(left, line.length)));
      const y = pad + i * lineHeight + lineHeight / 2;
      let x = pad;
      if (options.lineNumbers) {
        ctx.fillStyle = cssColor('dim');
        ctx.fillText(String(i + 1).padStart(2, '0'), x, y);
        x += fontSize * 2.2;
      }
      ctx.fillStyle = cssColor(line.trim().startsWith('//') ? 'dim' : 'body');
      ctx.fillText(visible, x, y);
      if (visible.startsWith('$')) {
        ctx.fillStyle = cssColor('accent');
        ctx.fillText('$', x, y);
      }
      cursor = [x + ctx.measureText(visible).width + 4, y];
      left -= line.length + 1;
    }
    if (options.typing && Math.floor(this.clock * 2) % 2 === 0) {
      ctx.fillStyle = cssColor('accent');
      ctx.fillRect(cursor[0], cursor[1] - fontSize / 2, fontSize * 0.55, fontSize);
    }
    this.texture.needsUpdate = true;
  }
}
