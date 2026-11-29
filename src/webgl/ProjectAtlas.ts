import { CanvasTexture, RepeatWrapping } from 'three';
import { atlasUrl } from '../content/atlas.generated';
import { type Project, projects } from '../content/copy';
import { asset } from '../scripts/asset';

export const FRAMES = projects.length;
const FRAME = { width: 124, height: 128, step: 128, top: 21 };
const SCALE = 2;
const NARROW = 0.82;

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  return text.split(' ').reduce<string[]>((lines, word) => {
    const last = lines[lines.length - 1];
    if (last && ctx.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
    return lines;
  }, []);
}

function drawPlaceholder(ctx: CanvasRenderingContext2D, index: number, project: Project): void {
  const grey = (v: number): string => `rgb(${v} ${v} ${v})`;
  ctx.save();
  ctx.translate(index * FRAME.step + 2 + FRAME.width / 2, FRAME.top + FRAME.height / 2);
  ctx.fillStyle = grey(215);
  ctx.fillRect(-FRAME.width / 2, -FRAME.height / 2, FRAME.width, FRAME.height);
  ctx.scale(NARROW, 1);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = grey(10);
  ctx.font = '800 15px "JetBrains Mono", monospace';
  const lines = wrap(ctx, project.title, (FRAME.width - 8) / NARROW);
  lines.forEach((line, i) => ctx.fillText(line, 0, (i - lines.length / 2) * 18, (FRAME.width - 8) / NARROW));
  ctx.fillStyle = grey(70);
  ctx.font = '500 11px "JetBrains Mono", monospace';
  ctx.fillText(project.language, 0, (lines.length / 2) * 18 + 8);
  ctx.restore();
}

const loadImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${url}`));
    image.src = url;
  });

export async function createProjectAtlas(): Promise<CanvasTexture> {
  const canvas = document.createElement('canvas');
  const width = FRAMES * FRAME.step;
  const height = FRAME.height + 2 * FRAME.top;
  canvas.width = width * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available');
  ctx.scale(SCALE, SCALE);
  projects.forEach((project, i) => drawPlaceholder(ctx, i, project));
  if (atlasUrl) ctx.drawImage(await loadImage(asset(atlasUrl)), 0, 0, width, height);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  return texture;
}
