import type { GymDef, QuestProgress } from './types';

export const LUMIOSE_POKE_CENTERS: Array<{ id: string; name: string; x: number; z: number; yaw: number }> = [
  { id: 'center-south', name: 'Centrico South Pokémon Center', x: -16, z: 24, yaw: Math.PI / 2 },
  { id: 'center-north', name: 'Prism North Pokémon Center', x: 20, z: -64, yaw: -Math.PI / 2 },
  { id: 'center-west', name: 'Seine West Pokémon Center', x: -64, z: -12, yaw: 0 },
];

export const LUMIOSE_GYMS: GymDef[] = [
  {
    id: 'gym-volt',
    name: 'Volt Circuit Gym',
    leaderName: 'Clemont',
    badgeName: 'Voltage Badge',
    specialty: 'Electric',
    colorHex: 0xfacc15,
    position: { x: 28, z: 6 },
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
    position: { x: 48, z: -84 },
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
    position: { x: -46, z: 76 },
    roster: [
      { speciesId: 'lucario', level: 9 },
      { speciesId: 'garchomp', level: 11 },
    ],
  },
];

export type QuestEventType =
  | 'catch_wild'
  | 'shatter_crystal'
  | 'weather_hit'
  | 'clear_gym'
  | 'heal_center'
  | 'alpha_clear';

export function createInitialQuests(): QuestProgress[] {
  return [
    {
      id: 'q-wild-catch',
      title: 'Wild Zone Survey',
      description: 'Catch 2 wild Pokémon in Lumiose Wild Zones',
      progress: 0,
      target: 2,
      completed: false,
      rewardText: '+120 Z-A pts · +3 Ultra Balls',
      rewardZaPoints: 120,
    },
    {
      id: 'q-mega-crystal',
      title: 'Mega Crystal Harvest',
      description: 'Shatter 3 Mega Crystal Clusters',
      progress: 0,
      target: 3,
      completed: false,
      rewardText: '+90 Z-A pts · +50% Mega Charge',
      rewardZaPoints: 90,
    },
    {
      id: 'q-poke-center',
      title: 'Trainer Care Protocol',
      description: 'Rest & heal your party at a Lumiose Pokémon Center',
      progress: 0,
      target: 1,
      completed: false,
      rewardText: '+70 Z-A pts · +3 Great Balls',
      rewardZaPoints: 70,
    },
    {
      id: 'q-gym-badge',
      title: 'Lumiose Gym Challenger',
      description: 'Defeat any Lumiose Gym Leader to earn a Badge',
      progress: 0,
      target: 1,
      completed: false,
      rewardText: '+220 Z-A pts · +4 Ultra Balls',
      rewardZaPoints: 220,
    },
    {
      id: 'q-royale-crown',
      title: 'Z-A Royale Crown',
      description: 'Clear all 3 Lumiose Gyms',
      progress: 0,
      target: 3,
      completed: false,
      rewardText: '+420 Z-A pts · Master Rank Boost',
      rewardZaPoints: 420,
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
