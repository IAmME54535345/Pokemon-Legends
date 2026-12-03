import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { STARTER_IDS, getSpeciesById } from './pokemonData';
import { buildSpeciesGeometry, type PokemonAnimRig } from './speciesBuilders';
import type { BallType, PokemonSpecies } from './types';

export type { PokemonAnimRig };

// Shared procedural textures cached once
let cachedMaxAnisotropy = 4;
let contactShadowTexture: THREE.CanvasTexture | null = null;
let woodGrainTexture: THREE.CanvasTexture | null = null;
let stoneBumpTexture: THREE.CanvasTexture | null = null;
let cobbleTexture: THREE.CanvasTexture | null = null;
let cobbleBumpTexture: THREE.CanvasTexture | null = null;
let roofTileTexture: THREE.CanvasTexture | null = null;
let facadeTexture: THREE.CanvasTexture | null = null;
let facadeBumpTexture: THREE.CanvasTexture | null = null;
let brickTexture: THREE.CanvasTexture | null = null;
let interiorTileTexture: THREE.CanvasTexture | null = null;

function registerTexture(tex: THREE.CanvasTexture, isColor: boolean): THREE.CanvasTexture {
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = cachedMaxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function applyTextureAnisotropy(maxAnisotropy: number): void {
  cachedMaxAnisotropy = Math.max(1, Math.min(16, maxAnisotropy));
  const all = [
    woodGrainTexture,
    stoneBumpTexture,
    cobbleTexture,
    cobbleBumpTexture,
    roofTileTexture,
    facadeTexture,
    facadeBumpTexture,
    brickTexture,
    interiorTileTexture,
  ];
  for (const tex of all) {
    if (tex) {
      tex.anisotropy = cachedMaxAnisotropy;
      tex.needsUpdate = true;
    }
  }
}

function hash2d(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  if (contactShadowTexture) return contactShadowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(7, 11, 20, 0.72)');
  grad.addColorStop(0.55, 'rgba(7, 11, 20, 0.34)');
  grad.addColorStop(1, 'rgba(7, 11, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  contactShadowTexture = new THREE.CanvasTexture(canvas);
  return contactShadowTexture;
}

export function getWoodGrainTexture(): THREE.CanvasTexture {
  if (woodGrainTexture) return woodGrainTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#926239';
  ctx.fillRect(0, 0, 512, 512);
  const plankH = 32;
  for (let row = 0; row < 512 / plankH; row++) {
    const y = row * plankH;
    const toneShift = (row % 3) * 7 - 6;
    ctx.fillStyle = `rgb(${148 + toneShift}, ${98 + Math.floor(toneShift * 0.7)}, ${56 + Math.floor(toneShift * 0.4)})`;
    ctx.fillRect(0, y, 512, plankH - 2);
    // Fine grain streaks
    for (let g = 0; g < 10; g++) {
      const gy = y + 3 + ((g * 3 + row * 5) % (plankH - 6));
      ctx.fillStyle = g % 2 === 0 ? 'rgba(60, 32, 12, 0.14)' : 'rgba(245, 200, 145, 0.12)';
      ctx.fillRect(0, gy, 512, 2);
    }
    // Plank staggered seam
    const seamX = ((row * 173 + 80) % 440) + 32;
    ctx.fillStyle = 'rgba(42, 22, 8, 0.42)';
    ctx.fillRect(seamX, y, 2, plankH);
    ctx.fillRect(0, y + plankH - 2, 512, 2);
  }
  woodGrainTexture = new THREE.CanvasTexture(canvas);
  woodGrainTexture.wrapS = THREE.RepeatWrapping;
  woodGrainTexture.wrapT = THREE.RepeatWrapping;
  return registerTexture(woodGrainTexture, true);
}

export function getStoneBumpTexture(): THREE.CanvasTexture {
  if (stoneBumpTexture) return stoneBumpTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3200; i++) {
    const px = hash2d(i, 1.3) * 512;
    const py = hash2d(i, 7.9) * 512;
    const sz = 2 + Math.floor(hash2d(i, 3.7) * 7);
    const v = 90 + Math.floor(hash2d(i, 11.1) * 76);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(px, py, sz, sz);
  }
  stoneBumpTexture = new THREE.CanvasTexture(canvas);
  stoneBumpTexture.wrapS = THREE.RepeatWrapping;
  stoneBumpTexture.wrapT = THREE.RepeatWrapping;
  stoneBumpTexture.repeat.set(36, 36);
  return registerTexture(stoneBumpTexture, false);
}

export function getCobbleTexture(): THREE.CanvasTexture {
  if (cobbleTexture) return cobbleTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  // Mortar bed
  ctx.fillStyle = '#adb3bd';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 12;
  const cols = 12;
  const cellW = 512 / cols;
  const cellH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : cellW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const h = hash2d(r + 10, c + 20);
      const base = 222 + Math.floor((h - 0.5) * 26);
      const x = c * cellW + offset + 2.5;
      const y = r * cellH + 2.5;
      const w = cellW - 5;
      const hRect = cellH - 5;
      ctx.fillStyle = `rgb(${base + 2}, ${base}, ${base - 3})`;
      ctx.beginPath();
      ctx.roundRect(x, y, w, hRect, 5);
      ctx.fill();
      // Subtle top bevel highlight
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(x + 3, y + 2, w - 6, 3);
      // Subtle bottom edge shade
      ctx.fillStyle = 'rgba(30,41,59,0.14)';
      ctx.fillRect(x + 3, y + hRect - 4, w - 6, 2);
    }
  }
  cobbleTexture = new THREE.CanvasTexture(canvas);
  cobbleTexture.wrapS = THREE.RepeatWrapping;
  cobbleTexture.wrapT = THREE.RepeatWrapping;
  cobbleTexture.repeat.set(56, 56);
  return registerTexture(cobbleTexture, true);
}

export function getCobbleBumpTexture(): THREE.CanvasTexture {
  if (cobbleBumpTexture) return cobbleBumpTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#383838';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 12;
  const cols = 12;
  const cellW = 512 / cols;
  const cellH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : cellW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const v = 175 + Math.floor(hash2d(r * 3, c * 5) * 55);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.roundRect(c * cellW + offset + 3, r * cellH + 3, cellW - 6, cellH - 6, 5);
      ctx.fill();
    }
  }
  cobbleBumpTexture = new THREE.CanvasTexture(canvas);
  cobbleBumpTexture.wrapS = THREE.RepeatWrapping;
  cobbleBumpTexture.wrapT = THREE.RepeatWrapping;
  cobbleBumpTexture.repeat.set(56, 56);
  return registerTexture(cobbleBumpTexture, false);
}

export function getRoofTileTexture(): THREE.CanvasTexture {
  if (roofTileTexture) return roofTileTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#293548';
  ctx.fillRect(0, 0, 512, 512);
  const rowH = 24;
  const colW = 32;
  for (let r = 0; r < 512 / rowH + 1; r++) {
    const y = r * rowH;
    const shift = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c < 512 / colW + 1; c++) {
      const v = Math.floor(hash2d(r, c) * 18) - 9;
      ctx.fillStyle = `rgb(${44 + v}, ${58 + v}, ${78 + v})`;
      ctx.fillRect(c * colW + shift + 1, y + 1, colW - 2, rowH - 3);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(c * colW + shift + 2, y + 2, colW - 4, 3);
      ctx.fillStyle = 'rgba(9,13,22,0.45)';
      ctx.fillRect(c * colW + shift + 1, y + rowH - 2, colW - 2, 2);
    }
  }
  roofTileTexture = new THREE.CanvasTexture(canvas);
  roofTileTexture.wrapS = THREE.RepeatWrapping;
  roofTileTexture.wrapT = THREE.RepeatWrapping;
  return registerTexture(roofTileTexture, true);
}

export function getFacadeTexture(): THREE.CanvasTexture {
  if (facadeTexture) return facadeTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm Parisian limestone facade with ashlar stone courses
  ctx.fillStyle = '#ebe3d3';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 20) {
    ctx.fillStyle = y % 40 === 0 ? 'rgba(155, 140, 118, 0.34)' : 'rgba(255, 252, 245, 0.25)';
    ctx.fillRect(0, y, 512, 2);
    if (y % 40 === 0) {
      for (let x = ((y / 20) % 2) * 32; x < 512; x += 64) {
        ctx.fillRect(x, y, 2, 20);
      }
    }
  }

  // Ornate stone cornice bands with shadow underside
  for (const [cy, ch] of [[0, 14], [130, 12], [262, 12], [386, 16]] as const) {
    ctx.fillStyle = '#d4c8b2';
    ctx.fillRect(0, cy, 512, ch);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillRect(0, cy, 512, 3);
    ctx.fillStyle = 'rgba(71, 61, 48, 0.3)';
    ctx.fillRect(0, cy + ch - 3, 512, 3);
  }

  // Corner stone quoins
  for (let y = 16; y < 386; y += 28) {
    ctx.fillStyle = y % 56 === 16 ? '#dfd4bf' : '#d2c5ae';
    ctx.fillRect(0, y, 18, 22);
    ctx.fillRect(494, y, 18, 22);
  }

  // 3 stories of French windows with arched lintels, shutters, curtains & wrought-iron balconies
  for (let row = 0; row < 3; row++) {
    const wy = 26 + row * 124;
    for (let col = 0; col < 4; col++) {
      const wx = 44 + col * 116;
      // Stone keystone lintel & sill
      ctx.fillStyle = '#c8b89f';
      ctx.fillRect(wx - 10, wy - 10, 80, 9);
      ctx.fillRect(wx - 10, wy + 84, 80, 7);
      // Dark recess frame
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(wx - 4, wy - 1, 68, 86);
      // Glass gradient (warm interior light or crisp sky bounce)
      const grad = ctx.createLinearGradient(wx, wy, wx, wy + 80);
      if (row === 2 || (row + col) % 3 === 0) {
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(1, '#f59e0b');
      } else {
        grad.addColorStop(0, '#7dd3fc');
        grad.addColorStop(1, '#1e3a5f');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(wx, wy + 3, 60, 78);
      // Subtle diagonal reflection glint
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(wx + 6, wy + 4);
      ctx.lineTo(wx + 24, wy + 4);
      ctx.lineTo(wx + 8, wy + 42);
      ctx.lineTo(wx + 2, wy + 42);
      ctx.closePath();
      ctx.fill();
      // Window mullions
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(wx + 28, wy + 3, 4, 78);
      ctx.fillRect(wx, wy + 38, 60, 3);
      // Louvered shutters
      ctx.fillStyle = '#334e68';
      ctx.fillRect(wx - 17, wy, 13, 82);
      ctx.fillRect(wx + 64, wy, 13, 82);
      ctx.fillStyle = 'rgba(15,23,42,0.35)';
      for (let sy = wy + 6; sy < wy + 78; sy += 8) {
        ctx.fillRect(wx - 15, sy, 9, 2);
        ctx.fillRect(wx + 66, sy, 9, 2);
      }
      // Wrought-iron Juliette balcony
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(wx - 9, wy + 59, 78, 4);
      for (let bx = wx - 5; bx <= wx + 65; bx += 9) {
        ctx.fillRect(bx, wy + 59, 2, 24);
      }
      ctx.fillRect(wx - 9, wy + 80, 78, 4);
    }
  }

  // Ground-floor Parisian Boutique / Cafe facade + striped awning
  ctx.fillStyle = '#2d2926';
  ctx.fillRect(0, 402, 512, 110);
  for (let col = 0; col < 3; col++) {
    const sx = 32 + col * 160;
    const shopGrad = ctx.createLinearGradient(sx, 434, sx, 502);
    shopGrad.addColorStop(0, '#fef3c7');
    shopGrad.addColorStop(1, '#fbbf24');
    ctx.fillStyle = shopGrad;
    ctx.fillRect(sx, 434, 128, 68);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sx + 62, 434, 4, 68);
  }
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? '#0f766e' : '#f8fafc';
    ctx.fillRect(x, 402, 32, 26);
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.fillRect(x, 424, 32, 4);
  }

  facadeTexture = new THREE.CanvasTexture(canvas);
  return registerTexture(facadeTexture, true);
}

export function getFacadeBumpTexture(): THREE.CanvasTexture {
  if (facadeBumpTexture) return facadeBumpTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#b0b0b0';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 20) {
    ctx.fillStyle = '#707070';
    ctx.fillRect(0, y, 512, 2);
  }
  // Recessed windows & projecting cornices
  for (const [cy, ch] of [[0, 14], [130, 12], [262, 12], [386, 16]] as const) {
    ctx.fillStyle = '#e5e5e5';
    ctx.fillRect(0, cy, 512, ch);
  }
  for (let row = 0; row < 3; row++) {
    const wy = 26 + row * 124;
    for (let col = 0; col < 4; col++) {
      const wx = 44 + col * 116;
      ctx.fillStyle = '#303030';
      ctx.fillRect(wx, wy + 2, 60, 80);
      ctx.fillStyle = '#d4d4d4';
      ctx.fillRect(wx - 17, wy, 13, 82);
      ctx.fillRect(wx + 64, wy, 13, 82);
    }
  }
  facadeBumpTexture = new THREE.CanvasTexture(canvas);
  return registerTexture(facadeBumpTexture, false);
}

