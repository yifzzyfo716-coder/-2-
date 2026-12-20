import type { GraphicsSettings } from './types';

export interface OptimizerState {
  avgFrameMs: number;
  highLoadFrames: number;
  smoothFrames: number;
  dynamicResMultiplier: number; // 0.60 .. 1.0
  shadowUpdateInterval: 1 | 2 | 3; // render shadow map every N frames
  grassThrottleMultiplier: number; // 0.45 .. 1.0
  frameCounter: number;
}

export interface OptimizerStepResult {
  state: OptimizerState;
  effectiveResolutionScale: number;
  effectiveGrassDensity: number;
  shouldUpdateShadowMap: boolean;
  isThrottling: boolean;
}

export function createOptimizerState(): OptimizerState {
  return {
    avgFrameMs: 16.6,
    highLoadFrames: 0,
    smoothFrames: 0,
    dynamicResMultiplier: 1.0,
    shadowUpdateInterval: 1,
    grassThrottleMultiplier: 1.0,
    frameCounter: 0,
  };
}

/**
 * Adaptive Anti-Lag / Mobile Optimizer for High/Ultra/Max graphics and mobile devices.
 * Monitors rolling frame times and smoothly steps down internal pixel ratio,
 * shadow map refresh rate, and grass instance count when frame times spike,
 * then recovers back to 100% once smooth.
 */
export function stepPerformanceOptimizer(
  prev: OptimizerState,
  frameMs: number,
  settings: GraphicsSettings,
  isSoftwareGl: boolean,
  isMobileDevice = false,
): OptimizerStepResult {
  const clampedMs = Math.max(4, Math.min(250, Number.isFinite(frameMs) ? frameMs : 16.6));
  const nextCounter = prev.frameCounter + 1;

  // Never interfere with software WebGL fallback or when user turns optimizer off
  if (isSoftwareGl || !settings.antiLagOptimizer) {
    return {
      state: {
        ...prev,
        avgFrameMs: clampedMs,
        highLoadFrames: 0,
        smoothFrames: 0,
        dynamicResMultiplier: 1.0,
        shadowUpdateInterval: 1,
        grassThrottleMultiplier: 1.0,
        frameCounter: nextCounter,
      },
      effectiveResolutionScale: settings.resolutionScale,
      effectiveGrassDensity: settings.grassDensity,
      shouldUpdateShadowMap: true,
      isThrottling: false,
    };
  }

  // Exponential moving average reacts promptly to sudden heavy frames without jitter
  const avgFrameMs = prev.avgFrameMs * (isMobileDevice ? 0.8 : 0.85) + clampedMs * (isMobileDevice ? 0.2 : 0.15);
  let highLoadFrames = prev.highLoadFrames;
  let smoothFrames = prev.smoothFrames;
  let dynamicResMultiplier = prev.dynamicResMultiplier;
  let shadowUpdateInterval = prev.shadowUpdateInterval;
  let grassThrottleMultiplier = prev.grassThrottleMultiplier;

  const heavyAvgThreshold = isMobileDevice ? 23.0 : 26.0;
  const heavySpikeThreshold = isMobileDevice ? 44.0 : 55.0;
  const triggerFrames = isMobileDevice ? 5 : 8;
  const recoverThreshold = isMobileDevice ? 19.5 : 20.5;
  const recoverFrames = isMobileDevice ? 14 : 18;
  const minResMultiplier = isMobileDevice ? 0.55 : 0.6;
  const minGrassMultiplier = isMobileDevice ? 0.38 : 0.45;

  if (avgFrameMs > heavyAvgThreshold || clampedMs > heavySpikeThreshold) {
    highLoadFrames += 1;
    smoothFrames = 0;

    if (highLoadFrames >= triggerFrames) {
      highLoadFrames = 0;
      const severe = avgFrameMs > (isMobileDevice ? 33 : 38) || clampedMs > (isMobileDevice ? 54 : 65);
      dynamicResMultiplier = Math.max(
        minResMultiplier,
        Number((dynamicResMultiplier - (severe ? 0.1 : 0.05)).toFixed(3)),
      );
      grassThrottleMultiplier = Math.max(
        minGrassMultiplier,
        Number((grassThrottleMultiplier - (severe ? 0.15 : 0.09)).toFixed(3)),
      );
      shadowUpdateInterval = severe || dynamicResMultiplier <= 0.74 ? 3 : 2;
    }
  } else if (avgFrameMs < recoverThreshold) {
    smoothFrames += 1;
    highLoadFrames = Math.max(0, highLoadFrames - 1);

    if (smoothFrames >= recoverFrames) {
      smoothFrames = 0;
      dynamicResMultiplier = Math.min(1.0, Number((dynamicResMultiplier + 0.05).toFixed(3)));
      grassThrottleMultiplier = Math.min(1.0, Number((grassThrottleMultiplier + 0.08).toFixed(3)));
      if (dynamicResMultiplier >= 0.94) {
        shadowUpdateInterval = 1;
      } else if (dynamicResMultiplier >= 0.78) {
        shadowUpdateInterval = 2;
      }
    }
  } else {
    highLoadFrames = Math.max(0, highLoadFrames - 1);
    smoothFrames = Math.max(0, smoothFrames - 1);
  }

  const effectiveResolutionScale = Math.max(
    0.5,
    Math.min(1.0, Number((settings.resolutionScale * dynamicResMultiplier).toFixed(3))),
  );
  const effectiveGrassDensity = Math.max(
    0.25,
    Math.min(1.0, Number((settings.grassDensity * grassThrottleMultiplier).toFixed(3))),
  );
  const shouldUpdateShadowMap = nextCounter % shadowUpdateInterval === 0;
  const isThrottling =
    dynamicResMultiplier < 0.99 || shadowUpdateInterval > 1 || grassThrottleMultiplier < 0.99;

  return {
    state: {
      avgFrameMs,
      highLoadFrames,
      smoothFrames,
      dynamicResMultiplier,
      shadowUpdateInterval,
      grassThrottleMultiplier,
      frameCounter: nextCounter,
    },
    effectiveResolutionScale,
    effectiveGrassDensity,
    shouldUpdateShadowMap,
    isThrottling,
  };
}
