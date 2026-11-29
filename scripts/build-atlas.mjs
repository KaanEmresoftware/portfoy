import { existsSync, lstatSync, rmSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const files = Array.from({ length: 6 }, (_, i) => `public/projects/${String(i + 1).padStart(2, '0')}.png`);
const present = files.map((file, i) => ({ file, i })).filter(({ file }) => existsSync(file));

const limits = { limitInputPixels: 40_000_000 };
for (const { file } of present) {
  if (!lstatSync(file).isFile()) throw new Error(`${file} must be a regular file, not a link`);
  const { format } = await sharp(file, limits).metadata();
  if (format !== 'png') throw new Error(`${file} is ${format}, expected PNG`);
}
const output = 'public/projects/atlas.png';

if (present.length) {
  const frames = await Promise.all(
    present.map(async ({ file, i }) => ({
      input: await sharp(file, limits).resize(124, 128, { fit: 'cover' }).png().toBuffer(),
      left: i * 128 + 2,
      top: 21,
    })),
  );
  await sharp({ create: { width: 768, height: 170, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(frames)
    .png()
    .toFile(output);
} else {
  rmSync(output, { force: true });
}

writeFileSync(
  'src/content/atlas.generated.ts',
  `export const atlasUrl: string | null = ${present.length ? "'projects/atlas.png'" : 'null'};\n`,
);
console.log(`project atlas: ${present.length} screenshot(s)`);