export function getBrickTexture(): THREE.CanvasTexture {
  if (brickTexture) return brickTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#8b8378';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 16;
  const cols = 8;
  const bw = 512 / cols;
  const bh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 0 ? 0 : bw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const h = hash2d(r + 3, c + 9);
      const red = 108 + Math.floor(h * 34);
      const green = 52 + Math.floor(h * 20);
      const blue = 44 + Math.floor(h * 16);
      ctx.fillStyle = `rgb(${red},${green},${blue})`;
      ctx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
      ctx.fillStyle = 'rgba(255,235,215,0.09)';
      ctx.fillRect(c * bw + off + 3, r * bh + 2, bw - 6, 3);
    }
  }
  brickTexture = new THREE.CanvasTexture(canvas);
  brickTexture.wrapS = THREE.RepeatWrapping;
  brickTexture.wrapT = THREE.RepeatWrapping;
  brickTexture.repeat.set(3, 2.2);
  return registerTexture(brickTexture, true);
}

export function getInteriorTileTexture(): THREE.CanvasTexture {
  if (interiorTileTexture) return interiorTileTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 512, 512);
  const grid = 4;
  const sz = 512 / grid;
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const checker = (r + c) % 2 === 0;
      ctx.fillStyle = checker ? '#f1f5f9' : '#e2e8f0';
      ctx.fillRect(c * sz + 2, r * sz + 2, sz - 4, sz - 4);
      // Delicate marble sheen streak
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c * sz + 12, r * sz + 24);
      ctx.quadraticCurveTo(c * sz + sz * 0.5, r * sz + sz * 0.45, c * sz + sz - 14, r * sz + sz - 18);
      ctx.stroke();
    }
  }
  interiorTileTexture = new THREE.CanvasTexture(canvas);
  interiorTileTexture.wrapS = THREE.RepeatWrapping;
  interiorTileTexture.wrapT = THREE.RepeatWrapping;
  interiorTileTexture.repeat.set(6, 5);
  return registerTexture(interiorTileTexture, true);
}

function addShadowDisc(parent: THREE.Group, radius: number): void {
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.58,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.025;
  disc.name = 'contact_shadow';
  parent.add(disc);
}

function addExpressiveEyes(
  register: (mesh: THREE.Mesh, parent?: THREE.Object3D) => THREE.Mesh,
  eyeMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  opts: { radius?: number; slant?: number; scleraColor?: number; parent?: THREE.Object3D } = {},
): void {
  const r = opts.radius ?? 0.056;
  const slant = opts.slant ?? 0;
  const scleraMat = new THREE.MeshStandardMaterial({
    color: opts.scleraColor ?? 0xf8fafc,
    roughness: 0.2,
  });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  for (const side of [-1, 1]) {
    const sclera = register(new THREE.Mesh(new THREE.SphereGeometry(r * 1.08, 10, 8), scleraMat), opts.parent);
    sclera.position.set(side * x, y, z - r * 0.32);
    sclera.scale.set(0.98, 1.02, 0.42);
    sclera.rotation.z = side * slant;

    const iris = register(new THREE.Mesh(new THREE.SphereGeometry(r * 0.76, 10, 8), eyeMat), opts.parent);
    iris.position.set(side * x, y, z - r * 0.12);
    iris.scale.set(0.86, 0.98, 0.42);

    const glint = register(new THREE.Mesh(new THREE.SphereGeometry(r * 0.28, 6, 6), catchMat), opts.parent);
    glint.position.set(side * x + r * 0.22, y + r * 0.24, z + r * 0.12);
  }
}

/**
 * Builds a sculpted multi-part procedural 3D Pokemon mesh pivoted at bottom-center (y = 0)
 * using smooth Lathe, Extrude, Tube, and organic spheres with glossy eyes & articulated joint pivots.
 */
