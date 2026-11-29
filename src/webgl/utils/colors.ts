import { Color } from 'three';

const names = {
  bg: 'bg',
  surface: 'surface',
  line: 'line',
  lineStrong: 'line-strong',
  dim: 'dim',
  body: 'body',
  strong: 'strong',
  warn: 'warn',
  accent: 'accent',
  accentDim: 'accent-dim',
} as const;

export type ColorName = keyof typeof names;
export type Colors = Record<ColorName, Color>;

declare global {
  interface Window {
    colors: Colors;
  }
}

const channels = (name: ColorName): number[] =>
  getComputedStyle(document.documentElement).getPropertyValue(`--c-${names[name]}`).trim().split(/\s+/).map(Number);

export const cssColor = (name: ColorName, alpha = 1): string => `rgb(${channels(name).join(' ')} / ${alpha})`;

export function readColors(): Colors {
  const entries = (Object.keys(names) as ColorName[]).map((name) => {
    const [r = 0, g = 0, b = 0] = channels(name);
    return [name, new Color(r / 255, g / 255, b / 255).convertSRGBToLinear()] as const;
  });
  window.colors = Object.fromEntries(entries) as Colors;
  return window.colors;
}

export const paletteColor = (name: ColorName): Color => window.colors[name].clone();
