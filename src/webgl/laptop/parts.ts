import type { HoverPart } from '../../content/copy';

export const USE_GLB: boolean = false;

export const MODEL_WIDTH = 3;
export const LID_OPEN = (110 * Math.PI) / 180;

export const explodeOffsets = {
  bottom_case: 0,
  battery: 0.7,
  motherboard: 1.4,
  cpu: 1.44,
  ram_1: 1.44,
  ram_2: 1.44,
  ssd: 1.44,
  tpm_chip: 1.44,
  wifi_module: 1.44,
  heat_pipe: 2.05,
  cold_plate: 2.05,
  fan: 2.05,
  top_case: 4.25,
  keyboard: 4.33,
  trackpad: 4.33,
  lid_back: 5.2,
  bezel: 5.26,
  display_panel: 5.9,
  webcam: 6.3,
} as const;

export type PartName = keyof typeof explodeOffsets;
export const partNames = Object.keys(explodeOffsets) as PartName[];

export const hoverOf: Partial<Record<PartName, HoverPart>> = {
  bottom_case: 'bottom_case',
  battery: 'battery',
  cpu: 'cpu',
  ram_1: 'ram',
  ram_2: 'ram',
  ssd: 'ssd',
  tpm_chip: 'tpm_chip',
  wifi_module: 'wifi_module',
  heat_pipe: 'cooling',
  cold_plate: 'cooling',
  fan: 'cooling',
  keyboard: 'keyboard',
  display_panel: 'display_panel',
  webcam: 'webcam',
};
