import test from 'node:test';
import assert from 'node:assert/strict';
import {
  POKEMON_SPECIES,
  STARTER_IDS,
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
  computeNearestDestination,
  groundHeightAt,
  terrainSlopeAt,
} from './terrain';
import {
  LUMIOSE_GYMS,
  LUMIOSE_HOUSES,
  LUMIOSE_POKE_CENTERS,
  applyQuestEvent,
  createInitialQuests,
} from './quests';
import * as THREE from 'three';
import {
  computeCompanionLimbPose,
  computeCompanionTargetOffset,
  getCompanionGaitStyle,
} from './companionMotion';
import { buildSpeciesGeometry } from './speciesBuilders';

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

test('Lumiose City plaza spawn is flat, map is expanded (>= 320m), and nearest Center/Gym distance helper computes accurate bearings', () => {
  const spawnSlope = terrainSlopeAt(SPAWN_POS.x, SPAWN_POS.z);
  assert.ok(spawnSlope < 0.25, `Spawn slope too steep: ${spawnSlope}`);
  assert.ok(PLAYABLE_RADIUS >= 320, `Expected expanded playable radius >= 320, got ${PLAYABLE_RADIUS}`);
  assert.equal(LUMIOSE_WILD_ZONES.length, 6);
  assert.ok(Number.isFinite(groundHeightAt(LANDMARK_SHRINE.x, LANDMARK_SHRINE.z)));
  assert.equal(biomeAt(SPAWN_POS.x, SPAWN_POS.z), 'centrico_plaza');
  for (const wz of LUMIOSE_WILD_ZONES) {
    assert.equal(biomeAt(wz.center.x, wz.center.z), wz.id);
  }
  const clamped = clampPlayableXZ(PLAYABLE_RADIUS * 2, 0);
  assert.ok(Math.hypot(clamped.x, clamped.z) < PLAYABLE_RADIUS);

  const nearestCenter = computeNearestDestination(SPAWN_POS, LUMIOSE_POKE_CENTERS);
  assert.ok(nearestCenter);
  assert.equal(nearestCenter.id, 'center-south');
  assert.equal(nearestCenter.bearing, 'NW');
  assert.ok(nearestCenter.distance > 15 && nearestCenter.distance < 35);

  const nearestGym = computeNearestDestination(
    SPAWN_POS,
    LUMIOSE_GYMS.map((g) => ({ id: g.id, name: g.name, x: g.position.x, z: g.position.z })),
  );
  assert.ok(nearestGym);
  assert.equal(nearestGym.id, 'gym-volt');
  assert.equal(nearestGym.bearing, 'NE');
});

test('Weather cycle progresses cleanly through all weather states', () => {
  let w = nextWeatherInCycle('clear');
  assert.equal(w, 'rain');
  for (let i = 0; i < 5; i++) w = nextWeatherInCycle(w);
  assert.equal(w, 'clear');
});

test('Lumiose Quests progress and complete cleanly with Gyms, Pokemon Centers, and buyable Houses', () => {
  assert.equal(LUMIOSE_GYMS.length, 3);
  assert.ok(LUMIOSE_POKE_CENTERS.length >= 4);
  assert.ok(LUMIOSE_HOUSES.length >= 3);

  let quests = createInitialQuests();
  const r1 = applyQuestEvent(quests, 'heal_center');
  assert.equal(r1.newlyCompleted.length, 1);
  assert.equal(r1.newlyCompleted[0].id, 'q-poke-center');

  quests = r1.updated;
  const r2 = applyQuestEvent(quests, 'buy_house');
  assert.equal(r2.newlyCompleted.some((q) => q.id === 'q-buy-house'), true);

  quests = r2.updated;
  const r3 = applyQuestEvent(quests, 'clear_gym');
  assert.equal(r3.newlyCompleted.some((q) => q.id === 'q-gym-badge'), true);
});

