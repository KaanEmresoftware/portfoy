import { MathUtils, type PerspectiveCamera } from 'three';
import { coarsePointer } from '../scripts/motion';

export interface Sizes {
  width: number;
  height: number;
}

export function computeSizes(camera: PerspectiveCamera): Sizes {
  const height = 2 * camera.position.z * Math.tan(MathUtils.degToRad(camera.fov) / 2);
  return { width: height * camera.aspect, height };
}

export const pxToWorldX = (px: number, sizes: Sizes): number => (px * sizes.width) / window.innerWidth;
export const pxToWorldY = (px: number, sizes: Sizes): number => (px * sizes.height) / window.innerHeight;

export function rectToWorld(rect: DOMRect, sizes: Sizes): { x: number; y: number; width: number; height: number } {
  const width = pxToWorldX(rect.width, sizes);
  const height = pxToWorldY(rect.height, sizes);
  return {
    x: pxToWorldX(rect.left, sizes) - sizes.width / 2 + width / 2,
    y: -pxToWorldY(rect.top, sizes) + sizes.height / 2 - height / 2,
    width,
    height,
  };
}

export const pixelRatio = (): number => Math.min(window.devicePixelRatio, coarsePointer ? 1.5 : 2);
