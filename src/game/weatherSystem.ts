import * as THREE from 'three';
import { buildSkyDome } from './pokemonMeshes';
import type { WeatherType } from './types';

interface WeatherPalette {
  skyTopHex: number;
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  particleColor: number;
  particleSpeedY: number;
  particleDriftX: number;
  particleScaleY: number;
  particleOpacity: number;
}

const WEATHER_PALETTES: Record<WeatherType, WeatherPalette> = {
  clear: {
    skyTopHex: 0x3b82d6,
    skyHex: 0xb6def7,
    fogHex: 0xaed7f2,
    fogDensity: 0.0036,
    sunColor: 0xfff5db,
    sunIntensity: 2.25,
    hemiSky: 0x9bd4f7,
    hemiGround: 0x4b6b3b,
    hemiIntensity: 1.0,
    particleColor: 0xfef08a,
    particleSpeedY: 0.5,
    particleDriftX: 0.6,
    particleScaleY: 0.14,
    particleOpacity: 0.35,
  },
  rain: {
    skyTopHex: 0x3e5269,
    skyHex: 0x6b8299,
    fogHex: 0x677e94,
    fogDensity: 0.0068,
    sunColor: 0xcbe0f5,
    sunIntensity: 1.15,
    hemiSky: 0x7693b0,
    hemiGround: 0x2c3e35,
    hemiIntensity: 0.85,
    particleColor: 0xbae6fd,
    particleSpeedY: -22.0,
    particleDriftX: -2.2,
    particleScaleY: 1.35,
    particleOpacity: 0.72,
  },
  thunderstorm: {
    skyTopHex: 0x1e293b,
    skyHex: 0x394863,
    fogHex: 0x36445e,
    fogDensity: 0.0085,
    sunColor: 0x9bb5d6,
    sunIntensity: 0.75,
    hemiSky: 0x4c5d7d,
    hemiGround: 0x1d2633,
    hemiIntensity: 0.75,
    particleColor: 0x93c5fd,
    particleSpeedY: -28.0,
    particleDriftX: -4.8,
    particleScaleY: 1.6,
    particleOpacity: 0.82,
  },
  harsh_sun: {
    skyTopHex: 0xd97745,
    skyHex: 0xf7cfa0,
    fogHex: 0xf4c287,
    fogDensity: 0.0044,
    sunColor: 0xffd28a,
    sunIntensity: 2.75,
    hemiSky: 0xffd89e,
    hemiGround: 0x7c5329,
    hemiIntensity: 1.08,
    particleColor: 0xfb923c,
    particleSpeedY: 1.8,
    particleDriftX: 1.4,
    particleScaleY: 0.18,
    particleOpacity: 0.65,
  },
  blizzard: {
    skyTopHex: 0x94aec9,
    skyHex: 0xddeaf5,
    fogHex: 0xd3e4f2,
    fogDensity: 0.0092,
    sunColor: 0xe6f2ff,
    sunIntensity: 1.3,
    hemiSky: 0xd6e7f7,
    hemiGround: 0x64748b,
    hemiIntensity: 1.05,
    particleColor: 0xffffff,
    particleSpeedY: -5.4,
    particleDriftX: -5.2,
    particleScaleY: 0.22,
    particleOpacity: 0.85,
  },
  mystic_fog: {
    skyTopHex: 0x4c3f78,
    skyHex: 0x8e86ba,
    fogHex: 0x7a72a6,
    fogDensity: 0.0102,
    sunColor: 0xe9d5ff,
    sunIntensity: 1.05,
    hemiSky: 0xa78bfa,
    hemiGround: 0x2e2a47,
    hemiIntensity: 0.9,
    particleColor: 0xd8b4fe,
    particleSpeedY: 0.7,
    particleDriftX: 0.8,
    particleScaleY: 0.24,
    particleOpacity: 0.62,
  },
};

const _skyColor = new THREE.Color();
const _targetSky = new THREE.Color();
const _targetTop = new THREE.Color();
const _fogColor = new THREE.Color();
const _targetFog = new THREE.Color();
const _sunColor = new THREE.Color();
const _hemiSky = new THREE.Color();
const _hemiGround = new THREE.Color();
const _dummy = new THREE.Object3D();

export class DynamicWeatherSystem {
  public currentWeather: WeatherType = 'clear';
  private particleCount = 620;
  private particles: THREE.InstancedMesh;
  private particleMat: THREE.MeshBasicMaterial;
  private offsets: Float32Array;
  private skyDome: ReturnType<typeof buildSkyDome>;
  private lightningTimer = 5;
  private flashIntensity = 0;