export function buildPokemonMesh(
  species: PokemonSpecies,
  options: { isAlpha?: boolean; isPartner?: boolean } = {},
): {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  hitMeshes: THREE.Mesh[];
  glowAccent: THREE.Mesh | null;
  rig: PokemonAnimRig;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const s = species.scale * (options.isAlpha ? 1.38 : 1.0);
  bodyGroup.scale.setScalar(s);

  const isMetal = species.types.includes('Steel');
  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: species.primaryColor,
    roughness: isMetal ? 0.34 : 0.52,
    metalness: isMetal ? 0.62 : 0.06,
    clearcoat: isMetal ? 0.45 : 0.16,
    clearcoatRoughness: 0.28,
  });
  const secondaryMat = new THREE.MeshPhysicalMaterial({
    color: species.secondaryColor,
    roughness: 0.68,
    metalness: isMetal ? 0.35 : 0.08,
    sheen: 0.22,
    sheenRoughness: 0.65,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: species.accentColor,
    emissive: new THREE.Color(species.accentColor),
    emissiveIntensity: options.isAlpha ? 0.52 : 0.24,
    roughness: 0.24,
    metalness: 0.22,
    clearcoat: 0.5,
  });
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: species.eyeColor,
    emissive: new THREE.Color(species.eyeColor),
    emissiveIntensity: 0.32,
    roughness: 0.1,
    clearcoat: 0.9,
  });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.1 });

  const hitMeshes: THREE.Mesh[] = [];
  const register = (mesh: THREE.Mesh, parent: THREE.Object3D = bodyGroup) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    hitMeshes.push(mesh);
    parent.add(mesh);
    return mesh;
  };
  const makePivot = (x: number, y: number, z: number, parent: THREE.Object3D = bodyGroup) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };

  let glowAccent: THREE.Mesh | null = null;
  const sil = species.silhouette;
  const rig: PokemonAnimRig = {
    silhouette: sil,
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

  const handledBySpecies = buildSpeciesGeometry({
    species,
    isAlpha: Boolean(options.isAlpha),
    bodyGroup,
    rig,
    register,
    makePivot,
    addEyes: (x, y, z, opts = {}) => {
      addExpressiveEyes(register, opts.eyeMat ?? eyeMat, x, y, z, opts);
    },
    primaryMat,
    secondaryMat,
    accentMat,
    eyeMat,
    clawMat,
    setGlowAccent: (mesh) => {
      glowAccent = mesh;
    },
  });

  if (handledBySpecies) {
    // Species-specific sculpted 3D mesh built above
  } else if (sil === 'biped_eared') {
    // Athletic feet with rounded toe pads on hip pivots
    const footGeo = new THREE.CapsuleGeometry(0.11, 0.16, 6, 12);
    footGeo.rotateX(Math.PI / 2);
    for (const side of [-1, 1]) {
      const legPivot = makePivot(side * 0.2, 0.32, 0.02);
      if (side < 0) rig.leftLeg = legPivot;
      else rig.rightLeg = legPivot;
      const foot = register(new THREE.Mesh(footGeo, primaryMat), legPivot);
      foot.position.set(0, -0.21, 0.06);
      const thigh = register(new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), primaryMat), legPivot);
      thigh.position.set(0, -0.02, -0.01);
      thigh.scale.set(0.95, 1.2, 0.95);
    }

    // Tapered pear torso via LatheGeometry
    const torsoPts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.28, 0.06),
      new THREE.Vector2(0.35, 0.24),
      new THREE.Vector2(0.31, 0.48),
      new THREE.Vector2(0.22, 0.66),
      new THREE.Vector2(0.01, 0.72),
    ];
    const torso = register(new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 18), primaryMat));
    torso.position.set(0, 0.24, 0);

    // Chest patch / flush dorsal stripes
    const chest = register(new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), secondaryMat));
    chest.position.set(0, 0.56, 0.16);
    chest.scale.set(0.95, 0.92, 0.52);

    for (const sy of [0.54, 0.7]) {
      const stripe = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.24, 4, 8), secondaryMat));
      stripe.rotation.z = Math.PI / 2;
      stripe.position.set(0, sy, -0.31);
      stripe.scale.set(1, 1, 0.65);
    }

    // Rounded head + sculpted muzzle on neck pivot
    const headPivot = makePivot(0, 0.96, 0.04);
    rig.headGroup = headPivot;
    const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 14), primaryMat), headPivot);
    head.position.set(0, 0.08, 0.01);
    head.scale.set(1.06, 0.96, 1.0);

    const muzzle = register(new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), primaryMat), headPivot);
    muzzle.position.set(0, 0.02, 0.24);
    muzzle.scale.set(1.1, 0.72, 0.9);
    const nose = register(new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), secondaryMat), headPivot);
    nose.position.set(0, 0.06, 0.36);

    // Curved sculpted ears + tips
    const earGeo = new THREE.ConeGeometry(0.095, 0.46, 12);
    const earTipGeo = new THREE.ConeGeometry(0.052, 0.16, 10);
    for (const side of [-1, 1]) {
      const ear = register(new THREE.Mesh(earGeo, primaryMat), headPivot);
      ear.position.set(side * 0.21, 0.46, -0.03);
      ear.rotation.z = -side * 0.3;
      const tip = register(new THREE.Mesh(earTipGeo, secondaryMat), headPivot);
      tip.position.set(side * 0.26, 0.62, -0.03);
      tip.rotation.z = -side * 0.3;
    }

    // Cheeks + expressive eyes
    const cheekGeo = new THREE.SphereGeometry(0.078, 10, 10);
    const lCheek = register(new THREE.Mesh(cheekGeo, accentMat), headPivot);
    lCheek.position.set(-0.24, 0, 0.2);
    const rCheek = register(new THREE.Mesh(cheekGeo, accentMat), headPivot);
    rCheek.position.set(0.24, 0, 0.2);
    glowAccent = lCheek;

    addExpressiveEyes(register, eyeMat, 0.125, 0.12, 0.28, { radius: 0.052, parent: headPivot });

    // Articulated arms with paws on shoulder pivots
    const armGeo = new THREE.CapsuleGeometry(0.072, 0.24, 6, 10);
    for (const side of [-1, 1]) {
      const armPivot = makePivot(side * 0.31, 0.72, 0.06);
      if (side < 0) rig.leftArm = armPivot;
      else rig.rightArm = armPivot;
      const arm = register(new THREE.Mesh(armGeo, primaryMat), armPivot);
      arm.position.set(side * 0.05, -0.07, 0.03);
      arm.rotation.z = -side * 0.58;
      arm.rotation.x = -0.25;
      const paw = register(new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), secondaryMat), armPivot);
      paw.position.set(side * 0.15, -0.19, 0.09);
    }

    // Sculpted jagged tail (ExtrudeGeometry) on tail pivot
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0, 0);
    tailShape.lineTo(0.12, 0.2);
    tailShape.lineTo(0.04, 0.24);
    tailShape.lineTo(0.2, 0.48);
    tailShape.lineTo(0.04, 0.68);
    tailShape.lineTo(-0.08, 0.48);
    tailShape.lineTo(0.04, 0.28);
    tailShape.lineTo(-0.06, 0.16);
    tailShape.closePath();
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    const tailPivot = makePivot(0, 0.46, -0.34);
    rig.tail = tailPivot;
    const tail = register(new THREE.Mesh(tailGeo, primaryMat), tailPivot);
    tail.position.set(-0.03, 0, 0);
    tail.rotation.y = Math.PI / 2;
    tail.rotation.z = -0.32;
  } else if (sil === 'dragon_winged') {
    // Muscular dragon legs + clawed toes on hip pivots
    const legGeo = new THREE.CapsuleGeometry(0.17, 0.26, 6, 12);
    for (const side of [-1, 1]) {
      const legPivot = makePivot(side * 0.3, 0.4, 0.02);
      if (side < 0) rig.leftLeg = legPivot;
      else rig.rightLeg = legPivot;
      const leg = register(new THREE.Mesh(legGeo, primaryMat), legPivot);
      leg.position.set(0, -0.13, 0);
      const foot = register(new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), primaryMat), legPivot);
      foot.position.set(0, -0.29, 0.08);
      foot.scale.set(1.0, 0.65, 1.35);
      for (const c of [-0.08, 0, 0.08]) {
        const claw = register(new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 6), clawMat), legPivot);
        claw.position.set(c, -0.34, 0.28);
        claw.rotation.x = Math.PI / 2;
      }
    }

    // Tapered draconic torso + curved belly scutes
    const torsoPts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.42, 0.15),
      new THREE.Vector2(0.46, 0.42),
      new THREE.Vector2(0.34, 0.78),
      new THREE.Vector2(0.24, 1.05),
      new THREE.Vector2(0.01, 1.15),
    ];
    const torso = register(new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 18), primaryMat));
    torso.position.set(0, 0.25, -0.05);
    torso.rotation.x = 0.24;

    const belly = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.48, 8, 14), secondaryMat));
    belly.position.set(0, 0.74, 0.2);
    belly.rotation.x = 0.24;
    belly.scale.set(0.95, 1, 0.68);

    // Sculpted dragon head + tapered snout + jaw + twin horns on head pivot
    const headPivot = makePivot(0, 1.28, 0.14);
    rig.headGroup = headPivot;
    const cranium = register(new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), primaryMat), headPivot);
    cranium.position.set(0, 0.11, 0.02);
    cranium.scale.set(0.96, 0.9, 1.08);

    const snout = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.24, 6, 12), primaryMat), headPivot);
    snout.position.set(0, 0.06, 0.22);
    snout.rotation.x = Math.PI / 2 - 0.1;
    snout.scale.set(1.05, 1, 0.72);

    const jaw = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.2, 6, 10), secondaryMat), headPivot);
    jaw.position.set(0, -0.04, 0.19);
    jaw.rotation.x = Math.PI / 2;
    jaw.scale.set(0.95, 1, 0.55);

    for (const side of [-1, 1]) {
      const horn = register(new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.4, 8), primaryMat), headPivot);
      horn.position.set(side * 0.14, 0.34, -0.12);
      horn.rotation.x = -0.58;
      horn.rotation.z = -side * 0.18;

      const armPivot = makePivot(side * 0.32, 1.04, 0.16);
      if (side < 0) rig.leftArm = armPivot;
      else rig.rightArm = armPivot;
      const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.28, 6, 10), primaryMat), armPivot);
      arm.position.set(side * 0.04, -0.08, 0.06);
      arm.rotation.z = -side * 0.45;
      arm.rotation.x = -0.45;
    }

    // Expressive fierce eyes
    addExpressiveEyes(register, eyeMat, 0.16, 0.15, 0.2, { radius: 0.05, slant: -0.25, parent: headPivot });

    // Dorsal spine fins
    for (let i = 0; i < 3; i++) {
      const spike = register(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 6), secondaryMat));
      spike.position.set(0, 1.08 - i * 0.24, -0.26 - i * 0.14);
      spike.rotation.x = -0.9;
    }

    // Double-ribbed sculpted dragon wings on wing-root pivots
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(0.45, 0.52, 1.05, 0.62);
    wingShape.quadraticCurveTo(0.9, 0.15, 0.78, -0.28);
    wingShape.quadraticCurveTo(0.45, -0.08, 0.22, -0.18);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    for (const side of [-1, 1]) {
      const wingPivot = makePivot(side * 0.26, 0.98, -0.18);
      if (side < 0) rig.leftWing = wingPivot;
      else rig.rightWing = wingPivot;
      const wing = register(new THREE.Mesh(wingGeo, accentMat), wingPivot);
      wing.rotation.y = side < 0 ? Math.PI - 0.34 : 0.34;
    }

    // Curved tapered tail + glowing flame/fin tip on tail pivot
    const tailPivot = makePivot(0, 0.35, -0.32);
    rig.tail = tailPivot;
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.07, -0.36),
      new THREE.Vector3(0, 0.13, -0.72),
    ]);
    register(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.12, 10, false), primaryMat), tailPivot);
    glowAccent = register(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 10), accentMat), tailPivot);
    glowAccent.position.set(0, 0.3, -0.78);
    glowAccent.rotation.x = -0.35;
  } else if (sil === 'quadruped') {
    const legGeo = new THREE.CapsuleGeometry(0.095, 0.28, 6, 10);
    const coords: Array<{ lx: number; lz: number; key: 'frontLeftLeg' | 'frontRightLeg' | 'backLeftLeg' | 'backRightLeg' }> = [
      { lx: -0.22, lz: 0.29, key: 'frontLeftLeg' },
      { lx: 0.22, lz: 0.29, key: 'frontRightLeg' },
      { lx: -0.22, lz: -0.29, key: 'backLeftLeg' },
      { lx: 0.22, lz: -0.29, key: 'backRightLeg' },
    ];
    for (const { lx, lz, key } of coords) {
      const legPivot = makePivot(lx, 0.4, lz);
      rig[key] = legPivot;
      const leg = register(new THREE.Mesh(legGeo, primaryMat), legPivot);
      leg.position.set(0, -0.16, 0);
      const paw = register(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), secondaryMat), legPivot);
      paw.position.set(0, -0.32, 0.04);
      paw.scale.set(1, 0.65, 1.25);
    }

    const body = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.31, 0.48, 8, 14), primaryMat));
    body.position.set(0, 0.56, 0);
    body.rotation.x = Math.PI / 2;

    // Layered organic flower bulb / crest collar
    const bulbCore = register(new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), secondaryMat));
    bulbCore.position.set(0, 0.84, -0.06);
    bulbCore.scale.set(1.05, 0.85, 1.05);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const petal = register(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), accentMat));
      petal.position.set(Math.cos(a) * 0.2, 0.96, -0.06 + Math.sin(a) * 0.2);
      petal.scale.set(1.2, 0.45, 0.85);
      petal.rotation.y = -a;
    }
    glowAccent = bulbCore;

    const headPivot = makePivot(0, 0.72, 0.42);
    rig.headGroup = headPivot;
    const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), primaryMat), headPivot);
    head.position.set(0, 0.02, 0.04);
    const snout = register(new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), primaryMat), headPivot);
    snout.position.set(0, -0.04, 0.24);
    snout.scale.set(1.05, 0.75, 0.95);
    const nose = register(new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), secondaryMat), headPivot);
    nose.position.set(0, 0.01, 0.36);

    const earGeo = new THREE.ConeGeometry(0.08, 0.38, 10);
    for (const side of [-1, 1]) {
      const ear = register(new THREE.Mesh(earGeo, secondaryMat), headPivot);
      ear.position.set(side * 0.19, 0.31, -0.03);
      ear.rotation.z = -side * 0.26;
    }
    addExpressiveEyes(register, eyeMat, 0.13, 0.07, 0.26, { radius: 0.048, parent: headPivot });

    const tailPivot = makePivot(0, 0.66, -0.52);
    rig.tail = tailPivot;
    const tail = register(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.36, 8), primaryMat), tailPivot);
    tail.position.set(0, 0, -0.04);
    tail.rotation.x = -0.9;
  } else if (sil === 'spectral_float') {
    const core = register(new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), primaryMat));
    core.position.set(0, 0.94, 0);

    // Fluted wavy ghost cloak hem via LatheGeometry
    const cloakPts = [
      new THREE.Vector2(0.5, 0),
      new THREE.Vector2(0.44, 0.26),
      new THREE.Vector2(0.38, 0.56),
      new THREE.Vector2(0.28, 0.76),
    ];
    const cloakMat = secondaryMat.clone();
    cloakMat.side = THREE.DoubleSide;
    const cloak = register(new THREE.Mesh(new THREE.LatheGeometry(cloakPts, 20), cloakMat));
    cloak.position.set(0, 0.18, 0);

    // Floating spectral tail wisps on tail pivot
    const wispPivot = makePivot(0, 0.2, 0);
    rig.tail = wispPivot;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const wisp = register(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 8), secondaryMat), wispPivot);
      wisp.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42);
      wisp.rotation.x = Math.PI;
    }

    for (const side of [-1, 1]) {
      const horn = register(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 10), primaryMat));
      horn.position.set(side * 0.27, 1.4, -0.05);
      horn.rotation.z = -side * 0.36;
      const armPivot = makePivot(side * 0.42, 0.96, 0.08);
      if (side < 0) rig.leftArm = armPivot;
      else rig.rightArm = armPivot;
      const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.22, 6, 8), primaryMat), armPivot);
      arm.position.set(side * 0.06, -0.06, 0.04);
      arm.rotation.z = -side * 0.6;
    }

    const crest = register(new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), accentMat));
    crest.position.set(0, 1.04, 0.43);
    glowAccent = crest;

    addExpressiveEyes(register, eyeMat, 0.17, 1.02, 0.42, { radius: 0.062, slant: -0.3 });
  } else if (sil === 'armored_mecha') {
    // Sculpted bevelled mecha hex legs & pauldrons on joint pivots
    const legGeo = new THREE.CylinderGeometry(0.14, 0.2, 0.48, 8);
    for (const side of [-1, 1]) {
      const legPivot = makePivot(side * 0.36, 0.46, 0);
      if (side < 0) rig.leftLeg = legPivot;
      else rig.rightLeg = legPivot;
      const leg = register(new THREE.Mesh(legGeo, secondaryMat), legPivot);
      leg.position.set(0, -0.21, 0);
      const foot = register(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.12, 6), primaryMat), legPivot);
      foot.position.set(0, -0.4, 0.06);
    }

    const hull = register(new THREE.Mesh(new THREE.SphereGeometry(0.54, 18, 14), primaryMat));
    hull.position.set(0, 0.84, 0);
    hull.scale.set(1.18, 0.88, 1.02);

    // Bevelled X-visor crest via ExtrudeGeometry
    const crossShape = new THREE.Shape();
    const armW = 0.09;
    const armL = 0.36;
    crossShape.moveTo(-armW, armL);
    crossShape.lineTo(armW, armL);
    crossShape.lineTo(armW, armW);
    crossShape.lineTo(armL, armW);
    crossShape.lineTo(armL, -armW);
    crossShape.lineTo(armW, -armW);
    crossShape.lineTo(armW, -armL);
    crossShape.lineTo(-armW, -armL);
    crossShape.lineTo(-armW, -armW);
    crossShape.lineTo(-armL, -armW);
    crossShape.lineTo(-armL, armW);
    crossShape.lineTo(-armW, armW);
    crossShape.closePath();
    const crestGeo = new THREE.ExtrudeGeometry(crossShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    const crest = register(new THREE.Mesh(crestGeo, secondaryMat));
    crest.position.set(0, 0.92, 0.45);
    crest.rotation.z = Math.PI / 4;

    // Articulated armored arms + shoulder pauldrons + triple claws on shoulder pivots
    for (const side of [-1, 1]) {
      const armPivot = makePivot(side * 0.62, 0.96, 0.02);
      if (side < 0) rig.leftArm = armPivot;
      else rig.rightArm = armPivot;
      const pauldron = register(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), secondaryMat), armPivot);
      pauldron.position.set(0, 0, 0);
      const arm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.36, 6, 10), primaryMat), armPivot);
      arm.position.set(side * 0.06, -0.12, 0.26);
      arm.rotation.x = Math.PI / 2;
      const claw = register(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 8), accentMat), armPivot);
      claw.position.set(side * 0.06, -0.12, 0.66);
      claw.rotation.x = Math.PI / 2;
      if (side < 0) glowAccent = claw;
    }

    addExpressiveEyes(register, eyeMat, 0.22, 1.0, 0.48, { radius: 0.055, slant: -0.25 });
  } else if (sil === 'avian') {
    const body = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.46, 8, 16), primaryMat));
    body.position.set(0, 0.92, 0);
    body.rotation.x = 0.28;

    const chest = register(new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), secondaryMat));
    chest.position.set(0, 0.96, 0.15);
    chest.scale.set(0.95, 1.05, 0.65);

    const headPivot = makePivot(0, 1.35, 0.14);
    rig.headGroup = headPivot;
    const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), primaryMat), headPivot);
    head.position.set(0, 0.04, 0.01);

    const beak = register(new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.28, 10), secondaryMat), headPivot);
    beak.position.set(0, 0, 0.28);
    beak.rotation.x = Math.PI / 2 + 0.14;

    // Curved feathered airfoil wings on wing-root pivots
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.08);
    wingShape.quadraticCurveTo(0.45, 0.24, 1.08, 0.16);
    wingShape.quadraticCurveTo(0.95, -0.14, 0.68, -0.34);
    wingShape.lineTo(0.42, -0.24);
    wingShape.lineTo(0.22, -0.32);
    wingShape.lineTo(0, -0.18);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 2,
    });
    for (const side of [-1, 1]) {
      const wingPivot = makePivot(side * 0.22, 1.08, 0.02);
      if (side < 0) rig.leftWing = wingPivot;
      else rig.rightWing = wingPivot;
      const wing = register(new THREE.Mesh(wingGeo, secondaryMat), wingPivot);
      wing.rotation.x = -Math.PI / 2 + 0.18;
      wing.rotation.y = side < 0 ? Math.PI - 0.18 : 0.18;
    }

    // Talons on hip pivots
    for (const side of [-1, 1]) {
      const legPivot = makePivot(side * 0.15, 0.42, 0.04);
      if (side < 0) rig.leftLeg = legPivot;
      else rig.rightLeg = legPivot;
      const leg = register(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.36, 8), clawMat), legPivot);
      leg.position.set(0, -0.17, 0);
      const foot = register(new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), clawMat), legPivot);
      foot.position.set(0, -0.36, 0.05);
      foot.scale.set(1.1, 0.5, 1.4);
    }

    const plume = register(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 10), accentMat), headPivot);
    plume.position.set(0, 0.28, -0.1);
    plume.rotation.x = -0.38;
    glowAccent = plume;

    addExpressiveEyes(register, eyeMat, 0.13, 0.08, 0.19, { radius: 0.046, parent: headPivot });
  } else if (sil === 'serpent_hover') {
    // Sleek stealth-dragon silhouette (Dragapult / Serperior)
    const spineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.18, 0.42),
      new THREE.Vector3(0, 0.98, 0.0),
      new THREE.Vector3(0, 0.78, -0.45),
      new THREE.Vector3(0, 0.92, -0.92),
    ]);
    const body = register(new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 18, 0.24, 12, false), primaryMat));
    body.scale.set(0.95, 0.88, 1);

    // Sculpted stealth-boomerang head crest on head pivot
    const headPivot = makePivot(0, 1.24, 0.44);
    rig.headGroup = headPivot;
    const crestShape = new THREE.Shape();
    crestShape.moveTo(0, 0.26);
    crestShape.quadraticCurveTo(0.32, 0.18, 0.66, -0.06);
    crestShape.lineTo(0.56, -0.18);
    crestShape.quadraticCurveTo(0.18, 0.0, 0, -0.02);
    crestShape.quadraticCurveTo(-0.18, 0.0, -0.56, -0.18);
    crestShape.lineTo(-0.66, -0.06);
    crestShape.quadraticCurveTo(-0.32, 0.18, 0, 0.26);
    const crestGeo = new THREE.ExtrudeGeometry(crestShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 2,
    });
    const headWing = register(new THREE.Mesh(crestGeo, secondaryMat), headPivot);
    headWing.rotation.x = -Math.PI / 2 + 0.12;

    const podGeo = new THREE.CapsuleGeometry(0.085, 0.26, 6, 10);
    for (const side of [-1, 1]) {
      const pod = register(new THREE.Mesh(podGeo, accentMat), headPivot);
      pod.position.set(side * 0.56, 0.04, -0.08);
      pod.rotation.x = Math.PI / 2;
      if (side < 0) glowAccent = pod;
    }

    addExpressiveEyes(register, eyeMat, 0.18, 0.02, 0.12, { radius: 0.052, slant: -0.22, parent: headPivot });
  } else {
    // blade_construct (Aegislash) — double-edged tapered sword, curved crossguard, shield & fluttering sashes
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, -0.58);
    bladeShape.lineTo(0.13, -0.34);
    bladeShape.lineTo(0.14, 0.56);
    bladeShape.lineTo(0, 0.72);
    bladeShape.lineTo(-0.14, 0.56);
    bladeShape.lineTo(-0.13, -0.34);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.018,
      bevelSegments: 2,
    });
    const blade = register(new THREE.Mesh(bladeGeo, secondaryMat));
    blade.position.set(0, 1.02, -0.025);

    const guardCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.44, 1.36, 0),
      new THREE.Vector3(0, 1.26, 0),
      new THREE.Vector3(0.44, 1.36, 0),
    ]);
    const guard = register(new THREE.Mesh(new THREE.TubeGeometry(guardCurve, 14, 0.075, 10, false), primaryMat));
    guard.scale.set(1, 1, 1);

    const shieldPts = [
      new THREE.Vector2(0.01, 0.14),
      new THREE.Vector2(0.24, 0.11),
      new THREE.Vector2(0.44, 0.03),
      new THREE.Vector2(0.46, 0),
      new THREE.Vector2(0.01, 0),
    ];
    const shield = register(new THREE.Mesh(new THREE.LatheGeometry(shieldPts, 16), primaryMat));
    shield.position.set(0, 0.92, 0.14);
    shield.rotation.x = Math.PI / 2;

    for (const side of [-1, 1]) {
      const sashPivot = makePivot(side * 0.32, 1.28, -0.02);
      if (side < 0) rig.leftArm = sashPivot;
      else rig.rightArm = sashPivot;
      const sashCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.16, -0.3, -0.08),
        new THREE.Vector3(side * 0.06, -0.6, 0.04),
      ]);
      const sash = register(new THREE.Mesh(new THREE.TubeGeometry(sashCurve, 12, 0.055, 8, false), accentMat), sashPivot);
      if (side < 0) glowAccent = sash;
    }

    const eye = register(new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), eyeMat));
    eye.position.set(0, 1.15, 0.22);
    const glint = register(new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })));
    glint.position.set(0.035, 1.18, 0.31);
  }

  addShadowDisc(root, 0.65 * s);
  return { root, bodyGroup, hitMeshes, glowAccent, rig };
}

