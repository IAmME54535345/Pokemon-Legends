import * as THREE from 'three';
import type { BallType, PokemonSpecies } from './types';

// Shared procedural textures cached once
let contactShadowTexture: THREE.CanvasTexture | null = null;
let woodGrainTexture: THREE.CanvasTexture | null = null;
let stoneBumpTexture: THREE.CanvasTexture | null = null;
let cobbleTexture: THREE.CanvasTexture | null = null;
let roofTileTexture: THREE.CanvasTexture | null = null;
let facadeTexture: THREE.CanvasTexture | null = null;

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
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#8b5e34';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 12) {
    ctx.fillStyle = y % 24 === 0 ? '#744b27' : '#9c6b3d';
    ctx.fillRect(0, y, 256, 10);
    ctx.fillStyle = 'rgba(38, 22, 10, 0.38)';
    ctx.fillRect(0, y + 10, 256, 2);
  }
  woodGrainTexture = new THREE.CanvasTexture(canvas);
  woodGrainTexture.colorSpace = THREE.SRGBColorSpace;
  woodGrainTexture.wrapS = THREE.RepeatWrapping;
  woodGrainTexture.wrapT = THREE.RepeatWrapping;
  return woodGrainTexture;
}

export function getStoneBumpTexture(): THREE.CanvasTexture {
  if (stoneBumpTexture) return stoneBumpTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 950; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 256;
    const py = Math.abs(y) * 256;
    const v = 86 + (i % 96);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(px, py, 5, 4);
  }
  stoneBumpTexture = new THREE.CanvasTexture(canvas);
  stoneBumpTexture.wrapS = THREE.RepeatWrapping;
  stoneBumpTexture.wrapT = THREE.RepeatWrapping;
  stoneBumpTexture.repeat.set(36, 36);
  return stoneBumpTexture;
}

