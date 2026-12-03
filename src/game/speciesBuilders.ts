import * as THREE from 'three';
import type { PokemonSpecies } from './types';

export interface PokemonAnimRig {
  silhouette: PokemonSpecies['silhouette'];
  headGroup: THREE.Group | null;
  leftLeg: THREE.Group | null;
  rightLeg: THREE.Group | null;
  frontLeftLeg: THREE.Group | null;
  frontRightLeg: THREE.Group | null;
  backLeftLeg: THREE.Group | null;
  backRightLeg: THREE.Group | null;
  leftArm: THREE.Group | null;
  rightArm: THREE.Group | null;
  leftWing: THREE.Group | null;
  rightWing: THREE.Group | null;
  tail: THREE.Group | null;
}

export interface SpeciesBuildCtx {
  species: PokemonSpecies;
  isAlpha: boolean;
  bodyGroup: THREE.Group;
  rig: PokemonAnimRig;
  register: (mesh: THREE.Mesh, parent?: THREE.Object3D) => THREE.Mesh;
  makePivot: (x: number, y: number, z: number, parent?: THREE.Object3D) => THREE.Group;
  addEyes: (
    x: number,
    y: number,
    z: number,
    opts?: {
      radius?: number;
      slant?: number;
      scleraColor?: number;
      parent?: THREE.Object3D;
      eyeMat?: THREE.Material;
    },
  ) => void;
  primaryMat: THREE.Material;
  secondaryMat: THREE.Material;
  accentMat: THREE.Material;
  eyeMat: THREE.Material;
  clawMat: THREE.Material;
  setGlowAccent: (mesh: THREE.Mesh) => void;
}

function makeMat(
  color: number,
  opts: {
    roughness?: number;
    metalness?: number;
    emissive?: number;
    emissiveIntensity?: number;
    clearcoat?: number;
    sheen?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE.Side;
  } = {},
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: opts.roughness ?? 0.5,
    metalness: opts.metalness ?? 0.06,
    clearcoat: opts.clearcoat ?? 0.16,
    clearcoatRoughness: 0.28,
    sheen: opts.sheen ?? 0,
    sheenRoughness: 0.6,
    emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}

function makeWebbedHandOrFoot(
  register: SpeciesBuildCtx['register'],
  parent: THREE.Object3D,
  toeMat: THREE.Material,
  webMat: THREE.Material,
  scale = 1,
): void {
  const webShape = new THREE.Shape();
  webShape.moveTo(0, 0);
  webShape.lineTo(-0.15 * scale, 0.2 * scale);
  webShape.lineTo(0, 0.25 * scale);
  webShape.lineTo(0.15 * scale, 0.2 * scale);
  webShape.closePath();
  const webGeo = new THREE.ExtrudeGeometry(webShape, {
    depth: 0.025 * scale,
    bevelEnabled: false,
  });
  const web = register(new THREE.Mesh(webGeo, webMat), parent);
  web.rotation.x = Math.PI / 2;
  web.position.set(0, 0.015 * scale, 0.02 * scale);

  for (const ang of [-0.46, 0, 0.46]) {
    const toe = register(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.032 * scale, 0.18 * scale, 4, 8), toeMat),
      parent,
    );
    toe.rotation.x = Math.PI / 2;
    toe.rotation.z = -ang;
    toe.position.set(Math.sin(ang) * 0.12 * scale, 0.01 * scale, Math.cos(ang) * 0.13 * scale);

    const tip = register(
      new THREE.Mesh(new THREE.SphereGeometry(0.044 * scale, 8, 8), toeMat),
      parent,
    );
    tip.scale.set(1.1, 0.55, 1.1);
    tip.position.set(Math.sin(ang) * 0.2 * scale, 0.008 * scale, Math.cos(ang) * 0.22 * scale);
  }
}

export function buildSpeciesGeometry(ctx: SpeciesBuildCtx): boolean {
  const { id } = ctx.species;
  switch (id) {
    case 'greninja':
      buildGreninja(ctx);
      return true;
    case 'frogadier':
      buildFrogadier(ctx);
      return true;
    case 'froakie':
      buildFroakie(ctx);
      return true;
    case 'lucario':
      buildLucario(ctx);
      return true;
    case 'riolu':
      buildRiolu(ctx);
      return true;
    case 'cinderace':
      buildCinderace(ctx);
      return true;
    case 'scorbunny':
      buildScorbunny(ctx);
      return true;
    case 'raboot':
      buildRaboot(ctx);
      return true;
    case 'pikachu':
      buildPikachu(ctx);
      return true;
    case 'pichu':
      buildPichu(ctx);
      return true;
    case 'squirtle':
      buildSquirtle(ctx);
      return true;
    case 'bulbasaur':
      buildBulbasaur(ctx);
      return true;
    case 'umbreon':
      buildUmbreon(ctx);
      return true;
    case 'charizard':
      buildCharizard(ctx);
      return true;
    case 'garchomp':
      buildGarchomp(ctx);
      return true;
    case 'gengar':
      buildGengar(ctx);
      return true;
    case 'mimikyu':
      buildMimikyu(ctx);
      return true;
    case 'gardevoir':
      buildGardevoir(ctx);
      return true;
    case 'scizor':
      buildScizor(ctx);
      return true;
    case 'tyranitar':
      buildTyranitar(ctx);
      return true;
    case 'metagross':
      buildMetagross(ctx);
      return true;
    case 'volcarona':
      buildVolcarona(ctx);
      return true;
    case 'decidueye':
      buildDecidueye(ctx);
      return true;
    case 'corviknight':
      buildCorviknight(ctx);
      return true;
    case 'zoroark':
      buildZoroark(ctx);
      return true;
    default:
      return false;
  }
}

function buildGreninja(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const navy = makeMat(0x1e3a8a, { roughness: 0.44 });
  const royal = makeMat(0x1d4ed8, { roughness: 0.42 });
  const cream = makeMat(0xe5dbb2, { roughness: 0.62 });
  const sky = makeMat(0x38bdf8, { roughness: 0.34, clearcoat: 0.4 });
  const yellow = makeMat(0xfef08a, { roughness: 0.45 });
  const pink = makeMat(0xf43f5e, { roughness: 0.38, clearcoat: 0.25 });
  const bubble = makeMat(0xf8fafc, { roughness: 0.22, clearcoat: 0.7 });
  const redEye = makeMat(0xbe123c, { roughness: 0.12, emissive: 0x9f1239, emissiveIntensity: 0.25 });

  // Crouched ninja frog legs with white knee bubbles and 3-toed webbed frog feet
  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.26, 0.42, -0.02);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;

    const thigh = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.28, 6, 10), navy), legPivot);
    thigh.position.set(side * 0.11, -0.05, 0.08);
    thigh.rotation.z = -side * 0.65;
    thigh.rotation.x = 0.55;

    const kneeBubble = register(new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), bubble), legPivot);
    kneeBubble.position.set(side * 0.21, -0.1, 0.21);

    const calf = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.28, 5, 8), royal), legPivot);
    calf.position.set(side * 0.17, -0.26, 0.08);
    calf.rotation.x = -0.5;

    const footGroup = makePivot(side * 0.17, -0.4, -0.02, legPivot);
    footGroup.rotation.y = side * 0.28;
    makeWebbedHandOrFoot(register, footGroup, royal, cream, 1.18);
  }

  // Sleek crouched torso + cream chest plate + dark back fin
  const torsoPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18, 0.08),
    new THREE.Vector2(0.24, 0.32),
    new THREE.Vector2(0.22, 0.55),
    new THREE.Vector2(0.13, 0.68),
    new THREE.Vector2(0.01, 0.72),
  ];
  const torso = register(new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 16), navy));
  torso.position.set(0, 0.28, 0.02);
  torso.rotation.x = 0.3;

  const belly = register(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), cream));
  belly.position.set(0, 0.58, 0.17);
  belly.scale.set(0.88, 1.15, 0.5);
  belly.rotation.x = 0.3;

  // Pink tongue scarf coiled around neck
  const scarfCollar = register(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.085, 10, 22), pink));
  scarfCollar.rotation.x = Math.PI / 2 + 0.16;
  scarfCollar.position.set(0, 0.85, 0.14);

  // Flowing long pink tongue tail-scarf + short frog tail
  const tailPivot = makePivot(0, 0.78, -0.06);
  rig.tail = tailPivot;
  const scarfCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.06, 0.08),
    new THREE.Vector3(-0.24, 0.14, -0.25),
    new THREE.Vector3(-0.36, 0.28, -0.62),
    new THREE.Vector3(-0.26, 0.34, -0.96),
  ]);
  const tongueTrail = register(new THREE.Mesh(new THREE.TubeGeometry(scarfCurve, 16, 0.075, 10, false), pink), tailPivot);
  tongueTrail.scale.set(1.2, 0.55, 1);
  const tongueTip = register(new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), pink), tailPivot);
  tongueTip.scale.set(1.25, 0.55, 1.35);
  tongueTip.position.set(-0.25, 0.34, -1.0);
  setGlowAccent(tongueTip);

  const stubTail = register(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 8), navy));
  stubTail.position.set(0, 0.34, -0.24);
  stubTail.rotation.x = -1.2;

  // Angular Ninja Frog Head with center fin, side fins, yellow ear-horns & sky-blue brow plates
  const headPivot = makePivot(0, 0.94, 0.17);
  rig.headGroup = headPivot;
  const cranium = register(new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), royal), headPivot);
  cranium.scale.set(1.02, 0.85, 1.25);
  cranium.position.set(0, 0.06, 0.06);

  const snout = register(new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.34, 8), navy), headPivot);
  snout.rotation.x = Math.PI / 2 + 0.15;
  snout.scale.set(1.15, 1, 0.75);
  snout.position.set(0, 0.02, 0.26);

  const jaw = register(new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), cream), headPivot);
  jaw.scale.set(1.1, 0.55, 1.15);
  jaw.position.set(0, -0.04, 0.17);

  // Center crest fin
  const crestShape = new THREE.Shape();
  crestShape.moveTo(0, 0);
  crestShape.lineTo(0.22, 0.38);
  crestShape.lineTo(0.02, 0.14);
  crestShape.lineTo(-0.18, 0.02);
  crestShape.closePath();
  const centerFin = register(
    new THREE.Mesh(new THREE.ExtrudeGeometry(crestShape, { depth: 0.04, bevelEnabled: false }), navy),
    headPivot,
  );
  centerFin.rotation.y = Math.PI / 2;
  centerFin.position.set(0.02, 0.16, 0.05);

  // Side swept fins + pale-yellow ear-horns + sky-blue brow plates
  for (const side of [-1, 1]) {
    const earFin = register(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.5, 6), navy), headPivot);
    earFin.position.set(side * 0.22, 0.3, -0.05);
    earFin.rotation.z = -side * 0.38;
    earFin.rotation.x = -0.35;
    earFin.scale.set(0.55, 1, 1.3);

    const yellowHorn = register(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.44, 6), yellow), headPivot);
    yellowHorn.position.set(side * 0.28, 0.24, -0.1);
    yellowHorn.rotation.z = -side * 0.78;
    yellowHorn.rotation.x = -0.28;
    yellowHorn.scale.set(0.55, 1, 1.1);

    const browPlate = register(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.22), sky), headPivot);
    browPlate.position.set(side * 0.12, 0.2, 0.05);
    browPlate.rotation.z = -side * 0.25;
    browPlate.rotation.x = 0.18;
  }

  addEyes(0.14, 0.09, 0.24, { radius: 0.055, slant: -0.35, parent: headPivot, eyeMat: redEye });

  // Arms with white elbow bubbles and 3-fingered webbed ninja hands
  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.22, 0.76, 0.1);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;

    const upperArm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24, 5, 8), navy), armPivot);
    upperArm.rotation.z = -side * 0.9;
    upperArm.position.set(side * 0.12, -0.04, 0.04);

    const elbowBubble = register(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), bubble), armPivot);
    elbowBubble.position.set(side * 0.24, -0.08, 0.06);

    const forearm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.22, 5, 8), royal), armPivot);
    forearm.rotation.z = -side * 0.7;
    forearm.rotation.x = 0.5;
    forearm.position.set(side * 0.34, -0.14, 0.16);

    const handGroup = makePivot(side * 0.42, -0.2, 0.26, armPivot);
    handGroup.rotation.y = side * 0.4;
    makeWebbedHandOrFoot(register, handGroup, royal, cream, 0.78);
  }
}