export type DestructibleKind = 'crystal_boulder' | 'timber_crate' | 'elemental_pod';

export function buildDestructibleMesh(kind: DestructibleKind): {
  root: THREE.Group;
  hitMeshes: THREE.Mesh[];
  coreMat: THREE.MeshStandardMaterial;
} {
  const root = new THREE.Group();
  const hitMeshes: THREE.Mesh[] = [];

  if (kind === 'crystal_boulder') {
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x3b3847,
      roughness: 0.9,
      metalness: 0.08,
      bumpMap: getStoneBumpTexture(),
      bumpScale: 0.08,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: new THREE.Color(0xe11d48),
      emissiveIntensity: 0.88,
      roughness: 0.14,
      metalness: 0.35,
    });

    const base = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 1), rockMat);
    base.position.set(0, 0.55, 0);
    base.scale.set(1.22, 0.65, 1.12);
    base.castShadow = true;
    base.receiveShadow = true;

    const crystalGeo = new THREE.OctahedronGeometry(0.42, 0);
    const c1 = new THREE.Mesh(crystalGeo, coreMat);
    c1.position.set(0, 1.45, 0);
    c1.scale.set(0.75, 1.9, 0.75);
    c1.rotation.z = 0.14;

    const c2 = new THREE.Mesh(crystalGeo, coreMat);
    c2.position.set(0.48, 1.15, 0.2);
    c2.scale.set(0.55, 1.35, 0.55);
    c2.rotation.z = -0.45;

    const c3 = new THREE.Mesh(crystalGeo, coreMat);
    c3.position.set(-0.46, 1.1, -0.18);
    c3.scale.set(0.52, 1.28, 0.52);
    c3.rotation.z = 0.48;

    root.add(base, c1, c2, c3);
    hitMeshes.push(base, c1, c2, c3);
    addShadowDisc(root, 1.35);
    return { root, hitMeshes, coreMat };
  }

  if (kind === 'timber_crate') {
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: getWoodGrainTexture(),
      roughness: 0.78,
      metalness: 0.08,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.68,
    });

    const core = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.38, 1.38), woodMat);
    core.position.y = 0.69;
    core.castShadow = true;
    core.receiveShadow = true;

    const brace1 = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.16, 1.46), trimMat);
    brace1.position.y = 1.24;
    const brace2 = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.16, 1.46), trimMat);
    brace2.position.y = 0.14;
    const diag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.68, 1.44), trimMat);
    diag.position.y = 0.69;
    diag.rotation.z = 0.75;

    root.add(core, brace1, brace2, diag);
    hitMeshes.push(core, brace1, brace2, diag);
    addShadowDisc(root, 1.2);
    return { root, hitMeshes, coreMat: woodMat };
  }

  // Volatile Holo-Pylon
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.65,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: new THREE.Color(0xea580c),
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.36, 12), stemMat);
  base.position.y = 0.18;
  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), coreMat);
  bulb.position.y = 1.05;
  bulb.castShadow = true;

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.07, 10, 24), coreMat);
  ring.position.y = 1.05;
  ring.rotation.x = Math.PI / 2;

  root.add(base, bulb, ring);
  hitMeshes.push(base, bulb, ring);
  addShadowDisc(root, 1.05);
  return { root, hitMeshes, coreMat };
}

export function buildPrismShrineMesh(): THREE.Group {
  const group = new THREE.Group();
  const plazaStone = new THREE.MeshStandardMaterial({
    color: 0xa1acb8,
    roughness: 0.78,
    metalness: 0.14,
    bumpMap: getStoneBumpTexture(),
    bumpScale: 0.05,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.3,
    metalness: 0.8,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: new THREE.Color(0xca8a04),
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.78,
  });
  const prismMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 1.15,
    roughness: 0.1,
    metalness: 0.3,
  });

  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.6, 0.55, 24), plazaStone);
  step1.position.y = 0.275;
  step1.receiveShadow = true;
  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 9.0, 0.55, 24), plazaStone);
  step2.position.y = 0.825;
  step2.receiveShadow = true;
  const plazaRing = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.12, 10, 44), prismMat);
  plazaRing.rotation.x = Math.PI / 2;
  plazaRing.position.y = 0.58;

  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 1.05, 15.5, 12), steelMat);
    leg.position.set(Math.cos(ang) * 4.4, 8.1, Math.sin(ang) * 4.4);
    leg.rotation.z = Math.cos(ang) * 0.24;
    leg.rotation.x = -Math.sin(ang) * 0.24;
    leg.castShadow = true;

    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 14.5, 8), prismMat);
    rib.position.set(Math.cos(ang) * 4.55, 8.1, Math.sin(ang) * 4.55);
    rib.rotation.z = Math.cos(ang) * 0.24;
    rib.rotation.x = -Math.sin(ang) * 0.24;

    const nextAng = ang + Math.PI / 2;
    const midX = (Math.cos(ang) + Math.cos(nextAng)) * 2.75;
    const midZ = (Math.sin(ang) + Math.sin(nextAng)) * 2.75;
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 0.45), steelMat);
    archBeam.position.set(midX, 4.6, midZ);
    archBeam.rotation.y =
      Math.atan2(Math.cos(nextAng) - Math.cos(ang), Math.sin(nextAng) - Math.sin(ang)) +
      Math.PI / 2;
    group.add(leg, rib, archBeam);
  }

  const deck1 = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 5.6, 1.25, 16), steelMat);
  deck1.position.y = 9.4;
  const deck1Glow = new THREE.Mesh(new THREE.TorusGeometry(5.45, 0.2, 10, 36), prismMat);
  deck1Glow.position.y = 9.4;
  deck1Glow.rotation.x = Math.PI / 2;

  const deck2 = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.5, 1.1, 16), steelMat);
  deck2.position.y = 16.0;
  const deck2Glow = new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.18, 10, 32), goldMat);
  deck2Glow.position.y = 16.0;
  deck2Glow.rotation.x = Math.PI / 2;

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 1.65, 12.2, 12), steelMat);
  spire.position.y = 22.4;

  const prism = new THREE.Mesh(new THREE.OctahedronGeometry(1.75, 0), prismMat);
  prism.position.y = 30.2;
  prism.scale.set(0.8, 1.75, 0.8);
  prism.name = 'shrine_prism';

  const halo = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.15, 10, 36), goldMat);
  halo.position.y = 30.2;
  halo.rotation.x = Math.PI / 3;
  halo.name = 'shrine_halo';

  group.add(step1, step2, plazaRing, deck1, deck1Glow, deck2, deck2Glow, spire, prism, halo);
  return group;
}

export function buildWildZoneRing(radius: number, colorHex: number): THREE.Group {
  const group = new THREE.Group();
  const holoMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 1.35, 48, 1, true),
    holoMat,
  );
  wall.position.y = 0.68;
  group.add(wall);

  const postGeo = new THREE.CylinderGeometry(0.16, 0.22, 2.2, 10);
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.38,
    metalness: 0.72,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 0.92,
    roughness: 0.2,
  });
  const beaconGeo = new THREE.OctahedronGeometry(0.26, 0);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const px = Math.cos(ang) * radius;
    const pz = Math.sin(ang) * radius;
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(px, 1.1, pz);
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(px, 2.45, pz);
    group.add(post, beacon);
  }
  return group;
}

export function buildPokeballMesh(ballType: BallType): THREE.Group {
  const group = new THREE.Group();
  const topColor =
    ballType === 'ultra' ? 0x1e293b : ballType === 'great' ? 0x2563eb : 0xef4444;
  const topMat = new THREE.MeshPhysicalMaterial({
    color: topColor,
    roughness: 0.2,
    metalness: 0.2,
    clearcoat: 0.7,
    clearcoatRoughness: 0.15,
  });
  const bottomMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.12,
    clearcoat: 0.55,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: ballType === 'ultra' ? 0xfacc15 : 0x0f172a,
    roughness: 0.4,
    metalness: 0.55,
  });
  const buttonMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xe0f2fe),
    emissiveIntensity: 0.65,
    roughness: 0.15,
  });

  const topHalf = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 18, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    topMat,
  );
  const bottomHalf = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 18, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    bottomMat,
  );
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.022, 10, 24), bandMat);
  band.rotation.x = Math.PI / 2;
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 14), buttonMat);
  button.rotation.x = Math.PI / 2;
  button.position.z = 0.175;

  group.add(topHalf, bottomHalf, band, button);
  return group;
}

/**
 * Helper to build detailed humanoid NPC heads with eyes, catchlights, brows, smile & sculpted hair.
 */
