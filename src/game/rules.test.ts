import test from 'node:test';
import assert from 'node:assert/strict';
import {
  POKEMON_SPECIES,
  getSpeciesById,
  getTypeEffectiveness,
} from './pokemonData';
import {
  awardPokemonXp,
  calculateCatchProbability,
  calculateCombatDamage,
  createPartyPokemon,
  getZaNextRankThreshold,
  getZaRankFromPoints,
  nextWeatherInCycle,
} from './combatMath';
import {
  LANDMARK_SHRINE,
  LUMIOSE_WILD_ZONES,
  PLAYABLE_RADIUS,
  SPAWN_POS,
  biomeAt,
  clampPlayableXZ,
  groundHeightAt,
  terrainSlopeAt,
} from './terrain';

test('Gen 1 through Gen 8 Pokemon are all represented with 4 Z-A cooldown moves', () => {
  const gens = new Set(POKEMON_SPECIES.map((s) => s.generation));
  for (let g = 1; g <= 8; g++) {
    assert.equal(gens.has(g as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8), true, `Missing Gen ${g}`);
  }
  for (const sp of POKEMON_SPECIES) {
    assert.equal(sp.moves.length, 4, `${sp.name} missing 4 moves`);
  }
});

test('Type effectiveness, weather boost, and Mega Evolution scale combat damage accurately', () => {
  const superEff = getTypeEffectiveness('Electric', ['Water', 'Flying']);
  assert.ok(superEff > 2.0);

  const normalHit = calculateCombatDamage({
    attackerAtk: 28,
    attackerLevel: 5,
    movePower: 30,
    moveType: 'Electric',
    defenderTypes: ['Water'],
    weather: 'clear',
  });
  const megaRainHit = calculateCombatDamage({
    attackerAtk: 28,
    attackerLevel: 5,
    movePower: 30,
    moveType: 'Electric',
    defenderTypes: ['Water'],
    weather: 'rain',
    isMega: true,
  });
  assert.equal(normalHit.label, 'super');
  assert.equal(megaRainHit.weatherBoosted, true);
  assert.ok(megaRainHit.damage > normalHit.damage * 1.5);
});

test('Catch probability rises when wild Pokemon HP drops or Ultra Ball is used', () => {
  const lucario = getSpeciesById('lucario');
  const fullHpPoke = calculateCatchProbability({
    species: lucario,
    hp: 120,
    maxHp: 120,
    ball: 'poke',
    weather: 'rain',
  });
  const lowHpUltra = calculateCatchProbability({
    species: lucario,
    hp: 15,
    maxHp: 120,
    ball: 'ultra',
    weather: 'clear',
  });
  assert.ok(lowHpUltra > fullHpPoke * 2);
});

test('XP awards level up Partner Pokemon and Z-A Rank advances from Z to A', () => {
  const starter = createPartyPokemon('pikachu', 5, 'clear', 'test-uid');
  const { updated, leveledUp } = awardPokemonXp(starter, 250);
  assert.equal(leveledUp, true);
  assert.ok(updated.level > 5);

  assert.equal(getZaRankFromPoints(0), 'Z');
  assert.equal(getZaRankFromPoints(400), 'W');
  assert.equal(getZaRankFromPoints(1400), 'A');
  assert.equal(getZaNextRankThreshold(0), 110);
  assert.equal(getZaNextRankThreshold(120), 220);
});

test('Lumiose City plaza spawn is flat and 6 Wild Zones map to distinct sectors on expanded map', () => {
  const spawnSlope = terrainSlopeAt(SPAWN_POS.x, SPAWN_POS.z);
  assert.ok(spawnSlope < 0.25, `Spawn slope too steep: ${spawnSlope}`);
  assert.ok(PLAYABLE_RADIUS >= 200, `Expected expanded playable radius >= 200, got ${PLAYABLE_RADIUS}`);
  assert.equal(LUMIOSE_WILD_ZONES.length, 6);
  assert.ok(Number.isFinite(groundHeightAt(LANDMARK_SHRINE.x, LANDMARK_SHRINE.z)));
  assert.equal(biomeAt(SPAWN_POS.x, SPAWN_POS.z), 'centrico_plaza');
  for (const wz of LUMIOSE_WILD_ZONES) {
    assert.equal(biomeAt(wz.center.x, wz.center.z), wz.id);
  }
  const clamped = clampPlayableXZ(PLAYABLE_RADIUS * 2, 0);
  assert.ok(Math.hypot(clamped.x, clamped.z) < PLAYABLE_RADIUS);
});

import {
  LUMIOSE_GYMS,
  LUMIOSE_POKE_CENTERS,
  applyQuestEvent,
  createInitialQuests,
} from './quests';

test('Weather cycle progresses cleanly through all weather states', () => {
  let w = nextWeatherInCycle('clear');
  assert.equal(w, 'rain');
  for (let i = 0; i < 5; i++) w = nextWeatherInCycle(w);
  assert.equal(w, 'clear');
});

test('Lumiose Quests progress and complete cleanly with Gyms and Pokemon Centers configured', () => {
  assert.equal(LUMIOSE_GYMS.length, 3);
  assert.ok(LUMIOSE_POKE_CENTERS.length >= 3);

  let quests = createInitialQuests();
  const r1 = applyQuestEvent(quests, 'heal_center');
  assert.equal(r1.newlyCompleted.length, 1);
  assert.equal(r1.newlyCompleted[0].id, 'q-poke-center');

  quests = r1.updated;
  const r2 = applyQuestEvent(quests, 'clear_gym');
  assert.equal(r2.newlyCompleted.some((q) => q.id === 'q-gym-badge'), true);
});