function buildFrogadier(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const cobalt = makeMat(0x2563eb, { roughness: 0.45 });
  const navy = makeMat(0x1e293b, { roughness: 0.5 });
  const sky = makeMat(0x7dd3fc, { roughness: 0.5 });
  const foam = makeMat(0xf8fafc, { roughness: 0.3, sheen: 0.4 });
  const goldEye = makeMat(0xfacc15, { roughness: 0.12, emissive: 0xeab308, emissiveIntensity: 0.2 });

  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.23, 0.38, 0);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const thigh = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 5, 10), navy), legPivot);
    thigh.position.set(side * 0.08, -0.06, 0.06);
    thigh.rotation.z = -side * 0.45;
    const shin = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 5, 8), cobalt), legPivot);
    shin.position.set(side * 0.12, -0.24, 0.04);
    const foot = makePivot(side * 0.12, -0.36, 0.04, legPivot);
    makeWebbedHandOrFoot(register, foot, cobalt, sky, 1.0);
  }

  const torso = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.36, 6, 12), navy));
  torso.position.set(0, 0.56, 0.02);
  torso.rotation.x = 0.2;
  const belly = register(new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), sky));
  belly.position.set(0, 0.54, 0.15);
  belly.scale.set(0.85, 1.05, 0.55);

  // Puffy white frubble foam scarf ring around neck
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const puff = register(new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), foam));
    puff.position.set(Math.cos(a) * 0.2, 0.84 + Math.cos(a) * 0.03, 0.05 + Math.sin(a) * 0.18);
    if (i === 0) setGlowAccent(puff);
  }
  const backPuff = register(new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), foam));
  backPuff.position.set(0, 0.8, -0.22);

  const headPivot = makePivot(0, 0.98, 0.08);
  rig.headGroup = headPivot;
  const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12), cobalt), headPivot);
  head.scale.set(1.05, 0.88, 1.15);
  const snout = register(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), cobalt), headPivot);
  snout.position.set(0, -0.02, 0.21);
  snout.scale.set(1.15, 0.68, 1.0);

  // 3-fin frog crest + bulging frog eye domes
  for (const offset of [-0.1, 0, 0.1]) {
    const fin = register(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 6), cobalt), headPivot);
    fin.position.set(offset, 0.24, -0.06);
    fin.rotation.x = -0.45;
    fin.rotation.z = -offset * 2.2;
  }
  for (const side of [-1, 1]) {
    const bump = register(new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), cobalt), headPivot);
    bump.position.set(side * 0.14, 0.18, 0.12);
  }
  addEyes(0.14, 0.18, 0.2, { radius: 0.062, parent: headPivot, eyeMat: goldEye });

  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.24, 0.78, 0.06);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24, 5, 8), cobalt), armPivot);
    arm.rotation.z = -side * 0.75;
    arm.position.set(side * 0.12, -0.08, 0.06);
    const bubble = register(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), foam), armPivot);
    bubble.position.set(side * 0.15, -0.1, 0.06);
    const hand = makePivot(side * 0.24, -0.16, 0.14, armPivot);
    makeWebbedHandOrFoot(register, hand, cobalt, sky, 0.75);
  }

  const tailPivot = makePivot(0, 0.38, -0.2);
  rig.tail = tailPivot;
  const tail = register(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 8), navy), tailPivot);
  tail.rotation.x = -1.1;
}

function buildFroakie(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const sky = makeMat(0x38bdf8, { roughness: 0.42 });
  const cream = makeMat(0xf8fafc, { roughness: 0.3, sheen: 0.45 });
  const blueToe = makeMat(0x1d4ed8, { roughness: 0.45 });
  const goldEye = makeMat(0xfacc15, { roughness: 0.1, emissive: 0xeab308, emissiveIntensity: 0.2 });

  // Squat frog hind legs with splayed webbed feet
  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.22, 0.26, -0.04);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const thigh = register(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), sky), legPivot);
    thigh.scale.set(0.85, 1.1, 1.25);
    thigh.position.set(side * 0.05, -0.08, 0.04);
    const foot = makePivot(side * 0.09, -0.24, 0.12, legPivot);
    makeWebbedHandOrFoot(register, foot, sky, blueToe, 1.05);
  }

  const body = register(new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), sky));
  body.scale.set(1.02, 0.92, 1.05);
  body.position.set(0, 0.38, 0);

  const belly = register(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), cream));
  belly.position.set(0, 0.34, 0.14);
  belly.scale.set(0.9, 0.88, 0.6);

  // Iconic puffy white frubbles collar & cloud backpack
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bubble = register(new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), cream));
    bubble.position.set(Math.cos(a) * 0.22, 0.62, Math.sin(a) * 0.22);
    if (i === 0) setGlowAccent(bubble);
  }
  const packL = register(new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), cream));
  packL.position.set(-0.14, 0.56, -0.25);
  const packR = register(new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), cream));
  packR.position.set(0.14, 0.56, -0.25);

  // Cute wide frog head with bulging yellow eyes on top!
  const headPivot = makePivot(0, 0.76, 0.06);
  rig.headGroup = headPivot;
  const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), sky), headPivot);
  head.scale.set(1.18, 0.78, 1.05);
  const noseBar = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.12, 4, 8), cream), headPivot);
  noseBar.position.set(0, 0.08, 0.22);

  for (const side of [-1, 1]) {
    const eyeDome = register(new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), sky), headPivot);
    eyeDome.position.set(side * 0.14, 0.2, 0.1);
  }
  addEyes(0.14, 0.22, 0.19, { radius: 0.068, parent: headPivot, eyeMat: goldEye });

  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.24, 0.5, 0.12);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.18, 5, 8), sky), armPivot);
    arm.rotation.z = -side * 0.65;
    arm.position.set(side * 0.07, -0.07, 0.06);
    const hand = makePivot(side * 0.13, -0.17, 0.1, armPivot);
    makeWebbedHandOrFoot(register, hand, sky, blueToe, 0.65);
  }
}