function addHumanoidHeadDetails(
  parent: THREE.Group,
  pos: THREE.Vector3,
  opts: {
    headRadius?: number;
    hairColor: number;
    eyeColor?: number;
    nurseLoops?: boolean;
    hatColor?: number;
    visorColor?: number;
    hasCrownHair?: boolean;
  },
): void {
  const r = opts.headRadius ?? 0.215;
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.68 });
  const hairMat = new THREE.MeshStandardMaterial({ color: opts.hairColor, roughness: 0.72 });
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: opts.eyeColor ?? 0x1e293b,
    roughness: 0.15,
    clearcoat: 0.8,
  });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
  const whiteCatchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0xbe6e62, roughness: 0.55 });

  const head = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 16), skinMat);
  head.position.copy(pos);
  head.scale.set(0.96, 1.03, 0.96);
  head.castShadow = true;
  parent.add(head);

  // Subtle nose & friendly mouth
  const nose = new THREE.Mesh(new THREE.SphereGeometry(r * 0.11, 8, 8), skinMat);
  nose.position.set(pos.x, pos.y - r * 0.08, pos.z + r * 0.95);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(r * 0.14, r * 0.032, 6, 12, Math.PI * 0.7), lipMat);
  mouth.position.set(pos.x, pos.y - r * 0.34, pos.z + r * 0.84);
  mouth.rotation.z = Math.PI * 1.15;
  parent.add(nose, mouth);

  // Expressive anime eyes + catchlights + eyebrows
  for (const side of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(r * 0.19, 10, 8), scleraMat);
    sclera.position.set(pos.x + side * r * 0.36, pos.y + r * 0.05, pos.z + r * 0.78);
    sclera.scale.set(1.1, 1.25, 0.45);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(r * 0.135, 10, 8), eyeMat);
    iris.position.set(pos.x + side * r * 0.36, pos.y + r * 0.05, pos.z + r * 0.85);
    iris.scale.set(0.95, 1.18, 0.45);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(r * 0.05, 6, 6), whiteCatchMat);
    glint.position.set(pos.x + side * r * 0.39 + r * 0.04, pos.y + r * 0.11, pos.z + r * 0.93);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.028, r * 0.16, 4, 6), hairMat);
    brow.position.set(pos.x + side * r * 0.36, pos.y + r * 0.28, pos.z + r * 0.82);
    brow.rotation.z = Math.PI / 2 - side * 0.12;
    parent.add(sclera, iris, glint, brow);
  }

  // Hair cap + front swept bangs + side locks
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(r * 1.07, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hairCap.position.set(pos.x, pos.y + r * 0.08, pos.z - r * 0.06);
  hairCap.rotation.x = -0.2;
  parent.add(hairCap);

  const hairBack = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.85, r * 0.45, 6, 12), hairMat);
  hairBack.position.set(pos.x, pos.y - r * 0.24, pos.z - r * 0.36);
  parent.add(hairBack);

  for (const side of [-1, 1]) {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(r * 0.22, r * 0.65, 8), hairMat);
    bang.position.set(pos.x + side * r * 0.45, pos.y + r * 0.35, pos.z + r * 0.62);
    bang.rotation.x = 2.35;
    bang.rotation.z = side * 0.42;
    const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.12, r * 0.52, 4, 8), hairMat);
    sideLock.position.set(pos.x + side * r * 0.86, pos.y - r * 0.15, pos.z + r * 0.15);
    parent.add(bang, sideLock);
  }

  if (opts.nurseLoops) {
    // Iconic Nurse Joy twin looped pink braids + center forehead curl
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(r * 0.36, r * 0.15, 10, 18), hairMat);
      loop.position.set(pos.x + side * r * 1.18, pos.y - r * 0.05, pos.z - r * 0.08);
      loop.rotation.y = side * 0.35;
      parent.add(loop);
    }
    const centerCurl = new THREE.Mesh(new THREE.TorusGeometry(r * 0.22, r * 0.065, 8, 12, Math.PI), hairMat);
    centerCurl.position.set(pos.x, pos.y + r * 0.56, pos.z + r * 0.82);
    centerCurl.rotation.z = Math.PI;
    parent.add(centerCurl);

    // Sculpted white nurse cap
    const capPts = [
      new THREE.Vector2(r * 0.92, 0),
      new THREE.Vector2(r * 1.12, r * 0.28),
      new THREE.Vector2(r * 0.95, r * 0.62),
      new THREE.Vector2(0.01, r * 0.72),
    ];
    const cap = new THREE.Mesh(
      new THREE.LatheGeometry(capPts, 18),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }),
    );
    cap.position.set(pos.x, pos.y + r * 0.62, pos.z - r * 0.04);
    const badge = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.16, r * 0.16, 0.03, 12),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.3 }),
    );
    badge.rotation.x = Math.PI / 2;
    badge.position.set(pos.x, pos.y + r * 0.92, pos.z + r * 0.98);
    parent.add(cap, badge);
  }

  if (opts.hatColor !== undefined) {
    const hatMat = new THREE.MeshStandardMaterial({ color: opts.hatColor, roughness: 0.52 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });
    // Sleek tailored Lumiose fedora brim & pinched crown via LatheGeometry
    const hatPts = [
      new THREE.Vector2(r * 1.66, 0.0),
      new THREE.Vector2(r * 1.54, 0.02),
      new THREE.Vector2(r * 1.12, 0.042),
      new THREE.Vector2(r * 1.06, 0.075),
      new THREE.Vector2(r * 0.94, 0.165),
      new THREE.Vector2(r * 0.64, 0.185),
      new THREE.Vector2(0.01, 0.155),
    ];
    const hat = new THREE.Mesh(new THREE.LatheGeometry(hatPts, 24), hatMat);
    hat.position.set(pos.x, pos.y + r * 0.45, pos.z - 0.01);
    hat.rotation.x = -0.08;
    const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.08, 0.022, 8, 24), bandMat);
    band.rotation.x = Math.PI / 2 - 0.08;
    band.position.set(pos.x, pos.y + r * 0.68, pos.z - 0.01);
    parent.add(hat, band);
  }

  if (opts.visorColor !== undefined) {
    const visorMat = new THREE.MeshStandardMaterial({ color: opts.visorColor, roughness: 0.45 });
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      visorMat,
    );
    crown.position.set(pos.x, pos.y + r * 0.2, pos.z - 0.02);
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 1.1, r * 1.32, 0.03, 14, 1, false, -0.7, 1.4),
      visorMat,
    );
    brim.position.set(pos.x, pos.y + r * 0.34, pos.z + r * 0.25);
    parent.add(crown, brim);
  }
}

export function buildTrainerMesh(): {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  megaRing: THREE.Mesh;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.68 });
  const vestMat = new THREE.MeshPhysicalMaterial({
    color: 0x16a34a,
    roughness: 0.5,
    sheen: 0.25,
    sheenRoughness: 0.65,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.58 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72 });
  const shoeMat = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.38, clearcoat: 0.3 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const bagMat = new THREE.MeshPhysicalMaterial({ color: 0xe11d48, roughness: 0.38, clearcoat: 0.25 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 });
  const megaMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: new THREE.Color(0xf43f5e),
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.72,
  });

  // Tapered denim trousers + rounded sculpted sneakers (no boxy rectangles!)
  const legGeo = new THREE.CylinderGeometry(0.105, 0.082, 0.52, 12);
  legGeo.translate(0, -0.26, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.135, 0.68, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.135, 0.68, 0);
  rightLeg.castShadow = true;

  const cuffGeo = new THREE.TorusGeometry(0.085, 0.018, 6, 14);
  cuffGeo.rotateX(Math.PI / 2);
  const shoeUpperGeo = new THREE.CapsuleGeometry(0.075, 0.14, 6, 12);
  shoeUpperGeo.rotateX(Math.PI / 2);
  const soleGeo = new THREE.CapsuleGeometry(0.08, 0.15, 6, 12);
  soleGeo.rotateX(Math.PI / 2);

  for (const leg of [leftLeg, rightLeg]) {
    const cuff = new THREE.Mesh(cuffGeo, trimMat);
    cuff.position.set(0, -0.5, 0);
    const shoe = new THREE.Mesh(shoeUpperGeo, shoeMat);
    shoe.position.set(0, -0.56, 0.045);
    shoe.scale.set(1.05, 0.78, 1.08);
    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, -0.625, 0.045);
    sole.scale.set(1.12, 0.42, 1.12);
    const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), trimMat);
    tongue.position.set(0, -0.51, 0.08);
    leg.add(cuff, shoe, sole, tongue);
  }

  // Sculpted tapered jacket torso (LatheGeometry waist-to-shoulder silhouette)
  const jacketPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.21, 0.04),
    new THREE.Vector2(0.19, 0.2),
    new THREE.Vector2(0.24, 0.44),
    new THREE.Vector2(0.25, 0.56),
    new THREE.Vector2(0.16, 0.64),
    new THREE.Vector2(0.01, 0.66),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(jacketPts, 18), vestMat);
  torso.position.set(0, 0.68, 0);
  torso.scale.set(1.08, 1, 0.82);
  torso.castShadow = true;

  // Sculpted dark shoulder yoke + collar + shirt V-panel
  const shoulderYoke = new THREE.Mesh(new THREE.SphereGeometry(0.255, 16, 12), sleeveMat);
  shoulderYoke.position.set(0, 1.21, -0.02);
  shoulderYoke.scale.set(1.12, 0.44, 0.84);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.042, 8, 18), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.32, 0.01);

  const shirtFront = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.42, 10), trimMat);
  shirtFront.position.set(0, 1.03, 0.16);
  shirtFront.scale.set(1.1, 1, 0.55);

  // Diagonal messenger strap + iconic red circular Z-A hip satchel + gold clasp
  const hipBag = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.09, 18), bagMat);
  hipBag.rotation.x = Math.PI / 2;
  hipBag.position.set(-0.18, 0.78, -0.18);
  hipBag.castShadow = true;
  const bagClasp = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), buckleMat);
  bagClasp.position.set(-0.18, 0.8, -0.23);

  const bagBelt = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 8, 22), bagMat);
  bagBelt.rotation.x = Math.PI / 2;
  bagBelt.position.set(0, 0.78, 0);

  const crossStrap = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.02, 8, 24), bagMat);
  crossStrap.position.set(0, 1.03, 0.01);
  crossStrap.rotation.y = Math.PI / 2;
  crossStrap.rotation.x = 0.65;

  // Articulated arms with cuffs, hands, and Mega Ring
  const armGeo = new THREE.CapsuleGeometry(0.072, 0.34, 6, 10);
  armGeo.translate(0, -0.19, 0);
  const leftArm = new THREE.Mesh(armGeo, sleeveMat);
  leftArm.position.set(-0.295, 1.24, 0);
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(armGeo, sleeveMat);
  rightArm.position.set(0.295, 1.24, 0);
  rightArm.castShadow = true;

  for (const arm of [leftArm, rightArm]) {
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.016, 6, 14), trimMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.35, 0);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), skinMat);
    hand.position.set(0, -0.43, 0.01);
    arm.add(cuff, hand);
  }

  const megaRing = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 18), megaMat);
  megaRing.rotation.x = Math.PI / 2;
  megaRing.position.set(0, -0.33, 0);
  const megaStone = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), megaMat);
  megaStone.position.set(-0.085, -0.33, 0);
  leftArm.add(megaRing, megaStone);

  // Sculpted head + expressive face + hair bangs + pinched Lumiose Fedora
  addHumanoidHeadDetails(bodyGroup, new THREE.Vector3(0, 1.54, 0.02), {
    headRadius: 0.21,
    hairColor: 0x1e293b,
    eyeColor: 0x0f766e,
    hatColor: 0x334155,
  });

  bodyGroup.add(
    leftLeg,
    rightLeg,
    torso,
    shoulderYoke,
    collar,
    shirtFront,
    hipBag,
    bagClasp,
    bagBelt,
    crossStrap,
    leftArm,
    rightArm,
  );
  addShadowDisc(root, 0.58);
  return { root, bodyGroup, leftLeg, rightLeg, leftArm, rightArm, megaRing };
}

export function buildPokemonCenterMesh(): { root: THREE.Group; healPadRing: THREE.Mesh } {
  const root = new THREE.Group();
  const stonePlinthMat = new THREE.MeshStandardMaterial({
    color: 0xd6d3d1,
    roughness: 0.75,
    bumpMap: getStoneBumpTexture(),
    bumpScale: 0.04,
  });
  const tileFloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getInteriorTileTexture(),
    roughness: 0.42,
  });
  const navyFlutedMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.3 });
  const creamWallMat = new THREE.MeshStandardMaterial({
    color: 0xf7eedc,
    map: getFacadeTexture(),
    bumpMap: getFacadeBumpTexture(),
    bumpScale: 0.03,
    roughness: 0.76,
  });
  const redAwningMat = new THREE.MeshPhysicalMaterial({
    color: 0xe11d48,
    roughness: 0.34,
    metalness: 0.16,
    clearcoat: 0.3,
  });
  const pinkAwningMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.38, metalness: 0.12 });
  const trimStoneMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.55 });
  const counterWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: getWoodGrainTexture(), roughness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
  const signCyanMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 1.05,
    roughness: 0.15,
  });
  const healMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: new THREE.Color(0x10b981),
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  // Stepped Lumiose Stone Plinth & Tiled Plaza Floor
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.48, 8.9), stonePlinthMat);
  plinth.position.set(0, 0.24, 0);
  plinth.receiveShadow = true;

  const floor = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.08, 8.0), tileFloorMat);
  floor.position.set(0, 0.5, 0);
  floor.receiveShadow = true;

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(9.8, 4.0, 0.6),
    new THREE.MeshStandardMaterial({ color: 0xf5ecd8, roughness: 0.75 }),
  );
  backWall.position.set(0, 2.5, -3.7);
  backWall.castShadow = true;

  const upperStory = new THREE.Mesh(new THREE.BoxGeometry(10.4, 3.6, 8.6), creamWallMat);
  upperStory.position.set(0, 6.4, -0.1);
  upperStory.castShadow = true;

  // Mansard Roof Cap + Cornice on upper Parisian story
  const upperCornice = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.35, 9.2), trimStoneMat);
  upperCornice.position.set(0, 8.2, -0.1);
  const mansardCap = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 6.2, 2.0, 4),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: getRoofTileTexture(), roughness: 0.62 }),
  );
  mansardCap.rotation.y = Math.PI / 4;
  mansardCap.position.set(0, 9.35, -0.1);

  // Fluted classical columns with bases & capitals
  for (const px of [-4.6, -2.0, 2.0, 4.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.0, 12), navyFlutedMat);
    col.position.set(px, 2.55, 3.85);
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.76), trimStoneMat);
    cap.position.set(px, 4.45, 3.85);
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.76), trimStoneMat);
    colBase.position.set(px, 0.62, 3.85);
    root.add(col, cap, colBase);
  }
  const sideWallL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.1, 7.6), navyFlutedMat);
  sideWallL.position.set(-4.65, 2.55, 0);
  const sideWallR = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.1, 7.6), navyFlutedMat);
  sideWallR.position.set(4.65, 2.55, 0);
  const centerAlcove = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 3.9, 16), navyFlutedMat);
  centerAlcove.position.set(0, 2.45, 3.6);

  // Bevelled Overhanging Canopy Awning + Mosaic Tiles
  const canopyBase = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.05, 9.6), redAwningMat);
  canopyBase.position.set(0, 4.55, 0.35);
  canopyBase.castShadow = true;
  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(11.7, 0.24, 9.9), trimStoneMat);
  canopyTrim.position.set(0, 4.0, 0.35);

  for (let i = -5; i <= 5; i++) {
    if (i % 2 === 0) continue;
    const tile = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.9, 0.14), pinkAwningMat);
    tile.position.set(i * 0.96, 4.55, 5.15);
    root.add(tile);
  }

  for (const mx of [-3.4, 3.4]) {
    const medallionRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.15, 10, 28), trimStoneMat);
    medallionRing.position.set(mx, 4.65, 5.22);
    const medallionDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.16, 24), redAwningMat);
    medallionDisc.rotation.x = Math.PI / 2;
    medallionDisc.position.set(mx, 4.65, 5.18);
    const medallionBand = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.16, 0.2), trimStoneMat);
    medallionBand.position.set(mx, 4.65, 5.22);
    root.add(medallionRing, medallionDisc, medallionBand);
  }

  const holoBall = buildPokeballMesh('poke');
  holoBall.scale.setScalar(3.4);
  holoBall.position.set(0, 2.75, 4.45);
  const holoSign = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 0.2), signCyanMat);
  holoSign.position.set(0, 1.55, 4.35);

  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 1.25), counterWhiteMat);
  counterBase.position.set(0, 1.02, -1.6);
  const counterTrim = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.2, 1.32), redAwningMat);
  counterTrim.position.set(0, 1.48, -1.6);

  // Detailed exterior Nurse Joy silhouette behind counter
  const nurseDress = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 14), counterWhiteMat);
  nurseDress.position.set(0, 1.45, -2.55);
  addHumanoidHeadDetails(root, new THREE.Vector3(0, 2.12, -2.55), {
    headRadius: 0.2,
    hairColor: 0xf43f5e,
    eyeColor: 0x0ea5e9,
    nurseLoops: true,
  });

  // Slatted Wooden Bench + Wrought Iron Legs on sidewalk
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.65), woodMat);
  benchSeat.position.set(3.2, 0.52, 5.4);
  const benchBack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.52, 0.08), woodMat);
  benchBack.position.set(3.2, 0.84, 5.12);
  benchBack.rotation.x = -0.14;
  for (const lx of [2.3, 4.1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.52, 8), ironMat);
    leg.position.set(lx, 0.26, 5.4);
    root.add(leg);
  }

  for (const dx of [-3.3, 3.3]) {
    const decalOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.88, 1.05, 28),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide }),
    );
    decalOuter.rotation.x = -Math.PI / 2;
    decalOuter.position.set(dx, 0.04, 5.2);
    const decalInner = new THREE.Mesh(
      new THREE.CircleGeometry(0.75, 24),
      new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.72 }),
    );
    decalInner.rotation.x = -Math.PI / 2;
    decalInner.position.set(dx, 0.035, 5.2);
    root.add(decalOuter, decalInner);
  }

  const padBase = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.3, 0.16, 28), stonePlinthMat);
  padBase.position.set(0, 0.08, 6.2);
  const healPadRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.1, 10, 36), healMat);
  healPadRing.rotation.x = Math.PI / 2;
  healPadRing.position.set(0, 0.2, 6.2);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.07, 0.34), healMat);
  crossH.position.set(0, 0.19, 6.2);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 1.2), healMat);
  crossV.position.set(0, 0.19, 6.2);

  root.add(
    plinth,
    floor,
    backWall,
    upperStory,
    upperCornice,
    mansardCap,
    sideWallL,
    sideWallR,
    centerAlcove,
    canopyBase,
    canopyTrim,
    holoBall,
    holoSign,
    counterBase,
    counterTrim,
    nurseDress,
    benchSeat,
    benchBack,
    padBase,
    healPadRing,
    crossH,
    crossV,
  );
  return { root, healPadRing };
}