test('Companion Pokemon use species-specific gaits, autonomous idle paths, and articulated limb motion', () => {
  assert.equal(getCompanionGaitStyle('pikachu', 'biped_eared'), 'hop_biped');
  assert.equal(getCompanionGaitStyle('lucario', 'biped_eared'), 'agile_stride');
  assert.equal(getCompanionGaitStyle('arcanine', 'quadruped'), 'quadruped_trot');
  assert.equal(getCompanionGaitStyle('charizard', 'dragon_winged'), 'dragon_flight');
  assert.equal(getCompanionGaitStyle('talonflame', 'avian'), 'avian_soar');
  assert.equal(getCompanionGaitStyle('gengar', 'spectral_float'), 'spectral_float');
  assert.equal(getCompanionGaitStyle('rayquaza', 'serpent_hover'), 'serpent_slither');
  assert.equal(getCompanionGaitStyle('aegislash', 'blade_construct'), 'blade_patrol');

  // Diagonal quadruped trot: FL & BR match, FR & BL oppose
  const trot = computeCompanionLimbPose('quadruped_trot', 1.2, 0.5, 4.0, 0.05);
  assert.ok(Math.abs(trot.frontLeftLegX - trot.backRightLegX) < 1e-6);
  assert.ok(Math.abs(trot.frontLeftLegX + trot.frontRightLegX) < 1e-6);
  assert.ok(Math.abs(trot.frontLeftLegX) > 0.1);

  // Avian soaring & dragon flight flap wings in opposite directions and hover
  const avian = computeCompanionLimbPose('avian_soar', 0.4, 1.0, 4.5, 0.1);
  assert.ok(avian.bodyOffsetY > 0.35);
  assert.ok(Math.abs(avian.leftWingFlap + avian.rightWingFlap) < 1e-6);

  // Serpent slither induces yaw wave & elevation
  const serpent = computeCompanionLimbPose('serpent_slither', 0.7, 1.2, 4.0, 0);
  assert.ok(serpent.bodyOffsetY > 0.2);
  assert.ok(Math.abs(serpent.bodyYawOffset) > 0.01);

  // Idle offset varies over time across gaits (autonomous patrol around trainer)
  const idleA = computeCompanionTargetOffset('avian_soar', 0.5, false);
  const idleB = computeCompanionTargetOffset('avian_soar', 2.5, false);
  assert.ok(
    Math.hypot(idleA.forwardOffset - idleB.forwardOffset, idleA.rightOffset - idleB.rightOffset) > 0.5,
  );
  assert.ok(idleA.baseHoverHeight > 0.5);
});