function buildLucario(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const cyan = makeMat(0x2563eb, { roughness: 0.44 });
  const dark = makeMat(0x0f172a, { roughness: 0.55 });
  const cream = makeMat(0xfde68a, { roughness: 0.6 });
  const spikeMat = makeMat(0xf8fafc, { roughness: 0.2, metalness: 0.4, clearcoat: 0.6 });
  const redEye = makeMat(0xef4444, { roughness: 0.12, emissive: 0xdc2626, emissiveIntensity: 0.3 });

  // Puffy cyan shorts thighs + slim charcoal lower legs + black 3-toed paws
  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.2, 0.56, 0);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;

    const shorts = register(new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), cyan), legPivot);
    shorts.scale.set(0.95, 1.25, 1.0);
    shorts.position.set(0, -0.1, 0);

    const shin = register(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.32, 10), dark), legPivot);
    shin.position.set(0, -0.34, 0.02);

    const paw = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.14, 5, 10), dark), legPivot);
    paw.rotation.x = Math.PI / 2;
    paw.position.set(0, -0.48, 0.08);
  }

  // Lean cream-yellow torso + black belt + black shoulder rings + sharp white chest spike
  const torsoPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18, 0.08),
    new THREE.Vector2(0.14, 0.26),
    new THREE.Vector2(0.22, 0.52),
    new THREE.Vector2(0.15, 0.66),
    new THREE.Vector2(0.01, 0.7),
  ];
  const torso = register(new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 16), cream));
  torso.position.set(0, 0.54, 0);

  const belt = register(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.12, 14), dark));
  belt.position.set(0, 0.6, 0);

  const chestSpike = register(new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 10), spikeMat));
  chestSpike.rotation.x = Math.PI / 2;
  chestSpike.position.set(0, 0.96, 0.26);
  setGlowAccent(chestSpike);

  // Jackal head with elongated snout, black mask, upright cyan ears & 4 dangling aura sensors
  const headPivot = makePivot(0, 1.22, 0.02);
  rig.headGroup = headPivot;
  const cranium = register(new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), cyan), headPivot);
  cranium.scale.set(0.95, 0.95, 1.05);
  cranium.position.set(0, 0.08, 0);

  const snout = register(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 10), cyan), headPivot);
  snout.rotation.x = Math.PI / 2 + 0.08;
  snout.position.set(0, 0.03, 0.22);

  const mask = register(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.26), dark), headPivot);
  mask.position.set(0, 0.1, 0.14);

  const nose = register(new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), dark), headPivot);
  nose.position.set(0, 0.06, 0.36);

  for (const side of [-1, 1]) {
    const ear = register(new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.42, 10), cyan), headPivot);
    ear.position.set(side * 0.14, 0.4, -0.02);
    ear.rotation.z = -side * 0.18;

    const earInner = register(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 8), dark), headPivot);
    earInner.position.set(side * 0.14, 0.37, 0.03);
    earInner.rotation.z = -side * 0.18;

    // Twin dangling black aura sensors on each side behind head
    for (const backIdx of [0, 1]) {
      const sensor = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.28, 5, 8), dark), headPivot);
      sensor.position.set(side * (0.21 + backIdx * 0.05), 0.05 - backIdx * 0.06, -0.14 - backIdx * 0.08);
      sensor.rotation.z = -side * (0.45 + backIdx * 0.18);
      sensor.rotation.x = 0.28;
    }
  }

  addEyes(0.11, 0.11, 0.22, { radius: 0.048, slant: -0.25, parent: headPivot, eyeMat: redEye });

  // Arms with dark shoulder rings, cyan forearms, charcoal boxing paws & white hand spikes
  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.24, 1.04, 0);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;

    const shoulder = register(new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), dark), armPivot);
    shoulder.position.set(0, 0, 0);

    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.3, 5, 8), cyan), armPivot);
    arm.position.set(side * 0.1, -0.15, 0.04);
    arm.rotation.z = -side * 0.45;

    const glove = register(new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), dark), armPivot);
    glove.position.set(side * 0.2, -0.32, 0.1);

    const handSpike = register(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 8), spikeMat), armPivot);
    handSpike.position.set(side * 0.22, -0.24, 0.14);
  }

  // Curved cyan jackal tail
  const tailPivot = makePivot(0, 0.62, -0.18);
  rig.tail = tailPivot;
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.06, -0.26),
    new THREE.Vector3(0, 0.24, -0.48),
  ]);
  register(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.065, 8, false), cyan), tailPivot);
}

function buildRiolu(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const cyan = makeMat(0x3b82f6, { roughness: 0.44 });
  const dark = makeMat(0x1e293b, { roughness: 0.56 });
  const yellow = makeMat(0xfacc15, { roughness: 0.34, emissive: 0xeab308, emissiveIntensity: 0.15 });
  const redEye = makeMat(0xef4444, { roughness: 0.12, emissive: 0xdc2626, emissiveIntensity: 0.25 });

  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.16, 0.42, 0);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const thigh = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.18, 5, 8), cyan), legPivot);
    thigh.position.set(0, -0.1, 0);
    const paw = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.12, 5, 8), dark), legPivot);
    paw.rotation.x = Math.PI / 2;
    paw.position.set(0, -0.34, 0.06);
  }

  const torso = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.28, 6, 12), dark));
  torso.position.set(0, 0.58, 0);
  const collar = register(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 8, 18), yellow));
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.78, 0.02);
  setGlowAccent(collar);

  const headPivot = makePivot(0, 0.94, 0.02);
  rig.headGroup = headPivot;
  const cranium = register(new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), cyan), headPivot);
  cranium.position.set(0, 0.08, 0);
  const snout = register(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 8), cyan), headPivot);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.02, 0.2);
  const mask = register(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.22), dark), headPivot);
  mask.position.set(0, 0.1, 0.13);

  for (const side of [-1, 1]) {
    const ear = register(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.3, 8), cyan), headPivot);
    ear.position.set(side * 0.13, 0.34, -0.02);
    ear.rotation.z = -side * 0.22;
    const sensor = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.2, 5, 8), dark), headPivot);
    sensor.position.set(side * 0.19, 0.04, -0.14);
    sensor.rotation.z = -side * 0.45;
  }
  addEyes(0.1, 0.1, 0.2, { radius: 0.052, slant: -0.18, parent: headPivot, eyeMat: redEye });

  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.2, 0.74, 0.02);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.2, 5, 8), cyan), armPivot);
    arm.position.set(side * 0.08, -0.1, 0.04);
    arm.rotation.z = -side * 0.5;
    const paw = register(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), dark), armPivot);
    paw.position.set(side * 0.16, -0.22, 0.08);
  }

  const tailPivot = makePivot(0, 0.48, -0.16);
  rig.tail = tailPivot;
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.06, -0.2),
    new THREE.Vector3(0, 0.18, -0.34),
  ]);
  register(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 10, 0.055, 8, false), cyan), tailPivot);
}

function buildCinderace(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const white = makeMat(0xf8fafc, { roughness: 0.5 });
  const navy = makeMat(0x0f172a, { roughness: 0.55 });
  const orange = makeMat(0xea580c, { roughness: 0.42 });
  const yellow = makeMat(0xfacc15, { roughness: 0.35, emissive: 0xeab308, emissiveIntensity: 0.14 });
  const redEye = makeMat(0xdc2626, { roughness: 0.12 });

  // Orange athletic shorts thighs + yellow knee fluff + dark-navy shins + orange-toed soccer cleats
  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.18, 0.62, 0);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;

    const shorts = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.2, 6, 10), orange), legPivot);
    shorts.position.set(0, -0.1, 0);

    const kneeFluff = register(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.045, 8, 14), yellow), legPivot);
    kneeFluff.rotation.x = Math.PI / 2;
    kneeFluff.position.set(0, -0.24, 0);

    const shin = register(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.34, 10), navy), legPivot);
    shin.position.set(0, -0.4, 0);

    const dot = register(new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), yellow), legPivot);
    dot.position.set(0, -0.42, 0.055);

    const foot = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.18, 5, 10), orange), legPivot);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(0, -0.545, 0.1);
  }

  // Trim white upper torso + dark navy V-collar vest
  const torso = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.32, 6, 12), white));
  torso.position.set(0, 0.86, 0);
  const belt = register(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.09, 12), navy));
  belt.position.set(0, 0.68, 0);
  const collarV = register(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 8), navy));
  collarV.rotation.x = Math.PI;
  collarV.scale.set(1.1, 0.9, 0.85);
  collarV.position.set(0, 1.0, 0.02);

  // Rabbit head with fluffy cheek tufts, fiery orange hair crest, yellow V-brow & tall white/yellow ears
  const headPivot = makePivot(0, 1.24, 0.02);
  rig.headGroup = headPivot;
  const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), white), headPivot);
  head.scale.set(1.02, 0.94, 0.98);
  head.position.set(0, 0.06, 0);

  const hairCrest = register(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 8), orange), headPivot);
  hairCrest.position.set(0, 0.3, -0.02);
  hairCrest.rotation.x = -0.25;
  setGlowAccent(hairCrest);

  // Yellow V-brow & nose
  for (const side of [-1, 1]) {
    const vBar = register(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.05), yellow), headPivot);
    vBar.position.set(side * 0.07, 0.13, 0.2);
    vBar.rotation.z = side * 0.35;

    const cheekTuft = register(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), white), headPivot);
    cheekTuft.position.set(side * 0.24, 0.0, 0.02);
    cheekTuft.rotation.z = -side * 1.35;

    // Tall white bunny ears with bright yellow inner markings
    const ear = register(new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.58, 10), white), headPivot);
    ear.position.set(side * 0.16, 0.48, -0.04);
    ear.rotation.z = -side * 0.25;
    ear.rotation.x = -0.18;
    ear.scale.set(0.85, 1, 0.55);

    const earYellow = register(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), yellow), headPivot);
    earYellow.scale.set(0.7, 2.2, 0.4);
    earYellow.position.set(side * 0.16, 0.44, 0.01);
    earYellow.rotation.z = -side * 0.25;
  }

  addEyes(0.1, 0.08, 0.2, { radius: 0.048, slant: -0.2, parent: headPivot, eyeMat: redEye });

  // Slim white arms with navy cuffs
  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.2, 1.06, 0);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.28, 5, 8), white), armPivot);
    arm.position.set(side * 0.1, -0.12, 0.02);
    arm.rotation.z = -side * 0.5;
    const cuff = register(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 8), navy), armPivot);
    cuff.position.set(side * 0.17, -0.22, 0.03);
    cuff.rotation.z = -side * 0.5;
    const paw = register(new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), white), armPivot);
    paw.position.set(side * 0.2, -0.28, 0.05);
  }

  // Round white cotton puffball tail
  const tailPivot = makePivot(0, 0.72, -0.2);
  rig.tail = tailPivot;
  register(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), white), tailPivot);
}