export function buildGymArenaMesh(accentColor: number): { root: THREE.Group; battleRing: THREE.Mesh } {
  const root = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.68,
    metalness: 0.28,
    bumpMap: getStoneBumpTexture(),
    bumpScale: 0.05,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.48,
    metalness: 0.12,
    bumpMap: getFacadeBumpTexture(),
    bumpScale: 0.03,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.38,
    metalness: 0.58,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: new THREE.Color(accentColor),
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.5,
  });
  const portalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(accentColor),
    emissiveIntensity: 1.05,
    roughness: 0.15,
    transparent: true,
    opacity: 0.88,
  });

  // Two-tier stepped entrance plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.55, 14.8), stoneMat);
  plinth.position.set(0, 0.275, 0);
  plinth.receiveShadow = true;
  const frontStep = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 0.32, 24), stoneMat);
  frontStep.position.set(0, 0.16, 6.8);

  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(15.6, 8.6, 12.0), marbleMat);
  mainHall.position.set(0, 4.85, -0.4);
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;

  // Molded cornice & sculpted dome crown
  const upperCrown = new THREE.Mesh(new THREE.BoxGeometry(16.8, 1.2, 13.2), roofMat);
  upperCrown.position.set(0, 9.75, -0.4);
  upperCrown.castShadow = true;

  const roofDome = new THREE.Mesh(
    new THREE.SphereGeometry(5.6, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
    roofMat,
  );
  roofDome.position.set(0, 10.2, -0.4);
  const roofBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), trimMat);
  roofBeacon.position.set(0, 13.6, -0.4);

  // Flanking fluted classical columns with capitals & bases
  for (const px of [-6.4, -2.5, 2.5, 6.4]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 8.6, 14), stoneMat);
    col.position.set(px, 4.85, 5.8);
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.38, 1.25), stoneMat);
    cap.position.set(px, 9.0, 5.8);
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.36, 1.3), stoneMat);
    colBase.position.set(px, 0.72, 5.8);
    root.add(col, cap, colBase);
  }
  const doorLintel = new THREE.Mesh(new THREE.BoxGeometry(6.0, 1.1, 1.1), stoneMat);
  doorLintel.position.set(0, 5.65, 5.8);
  const doorPortal = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.6, 0.35), portalMat);
  doorPortal.position.set(0, 2.85, 5.68);

  const archGlow = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.42, 0.4), trimMat);
  archGlow.position.set(0, 9.1, 6.0);
  const crestOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.82, 0), trimMat);
  crestOrb.position.set(0, 7.45, 6.15);

  const entryPad = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.4, 0.16, 28), stoneMat);
  entryPad.position.set(0, 0.08, 8.4);
  const battleRing = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.12, 10, 36), trimMat);
  battleRing.rotation.x = Math.PI / 2;
  battleRing.position.set(0, 0.2, 8.4);

  const battleHoloMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const battleWall = new THREE.Mesh(
    new THREE.CylinderGeometry(10.8, 10.8, 1.4, 40, 1, true),
    battleHoloMat,
  );
  battleWall.position.set(0, 0.85, 0.8);

  root.add(
    plinth,
    frontStep,
    mainHall,
    upperCrown,
    roofDome,
    roofBeacon,
    doorLintel,
    doorPortal,
    archGlow,
    crestOrb,
    entryPad,
    battleRing,
    battleWall,
  );
  return { root, battleRing };
}

export function buildHouseMesh(accentColor: number): {
  root: THREE.Group;
  windowMat: THREE.MeshStandardMaterial;
  signMat: THREE.MeshStandardMaterial;
  porchPadMat: THREE.MeshStandardMaterial;
} {
  const root = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xf3ebdc,
    roughness: 0.74,
    bumpMap: getStoneBumpTexture(),
    bumpScale: 0.035,
  });
  const stoneQuoinMat = new THREE.MeshStandardMaterial({
    color: 0xd6cab6,
    roughness: 0.78,
    bumpMap: getStoneBumpTexture(),
    bumpScale: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.22 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.55 });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getRoofTileTexture(),
    roughness: 0.58,
    metalness: 0.22,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: getWoodGrainTexture(), roughness: 0.65 });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: getBrickTexture(), roughness: 0.82 });
  const awningMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.42 });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    emissive: new THREE.Color(0x0f172a),
    emissiveIntensity: 0.2,
    roughness: 0.18,
  });
  const signMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });
  const porchPadMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });

  // Stone foundation plinth + front entry steps
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.55, 9.4), stoneQuoinMat);
  plinth.position.set(0, 0.275, 0);
  plinth.receiveShadow = true;
  const frontStep = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 1.2), stoneQuoinMat);
  frontStep.position.set(0, 0.14, 4.95);

  const body = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.6, 8.2), baseMat);
  body.position.set(0, 3.3, 0);
  body.castShadow = true;
  body.receiveShadow = true;

  // Molded mid-floor stone band + eave cornice + corner stone quoins
  const midBand = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.24, 8.5), stoneQuoinMat);
  midBand.position.set(0, 3.35, 0);
  const eaveCornice = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.34, 8.9), stoneQuoinMat);
  eaveCornice.position.set(0, 6.1, 0);

  for (const cx of [-4.72, 4.72]) {
    for (const cz of [-4.02, 4.02]) {
      for (let qy = 0.9; qy <= 5.6; qy += 0.92) {
        const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.46, 0.45), stoneQuoinMat);
        quoin.position.set(cx, qy, cz);
        root.add(quoin);
      }
    }
  }

  // Overhanging Pitched Mansard Roof + Brick Chimney + Dormer Window
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 7.2, 2.9, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.set(0, 7.65, 0);
  roof.castShadow = true;

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.4, 0.95), brickMat);
  chimney.position.set(2.8, 8.4, -1.6);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 1.15), stoneQuoinMat);
  chimneyCap.position.set(2.8, 9.65, -1.6);

  const dormerBody = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.45, 1.4), baseMat);
  dormerBody.position.set(0, 7.25, 3.5);
  const dormerRoof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.95, 4), roofMat);
  dormerRoof.rotation.y = Math.PI / 4;
  dormerRoof.position.set(0, 8.4, 3.5);
  const dormerWin = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.9, 0.14), windowMat);
  dormerWin.position.set(0, 7.25, 4.18);

  // Recessed Paneled Oak Door, Stone Portico, Brass Knob & Striped Canopy Awning
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 3.15, 0.45), stoneQuoinMat);
  doorFrame.position.set(0, 2.1, 4.12);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.7, 0.22), woodMat);
  door.position.set(0, 1.9, 4.24);
  const doorKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 }),
  );
  doorKnob.position.set(0.58, 1.85, 4.39);

  // Porch columns supporting the curved awning
  for (const px of [-1.4, 1.4]) {
    const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 10), stoneQuoinMat);
    pCol.position.set(px, 2.05, 4.85);
    root.add(pCol);
  }
  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 1.5), awningMat);
  awning.position.set(0, 3.68, 4.75);
  awning.rotation.x = 0.18;

  // Framed 3D French Windows + Louvered Shutters + Flower Window Boxes
  const flowerColors = [0xf43f5e, 0xfacc15, 0xec4899, 0x38bdf8];
  const windowPositions: Array<[number, number]> = [
    [-2.85, 2.1],
    [2.85, 2.1],
    [-2.85, 4.65],
    [2.85, 4.65],
    [0, 4.65],
  ];
  windowPositions.forEach(([wx, wy], idx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.46, 0.24), trimMat);
    frame.position.set(wx, wy, 4.08);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.18, 0.28), windowMat);
    pane.position.set(wx, wy, 4.11);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.18, 0.3), trimMat);
    mullionV.position.set(wx, wy, 4.13);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.38), stoneQuoinMat);
    sill.position.set(wx, wy - 0.72, 4.2);
    root.add(frame, pane, mullionV, sill);

    if (wx !== 0) {
      for (const sSide of [-1, 1]) {
        const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.32, 0.12), shutterMat);
        shutter.position.set(wx + sSide * 1.06, wy, 4.14);
        root.add(shutter);
      }
    }
    if (wy < 3.0) {
      const fBox = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.28, 0.34), woodMat);
      fBox.position.set(wx, wy - 0.85, 4.35);
      root.add(fBox);
      for (let f = -1; f <= 1; f++) {
        const blossom = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 8, 8),
          new THREE.MeshStandardMaterial({ color: flowerColors[(idx + f + 3) % flowerColors.length], roughness: 0.7 }),
        );
        blossom.position.set(wx + f * 0.42, wy - 0.68, 4.38);
        root.add(blossom);
      }
    }
  });

  // Real-Estate Sign Post + Glowing Welcome Ring
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.9, 10), trimMat);
  post.position.set(-3.4, 0.95, 5.5);
  const crossArm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.1), trimMat);
  crossArm.position.set(-2.7, 1.85, 5.5);
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.85, 0.14), signMat);
  signBoard.position.set(-2.65, 1.4, 5.5);

  const porchRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.1, 10, 32), porchPadMat);
  porchRing.rotation.x = Math.PI / 2;
  porchRing.position.set(0, 0.12, 6.2);

  root.add(
    plinth,
    frontStep,
    body,
    midBand,
    eaveCornice,
    roof,
    chimney,
    chimneyCap,
    dormerBody,
    dormerRoof,
    dormerWin,
    doorFrame,
    door,
    doorKnob,
    awning,
    post,
    crossArm,
    signBoard,
    porchRing,
  );
  return { root, windowMat, signMat, porchPadMat };
}

function buildLoungeSofa(colorHex: number): THREE.Group {
  const sofa = new THREE.Group();
  const fabricMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.72,
    sheen: 0.4,
    sheenRoughness: 0.65,
  });
  const pillowMat = new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.75, sheen: 0.3 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.6 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 1.15), fabricMat);
  base.position.y = 0.24;
  for (const cx of [-0.95, 0, 0.95]) {
    const cushion = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.56, 6, 10), fabricMat);
    cushion.rotation.z = Math.PI / 2;
    cushion.scale.set(0.65, 1, 1.45);
    cushion.position.set(cx, 0.42, 0.08);
    sofa.add(cushion);
  }
  const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 2.7, 6, 10), fabricMat);
  back.rotation.z = Math.PI / 2;
  back.scale.set(1.3, 1, 0.8);
  back.position.set(0, 0.68, -0.44);
  for (const sx of [-1.45, 1.45]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.75, 6, 10), fabricMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(sx, 0.55, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.14, 8), legMat);
    leg.position.set(sx * 0.9, 0.07, 0.42);
    const legB = leg.clone();
    legB.position.z = -0.42;
    const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), pillowMat);
    pillow.position.set(sx * 0.78, 0.6, -0.18);
    pillow.scale.set(0.9, 0.95, 0.5);
    sofa.add(arm, leg, legB, pillow);
  }
  sofa.add(base, back);
  return sofa;
}

