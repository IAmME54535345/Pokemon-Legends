import {
  WEATHER_TYPE_BOOSTS,
  getSpeciesById,
  getTypeEffectiveness,
} from './pokemonData';
import type {
  BallType,
  PartyPokemon,
  PokemonSpecies,
  PokemonType,
  WeatherType,
} from './types';

export const WEATHER_SEQUENCE: WeatherType[] = [
  'clear',
  'rain',
  'thunderstorm',
  'harsh_sun',
  'blizzard',
  'mystic_fog',
];

export const WEATHER_LABELS: Record<WeatherType, string> = {
  clear: 'Clear Skies',
  rain: 'Lumiose Rain',
  thunderstorm: 'Thunderstorm',
  harsh_sun: 'Harsh Sun',
  blizzard: 'Frost Blizzard',
  mystic_fog: 'Mystic Fog',
};

export const BALL_MULTIPLIERS: Record<BallType, number> = {
  poke: 1.0,
  great: 1.55,
  ultra: 2.3,
};

export const BALL_LABELS: Record<BallType, string> = {
  poke: 'Poké Ball',
  great: 'Great Ball',
  ultra: 'Ultra Ball',
};

export function getZaRankFromPoints(points: number): string {
  const ranks = ['Z', 'Y', 'X', 'W', 'V', 'U', 'T', 'S', 'R', 'Q', 'P', 'A'];
  const idx = Math.min(ranks.length - 1, Math.floor(points / 110));
  return ranks[idx];
}

export function getZaNextRankThreshold(points: number): number {
  const ranks = ['Z', 'Y', 'X', 'W', 'V', 'U', 'T', 'S', 'R', 'Q', 'P', 'A'];
  const idx = Math.min(ranks.length - 1, Math.floor(points / 110));
  return Math.min(ranks.length - 1, idx + 1) * 110;
}

export interface DamageResult {
  damage: number;
  effectiveness: number;
  weatherBoosted: boolean;
  label: 'super' | 'resist' | 'normal';
}

export function calculateCombatDamage(params: {
  attackerAtk: number;
  attackerLevel: number;
  movePower: number;
  moveType: PokemonType;
  defenderTypes: PokemonType[];
  weather: WeatherType;
  isMega?: boolean;
}): DamageResult {
  const {
    attackerAtk,
    attackerLevel,
    movePower,
    moveType,
    defenderTypes,
    weather,
    isMega = false,
  } = params;
  const effectiveness = getTypeEffectiveness(moveType, defenderTypes);
  const weatherBoosted = WEATHER_TYPE_BOOSTS[weather].includes(moveType);
  const weatherMult = weatherBoosted ? 1.3 : 1.0;
  const megaMult = isMega ? 1.45 : 1.0;

  const levelFactor = 0.8 + attackerLevel * 0.08;
  const raw =
    ((attackerAtk * movePower) / 28) * levelFactor * effectiveness * weatherMult * megaMult;
  const damage = Math.max(4, Math.round(raw));

  const label =
    effectiveness > 1.15 ? 'super' : effectiveness < 0.85 ? 'resist' : 'normal';

  return { damage, effectiveness, weatherBoosted, label };
}

export function calculateCatchProbability(params: {
  species: PokemonSpecies;
  hp: number;
  maxHp: number;
  ball: BallType;
  weather: WeatherType;
}): number {
  const { species, hp, maxHp, ball, weather } = params;
  const hpRatio = Math.max(0.03, Math.min(1, hp / Math.max(1, maxHp)));
  const weakenBonus = 1 - hpRatio * 0.72;
  const ballMult = BALL_MULTIPLIERS[ball];
  const weatherBonus = species.weatherBoost === weather ? 1.12 : 1.0;
  const raw = species.catchRate * weakenBonus * ballMult * weatherBonus;
  return Math.max(0.08, Math.min(0.96, raw));
}

export function createPartyPokemon(
  speciesId: string,
  level: number,
  caughtWeather: WeatherType = 'clear',
  uid?: string,
): PartyPokemon {
  const sp = getSpeciesById(speciesId);
  const scale = 1 + (level - 1) * 0.12;
  const maxHp = Math.round(sp.baseHp * scale);
  return {
    uid: uid ?? `${speciesId}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    speciesId: sp.id,
    nickname: sp.name,
    level,
    xp: 0,
    xpToNext: level * 45,
    hp: maxHp,
    maxHp,
    atk: Math.round(sp.baseAtk * scale),
    spd: Number((sp.baseSpd + level * 0.12).toFixed(1)),
    caughtWeather,
  };
}

export function awardPokemonXp(
  mon: PartyPokemon,
  gainedXp: number,
): {
  updated: PartyPokemon;
  leveledUp: boolean;
  evolvedFrom?: string;
  evolvedTo?: string;
} {
  let curSp = getSpeciesById(mon.speciesId);
  let speciesId = mon.speciesId;
  let nickname = mon.nickname;
  let level = mon.level;
  let xp = mon.xp + gainedXp;
  let xpToNext = mon.xpToNext;
  let leveledUp = false;
  let evolvedFrom: string | undefined;
  let evolvedTo: string | undefined;
  let maxHp = mon.maxHp;
  let hp = mon.hp;
  let atk = mon.atk;
  let spd = mon.spd;

  while (xp >= xpToNext && level < 50) {
    xp -= xpToNext;
    level += 1;
    xpToNext = level * 45;
    leveledUp = true;

    while (curSp.evolvesTo && level >= curSp.evolvesTo.level) {
      if (!evolvedFrom) {
        evolvedFrom = curSp.name;
      }
      const nextSp = getSpeciesById(curSp.evolvesTo.speciesId);
      if (nickname === curSp.name) {
        nickname = nextSp.name;
      }
      curSp = nextSp;
      speciesId = curSp.id;
      evolvedTo = curSp.name;
    }

    const prevMax = maxHp;
    const scale = 1 + (level - 1) * 0.12;
    maxHp = Math.round(curSp.baseHp * scale);
    hp = Math.min(maxHp, hp + Math.max(8, maxHp - prevMax + 12));
    atk = Math.round(curSp.baseAtk * scale);
    spd = Number((curSp.baseSpd + level * 0.12).toFixed(1));
  }

  return {
    updated: {
      ...mon,
      speciesId,
      nickname,
      level,
      xp,
      xpToNext,
      hp,
      maxHp,
      atk,
      spd,
    },
    leveledUp,
    evolvedFrom,
    evolvedTo,
  };
}

export function nextWeatherInCycle(current: WeatherType): WeatherType {
  const idx = WEATHER_SEQUENCE.indexOf(current);
  return WEATHER_SEQUENCE[(idx + 1) % WEATHER_SEQUENCE.length];
}