function buildScorbunny(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const white = makeMat(0xf8fafc, { roughness: 0.5 });
  const orange = makeMat(0xf97316, { roughness: 0.42 });
  const yellow = makeMat(0xfacc15, { roughness: 0.35 });
  const redEye = makeMat(0xdc2626, { roughness: 0.12 });

  // Long bunny hind feet with orange toe pads
  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.13, 0.36, 0);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const leg = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 5, 8), white), legPivot);
    leg.position.set(0, -0.12, 0);
    const foot = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.18, 5, 8), white), legPivot);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(0, -0.29, 0.08);
    const pad = register(new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), orange), legPivot);
    pad.position.set(0, -0.3, 0.18);
  }

  const torso = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.24, 6, 10), white));
  torso.position.set(0, 0.5, 0);
  const collar = register(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.048, 8, 16), orange));
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.68, 0.02);

  const headPivot = makePivot(0, 0.84, 0.02);
  rig.headGroup = headPivot;
  const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), white), headPivot);
  head.scale.set(1.06, 0.94, 0.96);
  head.position.set(0, 0.08, 0);

  // Iconic yellow nose-bridge plaster tape
  const tape = register(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.045, 0.04), yellow), headPivot);
  tape.position.set(0, 0.08, 0.21);
  setGlowAccent(tape);

  for (const side of [-1, 1]) {
    const ear = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.34, 5, 10), white), headPivot);
    ear.position.set(side * 0.13, 0.42, -0.02);
    ear.rotation.z = -side * 0.2;
    ear.scale.set(0.9, 1, 0.55);
    const earTip = register(new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.16, 8), orange), headPivot);
    earTip.position.set(side * 0.17, 0.6, -0.02);
    earTip.rotation.z = -side * 0.2;
    earTip.scale.set(0.9, 1, 0.55);
  }
  addEyes(0.1, 0.08, 0.2, { radius: 0.048, parent: headPivot, eyeMat: redEye });

  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.17, 0.64, 0.02);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.16, 5, 8), white), armPivot);
    arm.position.set(side * 0.06, -0.08, 0.03);
    arm.rotation.z = -side * 0.55;
  }

  const tailPivot = makePivot(0, 0.42, -0.17);
  rig.tail = tailPivot;
  register(new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), white), tailPivot);
}

function buildRaboot(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const slate = makeMat(0x475569, { roughness: 0.55 });
  const dark = makeMat(0x1e293b, { roughness: 0.6 });
  const orange = makeMat(0xf97316, { roughness: 0.4 });
  const redEye = makeMat(0xdc2626, { roughness: 0.12 });

  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.15, 0.46, 0);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const leg = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.24, 5, 8), slate), legPivot);
    leg.position.set(0, -0.16, 0);
    const band = register(new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.06, 8), orange), legPivot);
    band.position.set(0, -0.28, 0);
    const foot = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.16, 5, 8), dark), legPivot);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(0, -0.4, 0.08);
  }

  const torso = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.28, 6, 10), slate));
  torso.position.set(0, 0.66, 0);
  const sash = register(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.048, 8, 16), orange));
  sash.rotation.x = Math.PI / 2;
  sash.position.set(0, 0.52, 0);

  // High orange hoodie turtleneck cowl
  const cowl = register(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.18, 0.24, 12), orange));
  cowl.position.set(0, 0.9, 0.02);
  setGlowAccent(cowl);

  const headPivot = makePivot(0, 1.0, 0.02);
  rig.headGroup = headPivot;
  const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), slate), headPivot);
  head.position.set(0, 0.06, 0);
  for (const side of [-1, 1]) {
    const ear = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.36, 5, 8), slate), headPivot);
    ear.position.set(side * 0.13, 0.42, -0.02);
    ear.rotation.z = -side * 0.22;
    ear.scale.set(0.85, 1, 0.5);
    const tip = register(new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 8), orange), headPivot);
    tip.position.set(side * 0.17, 0.6, -0.02);
    tip.rotation.z = -side * 0.22;
  }
  addEyes(0.1, 0.08, 0.19, { radius: 0.046, slant: -0.22, parent: headPivot, eyeMat: redEye });

  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.18, 0.84, 0.02);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.22, 5, 8), slate), armPivot);
    arm.position.set(side * 0.07, -0.1, 0.03);
    arm.rotation.z = -side * 0.45;
    const glove = register(new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), orange), armPivot);
    glove.position.set(side * 0.13, -0.21, 0.05);
  }

  const tailPivot = makePivot(0, 0.5, -0.17);
  rig.tail = tailPivot;
  register(new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), slate), tailPivot);
}

function buildPikachu(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, primaryMat, secondaryMat, accentMat, eyeMat, setGlowAccent } = ctx;
  const footGeo = new THREE.CapsuleGeometry(0.095, 0.16, 5, 10);
  footGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.18, 0.26, 0.02);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const foot = register(new THREE.Mesh(footGeo, primaryMat), legPivot);
    foot.position.set(0, -0.165, 0.07);
  }

  const torsoPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.28, 0.06),
    new THREE.Vector2(0.34, 0.24),
    new THREE.Vector2(0.3, 0.48),
    new THREE.Vector2(0.21, 0.65),
    new THREE.Vector2(0.01, 0.7),
  ];
  const torso = register(new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 16), primaryMat));
  torso.position.set(0, 0.2, 0);

  for (const sy of [0.46, 0.62]) {
    const stripe = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.22, 4, 8), secondaryMat));
    stripe.rotation.z = Math.PI / 2;
    stripe.position.set(0, sy, -0.29);
    stripe.scale.set(1, 1, 0.65);
  }

  const headPivot = makePivot(0, 0.9, 0.03);
  rig.headGroup = headPivot;
  const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), primaryMat), headPivot);
  head.scale.set(1.06, 0.96, 1.0);
  head.position.set(0, 0.08, 0);

  const blackTip = makeMat(0x0f172a, { roughness: 0.55 });
  for (const side of [-1, 1]) {
    const ear = register(new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.44, 10), primaryMat), headPivot);
    ear.position.set(side * 0.2, 0.44, -0.02);
    ear.rotation.z = -side * 0.34;
    const tip = register(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 8), blackTip), headPivot);
    tip.position.set(side * 0.25, 0.58, -0.02);
    tip.rotation.z = -side * 0.34;
    const cheek = register(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), accentMat), headPivot);
    cheek.position.set(side * 0.23, 0.0, 0.2);
    if (side < 0) setGlowAccent(cheek);
  }
  addEyes(0.12, 0.12, 0.27, { radius: 0.05, parent: headPivot, eyeMat });

  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.29, 0.68, 0.06);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.2, 5, 8), primaryMat), armPivot);
    arm.position.set(side * 0.05, -0.07, 0.04);
    arm.rotation.z = -side * 0.6;
  }

  // Jagged lightning-bolt tail
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(0.12, 0.2);
  tailShape.lineTo(0.04, 0.24);
  tailShape.lineTo(0.22, 0.48);
  tailShape.lineTo(0.05, 0.68);
  tailShape.lineTo(-0.08, 0.48);
  tailShape.lineTo(0.04, 0.28);
  tailShape.lineTo(-0.06, 0.16);
  tailShape.closePath();
  const tailPivot = makePivot(0, 0.4, -0.32);
  rig.tail = tailPivot;
  const tail = register(
    new THREE.Mesh(
      new THREE.ExtrudeGeometry(tailShape, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012 }),
      primaryMat,
    ),
    tailPivot,
  );
  tail.rotation.y = Math.PI / 2;
  tail.rotation.z = -0.32;
}

function buildPichu(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, primaryMat, secondaryMat, accentMat, eyeMat, setGlowAccent } = ctx;
  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.15, 0.22, 0.02);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const foot = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.13, 5, 8), primaryMat), legPivot);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(0, -0.14, 0.05);
  }

  const torso = register(new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), primaryMat));
  torso.scale.set(0.95, 1.1, 0.9);
  torso.position.set(0, 0.38, 0);

  // Spiky black neck collar ruff
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ruff = register(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 6), secondaryMat));
    ruff.position.set(Math.cos(a) * 0.16, 0.6, Math.sin(a) * 0.16);
    ruff.rotation.z = -Math.cos(a) * 0.85;
    ruff.rotation.x = Math.sin(a) * 0.85;
  }

  const headPivot = makePivot(0, 0.78, 0.02);
  rig.headGroup = headPivot;
  const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), primaryMat), headPivot);
  head.scale.set(1.06, 0.95, 0.98);
  head.position.set(0, 0.08, 0);

  // Broad diamond/leaf black-edged Pichu ears
  const earShape = new THREE.Shape();
  earShape.moveTo(0, 0);
  earShape.lineTo(0.16, 0.22);
  earShape.lineTo(0.06, 0.48);
  earShape.lineTo(-0.14, 0.24);
  earShape.closePath();
  const earGeo = new THREE.ExtrudeGeometry(earShape, { depth: 0.04, bevelEnabled: false });

  for (const side of [-1, 1]) {
    const ear = register(new THREE.Mesh(earGeo, secondaryMat), headPivot);
    ear.position.set(side * 0.18, 0.24, -0.02);
    ear.rotation.z = -side * 0.42;
    const earInner = register(new THREE.Mesh(earGeo, primaryMat), headPivot);
    earInner.scale.setScalar(0.68);
    earInner.position.set(side * 0.19, 0.27, 0.02);
    earInner.rotation.z = -side * 0.42;

    const cheek = register(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), accentMat), headPivot);
    cheek.position.set(side * 0.24, 0.01, 0.22);
    if (side < 0) setGlowAccent(cheek);
  }
  addEyes(0.13, 0.12, 0.29, { radius: 0.056, parent: headPivot, eyeMat });

  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.22, 0.56, 0.06);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.16, 5, 8), primaryMat), armPivot);
    arm.position.set(side * 0.05, -0.06, 0.03);
    arm.rotation.z = -side * 0.65;
  }

  const tailPivot = makePivot(0, 0.34, -0.24);
  rig.tail = tailPivot;
  const tail = register(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.18), secondaryMat), tailPivot);
  tail.position.set(0, 0.14, -0.06);
  tail.rotation.x = -0.45;
}