export function buildPokemonCenterInteriorMesh(showStarterShowcase = false): {
  root: THREE.Group;
  healPadRing: THREE.Mesh;
  starterShowcaseGroup: THREE.Group;
} {
  const root = new THREE.Group();
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getInteriorTileTexture(),
    roughness: 0.36,
  });
  const tileAccentMat = new THREE.MeshStandardMaterial({ color: 0xfef2f2, roughness: 0.42 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf7eedc, roughness: 0.76 });
  const wainscotMat = new THREE.MeshStandardMaterial({ color: 0xd6ccb8, roughness: 0.68 });
  const brickMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getBrickTexture(),
    roughness: 0.84,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getWoodGrainTexture(),
    roughness: 0.62,
  });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.95,
    roughness: 0.18,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: new THREE.Color(0x10b981),
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const warmLampMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  // Main Floor (24m wide x 18m deep) + Recessed Pokeball Inlay
  const floor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.2, 18), floorMat);
  floor.position.set(0, -0.1, 0);
  floor.receiveShadow = true;

  const centerMat = new THREE.Mesh(new THREE.CircleGeometry(3.4, 36), tileAccentMat);
  centerMat.rotation.x = -Math.PI / 2;
  centerMat.position.set(0, 0.02, -0.5);
  const centerRing = new THREE.Mesh(new THREE.RingGeometry(3.25, 3.55, 36), new THREE.MeshBasicMaterial({ color: 0xe11d48 }));
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.set(0, 0.03, -0.5);

  // Enclosed Walls + Wainscoting Trim + Brick Alcove Backdrop behind Nurse Joy
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 7.2, 0.6), wallMat);
  backWall.position.set(0, 3.6, -9);
  const backWainscot = new THREE.Mesh(new THREE.BoxGeometry(24, 1.35, 0.68), wainscotMat);
  backWainscot.position.set(0, 0.675, -8.98);
  const brickCenter = new THREE.Mesh(new THREE.BoxGeometry(9.8, 6.8, 0.4), brickMat);
  brickCenter.position.set(0, 3.4, -8.6);
  const alcoveRecess = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 4.6, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xd8d3cb, roughness: 0.78 }),
  );
  alcoveRecess.position.set(0, 3.4, -8.38);
  root.add(backWainscot, alcoveRecess);

  for (const sy of [2.3, 3.7, 5.0]) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.18, 0.65), woodMat);
    shelf.position.set(0, sy, -8.12);
    root.add(shelf);
  }
  const greenPotionMat = new THREE.MeshPhysicalMaterial({ color: 0x16a34a, roughness: 0.28, clearcoat: 0.5 });
  const honeyJarMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.25, clearcoat: 0.6 });
  const whiteBoxMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  for (const px of [-2.4, -1.9, 1.8, 2.3]) {
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.52, 12), greenPotionMat);
    bottle.position.set(px, 4.08, -8.05);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 10), whiteBoxMat);
    cap.position.set(px, 4.38, -8.05);
    root.add(bottle, cap);
  }
  for (const hx of [1.7, 2.25]) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.44, 12), honeyJarMat);
    jar.position.set(hx, 2.64, -8.05);
    root.add(jar);
  }
  for (const bx of [-2.3, -1.7]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.36), whiteBoxMat);
    box.position.set(bx, 2.62, -8.05);
    root.add(box);
  }
  const shelfBall = buildPokeballMesh('poke');
  shelfBall.scale.setScalar(1.35);
  shelfBall.position.set(-1.3, 5.34, -8.05);
  const shelfPot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.16, 0.28, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
  );
  shelfPot.position.set(2.1, 5.22, -8.05);
  root.add(shelfBall, shelfPot);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 });
  for (let li = 0; li < 5; li++) {
    const la = (li / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), leafMat);
    leaf.position.set(2.1 + Math.cos(la) * 0.15, 5.45 + (li % 2) * 0.08, -8.05 + Math.sin(la) * 0.15);
    leaf.scale.set(1.3, 0.55, 0.85);
    leaf.rotation.y = -la;
    root.add(leaf);
  }

  const frontWallL = new THREE.Mesh(new THREE.BoxGeometry(9.5, 7.2, 0.6), wallMat);
  frontWallL.position.set(-7.25, 3.6, 9);
  const frontWallR = new THREE.Mesh(new THREE.BoxGeometry(9.5, 7.2, 0.6), wallMat);
  frontWallR.position.set(7.25, 3.6, 9);
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.4, 0.6), wallMat);
  doorHeader.position.set(0, 6.0, 9);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7.2, 18), wallMat);
  leftWall.position.set(-12, 3.6, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7.2, 18), wallMat);
  rightWall.position.set(12, 3.6, 0);

  // Side wainscoting, architectural ceiling & warm pendant fixtures
  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(24.4, 0.3, 18.4),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }),
  );
  ceiling.position.set(0, 7.25, 0);
  root.add(ceiling);
  for (const sx of [-11.65, 11.65]) {
    const sideWain = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 17.6), wainscotMat);
    sideWain.position.set(sx, 0.675, 0);
    root.add(sideWain);
  }
  for (const lx of [-6.0, 0, 6.0]) {
    const pendant = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 0.35, 16), warmLampMat);
    pendant.position.set(lx, 6.65, -3.5);
    root.add(pendant);
  }

  // Nurse Joy Reception Counter + Curved Healing Machine
  const counter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.15, 1.4), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 }));
  counter.position.set(0, 0.575, -5.0);
  const counterBand = new THREE.Mesh(new THREE.BoxGeometry(6.95, 0.22, 1.48), redMat);
  counterBand.position.set(0, 1.08, -5.0);
  const healTray = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.85), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 }));
  healTray.position.set(-1.95, 1.24, -4.95);
  root.add(healTray);
  for (let i = 0; i < 6; i++) {
    const slot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), cyanMat);
    slot.position.set(-2.35 + (i % 3) * 0.4, 1.35, -5.12 + Math.floor(i / 3) * 0.34);
    root.add(slot);
  }

  // Detailed Nurse Joy standing clearly behind counter
  const nurseSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 16), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }));
  nurseSkirt.position.set(0, 1.34, -6.05);
  const nurseBodice = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.34, 6, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }));
  nurseBodice.position.set(0, 1.72, -6.05);
  const nurseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.36, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0xfdf2f8, roughness: 0.45 }));
  nurseCollar.position.set(0, 1.88, -6.05);
  const nurseBelt = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 8, 18), redMat);
  nurseBelt.rotation.x = Math.PI / 2;
  nurseBelt.position.set(0, 1.58, -6.05);
  root.add(nurseSkirt, nurseBodice, nurseCollar, nurseBelt);

  addHumanoidHeadDetails(root, new THREE.Vector3(0, 2.2, -6.05), {
    headRadius: 0.25,
    hairColor: 0xf43f5e,
    eyeColor: 0x0ea5e9,
    nurseLoops: true,
  });

  const healPadRing = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.08, 10, 32), emeraldMat);
  healPadRing.rotation.x = Math.PI / 2;
  healPadRing.position.set(0, 0.04, -3.2);

  // Quest Board Kiosk & Detailed Ranger Assistant (West Desk)
  const questBoard = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 0.4), woodMat);
  questBoard.position.set(-7.2, 1.5, -4.4);
  const questScreen = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.75, 0.14), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }));
  questScreen.position.set(-7.2, 1.62, -4.16);
  for (const [qx, qy, qc] of [
    [-7.9, 1.95, 0x10b981],
    [-7.1, 1.95, 0x38bdf8],
    [-6.3, 1.95, 0xf59e0b],
    [-7.5, 1.3, 0xf43f5e],
    [-6.6, 1.3, 0x8b5cf6],
  ] as const) {
    const note = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.46, 0.06),
      new THREE.MeshStandardMaterial({ color: qc, roughness: 0.5 }),
    );
    note.position.set(qx, qy, -4.08);
    root.add(note);
  }
  const rangerArmGeo = new THREE.CapsuleGeometry(0.075, 0.34, 6, 10);
  const rangerArmMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.52 });
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(rangerArmGeo, rangerArmMat);
    arm.position.set(-5.0 + side * 0.3, 0.96, -4.18);
    arm.rotation.z = -side * 0.22;
    root.add(arm);
  }
  const rangerLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.65, 12), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }));
  rangerLegs.position.set(-5.0, 0.34, -4.2);
  const rangerBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.5, 6, 12), rangerArmMat);
  rangerBody.position.set(-5.0, 0.94, -4.2);
  const rangerScarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 16), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }));
  rangerScarf.rotation.x = Math.PI / 2;
  rangerScarf.position.set(-5.0, 1.25, -4.2);
  root.add(rangerLegs, rangerScarf);
  addHumanoidHeadDetails(root, new THREE.Vector3(-5.0, 1.54, -4.2), {
    headRadius: 0.21,
    hairColor: 0x451a03,
    eyeColor: 0x059669,
    visorColor: 0x059669,
  });

  // Poke Mart Supply Desk + Stocked Merchandise Display Shelves (East Side)
  const martDesk = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.15, 1.4), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42 }));
  martDesk.position.set(7.0, 0.575, -4.4);
  const martTop = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.14, 1.52), cyanMat);
  martTop.position.set(7.0, 1.15, -4.4);
  const martStand = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.2, 0.5), woodMat);
  martStand.position.set(7.0, 1.6, -6.2);
  const martSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.55, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 }),
  );
  martSign.position.set(7.0, 3.55, -6.1);
  const martSignRim = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.14, 0.26), cyanMat);
  martSignRim.position.set(7.0, 3.34, -6.09);
  const martBallIcon = buildPokeballMesh('great');
  martBallIcon.scale.setScalar(1.1);
  martBallIcon.position.set(7.0, 3.62, -5.92);
  // Stocked Poké Balls & Great Balls on Mart shelves
  for (let i = 0; i < 4; i++) {
    const ball = buildPokeballMesh(i % 2 === 0 ? 'poke' : 'great');
    ball.scale.setScalar(1.2);
    ball.position.set(5.8 + i * 0.78, 2.35, -5.85);
    root.add(ball);
  }
  root.add(martTop, martStand, martSignRim, martBallIcon);

  // Cushioned Lounge Sofas + Organic Potted Indoor Ficus Trees + Exit Portal
  for (const bx of [-7.5, 7.5]) {
    const sofa = buildLoungeSofa(0xe11d48);
    sofa.position.set(bx, 0, 2.5);
    root.add(sofa);
  }
  const ficusGeom = createOrganicTreeGeometry();
  const ficusTrunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
  const ficusLeafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.74 });
  for (const px of [-10.2, 10.2]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.32, 0.7, 12), wainscotMat);
    pot.position.set(px, 0.35, -7.4);
    const trunk = new THREE.Mesh(ficusGeom.trunkGeo, ficusTrunkMat);
    trunk.scale.setScalar(0.32);
    trunk.position.set(px, 0.55, -7.4);
    const crown = new THREE.Mesh(ficusGeom.crownGeo, ficusLeafMat);
    crown.scale.setScalar(0.32);
    crown.position.set(px, 0.55, -7.4);
    root.add(pot, trunk, crown);
  }

  const exitPortal = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 1.6), cyanMat);
  exitPortal.position.set(0, 0.04, 7.7);

  // Starter Selection Showcase Pedestal in front-center lobby when starter hasn't been picked yet
  const starterShowcaseGroup = new THREE.Group();
  starterShowcaseGroup.position.set(0, 0, -0.95);
  starterShowcaseGroup.visible = showStarterShowcase;

  const showcaseBase = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.62, 1.48),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }),
  );
  showcaseBase.position.set(0, 0.31, 0);
  const showcaseTrim = new THREE.Mesh(new THREE.BoxGeometry(5.74, 0.12, 1.58), cyanMat);
  showcaseTrim.position.set(0, 0.58, 0);
  starterShowcaseGroup.add(showcaseBase, showcaseTrim);

  STARTER_IDS.forEach((starterId, idx) => {
    const sp = getSpeciesById(starterId);
    const px = -1.95 + idx * 1.3;
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.5, 0.1, 20),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.35,
      }),
    );
    pad.position.set(px, 0.67, 0);
    const padGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.035, 8, 24),
      new THREE.MeshBasicMaterial({ color: sp.primaryColor }),
    );
    padGlow.rotation.x = Math.PI / 2;
    padGlow.position.set(px, 0.725, 0);

    const podBall = buildPokeballMesh('poke');
    podBall.scale.setScalar(0.85);
    podBall.position.set(px, 0.84, 0.48);

    const preview = buildPokemonMesh(sp, { isPartner: false });
    const normScale = 0.72 / Math.max(0.7, sp.scale);
    preview.root.scale.setScalar(normScale);
    preview.root.position.set(px, 0.73, -0.05);
    preview.root.rotation.y = 0; // Face +Z toward the entering player
    preview.root.name = `showcase_${starterId}`;

    starterShowcaseGroup.add(pad, padGlow, podBall, preview.root);
  });

  root.add(
    floor,
    centerMat,
    centerRing,
    backWall,
    brickCenter,
    frontWallL,
    frontWallR,
    doorHeader,
    leftWall,
    rightWall,
    counter,
    counterBand,
    healPadRing,
    questBoard,
    questScreen,
    rangerBody,
    martDesk,
    martSign,
    exitPortal,
    starterShowcaseGroup,
  );
  return { root, healPadRing, starterShowcaseGroup };
}