  constructor(scene: THREE.Scene) {
    this.skyDome = buildSkyDome();
    scene.add(this.skyDome.mesh);

    const geo = new THREE.BoxGeometry(0.055, 0.62, 0.055);
    this.particleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
    this.particles = new THREE.InstancedMesh(geo, this.particleMat, this.particleCount);
    this.particles.frustumCulled = false;

    this.offsets = new Float32Array(this.particleCount * 3);
    for (let i = 0; i < this.particleCount; i++) {
      this.offsets[i * 3] = (Math.random() - 0.5) * 68;
      this.offsets[i * 3 + 1] = Math.random() * 26;
      this.offsets[i * 3 + 2] = (Math.random() - 0.5) * 68;
    }
    scene.add(this.particles);
  }

  public setWeather(w: WeatherType): void {
    this.currentWeather = w;
  }

  public setIndoor(indoor: boolean): void {
    this.skyDome.mesh.visible = !indoor;
    this.particles.visible = !indoor;
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    scene: THREE.Scene,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
    onThunder?: () => void,
  ): void {
    if (!this.particles.visible) return;
    const pal = WEATHER_PALETTES[this.currentWeather];
    const blend = 1 - Math.exp(-1.6 * dt);

    this.skyDome.mesh.position.set(playerPos.x, 0, playerPos.z);

    if (scene.background instanceof THREE.Color) {
      _skyColor.copy(scene.background);
      _targetSky.setHex(pal.skyHex);
      _skyColor.lerp(_targetSky, blend);
      scene.background.copy(_skyColor);
      this.skyDome.uniforms.uHorizonColor.value.copy(_skyColor);
    }

    _targetTop.setHex(pal.skyTopHex);
    this.skyDome.uniforms.uTopColor.value.lerp(_targetTop, blend);

    if (scene.fog instanceof THREE.FogExp2) {
      _fogColor.copy(scene.fog.color);
      _targetFog.setHex(pal.fogHex);
      _fogColor.lerp(_targetFog, blend);
      scene.fog.color.copy(_fogColor);
      scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, pal.fogDensity, blend);
    }

    // Lightning flash during Thunderstorm
    if (this.currentWeather === 'thunderstorm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 4.5 + Math.random() * 6.5;
        this.flashIntensity = 3.2;
        onThunder?.();
      }
    }
    this.flashIntensity = Math.max(0, this.flashIntensity - dt * 11);

    _sunColor.setHex(pal.sunColor);
    sunLight.color.lerp(_sunColor, blend);
    this.skyDome.uniforms.uSunColor.value.copy(sunLight.color);
    sunLight.intensity =
      THREE.MathUtils.lerp(sunLight.intensity, pal.sunIntensity, blend) +
      this.flashIntensity;

    _hemiSky.setHex(pal.hemiSky);
    _hemiGround.setHex(pal.hemiGround);
    hemiLight.color.lerp(_hemiSky, blend);
    hemiLight.groundColor.lerp(_hemiGround, blend);
    hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, pal.hemiIntensity, blend);

    // Update weather particle ring buffer around player
    this.particleMat.color.setHex(pal.particleColor);
    this.particleMat.opacity = THREE.MathUtils.lerp(
      this.particleMat.opacity,
      pal.particleOpacity,
      blend,
    );

    const tiltZ = pal.particleDriftX !== 0 ? Math.atan2(pal.particleDriftX, Math.abs(pal.particleSpeedY) + 1) : 0;

    for (let i = 0; i < this.particleCount; i++) {
      const ix = i * 3;
      this.offsets[ix] += pal.particleDriftX * dt;
      this.offsets[ix + 1] += pal.particleSpeedY * dt;

      if (this.offsets[ix + 1] < 0) this.offsets[ix + 1] += 26;
      if (this.offsets[ix + 1] > 26) this.offsets[ix + 1] -= 26;
      if (this.offsets[ix] < -34) this.offsets[ix] += 68;
      if (this.offsets[ix] > 34) this.offsets[ix] -= 68;

      _dummy.position.set(
        playerPos.x + this.offsets[ix],
        playerPos.y - 2 + this.offsets[ix + 1],
        playerPos.z + this.offsets[ix + 2],
      );
      _dummy.rotation.set(0, 0, tiltZ);
      _dummy.scale.set(1, pal.particleScaleY, 1);
      _dummy.updateMatrix();
      this.particles.setMatrixAt(i, _dummy.matrix);
    }
    this.particles.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.particles.geometry.dispose();
    this.particleMat.dispose();
    this.skyDome.mesh.geometry.dispose();
    (this.skyDome.mesh.material as THREE.Material).dispose();
  }
}