test('Pokemon Center starter choices are devolved forms that build valid Lv.5 partners and evolve on level-up', () => {
  assert.deepEqual([...STARTER_IDS], ['pichu', 'riolu', 'froakie', 'scorbunny']);
  for (const id of STARTER_IDS) {
    const sp = getSpeciesById(id);
    assert.equal(sp.id, id);
    assert.ok(sp.evolvesTo, `${sp.name} should define evolvesTo`);
    const mon = createPartyPokemon(id, 5, 'clear', `starter-${id}`);
    assert.equal(mon.level, 5);
    assert.ok(mon.maxHp > 50);
    const gait = getCompanionGaitStyle(sp.id, sp.silhouette);
    assert.ok(gait === 'hop_biped' || gait === 'agile_stride');
  }

  // Single-stage evolutions: Pichu -> Pikachu (Lv.8), Riolu -> Lucario (Lv.9)
  const pichu = createPartyPokemon('pichu', 5, 'clear', 'evo-pichu');
  const pichuEvo = awardPokemonXp(pichu, 225 + 270 + 315); // Lv.5 -> Lv.8
  assert.equal(pichuEvo.leveledUp, true);
  assert.equal(pichuEvo.evolvedFrom, 'Pichu');
  assert.equal(pichuEvo.evolvedTo, 'Pikachu');
  assert.equal(pichuEvo.updated.speciesId, 'pikachu');
  assert.equal(pichuEvo.updated.nickname, 'Pikachu');
  assert.equal(pichuEvo.updated.level, 8);
  assert.ok(pichuEvo.updated.maxHp > pichu.maxHp);

  const riolu = createPartyPokemon('riolu', 5, 'clear', 'evo-riolu');
  const rioluEvo = awardPokemonXp(riolu, 225 + 270 + 315 + 360); // Lv.5 -> Lv.9
  assert.equal(rioluEvo.evolvedFrom, 'Riolu');
  assert.equal(rioluEvo.evolvedTo, 'Lucario');
  assert.equal(rioluEvo.updated.speciesId, 'lucario');
  assert.equal(rioluEvo.updated.level, 9);

  // Multi-stage evolutions: Froakie -> Frogadier (Lv.8) -> Greninja (Lv.12)
  const froakie = createPartyPokemon('froakie', 5, 'rain', 'evo-froakie');
  const frogMid = awardPokemonXp(froakie, 225 + 270 + 315); // Lv.8
  assert.equal(frogMid.evolvedFrom, 'Froakie');
  assert.equal(frogMid.evolvedTo, 'Frogadier');
  assert.equal(frogMid.updated.speciesId, 'frogadier');
  const frogFinal = awardPokemonXp(frogMid.updated, 360 + 405 + 450 + 495); // Lv.12
  assert.equal(frogFinal.evolvedFrom, 'Frogadier');
  assert.equal(frogFinal.evolvedTo, 'Greninja');
  assert.equal(frogFinal.updated.speciesId, 'greninja');
  assert.equal(frogFinal.updated.level, 12);

  // Scorbunny -> Raboot (Lv.8) -> Cinderace (Lv.12), preserving custom nicknames
  const scorbunny = {
    ...createPartyPokemon('scorbunny', 5, 'harsh_sun', 'evo-scorbunny'),
    nickname: 'Blaze',
  };
  const cinderJump = awardPokemonXp(scorbunny, 225 + 270 + 315 + 360 + 405 + 450 + 495); // Lv.5 -> Lv.12
  assert.equal(cinderJump.evolvedFrom, 'Scorbunny');
  assert.equal(cinderJump.evolvedTo, 'Cinderace');
  assert.equal(cinderJump.updated.speciesId, 'cinderace');
  assert.equal(cinderJump.updated.nickname, 'Blaze');
  assert.equal(cinderJump.updated.level, 12);
});

test('Species-authentic 3D builders generate distinct multi-part rigs for Greninja, Lucario, Cinderace, and all custom species', () => {
  const dummyMat = new THREE.MeshBasicMaterial();
  const customIds = POKEMON_SPECIES.filter((s) => s.id !== 'aegislash' && s.id !== 'dragapult');
  for (const sp of customIds) {
    const bodyGroup = new THREE.Group();
    const meshes: THREE.Mesh[] = [];
    const rig = {
      silhouette: sp.silhouette,
      headGroup: null,
      leftLeg: null,
      rightLeg: null,
      frontLeftLeg: null,
      frontRightLeg: null,
      backLeftLeg: null,
      backRightLeg: null,
      leftArm: null,
      rightArm: null,
      leftWing: null,
      rightWing: null,
      tail: null,
    };
    const built = buildSpeciesGeometry({
      species: sp,
      isAlpha: false,
      bodyGroup,
      rig,
      register: (m, parent = bodyGroup) => {
        meshes.push(m);
        parent.add(m);
        return m;
      },
      makePivot: (x, y, z, parent = bodyGroup) => {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        parent.add(g);
        return g;
      },
      addEyes: () => {},
      primaryMat: dummyMat,
      secondaryMat: dummyMat,
      accentMat: dummyMat,
      eyeMat: dummyMat,
      clawMat: dummyMat,
      setGlowAccent: () => {},
    });
    assert.equal(built, true, `${sp.name} should have a species-specific 3D builder`);
    assert.ok(meshes.length >= 6, `${sp.name} should have >= 6 sculpted parts, got ${meshes.length}`);
  }
});
