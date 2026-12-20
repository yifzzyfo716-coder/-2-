import type { GraphicsSettings } from './types';

export type CullCategory = 'landmark' | 'foliage' | 'grass' | 'prop';

export interface DistanceCullDistances {
  landmark: number;
  foliage: number;
  grass: number;
  prop: number;
}

export interface DistanceCullThresholdsParams {
  isMobileDevice: boolean;
  graphicsSettings: Pick<GraphicsSettings, 'preset' | 'potatoMode'>;
  isAerialOrFreeCam?: boolean;
}

export interface DistanceCullEvalParams {
  objX: number;
  objZ: number;
  radius?: number;
  playerX: number;
  playerZ: number;
  camX: number;
  camZ: number;
  maxDistance: number;
  currentlyVisible: boolean;
  hysteresisMeters?: number;
  forceVisible?: boolean;
}

/**
 * Computes distance-culling thresholds (in world meters) per category so distant
 * landmarks, pine groves/palms, grass chunks, and props cleanly hide when far away
 * to reduce draw calls and GPU fill-rate load.
 */
export function computeEnvironmentCullDistances(
  params: DistanceCullThresholdsParams,
): DistanceCullDistances {
  const { isMobileDevice, graphicsSettings, isAerialOrFreeCam = false } = params;
  const isLowOrPotato = Boolean(graphicsSettings.potatoMode) || graphicsSettings.preset === 'low';
  const isMedium = !isLowOrPotato && graphicsSettings.preset === 'medium';

  let base: DistanceCullDistances;
  if (isMobileDevice) {
    if (isLowOrPotato) {
      base = { landmark: 145, foliage: 95, grass: 58, prop: 105 };
    } else if (isMedium) {
      base = { landmark: 175, foliage: 118, grass: 74, prop: 128 };
    } else {
      base = { landmark: 205, foliage: 138, grass: 88, prop: 150 };
    }
  } else if (isLowOrPotato) {
    base = { landmark: 175, foliage: 120, grass: 72, prop: 130 };
  } else if (isMedium) {
    base = { landmark: 230, foliage: 155, grass: 96, prop: 165 };
  } else {
    base = { landmark: 285, foliage: 190, grass: 122, prop: 200 };
  }

  if (!isAerialOrFreeCam) {
    return base;
  }

  const aerialScale = 1.35;
  return {
    landmark: Math.round(base.landmark * aerialScale),
    foliage: Math.round(base.foliage * aerialScale),
    grass: Math.round(base.grass * aerialScale),
    prop: Math.round(base.prop * aerialScale),
  };
}

/**
 * Zero-allocation distance-culling check using the closer of player or camera position
 * minus the object's bounding radius, plus hysteresis to prevent boundary popping.
 */
export function evaluateDistanceCullVisibility(params: DistanceCullEvalParams): boolean {
  if (params.forceVisible) return true;

  const dxPlayer = params.objX - params.playerX;
  const dzPlayer = params.objZ - params.playerZ;
  const distPlayer = Math.hypot(dxPlayer, dzPlayer);

  const dxCam = params.objX - params.camX;
  const dzCam = params.objZ - params.camZ;
  const distCam = Math.hypot(dxCam, dzCam);

  const radius = params.radius && params.radius > 0 ? params.radius : 0;
  const effectiveDist = Math.min(distPlayer, distCam) - radius;

  const halfHyst = Math.max(0, params.hysteresisMeters ?? 14) * 0.5;
  if (params.currentlyVisible) {
    return effectiveDist <= params.maxDistance + halfHyst;
  }
  return effectiveDist <= Math.max(0, params.maxDistance - halfHyst);
}
