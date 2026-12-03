import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { soundEngine } from './audio';
import {
  BALL_LABELS,
  WEATHER_LABELS,
  awardPokemonXp,
  calculateCatchProbability,
  calculateCombatDamage,
  createPartyPokemon,
  getZaNextRankThreshold,
  getZaRankFromPoints,
  nextWeatherInCycle,
} from './combatMath';
import {
  computeCompanionLimbPose,
  computeCompanionTargetOffset,
  getCompanionGaitStyle,
} from './companionMotion';
import { POKEMON_SPECIES, STARTER_IDS, TYPE_COLORS, getSpeciesById } from './pokemonData';
import {
  type DestructibleKind,
  type PokemonAnimRig,
  applyTextureAnisotropy,
  buildDestructibleMesh,
  buildGymArenaMesh,
  buildGymInteriorMesh,
  buildHouseInteriorMesh,
  buildHouseMesh,
  buildPokeballMesh,
  buildPokemonCenterInteriorMesh,
  buildPokemonCenterMesh,
  buildPokemonMesh,
  buildPrismShrineMesh,
  buildTrainerMesh,
  buildWildZoneRing,
  createFloatingBadgeSprite,
  createOrganicTreeGeometry,
  drawBadgeCanvas,
  getCobbleBumpTexture,
  getCobbleTexture,
  getFacadeBumpTexture,
  getFacadeTexture,
  getRoofTileTexture,
  getStoneBumpTexture,
  getWoodGrainTexture,
} from './pokemonMeshes';
import {
  LUMIOSE_GYMS,
  LUMIOSE_HOUSES,
  LUMIOSE_POKE_CENTERS,
  type QuestEventType,
  applyQuestEvent,
  createInitialQuests,
} from './quests';
import {
  LANDMARK_SHRINE,
  LUMIOSE_WILD_ZONES,
  PLAYABLE_RADIUS,
  SPAWN_POS,
  WATER_LEVEL,
  WORLD_RADIUS,
  biomeAt,
  clampPlayableXZ,
  computeNearestDestination,
  groundHeightAt,
} from './terrain';
import type {
  BallType,
  FloatingEvent,
  GamePhase,
  GymStatus,
  HouseStatus,
  HudSnapshot,
  LocationMode,
  NearbyPrompt,
  NearestLandmarkInfo,
  PartyPokemon,
  PokemonSpecies,
  PokemonType,
  QuestProgress,
  TargetInfo,
  VsBannerState,
} from './types';
import { DynamicWeatherSystem } from './weatherSystem';

interface WildEntity {
  uid: string;
  species: PokemonSpecies;
  level: number;
  hp: number;
  maxHp: number;
  isAlpha: boolean;
  isGymPokemon: boolean;
  gymId: string | null;
  engaged: boolean;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  hitMeshes: THREE.Mesh[];
  rig: PokemonAnimRig;
  telegraphRing: THREE.Mesh;
  badgeSprite: THREE.Sprite;
  badgeCanvas: HTMLCanvasElement;
  badgeTexture: THREE.CanvasTexture;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  walkDist: number;
  state: 'roam' | 'windup' | 'lunge' | 'recover' | 'capturing' | 'ko';
  stateTimer: number;
  aiCooldown: number;
  hitFlashTimer: number;
  roamTarget: THREE.Vector3;
  orbitDir: number;
}

interface DestructibleEntity {
  uid: string;
  kind: DestructibleKind;
  name: string;
  hp: number;
  maxHp: number;
  root: THREE.Group;
  hitMeshes: THREE.Mesh[];
  coreMat: THREE.MeshStandardMaterial;
  pos: THREE.Vector3;
  shakeTimer: number;
  respawnTimer: number;
  alive: boolean;
}

interface ActiveProjectile {
  active: boolean;
  fromPartner: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  radius: number;
  damage: number;
  propDamage: number;
  moveName: string;
  moveType: PokemonType;
  colorHex: number;
  mesh: THREE.Mesh;
}

interface AoeRingEffect {
  active: boolean;
  life: number;
  maxLife: number;
  maxRadius: number;
  mesh: THREE.Mesh;
}

interface BeamEffect {
  active: boolean;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
}

interface ActivePokeball {
  active: boolean;
  ballType: BallType;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  mesh: THREE.Group;
  phase: 'flight' | 'wobble';
  targetWild: WildEntity | null;
  wobbleTimer: number;
  wobbleCount: number;
  maxWobbles: number;
  willCatch: boolean;
}

interface DebrisParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Vector3;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

interface BuildingCollider {
  x: number;
  z: number;
  radius: number;
}

interface CenterInstance {
  id: string;
  name: string;
  yaw: number;
  pos: THREE.Vector3;
  padPos: THREE.Vector3;
  healPadRing: THREE.Mesh;
}

interface GymInstance {
  def: (typeof LUMIOSE_GYMS)[number];
  yaw: number;
  pos: THREE.Vector3;
  entryPos: THREE.Vector3;
  battleRing: THREE.Mesh;
  badgeSprite: THREE.Sprite;
  badgeCanvas: HTMLCanvasElement;
  badgeTexture: THREE.CanvasTexture;
}

interface HouseInstance {
  def: (typeof LUMIOSE_HOUSES)[number];
  pos: THREE.Vector3;
  porchPos: THREE.Vector3;
  windowMat: THREE.MeshStandardMaterial;
  signMat: THREE.MeshStandardMaterial;
  porchPadMat: THREE.MeshStandardMaterial;
  badgeSprite: THREE.Sprite;
  badgeCanvas: HTMLCanvasElement;
  badgeTexture: THREE.CanvasTexture;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _up = new THREE.Vector3(0, 1, 0);

export class PrismWorldEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onOpenJournal?: () => void;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private weatherSystem: DynamicWeatherSystem;
  private overworldGroup = new THREE.Group();
  private interiorGroup = new THREE.Group();
  private interiorRoomRoot: THREE.Group | null = null;
  private interiorHealPadRing: THREE.Mesh | null = null;
  private interiorGymBattleRing: THREE.Mesh | null = null;
  private interiorStarterShowcase: THREE.Group | null = null;
  private shrineGroup: THREE.Group;
  private wildZoneRings: THREE.Group[] = [];
  private buildingColliders: BuildingCollider[] = [];
  private pokeCenters: CenterInstance[] = [];
  private gymInstances: GymInstance[] = [];
  private houseInstances: HouseInstance[] = [];

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private hudThrottle = 0;
  private resizeObserver: ResizeObserver;

  // Game state
  private phase: GamePhase = 'title';
  private starterId = 'pichu';
  private starterChosen = false;
  private starterModalOpen = false;
  private weatherTimer = 42;
  private elapsedSeconds = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private outcomeReason = '';

  // Third-Person Player & Trainer Character state
  private trainerMesh: ReturnType<typeof buildTrainerMesh>;
  private playerPos = new THREE.Vector3(SPAWN_POS.x, groundHeightAt(SPAWN_POS.x, SPAWN_POS.z), SPAWN_POS.z);
  private playerVel = new THREE.Vector3();
  private trainerYaw = Math.PI;
  private yaw = 0;
  private pitch = -0.18;
  private onGround = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private walkDist = 0;
  private pointerLocked = false;
  private isDraggingLook = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private throwAnimTimer = 0;

  // Inputs
  private heldKeys = new Set<string>();
  private justPressed = new Set<string>();

  // Party, Z-A Combat, Mega Evolution, Quests, Badges & Gyms
  private party: PartyPokemon[] = [];
  private activePartyIndex = 0;
  private megaCharge = 55;
  private isMegaActive = false;
  private megaTimer = 0;
  private moveCds: [number, number, number, number] = [0, 0, 0, 0];
  private dodgeCd = 0;
  private guardTimer = 0;
  private selectedBall: BallType = 'poke';
  private balls: Record<BallType, number> = { poke: 18, great: 6, ultra: 3 };
  private berries = 4;
  private pokedexCaught = new Set<string>();
  private zaPoints = 0;
  private zaRank = 'Z';
  private royaleWins = 0;
  private rankAVictoryTriggered = false;
  private badges = new Set<string>();
  private quests: QuestProgress[] = createInitialQuests();
  private gymStages = new Map<string, number>(); // -1 = idle, 0..N = battling roster index
  private clearedGyms = new Set<string>();
  private activeGymId: string | null = null;
  // Economy, Interiors, Houses & Prompts
  private pokedollars = 1200;
  private ownedHouseIds = new Set<string>();
  private locationMode: LocationMode = 'overworld';
  private activeInteriorId: string | null = null;
  private activeInteriorName = 'Lumiose City';
  private exteriorReturnPos = new THREE.Vector3(SPAWN_POS.x, groundHeightAt(SPAWN_POS.x, SPAWN_POS.z), SPAWN_POS.z);
  private exteriorReturnYaw = 0;
  private houseModalTarget: HouseStatus | null = null;
  private nearbyPrompt: NearbyPrompt | null = null;
  private nurseJoyCenterName: string | null = null;
  private vsBanner: VsBannerState | null = null;
  private vsBannerTimer = 0;
  private alertLevel: 'none' | 'spotted' | 'combat' = 'none';
  private stats = {
    caughtCount: 1,
    defeatedCount: 0,
    propsDestroyed: 0,
    alphaDefeated: false,
    elapsedSeconds: 0,
  };

  // Partner 3D actor & Mega Aura
  private partnerMesh: ReturnType<typeof buildPokemonMesh> | null = null;
  private partnerMegaHalo: THREE.Mesh | null = null;
  private partnerMegaRing: THREE.Mesh | null = null;
  private partnerCastBadge: { sprite: THREE.Sprite; canvas: HTMLCanvasElement; texture: THREE.CanvasTexture } | null = null;
  private partnerCastLabel: string | null = null;
  private partnerCastTimer = 0;
  private partnerRecalled = false;
  private partnerPos = new THREE.Vector3();
  private partnerYaw = Math.PI;
  private partnerWalkDist = 0;
  private partnerBank = 0;
  private playerIdleTimer = 0;
  private partnerAttackAnim = 0;
  private partnerDashTimer = 0;
  private partnerDashOffset = new THREE.Vector3();
  private partnerHitFlash = 0;