function buildSquirtle(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const blue = makeMat(0x38bdf8, { roughness: 0.42 });
  const shellBrown = makeMat(0x92400e, { roughness: 0.52 });
  const shellCream = makeMat(0xfef3c7, { roughness: 0.56 });
  const shellRim = makeMat(0xf8fafc, { roughness: 0.45 });
  const redEye = makeMat(0x991b1b, { roughness: 0.12 });

  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.19, 0.28, 0.04);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const leg = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.16, 5, 8), blue), legPivot);
    leg.position.set(0, -0.12, 0.02);
    const foot = register(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), blue), legPivot);
    foot.scale.set(1, 0.65, 1.3);
    foot.position.set(0, -0.22, 0.08);
  }

  // Domed brown back shell + pale-yellow belly plastron + white rim
  const backShell = register(new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), shellBrown));
  backShell.rotation.x = -Math.PI / 2;
  backShell.scale.set(0.95, 1.15, 0.9);
  backShell.position.set(0, 0.58, 0);

  const frontShell = register(new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), shellCream));
  frontShell.rotation.x = Math.PI / 2;
  frontShell.scale.set(0.92, 1.12, 0.68);
  frontShell.position.set(0, 0.58, 0.02);

  const rim = register(new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 20), shellRim));
  rim.scale.set(0.94, 1.14, 1);
  rim.position.set(0, 0.58, 0);
  setGlowAccent(rim);

  // Bald round Squirtle turtle head (ZERO ears!)
  const headPivot = makePivot(0, 1.0, 0.08);
  rig.headGroup = headPivot;
  const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), blue), headPivot);
  head.position.set(0, 0.08, 0);
  const cheek = register(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), blue), headPivot);
  cheek.scale.set(1.2, 0.65, 0.9);
  cheek.position.set(0, 0.0, 0.14);
  addEyes(0.12, 0.1, 0.24, { radius: 0.052, parent: headPivot, eyeMat: redEye });

  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.3, 0.72, 0.12);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.18, 5, 8), blue), armPivot);
    arm.position.set(side * 0.08, -0.04, 0.06);
    arm.rotation.z = -side * 0.7;
    arm.rotation.x = -0.35;
  }

  // Thick curled spiral squirrel-wave tail
  const tailPivot = makePivot(0, 0.36, -0.24);
  rig.tail = tailPivot;
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.05, -0.26),
    new THREE.Vector3(0, 0.26, -0.38),
    new THREE.Vector3(0, 0.42, -0.26),
    new THREE.Vector3(0, 0.3, -0.18),
  ]);
  register(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.11, 10, false), blue), tailPivot);
}

function buildBulbasaur(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const teal = makeMat(0x2dd4bf, { roughness: 0.5 });
  const spotMat = makeMat(0x0f766e, { roughness: 0.55 });
  const bulbMat = makeMat(0x16a34a, { roughness: 0.45 });
  const budMat = makeMat(0x4ade80, { roughness: 0.4 });
  const redEye = makeMat(0xdc2626, { roughness: 0.12 });

  const coords: Array<{ lx: number; lz: number; key: 'frontLeftLeg' | 'frontRightLeg' | 'backLeftLeg' | 'backRightLeg' }> = [
    { lx: -0.24, lz: 0.25, key: 'frontLeftLeg' },
    { lx: 0.24, lz: 0.25, key: 'frontRightLeg' },
    { lx: -0.24, lz: -0.25, key: 'backLeftLeg' },
    { lx: 0.24, lz: -0.25, key: 'backRightLeg' },
  ];
  for (const { lx, lz, key } of coords) {
    const legPivot = makePivot(lx, 0.34, lz);
    rig[key] = legPivot;
    const leg = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.2, 5, 8), teal), legPivot);
    leg.position.set(0, -0.14, 0);
  }

  const body = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.44, 6, 12), teal));
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.46, 0);

  // Large ribbed onion/seed bulb on back
  const bulbPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.36, 0.1),
    new THREE.Vector2(0.42, 0.32),
    new THREE.Vector2(0.28, 0.56),
    new THREE.Vector2(0.12, 0.72),
    new THREE.Vector2(0.01, 0.78),
  ];
  const bulb = register(new THREE.Mesh(new THREE.LatheGeometry(bulbPts, 14), bulbMat));
  bulb.position.set(0, 0.6, -0.08);
  bulb.rotation.x = -0.22;
  const bud = register(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 6), budMat));
  bud.position.set(0, 1.32, -0.24);
  bud.rotation.x = -0.22;
  setGlowAccent(bud);

  const spot = register(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), spotMat));
  spot.position.set(0.28, 0.5, 0.12);
  spot.scale.set(0.4, 1, 1);

  const headPivot = makePivot(0, 0.56, 0.38);
  rig.headGroup = headPivot;
  const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), teal), headPivot);
  head.scale.set(1.18, 0.82, 1.05);
  for (const side of [-1, 1]) {
    const ear = register(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), teal), headPivot);
    ear.position.set(side * 0.2, 0.24, -0.06);
    ear.rotation.z = -side * 0.35;
  }
  addEyes(0.14, 0.06, 0.25, { radius: 0.05, parent: headPivot, eyeMat: redEye });
}

function buildUmbreon(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const jet = makeMat(0x0f172a, { roughness: 0.42 });
  const goldRing = makeMat(0xfacc15, { roughness: 0.2, emissive: 0xeab308, emissiveIntensity: 0.55 });
  const redEye = makeMat(0xef4444, { roughness: 0.12, emissive: 0xdc2626, emissiveIntensity: 0.35 });

  // Sleek black fox quadruped legs + glowing golden flank rings!
  const coords: Array<{ lx: number; lz: number; key: 'frontLeftLeg' | 'frontRightLeg' | 'backLeftLeg' | 'backRightLeg'; hasRing: boolean }> = [
    { lx: -0.17, lz: 0.3, key: 'frontLeftLeg', hasRing: true },
    { lx: 0.17, lz: 0.3, key: 'frontRightLeg', hasRing: true },
    { lx: -0.17, lz: -0.3, key: 'backLeftLeg', hasRing: true },
    { lx: 0.17, lz: -0.3, key: 'backRightLeg', hasRing: true },
  ];
  for (const { lx, lz, key, hasRing } of coords) {
    const legPivot = makePivot(lx, 0.44, lz);
    rig[key] = legPivot;
    const leg = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.3, 5, 8), jet), legPivot);
    leg.position.set(0, -0.2, 0);
    if (hasRing) {
      const ring = register(new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.018, 6, 14), goldRing), legPivot);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(lx < 0 ? -0.015 : 0.015, -0.1, 0);
    }
  }

  const body = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.54, 6, 12), jet));
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.58, 0);

  // Head + upright fox ears with golden rings + forehead golden ring
  const headPivot = makePivot(0, 0.78, 0.42);
  rig.headGroup = headPivot;
  const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12), jet), headPivot);
  const snout = register(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 8), jet), headPivot);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.02, 0.22);

  const foreheadRing = register(new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 6, 14), goldRing), headPivot);
  foreheadRing.position.set(0, 0.14, 0.19);
  setGlowAccent(foreheadRing);

  for (const side of [-1, 1]) {
    const ear = register(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.44, 10), jet), headPivot);
    ear.position.set(side * 0.14, 0.34, -0.04);
    ear.rotation.z = -side * 0.28;
    const earBand = register(new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.018, 6, 12), goldRing), headPivot);
    earBand.rotation.x = Math.PI / 2;
    earBand.rotation.y = side * 0.28;
    earBand.position.set(side * 0.16, 0.38, -0.04);
  }
  addEyes(0.11, 0.05, 0.21, { radius: 0.046, slant: -0.2, parent: headPivot, eyeMat: redEye });

  const tailPivot = makePivot(0, 0.68, -0.42);
  rig.tail = tailPivot;
  const tail = register(new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.46, 8), jet), tailPivot);
  tail.position.set(0, 0.16, -0.14);
  tail.rotation.x = -0.65;
  const tailRing = register(new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 6, 12), goldRing), tailPivot);
  tailRing.position.set(0, 0.22, -0.18);
  tailRing.rotation.x = 0.9;
}

function buildCharizard(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const orange = makeMat(0xea580c, { roughness: 0.45 });
  const cream = makeMat(0xfde68a, { roughness: 0.55 });
  const teal = makeMat(0x0d9488, { roughness: 0.4 });
  const flame = makeMat(0xfacc15, { roughness: 0.1, emissive: 0xf97316, emissiveIntensity: 0.8 });
  const cyanEye = makeMat(0x22d3ee, { roughness: 0.1 });

  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.28, 0.4, 0.02);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const leg = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.26, 5, 10), orange), legPivot);
    leg.position.set(0, -0.14, 0);
    const foot = register(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), orange), legPivot);
    foot.scale.set(1, 0.65, 1.3);
    foot.position.set(0, -0.3, 0.06);
  }

  const torso = register(new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 12), orange));
  torso.scale.set(1, 1.25, 0.95);
  torso.position.set(0, 0.68, 0);
  const belly = register(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), cream));
  belly.scale.set(0.95, 1.2, 0.6);
  belly.position.set(0, 0.66, 0.22);

  // Curved S-neck + horned dragon head
  const neck = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.42, 5, 10), orange));
  neck.position.set(0, 1.25, 0.08);
  neck.rotation.x = 0.2;

  const headPivot = makePivot(0, 1.54, 0.16);
  rig.headGroup = headPivot;
  const cranium = register(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), orange), headPivot);
  const snout = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.22, 5, 8), orange), headPivot);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.02, 0.2);
  for (const side of [-1, 1]) {
    const horn = register(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 8), orange), headPivot);
    horn.position.set(side * 0.13, 0.26, -0.1);
    horn.rotation.x = -0.58;
  }
  addEyes(0.13, 0.06, 0.19, { radius: 0.045, slant: -0.25, parent: headPivot, eyeMat: cyanEye });

  // Arms
  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.28, 1.06, 0.14);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.24, 5, 8), orange), armPivot);
    arm.position.set(side * 0.05, -0.1, 0.06);
    arm.rotation.z = -side * 0.45;
  }

  // Large bat wings with teal membranes
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(0.45, 0.55, 1.05, 0.65);
  wingShape.quadraticCurveTo(0.92, 0.12, 0.78, -0.28);
  wingShape.lineTo(0.45, -0.1);
  wingShape.lineTo(0.22, -0.18);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.04, bevelEnabled: false });
  for (const side of [-1, 1]) {
    const wingPivot = makePivot(side * 0.22, 1.04, -0.18);
    if (side < 0) rig.leftWing = wingPivot;
    else rig.rightWing = wingPivot;
    const w = register(new THREE.Mesh(wingGeo, teal), wingPivot);
    w.rotation.y = side < 0 ? Math.PI - 0.34 : 0.34;
  }

  // Tail with burning flame tip
  const tailPivot = makePivot(0, 0.36, -0.32);
  rig.tail = tailPivot;
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.06, -0.38),
    new THREE.Vector3(0, 0.18, -0.76),
  ]);
  register(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.11, 8, false), orange), tailPivot);
  const fireTip = register(new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.36, 8), flame), tailPivot);
  fireTip.position.set(0, 0.34, -0.82);
  setGlowAccent(fireTip);
}

