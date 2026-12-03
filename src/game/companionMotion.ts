import type { PokemonSpecies } from './types';

export type CompanionGaitStyle =
  | 'hop_biped'
  | 'agile_stride'
  | 'quadruped_trot'
  | 'dragon_flight'
  | 'heavy_stomp'
  | 'avian_soar'
  | 'spectral_float'
  | 'serpent_slither'
  | 'blade_patrol';

export interface CompanionTargetOffset {
  forwardOffset: number;
  rightOffset: number;
  followResponsiveness: number;
  baseHoverHeight: number;
  bankFactor: number;
  isRestingPause: boolean;
}

export interface CompanionLimbPose {
  bodyOffsetY: number;
  bodyPitch: number;
  bodyRoll: number;
  bodyYawOffset: number;
  headYaw: number;
  headPitch: number;
  leftLegX: number;
  rightLegX: number;
  frontLeftLegX: number;
  frontRightLegX: number;
  backLeftLegX: number;
  backRightLegX: number;
  leftArmX: number;
  rightArmX: number;
  leftWingFlap: number;
  rightWingFlap: number;
  tailYaw: number;
  tailPitch: number;
  extraPhase: number;
}

export function getCompanionGaitStyle(
  speciesId: string,
  silhouette: PokemonSpecies['silhouette'],
): CompanionGaitStyle {
  if (
    speciesId === 'pikachu' ||
    speciesId === 'pichu' ||
    speciesId === 'cinderace' ||
    speciesId === 'scorbunny' ||
    speciesId === 'froakie' ||
    speciesId === 'squirtle'
  ) {
    return 'hop_biped';
  }
  if (silhouette === 'biped_eared') {
    return 'agile_stride';
  }
  if (silhouette === 'quadruped') {
    return 'quadruped_trot';
  }
  if (silhouette === 'dragon_winged') {
    return 'dragon_flight';
  }
  if (silhouette === 'armored_mecha') {
    return speciesId === 'scizor' ? 'agile_stride' : 'heavy_stomp';
  }
  if (silhouette === 'avian') {
    return 'avian_soar';
  }
  if (silhouette === 'spectral_float') {
    return 'spectral_float';
  }
  if (silhouette === 'serpent_hover') {
    return 'serpent_slither';
  }
  return 'blade_patrol';
}

