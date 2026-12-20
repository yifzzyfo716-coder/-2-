/**
 * Custom post-processing shader for beat-synced jelly/rolling-shutter screen waves,
 * radial acoustic shockwaves, directional motion ghosting, and RGB bass split.
 */
export const BassWaveShader = {
  name: 'BassWaveShader',
  uniforms: {
    tDiffuse: { value: null },
    uWaveAmp: { value: 0 },
    uWavePhase: { value: 0 },
    uShockAmp: { value: 0 },
    uRadialBlur: { value: 0 },
    uRgbSplit: { value: 0 },
    uAspect: { value: 1.7778 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uWaveAmp;
    uniform float uWavePhase;
    uniform float uShockAmp;
    uniform float uRadialBlur;
    uniform float uRgbSplit;
    uniform float uAspect;
    varying vec2 vUv;

    void main() {
      if (uWaveAmp <= 0.0004 && uRadialBlur <= 0.0004 && uShockAmp <= 0.0004) {
        gl_FragColor = texture2D(tDiffuse, vUv);
        return;
      }

      vec2 centered = vUv - 0.5;
      vec2 aspectCentered = vec2(centered.x * uAspect, centered.y);
      float dist = length(aspectCentered);
      vec2 radialDir = dist > 0.0001 ? centered / max(dist, 0.0001) : vec2(0.0);

      // Zoom inward slightly during heavy wave bursts so warped screen edges never tear
      float edgeZoom = 1.0 - min(0.055, uWaveAmp * 0.85 + uShockAmp * 0.45);
      vec2 uv = centered * edgeZoom + 0.5;

      // Dual-frequency rolling-shutter + jelly screen wave synced to beat phase
      float waveX =
        sin(uv.y * 16.0 - uWavePhase * 1.15) * 0.62 +
        sin(uv.y * 34.0 + uWavePhase * 1.95) * 0.38;
      float waveY =
        cos(uv.x * 12.0 + uWavePhase * 0.95) * 0.58 +
        cos(uv.y * 23.0 - uWavePhase * 1.50) * 0.42;

      // Radial acoustic shockwave ripple on kick transients
      float shock = sin(dist * 24.0 - uWavePhase * 1.85) * exp(-dist * 1.45) * uShockAmp;

      vec2 waveOffset = vec2(waveX * 1.18, waveY * 0.88) * uWaveAmp + radialDir * shock;
      vec2 warpedUv = clamp(uv + waveOffset, vec2(0.002), vec2(0.998));

      // Multi-tap directional wave ghosting + radial zoom blur + subtle bass RGB fringe
      if (uRadialBlur <= 0.001 && uRgbSplit <= 0.0005) {
        gl_FragColor = texture2D(tDiffuse, warpedUv);
        return;
      }

      vec2 blurVec = radialDir * (uRadialBlur * (0.28 + dist * 0.92)) + vec2(waveX, waveY) * (uRadialBlur * 0.36);
      vec2 chromaVec = blurVec * (0.65 + uRgbSplit * 45.0) + radialDir * uRgbSplit;

      vec4 accum = vec4(0.0);
      vec4 tapCenter = texture2D(tDiffuse, warpedUv);
      vec4 tapFwd1 = texture2D(tDiffuse, clamp(warpedUv + blurVec * 0.55, vec2(0.002), vec2(0.998)));
      vec4 tapBack1 = texture2D(tDiffuse, clamp(warpedUv - blurVec * 0.55, vec2(0.002), vec2(0.998)));
      float rTap = texture2D(tDiffuse, clamp(warpedUv + chromaVec, vec2(0.002), vec2(0.998))).r;
      float bTap = texture2D(tDiffuse, clamp(warpedUv - chromaVec, vec2(0.002), vec2(0.998))).b;

      accum.r = tapCenter.r * 0.36 + tapFwd1.r * 0.22 + tapBack1.r * 0.22 + rTap * 0.20;
      accum.g = tapCenter.g * 0.46 + tapFwd1.g * 0.27 + tapBack1.g * 0.27;
      accum.b = tapCenter.b * 0.36 + tapFwd1.b * 0.22 + tapBack1.b * 0.22 + bTap * 0.20;
      accum.a = tapCenter.a;

      gl_FragColor = accum;
    }
  `,
};