function buildGarchomp(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const navy = makeMat(0x1e3a8a, { roughness: 0.42 });
  const red = makeMat(0xef4444, { roughness: 0.48 });
  const gold = makeMat(0xfacc15, { roughness: 0.32 });
  const white = makeMat(0xf8fafc, { roughness: 0.28 });

  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.26, 0.42, 0);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const thigh = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.24, 5, 10), navy), legPivot);
    thigh.position.set(0, -0.12, 0);
    const spike = register(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), white), legPivot);
    spike.position.set(side * 0.14, -0.1, 0.04);
    spike.rotation.z = -side * 1.1;
    const foot = register(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), navy), legPivot);
    foot.scale.set(1, 0.65, 1.3);
    foot.position.set(0, -0.32, 0.08);
  }

  const torso = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.56, 6, 12), navy));
  torso.position.set(0, 0.78, 0);
  torso.rotation.x = 0.2;
  const belly = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.44, 6, 10), red));
  belly.position.set(0, 0.78, 0.14);
  belly.rotation.x = 0.2;
  belly.scale.set(0.95, 1, 0.55);

  // Large curved dorsal shark fin on back!
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.quadraticCurveTo(0.2, 0.45, -0.18, 0.64);
  finShape.lineTo(-0.34, 0.15);
  finShape.closePath();
  const dorsal = register(new THREE.Mesh(new THREE.ExtrudeGeometry(finShape, { depth: 0.06, bevelEnabled: false }), navy));
  dorsal.rotation.y = Math.PI / 2;
  dorsal.position.set(0.03, 0.85, -0.22);

  // Hammerhead land-shark head with jet-intake side cylinders + yellow star crest
  const headPivot = makePivot(0, 1.28, 0.16);
  rig.headGroup = headPivot;
  const cranium = register(new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), navy), headPivot);
  const snout = register(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 8), navy), headPivot);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.02, 0.22);
  const jaw = register(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), red), headPivot);
  jaw.scale.set(1, 0.5, 1.3);
  jaw.position.set(0, -0.07, 0.18);

  const star = register(new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), gold), headPivot);
  star.position.set(0, 0.1, 0.24);
  setGlowAccent(star);

  for (const side of [-1, 1]) {
    const hammerPod = register(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.34, 10), navy), headPivot);
    hammerPod.rotation.z = Math.PI / 2;
    hammerPod.position.set(side * 0.3, 0.06, 0.04);
    const podBand = register(new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.022, 6, 12), gold), headPivot);
    podBand.rotation.y = Math.PI / 2;
    podBand.position.set(side * 0.42, 0.06, 0.04);
  }
  addEyes(0.15, 0.08, 0.2, { radius: 0.048, slant: -0.3, parent: headPivot, eyeMat: gold });

  // Scythe arm-fins
  for (const side of [-1, 1]) {
    const wingPivot = makePivot(side * 0.28, 0.98, 0.04);
    if (side < 0) rig.leftWing = wingPivot;
    else rig.rightWing = wingPivot;
    const arm = register(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.32), navy), wingPivot);
    arm.position.set(side * 0.26, -0.06, 0.04);
    arm.rotation.z = -side * 0.25;
    const claw = register(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 6), white), wingPivot);
    claw.position.set(side * 0.54, -0.1, 0.14);
    claw.rotation.z = -side * 1.3;
  }

  const tailPivot = makePivot(0, 0.44, -0.28);
  rig.tail = tailPivot;
  const tail = register(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 8), navy), tailPivot);
  tail.rotation.x = -Math.PI / 2 - 0.1;
  tail.position.set(0, 0.04, -0.34);
}

function buildGengar(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const purple = makeMat(0x6b21a8, { roughness: 0.48 });
  const grinMat = makeMat(0xf8fafc, { roughness: 0.2, emissive: 0xe2e8f0, emissiveIntensity: 0.15 });
  const redEye = makeMat(0xef4444, { roughness: 0.1, emissive: 0xdc2626, emissiveIntensity: 0.35 });

  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.24, 0.26, 0.04);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const leg = register(new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 8), purple), legPivot);
    leg.rotation.x = Math.PI;
    leg.position.set(0, -0.12, 0);
  }

  // Round spiked purple orb body
  const orb = register(new THREE.Mesh(new THREE.SphereGeometry(0.48, 18, 14), purple));
  orb.position.set(0, 0.64, 0);
  orb.scale.set(1.06, 1.0, 0.96);

  // Devil ears + spiky hair/back spines
  for (const side of [-1, 1]) {
    const ear = register(new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.38, 8), purple));
    ear.position.set(side * 0.3, 1.12, -0.02);
    ear.rotation.z = -side * 0.42;
  }
  for (let i = 0; i < 4; i++) {
    const sp = register(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 6), purple));
    sp.position.set(0, 1.12 - i * 0.16, -0.14 - i * 0.12);
    sp.rotation.x = -0.35 - i * 0.32;
  }

  // Wide mischievous glowing crescent grin!
  const grinShape = new THREE.Shape();
  grinShape.moveTo(-0.28, 0.04);
  grinShape.quadraticCurveTo(0, -0.16, 0.28, 0.04);
  grinShape.quadraticCurveTo(0, -0.04, -0.28, 0.04);
  const grin = register(new THREE.Mesh(new THREE.ExtrudeGeometry(grinShape, { depth: 0.05, bevelEnabled: false }), grinMat));
  grin.position.set(0, 0.56, 0.44);
  setGlowAccent(grin);

  addEyes(0.18, 0.78, 0.42, { radius: 0.072, slant: -0.38, eyeMat: redEye });

  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.44, 0.66, 0.08);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.22, 5, 8), purple), armPivot);
    arm.position.set(side * 0.08, -0.06, 0.06);
    arm.rotation.z = -side * 0.65;
  }
}

function buildMimikyu(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, rig, setGlowAccent } = ctx;
  const burlap = makeMat(0xfef3c7, { roughness: 0.85 });
  const crayon = makeMat(0x1e293b, { roughness: 0.9 });
  const cheekCrayon = makeMat(0xf97316, { roughness: 0.85 });
  const wood = makeMat(0x78350f, { roughness: 0.85 });
  const shadowVoid = makeMat(0x090d16, { roughness: 0.9 });
  const redGlow = makeMat(0xf43f5e, { roughness: 0.1, emissive: 0xf43f5e, emissiveIntensity: 0.9 });

  // Ragged cloth cloak skirt + glowing dark eyes peeking from underneath!
  const cloakPts = [
    new THREE.Vector2(0.36, 0),
    new THREE.Vector2(0.3, 0.24),
    new THREE.Vector2(0.24, 0.48),
    new THREE.Vector2(0.18, 0.62),
  ];
  const cloak = register(new THREE.Mesh(new THREE.LatheGeometry(cloakPts, 16), burlap));
  cloak.position.set(0, 0.14, 0);

  const voidCore = register(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.24, 12), shadowVoid));
  voidCore.position.set(0, 0.26, 0.06);
  for (const side of [-1, 1]) {
    const eyeDot = register(new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), redGlow));
    eyeDot.position.set(side * 0.075, 0.3, 0.25);
    if (side < 0) setGlowAccent(eyeDot);
  }

  // Crooked tilted Pikachu-rag head with droopy ear + crayon face
  const headPivot = makePivot(0, 0.72, 0.02);
  headPivot.rotation.z = 0.24;
  rig.headGroup = headPivot;
  const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), burlap), headPivot);
  head.scale.set(1.06, 0.92, 0.96);
  head.position.set(0, 0.08, 0);

  // One upright rag ear, one flopped-over broken ear
  const earR = register(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.38, 8), burlap), headPivot);
  earR.position.set(0.17, 0.4, -0.02);
  earR.rotation.z = -0.25;
  const tipR = register(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 8), crayon), headPivot);
  tipR.position.set(0.21, 0.54, -0.02);
  tipR.rotation.z = -0.25;

  const earL = register(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.38, 8), burlap), headPivot);
  earL.position.set(-0.24, 0.26, 0.04);
  earL.rotation.z = 1.15;

  for (const side of [-1, 1]) {
    const scribbleEye = register(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), crayon), headPivot);
    scribbleEye.scale.set(1.1, 1.3, 0.35);
    scribbleEye.position.set(side * 0.11, 0.12, 0.24);
    const scribbleCheek = register(new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), cheekCrayon), headPivot);
    scribbleCheek.scale.set(1, 0.9, 0.3);
    scribbleCheek.position.set(side * 0.19, 0.02, 0.22);
  }
  const zigMouth = register(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.03), crayon), headPivot);
  zigMouth.position.set(0, 0.01, 0.25);

  // Wooden-stick lightning-bolt tail
  const tailPivot = makePivot(0, 0.36, -0.26);
  rig.tail = tailPivot;
  const stick = register(new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.42, 0.12), wood), tailPivot);
  stick.position.set(0, 0.18, -0.06);
  stick.rotation.x = -0.45;
}