export function computeCompanionTargetOffset(
  gait: CompanionGaitStyle,
  timeSec: number,
  isPlayerMoving: boolean,
): CompanionTargetOffset {
  if (isPlayerMoving) {
    switch (gait) {
      case 'hop_biped':
        return {
          forwardOffset: 2.35 + Math.sin(timeSec * 2.2) * 0.25,
          rightOffset: -1.65 + Math.cos(timeSec * 1.6) * 0.22,
          followResponsiveness: 7.4,
          baseHoverHeight: 0,
          bankFactor: 0.14,
          isRestingPause: false,
        };
      case 'agile_stride':
        return {
          forwardOffset: 2.55,
          rightOffset: -1.85,
          followResponsiveness: 8.2,
          baseHoverHeight: 0,
          bankFactor: 0.18,
          isRestingPause: false,
        };
      case 'quadruped_trot':
        return {
          forwardOffset: 1.55,
          rightOffset: -1.9,
          followResponsiveness: 5.6,
          baseHoverHeight: 0,
          bankFactor: 0.08,
          isRestingPause: false,
        };
      case 'dragon_flight':
        return {
          forwardOffset: 1.9 + Math.sin(timeSec * 1.4) * 0.4,
          rightOffset: -2.25,
          followResponsiveness: 6.4,
          baseHoverHeight: 0.34,
          bankFactor: 0.3,
          isRestingPause: false,
        };
      case 'heavy_stomp':
        return {
          forwardOffset: 1.25,
          rightOffset: -2.05,
          followResponsiveness: 4.3,
          baseHoverHeight: 0,
          bankFactor: 0.05,
          isRestingPause: false,
        };
      case 'avian_soar':
        return {
          forwardOffset: 2.2 + Math.sin(timeSec * 1.8) * 0.45,
          rightOffset: -2.15 + Math.cos(timeSec * 1.3) * 0.35,
          followResponsiveness: 7.8,
          baseHoverHeight: 0.56,
          bankFactor: 0.38,
          isRestingPause: false,
        };
      case 'spectral_float':
        return {
          forwardOffset: 1.65,
          rightOffset: -1.6 + Math.sin(timeSec * 2.1) * 0.35,
          followResponsiveness: 6.8,
          baseHoverHeight: 0.28,
          bankFactor: 0.24,
          isRestingPause: false,
        };
      case 'serpent_slither':
        return {
          forwardOffset: 2.1,
          rightOffset: -1.85 + Math.sin(timeSec * 3.0) * 0.55,
          followResponsiveness: 7.6,
          baseHoverHeight: 0.4,
          bankFactor: 0.32,
          isRestingPause: false,
        };
      case 'blade_patrol':
        return {
          forwardOffset: 1.95,
          rightOffset: -1.65,
          followResponsiveness: 6.6,
          baseHoverHeight: 0.26,
          bankFactor: 0.2,
          isRestingPause: false,
        };
    }
  }

  // Autonomous idle walk / orbit / patrol when trainer stands still
  switch (gait) {
    case 'hop_biped': {
      // Trots playfully between left & right sides, pausing briefly to hop/look around
      const cycle = timeSec * 0.65;
      const pause = Math.sin(cycle * 2) > 0.55;
      return {
        forwardOffset: 1.6 + Math.sin(cycle) * 1.2,
        rightOffset: Math.cos(cycle) * 2.15,
        followResponsiveness: pause ? 2.5 : 4.2,
        baseHoverHeight: 0,
        bankFactor: 0.12,
        isRestingPause: pause,
      };
    }
    case 'agile_stride': {
      // Alert perimeter guard pacing cleanly around the trainer
      const ang = timeSec * 0.72;
      return {
        forwardOffset: 1.35 + Math.sin(ang) * 1.55,
        rightOffset: Math.cos(ang) * 2.3,
        followResponsiveness: 4.5,
        baseHoverHeight: 0,
        bankFactor: 0.16,
        isRestingPause: false,
      };
    }
    case 'quadruped_trot': {
      // Calm unhurried amble with natural sniffing pauses
      const cycle = timeSec * 0.42;
      const pause = Math.cos(cycle * 2) > 0.35;
      return {
        forwardOffset: 1.1 + Math.sin(cycle) * 1.15,
        rightOffset: -1.2 + Math.cos(cycle) * 1.45,
        followResponsiveness: pause ? 1.8 : 2.9,
        baseHoverHeight: 0,
        bankFactor: 0.06,
        isRestingPause: pause,
      };
    }
    case 'dragon_flight': {
      // Sweeping figure-8 winged patrol beside and slightly ahead
      const t = timeSec * 0.62;
      return {
        forwardOffset: 1.5 + Math.sin(t * 2) * 1.15,
        rightOffset: Math.sin(t) * 2.75,
        followResponsiveness: 3.8,
        baseHoverHeight: 0.42,
        bankFactor: 0.32,
        isRestingPause: false,
      };
    }
    case 'heavy_stomp': {
      // Deliberate sentinel guard pace with firm planted halts
      const stepPhase = Math.floor(timeSec * 0.35);
      const pause = (timeSec * 0.35) % 1 > 0.55;
      const side = stepPhase % 2 === 0 ? -2.0 : 1.75;
      return {
        forwardOffset: 1.15 + (stepPhase % 3) * 0.35,
        rightOffset: side,
        followResponsiveness: pause ? 1.5 : 2.6,
        baseHoverHeight: 0,
        bankFactor: 0.04,
        isRestingPause: pause,
      };
    }
    case 'avian_soar': {
      // Continuous wide soaring circle overhead around trainer
      const ang = timeSec * 0.95;
      return {
        forwardOffset: 0.8 + Math.sin(ang) * 2.8,
        rightOffset: Math.cos(ang) * 3.0,
        followResponsiveness: 4.6,
        baseHoverHeight: 0.72,
        bankFactor: 0.42,
        isRestingPause: false,
      };
    }
    case 'spectral_float': {
      // Eerie figure-8 drift hovering smoothly near trainer
      const t = timeSec * 0.75;
      return {
        forwardOffset: 1.3 + Math.cos(t * 2) * 0.95,
        rightOffset: Math.sin(t) * 2.25,
        followResponsiveness: 3.4,
        baseHoverHeight: 0.32,
        bankFactor: 0.22,
        isRestingPause: false,
      };
    }
    case 'serpent_slither': {
      // Fast undulating S-curve glide loop
      const t = timeSec * 0.9;
      return {
        forwardOffset: 1.4 + Math.sin(t) * 1.9,
        rightOffset: Math.sin(t * 2) * 2.5,
        followResponsiveness: 4.4,
        baseHoverHeight: 0.44,
        bankFactor: 0.34,
        isRestingPause: false,
      };
    }
    case 'blade_patrol': {
      // Measured sentinel arc around trainer
      const t = timeSec * 0.58;
      return {
        forwardOffset: 1.75 + Math.cos(t) * 0.9,
        rightOffset: Math.sin(t) * 2.15,
        followResponsiveness: 3.6,
        baseHoverHeight: 0.28,
        bankFactor: 0.2,
        isRestingPause: false,
      };
    }
  }
}

