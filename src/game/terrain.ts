import type { BiomeType, NearestLandmarkInfo } from './types';

export const WORLD_RADIUS = 420;
export const PLAYABLE_RADIUS = 350;
export const WATER_LEVEL = -1.6;

// Player spawns inside Centrico South Pokemon Center and steps out onto South Centrico Avenue facing Prism Tower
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
    center: { x: -102, z: 54 },
    radius: 46,
    ringColor: 0x22c55e,
  },
  {
    id: 'wild_zone_quarry',
    label: 'Wild Zone 2 · Rouge Quarry',
    center: { x: 124, z: -76 },
    radius: 48,
    ringColor: 0xf97316,
  },
  {
    id: 'wild_zone_canal',
    label: 'Wild Zone 3 · Seine Canal',
    center: { x: -120, z: -90 },
    radius: 48,
    ringColor: 0x38bdf8,
  },
  {
    id: 'wild_zone_shadow',
    label: 'Wild Zone 4 · Bleu Alley',
    center: { x: 112, z: 96 },
    radius: 46,
    ringColor: 0xa855f7,
  },
  {
    id: 'wild_zone_meadow',
    label: 'Wild Zone 5 · Lumiose Meadow',
    center: { x: 158, z: 8 },
    radius: 44,
    ringColor: 0x84cc16,
  },
  {
    id: 'wild_zone_highlands',
    label: 'Wild Zone 6 · Cobalt Peak',
    center: { x: -16, z: -186 },
    radius: 50,
    ringColor: 0x6366f1,
  },
];

export function groundHeightAt(x: number, z: number): number {
  // Smooth undulating Lumiose landscape outside main avenues
  const gentleRoll =
    Math.sin(x * 0.015) * Math.cos(z * 0.015) * 1.3 +
    Math.cos((x - z) * 0.011) * 0.8;

  // Flatten Centrico Plaza, N-S & E-W Grand Boulevards, and 3 concentric Parisian Ring Boulevards
  const plazaDist = Math.hypot(x, z + 6);
  const ringDist = Math.hypot(x, z + 8);
  const onBoulevard =
    Math.abs(x) < 12 ||
    Math.abs(z + 12) < 11 ||
    Math.abs(ringDist - 54) < 6.5 ||
    Math.abs(ringDist - 118) < 7.0 ||
    Math.abs(ringDist - 196) < 7.5;
  const cityFlatten = onBoulevard ? 0.96 : Math.max(0, 1 - plazaDist / 48) * 0.92;

  // Seine Canal basin in Wild Zone 3 (-120, -90)
  const canalDist = Math.hypot(x + 120, z + 90);
  const canalDip = canalDist < 44 ? -3.2 * Math.pow(1 - canalDist / 44, 1.55) : 0;

  // Rouge Quarry terraced stone rise in Wild Zone 2 (124, -76)
  const quarryDist = Math.hypot(x - 124, z + 76);
  const quarryRise = quarryDist < 48 ? 5.8 * Math.pow(1 - quarryDist / 48, 1.35) : 0;

  // Cobalt Peak northern highland ridge in Wild Zone 6 (-16, -186)
  const peakDist = Math.hypot(x + 16, z + 186);
  const peakRise = peakDist < 52 ? 7.6 * Math.pow(1 - peakDist / 52, 1.4) : 0;

  // Outer Parisian hills rising beyond playable perimeter
  const radialDist = Math.hypot(x, z);
  const rimStart = PLAYABLE_RADIUS - 8;
  const rimProgress = Math.max(0, Math.min(1.6, (radialDist - rimStart) / 52));
  const rimRise =
    radialDist > rimStart
      ? Math.min(26, Math.pow(rimProgress, 1.4) * 16) +
        Math.sin(Math.atan2(z, x) * 10) * 2.6 * Math.min(1, rimProgress)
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
  const maxR = PLAYABLE_RADIUS - 6;
  if (r <= maxR) return { x, z };
  const s = maxR / r;
  return { x: x * s, z: z * s };
}

export function compassBearing(dx: number, dz: number): string {
  // World +X is East, -Z is North
  const angle = Math.atan2(dx, -dz);
  const deg = ((angle * 180) / Math.PI + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

export function computeNearestDestination(
  origin: { x: number; z: number },
  candidates: Array<{ id: string; name: string; x: number; z: number }>,
): NearestLandmarkInfo | null {
  let best: NearestLandmarkInfo | null = null;
  for (const item of candidates) {
    const dx = item.x - origin.x;
    const dz = item.z - origin.z;
    const dist = Math.round(Math.hypot(dx, dz));
    if (!best || dist < best.distance) {
      best = {
        id: item.id,
        name: item.name,
        distance: dist,
        bearing: dist <= 3 ? 'HERE' : compassBearing(dx, dz),
      };
    }
  }
  return best;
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