function buildGardevoir(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const white = makeMat(0xf8fafc, { roughness: 0.45, sheen: 0.3 });
  const green = makeMat(0x22c55e, { roughness: 0.4 });
  const crimson = makeMat(0xf43f5e, { roughness: 0.22, emissive: 0xe11d48, emissiveIntensity: 0.25 });

  // Flowing flared white ballroom gown skirt with emerald lining
  const gownPts = [
    new THREE.Vector2(0.46, 0),
    new THREE.Vector2(0.32, 0.36),
    new THREE.Vector2(0.18, 0.72),
    new THREE.Vector2(0.13, 0.96),
  ];
  const gown = register(new THREE.Mesh(new THREE.LatheGeometry(gownPts, 18), white));
  gown.position.set(0, 0.18, 0);

  const innerGown = register(new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.7, 14), green));
  innerGown.position.set(0, 0.46, 0);

  // Slender white torso + red heart chest horn
  const torso = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.26, 6, 10), white));
  torso.position.set(0, 1.12, 0);
  const chestHorn = register(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.28), crimson));
  chestHorn.position.set(0, 1.14, 0.08);
  chestHorn.rotation.x = -0.3;
  setGlowAccent(chestHorn);

  // Sleek white head with swept emerald-green bob hair helmet
  const headPivot = makePivot(0, 1.4, 0.02);
  rig.headGroup = headPivot;
  const face = register(new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), white), headPivot);
  const hairCap = register(new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), green), headPivot);
  hairCap.position.set(0, 0.02, -0.02);
  for (const side of [-1, 1]) {
    const hairCurl = register(new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.32, 8), green), headPivot);
    hairCurl.position.set(side * 0.17, -0.06, 0.02);
    hairCurl.rotation.z = side * 0.32;
  }
  addEyes(0.085, 0.0, 0.15, { radius: 0.038, parent: headPivot, eyeMat: crimson });

  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.16, 1.24, 0.02);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.32, 5, 8), green), armPivot);
    arm.position.set(side * 0.12, -0.14, 0.04);
    arm.rotation.z = -side * 0.6;
  }
}

function buildScizor(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const red = makeMat(0xdc2626, { roughness: 0.28, metalness: 0.45, clearcoat: 0.55 });
  const dark = makeMat(0x1e293b, { roughness: 0.45, metalness: 0.4 });
  const wingMat = makeMat(0xe2e8f0, { roughness: 0.2, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
  const yellow = makeMat(0xfacc15, { roughness: 0.2 });

  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.18, 0.56, 0);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const thigh = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 5, 8), red), legPivot);
    thigh.position.set(0, -0.14, 0);
    const shin = register(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.28, 8), red), legPivot);
    shin.position.set(0, -0.38, 0);
  }

  const abdomen = register(new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), red));
  abdomen.scale.set(0.9, 1.25, 1.1);
  abdomen.position.set(0, 0.66, -0.06);
  const waist = register(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 10), dark));
  waist.position.set(0, 0.88, 0);
  const thorax = register(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), red));
  thorax.scale.set(1.05, 1.15, 0.9);
  thorax.position.set(0, 1.08, 0.04);

  const headPivot = makePivot(0, 1.36, 0.06);
  rig.headGroup = headPivot;
  const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), red), headPivot);
  for (const side of [-1, 0, 1]) {
    const horn = register(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.24, 6), red), headPivot);
    horn.position.set(side * 0.11, 0.2, -0.04);
    horn.rotation.z = -side * 0.35;
  }
  addEyes(0.09, 0.02, 0.15, { radius: 0.04, slant: -0.25, parent: headPivot, eyeMat: yellow });

  // Huge round-clawed red pincers with eye-spots!
  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.24, 1.14, 0.04);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.28, 5, 8), red), armPivot);
    arm.position.set(side * 0.12, -0.06, 0.14);
    arm.rotation.x = Math.PI / 2 - 0.3;
    arm.rotation.z = -side * 0.4;
    const pincer = register(new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), red), armPivot);
    pincer.scale.set(0.95, 0.9, 1.35);
    pincer.position.set(side * 0.22, -0.1, 0.38);
    const spot = register(new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), yellow), armPivot);
    spot.position.set(side * 0.34, -0.08, 0.4);
    if (side < 0) setGlowAccent(spot);
  }

  for (const side of [-1, 1]) {
    const wingPivot = makePivot(side * 0.12, 1.14, -0.14);
    if (side < 0) rig.leftWing = wingPivot;
    else rig.rightWing = wingPivot;
    const wing = register(new THREE.Mesh(new THREE.CircleGeometry(0.32, 10), wingMat), wingPivot);
    wing.scale.set(0.55, 1.4, 1);
    wing.position.set(side * 0.16, 0.1, -0.12);
    wing.rotation.z = -side * 0.55;
    wing.rotation.x = -0.3;
  }
}

function buildTyranitar(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const olive = makeMat(0x4d7c0f, { roughness: 0.72 });
  const plate = makeMat(0x1e293b, { roughness: 0.52, metalness: 0.2 });
  const blueCore = makeMat(0x60a5fa, { roughness: 0.2, emissive: 0x3b82f6, emissiveIntensity: 0.45 });
  const redEye = makeMat(0xef4444, { roughness: 0.12 });

  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.32, 0.46, 0);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const leg = register(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.46, 10), olive), legPivot);
    leg.position.set(0, -0.22, 0);
  }

  const torso = register(new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 12), olive));
  torso.scale.set(1.05, 1.28, 0.95);
  torso.position.set(0, 0.86, 0);
  const chestArmor = register(new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), plate));
  chestArmor.scale.set(1.05, 1.35, 0.5);
  chestArmor.position.set(0, 0.88, 0.32);

  for (let i = 0; i < 4; i++) {
    const sp = register(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6), olive));
    sp.position.set(0, 1.32 - i * 0.24, -0.34 - i * 0.1);
    sp.rotation.x = -0.9;
  }
  const vent = register(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), blueCore));
  vent.position.set(0, 0.92, 0.48);
  setGlowAccent(vent);

  const headPivot = makePivot(0, 1.54, 0.08);
  rig.headGroup = headPivot;
  const head = register(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.44), olive), headPivot);
  head.position.set(0, 0.06, 0.04);
  for (const side of [-1, 0, 1]) {
    const spike = register(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 6), olive), headPivot);
    spike.position.set(side * 0.14, 0.32, -0.06);
    spike.rotation.x = -0.35;
  }
  addEyes(0.15, 0.1, 0.26, { radius: 0.048, slant: -0.25, parent: headPivot, eyeMat: redEye });

  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.5, 1.1, 0.08);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.3, 5, 8), olive), armPivot);
    arm.position.set(side * 0.08, -0.14, 0.12);
    arm.rotation.z = -side * 0.45;
    arm.rotation.x = -0.4;
  }

  const tailPivot = makePivot(0, 0.42, -0.38);
  rig.tail = tailPivot;
  const tail = register(new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.88, 8), olive), tailPivot);
  tail.rotation.x = -Math.PI / 2 + 0.15;
  tail.position.set(0, 0.06, -0.4);
}

function buildMetagross(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const steelBlue = makeMat(0x1d4ed8, { roughness: 0.32, metalness: 0.65, clearcoat: 0.45 });
  const silver = makeMat(0xe2e8f0, { roughness: 0.2, metalness: 0.85, clearcoat: 0.5 });
  const redEye = makeMat(0xef4444, { roughness: 0.1, emissive: 0xdc2626, emissiveIntensity: 0.4 });

  // 4 thick jointed spider legs
  const coords: Array<{ lx: number; lz: number; key: 'frontLeftLeg' | 'frontRightLeg' | 'backLeftLeg' | 'backRightLeg' }> = [
    { lx: -0.44, lz: 0.34, key: 'frontLeftLeg' },
    { lx: 0.44, lz: 0.34, key: 'frontRightLeg' },
    { lx: -0.44, lz: -0.34, key: 'backLeftLeg' },
    { lx: 0.44, lz: -0.34, key: 'backRightLeg' },
  ];
  for (const { lx, lz, key } of coords) {
    const legPivot = makePivot(lx, 0.56, lz);
    rig[key] = legPivot;
    const upper = register(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.56, 8), steelBlue), legPivot);
    upper.position.set(Math.sign(lx) * 0.12, -0.26, Math.sign(lz) * 0.08);
    upper.rotation.z = Math.sign(lx) * 0.32;
    const cuff = register(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.1, 8), silver), legPivot);
    cuff.position.set(Math.sign(lx) * 0.2, -0.48, Math.sign(lz) * 0.1);
  }

  // Wide hexagonal steel saucer body + silver X faceplate
  const disc = register(new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.52, 0.44, 8), steelBlue));
  disc.scale.set(1.25, 1, 1.05);
  disc.position.set(0, 0.68, 0);

  const crossShape = new THREE.Shape();
  const w = 0.09;
  const l = 0.36;
  crossShape.moveTo(-w, l);
  crossShape.lineTo(w, l);
  crossShape.lineTo(w, w);
  crossShape.lineTo(l, w);
  crossShape.lineTo(l, -w);
  crossShape.lineTo(w, -w);
  crossShape.lineTo(w, -l);
  crossShape.lineTo(-w, -l);
  crossShape.lineTo(-w, -w);
  crossShape.lineTo(-l, -w);
  crossShape.lineTo(-l, w);
  crossShape.lineTo(-w, w);
  crossShape.closePath();
  const xBar = register(new THREE.Mesh(new THREE.ExtrudeGeometry(crossShape, { depth: 0.09, bevelEnabled: true }), silver));
  xBar.position.set(0, 0.68, 0.52);
  xBar.rotation.z = Math.PI / 4;
  setGlowAccent(xBar);

  addEyes(0.2, 0.68, 0.56, { radius: 0.052, slant: -0.2, eyeMat: redEye });
}