export function getCobbleTexture(): THREE.CanvasTexture {
  if (cobbleTexture) return cobbleTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  // Neutral bright base so vertexColors drive biome hue cleanly
  ctx.fillStyle = '#eceef2';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const cols = 8;
  const cellW = 256 / cols;
  const cellH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : cellW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const shade = 224 + (((r * 17 + c * 31) & 15) - 6);
      ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade + 2})`;
      ctx.fillRect(c * cellW + offset + 2, r * cellH + 2, cellW - 4, cellH - 4);
    }
  }
  cobbleTexture = new THREE.CanvasTexture(canvas);
  cobbleTexture.colorSpace = THREE.SRGBColorSpace;
  cobbleTexture.wrapS = THREE.RepeatWrapping;
  cobbleTexture.wrapT = THREE.RepeatWrapping;
  cobbleTexture.repeat.set(64, 64);
  return cobbleTexture;
}

export function getRoofTileTexture(): THREE.CanvasTexture {
  if (roofTileTexture) return roofTileTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2d3b4e';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? '#334155' : '#263244';
    ctx.fillRect(0, y, 256, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.fillRect(0, y + 14, 256, 2);
  }
  // Dormer window accents
  for (let x = 28; x < 230; x += 64) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, 128, 30, 38);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(x + 4, 132, 22, 28);
  }
  roofTileTexture = new THREE.CanvasTexture(canvas);
  roofTileTexture.colorSpace = THREE.SRGBColorSpace;
  roofTileTexture.wrapS = THREE.RepeatWrapping;
  roofTileTexture.wrapT = THREE.RepeatWrapping;
  return roofTileTexture;
}

export function getFacadeTexture(): THREE.CanvasTexture {
  if (facadeTexture) return facadeTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm Parisian limestone facade with subtle stone ashlar courses
  ctx.fillStyle = '#ebe3d3';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 24) {
    ctx.fillStyle = y % 48 === 0 ? 'rgba(180, 166, 142, 0.28)' : 'rgba(255, 252, 245, 0.25)';
    ctx.fillRect(0, y, 512, 2);
  }

  // Ornate stone cornice bands
  ctx.fillStyle = '#d3c7b0';
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 132, 512, 10);
  ctx.fillRect(0, 268, 512, 10);
  ctx.fillRect(0, 388, 512, 14);

  // Corner stone quoins
  ctx.fillStyle = '#ddd2be';
  for (let y = 16; y < 388; y += 32) {
    ctx.fillRect(0, y, 18, 22);
    ctx.fillRect(494, y, 18, 22);
  }

  // 3 stories of French windows with shutters, mullions & wrought-iron balconies
  for (let row = 0; row < 3; row++) {
    const wy = 28 + row * 124;
    for (let col = 0; col < 4; col++) {
      const wx = 44 + col * 116;
      // Window frame & stone lintel
      ctx.fillStyle = '#cbbba2';
      ctx.fillRect(wx - 8, wy - 10, 76, 8);
      ctx.fillStyle = '#334155';
      ctx.fillRect(wx - 4, wy - 2, 68, 86);
      // Warm interior glow / sky reflection
      ctx.fillStyle = row === 2 ? '#fde68a' : row === 1 ? '#bae6fd' : '#e0f2fe';
      ctx.fillRect(wx, wy + 2, 60, 78);
      // Window mullions
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(wx + 28, wy + 2, 4, 78);
      ctx.fillRect(wx, wy + 38, 60, 3);
      // Decorative shutters
      ctx.fillStyle = '#3b5266';
      ctx.fillRect(wx - 16, wy, 12, 82);
      ctx.fillRect(wx + 64, wy, 12, 82);
      // Wrought-iron Juliette balcony
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(wx - 8, wy + 60, 76, 5);
      for (let bx = wx - 4; bx <= wx + 64; bx += 10) {
        ctx.fillRect(bx, wy + 60, 2, 22);
      }
      ctx.fillRect(wx - 8, wy + 80, 76, 4);
    }
  }

  // Ground-floor Parisian Boutique / Cafe facade + striped awning
  ctx.fillStyle = '#3c3630';
  ctx.fillRect(0, 402, 512, 110);
  // Warm arched shop windows
  for (let col = 0; col < 3; col++) {
    const sx = 34 + col * 160;
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sx, 434, 124, 68);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sx + 60, 434, 4, 68);
  }
  // Striped Cafe Awning
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? '#0f766e' : '#f8fafc';
    ctx.fillRect(x, 402, 32, 26);
  }

  facadeTexture = new THREE.CanvasTexture(canvas);
  facadeTexture.colorSpace = THREE.SRGBColorSpace;
  return facadeTexture;
}

function addShadowDisc(parent: THREE.Group, radius: number): void {
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.025;
  disc.name = 'contact_shadow';
  parent.add(disc);
}

/**
 * Builds a composite 5-12 part procedural 3D Pokemon mesh pivoted at bottom-center (y = 0)
 * so every creature stands grounded on terrain with distinct silhouette, ears/wings/crest/eyes.
 */
export function buildPokemonMesh(
  species: PokemonSpecies,
  options: { isAlpha?: boolean; isPartner?: boolean } = {},
): {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  hitMeshes: THREE.Mesh[];
  glowAccent: THREE.Mesh | null;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const s = species.scale * (options.isAlpha ? 1.38 : 1.0);
  bodyGroup.scale.setScalar(s);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: species.primaryColor,
    roughness: 0.58,
    metalness: species.types.includes('Steel') ? 0.55 : 0.08,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: species.secondaryColor,
    roughness: 0.78,
    metalness: 0.1,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: species.accentColor,
    emissive: new THREE.Color(species.accentColor),
    emissiveIntensity: options.isAlpha ? 0.48 : 0.22,
    roughness: 0.28,
    metalness: 0.25,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: species.eyeColor,
    emissive: new THREE.Color(species.eyeColor),
    emissiveIntensity: 0.35,
    roughness: 0.15,
  });

  const hitMeshes: THREE.Mesh[] = [];
  const register = (mesh: THREE.Mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    hitMeshes.push(mesh);
    bodyGroup.add(mesh);
    return mesh;
  };

  let glowAccent: THREE.Mesh | null = null;
  const sil = species.silhouette;

  if (sil === 'biped_eared') {
    // Compact rounded paws
    const footGeo = new THREE.CapsuleGeometry(0.11, 0.14, 4, 8);
    footGeo.rotateX(Math.PI / 2);
    const lFoot = register(new THREE.Mesh(footGeo, primaryMat));
    lFoot.position.set(-0.2, 0.11, 0.08);
    const rFoot = register(new THREE.Mesh(footGeo, primaryMat));
    rFoot.position.set(0.2, 0.11, 0.08);

    // Chubby athletic torso
    const torso = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.3, 6, 12), primaryMat));
    torso.position.set(0, 0.52, 0);

    // Chest patch / belly
    const chest = register(new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), secondaryMat));
    chest.position.set(0, 0.56, 0.17);
    chest.scale.set(0.95, 0.85, 0.5);

    // Head
    const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), primaryMat));
    head.position.set(0, 1.0, 0.06);

    // Tall expressive ears + dark tips
    const earGeo = new THREE.ConeGeometry(0.095, 0.44, 8);
    const lEar = register(new THREE.Mesh(earGeo, primaryMat));
    lEar.position.set(-0.2, 1.38, 0.02);
    lEar.rotation.z = 0.28;
    const rEar = register(new THREE.Mesh(earGeo, primaryMat));
    rEar.position.set(0.2, 1.38, 0.02);
    rEar.rotation.z = -0.28;

    const earTipGeo = new THREE.ConeGeometry(0.055, 0.15, 8);
    const lEarTip = register(new THREE.Mesh(earTipGeo, secondaryMat));
    lEarTip.position.set(-0.25, 1.54, 0.02);
    lEarTip.rotation.z = 0.28;
    const rEarTip = register(new THREE.Mesh(earTipGeo, secondaryMat));
    rEarTip.position.set(0.25, 1.54, 0.02);
    rEarTip.rotation.z = -0.28;

    // Cheeks
    const tipGeo = new THREE.SphereGeometry(0.075, 8, 8);
    const lCheek = register(new THREE.Mesh(tipGeo, accentMat));
    lCheek.position.set(-0.23, 0.94, 0.24);
    const rCheek = register(new THREE.Mesh(tipGeo, accentMat));
    rCheek.position.set(0.23, 0.94, 0.24);
    glowAccent = lCheek;

    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.055, 8, 8);
    const lEye = register(new THREE.Mesh(eyeGeo, eyeMat));
    lEye.position.set(-0.12, 1.04, 0.32);
    const rEye = register(new THREE.Mesh(eyeGeo, eyeMat));
    rEye.position.set(0.12, 1.04, 0.32);

    // Arms
    const armGeo = new THREE.CapsuleGeometry(0.075, 0.22, 4, 8);
    const lArm = register(new THREE.Mesh(armGeo, primaryMat));
    lArm.position.set(-0.36, 0.62, 0.1);
    lArm.rotation.z = 0.55;
    const rArm = register(new THREE.Mesh(armGeo, primaryMat));
    rArm.position.set(0.36, 0.62, 0.1);
    rArm.rotation.z = -0.55;

    // Sculpted jagged tail (ExtrudeGeometry)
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
      bevelThickness: 0.012,
      bevelSize: 0.012,
    });
    const tail = register(new THREE.Mesh(tailGeo, primaryMat));
    tail.position.set(-0.03, 0.46, -0.34);
    tail.rotation.y = Math.PI / 2;
    tail.rotation.z = -0.32;
  } else if (sil === 'dragon_winged') {
    // Heavy legs
    const legGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.42, 10);
    const lLeg = register(new THREE.Mesh(legGeo, primaryMat));
    lLeg.position.set(-0.28, 0.21, 0);
    const rLeg = register(new THREE.Mesh(legGeo, primaryMat));
    rLeg.position.set(0.28, 0.21, 0);

    // Barrel torso + belly plate
    const torso = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.55, 8, 14), primaryMat));
    torso.position.set(0, 0.76, 0);
    torso.rotation.x = 0.22;

    const belly = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.44, 6, 12), secondaryMat));
    belly.position.set(0, 0.74, 0.18);
    belly.rotation.x = 0.22;

    // Neck + snout head
    const head = register(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.56), primaryMat));
    head.position.set(0, 1.38, 0.22);
    const crest = register(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 6), primaryMat));
    crest.position.set(0, 1.62, 0.04);
    crest.rotation.x = -0.6;

    // Eyes
    const eyeGeo = new THREE.BoxGeometry(0.08, 0.06, 0.08);
    const lEye = register(new THREE.Mesh(eyeGeo, eyeMat));
    lEye.position.set(-0.18, 1.44, 0.42);
    const rEye = register(new THREE.Mesh(eyeGeo, eyeMat));
    rEye.position.set(0.18, 1.44, 0.42);

    // Wings
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(0.95, 0.55);
    wingShape.lineTo(0.72, -0.25);
    wingShape.lineTo(0.25, -0.15);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015 });
    const lWing = register(new THREE.Mesh(wingGeo, accentMat));
    lWing.position.set(-0.28, 0.96, -0.22);
    lWing.rotation.y = Math.PI - 0.35;
    const rWing = register(new THREE.Mesh(wingGeo, accentMat));
    rWing.position.set(0.28, 0.96, -0.22);
    rWing.rotation.y = 0.35;

    // Tail + tip flame/fin
    const tail = register(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.85, 8), primaryMat));
    tail.position.set(0, 0.45, -0.65);
    tail.rotation.x = -1.2;
    glowAccent = register(new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 1), accentMat));
    glowAccent.position.set(0, 0.62, -1.04);
  } else if (sil === 'quadruped') {
    const legGeo = new THREE.CylinderGeometry(0.1, 0.09, 0.44, 8);
    const coords: [number, number][] = [
      [-0.22, 0.28],
      [0.22, 0.28],
      [-0.22, -0.28],
      [0.22, -0.28],
    ];
    for (const [lx, lz] of coords) {
      const leg = register(new THREE.Mesh(legGeo, primaryMat));
      leg.position.set(lx, 0.22, lz);
    }

    const body = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.48, 6, 12), primaryMat));
    body.position.set(0, 0.54, 0);
    body.rotation.x = Math.PI / 2;

    // Dorsal bulb / rings
    const dorsal = register(new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), secondaryMat));
    dorsal.position.set(0, 0.82, -0.06);
    glowAccent = dorsal;

    const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), primaryMat));
    head.position.set(0, 0.72, 0.45);

    const earGeo = new THREE.ConeGeometry(0.08, 0.36, 8);
    const lEar = register(new THREE.Mesh(earGeo, secondaryMat));
    lEar.position.set(-0.18, 1.0, 0.38);
    lEar.rotation.z = 0.25;
    const rEar = register(new THREE.Mesh(earGeo, secondaryMat));
    rEar.position.set(0.18, 1.0, 0.38);
    rEar.rotation.z = -0.25;

    const eyeGeo = new THREE.SphereGeometry(0.05, 8, 8);
    const lEye = register(new THREE.Mesh(eyeGeo, eyeMat));
    lEye.position.set(-0.12, 0.77, 0.68);
    const rEye = register(new THREE.Mesh(eyeGeo, eyeMat));
    rEye.position.set(0.12, 0.77, 0.68);
  } else if (sil === 'spectral_float') {
    const core = register(new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), primaryMat));
    core.position.set(0, 0.92, 0);

    const cloak = register(new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.72, 12, 1, true), secondaryMat));
    cloak.position.set(0, 0.52, 0);
    cloak.material = secondaryMat.clone();
    cloak.material.side = THREE.DoubleSide;

    const hornGeo = new THREE.ConeGeometry(0.12, 0.36, 6);
    const lHorn = register(new THREE.Mesh(hornGeo, primaryMat));
    lHorn.position.set(-0.26, 1.38, -0.05);
    lHorn.rotation.z = 0.35;
    const rHorn = register(new THREE.Mesh(hornGeo, primaryMat));
    rHorn.position.set(0.26, 1.38, -0.05);
    rHorn.rotation.z = -0.35;

    const crest = register(new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), accentMat));
    crest.position.set(0, 1.02, 0.42);
    glowAccent = crest;

    const eyeGeo = new THREE.BoxGeometry(0.12, 0.06, 0.06);
    const lEye = register(new THREE.Mesh(eyeGeo, eyeMat));
    lEye.position.set(-0.16, 1.02, 0.42);
    lEye.rotation.z = -0.22;
    const rEye = register(new THREE.Mesh(eyeGeo, eyeMat));
    rEye.position.set(0.16, 1.02, 0.42);
    rEye.rotation.z = 0.22;
  } else if (sil === 'armored_mecha') {
    // Armored hull + quad/biped stance + pincer/cross plate
    const legGeo = new THREE.BoxGeometry(0.24, 0.48, 0.28);
    const lLeg = register(new THREE.Mesh(legGeo, secondaryMat));
    lLeg.position.set(-0.34, 0.24, 0);
    const rLeg = register(new THREE.Mesh(legGeo, secondaryMat));
    rLeg.position.set(0.34, 0.24, 0);

    const hull = register(new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 1), primaryMat));
    hull.position.set(0, 0.84, 0);
    hull.scale.set(1.15, 0.9, 1.0);

    const plate = register(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.16), secondaryMat));
    plate.position.set(0, 0.92, 0.46);
    const plateV = register(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), secondaryMat));
    plateV.position.set(0, 0.92, 0.46);

    const armGeo = new THREE.BoxGeometry(0.28, 0.26, 0.62);
    const lArm = register(new THREE.Mesh(armGeo, primaryMat));
    lArm.position.set(-0.66, 0.85, 0.25);
    const rArm = register(new THREE.Mesh(armGeo, primaryMat));
    rArm.position.set(0.66, 0.85, 0.25);

    const clawGeo = new THREE.ConeGeometry(0.14, 0.36, 5);
    const lClaw = register(new THREE.Mesh(clawGeo, accentMat));
    lClaw.position.set(-0.66, 0.85, 0.68);
    lClaw.rotation.x = Math.PI / 2;
    const rClaw = register(new THREE.Mesh(clawGeo, accentMat));
    rClaw.position.set(0.66, 0.85, 0.68);
    rClaw.rotation.x = Math.PI / 2;
    glowAccent = lClaw;

    const lEye = register(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.08), eyeMat));
    lEye.position.set(-0.2, 1.0, 0.5);
    const rEye = register(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.08), eyeMat));
    rEye.position.set(0.2, 1.0, 0.5);
  } else if (sil === 'avian') {
    const body = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.46, 6, 12), primaryMat));
    body.position.set(0, 0.92, 0);
    body.rotation.x = 0.28;

    const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), primaryMat));
    head.position.set(0, 1.38, 0.15);

    const beak = register(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 6), secondaryMat));
    beak.position.set(0, 1.35, 0.42);
    beak.rotation.x = Math.PI / 2;

    // Swept wings
    const wingGeo = new THREE.BoxGeometry(0.92, 0.08, 0.48);
    const lWing = register(new THREE.Mesh(wingGeo, secondaryMat));
    lWing.position.set(-0.68, 1.08, -0.02);
    lWing.rotation.z = 0.24;
    const rWing = register(new THREE.Mesh(wingGeo, secondaryMat));
    rWing.position.set(0.68, 1.08, -0.02);
    rWing.rotation.z = -0.24;

    const plume = register(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 6), accentMat));
    plume.position.set(0, 1.62, 0.04);
    plume.rotation.x = -0.35;
    glowAccent = plume;

    const lEye = register(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat));
    lEye.position.set(-0.12, 1.42, 0.33);
    const rEye = register(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat));
    rEye.position.set(0.12, 1.42, 0.33);
  } else if (sil === 'serpent_hover') {
    // Stealth-bomber dragon / serpent silhouette (Dragapult)
    const body = register(new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.35, 10), primaryMat));
    body.position.set(0, 1.02, -0.15);
    body.rotation.x = -Math.PI / 2 + 0.15;

    const headWing = register(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 0.36), secondaryMat));
    headWing.position.set(0, 1.24, 0.42);

    const podGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.36, 8);
    const lPod = register(new THREE.Mesh(podGeo, accentMat));
    lPod.position.set(-0.56, 1.28, 0.42);
    lPod.rotation.x = Math.PI / 2;
    const rPod = register(new THREE.Mesh(podGeo, accentMat));
    rPod.position.set(0.56, 1.28, 0.42);
    rPod.rotation.x = Math.PI / 2;
    glowAccent = lPod;

    const lEye = register(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.08), eyeMat));
    lEye.position.set(-0.18, 1.26, 0.58);
    const rEye = register(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.08), eyeMat));
    rEye.position.set(0.18, 1.26, 0.58);
  } else {
    // blade_construct (Aegislash)
    const blade = register(new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.25, 0.1), secondaryMat));
    blade.position.set(0, 1.0, 0);

    const guard = register(new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.18, 0.18), primaryMat));
    guard.position.set(0, 1.35, 0);

    const shield = register(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 6), primaryMat));
    shield.position.set(0, 0.92, 0.18);
    shield.rotation.x = Math.PI / 2;

    const sash = register(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.65, 0.06), accentMat));
    sash.position.set(-0.42, 1.05, -0.05);
    sash.rotation.z = 0.25;
    glowAccent = sash;

    const eye = register(new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), eyeMat));
    eye.position.set(0, 1.15, 0.22);
  }

  addShadowDisc(root, 0.65 * s);
  return { root, bodyGroup, hitMeshes, glowAccent };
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
    // Legends Z-A Mega Crystal Cluster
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
      emissiveIntensity: 0.85,
      roughness: 0.14,
      metalness: 0.35,
    });

    const base = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), rockMat);
    base.position.set(0, 0.55, 0);
    base.scale.set(1.2, 0.65, 1.1);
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
    // Quasartico Lumiose Supply Crate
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

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.36, 8), stemMat);
  base.position.y = 0.18;
  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), coreMat);
  bulb.position.y = 1.05;
  bulb.castShadow = true;

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.07, 8, 20), coreMat);
  ring.position.y = 1.05;
  ring.rotation.x = Math.PI / 2;

  root.add(base, bulb, ring);
  hitMeshes.push(base, bulb, ring);
  addShadowDisc(root, 1.05);
  return { root, hitMeshes, coreMat };
}

export function buildPrismShrineMesh(): THREE.Group {
  // Iconic Lumiose City Prism Tower Landmark with Steel Lattice & Observation Decks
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

  // Grand stepped plaza base with glowing Z-A inlay ring
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.6, 0.55, 16), plazaStone);
  step1.position.y = 0.275;
  step1.receiveShadow = true;
  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 9.0, 0.55, 16), plazaStone);
  step2.position.y = 0.825;
  step2.receiveShadow = true;
  const plazaRing = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.12, 8, 40), prismMat);
  plazaRing.rotation.x = Math.PI / 2;
  plazaRing.position.y = 0.58;

  // 4 sweeping Prism Tower legs + cross-arch supports + glowing vertical light ribs
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 1.05, 15.5, 8), steelMat);
    leg.position.set(Math.cos(ang) * 4.4, 8.1, Math.sin(ang) * 4.4);
    leg.rotation.z = Math.cos(ang) * 0.24;
    leg.rotation.x = -Math.sin(ang) * 0.24;
    leg.castShadow = true;

    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.14, 14.5, 0.14), prismMat);
    rib.position.set(Math.cos(ang) * 4.55, 8.1, Math.sin(ang) * 4.55);
    rib.rotation.z = Math.cos(ang) * 0.24;
    rib.rotation.x = -Math.sin(ang) * 0.24;

    // Cross-beam arches between adjacent legs
    const nextAng = ang + Math.PI / 2;
    const midX = (Math.cos(ang) + Math.cos(nextAng)) * 2.75;
    const midZ = (Math.sin(ang) + Math.sin(nextAng)) * 2.75;
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 0.45), steelMat);
    archBeam.position.set(midX, 4.6, midZ);
    archBeam.rotation.y = Math.atan2(
      Math.cos(nextAng) - Math.cos(ang),
      Math.sin(nextAng) - Math.sin(ang),
    ) + Math.PI / 2;
    group.add(leg, rib, archBeam);
  }

  // Lower & Upper Observation Decks
  const deck1 = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 5.6, 1.25, 12), steelMat);
  deck1.position.y = 9.4;
  const deck1Glow = new THREE.Mesh(new THREE.TorusGeometry(5.45, 0.2, 10, 36), prismMat);
  deck1Glow.position.y = 9.4;
  deck1Glow.rotation.x = Math.PI / 2;

  const deck2 = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.5, 1.1, 12), steelMat);
  deck2.position.y = 16.0;
  const deck2Glow = new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.18, 10, 32), goldMat);
  deck2Glow.position.y = 16.0;
  deck2Glow.rotation.x = Math.PI / 2;

  // Upper spire + double halo + floating Lumiose Prism Core
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 1.65, 12.2, 10), steelMat);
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
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  // Thin holographic perimeter wall band
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 1.35, 40, 1, true),
    holoMat,
  );
  wall.position.y = 0.68;
  group.add(wall);

  const postGeo = new THREE.CylinderGeometry(0.16, 0.2, 2.2, 8);
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.4,
    metalness: 0.7,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 0.9,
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
  const topMat = new THREE.MeshStandardMaterial({
    color: topColor,
    roughness: 0.24,
    metalness: 0.18,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.24,
    metalness: 0.12,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: ballType === 'ultra' ? 0xfacc15 : 0x0f172a,
    roughness: 0.45,
    metalness: 0.5,
  });
  const buttonMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xe0f2fe),
    emissiveIntensity: 0.65,
    roughness: 0.15,
  });

  const topHalf = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    topMat,
  );
  const bottomHalf = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    bottomMat,
  );
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.022, 8, 24), bandMat);
  band.rotation.x = Math.PI / 2;
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), buttonMat);
  button.rotation.x = Math.PI / 2;
  button.position.z = 0.175;

  group.add(topHalf, bottomHalf, band, button);
  return group;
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

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.72 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const fedoraMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
  const hatBandMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.42 });
  const megaMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: new THREE.Color(0xf43f5e),
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.7,
  });

  // Slim cuffed dark denim legs + crimson sneakers with crisp white soles
  const legGeo = new THREE.CapsuleGeometry(0.095, 0.44, 4, 8);
  legGeo.translate(0, -0.26, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.14, 0.68, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.14, 0.68, 0);
  rightLeg.castShadow = true;

  const shoeGeo = new THREE.BoxGeometry(0.17, 0.12, 0.27);
  const soleGeo = new THREE.BoxGeometry(0.18, 0.04, 0.28);
  const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
  lShoe.position.set(0, -0.56, 0.04);
  const lSole = new THREE.Mesh(soleGeo, soleMat);
  lSole.position.set(0, -0.63, 0.04);
  leftLeg.add(lShoe, lSole);

  const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rShoe.position.set(0, -0.56, 0.04);
  const rSole = new THREE.Mesh(soleGeo, soleMat);
  rSole.position.set(0, -0.63, 0.04);
  rightLeg.add(rShoe, rSole);

  // Layered Emerald/Charcoal Jacket + White Undershirt + Signature Crimson Hip Bag
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.42, 6, 12), vestMat);
  torso.position.set(0, 1.0, 0);
  torso.scale.set(1.06, 1, 0.86);
  torso.castShadow = true;

  const shoulderTrim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.34), sleeveMat);
  shoulderTrim.position.set(0, 1.22, -0.02);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 8, 16), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.32, 0.01);

  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.4, 0.12), trimMat);
  shirt.position.set(0, 1.01, 0.19);

  // Red circular hip satchel bag (iconic Z-A look)
  const hipBag = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.09, 14), bagMat);
  hipBag.rotation.x = Math.PI / 2;
  hipBag.position.set(-0.18, 0.78, -0.18);
  hipBag.castShadow = true;
  const bagBelt = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.025, 6, 20), bagMat);
  bagBelt.rotation.x = Math.PI / 2;
  bagBelt.position.set(0, 0.78, 0);

  // Dark Jacket Sleeves pivoted at shoulder
  const armGeo = new THREE.CapsuleGeometry(0.075, 0.36, 4, 8);
  armGeo.translate(0, -0.2, 0);
  const leftArm = new THREE.Mesh(armGeo, sleeveMat);
  leftArm.position.set(-0.31, 1.24, 0);
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(armGeo, sleeveMat);
  rightArm.position.set(0.31, 1.24, 0);
  rightArm.castShadow = true;

  // Mega Ring Bracelet on left wrist
  const megaRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.024, 8, 16), megaMat);
  megaRing.rotation.x = Math.PI / 2;
  megaRing.position.set(0, -0.34, 0);
  leftArm.add(megaRing);

  // Head + Hair + Stylish Lumiose Fedora Hat with Brim & White Ribbon Band
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.215, 14, 12), skinMat);
  head.position.set(0, 1.54, 0.02);
  head.castShadow = true;

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.224, 14, 10, 0, Math.PI * 2, 0.35, Math.PI * 0.45),
    hairMat,
  );
  hair.position.set(0, 1.53, -0.02);

  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.245, 0.2, 16), fedoraMat);
  hatCrown.position.set(0, 1.72, 0.0);
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.248, 0.25, 0.045, 16), hatBandMat);
  hatBand.position.set(0, 1.64, 0.0);
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.38, 0.032, 20), fedoraMat);
  hatBrim.position.set(0, 1.615, 0.01);

  bodyGroup.add(
    leftLeg,
    rightLeg,
    torso,
    shoulderTrim,
    collar,
    shirt,
    hipBag,
    bagBelt,
    leftArm,
    rightArm,
    head,
    hair,
    hatCrown,
    hatBand,
    hatBrim,
  );
  addShadowDisc(root, 0.58);
  return { root, bodyGroup, leftLeg, rightLeg, leftArm, rightArm, megaRing };
}

export function buildPokemonCenterMesh(): { root: THREE.Group; healPadRing: THREE.Mesh } {
  const root = new THREE.Group();
  const stonePlinthMat = new THREE.MeshStandardMaterial({
    color: 0xd6d3d1,
    roughness: 0.78,
    bumpMap: getStoneBumpTexture(),
    bumpScale: 0.04,
  });
  const tileFloorMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
  const navyFlutedMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.28 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xf5ecd8, roughness: 0.75 });
  const redAwningMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35, metalness: 0.15 });
  const pinkAwningMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.38, metalness: 0.12 });
  const trimStoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 });
  const counterWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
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

  // Stepped Lumiose Stone Plinth & Interior Tiled Floor
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.48, 8.8), stonePlinthMat);
  plinth.position.set(0, 0.24, 0);
  plinth.receiveShadow = true;

  const floor = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.08, 8.0), tileFloorMat);
  floor.position.set(0, 0.5, 0);
  floor.receiveShadow = true;

  // Back wall + upper Parisian limestone story
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.8, 4.0, 0.6), creamWallMat);
  backWall.position.set(0, 2.5, -3.7);
  backWall.castShadow = true;

  const upperStory = new THREE.Mesh(new THREE.BoxGeometry(10.4, 3.4, 8.6), creamWallMat);
  upperStory.position.set(0, 6.2, -0.1);
  upperStory.castShadow = true;

  // Iconic Navy-Slate Fluted Corner Columns & Front Center Holo-Alcove
  for (const px of [-4.6, -2.0, 2.0, 4.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 4.2, 0.62), navyFlutedMat);
    col.position.set(px, 2.55, 3.85);
    col.castShadow = true;
    root.add(col);
  }
  const sideWallL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.1, 7.6), navyFlutedMat);
  sideWallL.position.set(-4.65, 2.55, 0);
  const sideWallR = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.1, 7.6), navyFlutedMat);
  sideWallR.position.set(4.65, 2.55, 0);
  const centerAlcove = new THREE.Mesh(new THREE.BoxGeometry(3.5, 3.9, 1.3), navyFlutedMat);
  centerAlcove.position.set(0, 2.45, 3.6);

  // Curved Red/Pink Mosaic Canopy Awning + Twin Circular Pokeball Medallions
  const canopyBase = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.1, 9.6), redAwningMat);
  canopyBase.position.set(0, 4.55, 0.35);
  canopyBase.castShadow = true;
  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.24, 9.8), trimStoneMat);
  canopyTrim.position.set(0, 4.0, 0.35);

  // Alternating pink mosaic accent tiles across front awning fascia
  for (let i = -5; i <= 5; i++) {
    if (i % 2 === 0) continue;
    const tile = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.92, 0.14), pinkAwningMat);
    tile.position.set(i * 0.96, 4.55, 5.15);
    root.add(tile);
  }

  // Twin Pokeball Medallion Arches at the front corners of the canopy
  for (const mx of [-3.4, 3.4]) {
    const medallionRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.15, 8, 24), trimStoneMat);
    medallionRing.position.set(mx, 4.65, 5.22);
    const medallionDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.16, 20), redAwningMat);
    medallionDisc.rotation.x = Math.PI / 2;
    medallionDisc.position.set(mx, 4.65, 5.18);
    const medallionBand = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.16, 0.2), trimStoneMat);
    medallionBand.position.set(mx, 4.65, 5.22);
    root.add(medallionRing, medallionDisc, medallionBand);
  }

  // Floating Glowing Holographic Pokeball + Cyan "POKEMON CENTER" Lightbox in Center Alcove
  const holoBall = buildPokeballMesh('poke');
  holoBall.scale.setScalar(3.4);
  holoBall.position.set(0, 2.75, 4.45);
  const holoSign = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 0.2), signCyanMat);
  holoSign.position.set(0, 1.55, 4.35);

  // Interior Reception Counter + Nurse Joy Figure + Apothecary Shelves
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 1.25), counterWhiteMat);
  counterBase.position.set(0, 1.02, -1.6);
  const counterTrim = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.2, 1.32), redAwningMat);
  counterTrim.position.set(0, 1.48, -1.6);

  const nurseDress = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.24, 0.55, 6, 10),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
  );
  nurseDress.position.set(0, 1.55, -2.55);
  const nurseHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.7 }),
  );
  nurseHead.position.set(0, 2.15, -2.55);
  const nurseHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.6 }),
  );
  nurseHair.position.set(0, 2.18, -2.6);
  const nurseHat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.22, 0.14, 12),
    counterWhiteMat,
  );
  nurseHat.position.set(0, 2.38, -2.55);

  // Wooden Park Bench on right sidewalk
  const benchSeat = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.14, 0.65),
    new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.8 }),
  );
  benchSeat.position.set(3.2, 0.52, 5.4);
  const benchBack = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.55, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.8 }),
  );
  benchBack.position.set(3.2, 0.84, 5.12);

  // Sidewalk Circular Pokeball Floor Decals
  for (const dx of [-3.3, 3.3]) {
    const decalOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.88, 1.05, 24),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide }),
    );
    decalOuter.rotation.x = -Math.PI / 2;
    decalOuter.position.set(dx, 0.04, 5.2);
    const decalInner = new THREE.Mesh(
      new THREE.CircleGeometry(0.75, 20),
      new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.72 }),
    );
    decalInner.rotation.x = -Math.PI / 2;
    decalInner.position.set(dx, 0.035, 5.2);
    root.add(decalOuter, decalInner);
  }

  // Front Healing Pad
  const padBase = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.3, 0.16, 24), stonePlinthMat);
  padBase.position.set(0, 0.08, 6.2);
  const healPadRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.1, 8, 32), healMat);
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
    nurseHead,
    nurseHair,
    nurseHat,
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
    color: 0x334155,
    roughness: 0.78,
    metalness: 0.22,
    bumpMap: getStoneBumpTexture(),
    bumpScale: 0.05,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: new THREE.Color(accentColor),
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.55,
  });

  // Raised Gym Court Platform + Battle Court Center Medallion
  const court = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.5, 0.42, 28), stoneMat);
  court.position.y = 0.21;
  court.receiveShadow = true;

  const centerLine = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.04, 0.25), trimMat);
  centerLine.position.y = 0.43;
  const centerCircle = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.09, 8, 28), trimMat);
  centerCircle.rotation.x = Math.PI / 2;
  centerCircle.position.y = 0.43;

  const battleRing = new THREE.Mesh(new THREE.TorusGeometry(7.9, 0.16, 8, 44), trimMat);
  battleRing.rotation.x = Math.PI / 2;
  battleRing.position.y = 0.45;

  // Legends Z-A Battle Zone Red Holographic Perimeter Wall
  const battleHoloMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const battleWall = new THREE.Mesh(
    new THREE.CylinderGeometry(9.2, 9.2, 1.85, 36, 1, true),
    battleHoloMat,
  );
  battleWall.position.y = 1.05;
  root.add(battleWall);

  // 4 Corner Elemental Spotlight Pylons
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const px = Math.cos(ang) * 7.8;
    const pz = Math.sin(ang) * 7.8;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.8, 8), stoneMat);
    post.position.set(px, 1.4, pz);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), trimMat);
    orb.position.set(px, 3.05, pz);
    root.add(post, orb);
  }

  // Twin Arched Lumiose Gym Pillars + Top Banner Arch
  const pillarGeo = new THREE.CylinderGeometry(0.45, 0.58, 6.8, 10);
  const lPillar = new THREE.Mesh(pillarGeo, stoneMat);
  lPillar.position.set(-5.4, 3.4, -6.0);
  lPillar.castShadow = true;
  const rPillar = new THREE.Mesh(pillarGeo, stoneMat);
  rPillar.position.set(5.4, 3.4, -6.0);
  rPillar.castShadow = true;

  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.95, 1.2), stoneMat);
  archBeam.position.set(0, 6.8, -6.0);
  const archGlow = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.32, 1.28), trimMat);
  archGlow.position.set(0, 6.8, -6.0);

  // Gym Leader NPC standing on back podium
  const leader = new THREE.Group();
  leader.position.set(0, 0.42, -4.8);
  const coatMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.48 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.7 });
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.8, 10), darkMat);
  legs.position.y = 0.4;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.52, 6, 10), coatMat);
  torso.position.y = 1.15;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), skinMat);
  head.position.y = 1.78;
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), trimMat);
  crest.position.y = 2.34;
  leader.add(legs, torso, head, crest);

  root.add(court, centerLine, centerCircle, battleRing, lPillar, rPillar, archBeam, archGlow, leader);
  return { root, battleRing };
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
      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y * 1.15, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.58));
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 36.0) * 0.55;
        col += uSunColor * pow(sunAmt, 6.0) * 0.14;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(440, 28, 18), mat);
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

  // Rounded dark card background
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
    // Prominent red/cyan Z-A Attack Cast Pill
    ctx.fillStyle = opts.castBgHex ?? '#dc2626';
    ctx.beginPath();
    ctx.roundRect(14, 12, w - 28, 34, 8);
    ctx.fill();
    ctx.font = 'bold 21px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(opts.castLabel, w / 2, 36);
  } else {
    // Top level / badge pill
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

  // Species / Landmark name
  ctx.font = 'bold 29px sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  ctx.fillText(opts.mainLabel, 18, 73);

  // Optional HP bar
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

