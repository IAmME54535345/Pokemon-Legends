import type { GymDef, HouseDef, QuestProgress } from './types';

export const LUMIOSE_POKE_CENTERS: Array<{ id: string; name: string; x: number; z: number; yaw: number }> = [
  { id: 'center-south', name: 'Centrico South Pokémon Center', x: -16, z: 24, yaw: Math.PI / 2 },
  { id: 'center-north', name: 'Prism North Pokémon Center', x: 26, z: -108, yaw: -Math.PI / 2 },
  { id: 'center-west', name: 'Seine West Pokémon Center', x: -102, z: -18, yaw: 0 },
  { id: 'center-east', name: 'Meadow East Pokémon Center', x: 108, z: 20, yaw: Math.PI },
];

export const LUMIOSE_GYMS: GymDef[] = [
  {
    id: 'gym-volt',
    name: 'Volt Circuit Gym',
    leaderName: 'Clemont',
    badgeName: 'Voltage Badge',
    specialty: 'Electric',
    colorHex: 0xfacc15,
    position: { x: 46, z: 12 },
    roster: [
      { speciesId: 'pikachu', level: 6 },
      { speciesId: 'aegislash', level: 8 },
    ],
  },
  {
    id: 'gym-flare',
    name: 'Prism Flare Gym',
    leaderName: 'Malva',
    badgeName: 'Ignite Badge',
    specialty: 'Fire',
    colorHex: 0xf97316,
    position: { x: 86, z: -136 },
    roster: [
      { speciesId: 'cinderace', level: 8 },
      { speciesId: 'charizard', level: 10 },
    ],
  },
  {
    id: 'gym-aura',
    name: 'Aura Citadel Gym',
    leaderName: 'Korrina',
    badgeName: 'Aura Badge',
    specialty: 'Fighting',
    colorHex: 0x38bdf8,
    position: { x: -78, z: 128 },
    roster: [
      { speciesId: 'lucario', level: 9 },
      { speciesId: 'garchomp', level: 11 },
    ],
  },
];

export const LUMIOSE_HOUSES: HouseDef[] = [
  {
    id: 'house-jaune',
    name: 'Jaune Corner Cottage',
    district: 'South Boulevard',
    price: 1800,
    accentHex: 0x10b981,
    position: { x: 24, z: 48, yaw: -Math.PI / 2 },
  },
  {
    id: 'house-canal',
    name: 'Seine Canal Townhouse',
    district: 'Seine Quayside',
    price: 3600,
    accentHex: 0x38bdf8,
    position: { x: -66, z: -48, yaw: Math.PI / 4 },
  },
  {
    id: 'house-prism',
    name: 'Centrico Prism Manor',
    district: 'North Prism Row',
    price: 6200,
    accentHex: 0xf59e0b,
    position: { x: -34, z: -86, yaw: 0 },
  },
];

export type QuestEventType =
  | 'catch_wild'
  | 'shatter_crystal'
  | 'weather_hit'
  | 'clear_gym'
  | 'heal_center'
  | 'buy_house'
  | 'alpha_clear';

export function createInitialQuests(): QuestProgress[] {
  return [
    {
      id: 'q-poke-center',
      title: 'Trainer Care Protocol',
      description: 'Speak with Nurse Joy & heal your party at a Pokémon Center',
      progress: 0,
      target: 1,
      completed: false,
      rewardText: '+70 Z-A pts · +₽ 600 · +3 Great Balls',
      rewardZaPoints: 70,
      rewardPokedollars: 600,
    },
    {
      id: 'q-wild-catch',
      title: 'Wild Zone Survey',
      description: 'Catch 2 wild Pokémon across Lumiose Wild Zones',
      progress: 0,
      target: 2,
      completed: false,
      rewardText: '+120 Z-A pts · +₽ 900 · +3 Ultra Balls',
      rewardZaPoints: 120,
      rewardPokedollars: 900,
    },
    {
      id: 'q-mega-crystal',
      title: 'Mega Crystal Harvest',
      description: 'Shatter 3 Mega Crystal Clusters',
      progress: 0,
      target: 3,
      completed: false,
      rewardText: '+90 Z-A pts · +₽ 650 · +50% Mega Charge',
      rewardZaPoints: 90,
      rewardPokedollars: 650,
    },
    {
      id: 'q-buy-house',
      title: 'Lumiose Homeowner',
      description: 'Earn Pokédollars and purchase your own Lumiose House',
      progress: 0,
      target: 1,
      completed: false,
      rewardText: '+150 Z-A pts · +₽ 1,000 · Home Rest Bonus',
      rewardZaPoints: 150,
      rewardPokedollars: 1000,
    },
    {
      id: 'q-gym-badge',
      title: 'Lumiose Gym Challenger',
      description: 'Enter a Lumiose Gym building and defeat its Leader',
      progress: 0,
      target: 1,
      completed: false,
      rewardText: '+220 Z-A pts · +₽ 1,500 · +4 Ultra Balls',
      rewardZaPoints: 220,
      rewardPokedollars: 1500,
    },
    {
      id: 'q-royale-crown',
      title: 'Z-A Royale Crown',
      description: 'Conquer all 3 Lumiose Gym buildings',
      progress: 0,
      target: 3,
      completed: false,
      rewardText: '+420 Z-A pts · +₽ 3,500 · Master Rank Boost',
      rewardZaPoints: 420,
      rewardPokedollars: 3500,
    },
  ];
}

export function applyQuestEvent(
  quests: QuestProgress[],
  event: QuestEventType,
): { updated: QuestProgress[]; newlyCompleted: QuestProgress[] } {
  const newlyCompleted: QuestProgress[] = [];
  const updated = quests.map((q) => {
    if (q.completed) return q;
    let inc = 0;
    if (event === 'catch_wild' && q.id === 'q-wild-catch') inc = 1;
    if (event === 'shatter_crystal' && q.id === 'q-mega-crystal') inc = 1;
    if (event === 'heal_center' && q.id === 'q-poke-center') inc = 1;
    if (event === 'buy_house' && q.id === 'q-buy-house') inc = 1;
    if (event === 'clear_gym' && (q.id === 'q-gym-badge' || q.id === 'q-royale-crown')) inc = 1;

    if (inc === 0) return q;
    const nextProgress = Math.min(q.target, q.progress + inc);
    const completed = nextProgress >= q.target;
    const nextQuest = { ...q, progress: nextProgress, completed };
    if (completed) {
      newlyCompleted.push(nextQuest);
    }
    return nextQuest;
  });

  return { updated, newlyCompleted };
}