function buildVolcarona(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const fluff = makeMat(0xf8fafc, { roughness: 0.85, sheen: 0.6 });
  const navy = makeMat(0x1e293b, { roughness: 0.5 });
  const sunOrange = makeMat(0xea580c, { roughness: 0.35, emissive: 0xc2410c, emissiveIntensity: 0.22, side: THREE.DoubleSide });
  const spotDark = makeMat(0x0f172a, { roughness: 0.5 });
  const redHorn = makeMat(0xdc2626, { roughness: 0.4 });
  const cyanEye = makeMat(0x38bdf8, { roughness: 0.1 });

  const abdomen = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.42, 6, 12), navy));
  abdomen.position.set(0, 0.84, -0.06);
  abdomen.rotation.x = 0.35;

  // Thick fluffy white wool collar
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const puff = register(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), fluff));
    puff.position.set(Math.cos(a) * 0.18, 1.06, Math.sin(a) * 0.16);
  }

  const headPivot = makePivot(0, 1.22, 0.14);
  rig.headGroup = headPivot;
  register(new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), fluff), headPivot);
  for (const side of [-1, 1]) {
    const horn = register(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 8), redHorn), headPivot);
    horn.position.set(side * 0.12, 0.2, 0.02);
    horn.rotation.z = -side * 0.45;
  }
  addEyes(0.09, 0.04, 0.16, { radius: 0.045, parent: headPivot, eyeMat: cyanEye });

  // 6 large fiery sun-moth petal wings with black sun-spot dots
  const wingGeo = new THREE.CircleGeometry(0.42, 14);
  for (const side of [-1, 1]) {
    const wingPivot = makePivot(side * 0.18, 1.08, -0.08);
    if (side < 0) rig.leftWing = wingPivot;
    else rig.rightWing = wingPivot;

    for (let k = 0; k < 3; k++) {
      const ang = (k - 1) * 0.42;
      const w = register(new THREE.Mesh(wingGeo, sunOrange), wingPivot);
      w.scale.set(1.4, 0.72, 1);
      w.position.set(side * (0.48 - k * 0.06), 0.18 - k * 0.24, -0.06);
      w.rotation.z = side * ang;
      const dot = register(new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), spotDark), wingPivot);
      dot.scale.set(1, 1, 0.25);
      dot.position.set(side * (0.64 - k * 0.08), 0.18 - k * 0.24, -0.02);
      if (side < 0 && k === 1) setGlowAccent(dot);
    }
  }
}

function buildDecidueye(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const leafGreen = makeMat(0x15803d, { roughness: 0.6 });
  const darkCloak = makeMat(0x14532d, { roughness: 0.65, side: THREE.DoubleSide });
  const cream = makeMat(0xfef3c7, { roughness: 0.55 });
  const redCord = makeMat(0xdc2626, { roughness: 0.4 });
  const goldEye = makeMat(0xfacc15, { roughness: 0.12 });

  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.15, 0.46, 0);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const leg = register(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.44, 8), cream), legPivot);
    leg.position.set(0, -0.22, 0);
  }

  const body = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.5, 6, 12), cream));
  body.position.set(0, 0.84, 0);

  // Leaf-green archer cloak mantle & red hood drawstrings
  const cloak = register(new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.54, 12, 1, true), leafGreen));
  cloak.position.set(0, 1.0, -0.02);
  for (const side of [-1, 1]) {
    const cord = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.26, 4, 6), redCord));
    cord.position.set(side * 0.11, 0.9, 0.22);
    cord.rotation.z = side * 0.25;
    if (side < 0) setGlowAccent(cord);
  }

  // Hooded owl head + cream face + orange beak
  const headPivot = makePivot(0, 1.26, 0.04);
  rig.headGroup = headPivot;
  const hood = register(new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.46, 10), leafGreen), headPivot);
  hood.position.set(0, 0.16, -0.04);
  hood.rotation.x = -0.2;
  const face = register(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), cream), headPivot);
  face.position.set(0, 0.04, 0.04);
  const beak = register(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 8), redCord), headPivot);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.01, 0.24);
  addEyes(0.095, 0.06, 0.19, { radius: 0.042, parent: headPivot, eyeMat: goldEye });

  for (const side of [-1, 1]) {
    const wingPivot = makePivot(side * 0.22, 1.04, 0);
    if (side < 0) rig.leftWing = wingPivot;
    else rig.rightWing = wingPivot;
    const wing = register(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.36), darkCloak), wingPivot);
    wing.position.set(side * 0.38, -0.02, -0.04);
  }

  const tailPivot = makePivot(0, 0.56, -0.24);
  rig.tail = tailPivot;
  register(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.34), leafGreen), tailPivot);
}

function buildCorviknight(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const obsidian = makeMat(0x1e293b, { roughness: 0.32, metalness: 0.72, clearcoat: 0.45 });
  const plate = makeMat(0x64748b, { roughness: 0.28, metalness: 0.8 });
  const redEye = makeMat(0xef4444, { roughness: 0.1, emissive: 0xdc2626, emissiveIntensity: 0.45 });

  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.18, 0.44, 0);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const leg = register(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.4, 8), obsidian), legPivot);
    leg.position.set(0, -0.2, 0);
  }

  const torso = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.48, 6, 12), obsidian));
  torso.position.set(0, 0.86, 0);
  torso.rotation.x = 0.22;
  const chestPlate = register(new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), plate));
  chestPlate.scale.set(1.05, 1.15, 0.65);
  chestPlate.position.set(0, 0.92, 0.15);

  const headPivot = makePivot(0, 1.32, 0.14);
  rig.headGroup = headPivot;
  register(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), obsidian), headPivot);
  const beak = register(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 8), plate), headPivot);
  beak.rotation.x = Math.PI / 2 + 0.12;
  beak.position.set(0, 0.0, 0.25);
  for (const side of [-1, 1]) {
    const crest = register(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 6), obsidian), headPivot);
    crest.position.set(side * 0.12, 0.2, -0.14);
    crest.rotation.x = -0.75;
    if (side < 0) setGlowAccent(crest);
  }
  addEyes(0.11, 0.05, 0.18, { radius: 0.042, slant: -0.28, parent: headPivot, eyeMat: redEye });

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(0.5, 0.22, 1.15, 0.14);
  wingShape.lineTo(0.82, -0.34);
  wingShape.lineTo(0.2, -0.24);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.05, bevelEnabled: false });
  for (const side of [-1, 1]) {
    const wingPivot = makePivot(side * 0.22, 1.04, 0);
    if (side < 0) rig.leftWing = wingPivot;
    else rig.rightWing = wingPivot;
    const w = register(new THREE.Mesh(wingGeo, obsidian), wingPivot);
    w.rotation.x = -Math.PI / 2 + 0.18;
    w.rotation.y = side < 0 ? Math.PI - 0.18 : 0.18;
  }
}

function buildZoroark(ctx: SpeciesBuildCtx): void {
  const { register, makePivot, addEyes, rig, setGlowAccent } = ctx;
  const slate = makeMat(0x334155, { roughness: 0.52 });
  const crimson = makeMat(0xdc2626, { roughness: 0.45 });
  const teal = makeMat(0x14b8a6, { roughness: 0.25, emissive: 0x0d9488, emissiveIntensity: 0.35 });
  const cyanEye = makeMat(0x2dd4bf, { roughness: 0.12 });

  for (const side of [-1, 1]) {
    const legPivot = makePivot(side * 0.16, 0.48, 0);
    if (side < 0) rig.leftLeg = legPivot;
    else rig.rightLeg = legPivot;
    const leg = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.32, 5, 8), slate), legPivot);
    leg.position.set(0, -0.18, 0);
    const paw = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.14, 5, 8), slate), legPivot);
    paw.rotation.x = Math.PI / 2;
    paw.position.set(0, -0.4, 0.06);
  }

  const torso = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.38, 6, 10), slate));
  torso.position.set(0, 0.72, 0);
  torso.rotation.x = 0.15;

  const ruff = register(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 8, 16), slate));
  ruff.rotation.x = Math.PI / 2;
  ruff.position.set(0, 0.96, 0.02);

  const headPivot = makePivot(0, 1.12, 0.06);
  rig.headGroup = headPivot;
  register(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), slate), headPivot);
  const snout = register(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 8), slate), headPivot);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.02, 0.22);

  for (const side of [-1, 1]) {
    const ear = register(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.32, 8), slate), headPivot);
    ear.position.set(side * 0.14, 0.28, -0.02);
    ear.rotation.z = -side * 0.28;
  }
  addEyes(0.1, 0.06, 0.18, { radius: 0.044, slant: -0.25, parent: headPivot, eyeMat: cyanEye });

  // Massive flowing crimson-red mane ponytail with glowing teal hair bead!
  const tailPivot = makePivot(0, 1.16, -0.12);
  rig.tail = tailPivot;
  const maneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.2, -0.28),
    new THREE.Vector3(0, 0.05, -0.68),
    new THREE.Vector3(0, -0.28, -0.94),
  ]);
  const mane = register(new THREE.Mesh(new THREE.TubeGeometry(maneCurve, 14, 0.18, 10, false), crimson), tailPivot);
  mane.scale.set(1.15, 0.95, 1);
  const hairBead = register(new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), teal), tailPivot);
  hairBead.position.set(0, 0.05, -0.68);
  setGlowAccent(hairBead);

  for (const side of [-1, 1]) {
    const armPivot = makePivot(side * 0.22, 0.94, 0.04);
    if (side < 0) rig.leftArm = armPivot;
    else rig.rightArm = armPivot;
    const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.28, 5, 8), slate), armPivot);
    arm.position.set(side * 0.1, -0.14, 0.06);
    arm.rotation.z = -side * 0.45;
    const claw = register(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 6), crimson), armPivot);
    claw.position.set(side * 0.18, -0.28, 0.12);
    claw.rotation.x = Math.PI / 2;
  }
}
