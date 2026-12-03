export type PokemonType =
  | 'Electric'
  | 'Fire'
  | 'Water'
  | 'Grass'
  | 'Ghost'
  | 'Dark'
  | 'Steel'
  | 'Psychic'
  | 'Fairy'
  | 'Dragon'
  | 'Ground'
  | 'Fighting'
  | 'Bug'
  | 'Rock'
  | 'Flying'
  | 'Poison'
  | 'Ice'
  | 'Normal';

export type WeatherType =
  | 'clear'
  | 'rain'
  | 'thunderstorm'
  | 'harsh_sun'
  | 'blizzard'
  | 'mystic_fog';

export type BiomeType =
  | 'centrico_plaza'
  | 'wild_zone_verdant'
  | 'wild_zone_quarry'
  | 'wild_zone_canal'
  | 'wild_zone_shadow'
  | 'wild_zone_meadow'
  | 'wild_zone_highlands';

export type BallType = 'poke' | 'great' | 'ultra';

export type BehaviorPolicy = 'charger' | 'kiter' | 'ambusher';

export type MoveShape = 'projectile' | 'dash' | 'aoe_ring' | 'beam';

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type LocationMode = 'overworld' | 'pokecenter' | 'gym' | 'house';

export interface MoveDef {
  name: string;
  type: PokemonType;
  power: number;
  cooldown: number;
  shape: MoveShape;
  destroysProps: number;
  range: number;
  aoeRadius?: number;
  colorHex: number;
}

export interface PokemonSpecies {
  id: string;
  dexNumber: number;
  name: string;
  generation: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  types: [PokemonType] | [PokemonType, PokemonType];
  baseHp: number;
  baseAtk: number;
  baseSpd: number;
  catchRate: number;
  scale: number;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  eyeColor: number;
  megaTitle: string;
  megaColor: number;
  silhouette:
    | 'biped_eared'
    | 'dragon_winged'
    | 'quadruped'
    | 'spectral_float'
    | 'armored_mecha'
    | 'avian'
    | 'serpent_hover'
    | 'blade_construct';
  policy: BehaviorPolicy;
  preferredBiomes: BiomeType[];
  weatherBoost: WeatherType;
  evolvesTo?: { speciesId: string; level: number };
  moves: [MoveDef, MoveDef, MoveDef, MoveDef];
}

export interface PartyPokemon {
  uid: string;
  speciesId: string;
  nickname: string;
  level: number;
  xp: number;
  xpToNext: number;
  hp: number;
  maxHp: number;
  atk: number;
  spd: number;
  caughtWeather: WeatherType;
}

export interface QuestProgress {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  completed: boolean;
  rewardText: string;
  rewardZaPoints: number;
  rewardPokedollars: number;
}

export interface GymDef {
  id: string;
  name: string;
  leaderName: string;
  badgeName: string;
  specialty: PokemonType;
  colorHex: number;
  position: { x: number; z: number };
  roster: Array<{ speciesId: string; level: number }>;
}

export interface GymStatus {
  id: string;
  name: string;
  leaderName: string;
  badgeName: string;
  specialty: PokemonType;
  cleared: boolean;
  activeBattleStage: number; // -1 when not battling
}

export interface HouseDef {
  id: string;
  name: string;
  district: string;
  price: number;
  accentHex: number;
  position: { x: number; z: number; yaw: number };
}

export interface HouseStatus {
  id: string;
  name: string;
  district: string;
  price: number;
  owned: boolean;
  position: { x: number; z: number };
}

export interface NearestLandmarkInfo {
  id: string;
  name: string;
  distance: number;
  bearing: string;
}

export interface NearbyPrompt {
  kind:
    | 'choose_starter'
    | 'pokemon_center'
    | 'enter_pokecenter'
    | 'exit_interior'
    | 'quest_board'
    | 'enter_gym'
    | 'gym'
    | 'house_for_sale'
    | 'enter_house'
    | 'house_bed'
    | 'wild_challenge';
  id: string;
  title: string;
  subtitle: string;
  actionLabel: string;
}

export interface TargetInfo {
  kind: 'pokemon' | 'destructible' | 'gym_pokemon';
  name: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  generation?: number;
  types?: PokemonType[];
  level?: number;
  catchPreviewPct?: number;
  isAlpha?: boolean;
  engaged?: boolean;
  activeMoveName?: string;
}

export interface FloatingEvent {
  id: number;
  text: string;
  tone: 'damage' | 'super' | 'resist' | 'capture' | 'level' | 'loot' | 'weather' | 'mega' | 'quest';
  timestamp: number;
}

export interface VsBannerState {
  opponentName: string;
  trainerLabel: string;
  accentHex: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  starterChosen: boolean;
  starterModalOpen: boolean;
  locationMode: LocationMode;
  locationName: string;
  weather: WeatherType;
  weatherTimer: number;
  biome: BiomeType;
  playerPos: { x: number; z: number; yaw: number };
  nearestCenter: NearestLandmarkInfo | null;
  nearestGym: NearestLandmarkInfo | null;
  pointerLocked: boolean;
  party: PartyPokemon[];
  activePartyIndex: number;
  partnerRecalled: boolean;
  partnerCastLabel: string | null;
  alertLevel: 'none' | 'spotted' | 'combat';
  megaCharge: number; // 0..100
  isMegaActive: boolean;
  megaRemainingSeconds: number;
  moveCooldownRatios: [number, number, number, number];
  moveCooldownSeconds: [number, number, number, number];
  dodgeCooldownRatio: number;
  selectedBall: BallType;
  balls: Record<BallType, number>;
  berries: number;
  pokedollars: number;
  pokedexCaught: string[];
  zaRank: string;
  zaPoints: number;
  zaNextRankThreshold: number;
  royaleWins: number;
  badges: string[];
  quests: QuestProgress[];
  gyms: GymStatus[];
  houses: HouseStatus[];
  activeGymId: string | null;
  nearbyPrompt: NearbyPrompt | null;
  nurseJoyCenterName: string | null;
  houseModalTarget: HouseStatus | null;
  vsBanner: VsBannerState | null;
  stats: {
    caughtCount: number;
    defeatedCount: number;
    propsDestroyed: number;
    alphaDefeated: false | boolean;
    elapsedSeconds: number;
  };
  target: TargetInfo | null;
  recentEvents: FloatingEvent[];
  outcomeReason: string;
}
