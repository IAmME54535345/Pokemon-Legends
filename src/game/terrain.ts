import type { BiomeType } from './types';

export const WORLD_RADIUS = 260;
export const PLAYABLE_RADIUS = 215;
export const WATER_LEVEL = -1.6;

// Player spawns on South Centrico Avenue facing North straight toward Prism Tower and Centrico Plaza
export const SPAWN_POS = { x: 0, z: 42 };
export const LANDMARK_SHRINE = { x: 0, z: -12 };

export interface WildZoneDef {
  id: BiomeType;
  label: string;
  center: { x: number; z: number };
  radius: number;
  ringColor: number;
}

export const LUMIOSE_WILD_ZONES: WildZoneDef[] = [
  {
    id: 'wild_zone_verdant',
    label: 'Wild Zone 1 · Jaune Park',
    center: { x: -64, z: 34 },
    radius: 34,
    ringColor: 0x22c55e,
  },
  {
    id: 'wild_zone_quarry',
    label: 'Wild Zone 2 · Rouge Quarry',
    center: { x: 76, z: -46 },
    radius: 36,
    ringColor: 0xf97316,
  },
  {
    id: 'wild_zone_canal',
    label: 'Wild Zone 3 · Seine Canal',
    center: { x: -74, z: -56 },
    radius: 36,
    ringColor: 0x38bdf8,
  },
  {
    id: 'wild_zone_shadow',
    label: 'Wild Zone 4 · Bleu Alley',
    center: { x: 70, z: 58 },
    radius: 34,
    ringColor: 0xa855f7,
  },
  {
    id: 'wild_zone_meadow',
    label: 'Wild Zone 5 · Lumiose Meadow',
    center: { x: 92, z: 4 },
    radius: 32,
    ringColor: 0x84cc16,
  },
  {
    id: 'wild_zone_highlands',
    label: 'Wild Zone 6 · Cobalt Peak',
    center: { x: -12, z: -116 },
    radius: 34,
    ringColor: 0x6366f1,
  },
];

export function groundHeightAt(x: number, z: number): number {
  // Smooth undulating Lumiose landscape outside main avenues
  const gentleRoll =
    Math.sin(x * 0.018) * Math.cos(z * 0.018) * 1.15 +
    Math.cos((x - z) * 0.013) * 0.7;

  // Flatten Centrico Plaza, N-S & E-W Grand Boulevards, and Ring Boulevards
  const plazaDist = Math.hypot(x, z + 6);
  const ringDist = Math.hypot(x, z + 8);
  const onBoulevard =
    Math.abs(x) < 11 ||
    Math.abs(z + 12) < 10 ||
    Math.abs(ringDist - 54) < 6.5 ||
    Math.abs(ringDist - 112) < 6.5;
  const cityFlatten = onBoulevard ? 0.96 : Math.max(0, 1 - plazaDist / 42) * 0.92;

  // Seine Canal basin in Wild Zone 3 (-74, -56)
  const canalDist = Math.hypot(x + 74, z + 56);
  const canalDip = canalDist < 34 ? -3.1 * Math.pow(1 - canalDist / 34, 1.55) : 0;

  // Rouge Quarry terraced stone rise in Wild Zone 2 (76, -46)
  const quarryDist = Math.hypot(x - 76, z + 46);
  const quarryRise = quarryDist < 38 ? 5.2 * Math.pow(1 - quarryDist / 38, 1.35) : 0;

  // Cobalt Peak northern highland ridge in Wild Zone 6 (-12, -116)
  const peakDist = Math.hypot(x + 12, z + 116);
  const peakRise = peakDist < 36 ? 6.4 * Math.pow(1 - peakDist / 36, 1.4) : 0;

  // Outer Parisian hills rising beyond playable perimeter
  const radialDist = Math.hypot(x, z);
  const rimStart = PLAYABLE_RADIUS - 6;
  const rimProgress = Math.max(0, Math.min(1.6, (radialDist - rimStart) / 42));
  const rimRise =
    radialDist > rimStart
      ? Math.min(22, Math.pow(rimProgress, 1.4) * 14) +
        Math.sin(Math.atan2(z, x) * 10) * 2.4 * Math.min(1, rimProgress)
      : 0;

  return gentleRoll * (1 - cityFlatten) + canalDip + quarryRise + peakRise + rimRise;
}

export function biomeAt(x: number, z: number): BiomeType {
  for (const wz of LUMIOSE_WILD_ZONES) {
    if (Math.hypot(x - wz.center.x, z - wz.center.z) <= wz.radius + 5) {
      return wz.id;
    }
  }
  return 'centrico_plaza';
}

export function terrainSlopeAt(x: number, z: number): number {
  const eps = 0.75;
  const hx1 = groundHeightAt(x + eps, z);
  const hx0 = groundHeightAt(x - eps, z);
  const hz1 = groundHeightAt(x, z + eps);
  const hz0 = groundHeightAt(x, z - eps);
  return Math.hypot((hx1 - hx0) / (2 * eps), (hz1 - hz0) / (2 * eps));
}

export function clampPlayableXZ(x: number, z: number): { x: number; z: number } {
  const r = Math.hypot(x, z);
  const maxR = PLAYABLE_RADIUS - 5;
  if (r <= maxR) return { x, z };
  const s = maxR / r;
  return { x: x * s, z: z * s };
}

export const BIOME_LABELS: Record<BiomeType, string> = {
  centrico_plaza: 'Centrico Plaza',
  wild_zone_verdant: 'Wild Zone 1 · Jaune Park',
  wild_zone_quarry: 'Wild Zone 2 · Rouge Quarry',
  wild_zone_canal: 'Wild Zone 3 · Seine Canal',
  wild_zone_shadow: 'Wild Zone 4 · Bleu Alley',
  wild_zone_meadow: 'Wild Zone 5 · Lumiose Meadow',
  wild_zone_highlands: 'Wild Zone 6 · Cobalt Peak',
};