export function buildGymInteriorMesh(accentColor: number): { root: THREE.Group; battleRing: THREE.Mesh } {
  const root = new THREE.Group();
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.22,
    bumpMap: getStoneBumpTexture(),
    bumpScale: 0.025,
  });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 });
  const bleacherMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: new THREE.Color(accentColor),
    emissiveIntensity: 0.85,
    roughness: 0.22,
  });
  const exitMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(32, 0.2, 26), floorMat);
  floor.position.set(0, -0.1, 0);
  floor.receiveShadow = true;

  const courtLine = new THREE.Mesh(new THREE.BoxGeometry(24, 0.03, 0.3), trimMat);
  courtLine.position.set(0, 0.02, 0);
  const battleRing = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.14, 10, 48), trimMat);
  battleRing.rotation.x = Math.PI / 2;
  battleRing.position.set(0, 0.04, 0);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(32, 10, 0.6), wallMat);
  backWall.position.set(0, 5, -13);
  const frontWallL = new THREE.Mesh(new THREE.BoxGeometry(13.5, 10, 0.6), wallMat);
  frontWallL.position.set(-9.25, 5, 13);
  const frontWallR = new THREE.Mesh(new THREE.BoxGeometry(13.5, 10, 0.6), wallMat);
  frontWallR.position.set(9.25, 5, 13);
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(5.0, 4.2, 0.6), wallMat);
  doorHeader.position.set(0, 7.9, 13);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 10, 26), wallMat);
  leftWall.position.set(-16, 5, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 10, 26), wallMat);
  rightWall.position.set(16, 5, 0);

  // Side tiered spectator benches & stadium spotlights
  for (const side of [-1, 1]) {
    for (let step = 0; step < 3; step++) {
      const tier = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 18), bleacherMat);
      tier.position.set(side * (14.6 - step * 0.9), 0.35 + step * 0.55, 0);
      root.add(tier);
    }
    const neonRail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 18), trimMat);
    neonRail.position.set(side * 12.6, 1.9, 0);
    root.add(neonRail);
  }

  for (const sx of [-11.5, 11.5]) {
    for (const sz of [-9, 9]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 9.6, 14), wallMat);
      col.position.set(sx, 4.8, sz);
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), trimMat);
      beacon.position.set(sx, 8.2, sz);
      root.add(col, beacon);
    }
  }

  // Detailed Gym Leader on Stepped Podium
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 0.35, 24), trimMat);
  podium.position.set(0, 0.175, -8.5);
  const leaderLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.72, 12), wallMat);
  leaderLegs.position.set(0, 0.65, -8.5);
  const leaderBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.56, 6, 12), trimMat);
  leaderBody.position.set(0, 1.24, -8.5);
  const leaderCape = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.1, 10, 1, true), trimMat);
  leaderCape.position.set(0, 1.05, -8.72);
  root.add(leaderLegs, leaderCape);
  addHumanoidHeadDetails(root, new THREE.Vector3(0, 1.84, -8.5), {
    headRadius: 0.24,
    hairColor: accentColor,
    eyeColor: accentColor,
  });

  const exitPortal = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 1.6), exitMat);
  exitPortal.position.set(0, 0.04, 11.4);

  root.add(
    floor,
    courtLine,
    battleRing,
    backWall,
    frontWallL,
    frontWallR,
    doorHeader,
    leftWall,
    rightWall,
    podium,
    leaderBody,
    exitPortal,
  );
  return { root, battleRing };
}

export function buildHouseInteriorMesh(accentColor: number): { root: THREE.Group } {
  const root = new THREE.Group();
  const woodFloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getWoodGrainTexture(),
    roughness: 0.65,
  });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf7eedc, roughness: 0.76 });
  const wainscotMat = new THREE.MeshStandardMaterial({ color: 0xd6cbb8, roughness: 0.68 });
  const rugMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.88 });
  const bedFrameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: getWoodGrainTexture(), roughness: 0.7 });
  const sheetMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const trophyGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: new THREE.Color(0xca8a04),
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.8,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const exitMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.2, 16), woodFloorMat);
  floor.position.set(0, -0.1, 0);
  floor.receiveShadow = true;

  const rug = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.04, 5.5), rugMat);
  rug.position.set(0, 0.02, -0.5);
  const rugBorder = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.03, 5.9), sheetMat);
  rugBorder.position.set(0, 0.015, -0.5);
  root.add(rugBorder);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(20, 6.8, 0.5), wallMat);
  backWall.position.set(0, 3.4, -8);
  const backWain = new THREE.Mesh(new THREE.BoxGeometry(19.6, 1.25, 0.14), wainscotMat);
  backWain.position.set(0, 0.625, -7.7);
  const frontWallL = new THREE.Mesh(new THREE.BoxGeometry(7.8, 6.8, 0.5), wallMat);
  frontWallL.position.set(-6.1, 3.4, 8);
  const frontWallR = new THREE.Mesh(new THREE.BoxGeometry(7.8, 6.8, 0.5), wallMat);
  frontWallR.position.set(6.1, 3.4, 8);
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 0.5), wallMat);
  doorHeader.position.set(0, 5.7, 8);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.8, 16), wallMat);
  leftWall.position.set(-10, 3.4, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.8, 16), wallMat);
  rightWall.position.set(10, 3.4, 0);
  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(20.4, 0.3, 16.4),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }),
  );
  ceiling.position.set(0, 6.85, 0);
  const centerLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.78, 0.35, 16), lampGlowMat);
  centerLamp.position.set(0, 6.35, -1.5);
  root.add(backWain, ceiling, centerLamp);

  // Cozy Healing Bed + Headboard + Pillows + Bedside Lamp
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.58, 2.2), bedFrameMat);
  bedFrame.position.set(-6.2, 0.29, -4.8);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.55, 2.26), bedFrameMat);
  headboard.position.set(-7.7, 0.85, -4.8);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.35, 1.95), sheetMat);
  mattress.position.set(-6.2, 0.72, -4.8);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.38, 1.98), rugMat);
  blanket.position.set(-5.7, 0.74, -4.8);
  for (const pz of [-5.25, -4.35]) {
    const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), sheetMat);
    pillow.position.set(-7.25, 0.98, pz);
    pillow.scale.set(0.7, 0.45, 1.15);
    root.add(pillow);
  }
  const nightStand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), bedFrameMat);
  nightStand.position.set(-7.3, 0.425, -6.5);
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.38, 14), lampGlowMat);
  lampShade.position.set(-7.3, 1.18, -6.5);
  root.add(headboard, nightStand, lampShade);

  // Living Room Cushioned Sofa + Coffee Table + Potted Plant + Framed Art
  const sofa = buildLoungeSofa(0x334155);
  sofa.position.set(4.5, 0, -2.5);
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.48, 1.35), bedFrameMat);
  table.position.set(4.5, 0.24, -0.2);

  // Framed wall paintings
  for (const [ax, ac] of [[-5.2, 0x38bdf8], [5.2, 0xf43f5e]] as const) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.4, 0.12), bedFrameMat);
    frame.position.set(ax, 3.2, -7.68);
    const canvas = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.1, 0.14),
      new THREE.MeshStandardMaterial({ color: ac, roughness: 0.6 }),
    );
    canvas.position.set(ax, 3.2, -7.66);
    root.add(frame, canvas);
  }

  // Potted indoor ficus
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.65, 12), wainscotMat);
  pot.position.set(8.2, 0.325, -6.2);
  const plant = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78 }),
  );
  plant.position.set(8.2, 1.05, -6.2);
  plant.scale.set(1, 1.35, 1);
  root.add(pot, plant);

  // Trophy Display Shelf
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 0.9), bedFrameMat);
  shelf.position.set(0, 1.1, -6.9);
  for (const tx of [-1.2, 0, 1.2]) {
    const trophy = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), trophyGoldMat);
    trophy.position.set(tx, 2.55, -6.9);
    root.add(trophy);
  }

  const exitPortal = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.08, 1.5), exitMat);
  exitPortal.position.set(0, 0.04, 6.6);

  root.add(
    floor,
    rug,
    backWall,
    frontWallL,
    frontWallR,
    doorHeader,
    leftWall,
    rightWall,
    bedFrame,
    mattress,
    blanket,
    sofa,
    table,
    shelf,
    exitPortal,
  );
  return { root };
}

export function buildSkyDome(): {
  mesh: THREE.Mesh;
  uniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
  };
} {
  const uniforms = {
    uTopColor: { value: new THREE.Color(0x3b82f6) },
    uHorizonColor: { value: new THREE.Color(0xbfe3fb) },
    uSunColor: { value: new THREE.Color(0xfff5d6) },
    uSunDir: { value: new THREE.Vector3(0.55, 0.65, 0.38).normalize() },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y * 1.15, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.58));

        // Soft stylized Lumiose high-altitude clouds
        if (dir.y > 0.04) {
          vec2 uv = dir.xz / (dir.y + 0.24) * 1.45;
          float c = fbm(uv + vec2(1.7, 3.2));
          float cloudMask = smoothstep(0.52, 0.78, c) * smoothstep(0.04, 0.26, dir.y);
          vec3 cloudCol = mix(uHorizonColor, vec3(1.0, 0.99, 0.96), 0.72);
          col = mix(col, cloudCol, cloudMask * 0.65);
        }

        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 38.0) * 0.55;
        col += uSunColor * pow(sunAmt, 6.0) * 0.14;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(440, 32, 20), mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

export function drawBadgeCanvas(
  canvas: HTMLCanvasElement,
  opts: {
    topLabel: string;
    mainLabel: string;
    hpRatio?: number;
    accentHex: string;
    badgeText?: string;
    castLabel?: string;
    castBgHex?: string;
  },
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const pad = 6;
  const radius = 14;
  ctx.fillStyle = 'rgba(11, 18, 32, 0.9)';
  ctx.strokeStyle = opts.castLabel ? (opts.castBgHex ?? '#ef4444') : opts.accentHex;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, radius);
  ctx.fill();
  ctx.stroke();

  if (opts.castLabel) {
    ctx.fillStyle = opts.castBgHex ?? '#dc2626';
    ctx.beginPath();
    ctx.roundRect(14, 12, w - 28, 34, 8);
    ctx.fill();
    ctx.font = 'bold 21px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(opts.castLabel, w / 2, 36);
  } else {
    ctx.font = 'bold 25px sans-serif';
    ctx.fillStyle = opts.accentHex;
    ctx.textAlign = 'left';
    ctx.fillText(opts.topLabel, 18, 36);

    if (opts.badgeText) {
      ctx.font = 'bold 20px sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'right';
      ctx.fillText(opts.badgeText, w - 18, 35);
    }
  }

  ctx.font = 'bold 29px sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  ctx.fillText(opts.mainLabel, 18, 73);

  if (opts.hpRatio !== undefined) {
    const barX = 18;
    const barY = 82;
    const barW = w - 36;
    const barH = 12;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(barX, barY, barW, barH);
    const ratio = Math.max(0, Math.min(1, opts.hpRatio));
    ctx.fillStyle = ratio > 0.5 ? '#22c55e' : ratio > 0.24 ? '#facc15' : '#ef4444';
    ctx.fillRect(barX, barY, barW * ratio, barH);
  }
}

export function createFloatingBadgeSprite(opts: {
  topLabel: string;
  mainLabel: string;
  hpRatio?: number;
  accentHex: string;
  badgeText?: string;
  castLabel?: string;
  castBgHex?: string;
}): { sprite: THREE.Sprite; canvas: HTMLCanvasElement; texture: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 340;
  canvas.height = 108;
  drawBadgeCanvas(canvas, opts);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.35, 1.06, 1);
  return { sprite, canvas, texture };
}

export function createOrganicTreeGeometry(): { trunkGeo: THREE.BufferGeometry; crownGeo: THREE.BufferGeometry } {
  // Tapered root-flared trunk + two angled upper boughs
  const mainTrunk = new THREE.CylinderGeometry(0.22, 0.42, 3.2, 12);
  mainTrunk.translate(0, 1.6, 0);
  const branchL = new THREE.CylinderGeometry(0.11, 0.18, 1.4, 8);
  branchL.rotateZ(0.55);
  branchL.translate(-0.42, 2.75, 0.1);
  const branchR = new THREE.CylinderGeometry(0.11, 0.18, 1.35, 8);
  branchR.rotateZ(-0.52);
  branchR.translate(0.4, 2.8, -0.1);
  const trunkGeo = mergeGeometries([mainTrunk, branchL, branchR]) ?? mainTrunk;

  // Lush multi-puff smooth foliage canopy (no jagged dodecahedron boxes!)
  const p1 = new THREE.SphereGeometry(1.72, 14, 10);
  p1.scale(1.12, 0.86, 1.06);
  p1.translate(0, 3.65, 0);
  const p2 = new THREE.SphereGeometry(1.28, 12, 10);
  p2.scale(1.05, 0.88, 1.05);
  p2.translate(0.75, 4.35, 0.35);
  const p3 = new THREE.SphereGeometry(1.22, 12, 10);
  p3.scale(1.05, 0.9, 1.0);
  p3.translate(-0.72, 4.5, -0.3);
  const p4 = new THREE.SphereGeometry(1.12, 12, 10);
  p4.translate(0.1, 5.15, 0.05);
  const p5 = new THREE.SphereGeometry(0.95, 10, 8);
  p5.translate(-0.35, 3.85, 0.68);
  const crownGeo = mergeGeometries([p1, p2, p3, p4, p5]) ?? p1;
  return { trunkGeo, crownGeo };
}