  // World actors & pools
  private wilds: WildEntity[] = [];
  private destructibles: DestructibleEntity[] = [];
  private projectiles: ActiveProjectile[] = [];
  private aoeRings: AoeRingEffect[] = [];
  private beams: BeamEffect[] = [];
  private pokeballs: ActivePokeball[] = [];
  private debrisPool: DebrisParticle[] = [];
  private debrisMesh: THREE.InstancedMesh;
  private events: FloatingEvent[] = [];
  private nextEventId = 1;
  private currentTarget: TargetInfo | null = null;
  private lockedWild: WildEntity | null = null;
  private lockedProp: DestructibleEntity | null = null;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onOpenJournal?: () => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onOpenJournal = onOpenJournal;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    applyTextureAnisotropy(this.renderer.capabilities.getMaxAnisotropy());
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'world-canvas');
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xb6def7);
    this.scene.fog = new THREE.FogExp2(0xaed7f2, 0.0036);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(64, w / h, 0.15, 520);
    this.scene.add(this.camera);

    // Outdoor daylight rig
    this.hemiLight = new THREE.HemisphereLight(0x9bd4f7, 0x4b6b3b, 1.0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5db, 2.25);
    this.sunLight.position.set(56, 86, 42);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 230;
    const d = 88;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.weatherSystem = new DynamicWeatherSystem(this.scene);

    this.scene.add(this.overworldGroup);
    this.scene.add(this.interiorGroup);
    this.interiorGroup.visible = false;

    // Build Lumiose City avenues, Pokemon Centers, Gyms, Buyable Houses, Parisian buildings, & Prism Tower
    this.buildPokemonCenters();
    this.buildGyms();
    this.buildHouses();
    this.buildLandscape();

    this.shrineGroup = buildPrismShrineMesh();
    this.shrineGroup.position.set(
      LANDMARK_SHRINE.x,
      groundHeightAt(LANDMARK_SHRINE.x, LANDMARK_SHRINE.z),
      LANDMARK_SHRINE.z,
    );
    this.overworldGroup.add(this.shrineGroup);
    this.buildingColliders.push({ x: LANDMARK_SHRINE.x, z: LANDMARK_SHRINE.z, radius: 9.8 });

    // Third-person Trainer Mesh
    this.trainerMesh = buildTrainerMesh();
    this.trainerMesh.root.position.copy(this.playerPos);
    this.trainerMesh.root.rotation.y = this.trainerYaw;
    this.scene.add(this.trainerMesh.root);

    // Pooled debris ring buffer
    const debrisCount = 160;
    const debrisGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const debrisMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.12,
    });
    this.debrisMesh = new THREE.InstancedMesh(debrisGeo, debrisMat, debrisCount);
    this.debrisMesh.frustumCulled = false;
    this.scene.add(this.debrisMesh);
    for (let i = 0; i < debrisCount; i++) {
      this.debrisPool.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        scale: 0,
        color: new THREE.Color(0xffffff),
      });
      _dummy.scale.setScalar(0);
      _dummy.updateMatrix();
      this.debrisMesh.setMatrixAt(i, _dummy.matrix);
    }

    // Projectile pool
    const projGeo = new THREE.SphereGeometry(0.32, 12, 10);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: new THREE.Color(0xfacc15),
        emissiveIntensity: 1.4,
        roughness: 0.2,
      });
      const mesh = new THREE.Mesh(projGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        fromPartner: true,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        radius: 0.45,
        damage: 20,
        propDamage: 20,
        moveName: 'Strike',
        moveType: 'Normal',
        colorHex: 0xfacc15,
        mesh,
      });
    }

    // AoE Ring shockwave pool
    const aoeGeo = new THREE.TorusGeometry(1, 0.08, 8, 36);
    aoeGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(aoeGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.aoeRings.push({ active: false, life: 0, maxLife: 0.42, maxRadius: 9, mesh });
    }

    // Beam laser pool
    const beamGeo = new THREE.CylinderGeometry(0.24, 0.34, 1, 10);
    beamGeo.translate(0, 0.5, 0);
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(beamGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.beams.push({ active: false, life: 0, maxLife: 0.32, mesh });
    }

    // Pokeball flight pool
    for (let i = 0; i < 6; i++) {
      const mesh = buildPokeballMesh('poke');
      mesh.visible = false;
      this.scene.add(mesh);
      this.pokeballs.push({
        active: false,
        ballType: 'poke',
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        mesh,
        phase: 'flight',
        targetWild: null,
        wobbleTimer: 0,
        wobbleCount: 0,
        maxWobbles: 2,
        willCatch: false,
      });
    }

    // Populate destructible props & initial wild Gen 1-8 Pokemon
    this.populateDestructibles();
    this.populateInitialWilds();
    this.resetRunState(this.starterId, 'title');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    this.bindEvents();

    this.lastTime = performance.now();
    this.tick();
  }

  private buildPokemonCenters(): void {
    for (const cfg of LUMIOSE_POKE_CENTERS) {
      const built = buildPokemonCenterMesh();
      const y = groundHeightAt(cfg.x, cfg.z);
      built.root.position.set(cfg.x, y, cfg.z);
      built.root.rotation.y = cfg.yaw;
      this.overworldGroup.add(built.root);

      const badge = createFloatingBadgeSprite({
        topLabel: 'POKÉMON CENTER',
        mainLabel: cfg.name.replace(' Pokémon Center', ''),
        accentHex: '#34d399',
        badgeText: '[B] Enter',
      });
      badge.sprite.position.set(0, 7.4, 0);
      badge.sprite.scale.set(4.1, 1.28, 1);
      built.root.add(badge.sprite);

      const padOffset = new THREE.Vector3(0, 0, 10.6).applyAxisAngle(_up, cfg.yaw);
      this.pokeCenters.push({
        id: cfg.id,
        name: cfg.name,
        yaw: cfg.yaw,
        pos: new THREE.Vector3(cfg.x, y, cfg.z),
        padPos: new THREE.Vector3(cfg.x + padOffset.x, y, cfg.z + padOffset.z),
        healPadRing: built.healPadRing,
      });
      this.buildingColliders.push({ x: cfg.x, z: cfg.z, radius: 5.0 });
    }
  }

  private buildGyms(): void {
    for (const def of LUMIOSE_GYMS) {
      const built = buildGymArenaMesh(def.colorHex);
      const y = groundHeightAt(def.position.x, def.position.z);
      built.root.position.set(def.position.x, y, def.position.z);
      const yawToCenter = Math.atan2(-def.position.x, -def.position.z);
      built.root.rotation.y = yawToCenter;
      this.overworldGroup.add(built.root);

      const hexStr = `#${def.colorHex.toString(16).padStart(6, '0')}`;
      const badge = createFloatingBadgeSprite({
        topLabel: `GYM · ${def.specialty.toUpperCase()}`,
        mainLabel: def.name,
        accentHex: hexStr,
        badgeText: '[B] Enter',
      });
      badge.sprite.position.set(0, 14.5, 0);
      badge.sprite.scale.set(5.4, 1.65, 1);
      built.root.add(badge.sprite);

      const entryOffset = new THREE.Vector3(0, 0, 14.2).applyAxisAngle(_up, yawToCenter);
      this.gymInstances.push({
        def,
        yaw: yawToCenter,
        pos: new THREE.Vector3(def.position.x, y, def.position.z),
        entryPos: new THREE.Vector3(
          def.position.x + entryOffset.x,
          groundHeightAt(def.position.x + entryOffset.x, def.position.z + entryOffset.z),
          def.position.z + entryOffset.z,
        ),
        battleRing: built.battleRing,
        badgeSprite: badge.sprite,
        badgeCanvas: badge.canvas,
        badgeTexture: badge.texture,
      });
      this.buildingColliders.push({ x: def.position.x, z: def.position.z, radius: 8.6 });
      this.gymStages.set(def.id, -1);
    }
  }

  private buildHouses(): void {
    for (const def of LUMIOSE_HOUSES) {
      const built = buildHouseMesh(def.accentHex);
      const y = groundHeightAt(def.position.x, def.position.z);
      built.root.position.set(def.position.x, y, def.position.z);
      built.root.rotation.y = def.position.yaw;
      this.overworldGroup.add(built.root);

      const badge = createFloatingBadgeSprite({
        topLabel: `FOR SALE · ₽ ${def.price.toLocaleString()}`,
        mainLabel: def.name,
        accentHex: '#f59e0b',
        badgeText: '[B] Buy',
      });
      badge.sprite.position.set(0, 9.6, 0);
      badge.sprite.scale.set(4.5, 1.38, 1);
      built.root.add(badge.sprite);

      const porchOffset = new THREE.Vector3(0, 0, 10.8).applyAxisAngle(_up, def.position.yaw);
      this.houseInstances.push({
        def,
        pos: new THREE.Vector3(def.position.x, y, def.position.z),
        porchPos: new THREE.Vector3(
          def.position.x + porchOffset.x,
          groundHeightAt(def.position.x + porchOffset.x, def.position.z + porchOffset.z),
          def.position.z + porchOffset.z,
        ),
        windowMat: built.windowMat,
        signMat: built.signMat,
        porchPadMat: built.porchPadMat,
        badgeSprite: badge.sprite,
        badgeCanvas: badge.canvas,
        badgeTexture: badge.texture,
      });
      this.buildingColliders.push({ x: def.position.x, z: def.position.z, radius: 5.2 });
    }
  }

  private refreshHouseSigns(): void {
    for (const h of this.houseInstances) {
      const owned = this.ownedHouseIds.has(h.def.id);
      h.windowMat.emissive.setHex(owned ? 0xfef08a : 0x0f172a);
      h.windowMat.emissiveIntensity = owned ? 0.85 : 0.2;
      h.signMat.color.setHex(owned ? 0x10b981 : 0xf59e0b);
      h.signMat.emissive.setHex(owned ? 0x059669 : 0xd97706);
      h.porchPadMat.color.setHex(owned ? 0x34d399 : 0xf59e0b);
      h.porchPadMat.emissive.setHex(owned ? 0x10b981 : 0xd97706);

      drawBadgeCanvas(h.badgeCanvas, {
        topLabel: owned ? 'YOUR LUMIOSE HOME' : `FOR SALE · ₽ ${h.def.price.toLocaleString()}`,
        mainLabel: h.def.name,
        accentHex: owned ? '#34d399' : '#f59e0b',
        badgeText: owned ? '[B] Enter' : '[B] Buy',
      });
      h.badgeTexture.needsUpdate = true;
    }
  }

  private refreshGymSigns(): void {
    for (const g of this.gymInstances) {
      const cleared = this.clearedGyms.has(g.def.id);
      const battling = this.activeGymId === g.def.id;
      const hexStr = `#${g.def.colorHex.toString(16).padStart(6, '0')}`;
      drawBadgeCanvas(g.badgeCanvas, {
        topLabel: `GYM · ${g.def.specialty.toUpperCase()}`,
        mainLabel: `${g.def.name} (${g.def.leaderName})`,
        accentHex: cleared ? '#34d399' : hexStr,
        badgeText: cleared ? 'CLEARED' : battling ? 'IN BATTLE' : '[B] Enter',
      });
      g.badgeTexture.needsUpdate = true;
    }
  }

  private buildLandscape(): void {
    const size = WORLD_RADIUS * 2.4;
    const segs = 196;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const posAttr = geo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);

    const cPlazaStone = new THREE.Color(0xaab2bf);
    const cAvenue = new THREE.Color(0x8c94a3);
    const cCobble = new THREE.Color(0x707887);
    const cVerdant = new THREE.Color(0x4b9944);
    const cMeadow = new THREE.Color(0x69ab43);
    const cQuarry = new THREE.Color(0x966041);
    const cQuarryRock = new THREE.Color(0x6e7b8a);
    const cCanalQuay = new THREE.Color(0xcab688);
    const cShadowAlley = new THREE.Color(0x475569);
    const cHighlands = new THREE.Color(0x67758a);

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const y = groundHeightAt(x, z);
      posAttr.setY(i, y);

      const biome = biomeAt(x, z);
      const plazaDist = Math.hypot(x, z + 12);
      const ringDist = Math.hypot(x, z + 8);
      const onBoulevard =
        Math.abs(x) < 10 ||
        Math.abs(z + 12) < 9 ||
        Math.abs(ringDist - 54) < 5.5 ||
        Math.abs(ringDist - 118) < 6.0 ||
        Math.abs(ringDist - 196) < 6.5;

      if (biome === 'wild_zone_verdant') {
        _color.copy(cVerdant);
      } else if (biome === 'wild_zone_meadow') {
        _color.copy(cMeadow);
      } else if (biome === 'wild_zone_quarry') {
        _color.copy(cQuarry).lerp(cQuarryRock, Math.min(1, Math.max(0, y / 6)));
      } else if (biome === 'wild_zone_canal') {
        _color.copy(y < 0.2 ? cCanalQuay : cAvenue);
      } else if (biome === 'wild_zone_shadow') {
        _color.copy(cShadowAlley);
      } else if (biome === 'wild_zone_highlands') {
        _color.copy(cHighlands).lerp(cQuarryRock, Math.min(1, Math.max(0, y / 7)));
      } else {
        _color.copy(plazaDist < 26 ? cPlazaStone : onBoulevard ? cAvenue : cCobble);
      }

      const shade = 0.92 + Math.sin(x * 0.14) * Math.cos(z * 0.14) * 0.08;
      colors[i * 3] = _color.r * shade;
      colors[i * 3 + 1] = _color.g * shade;
      colors[i * 3 + 2] = _color.b * shade;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: getCobbleTexture(),
      roughness: 0.86,
      metalness: 0.05,
      bumpMap: getCobbleBumpTexture(),
      bumpScale: 0.055,
    });
    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.receiveShadow = true;
    this.overworldGroup.add(terrainMesh);

    // Grand Centrico Plaza Stone Emblem Ring, Z-A Circular Mosaic Medallions & Avenue Sidewalk Curbs
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72, metalness: 0.1 });
    const innerRingCurb = new THREE.Mesh(new THREE.RingGeometry(24.5, 26.2, 48), curbMat);
    innerRingCurb.rotation.x = -Math.PI / 2;
    innerRingCurb.position.set(0, groundHeightAt(0, -12) + 0.05, -12);
    const midBoulevardLine = new THREE.Mesh(new THREE.RingGeometry(53.4, 54.6, 72), curbMat);
    midBoulevardLine.rotation.x = -Math.PI / 2;
    midBoulevardLine.position.set(0, 0.08, -8);
    const outerBoulevardLine = new THREE.Mesh(new THREE.RingGeometry(117.2, 118.8, 96), curbMat);
    outerBoulevardLine.rotation.x = -Math.PI / 2;
    outerBoulevardLine.position.set(0, 0.08, -8);
    const grandBoulevardLine = new THREE.Mesh(new THREE.RingGeometry(195.2, 196.8, 108), curbMat);
    grandBoulevardLine.rotation.x = -Math.PI / 2;
    grandBoulevardLine.position.set(0, 0.08, -8);
    this.overworldGroup.add(innerRingCurb, midBoulevardLine, outerBoulevardLine, grandBoulevardLine);

    // Circular Lumiose Stone Mosaic Inlays along South Avenue & Centrico Plaza
    const mosaicRimMat = new THREE.MeshStandardMaterial({ color: 0xb6ab96, roughness: 0.76 });
    const mosaicDarkMat = new THREE.MeshStandardMaterial({ color: 0x646e7d, roughness: 0.78 });
    for (const mz of [24, -12]) {
      const mOuter = new THREE.Mesh(new THREE.RingGeometry(5.6, 6.2, 32), mosaicDarkMat);
      mOuter.rotation.x = -Math.PI / 2;
      mOuter.position.set(0, groundHeightAt(0, mz) + 0.04, mz);
      const mInner = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.0, 24), mosaicRimMat);
      mInner.rotation.x = -Math.PI / 2;
      mInner.position.set(0, groundHeightAt(0, mz) + 0.045, mz);
      this.overworldGroup.add(mOuter, mInner);
      for (let s = 0; s < 4; s++) {
        const satAngle = (s * Math.PI) / 2 + Math.PI / 4;
        const sub = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.45, 20), mosaicDarkMat);
        sub.rotation.x = -Math.PI / 2;
        sub.position.set(
          Math.cos(satAngle) * 4.25,
          groundHeightAt(0, mz) + 0.045,
          mz + Math.sin(satAngle) * 4.25,
        );
        this.overworldGroup.add(sub);
      }
    }

    // Seine Canal Water Plane + Twin Arched Canal Bridges (Wild Zone 3: -120, -90)
    const waterGeo = new THREE.CircleGeometry(34, 40);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.12,
      metalness: 0.4,
      transparent: true,
      opacity: 0.82,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.set(-120, WATER_LEVEL, -90);
    this.overworldGroup.add(water);

    const bridgeMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.7,
      bumpMap: getStoneBumpTexture(),
      bumpScale: 0.04,
    });
    for (let b = 0; b < 2; b++) {
      const bridge = new THREE.Group();
      const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.52, 26), bridgeMat);
      deck.position.y = 0.22;
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.35, 26), curbMat);
      railL.position.set(-2.45, 0.96, 0);
      const railR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.35, 26), curbMat);
      railR.position.set(2.45, 0.96, 0);
      bridge.add(deck, railL, railR);
      for (let bz = -12; bz <= 12; bz += 4) {
        for (const bx of [-2.45, 2.45]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.05, 8), curbMat);
          post.position.set(bx, 0.72, bz);
          bridge.add(post);
        }
      }
      bridge.position.set(-120, WATER_LEVEL + 0.85, -90);
      bridge.rotation.y = b === 0 ? 0.35 : Math.PI / 2 + 0.35;
      this.overworldGroup.add(bridge);
    }

    // Holographic Wild Zone Barrier Rings
    for (const wz of LUMIOSE_WILD_ZONES) {
      const ring = buildWildZoneRing(wz.radius, wz.ringColor);
      ring.position.set(wz.center.x, groundHeightAt(wz.center.x, wz.center.z), wz.center.z);
      this.overworldGroup.add(ring);
      this.wildZoneRings.push(ring);
    }

    // Lumiose Parisian Haussmann Townhouses with 3D Cornices, Balcony Ledges & Roof Dormers
    const bldgCapacity = 115;
    const facadeGeo = new THREE.BoxGeometry(10.6, 13.5, 10.6);
    facadeGeo.translate(0, 6.75, 0);
    const facadeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: getFacadeTexture(),
      bumpMap: getFacadeBumpTexture(),
      bumpScale: 0.045,
      roughness: 0.74,
      metalness: 0.08,
    });
    const roofsGeo = new THREE.CylinderGeometry(4.4, 7.8, 3.7, 4);
    roofsGeo.rotateY(Math.PI / 4);
    roofsGeo.translate(0, 15.35, 0);
    const roofsMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: getRoofTileTexture(),
      roughness: 0.58,
      metalness: 0.24,
    });

    // Architectural 3D stone trim (ground plinth + mid cornices + overhanging eave + protruding shop awning)
    const plinthTrim = new THREE.BoxGeometry(11.1, 0.8, 11.1);
    plinthTrim.translate(0, 0.4, 0);
    const midTrim1 = new THREE.BoxGeometry(11.0, 0.26, 11.0);
    midTrim1.translate(0, 3.55, 0);
    const midTrim2 = new THREE.BoxGeometry(11.0, 0.24, 11.0);
    midTrim2.translate(0, 9.8, 0);
    const eaveTrim = new THREE.BoxGeometry(11.4, 0.38, 11.4);
    eaveTrim.translate(0, 13.45, 0);
    const chimneyPiece = new THREE.BoxGeometry(1.1, 2.2, 1.1);
    chimneyPiece.translate(2.2, 17.2, 1.8);
    const trimGeo = mergeGeometries([plinthTrim, midTrim1, midTrim2, eaveTrim, chimneyPiece]) ?? eaveTrim;
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xd9cebb,
      roughness: 0.76,
      bumpMap: getStoneBumpTexture(),
      bumpScale: 0.03,
    });

    // 3D Gable Dormer + Striped Awning Accent
    const awningF = new THREE.BoxGeometry(9.6, 0.26, 1.15);
    awningF.rotateX(0.22);
    awningF.translate(0, 3.05, 5.65);
    const dormerBody = new THREE.BoxGeometry(2.1, 1.5, 1.4);
    dormerBody.translate(0, 14.8, 4.95);
    const dormerRoof = new THREE.ConeGeometry(1.65, 0.95, 4);
    dormerRoof.rotateY(Math.PI / 4);
    dormerRoof.translate(0, 15.95, 4.95);
    const accentGeo = mergeGeometries([awningF, dormerBody, dormerRoof]) ?? awningF;
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.52 });

    const facades = new THREE.InstancedMesh(facadeGeo, facadeMat, bldgCapacity);
    const roofs = new THREE.InstancedMesh(roofsGeo, roofsMat, bldgCapacity);
    const trims = new THREE.InstancedMesh(trimGeo, trimMat, bldgCapacity);
    const accents = new THREE.InstancedMesh(accentGeo, accentMat, bldgCapacity);
    facades.castShadow = !this.isSoftwareGl;
    facades.receiveShadow = true;
    roofs.castShadow = !this.isSoftwareGl;

    const cWallTints = [new THREE.Color(0xffffff), new THREE.Color(0xf7efe0), new THREE.Color(0xeee5d5)];
    const cRoofTint1 = new THREE.Color(0xffffff);
    const cRoofTint2 = new THREE.Color(0xdbeafe);
    const cAwningPalette = [
      new THREE.Color(0x0f766e),
      new THREE.Color(0x991b1b),
      new THREE.Color(0x1e3a8a),
      new THREE.Color(0x854d0e),
    ];
    const ringConfigs = [
      { radius: 38, candidates: 34 },
      { radius: 86, candidates: 48 },
      { radius: 146, candidates: 60 },
      { radius: 224, candidates: 64 },
    ];
    let bldgCount = 0;

    for (let ringIdx = 0; ringIdx < ringConfigs.length && bldgCount < bldgCapacity; ringIdx++) {
      const { radius: baseRadius, candidates } = ringConfigs[ringIdx];
      for (let i = 0; i < candidates && bldgCount < bldgCapacity; i++) {
        const ang = (i / candidates) * Math.PI * 2 + ringIdx * 0.12;
        const bx = Math.cos(ang) * baseRadius;
        const bz = Math.sin(ang) * baseRadius - 8;

        if (Math.abs(bx) < 16.5 || Math.abs(bz + 12) < 15.5) continue;
        const rDist = Math.hypot(bx, bz + 8);
        if (Math.abs(rDist - 54) < 10.5 || Math.abs(rDist - 118) < 10.5 || Math.abs(rDist - 196) < 11.5) continue;
        if (Math.hypot(bx, bz + 12) < 25) continue;
        if (Math.hypot(bx - SPAWN_POS.x, bz - SPAWN_POS.z) < 18) continue;

        let blocked = false;
        for (const wz of LUMIOSE_WILD_ZONES) {
          if (Math.hypot(bx - wz.center.x, bz - wz.center.z) < wz.radius + 9) {
            blocked = true;
            break;
          }
        }
        for (const pc of LUMIOSE_POKE_CENTERS) {
          if (Math.hypot(bx - pc.x, bz - pc.z) < 16) {
            blocked = true;
            break;
          }
        }
        for (const gym of LUMIOSE_GYMS) {
          if (Math.hypot(bx - gym.position.x, bz - gym.position.z) < 22) {
            blocked = true;
            break;
          }
        }
        for (const h of LUMIOSE_HOUSES) {
          if (Math.hypot(bx - h.position.x, bz - h.position.z) < 17) {
            blocked = true;
            break;
          }
        }
        for (const col of this.buildingColliders) {
          if (Math.hypot(bx - col.x, bz - col.z) < 16) {
            blocked = true;
            break;
          }
        }
        if (blocked) continue;

        const by = groundHeightAt(bx, bz);
        const heightScale = 0.85 + ((bldgCount * 31) % 10) * 0.055;
        const yawAngle = Math.atan2(-bx, -bz - 12);
        _dummy.position.set(bx, by - 0.35, bz);
        _dummy.rotation.set(0, yawAngle, 0);
        _dummy.scale.set(1, heightScale, 1);
        _dummy.updateMatrix();
        facades.setMatrixAt(bldgCount, _dummy.matrix);
        facades.setColorAt(bldgCount, cWallTints[bldgCount % cWallTints.length]);
        roofs.setMatrixAt(bldgCount, _dummy.matrix);
        roofs.setColorAt(bldgCount, bldgCount % 2 === 0 ? cRoofTint1 : cRoofTint2);
        trims.setMatrixAt(bldgCount, _dummy.matrix);
        accents.setMatrixAt(bldgCount, _dummy.matrix);
        accents.setColorAt(bldgCount, cAwningPalette[bldgCount % cAwningPalette.length]);

        this.buildingColliders.push({ x: bx, z: bz, radius: 7.0 });
        bldgCount++;
      }
    }
    facades.count = bldgCount;
    roofs.count = bldgCount;
    trims.count = bldgCount;
    accents.count = bldgCount;
    facades.instanceMatrix.needsUpdate = true;
    roofs.instanceMatrix.needsUpdate = true;
    trims.instanceMatrix.needsUpdate = true;
    accents.instanceMatrix.needsUpdate = true;
    if (facades.instanceColor) facades.instanceColor.needsUpdate = true;
    if (roofs.instanceColor) roofs.instanceColor.needsUpdate = true;
    if (accents.instanceColor) accents.instanceColor.needsUpdate = true;
    facades.computeBoundingSphere();
    roofs.computeBoundingSphere();
    trims.computeBoundingSphere();
    accents.computeBoundingSphere();
    this.overworldGroup.add(facades, roofs, trims, accents);

    // Sculpted Parisian Swan-Neck Wrought-Iron Streetlamps
    const lampSpots: Array<{ x: number; z: number }> = [];
    for (let d = -210; d <= 200; d += 26) {
      if (Math.abs(d + 12) > 18) {
        lampSpots.push({ x: -10.2, z: d }, { x: 10.2, z: d });
      }
      if (Math.abs(d) > 18) {
        lampSpots.push({ x: d, z: -21.5 }, { x: d, z: -2.5 });
      }
    }
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      lampSpots.push({ x: Math.cos(a) * 48, z: Math.sin(a) * 48 - 8 });
      lampSpots.push({ x: Math.cos(a) * 112, z: Math.sin(a) * 112 - 8 });
    }
    const lampPts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.32, 0),
      new THREE.Vector2(0.28, 0.25),
      new THREE.Vector2(0.18, 0.72),
      new THREE.Vector2(0.22, 0.84),
      new THREE.Vector2(0.12, 1.05),
      new THREE.Vector2(0.085, 4.1),
      new THREE.Vector2(0.14, 4.2),
      new THREE.Vector2(0.08, 4.3),
    ];
    const lampBaseShaft = new THREE.LatheGeometry(lampPts, 12);
    const swanCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 4.2, 0),
      new THREE.Vector3(0, 4.75, 0.16),
      new THREE.Vector3(0, 4.88, 0.56),
      new THREE.Vector3(0, 4.65, 0.74),
    ]);
    const swanArm = new THREE.TubeGeometry(swanCurve, 12, 0.055, 8, false);
    const lanternCap = new THREE.ConeGeometry(0.3, 0.24, 6);
    lanternCap.translate(0, 4.62, 0.74);
    const lampPostGeo = mergeGeometries([lampBaseShaft, swanArm, lanternCap]) ?? lampBaseShaft;
    const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.75 });
    const lampBulbGeo = new THREE.CylinderGeometry(0.19, 0.13, 0.34, 6);
    lampBulbGeo.translate(0, 4.35, 0.74);
    const lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 1.35,
      roughness: 0.15,
    });
    const lampPosts = new THREE.InstancedMesh(lampPostGeo, lampPostMat, lampSpots.length);
    const lampBulbs = new THREE.InstancedMesh(lampBulbGeo, lampBulbMat, lampSpots.length);
    let lampCount = 0;
    for (const lp of lampSpots) {
      if (Math.hypot(lp.x - SPAWN_POS.x, lp.z - SPAWN_POS.z) < 12) continue;
      if (Math.abs(lp.x) < 9.2 || Math.abs(lp.z + 12) < 9.2) continue;
      let ok = true;
      for (const col of this.buildingColliders) {
        if (Math.hypot(lp.x - col.x, lp.z - col.z) < col.radius + 1.5) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      const ly = groundHeightAt(lp.x, lp.z);
      const faceYaw = Math.abs(lp.x) < 15 ? (lp.x < 0 ? Math.PI / 2 : -Math.PI / 2) : Math.atan2(-lp.x, -lp.z - 8);
      _dummy.position.set(lp.x, ly, lp.z);
      _dummy.rotation.set(0, faceYaw, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      lampPosts.setMatrixAt(lampCount, _dummy.matrix);
      lampBulbs.setMatrixAt(lampCount, _dummy.matrix);
      lampCount++;
    }
    lampPosts.count = lampCount;
    lampBulbs.count = lampCount;
    lampPosts.instanceMatrix.needsUpdate = true;
    lampBulbs.instanceMatrix.needsUpdate = true;
    this.overworldGroup.add(lampPosts, lampBulbs);

    // Blooming Boulevard Planters with Molded Stone Curbs & Blossom Clusters
    const planterCap = 56;
    const pBase = new THREE.BoxGeometry(2.3, 0.45, 1.05);
    pBase.translate(0, 0.225, 0);
    const pRim = new THREE.BoxGeometry(2.46, 0.12, 1.2);
    pRim.translate(0, 0.48, 0);
    const planterBoxGeo = mergeGeometries([pBase, pRim]) ?? pBase;
    const planterBoxMat = new THREE.MeshStandardMaterial({
      color: 0xd6d3d1,
      roughness: 0.78,
      bumpMap: getStoneBumpTexture(),
      bumpScale: 0.03,
    });
    const greeneryMounds: THREE.BufferGeometry[] = [];
    for (let g = 0; g < 6; g++) {
      const m = new THREE.SphereGeometry(0.28, 8, 6);
      m.scale(1.15, 0.72, 1.05);
      m.translate(-0.78 + g * 0.31, 0.56, (g % 2 === 0 ? 0.08 : -0.08));
      greeneryMounds.push(m);
    }
    const planterGreeneryGeo = mergeGeometries(greeneryMounds) ?? greeneryMounds[0];
    const planterGreeneryMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });

    const blossomParts: THREE.BufferGeometry[] = [];
    for (let b = 0; b < 9; b++) {
      const fl = new THREE.SphereGeometry(0.115 + (b % 2) * 0.025, 8, 6);
      fl.scale(1.15, 0.82, 1.15);
      fl.translate(-0.8 + b * 0.2, 0.7 + (b % 3) * 0.04, ((b % 3) - 1) * 0.16);
      blossomParts.push(fl);
    }
    const flowerGeo = mergeGeometries(blossomParts) ?? blossomParts[0];
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68 });
    const planterBoxes = new THREE.InstancedMesh(planterBoxGeo, planterBoxMat, planterCap);
    const planterGreenery = new THREE.InstancedMesh(planterGreeneryGeo, planterGreeneryMat, planterCap);
    const planterFlowers = new THREE.InstancedMesh(flowerGeo, flowerMat, planterCap);
    const flowerPalette = [new THREE.Color(0xf43f5e), new THREE.Color(0xfacc15), new THREE.Color(0xec4899), new THREE.Color(0x38bdf8)];
    let planterCount = 0;
    for (let i = 0; i < 72 && planterCount < planterCap; i++) {
      const ang = (i / 72) * Math.PI * 2;
      const rad = i % 2 === 0 ? 27.5 : 49.5;
      const px = Math.cos(ang) * rad;
      const pz = Math.sin(ang) * rad - 10;
      if (Math.abs(px) < 11.5 || Math.abs(pz + 12) < 10.5) continue;
      let blocked = false;
      for (const col of this.buildingColliders) {
        if (Math.hypot(px - col.x, pz - col.z) < col.radius + 1.8) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      const py = groundHeightAt(px, pz);
      _dummy.position.set(px, py, pz);
      _dummy.rotation.set(0, -ang, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      planterBoxes.setMatrixAt(planterCount, _dummy.matrix);
      planterGreenery.setMatrixAt(planterCount, _dummy.matrix);
      planterFlowers.setMatrixAt(planterCount, _dummy.matrix);
      planterFlowers.setColorAt(planterCount, flowerPalette[planterCount % flowerPalette.length]);
      planterCount++;
    }
    planterBoxes.count = planterCount;
    planterGreenery.count = planterCount;
    planterFlowers.count = planterCount;
    planterBoxes.instanceMatrix.needsUpdate = true;
    planterGreenery.instanceMatrix.needsUpdate = true;
    planterFlowers.instanceMatrix.needsUpdate = true;
    if (planterFlowers.instanceColor) planterFlowers.instanceColor.needsUpdate = true;
    this.overworldGroup.add(planterBoxes, planterGreenery, planterFlowers);

    // Lush Multi-Tier Boulevard & Wild Zone Organic Trees
    const treeCount = 210;
    const { trunkGeo, crownGeo } = createOrganicTreeGeometry();
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x6b4423,
      roughness: 0.9,
      bumpMap: getStoneBumpTexture(),
      bumpScale: 0.04,
    });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    trunks.castShadow = !this.isSoftwareGl;

    const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
    crowns.castShadow = !this.isSoftwareGl;

    const cLeaves = [
      new THREE.Color(0x2d6a3e),
      new THREE.Color(0x3a8246),
      new THREE.Color(0x4c964e),
      new THREE.Color(0x6e8c32),
    ];

    let placed = 0;
    for (let i = 0; i < 640 && placed < treeCount; i++) {
      const ang = i * 2.39996;
      const rad = 20 + ((i * 31.3) % (PLAYABLE_RADIUS - 24));
      const tx = Math.cos(ang) * rad;
      const tz = Math.sin(ang) * rad;

      if (Math.abs(tx) < 13 || Math.abs(tz + 12) < 12) continue;
      if (Math.hypot(tx, tz + 12) < 25) continue;
      const ty = groundHeightAt(tx, tz);
      if (ty < WATER_LEVEL + 0.6) continue;
      const b = biomeAt(tx, tz);
      if (b === 'wild_zone_quarry' || b === 'wild_zone_shadow') continue;

      let blocked = false;
      for (const col of this.buildingColliders) {
        if (Math.hypot(tx - col.x, tz - col.z) < col.radius + 3.2) {
          blocked = true;
          break;
        }
      }
      for (const pc of LUMIOSE_POKE_CENTERS) {
        if (Math.hypot(tx - pc.x, tz - pc.z) < 11) {
          blocked = true;
          break;
        }
      }
      for (const gym of LUMIOSE_GYMS) {
        if (Math.hypot(tx - gym.position.x, tz - gym.position.z) < 15.5) {
          blocked = true;
          break;
        }
      }
      for (const h of LUMIOSE_HOUSES) {
        if (Math.hypot(tx - h.position.x, tz - h.position.z) < 13.5) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;

      const scale = 0.82 + ((i * 37) % 100) / 190;
      _dummy.position.set(tx, ty - 0.1, tz);
      _dummy.rotation.set(0, ang, 0);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      trunks.setMatrixAt(placed, _dummy.matrix);
      crowns.setMatrixAt(placed, _dummy.matrix);
      crowns.setColorAt(placed, cLeaves[placed % cLeaves.length]);
      placed++;
    }
    trunks.count = placed;
    crowns.count = placed;
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    this.overworldGroup.add(trunks, crowns);

    // Wild Zone Grass Blades & Meadow Wildflower Clusters
    const tuftCap = 560;
    const b1 = new THREE.ConeGeometry(0.14, 0.78, 4);
    b1.rotateZ(0.24);
    b1.translate(-0.14, 0.36, 0);
    const b2 = new THREE.ConeGeometry(0.14, 0.88, 4);
    b2.rotateZ(-0.22);
    b2.translate(0.14, 0.4, 0.08);
    const b3 = new THREE.ConeGeometry(0.15, 0.72, 4);
    b3.rotateX(0.22);
    b3.translate(0, 0.34, -0.14);
    const tuftGeo = mergeGeometries([b1, b2, b3]) ?? b1;
    const tuftMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
    const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCap);
    const tuftPalette = [new THREE.Color(0x4ade80), new THREE.Color(0x84cc16), new THREE.Color(0xfacc15), new THREE.Color(0xf472b6)];
    let tuftCount = 0;
    for (let i = 0; i < 950 && tuftCount < tuftCap; i++) {
      const ang = i * 2.39996 + 0.5;
      const rad = 26 + ((i * 31.7) % (PLAYABLE_RADIUS - 28));
      const gx = Math.cos(ang) * rad;
      const gz = Math.sin(ang) * rad;
      const b = biomeAt(gx, gz);
      if (b !== 'wild_zone_verdant' && b !== 'wild_zone_meadow' && b !== 'wild_zone_canal') continue;
      const gy = groundHeightAt(gx, gz);
      if (gy < WATER_LEVEL + 0.4) continue;
      _dummy.position.set(gx, gy - 0.05, gz);
      _dummy.rotation.set(0, ang, 0);
      _dummy.scale.setScalar(0.8 + (i % 5) * 0.14);
      _dummy.updateMatrix();
      tufts.setMatrixAt(tuftCount, _dummy.matrix);
      tufts.setColorAt(tuftCount, i % 6 === 0 ? tuftPalette[2 + (i % 2)] : tuftPalette[i % 2]);
      tuftCount++;
    }
    tufts.count = tuftCount;
    tufts.instanceMatrix.needsUpdate = true;
    if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
    this.overworldGroup.add(tufts);

    // Sculpted Organic Boulevard Hedges in Limestone Planter Curbs + Slatted Park Benches
    const hedgeCap = 44;
    const hCurb = new THREE.BoxGeometry(5.3, 0.38, 1.32);
    hCurb.translate(0, 0.19, 0);
    const hedgeCurbGeo = hCurb;
    const hedgePuffs: THREE.BufferGeometry[] = [];
    for (let hp = -1.8; hp <= 1.81; hp += 0.9) {
      const puff = new THREE.SphereGeometry(0.68, 10, 8);
      puff.scale(1.05, 0.95, 0.88);
      puff.translate(hp, 0.72 + (Math.abs(hp) < 0.5 ? 0.06 : 0), 0);
      hedgePuffs.push(puff);
    }
    const hedgeFoliageGeo = mergeGeometries(hedgePuffs) ?? hedgePuffs[0];
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2d6a3e, roughness: 0.86 });
    const hedgeCurbs = new THREE.InstancedMesh(hedgeCurbGeo, planterBoxMat, hedgeCap);
    const hedges = new THREE.InstancedMesh(hedgeFoliageGeo, hedgeMat, hedgeCap);
    let hedgeCount = 0;
    for (let d = -84; d <= 52 && hedgeCount < hedgeCap; d += 18) {
      if (Math.abs(d + 12) < 16) continue;
      for (const hx of [-11.8, 11.8]) {
        if (hedgeCount >= hedgeCap) break;
        if (Math.hypot(hx - SPAWN_POS.x, d - SPAWN_POS.z) < 11) continue;
        const hy = groundHeightAt(hx, d);
        _dummy.position.set(hx, hy, d);
        _dummy.rotation.set(0, Math.PI / 2, 0);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        hedgeCurbs.setMatrixAt(hedgeCount, _dummy.matrix);
        hedges.setMatrixAt(hedgeCount, _dummy.matrix);
        hedgeCount++;
      }
    }
    hedgeCurbs.count = hedgeCount;
    hedges.count = hedgeCount;
    hedgeCurbs.instanceMatrix.needsUpdate = true;
    hedges.instanceMatrix.needsUpdate = true;
    this.overworldGroup.add(hedgeCurbs, hedges);

    const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: getWoodGrainTexture(), roughness: 0.76 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.72 });
    const slatS1 = new THREE.BoxGeometry(2.2, 0.07, 0.24);
    slatS1.translate(0, 0.46, 0.16);
    const slatS2 = new THREE.BoxGeometry(2.2, 0.07, 0.24);
    slatS2.translate(0, 0.46, -0.12);
    const slatB1 = new THREE.BoxGeometry(2.2, 0.16, 0.07);
    slatB1.rotateX(-0.16);
    slatB1.translate(0, 0.74, -0.25);
    const slatB2 = new THREE.BoxGeometry(2.2, 0.16, 0.07);
    slatB2.rotateX(-0.16);
    slatB2.translate(0, 0.94, -0.29);
    const benchWoodGeo = mergeGeometries([slatS1, slatS2, slatB1, slatB2]) ?? slatS1;

    const armL = new THREE.BoxGeometry(0.08, 0.56, 0.62);
    armL.translate(-1.04, 0.34, 0);
    const armR = new THREE.BoxGeometry(0.08, 0.56, 0.62);
    armR.translate(1.04, 0.34, 0);
    const benchIronGeo = mergeGeometries([armL, armR]) ?? armL;
    const benchWoods = new THREE.InstancedMesh(benchWoodGeo, benchWoodMat, 24);
    const benchIrons = new THREE.InstancedMesh(benchIronGeo, ironMat, 24);
    let benchCount = 0;
    for (let d = -56; d <= 36 && benchCount < 24; d += 22) {
      if (Math.abs(d + 12) < 15) continue;
      for (const bx of [-10.4, 10.4]) {
        if (benchCount >= 24) break;
        const by = groundHeightAt(bx, d);
        _dummy.position.set(bx, by, d);
        _dummy.rotation.set(0, bx < 0 ? Math.PI / 2 : -Math.PI / 2, 0);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        benchWoods.setMatrixAt(benchCount, _dummy.matrix);
        benchIrons.setMatrixAt(benchCount, _dummy.matrix);
        benchCount++;
      }
    }
    benchWoods.count = benchCount;
    benchIrons.count = benchCount;
    benchWoods.instanceMatrix.needsUpdate = true;
    benchIrons.instanceMatrix.needsUpdate = true;
    this.overworldGroup.add(benchWoods, benchIrons);

    // Glowing Cyan Z-A Royale Holo-Kiosks along avenues & parks
    const kioskSpots = [
      { x: -11.5, z: 30 },
      { x: 11.5, z: -26 },
      { x: -64, z: 24 },
      { x: 64, z: -28 },
      { x: 14, z: -88 },
    ];
    const kioskBodyMat = new THREE.MeshStandardMaterial({ color: 0x134e4a, roughness: 0.38, metalness: 0.62 });
    const kioskScreenMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: new THREE.Color(0x06b6d4),
      emissiveIntensity: 1.15,
      roughness: 0.15,
    });
    for (const ks of kioskSpots) {
      const ky = groundHeightAt(ks.x, ks.z);
      const kiosk = new THREE.Group();
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, 3.3, 10), kioskBodyMat);
      pillar.position.y = 1.65;
      const screen = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 1.9, 10), kioskScreenMat);
      screen.position.y = 1.95;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.86, 0.38, 10), kioskBodyMat);
      cap.position.y = 3.45;
      kiosk.add(pillar, screen, cap);
      kiosk.position.set(ks.x, ky, ks.z);
      this.overworldGroup.add(kiosk);
    }

    // Quarry Basalt Crags & Distant Perimeter Skyline Towers with Mansard Crowns
    const rockGeo = new THREE.IcosahedronGeometry(5.2, 1);
    const rPos = rockGeo.attributes.position;
    for (let v = 0; v < rPos.count; v++) {
      const vx = rPos.getX(v);
      const vy = rPos.getY(v);
      const vz = rPos.getZ(v);
      const jitter = 0.85 + Math.abs(Math.sin(vx * 0.7 + vy * 1.1 + vz * 0.5)) * 0.3;
      rPos.setXYZ(v, vx * jitter, vy * jitter, vz * jitter);
    }
    rockGeo.computeVertexNormals();
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x525d6b,
      roughness: 0.92,
      metalness: 0.04,
      bumpMap: getStoneBumpTexture(),
      bumpScale: 0.08,
    });
    const cliffCount = 84;
    const cliffs = new THREE.InstancedMesh(rockGeo, rockMat, cliffCount);
    for (let i = 0; i < cliffCount; i++) {
      const ang = (i / cliffCount) * Math.PI * 2;
      const rad = PLAYABLE_RADIUS + 14 + (i % 3) * 8;
      const rx = Math.cos(ang) * rad;
      const rz = Math.sin(ang) * rad;
      const ry = groundHeightAt(rx, rz);
      _dummy.position.set(rx, ry - 1.8, rz);
      _dummy.rotation.set(i * 0.35, ang, i * 0.18);
      _dummy.scale.set(2.8 + (i % 3) * 0.65, 2.8 + (i % 2) * 0.9, 2.8);
      _dummy.updateMatrix();
      cliffs.setMatrixAt(i, _dummy.matrix);
    }
    cliffs.instanceMatrix.needsUpdate = true;
    cliffs.computeBoundingSphere();
    this.overworldGroup.add(cliffs);

    const skylineCount = 52;
    const skylineGeo = new THREE.BoxGeometry(26, 26, 18);
    skylineGeo.translate(0, 13, 0);
    const skylineMat = new THREE.MeshStandardMaterial({
      color: 0xb8c5d6,
      map: getFacadeTexture(),
      roughness: 0.88,
      metalness: 0.1,
    });
    const skylineRoofGeo = new THREE.CylinderGeometry(9.6, 17.5, 6.2, 4);
    skylineRoofGeo.rotateY(Math.PI / 4);
    skylineRoofGeo.translate(0, 29.1, 0);
    const skyline = new THREE.InstancedMesh(skylineGeo, skylineMat, skylineCount);
    const skylineRoofs = new THREE.InstancedMesh(skylineRoofGeo, roofsMat, skylineCount);
    for (let i = 0; i < skylineCount; i++) {
      const ang = (i / skylineCount) * Math.PI * 2 + ((i % 3) - 1) * 0.025;
      const rad = WORLD_RADIUS - 14 + ((i * 19) % 24);
      const sx = Math.cos(ang) * rad;
      const sz = Math.sin(ang) * rad;
      const sy = groundHeightAt(sx, sz);
      _dummy.position.set(sx, sy - 4, sz);
      _dummy.rotation.set(0, ang + Math.PI / 2, 0);
      _dummy.scale.set(0.85 + (i % 4) * 0.22, 0.58 + ((i * 7) % 11) * 0.11, 0.85 + (i % 2) * 0.25);
      _dummy.updateMatrix();
      skyline.setMatrixAt(i, _dummy.matrix);
      skylineRoofs.setMatrixAt(i, _dummy.matrix);
    }
    skyline.instanceMatrix.needsUpdate = true;
    skylineRoofs.instanceMatrix.needsUpdate = true;
    this.overworldGroup.add(skyline, skylineRoofs);
  }

  private populateDestructibles(): void {
    const spots: Array<{ x: number; z: number; kind: DestructibleKind }> = [
      // Centrico Plaza & Avenue approaches
      { x: -7.5, z: 22, kind: 'crystal_boulder' },
      { x: 7.8, z: 20, kind: 'timber_crate' },
      { x: -8.5, z: 6, kind: 'elemental_pod' },
      { x: 9.0, z: -2, kind: 'crystal_boulder' },
      { x: -13, z: -12, kind: 'timber_crate' },
      { x: 14, z: -14, kind: 'crystal_boulder' },
      { x: 0, z: -56, kind: 'timber_crate' },
      { x: -46, z: -4, kind: 'elemental_pod' },
      { x: 46, z: 32, kind: 'crystal_boulder' },
      // Wild Zone 1: Jaune Park (-102, 54)
      { x: -82, z: 42, kind: 'crystal_boulder' },
      { x: -116, z: 62, kind: 'timber_crate' },
      { x: -94, z: 34, kind: 'elemental_pod' },
      { x: -118, z: 44, kind: 'crystal_boulder' },
      // Wild Zone 2: Rouge Quarry (124, -76)
      { x: 102, z: -64, kind: 'crystal_boulder' },
      { x: 132, z: -78, kind: 'elemental_pod' },
      { x: 118, z: -96, kind: 'crystal_boulder' },
      { x: 142, z: -60, kind: 'timber_crate' },
      // Wild Zone 3: Seine Canal (-120, -90)
      { x: -96, z: -74, kind: 'crystal_boulder' },
      { x: -136, z: -102, kind: 'timber_crate' },
      { x: -110, z: -112, kind: 'elemental_pod' },
      { x: -140, z: -78, kind: 'crystal_boulder' },
      // Wild Zone 4: Bleu Alley (112, 96)
      { x: 94, z: 82, kind: 'crystal_boulder' },
      { x: 122, z: 106, kind: 'elemental_pod' },
      { x: 106, z: 118, kind: 'timber_crate' },
      { x: 134, z: 86, kind: 'crystal_boulder' },
      // Wild Zone 5: Lumiose Meadow (158, 8)
      { x: 138, z: 16, kind: 'timber_crate' },
      { x: 166, z: -8, kind: 'crystal_boulder' },
      { x: 174, z: 20, kind: 'elemental_pod' },
      // Wild Zone 6: Cobalt Peak (-16, -186)
      { x: -8, z: -162, kind: 'crystal_boulder' },
      { x: -32, z: -186, kind: 'elemental_pod' },
      { x: 4, z: -198, kind: 'crystal_boulder' },
      { x: -24, z: -210, kind: 'timber_crate' },
      // Outer Ring Boulevards
      { x: 0, z: 118, kind: 'crystal_boulder' },
      { x: -118, z: 0, kind: 'timber_crate' },
      { x: 118, z: -14, kind: 'elemental_pod' },
    ];

    spots.forEach((spot, idx) => {
      const built = buildDestructibleMesh(spot.kind);
      const y = groundHeightAt(spot.x, spot.z);
      built.root.position.set(spot.x, y, spot.z);
      built.root.rotation.y = idx * 0.9;
      this.overworldGroup.add(built.root);

      const label =
        spot.kind === 'crystal_boulder'
          ? 'Mega Crystal Cluster'
          : spot.kind === 'timber_crate'
            ? 'Quasartico Supply Crate'
            : 'Overcharged Holo-Pylon';

      this.destructibles.push({
        uid: `prop-${idx}`,
        kind: spot.kind,
        name: label,
        hp: spot.kind === 'crystal_boulder' ? 70 : spot.kind === 'timber_crate' ? 44 : 32,
        maxHp: spot.kind === 'crystal_boulder' ? 70 : spot.kind === 'timber_crate' ? 44 : 32,
        root: built.root,
        hitMeshes: built.hitMeshes,
        coreMat: built.coreMat,
        pos: new THREE.Vector3(spot.x, y, spot.z),
        shakeTimer: 0,
        respawnTimer: 0,
        alive: true,
      });
    });
  }

  private populateInitialWilds(): void {
    const curatedSpawns: Array<{ id: string; x: number; z: number; level: number; alpha?: boolean }> = [
      // Centrico Plaza & South Avenue starter catches
      { id: 'bulbasaur', x: -6.5, z: 16, level: 4 },
      { id: 'squirtle', x: 7.5, z: 12, level: 4 },
      { id: 'mimikyu', x: -14, z: -4, level: 5 },
      { id: 'gardevoir', x: 14, z: -20, level: 6 },
      { id: 'garchomp', x: 0, z: -56, level: 10, alpha: true },
      // Wild Zone 1: Jaune Park (-102, 54)
      { id: 'greninja', x: -86, z: 46, level: 6 },
      { id: 'umbreon', x: -108, z: 40, level: 6 },
      { id: 'decidueye', x: -96, z: 68, level: 7 },
      { id: 'bulbasaur', x: -120, z: 58, level: 5 },
      { id: 'pikachu', x: -84, z: 62, level: 5 },
      // Wild Zone 2: Rouge Quarry (124, -76)
      { id: 'charizard', x: 112, z: -64, level: 8 },
      { id: 'volcarona', x: 134, z: -72, level: 8 },
      { id: 'tyranitar', x: 122, z: -92, level: 9 },
      { id: 'cinderace', x: 144, z: -62, level: 7 },
      { id: 'lucario', x: 108, z: -84, level: 7 },
      // Wild Zone 3: Seine Canal (-120, -90)
      { id: 'gengar', x: -98, z: -76, level: 7 },
      { id: 'zoroark', x: -138, z: -98, level: 8 },
      { id: 'dragapult', x: -116, z: -112, level: 9 },
      { id: 'squirtle', x: -102, z: -104, level: 6 },
      { id: 'greninja', x: -138, z: -74, level: 7 },
      // Wild Zone 4: Bleu Alley (112, 96)
      { id: 'aegislash', x: 96, z: 88, level: 8 },
      { id: 'metagross', x: 124, z: 102, level: 9 },
      { id: 'scizor', x: 104, z: 116, level: 7 },
      { id: 'corviknight', x: 132, z: 82, level: 8 },
      { id: 'mimikyu', x: 94, z: 108, level: 7 },
      // Wild Zone 5: Lumiose Meadow (158, 8)
      { id: 'gardevoir', x: 144, z: 10, level: 7 },
      { id: 'decidueye', x: 164, z: 22, level: 8 },
      { id: 'pikachu', x: 152, z: -12, level: 6 },
      { id: 'umbreon', x: 174, z: 4, level: 7 },
      // Wild Zone 6: Cobalt Peak (-16, -186)
      { id: 'lucario', x: -8, z: -166, level: 8 },
      { id: 'corviknight', x: -32, z: -180, level: 9 },
      { id: 'tyranitar', x: 4, z: -194, level: 10 },
      { id: 'dragapult', x: -16, z: -206, level: 11, alpha: true },
      { id: 'metagross', x: -34, z: -198, level: 9 },
      // Outer Ring patrols
      { id: 'cinderace', x: -4, z: 118, level: 7 },
      { id: 'scizor', x: 54, z: -96, level: 8 },
    ];

    curatedSpawns.forEach((s, idx) => {
      this.spawnWildPokemon(s.id, s.x, s.z, s.level, Boolean(s.alpha), `wild-${idx}`);
    });
  }

  private spawnWildPokemon(
    speciesId: string,
    x: number,
    z: number,
    level: number,
    isAlpha = false,
    uid?: string,
    opts?: { isGymPokemon?: boolean; gymId?: string; engaged?: boolean; indoor?: boolean },
  ): WildEntity {
    const species = getSpeciesById(speciesId);
    const isGym = Boolean(opts?.isGymPokemon);
    const built = buildPokemonMesh(species, { isAlpha: isAlpha || isGym });
    const y = opts?.indoor ? 0 : groundHeightAt(x, z);
    built.root.position.set(x, y, z);

    const ringGeo = new THREE.RingGeometry(0.95, 1.35, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const telegraphRing = new THREE.Mesh(ringGeo, ringMat);
    telegraphRing.position.y = 0.06;
    built.root.add(telegraphRing);

    const scale = 1 + (level - 1) * 0.12;
    const maxHp = Math.round(species.baseHp * scale * (isAlpha ? 1.75 : isGym ? 1.45 : 1.0));
    const engaged = Boolean(opts?.engaged);

    const badge = createFloatingBadgeSprite({
      topLabel: isGym ? `Lv.${level} · GYM` : isAlpha ? `Lv.${level} · ALPHA` : `Lv.${level}`,
      mainLabel: species.name,
      hpRatio: 1,
      accentHex: engaged ? '#f43f5e' : isGym ? '#facc15' : TYPE_COLORS[species.types[0]],
      badgeText: engaged ? 'BATTLE' : undefined,
    });
    badge.sprite.position.set(0, 2.25 * species.scale * (isAlpha || isGym ? 1.25 : 1), 0);
    built.root.add(badge.sprite);

    if (opts?.indoor) {
      this.interiorGroup.add(built.root);
    } else {
      this.overworldGroup.add(built.root);
    }

    const entity: WildEntity = {
      uid: uid ?? `${speciesId}-${Date.now()}-${Math.random()}`,
      species,
      level,
      hp: maxHp,
      maxHp,
      isAlpha,
      isGymPokemon: isGym,
      gymId: opts?.gymId ?? null,
      engaged,
      root: built.root,
      bodyGroup: built.bodyGroup,
      hitMeshes: built.hitMeshes,
      rig: built.rig,
      telegraphRing,
      badgeSprite: badge.sprite,
      badgeCanvas: badge.canvas,
      badgeTexture: badge.texture,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      yaw: Math.random() * Math.PI * 2,
      walkDist: Math.random() * 10,
      state: 'roam',
      stateTimer: 1 + Math.random() * 2,
      aiCooldown: 1.4 + Math.random() * 1.4,
      hitFlashTimer: 0,
      roamTarget: new THREE.Vector3(x + (Math.random() - 0.5) * 14, y, z + (Math.random() - 0.5) * 14),
      orbitDir: Math.random() > 0.5 ? 1 : -1,
    };

    this.wilds.push(entity);
    return entity;
  }

  private refreshWildBadge(w: WildEntity): void {
    const isCasting = w.state === 'windup';
    const castMove = isCasting ? w.species.moves[0].name.toUpperCase() : undefined;
    drawBadgeCanvas(w.badgeCanvas, {
      topLabel: w.isGymPokemon
        ? `Lv.${w.level} · GYM`
        : w.isAlpha
          ? `Lv.${w.level} · ALPHA`
          : `Lv.${w.level}`,
      mainLabel: w.species.name,
      hpRatio: w.hp / Math.max(1, w.maxHp),
      accentHex: w.engaged ? '#f43f5e' : w.isGymPokemon ? '#facc15' : TYPE_COLORS[w.species.types[0]],
      badgeText: w.engaged ? 'BATTLE' : undefined,
      castLabel: castMove,
      castBgHex: '#dc2626',
    });
    w.badgeTexture.needsUpdate = true;
  }

  private engageWildPokemon(w: WildEntity): void {
    if (w.engaged) return;
    w.engaged = true;
    w.aiCooldown = 1.1;
    this.refreshWildBadge(w);
    this.pushEvent(`Battle started vs Lv.${w.level} ${w.species.name}!`, 'damage');
  }

  private rebuildPartnerMesh(): void {
    if (this.partnerMesh) {
      this.scene.remove(this.partnerMesh.root);
      this.partnerMesh = null;
    }
    this.partnerMegaHalo = null;
    this.partnerMegaRing = null;
    this.partnerCastBadge = null;

    const active = this.party[this.activePartyIndex];
    if (!active) return;
    const sp = getSpeciesById(active.speciesId);
    this.partnerMesh = buildPokemonMesh(sp, { isPartner: true });
    this.partnerMesh.root.position.copy(this.partnerPos);
    this.partnerMesh.root.visible = !this.partnerRecalled;

    const megaRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.92 * sp.scale, 0.065, 8, 28),
      new THREE.MeshBasicMaterial({
        color: sp.megaColor,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    );
    megaRing.rotation.x = Math.PI / 2;
    megaRing.position.y = 0.14;
    megaRing.visible = this.isMegaActive;
    this.partnerMesh.root.add(megaRing);
    this.partnerMegaRing = megaRing;

    const megaHalo = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({
        color: sp.megaColor,
        transparent: true,
        opacity: 0.92,
      }),
    );
    megaHalo.position.y = 2.05 * sp.scale;
    megaHalo.visible = this.isMegaActive;
    this.partnerMesh.root.add(megaHalo);
    this.partnerMegaHalo = megaHalo;

    const castBadge = createFloatingBadgeSprite({
      topLabel: `Lv.${active.level}`,
      mainLabel: active.nickname,
      accentHex: '#38bdf8',
      castLabel: 'READY',
      castBgHex: '#0284c7',
    });
    castBadge.sprite.position.set(0, 2.32 * sp.scale, 0);
    castBadge.sprite.scale.set(1.95, 0.62, 1);
    castBadge.sprite.visible = false;
    this.partnerMesh.root.add(castBadge.sprite);
    this.partnerCastBadge = castBadge;

    this.scene.add(this.partnerMesh.root);
  }

  private groundAtCurrentMode(x: number, z: number): number {
    return this.locationMode === 'overworld' ? groundHeightAt(x, z) : 0;
  }

  public enterInterior(
    mode: Exclude<LocationMode, 'overworld'>,
    id: string,
    returnPos: THREE.Vector3,
    returnYaw?: number,
  ): void {
    this.exteriorReturnPos.set(returnPos.x, groundHeightAt(returnPos.x, returnPos.z), returnPos.z);
    if (returnYaw !== undefined) this.exteriorReturnYaw = returnYaw;

    if (this.interiorRoomRoot) {
      this.interiorGroup.remove(this.interiorRoomRoot);
      this.interiorRoomRoot = null;
    }
    this.interiorHealPadRing = null;
    this.interiorGymBattleRing = null;
    this.interiorStarterShowcase = null;

    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const b of this.pokeballs) {
      b.active = false;
      b.mesh.visible = false;
    }

    this.locationMode = mode;
    this.activeInteriorId = id;
    this.overworldGroup.visible = false;
    this.interiorGroup.visible = true;
    this.weatherSystem.setIndoor(true);
    this.scene.background = new THREE.Color(0x161f30);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = 0;
    }
    this.sunLight.intensity = 1.45;
    this.hemiLight.intensity = 1.2;

    if (mode === 'pokecenter') {
      const pc = this.pokeCenters.find((c) => c.id === id);
      this.activeInteriorName = pc?.name ?? 'Pokémon Center';
      const showShowcase = !this.starterChosen;
      const built = buildPokemonCenterInteriorMesh(showShowcase);
      this.interiorRoomRoot = built.root;
      this.interiorHealPadRing = built.healPadRing;
      this.interiorStarterShowcase = built.starterShowcaseGroup;
      this.interiorGroup.add(built.root);
      this.playerPos.set(0, 0, showShowcase ? 2.2 : 0.9);
      this.partnerPos.set(-1.7, 0, -0.4);
    } else if (mode === 'gym') {
      const gym = this.gymInstances.find((g) => g.def.id === id);
      this.activeInteriorName = gym?.def.name ?? 'Lumiose Gym';
      const built = buildGymInteriorMesh(gym?.def.colorHex ?? 0x38bdf8);
      this.interiorRoomRoot = built.root;
      this.interiorGymBattleRing = built.battleRing;
      this.interiorGroup.add(built.root);
      this.playerPos.set(0, 0, 7.6);
      this.partnerPos.set(-1.8, 0, 5.2);
    } else {
      const h = this.houseInstances.find((x) => x.def.id === id);
      this.activeInteriorName = h?.def.name ?? 'Lumiose Home';
      const built = buildHouseInteriorMesh(h?.def.accentHex ?? 0x10b981);
      this.interiorRoomRoot = built.root;
      this.interiorGroup.add(built.root);
      this.playerPos.set(0, 0, 3.8);
      this.partnerPos.set(-1.5, 0, 2.4);
    }

    this.playerVel.set(0, 0, 0);
    this.onGround = true;
    this.yaw = 0;
    this.trainerYaw = Math.PI;
    this.partnerYaw = Math.PI;
    this.pitch = -0.15;

    this.trainerMesh.root.position.copy(this.playerPos);
    this.trainerMesh.root.rotation.y = this.trainerYaw;
    if (this.partnerMesh) {
      this.partnerMesh.root.position.copy(this.partnerPos);
      this.partnerMesh.root.rotation.y = this.partnerYaw;
    }
    this.updateNearbyPrompt();
    this.emitHudSnapshot();
  }

  public exitInterior(): void {
    if (this.locationMode === 'overworld') return;
    if (this.locationMode === 'pokecenter' && !this.starterChosen) {
      this.pushEvent('Choose your starter Pokémon at the Center pedestal first!', 'quest');
      this.openStarterModal();
      return;
    }

    if (this.locationMode === 'gym' && this.activeGymId) {
      for (let i = this.wilds.length - 1; i >= 0; i--) {
        if (this.wilds[i].isGymPokemon) {
          this.wilds[i].root.parent?.remove(this.wilds[i].root);
          this.wilds.splice(i, 1);
        }
      }
      this.gymStages.set(this.activeGymId, -1);
      this.activeGymId = null;
      this.refreshGymSigns();
    }

    if (this.interiorRoomRoot) {
      this.interiorGroup.remove(this.interiorRoomRoot);
      this.interiorRoomRoot = null;
    }
    this.interiorHealPadRing = null;
    this.interiorGymBattleRing = null;
    this.interiorStarterShowcase = null;

    this.locationMode = 'overworld';
    this.activeInteriorId = null;
    this.activeInteriorName = 'Lumiose City';
    this.overworldGroup.visible = true;
    this.interiorGroup.visible = false;
    this.weatherSystem.setIndoor(false);

    this.playerPos.set(
      this.exteriorReturnPos.x,
      groundHeightAt(this.exteriorReturnPos.x, this.exteriorReturnPos.z),
      this.exteriorReturnPos.z,
    );
    this.playerVel.set(0, 0, 0);
    this.onGround = true;
    this.yaw = this.exteriorReturnYaw;
    this.trainerYaw = this.yaw + Math.PI;
    this.pitch = -0.18;

    this.partnerPos.set(this.playerPos.x - 1.5, this.playerPos.y, this.playerPos.z - 1.5);
    this.partnerPos.y = groundHeightAt(this.partnerPos.x, this.partnerPos.z);

    this.trainerMesh.root.position.copy(this.playerPos);
    this.trainerMesh.root.rotation.y = this.trainerYaw;
    if (this.partnerMesh) {
      this.partnerMesh.root.position.copy(this.partnerPos);
      this.partnerMesh.root.rotation.y = this.trainerYaw;
    }

    this.pushEvent('Stepped out into Lumiose City!', 'loot');
    this.updateNearbyPrompt();
    this.emitHudSnapshot();
  }

  public startNewGame(starterId = 'pichu'): void {
    this.starterId = starterId;
    this.resetRunState(starterId, 'playing');
    this.pushEvent(
      'Welcome to Centrico South Pokémon Center! Step up to the pedestal to choose your starter.',
      'quest',
    );
    this.emitHudSnapshot();
  }

  public resetRunState(starterId = 'pichu', nextPhase: GamePhase = 'title'): void {
    this.phase = nextPhase;
    this.starterId = starterId;
    this.starterChosen = false;
    this.starterModalOpen = false;
    document.body.dataset.state =
      nextPhase === 'victory' || nextPhase === 'gameover' ? 'gameover' : nextPhase;

    this.heldKeys.clear();
    this.justPressed.clear();
    this.elapsedSeconds = 0;
    this.weatherTimer = 42;
    this.weatherSystem.setWeather('clear');
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.outcomeReason = '';

    if (this.interiorRoomRoot) {
      this.interiorGroup.remove(this.interiorRoomRoot);
      this.interiorRoomRoot = null;
    }
    this.interiorHealPadRing = null;
    this.interiorGymBattleRing = null;
    this.interiorStarterShowcase = null;

    this.party = [];
    this.activePartyIndex = 0;
    this.pokedexCaught = new Set();
    this.balls = { poke: 18, great: 6, ultra: 3 };
    this.berries = 4;
    this.pokedollars = 1200;
    this.ownedHouseIds = new Set();
    this.houseModalTarget = null;
    this.selectedBall = 'poke';
    this.megaCharge = 55;
    this.isMegaActive = false;
    this.megaTimer = 0;
    this.moveCds = [0, 0, 0, 0];
    this.dodgeCd = 0;
    this.guardTimer = 0;
    this.partnerDashTimer = 0;
    this.partnerDashOffset.set(0, 0, 0);
    this.zaPoints = 0;
    this.zaRank = 'Z';
    this.royaleWins = 0;
    this.rankAVictoryTriggered = false;
    this.badges = new Set();
    this.quests = createInitialQuests();
    this.clearedGyms = new Set();
    this.activeGymId = null;
    for (const g of LUMIOSE_GYMS) this.gymStages.set(g.id, -1);
    this.refreshGymSigns();
    this.refreshHouseSigns();
    this.nearbyPrompt = null;
    this.nurseJoyCenterName = null;
    this.vsBanner = null;
    this.vsBannerTimer = 0;
    this.alertLevel = 'none';
    this.partnerRecalled = false;
    this.partnerCastLabel = null;
    this.partnerCastTimer = 0;

    this.stats = {
      caughtCount: 0,
      defeatedCount: 0,
      propsDestroyed: 0,
      alphaDefeated: false,
      elapsedSeconds: 0,
    };

    for (const prop of this.destructibles) {
      prop.alive = true;
      prop.hp = prop.maxHp;
      prop.root.visible = true;
      prop.root.scale.setScalar(1);
    }

    for (const w of this.wilds) {
      w.root.parent?.remove(w.root);
    }
    this.wilds = [];
    this.populateInitialWilds();

    this.trainerMesh.root.visible = nextPhase !== 'title';

    if (nextPhase === 'playing') {
      const southCenter =
        this.pokeCenters.find((c) => c.id === 'center-south') ?? this.pokeCenters[0];
      this.rebuildPartnerMesh();
      this.enterInterior('pokecenter', southCenter.id, southCenter.padPos, southCenter.yaw + Math.PI);
    } else {
      this.locationMode = 'overworld';
      this.activeInteriorId = null;
      this.activeInteriorName = 'Lumiose City';
      this.overworldGroup.visible = true;
      this.interiorGroup.visible = false;
      this.weatherSystem.setIndoor(false);
      this.playerPos.set(SPAWN_POS.x, groundHeightAt(SPAWN_POS.x, SPAWN_POS.z), SPAWN_POS.z);
      this.playerVel.set(0, 0, 0);
      this.yaw = 0;
      this.trainerYaw = Math.PI;
      this.pitch = -0.18;
      this.onGround = true;
      this.trainerMesh.root.position.copy(this.playerPos);
      this.trainerMesh.root.rotation.y = this.trainerYaw;
      this.partnerPos.set(this.playerPos.x - 1.6, this.playerPos.y, this.playerPos.z - 2.0);
      this.partnerPos.y = groundHeightAt(this.partnerPos.x, this.partnerPos.z);
      this.rebuildPartnerMesh();
      this.emitHudSnapshot();
    }
  }

  public setPhase(nextPhase: GamePhase): void {
    this.phase = nextPhase;
    document.body.dataset.state =
      nextPhase === 'victory' || nextPhase === 'gameover' ? 'gameover' : nextPhase;
    if (nextPhase !== 'playing') {
      this.heldKeys.clear();
      this.justPressed.clear();
      document.exitPointerLock?.();
    }
    this.trainerMesh.root.visible = nextPhase !== 'title';
    this.emitHudSnapshot();
  }

  public cycleWeather(): void {
    const next = nextWeatherInCycle(this.weatherSystem.currentWeather);
    this.weatherSystem.setWeather(next);
    this.weatherTimer = 42;
    this.pushEvent(`Weather shifted: ${WEATHER_LABELS[next]}`, 'weather');
    if (next === 'thunderstorm') soundEngine.playThunder();
    this.emitHudSnapshot();
  }

  public selectBall(ball: BallType): void {
    this.selectedBall = ball;
    this.emitHudSnapshot();
  }

  public cycleBall(): void {
    const order: BallType[] = ['poke', 'great', 'ultra'];
    const idx = order.indexOf(this.selectedBall);
    this.selectedBall = order[(idx + 1) % order.length];
    this.pushEvent(`Equipped ${BALL_LABELS[this.selectedBall]}`, 'loot');
    this.emitHudSnapshot();
  }

  public switchPartner(index: number): void {
    if (index < 0 || index >= this.party.length) return;
    if (this.party[index].hp <= 0) return;
    this.activePartyIndex = index;
    this.isMegaActive = false;
    this.megaTimer = 0;
    this.moveCds = [0, 0, 0, 0];
    this.rebuildPartnerMesh();
    this.pushEvent(`Go, ${this.party[index].nickname}!`, 'level');
    this.emitHudSnapshot();
  }

  public useBerry(): void {
    if (this.phase !== 'playing' || this.nurseJoyCenterName || this.houseModalTarget) return;
    if (this.berries <= 0) return;
    const active = this.party[this.activePartyIndex];
    if (!active || active.hp >= active.maxHp) return;
    this.berries -= 1;
    const heal = Math.round(active.maxHp * 0.45);
    active.hp = Math.min(active.maxHp, active.hp + heal);
    soundEngine.playLevelUp();
    this.pushEvent(`Berry healed ${active.nickname} (+${heal} HP)`, 'loot');
    this.emitHudSnapshot();
  }

  public triggerMegaEvolve(): void {
    if (this.phase !== 'playing' || this.nurseJoyCenterName || this.houseModalTarget) return;
    if (this.isMegaActive || this.megaCharge < 100) return;
    const active = this.party[this.activePartyIndex];
    if (!active || active.hp <= 0) return;
    const sp = getSpeciesById(active.speciesId);

    this.isMegaActive = true;
    this.megaTimer = 18;
    this.megaCharge = 0;
    this.moveCds = [0, 0, 0, 0];
    active.hp = Math.min(active.maxHp, active.hp + Math.round(active.maxHp * 0.25));

    if (this.partnerMegaRing) this.partnerMegaRing.visible = true;
    if (this.partnerMegaHalo) this.partnerMegaHalo.visible = true;

    this.spawnBurst(this.partnerPos, sp.megaColor, 26, 9);
    soundEngine.playMegaEvolve();
    this.hitstopTimer = 0.05;
    this.trauma = Math.min(1, this.trauma + 0.35);
    this.pushEvent(`MEGA EVOLUTION: ${sp.megaTitle}!`, 'mega');
    this.emitHudSnapshot();
  }

  public toggleRecallPartner(): void {
    if (this.phase !== 'playing' || this.nurseJoyCenterName || this.houseModalTarget) return;
    const active = this.party[this.activePartyIndex];
    if (!active) return;
    this.partnerRecalled = !this.partnerRecalled;
    if (this.partnerMesh) {
      this.partnerMesh.root.visible = !this.partnerRecalled;
    }
    this.spawnBurst(this.partnerPos, this.partnerRecalled ? 0x38bdf8 : 0x34d399, 10, 4);
    soundEngine.playBallThrow();
    this.pushEvent(
      this.partnerRecalled ? `Returned ${active.nickname} to Poké Ball.` : `Go! ${active.nickname}!`,
      'loot',
    );
    this.emitHudSnapshot();
  }

  public openStarterModal(): void {
    if (this.phase !== 'playing' || this.starterChosen) return;
    this.heldKeys.clear();
    this.justPressed.clear();
    document.exitPointerLock?.();
    this.starterModalOpen = true;
    this.emitHudSnapshot();
  }

  public closeStarterModal(): void {
    this.starterModalOpen = false;
    this.emitHudSnapshot();
  }

  public chooseStarter(speciesId: string): void {
    if (this.starterChosen) return;
    const sp = getSpeciesById(speciesId);
    this.starterId = sp.id;
    this.starterChosen = true;
    this.starterModalOpen = false;

    const starter = createPartyPokemon(sp.id, 5, 'clear', 'starter-1');
    this.party = [starter];
    this.activePartyIndex = 0;
    this.pokedexCaught.add(sp.id);
    this.stats.caughtCount = 1;

    if (this.interiorStarterShowcase) {
      this.interiorStarterShowcase.visible = false;
    }

    this.partnerRecalled = false;
    this.partnerPos.set(
      THREE.MathUtils.clamp(this.playerPos.x - 1.6, -9.2, 9.2),
      0,
      THREE.MathUtils.clamp(this.playerPos.z - 0.8, -2.8, 7.0),
    );
    this.partnerYaw = this.trainerYaw;
    this.rebuildPartnerMesh();

    soundEngine.playQuestComplete();
    this.spawnBurst(this.partnerPos, sp.primaryColor, 26, 7);
    this.pushEvent(
      `${sp.name} chose you! Step outside or check the Quest Board.`,
      'level',
    );
    this.updateNearbyPrompt();
    this.emitHudSnapshot();
  }

  public closeNurseJoy(): void {
    this.nurseJoyCenterName = null;
    this.emitHudSnapshot();
  }

  public closeHouseModal(): void {
    this.houseModalTarget = null;
    this.emitHudSnapshot();
  }

  public nurseJoyHeal(): void {
    this.healAtPokemonCenter(this.nurseJoyCenterName ?? 'Lumiose Pokémon Center');
  }

  public nurseJoyRestock(): void {
    this.balls.poke = Math.max(this.balls.poke + 6, 20);
    this.balls.great = Math.max(this.balls.great + 2, 6);
    this.balls.ultra = Math.max(this.balls.ultra + 1, 3);
    this.berries = Math.max(this.berries + 2, 5);
    soundEngine.playLevelUp();
    this.pushEvent('Nurse Joy restocked your Poké Balls & Oran Berries!', 'quest');
    this.emitHudSnapshot();
  }

  public buyShopItem(item: BallType | 'berry'): boolean {
    const prices: Record<BallType | 'berry', number> = {
      poke: 100,
      great: 250,
      ultra: 500,
      berry: 150,
    };
    const cost = prices[item];
    if (this.pokedollars < cost) {
      this.pushEvent(`Need ₽ ${cost} for that item!`, 'resist');
      return false;
    }
    this.pokedollars -= cost;
    if (item === 'berry') {
      this.berries += 1;
      this.pushEvent('Purchased Oran Berry (-₽ 150)', 'loot');
    } else {
      this.balls[item] += 1;
      this.pushEvent(`Purchased ${BALL_LABELS[item]} (-₽ ${cost})`, 'loot');
    }
    soundEngine.playLevelUp();
    this.emitHudSnapshot();
    return true;
  }

  public buyHouse(houseId: string): boolean {
    const house = this.houseInstances.find((h) => h.def.id === houseId);
    if (!house) return false;
    if (this.ownedHouseIds.has(houseId)) {
      this.houseModalTarget = null;
      this.enterInterior('house', house.def.id, house.porchPos, house.def.position.yaw + Math.PI);
      return true;
    }
    if (this.pokedollars < house.def.price) {
      this.pushEvent(`Need ₽ ${house.def.price.toLocaleString()} to buy ${house.def.name}!`, 'resist');
      return false;
    }
    this.pokedollars -= house.def.price;
    this.ownedHouseIds.add(houseId);
    this.houseModalTarget = null;
    this.refreshHouseSigns();
    soundEngine.playQuestComplete();
    this.spawnBurst(house.porchPos, 0x34d399, 24, 7);
    this.pushEvent(`Purchased ${house.def.name}! Press [B] to step inside.`, 'quest');
    this.recordQuestEvent('buy_house');
    this.updateNearbyPrompt();
    this.emitHudSnapshot();
    return true;
  }

  public triggerNearbyInteraction(): void {
    if (this.phase !== 'playing' || !this.nearbyPrompt) return;

    const p = this.nearbyPrompt;
    if (p.kind === 'choose_starter') {
      this.openStarterModal();
    } else if (p.kind === 'pokemon_center') {
      if (this.nurseJoyCenterName) {
        this.closeNurseJoy();
      } else {
        this.heldKeys.clear();
        this.justPressed.clear();
        document.exitPointerLock?.();
        this.nurseJoyCenterName = p.title;
        soundEngine.playCenterHeal();
        this.emitHudSnapshot();
      }
    } else if (p.kind === 'enter_pokecenter') {
      const pc = this.pokeCenters.find((c) => c.id === p.id);
      if (pc) {
        this.enterInterior('pokecenter', pc.id, pc.padPos, pc.yaw + Math.PI);
      }
    } else if (p.kind === 'quest_board') {
      this.heldKeys.clear();
      this.justPressed.clear();
      document.exitPointerLock?.();
      this.onOpenJournal?.();
    } else if (p.kind === 'exit_interior') {
      this.exitInterior();
    } else if (p.kind === 'enter_gym') {
      const gym = this.gymInstances.find((g) => g.def.id === p.id);
      if (gym) {
        this.enterInterior('gym', gym.def.id, gym.entryPos, gym.yaw + Math.PI);
      }
    } else if (p.kind === 'gym') {
      this.startGymBattle(p.id);
    } else if (p.kind === 'house_for_sale') {
      const house = this.houseInstances.find((h) => h.def.id === p.id);
      if (house) {
        this.heldKeys.clear();
        this.justPressed.clear();
        document.exitPointerLock?.();
        this.houseModalTarget = {
          id: house.def.id,
          name: house.def.name,
          district: house.def.district,
          price: house.def.price,
          owned: this.ownedHouseIds.has(house.def.id),
          position: { x: house.def.position.x, z: house.def.position.z },
        };
        this.emitHudSnapshot();
      }
    } else if (p.kind === 'enter_house') {
      const house = this.houseInstances.find((h) => h.def.id === p.id);
      if (house) {
        this.enterInterior('house', house.def.id, house.porchPos, house.def.position.yaw + Math.PI);
      }
    } else if (p.kind === 'house_bed') {
      for (const mon of this.party) {
        mon.hp = mon.maxHp;
      }
      soundEngine.playCenterHeal();
      this.spawnBurst(this.playerPos, 0x34d399, 20, 6);
      this.pushEvent('Rested at home! Party fully healed.', 'quest');
      this.emitHudSnapshot();
    } else if (p.kind === 'wild_challenge') {
      const target = this.wilds.find((w) => w.uid === p.id);
      if (target && !target.engaged) {
        this.engageWildPokemon(target);
        this.vsBanner = {
          opponentName: `Lv.${target.level} ${target.species.name}`,
          trainerLabel: target.isAlpha ? 'ALPHA ENCOUNTER' : 'WILD DUEL',
          accentHex: '#38bdf8',
        };
        this.vsBannerTimer = 1.45;
        soundEngine.playTelegraph();
        this.emitHudSnapshot();
      }
    }
  }

  public healAtPokemonCenter(centerName = 'Lumiose Pokémon Center'): void {
    for (const mon of this.party) {
      mon.hp = mon.maxHp;
    }
    this.balls.poke = Math.max(this.balls.poke, 15);
    this.balls.great = Math.max(this.balls.great, 5);
    this.balls.ultra = Math.max(this.balls.ultra, 2);
    this.berries = Math.max(this.berries, 4);

    soundEngine.playCenterHeal();
    this.spawnBurst(this.playerPos, 0x34d399, 24, 7);
    this.spawnBurst(this.partnerPos, 0x34d399, 18, 6);
    this.pushEvent(`Party fully restored at ${centerName}!`, 'quest');
    this.recordQuestEvent('heal_center');
    this.emitHudSnapshot();
  }

  public startGymBattle(gymId: string): void {
    if (this.activeGymId) return;
    const gymInst = this.gymInstances.find((g) => g.def.id === gymId);
    if (!gymInst) return;
    if (this.clearedGyms.has(gymId)) {
      this.pushEvent(`${gymInst.def.name} already cleared!`, 'quest');
      return;
    }

    if (this.locationMode !== 'gym' || this.activeInteriorId !== gymId) {
      this.enterInterior('gym', gymId, gymInst.entryPos, gymInst.yaw + Math.PI);
    }

    for (const w of this.wilds) {
      if (w.engaged && !w.isGymPokemon) {
        w.engaged = false;
        w.state = 'roam';
        this.refreshWildBadge(w);
      }
    }

    if (this.partnerRecalled) {
      this.partnerRecalled = false;
      if (this.partnerMesh) this.partnerMesh.root.visible = true;
    }

    this.activeGymId = gymId;
    this.gymStages.set(gymId, 0);
    const first = gymInst.def.roster[0];
    this.spawnWildPokemon(
      first.speciesId,
      0,
      -3.5,
      first.level,
      false,
      `gym-${gymId}-0`,
      { isGymPokemon: true, gymId, engaged: true, indoor: true },
    );
    this.vsBanner = {
      opponentName: `Leader ${gymInst.def.leaderName}`,
      trainerLabel: `${gymInst.def.name} · ${gymInst.def.specialty}`,
      accentHex: `#${gymInst.def.colorHex.toString(16).padStart(6, '0')}`,
    };
    this.vsBannerTimer = 1.65;
    this.refreshGymSigns();
    soundEngine.playTelegraph();
    this.pushEvent(
      `Gym Leader ${gymInst.def.leaderName}: "Go, ${getSpeciesById(first.speciesId).name}!"`,
      'mega',
    );
    this.emitHudSnapshot();
  }

  private recordQuestEvent(event: QuestEventType): void {
    const { updated, newlyCompleted } = applyQuestEvent(this.quests, event);
    this.quests = updated;
    for (const q of newlyCompleted) {
      soundEngine.playQuestComplete();
      this.addZaPoints(q.rewardZaPoints);
      this.pokedollars += q.rewardPokedollars;
      if (q.id === 'q-wild-catch') this.balls.ultra += 3;
      if (q.id === 'q-mega-crystal') this.megaCharge = Math.min(100, this.megaCharge + 50);
      if (q.id === 'q-poke-center') this.balls.great += 3;
      if (q.id === 'q-gym-badge') this.balls.ultra += 4;
      this.pushEvent(`Quest Complete: ${q.title} (${q.rewardText})`, 'quest');
    }
  }

  public toggleMute(): boolean {
    const next = !soundEngine.isMuted();
    soundEngine.setMuted(next);
    return next;
  }

  private addZaPoints(points: number): void {
    const prevRank = this.zaRank;
    this.zaPoints += points;
    this.zaRank = getZaRankFromPoints(this.zaPoints);
    if (this.zaRank !== prevRank) {
      soundEngine.playLevelUp();
      this.pushEvent(`Z-A Royale Promotion: Rank ${this.zaRank}!`, 'mega');
      if (this.zaRank === 'A' && !this.rankAVictoryTriggered) {
        this.rankAVictoryTriggered = true;
        this.outcomeReason = 'Achieved Rank A in the Lumiose Z-A Royale!';
        setTimeout(() => {
          if (!this.disposed && this.phase === 'playing') {
            this.setPhase('victory');
          }
        }, 900);
      }
    }
  }

  private pushEvent(text: string, tone: FloatingEvent['tone']): void {
    this.events.unshift({
      id: this.nextEventId++,
      text,
      tone,
      timestamp: performance.now(),
    });
    if (this.events.length > 4) this.events.length = 4;
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.phase !== 'playing') return;
    if (this.starterModalOpen) {
      if (e.code === 'KeyB') {
        this.closeStarterModal();
      }
      return;
    }
    if (this.nurseJoyCenterName) {
      if (e.code === 'KeyB') {
        this.closeNurseJoy();
      }
      return;
    }
    if (this.houseModalTarget) {
      if (e.code === 'KeyB') {
        this.closeHouseModal();
      }
      return;
    }
    if (!this.heldKeys.has(e.code)) {
      this.justPressed.add(e.code);
    }
    this.heldKeys.add(e.code);

    if (e.code === 'Space') {
      this.jumpBufferTimer = 0.12;
    }
    if (e.code === 'KeyF' || e.code === 'KeyC') {
      this.throwPokeball();
    } else if (e.code === 'KeyR') {
      this.cycleBall();
    } else if (e.code === 'KeyT') {
      this.cycleWeather();
    } else if (e.code === 'KeyB') {
      this.triggerNearbyInteraction();
    } else if (e.code === 'KeyV') {
      this.toggleRecallPartner();
    } else if (e.code === 'KeyJ') {
      this.triggerPartnerMove(0);
    } else if (e.code === 'KeyK') {
      this.triggerPartnerMove(1);
    } else if (e.code === 'KeyE') {
      this.triggerPartnerMove(2);
    } else if (e.code === 'KeyU') {
      this.triggerPartnerMove(3);
    } else if (e.code === 'KeyG') {
      this.triggerMegaEvolve();
    } else if (e.code === 'KeyQ') {
      this.triggerGuardDodge();
    } else if (e.code === 'KeyH') {
      this.useBerry();
    } else if (e.code.startsWith('Digit')) {
      const idx = Number(e.code.replace('Digit', '')) - 1;
      if (idx >= 0 && idx < 6) this.switchPartner(idx);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private onBlur = () => {
    this.heldKeys.clear();
    this.justPressed.clear();
    this.isDraggingLook = false;
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.heldKeys.clear();
      this.justPressed.clear();
      this.isDraggingLook = false;
    }
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHudSnapshot();
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.phase !== 'playing' || this.starterModalOpen || this.nurseJoyCenterName || this.houseModalTarget) return;
    if (e.button === 0) {
      if (!this.pointerLocked && this.renderer.domElement.requestPointerLock) {
        try {
          this.renderer.domElement.requestPointerLock();
        } catch {
          // Fallback to drag-look if pointer lock is unavailable
        }
      }
      this.isDraggingLook = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.triggerPartnerMove(0);
    } else if (e.button === 2) {
      this.triggerPartnerMove(2);
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.phase !== 'playing' || this.starterModalOpen || this.nurseJoyCenterName || this.houseModalTarget) return;
    if (this.pointerLocked) {
      this.yaw -= e.movementX * 0.0022;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * 0.002, -0.82, 0.55);
    } else if (this.isDraggingLook) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.yaw -= dx * 0.004;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0035, -0.82, 0.55);
    }
  };

  private onMouseUp = () => {
    this.isDraggingLook = false;
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.render(this.scene, this.camera);
  }

  private getAimPoint(maxDist = 42): THREE.Vector3 {
    if (this.lockedWild) {
      return _v2.copy(this.lockedWild.pos).add(new THREE.Vector3(0, 0.9, 0));
    }
    if (this.lockedProp) {
      return _v2.copy(this.lockedProp.pos).add(new THREE.Vector3(0, 0.9, 0));
    }
    _rayDir.set(0, 0, -1).applyEuler(this.camera.rotation).normalize();
    return _v2.copy(this.camera.position).addScaledVector(_rayDir, maxDist);
  }

  private resolveBuildingCollision(pos: THREE.Vector3, entityRadius: number): void {
    for (const col of this.buildingColliders) {
      const dx = pos.x - col.x;
      const dz = pos.z - col.z;
      const dist = Math.hypot(dx, dz);
      const minD = col.radius + entityRadius;
      if (dist < minD) {
        const nx = dist > 0.001 ? dx / dist : 1;
        const nz = dist > 0.001 ? dz / dist : 0;
        pos.x = col.x + nx * minD;
        pos.z = col.z + nz * minD;
      }
    }
  }

  public triggerPartnerMove(slotIndex: 0 | 1 | 2 | 3): void {
    if (this.phase !== 'playing' || this.nurseJoyCenterName || this.houseModalTarget) return;
    const active = this.party[this.activePartyIndex];
    if (!active || active.hp <= 0) return;
    if (this.moveCds[slotIndex] > 0) return;

    if (this.partnerRecalled) {
      this.partnerRecalled = false;
      if (this.partnerMesh) this.partnerMesh.root.visible = true;
    }

    const sp = getSpeciesById(active.speciesId);
    const move = sp.moves[slotIndex];
    this.moveCds[slotIndex] = move.cooldown;
    this.partnerCastLabel = move.name;
    this.partnerCastTimer = 1.1;
    if (this.partnerCastBadge) {
      drawBadgeCanvas(this.partnerCastBadge.canvas, {
        topLabel: `Lv.${active.level}`,
        mainLabel: active.nickname,
        accentHex: '#38bdf8',
        castLabel: move.name.toUpperCase(),
        castBgHex: '#0284c7',
      });
      this.partnerCastBadge.texture.needsUpdate = true;
      this.partnerCastBadge.sprite.visible = true;
    }

    const origin = _v1.copy(this.partnerPos).add(new THREE.Vector3(0, 1.0, 0));
    const targetPt = this.getAimPoint(move.range);
    const toTarget = _v3.subVectors(targetPt, origin);
    const rawDist = Math.max(0.1, toTarget.length());
    const dir = toTarget.clone().divideScalar(rawDist);

    this.partnerAttackAnim = 0.28;
    this.partnerYaw = Math.atan2(dir.x, dir.z);

    if (move.shape === 'projectile') {
      const proj = this.projectiles.find((p) => !p.active);
      if (!proj) return;
      proj.active = true;
      proj.fromPartner = true;
      proj.pos.copy(origin);
      proj.vel.copy(dir).multiplyScalar(32);
      proj.life = 1.45;
      proj.radius = 0.55;
      proj.damage = move.power;
      proj.propDamage = move.destroysProps;
      proj.moveName = move.name;
      proj.moveType = move.type;
      proj.colorHex = move.colorHex;
      proj.mesh.position.copy(origin);
      proj.mesh.scale.setScalar(this.isMegaActive ? 1.15 : 0.85);
      const mat = proj.mesh.material as THREE.MeshStandardMaterial;
      mat.color.setHex(move.colorHex);
      mat.emissive.setHex(move.colorHex);
      proj.mesh.visible = true;
      soundEngine.playQuickAttack(false);
    } else if (move.shape === 'dash') {
      const dashLen = Math.min(move.range, Math.max(5, rawDist));
      this.partnerDashOffset.set(dir.x * dashLen * 0.72, 0, dir.z * dashLen * 0.72);
      this.partnerDashTimer = 0.24;
      const strikeCenter = origin.clone().addScaledVector(dir, Math.min(rawDist, dashLen));
      this.spawnBurst(strikeCenter, move.colorHex, 16, 7);
      soundEngine.playQuickAttack(true);

      let hitSomething = false;
      if (this.locationMode === 'overworld') {
        for (const prop of this.destructibles) {
          if (!prop.alive) continue;
          if (prop.pos.distanceTo(strikeCenter) < 4.5 || prop.pos.distanceTo(origin) < 3.5) {
            this.damageDestructible(prop, move.destroysProps);
            hitSomething = true;
          }
        }
      }
      for (const w of this.wilds) {
        if (w.state === 'ko' || w.state === 'capturing') continue;
        if (this.locationMode === 'gym' ? !w.isGymPokemon : this.locationMode === 'overworld' ? w.isGymPokemon : true) continue;
        if (w.pos.distanceTo(strikeCenter) < 4.8 || w.pos.distanceTo(origin) < 3.8) {
          this.engageWildPokemon(w);
          const res = calculateCombatDamage({
            attackerAtk: active.atk,
            attackerLevel: active.level,
            movePower: move.power,
            moveType: move.type,
            defenderTypes: w.species.types,
            weather: this.weatherSystem.currentWeather,
            isMega: this.isMegaActive,
          });
          const tag = res.label === 'super' ? `${move.name} (Super!)` : move.name;
          this.applyDamageToWild(w, res.damage, res.label === 'normal' ? 'damage' : res.label, tag);
          soundEngine.playImpact(true, res.label === 'super');
          hitSomething = true;
        }
      }
      if (!hitSomething) {
        this.pushEvent(`${active.nickname} dashed with ${move.name}!`, 'loot');
      }
    } else if (move.shape === 'aoe_ring') {
      const reach = Math.min(move.range, rawDist);
      const center = new THREE.Vector3(
        this.partnerPos.x + dir.x * reach,
        0,
        this.partnerPos.z + dir.z * reach,
      );
      center.y = this.groundAtCurrentMode(center.x, center.z) + 0.3;

      const radius = (move.aoeRadius ?? 9.5) * (this.isMegaActive ? 1.2 : 1.0);
      const ringSlot = this.aoeRings.find((r) => !r.active);
      if (ringSlot) {
        ringSlot.active = true;
        ringSlot.maxLife = 0.44;
        ringSlot.life = 0.44;
        ringSlot.maxRadius = radius;
        ringSlot.mesh.position.copy(center);
        ringSlot.mesh.scale.set(0.4, 1, 0.4);
        const rMat = ringSlot.mesh.material as THREE.MeshBasicMaterial;
        rMat.color.setHex(move.colorHex);
        rMat.opacity = 0.9;
        ringSlot.mesh.visible = true;
      }

      this.spawnBurst(center, move.colorHex, 20, 8);
      soundEngine.playAoeRing();
      this.trauma = Math.min(1, this.trauma + 0.25);

      if (this.locationMode === 'overworld') {
        for (const prop of this.destructibles) {
          if (prop.alive && prop.pos.distanceTo(center) <= radius) {
            this.damageDestructible(prop, move.destroysProps);
          }
        }
      }
      for (const w of this.wilds) {
        if (w.state === 'ko' || w.state === 'capturing') continue;
        if (this.locationMode === 'gym' ? !w.isGymPokemon : this.locationMode === 'overworld' ? w.isGymPokemon : true) continue;
        if (!w.engaged && w !== this.lockedWild) continue;
        if (w.pos.distanceTo(center) <= radius) {
          this.engageWildPokemon(w);
          const res = calculateCombatDamage({
            attackerAtk: active.atk,
            attackerLevel: active.level,
            movePower: move.power,
            moveType: move.type,
            defenderTypes: w.species.types,
            weather: this.weatherSystem.currentWeather,
            isMega: this.isMegaActive,
          });
          const tag = res.label === 'super' ? `${move.name} (Super!)` : move.name;
          this.applyDamageToWild(w, res.damage, res.label === 'normal' ? 'damage' : res.label, tag);
          soundEngine.playImpact(true, res.label === 'super');
        }
      }
    } else {
      const beamLen = Math.min(move.range, Math.max(8, rawDist));
      const beamEnd = origin.clone().addScaledVector(dir, beamLen);
      const beamSlot = this.beams.find((b) => !b.active);
      if (beamSlot) {
        beamSlot.active = true;
        beamSlot.maxLife = 0.34;
        beamSlot.life = 0.34;
        beamSlot.mesh.position.copy(origin);
        beamSlot.mesh.quaternion.setFromUnitVectors(_up, dir);
        beamSlot.mesh.scale.set(this.isMegaActive ? 1.5 : 1.0, beamLen, this.isMegaActive ? 1.5 : 1.0);
        const bMat = beamSlot.mesh.material as THREE.MeshBasicMaterial;
        bMat.color.setHex(move.colorHex);
        bMat.opacity = 0.92;
        beamSlot.mesh.visible = true;
      }

      this.spawnBurst(beamEnd, move.colorHex, 22, 8);
      soundEngine.playQuickAttack(true);
      this.hitstopTimer = 0.04;
      this.trauma = Math.min(1, this.trauma + 0.3);

      const checkSegDist = (pt: THREE.Vector3) => {
        const toPt = _v2.subVectors(pt, origin);
        const projLen = THREE.MathUtils.clamp(toPt.dot(dir), 0, beamLen);
        const closest = origin.clone().addScaledVector(dir, projLen);
        return pt.distanceTo(closest);
      };

      if (this.locationMode === 'overworld') {
        for (const prop of this.destructibles) {
          if (prop.alive && checkSegDist(prop.pos) < 2.6) {
            this.damageDestructible(prop, move.destroysProps);
          }
        }
      }
      for (const w of this.wilds) {
        if (w.state === 'ko' || w.state === 'capturing') continue;
        if (this.locationMode === 'gym' ? !w.isGymPokemon : this.locationMode === 'overworld' ? w.isGymPokemon : true) continue;
        if (checkSegDist(w.pos) < 2.4 * w.species.scale) {
          this.engageWildPokemon(w);
          const res = calculateCombatDamage({
            attackerAtk: active.atk,
            attackerLevel: active.level,
            movePower: move.power,
            moveType: move.type,
            defenderTypes: w.species.types,
            weather: this.weatherSystem.currentWeather,
            isMega: this.isMegaActive,
          });
          const tag = res.label === 'super' ? `${move.name} (Super!)` : move.name;
          this.applyDamageToWild(w, res.damage, res.label === 'normal' ? 'damage' : res.label, tag);
          soundEngine.playImpact(true, res.label === 'super');
        }
      }
    }

    this.emitHudSnapshot();
  }

  public triggerGuardDodge(): void {
    if (this.phase !== 'playing' || this.nurseJoyCenterName || this.houseModalTarget || this.dodgeCd > 0) return;
    this.dodgeCd = 3.2;
    this.guardTimer = 1.5;
    const active = this.party[this.activePartyIndex];
    if (active) {
      active.hp = Math.min(active.maxHp, active.hp + 8);
    }
    this.spawnBurst(this.partnerPos, 0x38bdf8, 10, 4.5);
    soundEngine.playJump();
    this.pushEvent('Partner Guard & Evade!', 'loot');
    this.emitHudSnapshot();
  }

  public throwPokeball(): void {
    if (this.phase !== 'playing' || this.starterModalOpen || this.nurseJoyCenterName || this.houseModalTarget) return;
    if (!this.starterChosen) {
      this.pushEvent('Choose your starter Pokémon at the Center pedestal first!', 'quest');
      return;
    }
    if (this.balls[this.selectedBall] <= 0) {
      this.pushEvent(`Out of ${BALL_LABELS[this.selectedBall]}s! Visit a Pokémon Center.`, 'resist');
      return;
    }
    const slot = this.pokeballs.find((b) => !b.active);
    if (!slot) return;

    this.balls[this.selectedBall] -= 1;
    this.throwAnimTimer = 0.32;

    this.scene.remove(slot.mesh);
    slot.mesh = buildPokeballMesh(this.selectedBall);
    this.scene.add(slot.mesh);

    const start = _v1.copy(this.playerPos).add(new THREE.Vector3(0, 1.45, 0));
    const targetPt = this.getAimPoint(24);
    const toTarget = _v3.subVectors(targetPt, start);
    const dist = Math.max(4, Math.min(28, toTarget.length()));
    toTarget.normalize();

    slot.active = true;
    slot.ballType = this.selectedBall;
    slot.phase = 'flight';
    slot.targetWild = null;
    slot.pos.copy(start);
    slot.vel.copy(toTarget).multiplyScalar(22 + dist * 0.35);
    slot.vel.y += 4.2;
    slot.mesh.position.copy(start);
    slot.mesh.visible = true;

    soundEngine.playBallThrow();
    this.emitHudSnapshot();
  }

  private spawnBurst(origin: THREE.Vector3, hex: number, count: number, speed = 7): void {
    let spawned = 0;
    for (let i = 0; i < this.debrisPool.length && spawned < count; i++) {
      const p = this.debrisPool[i];
      if (p.active) continue;
      p.active = true;
      p.pos.set(
        origin.x + (Math.random() - 0.5) * 0.6,
        origin.y + 0.6 + Math.random() * 0.6,
        origin.z + (Math.random() - 0.5) * 0.6,
      );
      p.vel.set(
        (Math.random() - 0.5) * speed * 1.6,
        2.5 + Math.random() * speed,
        (Math.random() - 0.5) * speed * 1.6,
      );
      p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.maxLife = 0.55 + Math.random() * 0.45;
      p.life = p.maxLife;
      p.scale = 0.55 + Math.random() * 0.75;
      p.color.setHex(hex);
      spawned++;
    }
  }

  private damageDestructible(prop: DestructibleEntity, amount: number): void {
    if (!prop.alive) return;
    prop.hp -= amount;
    prop.shakeTimer = 0.16;

    if (prop.hp <= 0) {
      prop.alive = false;
      prop.root.visible = false;
      prop.respawnTimer = 26;
      this.stats.propsDestroyed += 1;
      soundEngine.playShatter();
      this.hitstopTimer = 0.04;
      this.trauma = Math.min(1, this.trauma + 0.32);

      const debrisColor =
        prop.kind === 'crystal_boulder'
          ? 0xf43f5e
          : prop.kind === 'timber_crate'
            ? 0x0ea5e9
            : 0xf97316;
      this.spawnBurst(prop.pos, debrisColor, 18, 9);

      if (prop.kind === 'crystal_boulder') {
        this.balls.great += 2;
        this.balls.ultra += 1;
        this.pokedollars += 120;
        if (!this.isMegaActive) {
          this.megaCharge = Math.min(100, this.megaCharge + 28);
        }
        this.grantPartnerXp(28);
        this.addZaPoints(25);
        this.pushEvent('Mega Crystal: +₽120, +28% Mega, +2 Great, +1 Ultra!', 'mega');
        this.recordQuestEvent('shatter_crystal');
      } else if (prop.kind === 'timber_crate') {
        this.balls.poke += 3;
        this.berries += 1;
        this.pokedollars += 80;
        this.grantPartnerXp(18);
        this.addZaPoints(15);
        this.pushEvent('Supply Crate: +₽80, +3 Poké Balls, +1 Berry!', 'loot');
      } else {
        this.pokedollars += 100;
        this.addZaPoints(20);
        this.pushEvent('Holo-Pylon Overloaded! (+₽100)', 'super');
        for (const w of this.wilds) {
          if (w.state === 'ko' || w.state === 'capturing' || !w.engaged) continue;
          if (w.pos.distanceTo(prop.pos) < 11.5) {
            this.applyDamageToWild(w, 46, 'super', 'Holo-Pylon Burst');
          }
        }
      }
      this.emitHudSnapshot();
    } else {
      soundEngine.playImpact(false, false);
      this.spawnBurst(prop.pos, 0xcbd5e1, 5, 4);
    }
  }

  private grantPartnerXp(xp: number): void {
    const active = this.party[this.activePartyIndex];
    if (!active) return;
    const { updated, leveledUp, evolvedFrom, evolvedTo } = awardPokemonXp(active, xp);
    this.party[this.activePartyIndex] = updated;
    if (evolvedTo && evolvedFrom) {
      this.pokedexCaught.add(updated.speciesId);
      this.rebuildPartnerMesh();
      soundEngine.playMegaEvolve();
      const evolvedSp = getSpeciesById(updated.speciesId);
      this.spawnBurst(this.partnerPos, evolvedSp.megaColor, 28, 9);
      this.pushEvent(
        `What?! ${evolvedFrom} evolved into ${evolvedTo} (Lv. ${updated.level})!`,
        'mega',
      );
    } else if (leveledUp) {
      soundEngine.playLevelUp();
      this.spawnBurst(this.partnerPos, 0xfacc15, 20, 8);
      this.pushEvent(`${updated.nickname} reached Lv. ${updated.level}!`, 'level');
    }
  }

  private applyDamageToWild(
    wild: WildEntity,
    damage: number,
    tone: FloatingEvent['tone'],
    labelText: string,
  ): void {
    if (wild.state === 'ko' || wild.state === 'capturing') return;
    wild.hp = Math.max(0, wild.hp - damage);
    wild.hitFlashTimer = 0.1;
    this.refreshWildBadge(wild);

    if (!this.isMegaActive) {
      this.megaCharge = Math.min(100, this.megaCharge + 10);
    }
    this.pushEvent(`${labelText}: -${damage} HP`, tone);

    if (wild.hp <= 0) {
      wild.state = 'ko';
      wild.stateTimer = 0.42;
      wild.telegraphRing.visible = false;
      this.stats.defeatedCount += 1;
      this.royaleWins += 1;
      const xp = wild.level * (wild.isAlpha ? 30 : wild.isGymPokemon ? 26 : 18);
      const money = wild.isAlpha ? 500 : wild.isGymPokemon ? 250 : 120 + wild.level * 12;
      this.pokedollars += money;
      this.grantPartnerXp(xp);
      this.addZaPoints(wild.isAlpha ? 300 : wild.isGymPokemon ? 90 : 55);
      this.hitstopTimer = 0.055;
      this.trauma = Math.min(1, this.trauma + 0.42);
      this.spawnBurst(wild.pos, wild.species.primaryColor, 18, 8);

      if (wild.isGymPokemon && wild.gymId) {
        this.handleGymPokemonDefeated(wild.gymId);
      } else if (wild.isAlpha) {
        this.stats.alphaDefeated = true;
        this.outcomeReason = `Defeated Alpha ${wild.species.name} beneath Lumiose Prism Tower!`;
        this.pushEvent(`Alpha ${wild.species.name} defeated (+₽${money})!`, 'capture');
        setTimeout(() => {
          if (!this.disposed && this.phase === 'playing') {
            this.setPhase('victory');
          }
        }, 900);
      } else {
        this.pushEvent(`Defeated ${wild.species.name} (+₽${money})!`, 'loot');
      }
      this.emitHudSnapshot();
    }
  }

  private handleGymPokemonDefeated(gymId: string): void {
    const gymInst = this.gymInstances.find((g) => g.def.id === gymId);
    if (!gymInst) return;
    const stage = this.gymStages.get(gymId) ?? 0;
    const nextStage = stage + 1;

    if (nextStage < gymInst.def.roster.length) {
      this.gymStages.set(gymId, nextStage);
      const nextMon = gymInst.def.roster[nextStage];
      setTimeout(() => {
        if (this.disposed || this.phase !== 'playing' || this.locationMode !== 'gym') return;
        this.spawnWildPokemon(
          nextMon.speciesId,
          0,
          -3.5,
          nextMon.level,
          false,
          `gym-${gymId}-${nextStage}`,
          { isGymPokemon: true, gymId, engaged: true, indoor: true },
        );
        soundEngine.playTelegraph();
        this.pushEvent(
          `${gymInst.def.leaderName} sent out ${getSpeciesById(nextMon.speciesId).name} (Lv.${nextMon.level})!`,
          'mega',
        );
        this.emitHudSnapshot();
      }, 450);
    } else {
      // Gym Cleared!
      this.activeGymId = null;
      this.gymStages.set(gymId, -1);
      this.clearedGyms.add(gymId);
      this.badges.add(gymInst.def.badgeName);
      this.balls.ultra += 3;
      this.pokedollars += 1500;
      this.megaCharge = 100;
      this.addZaPoints(200);
      this.refreshGymSigns();
      soundEngine.playQuestComplete();
      this.pushEvent(`Earned ${gymInst.def.badgeName} + ₽ 1,500 from ${gymInst.def.leaderName}!`, 'quest');
      this.recordQuestEvent('clear_gym');

      if (this.clearedGyms.size >= LUMIOSE_GYMS.length) {
        this.outcomeReason = 'Conquered all 3 Lumiose Gyms and claimed the Z-A Royale Crown!';
        setTimeout(() => {
          if (!this.disposed && this.phase === 'playing') {
            this.setPhase('victory');
          }
        }, 1100);
      }
    }
  }

  private updateNearbyPrompt(): void {
    if (this.locationMode === 'pokecenter') {
      if (this.playerPos.z > 5.8 && Math.abs(this.playerPos.x) < 3.4) {
        if (!this.starterChosen) {
          this.nearbyPrompt = {
            kind: 'choose_starter',
            id: 'starter-pedestal',
            title: 'Choose a Starter First',
            subtitle: 'Pick your Partner Pokémon at the Center pedestal before heading outside',
            actionLabel: '[B] Choose Starter',
          };
        } else {
          this.nearbyPrompt = {
            kind: 'exit_interior',
            id: 'exit-center',
            title: 'Exit to Lumiose City',
            subtitle: 'Step outside onto Centrico Boulevard',
            actionLabel: '[B] Go Outside',
          };
        }
        return;
      }
      if (this.playerPos.distanceTo(new THREE.Vector3(-6.2, 0, -3.6)) < 4.4) {
        this.nearbyPrompt = {
          kind: 'quest_board',
          id: 'quest-board',
          title: 'Lumiose Quest Board',
          subtitle: 'View Missions, Gym Progress, Houses & Pokédex',
          actionLabel: '[B] Open Quests',
        };
        return;
      }
      if (this.playerPos.distanceTo(new THREE.Vector3(6.8, 0, -3.6)) < 4.2) {
        this.nearbyPrompt = {
          kind: 'pokemon_center',
          id: this.activeInteriorId ?? 'center',
          title: `${this.activeInteriorName} · Poké Mart`,
          subtitle: 'Heal Party & Spend ₽ on Poké Balls & Berries',
          actionLabel: '[B] Open Mart',
        };
        return;
      }
      if (
        !this.starterChosen &&
        this.playerPos.z > -2.1 &&
        this.playerPos.distanceTo(new THREE.Vector3(0, 0, -0.95)) < 5.6
      ) {
        this.nearbyPrompt = {
          kind: 'choose_starter',
          id: 'starter-pedestal',
          title: 'Lumiose Starter Showcase',
          subtitle: 'Choose Pichu, Riolu, Froakie, or Scorbunny',
          actionLabel: '[B] Choose Starter',
        };
        return;
      }
      if (this.playerPos.distanceTo(new THREE.Vector3(0, 0, -3.2)) < 5.2) {
        this.nearbyPrompt = {
          kind: 'pokemon_center',
          id: this.activeInteriorId ?? 'center',
          title: this.activeInteriorName,
          subtitle: 'Nurse Joy: Restore full party & open Poké Mart',
          actionLabel: '[B] Talk to Nurse Joy',
        };
        return;
      }
      this.nearbyPrompt = null;
      return;
    }

    if (this.locationMode === 'gym') {
      if (!this.activeGymId && this.playerPos.z > 9.4 && Math.abs(this.playerPos.x) < 3.6) {
        this.nearbyPrompt = {
          kind: 'exit_interior',
          id: 'exit-gym',
          title: 'Exit Gym Building',
          subtitle: 'Return to Lumiose City',
          actionLabel: '[B] Go Outside',
        };
        return;
      }
      if (!this.activeGymId) {
        const gym = this.gymInstances.find((g) => g.def.id === this.activeInteriorId);
        if (gym && !this.clearedGyms.has(gym.def.id) && this.playerPos.z < 6.0) {
          this.nearbyPrompt = {
            kind: 'gym',
            id: gym.def.id,
            title: `${gym.def.name} · Leader ${gym.def.leaderName}`,
            subtitle: `${gym.def.specialty} Gym · ${gym.def.roster.length} Pokémon`,
            actionLabel: `[B] Battle ${gym.def.leaderName}`,
          };
          return;
        }
      }
      this.nearbyPrompt = null;
      return;
    }

    if (this.locationMode === 'house') {
      if (this.playerPos.z > 4.8 && Math.abs(this.playerPos.x) < 3.2) {
        this.nearbyPrompt = {
          kind: 'exit_interior',
          id: 'exit-house',
          title: 'Exit Home',
          subtitle: 'Step outside into Lumiose City',
          actionLabel: '[B] Go Outside',
        };
        return;
      }
      if (this.playerPos.distanceTo(new THREE.Vector3(-5.8, 0, -4.4)) < 4.4) {
        this.nearbyPrompt = {
          kind: 'house_bed',
          id: 'house-bed',
          title: 'Cozy Trainer Bed',
          subtitle: 'Rest to restore your party to 100% HP',
          actionLabel: '[B] Rest & Heal',
        };
        return;
      }
      this.nearbyPrompt = null;
      return;
    }

    // Overworld prompts:
    for (const pc of this.pokeCenters) {
      if (this.playerPos.distanceTo(pc.padPos) < 5.6 || this.playerPos.distanceTo(pc.pos) < 8.6) {
        this.nearbyPrompt = {
          kind: 'enter_pokecenter',
          id: pc.id,
          title: pc.name,
          subtitle: 'Nurse Joy, Poké Mart & Quest Board inside',
          actionLabel: '[B] Enter Center',
        };
        return;
      }
    }

    for (const gym of this.gymInstances) {
      if (this.playerPos.distanceTo(gym.entryPos) < 6.4 || this.playerPos.distanceTo(gym.pos) < 12.2) {
        this.nearbyPrompt = {
          kind: 'enter_gym',
          id: gym.def.id,
          title: gym.def.name,
          subtitle: `Leader ${gym.def.leaderName} · ${gym.def.specialty} Gym Building`,
          actionLabel: `[B] Enter Gym`,
        };
        return;
      }
    }

    for (const h of this.houseInstances) {
      if (this.playerPos.distanceTo(h.porchPos) < 5.6 || this.playerPos.distanceTo(h.pos) < 8.8) {
        const owned = this.ownedHouseIds.has(h.def.id);
        this.nearbyPrompt = owned
          ? {
              kind: 'enter_house',
              id: h.def.id,
              title: h.def.name,
              subtitle: `${h.def.district} · Your Home`,
              actionLabel: '[B] Enter Home',
            }
          : {
              kind: 'house_for_sale',
              id: h.def.id,
              title: `${h.def.name} · ₽ ${h.def.price.toLocaleString()}`,
              subtitle: `${h.def.district} · Lumiose Real Estate`,
              actionLabel: '[B] Inspect / Buy',
            };
        return;
      }
    }

    if (this.lockedWild && !this.lockedWild.engaged && !this.lockedWild.isGymPokemon) {
      if (this.playerPos.distanceTo(this.lockedWild.pos) < 28) {
        this.nearbyPrompt = {
          kind: 'wild_challenge',
          id: this.lockedWild.uid,
          title: `Lv.${this.lockedWild.level} ${this.lockedWild.species.name}`,
          subtitle: 'Peaceful · Attack or Challenge to start battle',
          actionLabel: '[B] Challenge',
        };
        return;
      }
    }

    this.nearbyPrompt = null;
  }

  private updateRayTarget(): void {
    _rayDir.set(0, 0, -1).applyEuler(this.camera.rotation).normalize();

    let bestWild: WildEntity | null = null;
    let bestWildScore = 0.9;
    if (this.locationMode === 'overworld' || this.locationMode === 'gym') {
      for (const w of this.wilds) {
        if (w.state === 'ko' || w.state === 'capturing') continue;
        if (this.locationMode === 'gym' ? !w.isGymPokemon : w.isGymPokemon) continue;
        _v1.copy(w.pos).add(new THREE.Vector3(0, 0.9, 0)).sub(this.camera.position);
        const dist = _v1.length();
        if (dist > 44) continue;
        _v1.divideScalar(dist);
        const dot = _v1.dot(_rayDir);
        if (dot > bestWildScore) {
          bestWildScore = dot;
          bestWild = w;
        }
      }
    }

    let bestProp: DestructibleEntity | null = null;
    let bestPropScore = 0.92;
    if (!bestWild && this.locationMode === 'overworld') {
      for (const p of this.destructibles) {
        if (!p.alive) continue;
        _v1.copy(p.pos).add(new THREE.Vector3(0, 0.85, 0)).sub(this.camera.position);
        const dist = _v1.length();
        if (dist > 38) continue;
        _v1.divideScalar(dist);
        const dot = _v1.dot(_rayDir);
        if (dot > bestPropScore) {
          bestPropScore = dot;
          bestProp = p;
        }
      }
    }

    this.lockedWild = bestWild;
    this.lockedProp = bestProp;

    if (bestWild) {
      const catchPct = bestWild.isGymPokemon
        ? 0
        : Math.round(
            calculateCatchProbability({
              species: bestWild.species,
              hp: bestWild.hp,
              maxHp: bestWild.maxHp,
              ball: this.selectedBall,
              weather: this.weatherSystem.currentWeather,
            }) * 100,
          );
      this.currentTarget = {
        kind: bestWild.isGymPokemon ? 'gym_pokemon' : 'pokemon',
        name: `${bestWild.isAlpha ? 'Alpha ' : bestWild.isGymPokemon ? 'Gym ' : ''}${bestWild.species.name}`,
        subtitle: `Gen ${bestWild.species.generation} · ${bestWild.species.types.join(' / ')} · ${bestWild.engaged ? 'In Battle' : 'Peaceful'}`,
        hp: bestWild.hp,
        maxHp: bestWild.maxHp,
        generation: bestWild.species.generation,
        types: bestWild.species.types,
        level: bestWild.level,
        catchPreviewPct: catchPct,
        isAlpha: bestWild.isAlpha,
        engaged: bestWild.engaged,
        activeMoveName: bestWild.state === 'windup' ? bestWild.species.moves[0].name : undefined,
      };
    } else if (bestProp) {
      this.currentTarget = {
        kind: 'destructible',
        name: bestProp.name,
        subtitle: 'Destructible · Smash for Mega Energy & Balls',
        hp: bestProp.hp,
        maxHp: bestProp.maxHp,
      };
    } else {
      this.currentTarget = null;
    }
  }

  private stepSimulation(dt: number): void {
    if (this.phase === 'title') {
      const t = performance.now() * 0.00022;
      const camX = Math.sin(t) * 60;
      const camZ = Math.cos(t) * 60 - 8;
      const groundY = groundHeightAt(camX, camZ);
      this.camera.position.set(camX, groundY + 27.5, camZ);
      this.camera.lookAt(0, groundHeightAt(0, -12) + 10.5, -12);
      this.weatherSystem.update(dt, this.camera.position, this.scene, this.sunLight, this.hemiLight);
      this.animateAmbientActors(dt);
      return;
    }

    if (this.phase !== 'playing') return;

    this.elapsedSeconds += dt;
    this.stats.elapsedSeconds = Math.floor(this.elapsedSeconds);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.updateDebrisAndTrauma(dt);
      return;
    }

    if (this.locationMode === 'overworld') {
      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        this.cycleWeather();
      }
      this.weatherSystem.update(
        dt,
        this.playerPos,
        this.scene,
        this.sunLight,
        this.hemiLight,
        () => {
          soundEngine.playThunder();
          this.trauma = Math.min(1, this.trauma + 0.2);
        },
      );
    }

    if (this.vsBannerTimer > 0) {
      this.vsBannerTimer = Math.max(0, this.vsBannerTimer - dt);
      if (this.vsBannerTimer <= 0) {
        this.vsBanner = null;
      }
    }

    if (this.partnerCastTimer > 0) {
      this.partnerCastTimer = Math.max(0, this.partnerCastTimer - dt);
      if (this.partnerCastTimer <= 0) {
        this.partnerCastLabel = null;
        if (this.partnerCastBadge) this.partnerCastBadge.sprite.visible = false;
      }
    }

    if (this.isMegaActive) {
      this.megaTimer -= dt;
      if (this.megaTimer <= 0) {
        this.isMegaActive = false;
        this.megaTimer = 0;
        if (this.partnerMegaRing) this.partnerMegaRing.visible = false;
        if (this.partnerMegaHalo) this.partnerMegaHalo.visible = false;
        this.pushEvent('Mega Evolution subsided.', 'loot');
      }
    } else {
      this.megaCharge = Math.min(100, this.megaCharge + dt * 3.8);
    }

    const cdRate = this.isMegaActive ? 1.43 : 1.0;
    for (let i = 0; i < 4; i++) {
      this.moveCds[i] = Math.max(0, this.moveCds[i] - dt * cdRate);
    }
    this.dodgeCd = Math.max(0, this.dodgeCd - dt);
    this.guardTimer = Math.max(0, this.guardTimer - dt);
    this.throwAnimTimer = Math.max(0, this.throwAnimTimer - dt);

    // Pause character movement while conversing with Nurse Joy or inspecting a House
    if (this.nurseJoyCenterName || this.houseModalTarget) {
      this.animateAmbientActors(dt);
      return;
    }

    if (this.heldKeys.has('ArrowLeft')) this.yaw += 1.9 * dt;
    if (this.heldKeys.has('ArrowRight')) this.yaw -= 1.9 * dt;
    if (this.heldKeys.has('ArrowUp')) this.pitch = Math.min(0.55, this.pitch + 1.3 * dt);
    if (this.heldKeys.has('ArrowDown')) this.pitch = Math.max(-0.82, this.pitch - 1.3 * dt);

    // Movement relative to camera yaw
    const moveZ = (this.heldKeys.has('KeyW') ? 1 : 0) - (this.heldKeys.has('KeyS') ? 1 : 0);
    const moveX = (this.heldKeys.has('KeyD') ? 1 : 0) - (this.heldKeys.has('KeyA') ? 1 : 0);

    _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    _v1.set(0, 0, 0).addScaledVector(_forward, moveZ).addScaledVector(_right, moveX);
    if (_v1.lengthSq() > 0) _v1.normalize();

    const sprint = this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight');
    const speed = sprint ? 14.5 : 9.8;
    const accel = 1 - Math.exp(-12 * dt);
    this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, _v1.x * speed, accel);
    this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, _v1.z * speed, accel);

    if (this.onGround) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      if (this.coyoteTimer > 0) {
        this.playerVel.y = 8.4;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        soundEngine.playJump();
      }
    }
    this.playerVel.y -= 21 * dt;

    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.z += this.playerVel.z * dt;
    this.playerPos.y += this.playerVel.y * dt;

    if (this.locationMode === 'overworld') {
      this.resolveBuildingCollision(this.playerPos, 1.0);
      const clamped = clampPlayableXZ(this.playerPos.x, this.playerPos.z);
      this.playerPos.x = clamped.x;
      this.playerPos.z = clamped.z;
    } else if (this.locationMode === 'pokecenter') {
      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -10.8, 10.8);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -3.9, 8.2);
      if (this.interiorStarterShowcase?.visible) {
        // Keep trainer outside the 3D starter showcase table footprint
        const dx = this.playerPos.x;
        const dz = this.playerPos.z - -0.95;
        if (Math.abs(dx) < 3.25 && Math.abs(dz) < 1.2) {
          if (1.2 - Math.abs(dz) < 3.25 - Math.abs(dx)) {
            this.playerPos.z = -0.95 + (dz >= 0 ? 1.2 : -1.2);
          } else {
            this.playerPos.x = dx >= 0 ? 3.25 : -3.25;
          }
        }
      }
    } else if (this.locationMode === 'gym') {
      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -14.8, 14.8);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -11.8, 12.2);
    } else {
      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -8.8, 8.8);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -6.8, 7.2);
    }

    const floorY = this.groundAtCurrentMode(this.playerPos.x, this.playerPos.z);
    if (this.playerPos.y <= floorY) {
      this.playerPos.y = floorY;
      this.playerVel.y = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }

    // Auto-exit when walking directly onto indoor exit doorway threshold
    if (
      (this.locationMode === 'pokecenter' && this.playerPos.z >= 7.75 && Math.abs(this.playerPos.x) < 2.0) ||
      (this.locationMode === 'gym' && !this.activeGymId && this.playerPos.z >= 11.7 && Math.abs(this.playerPos.x) < 2.0) ||
      (this.locationMode === 'house' && this.playerPos.z >= 6.75 && Math.abs(this.playerPos.x) < 1.9)
    ) {
      if (this.locationMode === 'pokecenter' && !this.starterChosen) {
        this.playerPos.z = 7.2;
        this.pushEvent('Choose your starter Pokémon at the Center pedestal first!', 'quest');
        this.openStarterModal();
      } else {
        this.exitInterior();
        return;
      }
    }

    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.onGround && horizSpeed > 0.6) {
      this.walkDist += horizSpeed * dt;
      soundEngine.playFootstep();
    }

    // Animate Third-Person Trainer Character
    if (horizSpeed > 0.45) {
      const targetTrainerYaw = Math.atan2(this.playerVel.x, this.playerVel.z);
      let diff = targetTrainerYaw - this.trainerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.trainerYaw += diff * (1 - Math.exp(-12 * dt));
    } else {
      const aimYaw = this.yaw + Math.PI;
      let diff = aimYaw - this.trainerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.trainerYaw += diff * (1 - Math.exp(-8 * dt));
    }

    this.trainerMesh.root.position.copy(this.playerPos);
    this.trainerMesh.root.rotation.y = this.trainerYaw;
    const stride = this.onGround && horizSpeed > 0.6 ? Math.sin(this.walkDist * 1.8) * 0.6 : 0;
    this.trainerMesh.leftLeg.rotation.x = stride;
    this.trainerMesh.rightLeg.rotation.x = -stride;
    this.trainerMesh.leftArm.rotation.x = -stride * 0.7;
    this.trainerMesh.rightArm.rotation.x =
      this.throwAnimTimer > 0 ? -1.4 : stride * 0.7;

    // Third-Person Over-the-Shoulder Camera
    const camDist = this.locationMode === 'overworld' ? 5.4 : 4.2;
    const shoulderOffset = 0.72;
    const lookSinY = Math.sin(this.yaw);
    const lookCosY = Math.cos(this.yaw);
    const pitchCos = Math.cos(this.pitch);
    const pitchSin = Math.sin(this.pitch);

    let camX =
      this.playerPos.x +
      lookSinY * camDist * pitchCos +
      lookCosY * shoulderOffset;
    let camZ =
      this.playerPos.z +
      lookCosY * camDist * pitchCos -
      lookSinY * shoulderOffset;
    const rawCamY = this.playerPos.y + 2.2 - pitchSin * camDist * 0.78;
    const camGround = this.groundAtCurrentMode(camX, camZ);
    let camY = Math.max(camGround + 0.9, rawCamY);

    if (this.locationMode === 'overworld') {
      _v2.set(camX, camY, camZ);
      this.resolveBuildingCollision(_v2, 0.85);
      camX = _v2.x;
      camZ = _v2.z;
      const camGroundAfter = this.groundAtCurrentMode(camX, camZ);
      camY = Math.max(camGroundAfter + 0.9, camY);
    } else if (this.locationMode === 'pokecenter') {
      camX = THREE.MathUtils.clamp(camX, -11.0, 11.0);
      camZ = THREE.MathUtils.clamp(camZ, -8.0, 8.2);
      camY = Math.min(5.8, camY);
    } else if (this.locationMode === 'gym') {
      camX = THREE.MathUtils.clamp(camX, -15.0, 15.0);
      camZ = THREE.MathUtils.clamp(camZ, -12.0, 12.2);
      camY = Math.min(8.2, camY);
    } else if (this.locationMode === 'house') {
      camX = THREE.MathUtils.clamp(camX, -9.1, 9.1);
      camZ = THREE.MathUtils.clamp(camZ, -7.1, 7.2);
      camY = Math.min(5.6, camY);
    }

    const shakeAmt = this.trauma * this.trauma * 0.06;
    this.camera.position.set(camX, camY, camZ);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw + (Math.random() - 0.5) * shakeAmt;
    this.camera.rotation.x = this.pitch + (Math.random() - 0.5) * shakeAmt;
    this.camera.rotation.z = 0;

    this.sunLight.position.set(this.playerPos.x + 42, 68, this.playerPos.z + 32);
    this.sunLight.target.position.copy(this.playerPos);

    this.updatePartner(dt);
    this.updateWilds(dt);
    if (this.locationMode === 'overworld') {
      this.updateDestructibles(dt);
    }
    this.updateProjectiles(dt);
    this.updateAoeAndBeams(dt);
    this.updatePokeballs(dt);
    this.updateDebrisAndTrauma(dt);
    this.animateAmbientActors(dt);
    this.updateRayTarget();
    this.updateNearbyPrompt();

    const now = performance.now();
    this.events = this.events.filter((ev) => now - ev.timestamp < 3600);
    this.justPressed.clear();
  }

  private applyRigAnimation(
    rig: PokemonAnimRig,
    bodyGroup: THREE.Group,
    baseScale: number,
    pose: ReturnType<typeof computeCompanionLimbPose>,
    attackAnim = 0,
  ): void {
    const atkScale = 1 + attackAnim * 0.55;
    bodyGroup.position.y = pose.bodyOffsetY;
    bodyGroup.rotation.set(pose.bodyPitch, pose.bodyYawOffset, pose.bodyRoll);
    bodyGroup.scale.set(
      baseScale * atkScale,
      baseScale * (1 - attackAnim * 0.18),
      baseScale * atkScale,
    );

    if (rig.headGroup) {
      rig.headGroup.rotation.y = pose.headYaw;
      rig.headGroup.rotation.x = pose.headPitch;
    }
    if (rig.leftLeg) rig.leftLeg.rotation.x = pose.leftLegX;
    if (rig.rightLeg) rig.rightLeg.rotation.x = pose.rightLegX;
    if (rig.frontLeftLeg) rig.frontLeftLeg.rotation.x = pose.frontLeftLegX;
    if (rig.frontRightLeg) rig.frontRightLeg.rotation.x = pose.frontRightLegX;
    if (rig.backLeftLeg) rig.backLeftLeg.rotation.x = pose.backLeftLegX;
    if (rig.backRightLeg) rig.backRightLeg.rotation.x = pose.backRightLegX;
    if (rig.leftArm) rig.leftArm.rotation.x = pose.leftArmX;
    if (rig.rightArm) rig.rightArm.rotation.x = pose.rightArmX;
    if (rig.leftWing) rig.leftWing.rotation.z = pose.leftWingFlap;
    if (rig.rightWing) rig.rightWing.rotation.z = pose.rightWingFlap;
    if (rig.tail) {
      rig.tail.rotation.y = pose.tailYaw;
      rig.tail.rotation.x = pose.tailPitch;
    }
  }

  private updatePartner(dt: number): void {
    const active = this.party[this.activePartyIndex];
    if (!this.partnerMesh || !active) return;

    const sp = getSpeciesById(active.speciesId);
    const gait = getCompanionGaitStyle(sp.id, sp.silhouette);
    const timeSec = performance.now() * 0.001;
    const playerSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (playerSpeed > 0.45) {
      this.playerIdleTimer = 0;
    } else {
      this.playerIdleTimer += dt;
    }

    const followPlayerMotion = playerSpeed > 0.45 || this.playerIdleTimer < 0.85;
    const offsetCfg = computeCompanionTargetOffset(gait, timeSec, followPlayerMotion);

    _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    if (this.partnerDashTimer > 0) {
      this.partnerDashTimer = Math.max(0, this.partnerDashTimer - dt);
    } else {
      this.partnerDashOffset.lerp(_v2.set(0, 0, 0), 1 - Math.exp(-8 * dt));
    }

    const indoorScale = this.locationMode === 'overworld' ? 1 : 0.72;
    const targetPos = _v1
      .copy(this.playerPos)
      .addScaledVector(_forward, offsetCfg.forwardOffset * indoorScale)
      .addScaledVector(_right, offsetCfg.rightOffset * indoorScale)
      .add(this.partnerDashOffset);

    if (this.locationMode === 'pokecenter') {
      targetPos.x = THREE.MathUtils.clamp(targetPos.x, -9.4, 9.4);
      targetPos.z = THREE.MathUtils.clamp(targetPos.z, -2.8, 7.0);
    } else if (this.locationMode === 'gym') {
      targetPos.x = THREE.MathUtils.clamp(targetPos.x, -13.2, 13.2);
      targetPos.z = THREE.MathUtils.clamp(targetPos.z, -10.2, 10.6);
    } else if (this.locationMode === 'house') {
      targetPos.x = THREE.MathUtils.clamp(targetPos.x, -7.4, 7.4);
      targetPos.z = THREE.MathUtils.clamp(targetPos.z, -5.4, 5.8);
    }

    const prevX = this.partnerPos.x;
    const prevZ = this.partnerPos.z;
    const followRate = this.partnerDashTimer > 0 ? 16 : offsetCfg.followResponsiveness;
    const followAlpha = 1 - Math.exp(-followRate * dt);
    this.partnerPos.x = THREE.MathUtils.lerp(this.partnerPos.x, targetPos.x, followAlpha);
    this.partnerPos.z = THREE.MathUtils.lerp(this.partnerPos.z, targetPos.z, followAlpha);
    if (this.locationMode === 'overworld') {
      this.resolveBuildingCollision(this.partnerPos, 0.85);
    } else if (this.locationMode === 'pokecenter') {
      this.partnerPos.x = THREE.MathUtils.clamp(this.partnerPos.x, -9.6, 9.6);
      this.partnerPos.z = THREE.MathUtils.clamp(this.partnerPos.z, -3.0, 7.2);
    } else if (this.locationMode === 'gym') {
      this.partnerPos.x = THREE.MathUtils.clamp(this.partnerPos.x, -13.5, 13.5);
      this.partnerPos.z = THREE.MathUtils.clamp(this.partnerPos.z, -10.5, 10.8);
    } else {
      this.partnerPos.x = THREE.MathUtils.clamp(this.partnerPos.x, -7.6, 7.6);
      this.partnerPos.z = THREE.MathUtils.clamp(this.partnerPos.z, -5.6, 6.0);
    }

    const groundY = this.groundAtCurrentMode(this.partnerPos.x, this.partnerPos.z);
    this.partnerPos.y = THREE.MathUtils.lerp(this.partnerPos.y, groundY, 1 - Math.exp(-10 * dt));

    const vx = (this.partnerPos.x - prevX) / Math.max(0.001, dt);
    const vz = (this.partnerPos.z - prevZ) / Math.max(0.001, dt);
    const partnerSpeed = Math.hypot(vx, vz);
    this.partnerWalkDist += partnerSpeed * dt;

    let yawDiff = 0;
    if (this.partnerAttackAnim > 0) {
      this.partnerAttackAnim = Math.max(0, this.partnerAttackAnim - dt);
    } else {
      const desiredYaw =
        partnerSpeed > 0.48
          ? Math.atan2(vx, vz)
          : this.yaw + Math.PI + Math.sin(timeSec * 0.9) * 0.22;
      yawDiff = desiredYaw - this.partnerYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      this.partnerYaw += yawDiff * (1 - Math.exp(-8.5 * dt));
    }

    const desiredBank = THREE.MathUtils.clamp(-yawDiff * offsetCfg.bankFactor, -0.34, 0.34);
    this.partnerBank = THREE.MathUtils.lerp(this.partnerBank, desiredBank, 1 - Math.exp(-9 * dt));

    this.partnerMesh.root.position.copy(this.partnerPos);
    this.partnerMesh.root.rotation.y = this.partnerYaw;

    const megaMult = this.isMegaActive ? 1.22 : 1.0;
    const pose = computeCompanionLimbPose(
      gait,
      timeSec,
      this.partnerWalkDist,
      partnerSpeed,
      this.partnerBank,
    );
    this.applyRigAnimation(
      this.partnerMesh.rig,
      this.partnerMesh.bodyGroup,
      sp.scale * megaMult,
      pose,
      this.partnerAttackAnim,
    );

    const t = timeSec * 5;
    if (this.partnerMegaRing && this.isMegaActive) {
      this.partnerMegaRing.rotation.z += dt * 3.2;
      const pulse = 1 + Math.sin(t * 2) * 0.08;
      this.partnerMegaRing.scale.setScalar(pulse);
    }
    if (this.partnerMegaHalo && this.isMegaActive) {
      this.partnerMegaHalo.rotation.y += dt * 2.5;
      this.partnerMegaHalo.position.y = 2.05 * sp.scale * megaMult + Math.sin(t) * 0.1;
    }

    if (this.partnerHitFlash > 0) {
      this.partnerHitFlash = Math.max(0, this.partnerHitFlash - dt);
      for (const m of this.partnerMesh.hitMeshes) {
        (m.material as THREE.MeshStandardMaterial).emissive.setHex(
          this.partnerHitFlash > 0 ? 0xffffff : 0x000000,
        );
      }
    }
  }

  private updateWilds(dt: number): void {
    if (this.locationMode === 'pokecenter' || this.locationMode === 'house') {
      this.alertLevel = 'none';
      return;
    }

    let activeAttackers = 0;
    let anyCombat = Boolean(this.activeGymId);
    let anySpotted = false;
    for (const w of this.wilds) {
      if (this.locationMode === 'gym' ? !w.isGymPokemon : w.isGymPokemon) continue;
      if (w.engaged && (w.state === 'windup' || w.state === 'lunge')) activeAttackers++;
      if (w.engaged && w.state !== 'ko') anyCombat = true;
      else if (w.state !== 'ko' && w.pos.distanceTo(this.playerPos) < 15) anySpotted = true;
    }
    this.alertLevel = anyCombat ? 'combat' : anySpotted ? 'spotted' : 'none';

    for (let i = this.wilds.length - 1; i >= 0; i--) {
      const w = this.wilds[i];
      if (this.locationMode === 'gym' ? !w.isGymPokemon : w.isGymPokemon) continue;

      if (w.hitFlashTimer > 0) {
        w.hitFlashTimer = Math.max(0, w.hitFlashTimer - dt);
        for (const m of w.hitMeshes) {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (w.hitFlashTimer > 0) {
            mat.emissive.setHex(0xffffff);
            mat.emissiveIntensity = 0.85;
          } else {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        }
      }

      if (w.state === 'ko') {
        w.stateTimer -= dt;
        const p = Math.max(0, w.stateTimer / 0.42);
        w.bodyGroup.rotation.x = (1 - p) * 1.4;
        w.bodyGroup.scale.setScalar(w.species.scale * (w.isAlpha || w.isGymPokemon ? 1.38 : 1) * p);
        if (w.stateTimer <= 0) {
          const wasGym = w.isGymPokemon;
          w.root.parent?.remove(w.root);
          this.wilds.splice(i, 1);
          if (!wasGym) {
            const nextSp = POKEMON_SPECIES[Math.floor(Math.random() * POKEMON_SPECIES.length)];
            const wz = LUMIOSE_WILD_ZONES[Math.floor(Math.random() * LUMIOSE_WILD_ZONES.length)];
            const ang = Math.random() * Math.PI * 2;
            const rad = 4 + Math.random() * (wz.radius - 6);
            this.spawnWildPokemon(
              nextSp.id,
              wz.center.x + Math.cos(ang) * rad,
              wz.center.z + Math.sin(ang) * rad,
              4 + Math.floor(Math.random() * 5),
              false,
            );
          }
        }
        continue;
      }

      if (w.state === 'capturing') {
        w.bodyGroup.scale.multiplyScalar(Math.max(0.05, 1 - dt * 5));
        continue;
      }

      const distToPlayer = w.pos.distanceTo(this.playerPos);

      // Disengage peaceful wild if player walks far away
      if (w.engaged && !w.isGymPokemon && distToPlayer > 34) {
        w.engaged = false;
        w.state = 'roam';
        this.refreshWildBadge(w);
      }

      // Scale/show level badge cleanly based on proximity
      w.badgeSprite.visible = distToPlayer < 46;

      if (w.aiCooldown > 0) w.aiCooldown -= dt;

      if (w.state === 'roam') {
        if (w.engaged && distToPlayer < 32) {
          const target = this.partnerPos;
          const dx = target.x - w.pos.x;
          const dz = target.z - w.pos.z;
          w.yaw = Math.atan2(dx, dz);

          const distToTarget = Math.hypot(dx, dz);
          if (w.species.policy === 'charger') {
            if (distToTarget > 4.2) {
              w.vel.set((dx / distToTarget) * w.species.baseSpd * 0.55, 0, (dz / distToTarget) * w.species.baseSpd * 0.55);
            } else {
              w.vel.set(0, 0, 0);
            }
          } else if (w.species.policy === 'kiter') {
            const desired = 12.5;
            const radial = distToTarget > desired + 2 ? 1 : distToTarget < desired - 2 ? -1 : 0;
            const nx = dx / Math.max(0.1, distToTarget);
            const nz = dz / Math.max(0.1, distToTarget);
            w.vel.set(
              (nx * radial - nz * 0.7 * w.orbitDir) * w.species.baseSpd * 0.45,
              0,
              (nz * radial + nx * 0.7 * w.orbitDir) * w.species.baseSpd * 0.45,
            );
          } else {
            const nx = dx / Math.max(0.1, distToTarget);
            const nz = dz / Math.max(0.1, distToTarget);
            w.vel.set(
              (nx * 0.5 - nz * w.orbitDir) * w.species.baseSpd * 0.62,
              0,
              (nz * 0.5 + nx * w.orbitDir) * w.species.baseSpd * 0.62,
            );
          }

          if (w.aiCooldown <= 0 && activeAttackers < 2 && distToTarget < 20) {
            w.state = 'windup';
            w.stateTimer = 0.68;
            activeAttackers++;
            this.refreshWildBadge(w);
            soundEngine.playTelegraph();
          }
        } else {
          // Peaceful roam (never attacks unless engaged!)
          w.stateTimer -= dt;
          if (w.stateTimer <= 0) {
            w.stateTimer = 2.5 + Math.random() * 3.5;
            w.orbitDir *= -1;
            const rx = THREE.MathUtils.clamp(w.pos.x + (Math.random() - 0.5) * 14, -PLAYABLE_RADIUS + 10, PLAYABLE_RADIUS - 10);
            const rz = THREE.MathUtils.clamp(w.pos.z + (Math.random() - 0.5) * 14, -PLAYABLE_RADIUS + 10, PLAYABLE_RADIUS - 10);
            w.roamTarget.set(rx, groundHeightAt(rx, rz), rz);
          }
          _v1.subVectors(w.roamTarget, w.pos);
          _v1.y = 0;
          if (_v1.length() > 1.2) {
            _v1.normalize();
            w.vel.copy(_v1).multiplyScalar(2.4);
            w.yaw = Math.atan2(_v1.x, _v1.z);
          } else {
            w.vel.set(0, 0, 0);
          }
        }
      } else if (w.state === 'windup') {
        w.vel.multiplyScalar(0.85);
        w.stateTimer -= dt;
        const ringMat = w.telegraphRing.material as THREE.MeshBasicMaterial;
        ringMat.opacity = 0.72;
        const pulse = 1 + Math.sin(performance.now() * 0.025) * 0.16;
        w.telegraphRing.scale.setScalar(pulse);
        w.bodyGroup.position.y = -0.14;

        if (w.stateTimer <= 0) {
          ringMat.opacity = 0;
          w.bodyGroup.position.y = 0;
          w.state = 'lunge';
          w.stateTimer = 0.35;
          const dx = this.partnerPos.x - w.pos.x;
          const dz = this.partnerPos.z - w.pos.z;
          const dist = Math.max(0.1, Math.hypot(dx, dz));
          w.yaw = Math.atan2(dx, dz);

          if (w.species.policy === 'kiter') {
            this.fireWildProjectile(w);
          } else {
            w.vel.set((dx / dist) * 18, 0, (dz / dist) * 18);
          }
        }
      } else if (w.state === 'lunge') {
        w.stateTimer -= dt;
        if (w.species.policy !== 'kiter' && w.pos.distanceTo(this.partnerPos) < 2.3) {
          this.damageActivePartner(w);
          w.state = 'recover';
          w.stateTimer = 0.7;
          w.aiCooldown = 2.4 + Math.random() * 1.4;
          this.refreshWildBadge(w);
        }
        if (w.stateTimer <= 0) {
          w.state = 'recover';
          w.stateTimer = 0.65;
          w.aiCooldown = 2.3 + Math.random() * 1.5;
          this.refreshWildBadge(w);
        }
      } else if (w.state === 'recover') {
        w.vel.multiplyScalar(0.85);
        w.stateTimer -= dt;
        if (w.stateTimer <= 0) {
          w.state = 'roam';
        }
      }

      w.pos.x += w.vel.x * dt;
      w.pos.z += w.vel.z * dt;
      if (this.locationMode === 'gym') {
        w.pos.x = THREE.MathUtils.clamp(w.pos.x, -13.5, 13.5);
        w.pos.z = THREE.MathUtils.clamp(w.pos.z, -10.5, 10.5);
        w.pos.y = 0;
      } else {
        this.resolveBuildingCollision(w.pos, 0.9 * w.species.scale);
        const cl = clampPlayableXZ(w.pos.x, w.pos.z);
        w.pos.x = cl.x;
        w.pos.z = cl.z;
        w.pos.y = groundHeightAt(w.pos.x, w.pos.z);
      }

      const wildSpeed = Math.hypot(w.vel.x, w.vel.z);
      w.walkDist += wildSpeed * dt;
      w.root.position.copy(w.pos);
      w.root.rotation.y = w.yaw;
      if (w.state === 'roam') {
        const wGait = getCompanionGaitStyle(w.species.id, w.species.silhouette);
        const wScale = w.species.scale * (w.isAlpha || w.isGymPokemon ? 1.38 : 1.0);
        const wPose = computeCompanionLimbPose(
          wGait,
          performance.now() * 0.001 + i * 0.7,
          w.walkDist,
          wildSpeed,
          0,
        );
        this.applyRigAnimation(w.rig, w.bodyGroup, wScale, wPose, 0);
      }
    }
  }

  private fireWildProjectile(wild: WildEntity): void {
    const proj = this.projectiles.find((p) => !p.active);
    if (!proj) return;
    const origin = _v1.copy(wild.pos).add(new THREE.Vector3(0, 1.0, 0));
    const dir = _v3.subVectors(this.partnerPos, wild.pos).normalize();
    const signatureMove = wild.species.moves[0];

    proj.active = true;
    proj.fromPartner = false;
    proj.pos.copy(origin);
    proj.vel.copy(dir).multiplyScalar(17);
    proj.life = 1.6;
    proj.radius = 0.5;
    proj.damage = Math.round(wild.species.baseAtk * 0.55);
    proj.propDamage = 24;
    proj.moveName = signatureMove.name;
    proj.moveType = signatureMove.type;
    proj.colorHex = signatureMove.colorHex;

    proj.mesh.position.copy(origin);
    proj.mesh.scale.setScalar(0.85);
    const mat = proj.mesh.material as THREE.MeshStandardMaterial;
    mat.color.setHex(proj.colorHex);
    mat.emissive.setHex(proj.colorHex);
    proj.mesh.visible = true;
  }

  private damageActivePartner(attacker: WildEntity): void {
    if (this.guardTimer > 0) {
      this.pushEvent('Guarded incoming attack!', 'loot');
      soundEngine.playImpact(false, false);
      return;
    }
    const active = this.party[this.activePartyIndex];
    if (!active) return;
    const activeSp = getSpeciesById(active.speciesId);

    const res = calculateCombatDamage({
      attackerAtk: attacker.species.baseAtk * (attacker.isAlpha ? 1.3 : 0.9),
      attackerLevel: attacker.level,
      movePower: 18,
      moveType: attacker.species.moves[0].type,
      defenderTypes: activeSp.types,
      weather: this.weatherSystem.currentWeather,
    });

    active.hp = Math.max(0, active.hp - res.damage);
    this.partnerHitFlash = 0.14;
    this.trauma = Math.min(1, this.trauma + 0.28);
    soundEngine.playImpact(true, false);
    this.pushEvent(`${attacker.species.name} hit ${active.nickname} (-${res.damage})`, 'damage');

    if (active.hp <= 0) {
      this.isMegaActive = false;
      const nextHealthy = this.party.findIndex((p) => p.hp > 0);
      if (nextHealthy >= 0) {
        this.activePartyIndex = nextHealthy;
        this.rebuildPartnerMesh();
        this.pushEvent(`${active.nickname} fainted! Sent out ${this.party[nextHealthy].nickname}!`, 'damage');
      } else {
        this.outcomeReason = 'All party Pokémon fainted in Lumiose City.';
        this.setPhase('gameover');
      }
    }
    this.emitHudSnapshot();
  }

  private updateDestructibles(dt: number): void {
    for (const prop of this.destructibles) {
      if (!prop.alive) {
        prop.respawnTimer -= dt;
        if (prop.respawnTimer <= 0) {
          prop.alive = true;
          prop.hp = prop.maxHp;
          prop.root.visible = true;
        }
        continue;
      }
      if (prop.shakeTimer > 0) {
        prop.shakeTimer = Math.max(0, prop.shakeTimer - dt);
        prop.root.position.x = prop.pos.x + (Math.random() - 0.5) * 0.18;
        prop.root.position.z = prop.pos.z + (Math.random() - 0.5) * 0.18;
      } else {
        prop.root.position.copy(prop.pos);
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const active = this.party[this.activePartyIndex];
    const activeSp = active ? getSpeciesById(active.speciesId) : null;

    for (const proj of this.projectiles) {
      if (!proj.active) continue;
      proj.life -= dt;
      proj.pos.addScaledVector(proj.vel, dt);
      proj.mesh.position.copy(proj.pos);

      let hit = false;
      const groundY = this.groundAtCurrentMode(proj.pos.x, proj.pos.z);
      if (proj.pos.y <= groundY + 0.15) hit = true;

      if (this.locationMode === 'overworld') {
        for (const prop of this.destructibles) {
          if (!prop.alive) continue;
          if (proj.pos.distanceTo(prop.pos) < 1.65 + proj.radius) {
            this.damageDestructible(prop, proj.propDamage);
            hit = true;
            break;
          }
        }
      }

      if (!hit && proj.fromPartner && active && activeSp) {
        for (const w of this.wilds) {
          if (w.state === 'ko' || w.state === 'capturing') continue;
          if (this.locationMode === 'gym' ? !w.isGymPokemon : this.locationMode === 'overworld' ? w.isGymPokemon : true) continue;
          if (proj.pos.distanceTo(w.pos) < 1.5 * w.species.scale + proj.radius) {
            this.engageWildPokemon(w);
            const res = calculateCombatDamage({
              attackerAtk: active.atk,
              attackerLevel: active.level,
              movePower: proj.damage,
              moveType: proj.moveType,
              defenderTypes: w.species.types,
              weather: this.weatherSystem.currentWeather,
              isMega: this.isMegaActive,
            });
            const tag =
              res.label === 'super'
                ? `${proj.moveName} (Super!)`
                : res.label === 'resist'
                  ? `${proj.moveName} (Resisted)`
                  : proj.moveName;
            this.applyDamageToWild(w, res.damage, res.label === 'normal' ? 'damage' : res.label, tag);
            soundEngine.playImpact(false, res.label === 'super');
            this.spawnBurst(proj.pos, proj.colorHex, 10, 6);
            hit = true;
            break;
          }
        }
      } else if (!hit && !proj.fromPartner) {
        if (proj.pos.distanceTo(this.partnerPos) < 1.55) {
          if (this.guardTimer <= 0 && active && activeSp) {
            const res = calculateCombatDamage({
              attackerAtk: proj.damage,
              attackerLevel: 5,
              movePower: 22,
              moveType: proj.moveType,
              defenderTypes: activeSp.types,
              weather: this.weatherSystem.currentWeather,
            });
            active.hp = Math.max(0, active.hp - res.damage);
            this.partnerHitFlash = 0.12;
            soundEngine.playImpact(false, false);
            this.pushEvent(`Hit ${active.nickname} (-${res.damage})`, 'damage');
            if (active.hp <= 0) {
              this.isMegaActive = false;
              const nextIdx = this.party.findIndex((p) => p.hp > 0);
              if (nextIdx >= 0) {
                this.activePartyIndex = nextIdx;
                this.rebuildPartnerMesh();
              } else {
                this.outcomeReason = 'All party Pokémon fainted in Lumiose City.';
                this.setPhase('gameover');
              }
            }
          } else {
            this.pushEvent('Blocked elemental bolt!', 'loot');
          }
          hit = true;
        }
      }

      if (hit || proj.life <= 0) {
        proj.active = false;
        proj.mesh.visible = false;
      }
    }
  }

  private updateAoeAndBeams(dt: number): void {
    for (const r of this.aoeRings) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const p = 1 - r.life / r.maxLife;
      const rad = THREE.MathUtils.lerp(0.6, r.maxRadius, p);
      r.mesh.scale.set(rad, 1, rad);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.9;
    }

    for (const b of this.beams) {
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
        b.mesh.visible = false;
        continue;
      }
      const p = b.life / b.maxLife;
      (b.mesh.material as THREE.MeshBasicMaterial).opacity = p * 0.92;
      b.mesh.scale.x = p * 1.1;
      b.mesh.scale.z = p * 1.1;
    }
  }

  private updatePokeballs(dt: number): void {
    for (const ball of this.pokeballs) {
      if (!ball.active) continue;

      if (ball.phase === 'flight') {
        ball.vel.y -= 17 * dt;
        ball.pos.addScaledVector(ball.vel, dt);
        ball.mesh.position.copy(ball.pos);
        ball.mesh.rotation.x += dt * 11;

        for (const w of this.wilds) {
          if (w.state === 'ko' || w.state === 'capturing') continue;
          if (this.locationMode === 'gym' ? !w.isGymPokemon : this.locationMode === 'overworld' ? w.isGymPokemon : true) continue;
          const hitRadius = 1.45 * w.species.scale * (w.isAlpha || w.isGymPokemon ? 1.3 : 1);
          _v1.copy(w.pos).add(new THREE.Vector3(0, 0.9, 0));
          if (ball.pos.distanceTo(_v1) < hitRadius) {
            if (w.isGymPokemon) {
              soundEngine.playBallBreak();
              this.spawnBurst(ball.pos, 0xef4444, 8, 4);
              this.pushEvent("Can't catch a Gym Leader's Pokémon!", 'resist');
              ball.active = false;
              ball.mesh.visible = false;
              break;
            }
            w.state = 'capturing';
            ball.phase = 'wobble';
            ball.targetWild = w;
            ball.pos.set(w.pos.x, this.groundAtCurrentMode(w.pos.x, w.pos.z) + 0.2, w.pos.z);
            ball.mesh.position.copy(ball.pos);
            ball.mesh.rotation.set(0, this.yaw, 0);
            ball.wobbleTimer = 0.45;
            ball.wobbleCount = 0;

            const chance = calculateCatchProbability({
              species: w.species,
              hp: w.hp,
              maxHp: w.maxHp,
              ball: ball.ballType,
              weather: this.weatherSystem.currentWeather,
            });
            ball.willCatch = Math.random() <= chance;
            ball.maxWobbles = ball.willCatch ? 2 + Math.floor(Math.random() * 2) : 1 + Math.floor(Math.random() * 2);
            this.spawnBurst(ball.pos, 0x38bdf8, 12, 5);
            soundEngine.playBallWobble(0);
            break;
          }
        }

        const gy = this.groundAtCurrentMode(ball.pos.x, ball.pos.z);
        if (ball.phase === 'flight' && ball.pos.y <= gy + 0.15) {
          ball.active = false;
          ball.mesh.visible = false;
          this.spawnBurst(ball.pos, 0xf8fafc, 5, 3);
        }
      } else if (ball.phase === 'wobble') {
        ball.wobbleTimer -= dt;
        ball.mesh.rotation.z = Math.sin(performance.now() * 0.022) * 0.35;
        if (ball.wobbleTimer <= 0) {
          ball.wobbleCount += 1;
          if (ball.wobbleCount >= ball.maxWobbles) {
            const target = ball.targetWild;
            if (ball.willCatch && target) {
              soundEngine.playCaptureSuccess();
              this.spawnBurst(ball.pos, 0xfacc15, 24, 8);
              this.stats.caughtCount += 1;
              this.pokedexCaught.add(target.species.id);

              const caughtMon = createPartyPokemon(
                target.species.id,
                target.level,
                this.weatherSystem.currentWeather,
              );
              const catchMoney = target.isAlpha ? 600 : 150 + target.level * 15;
              this.pokedollars += catchMoney;
              if (this.party.length < 6) {
                this.party.push(caughtMon);
                this.pushEvent(`Caught ${target.species.name} (+₽${catchMoney}) -> Party!`, 'capture');
              } else {
                this.pushEvent(`Caught ${target.species.name} (+₽${catchMoney}) -> Pokédex!`, 'capture');
              }
              this.grantPartnerXp(target.level * 18);
              this.addZaPoints(target.isAlpha ? 300 : 80);
              this.recordQuestEvent('catch_wild');

              const idx = this.wilds.indexOf(target);
              if (idx >= 0) this.wilds.splice(idx, 1);
              target.root.parent?.remove(target.root);

              if (target.isAlpha) {
                this.stats.alphaDefeated = true;
                this.outcomeReason = `Captured Alpha ${target.species.name} in Lumiose City!`;
                setTimeout(() => {
                  if (!this.disposed && this.phase === 'playing') {
                    this.setPhase('victory');
                  }
                }, 900);
              }
            } else if (target) {
              soundEngine.playBallBreak();
              target.state = 'roam';
              target.engaged = true;
              this.refreshWildBadge(target);
              target.bodyGroup.scale.setScalar(target.species.scale * (target.isAlpha ? 1.38 : 1));
              this.spawnBurst(ball.pos, 0xef4444, 10, 5);
              this.pushEvent(`${target.species.name} broke free and engaged!`, 'resist');
            }
            ball.active = false;
            ball.mesh.visible = false;
            this.emitHudSnapshot();
          } else {
            ball.wobbleTimer = 0.48;
            soundEngine.playBallWobble(ball.wobbleCount);
          }
        }
      }
    }
  }

  private updateDebrisAndTrauma(dt: number): void {
    this.trauma = Math.max(0, this.trauma - dt * 1.4);
    for (let i = 0; i < this.debrisPool.length; i++) {
      const p = this.debrisPool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        this.debrisMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vel.y -= 18 * dt;
      p.pos.addScaledVector(p.vel, dt);
      const gy = this.groundAtCurrentMode(p.pos.x, p.pos.z) + 0.12;
      if (p.pos.y < gy) {
        p.pos.y = gy;
        p.vel.y *= -0.45;
        p.vel.x *= 0.72;
        p.vel.z *= 0.72;
      }
      const s = p.scale * (p.life / p.maxLife);
      _dummy.position.copy(p.pos);
      _dummy.rotation.set(p.rot.x + p.life * 6, p.rot.y + p.life * 5, p.rot.z);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      this.debrisMesh.setMatrixAt(i, _dummy.matrix);
      this.debrisMesh.setColorAt(i, p.color);
    }
    this.debrisMesh.instanceMatrix.needsUpdate = true;
    if (this.debrisMesh.instanceColor) this.debrisMesh.instanceColor.needsUpdate = true;
  }

  private animateAmbientActors(dt: number): void {
    const t = performance.now() * 0.002;
    const prism = this.shrineGroup.getObjectByName('shrine_prism');
    const halo = this.shrineGroup.getObjectByName('shrine_halo');
    if (prism) {
      prism.rotation.y += dt * 0.75;
      prism.position.y = 30.2 + Math.sin(t) * 0.35;
    }
    if (halo) {
      halo.rotation.z += dt * 0.9;
    }
    for (let i = 0; i < this.wildZoneRings.length; i++) {
      this.wildZoneRings[i].rotation.y += dt * 0.04 * (i % 2 === 0 ? 1 : -1);
    }
    for (const pc of this.pokeCenters) {
      pc.healPadRing.rotation.z += dt * 0.8;
    }
    for (const g of this.gymInstances) {
      g.battleRing.rotation.z -= dt * 0.4;
    }
    if (this.interiorHealPadRing) {
      this.interiorHealPadRing.rotation.z += dt * 0.9;
    }
    if (this.interiorGymBattleRing) {
      this.interiorGymBattleRing.rotation.z -= dt * 0.35;
    }
    if (this.interiorStarterShowcase?.visible) {
      STARTER_IDS.forEach((id, idx) => {
        const obj = this.interiorStarterShowcase?.getObjectByName(`showcase_${id}`);
        if (obj) {
          obj.position.y = 0.73 + Math.abs(Math.sin(t * 1.4 + idx * 1.1)) * 0.08;
          obj.rotation.y = Math.sin(t * 0.75 + idx) * 0.25;
        }
      });
    }
  }

  private emitHudSnapshot(): void {
    const active = this.party[this.activePartyIndex];
    const sp = active ? getSpeciesById(active.speciesId) : POKEMON_SPECIES[0];

    const ratios: [number, number, number, number] = [
      Math.min(1, this.moveCds[0] / sp.moves[0].cooldown),
      Math.min(1, this.moveCds[1] / sp.moves[1].cooldown),
      Math.min(1, this.moveCds[2] / sp.moves[2].cooldown),
      Math.min(1, this.moveCds[3] / sp.moves[3].cooldown),
    ];
    const secs: [number, number, number, number] = [
      Number(this.moveCds[0].toFixed(1)),
      Number(this.moveCds[1].toFixed(1)),
      Number(this.moveCds[2].toFixed(1)),
      Number(this.moveCds[3].toFixed(1)),
    ];

    const gyms: GymStatus[] = LUMIOSE_GYMS.map((g) => ({
      id: g.id,
      name: g.name,
      leaderName: g.leaderName,
      badgeName: g.badgeName,
      specialty: g.specialty,
      cleared: this.clearedGyms.has(g.id),
      activeBattleStage: this.gymStages.get(g.id) ?? -1,
    }));

    const houses: HouseStatus[] = LUMIOSE_HOUSES.map((h) => ({
      id: h.id,
      name: h.name,
      district: h.district,
      price: h.price,
      owned: this.ownedHouseIds.has(h.id),
      position: { x: h.position.x, z: h.position.z },
    }));

    const cityCoord =
      this.locationMode === 'overworld'
        ? { x: this.playerPos.x, z: this.playerPos.z }
        : { x: this.exteriorReturnPos.x, z: this.exteriorReturnPos.z };
    const cityYaw = this.locationMode === 'overworld' ? this.yaw : this.exteriorReturnYaw;

    const nearestCenter: NearestLandmarkInfo | null =
      this.locationMode === 'pokecenter' && this.activeInteriorId
        ? {
            id: this.activeInteriorId,
            name: this.activeInteriorName,
            distance: 0,
            bearing: 'HERE',
          }
        : computeNearestDestination(cityCoord, LUMIOSE_POKE_CENTERS);
    const unclearedGyms = LUMIOSE_GYMS.filter((g) => !this.clearedGyms.has(g.id));
    const gymCandidates = (unclearedGyms.length > 0 ? unclearedGyms : LUMIOSE_GYMS).map((g) => ({
      id: g.id,
      name: g.name,
      x: g.position.x,
      z: g.position.z,
    }));
    const nearestGym: NearestLandmarkInfo | null =
      this.locationMode === 'gym' && this.activeInteriorId
        ? {
            id: this.activeInteriorId,
            name: this.activeInteriorName,
            distance: 0,
            bearing: 'HERE',
          }
        : computeNearestDestination(cityCoord, gymCandidates);

    this.onHudUpdate({
      phase: this.phase,
      starterChosen: this.starterChosen,
      starterModalOpen: this.starterModalOpen,
      locationMode: this.locationMode,
      locationName: this.locationMode === 'overworld' ? 'Lumiose City' : this.activeInteriorName,
      weather: this.weatherSystem.currentWeather,
      weatherTimer: Math.ceil(this.weatherTimer),
      biome: this.locationMode === 'overworld' ? biomeAt(this.playerPos.x, this.playerPos.z) : 'centrico_plaza',
      playerPos: { x: cityCoord.x, z: cityCoord.z, yaw: cityYaw },
      nearestCenter,
      nearestGym,
      pointerLocked: this.pointerLocked,
      party: this.party.map((p) => ({ ...p })),
      activePartyIndex: this.activePartyIndex,
      partnerRecalled: this.partnerRecalled,
      partnerCastLabel: this.partnerCastLabel,
      alertLevel: this.alertLevel,
      megaCharge: Math.round(this.megaCharge),
      isMegaActive: this.isMegaActive,
      megaRemainingSeconds: Math.ceil(this.megaTimer),
      moveCooldownRatios: ratios,
      moveCooldownSeconds: secs,
      dodgeCooldownRatio: Math.min(1, this.dodgeCd / 3.2),
      selectedBall: this.selectedBall,
      balls: { ...this.balls },
      berries: this.berries,
      pokedollars: this.pokedollars,
      pokedexCaught: Array.from(this.pokedexCaught),
      zaRank: this.zaRank,
      zaPoints: this.zaPoints,
      zaNextRankThreshold: getZaNextRankThreshold(this.zaPoints),
      royaleWins: this.royaleWins,
      badges: Array.from(this.badges),
      quests: this.quests.map((q) => ({ ...q })),
      gyms,
      houses,
      activeGymId: this.activeGymId,
      nearbyPrompt: this.nearbyPrompt ? { ...this.nearbyPrompt } : null,
      nurseJoyCenterName: this.nurseJoyCenterName,
      houseModalTarget: this.houseModalTarget ? { ...this.houseModalTarget } : null,
      vsBanner: this.vsBanner ? { ...this.vsBanner } : null,
      stats: { ...this.stats },
      target: this.currentTarget,
      recentEvents: [...this.events],
      outcomeReason: this.outcomeReason,
    });
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.1) {
      this.hudThrottle = 0;
      if (this.phase === 'playing') {
        this.emitHudSnapshot();
      }
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.weatherSystem.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