export function computeCompanionLimbPose(
  gait: CompanionGaitStyle,
  timeSec: number,
  walkDist: number,
  speed: number,
  turnBank: number,
): CompanionLimbPose {
  const moving = speed > 0.35;
  const moveMix = Math.min(1, speed / 3.8);
  const stridePhase = walkDist * 2.35;
  const pose: CompanionLimbPose = {
    bodyOffsetY: 0,
    bodyPitch: 0,
    bodyRoll: turnBank,
    bodyYawOffset: 0,
    headYaw: 0,
    headPitch: 0,
    leftLegX: 0,
    rightLegX: 0,
    frontLeftLegX: 0,
    frontRightLegX: 0,
    backLeftLegX: 0,
    backRightLegX: 0,
    leftArmX: 0,
    rightArmX: 0,
    leftWingFlap: 0,
    rightWingFlap: 0,
    tailYaw: Math.sin(timeSec * 3.4) * 0.14,
    tailPitch: 0,
    extraPhase: timeSec,
  };

  switch (gait) {
    case 'hop_biped': {
      const hopPhase = moving ? stridePhase : timeSec * 3.8;
      const hopHeight = moving ? 0.26 * moveMix : 0.1;
      pose.bodyOffsetY = Math.abs(Math.sin(hopPhase)) * hopHeight;
      pose.bodyPitch = moving ? 0.14 * moveMix + Math.cos(hopPhase) * 0.08 : 0.04;
      pose.leftLegX = Math.sin(hopPhase) * (moving ? 0.65 * moveMix : 0.12);
      pose.rightLegX = -Math.sin(hopPhase) * (moving ? 0.65 * moveMix : 0.12);
      pose.leftArmX = -pose.leftLegX * 0.75 - 0.15;
      pose.rightArmX = -pose.rightLegX * 0.75 - 0.15;
      pose.tailYaw = Math.sin(timeSec * 5.2) * (moving ? 0.32 : 0.22);
      pose.headYaw = moving ? 0 : Math.sin(timeSec * 1.4) * 0.24;
      break;
    }
    case 'agile_stride': {
      const s = stridePhase * 1.15;
      pose.bodyOffsetY = moving ? Math.abs(Math.sin(s)) * 0.1 * moveMix : Math.sin(timeSec * 2.6) * 0.03;
      pose.bodyPitch = moving ? 0.2 * moveMix : 0.03;
      pose.leftLegX = Math.sin(s) * 0.72 * moveMix;
      pose.rightLegX = -Math.sin(s) * 0.72 * moveMix;
      pose.leftArmX = -pose.leftLegX * 0.85;
      pose.rightArmX = -pose.rightLegX * 0.85;
      pose.headPitch = moving ? -0.1 * moveMix : Math.sin(timeSec * 1.8) * 0.08;
      pose.headYaw = moving ? 0 : Math.sin(timeSec * 1.1) * 0.28;
      pose.tailYaw = Math.sin(s) * 0.22;
      break;
    }
    case 'quadruped_trot': {
      // Diagonal trot gait: FL + BR together, FR + BL opposite
      const s = stridePhase * 1.1;
      const swing = 0.56 * moveMix;
      pose.bodyOffsetY = moving ? Math.abs(Math.sin(s)) * 0.07 * moveMix : 0;
      pose.bodyRoll = turnBank + (moving ? Math.sin(s) * 0.06 * moveMix : 0);
      pose.frontLeftLegX = Math.sin(s) * swing;
      pose.backRightLegX = Math.sin(s) * swing;
      pose.frontRightLegX = -Math.sin(s) * swing;
      pose.backLeftLegX = -Math.sin(s) * swing;
      pose.headPitch = moving ? Math.sin(s * 2) * 0.05 : Math.sin(timeSec * 1.5) * 0.12 - 0.08;
      pose.headYaw = moving ? 0 : Math.sin(timeSec * 0.9) * 0.26;
      pose.tailYaw = Math.sin(timeSec * 4.0) * 0.28;
      break;
    }
    case 'dragon_flight': {
      const flapSpeed = moving ? 6.6 : 4.2;
      const flapAmp = moving ? 0.58 : 0.36;
      const flap = Math.sin(timeSec * flapSpeed);
      pose.bodyOffsetY = 0.34 + Math.sin(timeSec * flapSpeed - 0.6) * 0.16;
      pose.bodyPitch = moving ? 0.18 * moveMix : 0.06;
      pose.leftWingFlap = flap * flapAmp;
      pose.rightWingFlap = -flap * flapAmp;
      pose.leftLegX = moving ? 0.28 * moveMix : Math.sin(timeSec * 2.2) * 0.12;
      pose.rightLegX = moving ? 0.22 * moveMix : -Math.sin(timeSec * 2.2) * 0.12;
      pose.tailYaw = Math.sin(timeSec * 2.8) * 0.25;
      break;
    }
    case 'heavy_stomp': {
      const s = stridePhase * 0.72;
      const stepL = Math.sin(s);
      pose.bodyOffsetY = moving ? Math.abs(stepL) * 0.09 * moveMix : 0;
      pose.bodyRoll = turnBank + (moving ? stepL * 0.11 * moveMix : 0);
      pose.leftLegX = stepL * 0.44 * moveMix;
      pose.rightLegX = -stepL * 0.44 * moveMix;
      pose.leftArmX = -stepL * 0.34 * moveMix;
      pose.rightArmX = stepL * 0.34 * moveMix;
      pose.headYaw = moving ? 0 : Math.sin(timeSec * 0.7) * 0.18;
      pose.tailYaw = stepL * 0.18;
      break;
    }
    case 'avian_soar': {
      // Rhythmic wingbeats alternating with brief soaring glides
      const glideCycle = Math.sin(timeSec * 0.85);
      const isGliding = moving && glideCycle > 0.45;
      const wingWave = isGliding ? 0.16 : Math.sin(timeSec * (moving ? 8.2 : 6.0)) * (moving ? 0.66 : 0.48);
      pose.bodyOffsetY = (moving ? 0.56 : 0.68) + Math.sin(timeSec * 3.4) * 0.18;
      pose.bodyPitch = moving ? 0.24 * moveMix : 0.08;
      pose.leftWingFlap = wingWave;
      pose.rightWingFlap = -wingWave;
      pose.leftLegX = moving ? 0.45 : 0.15;
      pose.rightLegX = moving ? 0.45 : 0.15;
      pose.tailPitch = moving ? -0.15 : 0.08;
      break;
    }
    case 'spectral_float': {
      const floatT = timeSec * 2.8;
      pose.bodyOffsetY = 0.28 + Math.sin(floatT) * 0.15;
      pose.bodyRoll = turnBank + Math.sin(timeSec * 1.9) * 0.12;
      pose.bodyPitch = moving ? 0.16 * moveMix : Math.sin(floatT * 0.7) * 0.06;
      pose.leftArmX = -0.35 + Math.sin(floatT + 0.5) * 0.28;
      pose.rightArmX = -0.35 + Math.cos(floatT + 0.5) * 0.28;
      pose.headYaw = Math.sin(timeSec * 1.4) * 0.18;
      break;
    }
    case 'serpent_slither': {
      const slitherT = timeSec * (moving ? 5.6 : 3.2);
      pose.bodyOffsetY = 0.4 + Math.sin(slitherT * 0.7) * 0.14;
      pose.bodyYawOffset = Math.sin(slitherT) * (moving ? 0.26 : 0.15);
      pose.bodyRoll = turnBank + Math.cos(slitherT) * 0.18;
      pose.bodyPitch = moving ? 0.16 * moveMix + Math.sin(slitherT * 0.5) * 0.08 : 0.05;
      break;
    }
    case 'blade_patrol': {
      const hoverT = timeSec * 2.6;
      pose.bodyOffsetY = 0.26 + Math.sin(hoverT) * 0.12;
      pose.bodyPitch = moving ? 0.22 * moveMix : Math.sin(hoverT * 0.6) * 0.06;
      pose.bodyRoll = turnBank + Math.cos(hoverT * 0.8) * 0.08;
      pose.leftArmX = Math.sin(hoverT) * 0.28;
      pose.rightArmX = -Math.sin(hoverT) * 0.28;
      break;
    }
  }

  return pose;
}
