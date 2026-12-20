import * as THREE from 'three';
import {
  RANK_ICON_PATHS,
  resolvePlayerRankBadges,
  type IceSkaterPose,
  type RankBadgeId,
  type VillageWinterActivityPose,
  type VillageWinterNpcSpec,
} from './catalog';
import type { ProceduralTexturePack } from './textures';
import type { CharacterAppearance, CharacterGender, PhoneCameraFacing } from './types';
import {
  EYE_COLOR_PALETTE,
  SKIN_TONE_PALETTE,
  sanitizeCharacterAppearance,
} from './characterRules';

export type CharacterAnimState = 'idle' | 'walk' | 'run' | 'jump' | 'fall';

export interface CharacterRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  hairGroup: THREE.Group;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  leftShin: THREE.Group;
  leftFoot: THREE.Group;
  rightLeg: THREE.Group;
  rightShin: THREE.Group;
  rightFoot: THREE.Group;
  contactShadow: THREE.Mesh;
  nameSprite?: THREE.Sprite;
  speakingMicSprite?: THREE.Sprite;
  isSpeaking?: boolean;
  voiceRing?: THREE.Mesh;
  vipAuraRing?: THREE.Mesh;
  vipCrownGroup?: THREE.Group;
  rainbowNameplate?: boolean;
  vipAura?: boolean;
  sickleGroup?: THREE.Group;
  phoneGroup?: THREE.Group;
  holdingPhone?: boolean;
  phoneCameraFacing?: PhoneCameraFacing;
  phoneHoldBlend?: number;
  harvestSwingTimer?: number;
  walkPhase: number;
  animState: CharacterAnimState;
  smoothedSpeed?: number;
  gender?: CharacterGender;
  appearance?: CharacterAppearance;
  setAppearance?: (appearance: CharacterAppearance) => void;
  winterHatGroup?: THREE.Group;
  winterScarfGroup?: THREE.Group;
  setWinterOutfit?: (active: boolean) => void;
}

export interface CharacterPhoneHoldPose {
  blend: number;
  rightArmX: number;
  rightArmZ: number;
  rightForearmX: number;
  rightForearmZ: number;
  headPitchX: number;
  headYawY: number;
}

/**
 * Pure joint-angle solver for raising and lowering a realistic handheld iPhone.
 * - blend = 0: neutral (phone lowered)
 * - blend = 1: raised in front of player ('back' viewing/world photo vs 'front' extended selfie)
 */
export function computeCharacterPhoneHoldPose(
  blend: number,
  facing: PhoneCameraFacing = 'back',
): CharacterPhoneHoldPose {
  const b = Math.max(0, Math.min(1, Number.isFinite(blend) ? blend : 0));
  if (b <= 0) {
    return {
      blend: 0,
      rightArmX: 0,
      rightArmZ: 0,
      rightForearmX: 0,
      rightForearmZ: 0,
      headPitchX: 0,
      headYawY: 0,
    };
  }
  if (facing === 'front') {
    return {
      blend: b,
      rightArmX: -1.48 * b,
      rightArmZ: 0.22 * b,
      rightForearmX: -0.34 * b,
      rightForearmZ: -0.1 * b,
      headPitchX: -0.04 * b,
      headYawY: -0.12 * b,
    };
  }
  return {
    blend: b,
    rightArmX: -1.16 * b,
    rightArmZ: 0.14 * b,
    rightForearmX: -0.92 * b,
    rightForearmZ: -0.18 * b,
    headPitchX: 0.18 * b,
    headYawY: -0.08 * b,
  };
}

export const SPEAKING_MIC_BASE_Y = 2.76;

/**
 * Pure vertical bounce offset (meters) for the overhead speaking microphone icon.
 * Oscillates smoothly up and down [0 .. +0.14] when a player is speaking.
 */
export function computeSpeakingMicBounceOffset(elapsed: number): number {
  const t = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
  return (0.5 - 0.5 * Math.cos(t * 7.2)) * 0.14;
}

export interface CharacterPoseAngles {
  state: CharacterAnimState;
  hipsY: number;
  hipsRollZ: number;
  torsoPitchX: number;
  torsoYawY: number;
  torsoRollZ: number;
  headPitchX: number;
  headYawY: number;
  leftArmX: number;
  leftArmZ: number;
  leftForearmX: number;
  rightArmX: number;
  rightArmZ: number;
  rightForearmX: number;
  leftLegX: number;
  leftShinX: number;
  leftFootX: number;
  rightLegX: number;
  rightShinX: number;
  rightFootX: number;
}

interface LoadedRankIcon {
  canvas: HTMLCanvasElement;
}

const rankIconCache = new Map<RankBadgeId, LoadedRankIcon>();
interface ActiveNameplateEntry {
  canvas: HTMLCanvasElement;
  tex: THREE.CanvasTexture;
  label: string;
  colorHex: string;
  rainbow: boolean;
  vipAura: boolean;
}
const activeNameplates = new Set<ActiveNameplateEntry>();
let rankIconsLoadStarted = false;
let lastRainbowRedrawTime = -1;

function buildTransparentRankIconCanvas(img: HTMLImageElement, badge: RankBadgeId): HTMLCanvasElement {
  const size = 96;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d')!;
  ctx.drawImage(img, 0, 0, size, size);
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;

  // Key out near-white / light-gray studio margins and recolor black silhouettes to crisp ivory-gold
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const a = d[i + 3];
    if (a < 16) continue;
    const maxCh = Math.max(r, g, b);
    const minCh = Math.min(r, g, b);
    const chroma = maxCh - minCh;
    // Strip white or faint gray checkerboard margins
    if (minCh > 215 && chroma < 24) {
      d[i + 3] = 0;
    } else if (badge === 'hammer' || badge === 'mic') {
      // Crisp bright icon silhouette over dark/gold medallion
      if (maxCh < 120) {
        d[i] = badge === 'hammer' ? 254 : 240;
        d[i + 1] = badge === 'hammer' ? 243 : 249;
        d[i + 2] = badge === 'hammer' ? 199 : 255;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return off;
}

function ensureRankIconsLoaded(): void {
  if (rankIconsLoadStarted || typeof Image === 'undefined') return;
  rankIconsLoadStarted = true;
  (Object.keys(RANK_ICON_PATHS) as RankBadgeId[]).forEach((badge) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      rankIconCache.set(badge, { canvas: buildTransparentRankIconCanvas(img, badge) });
      for (const entry of activeNameplates) {
        drawNameplateCanvas(entry.canvas, entry.label, entry.colorHex, {
          rainbow: entry.rainbow,
          vipAura: entry.vipAura,
        });
        entry.tex.needsUpdate = true;
      }
    };
    img.src = RANK_ICON_PATHS[badge];
  });
}

let cachedSpeakingMicTex: THREE.CanvasTexture | null = null;

function getSpeakingMicTexture(): THREE.CanvasTexture {
  if (cachedSpeakingMicTex) return cachedSpeakingMicTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  // Transparent background glowing microphone icon with crisp dark outline for readability
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;

  // Mic capsule
  ctx.fillStyle = '#34d399';
  ctx.strokeStyle = '#052e16';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(50, 22, 28, 46, 14);
  ctx.fill();
  ctx.stroke();

  // Capsule highlight
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#a7f3d0';
  ctx.beginPath();
  ctx.roundRect(56, 28, 7, 26, 4);
  ctx.fill();

  // U-shaped cradle & stand
  ctx.strokeStyle = '#ecfdf5';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(64, 54, 24, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(64, 78);
  ctx.lineTo(64, 96);
  ctx.moveTo(46, 96);
  ctx.lineTo(82, 96);
  ctx.stroke();

  // Sound wave arcs left & right
  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(32, 48, 12, Math.PI * 0.72, Math.PI * 1.28);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(96, 48, 12, -Math.PI * 0.28, Math.PI * 0.28);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedSpeakingMicTex = tex;
  return tex;
}

export function setCharacterSpeaking(rig: CharacterRig, speaking: boolean): void {
  const active = Boolean(speaking);
  rig.isSpeaking = active;
  if (rig.speakingMicSprite) {
    rig.speakingMicSprite.visible = active;
    if (!active) {
      rig.speakingMicSprite.position.y = SPEAKING_MIC_BASE_Y;
    }
  }
  if (rig.voiceRing) {
    rig.voiceRing.visible = active;
  }
}

function drawBadgeFallbackSymbol(ctx: CanvasRenderingContext2D, badge: RankBadgeId, cx: number, cy: number): void {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 5;
  ctx.strokeStyle = 'rgba(6, 10, 18, 0.92)';
  ctx.lineWidth = 4;
  ctx.fillStyle = badge === 'crown' ? '#facc15' : '#ffffff';
  ctx.font = '700 26px "Kanit", sans-serif';
  const sym = badge === 'hammer' ? '🔨' : badge === 'crown' ? '👑' : '🎙';
  ctx.strokeText(sym, cx, cy + 1);
  ctx.fillText(sym, cx, cy + 1);
  ctx.restore();
}

function drawNameplateCanvas(
  c: HTMLCanvasElement,
  label: string,
  colorHex: string,
  opts?: { rainbow?: boolean; vipAura?: boolean; phase?: number },
): void {
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  const { isCreator, badges: baseBadges } = resolvePlayerRankBadges(label);
  const badges: RankBadgeId[] =
    opts?.vipAura && !baseBadges.includes('crown') ? ['crown', ...baseBadges] : baseBadges;
  const badgeGap = 48;
  const startX = c.width / 2 - ((badges.length - 1) * badgeGap) / 2;
  const badgeY = 34;

  // Transparent icon badges with clean dark drop shadow (no opaque circle medallion background)
  badges.forEach((badge, idx) => {
    const bx = startX + idx * badgeGap;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 2;

    const loaded = rankIconCache.get(badge);
    if (loaded) {
      const iconSize = badge === 'crown' ? 38 : 32;
      ctx.drawImage(loaded.canvas, bx - iconSize / 2, badgeY - iconSize / 2, iconSize, iconSize);
    } else {
      drawBadgeFallbackSymbol(ctx, badge, bx, badgeY);
    }
    ctx.restore();
  });

  // Transparent overhead name text with crisp dark stroke outline and drop shadow (no opaque box background)
  const textY = 98;
  const cleanLabel = label.trim().slice(0, 20) || 'Player';
  ctx.save();
  ctx.font = '800 30px "Kanit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
  ctx.shadowBlur = opts?.rainbow ? 10 : 7;
  ctx.shadowOffsetY = 2;
  ctx.strokeStyle = 'rgba(6, 10, 18, 0.95)';
  ctx.lineWidth = 6.5;
  ctx.strokeText(cleanLabel, c.width / 2, textY);

  if (opts?.rainbow) {
    const shift = ((opts.phase ?? 0) * 0.45) % 1;
    const grad = ctx.createLinearGradient(70, textY, c.width - 70, textY);
    const stops = ['#ff4d6d', '#ffb703', '#fef08a', '#4ade80', '#38bdf8', '#a855f7', '#ff4d6d'];
    for (let i = 0; i < stops.length; i++) {
      const pos = (i / (stops.length - 1) + shift) % 1;
      grad.addColorStop(pos, stops[i]);
    }
    grad.addColorStop(0, stops[0]);
    grad.addColorStop(1, stops[stops.length - 1]);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = isCreator ? '#fde047' : '#ffffff';
  }
  ctx.fillText(cleanLabel, c.width / 2, textY);

  void colorHex;
  ctx.restore();
}

function createNameplateTexture(
  label: string,
  colorHex: string,
  rainbow = false,
  vipAura = false,
): {
  canvas: HTMLCanvasElement;
  tex: THREE.CanvasTexture;
} {
  ensureRankIconsLoaded();
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 148;
  drawNameplateCanvas(c, label, colorHex, { rainbow, vipAura });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  activeNameplates.add({ canvas: c, tex, label, colorHex, rainbow, vipAura });
  return { canvas: c, tex };
}

export function updateCharacterNameplate(rig: CharacterRig, label: string, accentHex = '#f59e0b'): void {
  const plateMeta = rig.root.userData.nameplateEntry as ActiveNameplateEntry | undefined;
  if (plateMeta) {
    plateMeta.label = label;
    plateMeta.colorHex = accentHex;
    plateMeta.rainbow = Boolean(rig.rainbowNameplate);
    plateMeta.vipAura = Boolean(rig.vipAura);
    drawNameplateCanvas(plateMeta.canvas, label, accentHex, {
      rainbow: plateMeta.rainbow,
      vipAura: plateMeta.vipAura,
    });
    plateMeta.tex.needsUpdate = true;
    return;
  }
  if (!label.trim()) return;
  const created = createNameplateTexture(
    label,
    accentHex,
    Boolean(rig.rainbowNameplate),
    Boolean(rig.vipAura),
  );
  const spMat = new THREE.SpriteMaterial({ map: created.tex, transparent: true, depthTest: false });
  const nameSprite = new THREE.Sprite(spMat);
  nameSprite.scale.set(1.75, 0.52, 1);
  nameSprite.position.set(0, 2.38, 0);
  nameSprite.renderOrder = 20;
  rig.root.add(nameSprite);
  rig.nameSprite = nameSprite;
  const meta = Array.from(activeNameplates).find((e) => e.tex === created.tex);
  if (meta) rig.root.userData.nameplateEntry = meta;
}

export function setCharacterStoreCosmetics(
  rig: CharacterRig,
  cosmetics: { rainbowNameplate: boolean; vipAura: boolean },
): void {
  const nextRainbow = Boolean(cosmetics.rainbowNameplate);
  const nextVipAura = Boolean(cosmetics.vipAura);
  rig.rainbowNameplate = nextRainbow;
  rig.vipAura = nextVipAura;

  const plateMeta = rig.root.userData.nameplateEntry as ActiveNameplateEntry | undefined;
  if (plateMeta) {
    plateMeta.rainbow = nextRainbow;
    plateMeta.vipAura = nextVipAura;
    drawNameplateCanvas(plateMeta.canvas, plateMeta.label, plateMeta.colorHex, {
      rainbow: nextRainbow,
      vipAura: nextVipAura,
    });
    plateMeta.tex.needsUpdate = true;
  }

  if (nextVipAura && !rig.vipAuraRing) {
    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.56, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      }),
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.035;
    rig.root.add(auraRing);
    rig.vipAuraRing = auraRing;
  }
  if (rig.vipAuraRing) {
    rig.vipAuraRing.visible = nextVipAura;
  }

  if (nextVipAura && !rig.vipCrownGroup) {
    const crownGroup = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.85,
    });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.045, 16), goldMat);
    crownGroup.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.065, 6), goldMat);
      spike.position.set(Math.cos(a) * 0.095, 0.045, Math.sin(a) * 0.095);
      crownGroup.add(spike);
    }
    crownGroup.position.set(0, 0.44, -0.01);
    rig.head.add(crownGroup);
    rig.vipCrownGroup = crownGroup;
  }
  if (rig.vipCrownGroup) {
    rig.vipCrownGroup.visible = nextVipAura;
  }
}

export function updateRainbowNameplates(elapsed: number): void {
  if (lastRainbowRedrawTime >= 0 && elapsed - lastRainbowRedrawTime < 0.07) return;
  lastRainbowRedrawTime = elapsed;
  for (const entry of activeNameplates) {
    if (!entry.rainbow) continue;
    drawNameplateCanvas(entry.canvas, entry.label, entry.colorHex, {
      rainbow: true,
      vipAura: entry.vipAura,
      phase: elapsed,
    });
    entry.tex.needsUpdate = true;
  }
}

function createTechCrewBadgeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = '#f59e0b';
  ctx.font = '800 26px "Kanit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ช่างเครื่องเสียง', 128, 34);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 18px "Chakra Petch", sans-serif';
  ctx.fillText('PRO AUDIO CREW', 128, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function smoothstep01(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

/**
 * Pure locomotion pose solver for Idle, Walk, Run/Sprint, Jump (Ascent), and Fall (Descent).
 * Uses continuous smoothstep blending between walk and sprint so strides, knees, arms, and torso never snap.
 */
export function computeCharacterLocomotionPose(params: {
  walkPhase: number;
  speed: number;
  isGrounded: boolean;
  verticalVelocity: number;
  elapsed: number;
  landingCompression: number;
  gender?: CharacterGender;
}): CharacterPoseAngles {
  const { walkPhase, speed, isGrounded, verticalVelocity, elapsed, landingCompression, gender = 'male' } = params;
  const isFemale = gender === 'female';
  const squat = Math.max(0, Math.min(1, landingCompression));

  if (!isGrounded) {
    if (verticalVelocity > 0.35) {
      // JUMP ASCENT: athletic male drive vs agile, poised female leap
      const liftRatio = smoothstep01(verticalVelocity / 7.8);
      if (isFemale) {
        return {
          state: 'jump',
          hipsY: 0.955 + 0.025 * liftRatio,
          hipsRollZ: 0.04,
          torsoPitchX: -0.05 * liftRatio,
          torsoYawY: 0.07,
          torsoRollZ: -0.025,
          headPitchX: -0.09 * liftRatio,
          headYawY: -0.03,
          leftArmX: -0.78 - 0.22 * liftRatio,
          leftArmZ: 0.25 + 0.08 * liftRatio,
          leftForearmX: -0.74,
          rightArmX: -0.52 - 0.18 * liftRatio,
          rightArmZ: -0.25 - 0.08 * liftRatio,
          rightForearmX: -0.68,
          leftLegX: -0.76 - 0.1 * liftRatio,
          leftShinX: 1.04 + 0.12 * liftRatio,
          leftFootX: 0.24,
          rightLegX: 0.24 + 0.06 * liftRatio,
          rightShinX: 0.34,
          rightFootX: 0.36,
        };
      }
      return {
        state: 'jump',
        hipsY: 0.95 + 0.02 * liftRatio,
        hipsRollZ: 0.025,
        torsoPitchX: -0.07 * liftRatio,
        torsoYawY: 0.05,
        torsoRollZ: 0,
        headPitchX: -0.11 * liftRatio,
        headYawY: 0,
        leftArmX: -0.88 - 0.24 * liftRatio,
        leftArmZ: 0.16,
        leftForearmX: -0.84,
        rightArmX: -0.56 - 0.2 * liftRatio,
        rightArmZ: -0.16,
        rightForearmX: -0.76,
        leftLegX: -0.68 - 0.08 * liftRatio,
        leftShinX: 0.92 + 0.12 * liftRatio,
        leftFootX: -0.2,
        rightLegX: 0.28 + 0.06 * liftRatio,
        rightShinX: 0.26,
        rightFootX: 0.3,
      };
    }

    // FALL DESCENT: balanced airborne descent ready to cushion landing
    const fallFactor = smoothstep01(Math.abs(Math.min(0, verticalVelocity)) / 9.5);
    const flutter = Math.sin(elapsed * 11) * (isFemale ? 0.055 : 0.045) * fallFactor;
    return {
      state: 'fall',
      hipsY: 0.93,
      hipsRollZ: flutter * (isFemale ? 0.5 : 0.35),
      torsoPitchX: (isFemale ? 0.09 : 0.12) + fallFactor * 0.07,
      torsoYawY: flutter * 0.45,
      torsoRollZ: isFemale ? -flutter * 0.25 : 0,
      headPitchX: 0.13 + fallFactor * 0.09,
      headYawY: 0,
      leftArmX: -0.34 + flutter,
      leftArmZ: (isFemale ? 0.54 : 0.46) + fallFactor * 0.22,
      leftForearmX: isFemale ? -0.48 : -0.56,
      rightArmX: -0.34 - flutter,
      rightArmZ: -(isFemale ? 0.54 : 0.46) - fallFactor * 0.22,
      rightForearmX: isFemale ? -0.48 : -0.56,
      leftLegX: isFemale ? -0.26 : -0.3,
      leftShinX: (isFemale ? 0.58 : 0.52) + fallFactor * 0.2,
      leftFootX: -0.1,
      rightLegX: isFemale ? -0.14 : -0.18,
      rightShinX: (isFemale ? 0.5 : 0.45) + fallFactor * 0.2,
      rightFootX: -0.08,
    };
  }

  if (speed > 0.15) {
    const isRunning = speed > 6.2;
    const state: CharacterAnimState = isRunning ? 'run' : 'walk';
    // Continuous blend 0 (slow walk) -> 1 (full sprint) with zero hard discontinuity
    const runBlend = smoothstep01((speed - 4.3) / 4.2);
    const moveBlend = smoothstep01((speed - 0.15) / 2.2);
    const speedNorm = Math.min(1.18, speed / 9.4);

    const sinP = Math.sin(walkPhase);
    const cosP = Math.cos(walkPhase);
    const sin2P = Math.sin(walkPhase * 2);

    // Thigh stride (-X swings leg forward toward +Z)
    const strideFactor = isFemale ? 0.94 : 1.0;
    const legAmp = moveBlend * (0.58 + runBlend * 0.38) * (0.85 + 0.18 * speedNorm) * strideFactor;
    const leftLegX = -sinP * legAmp - runBlend * 0.08;
    const rightLegX = sinP * legAmp - runBlend * 0.08;

    // Fluid knee cycle: bend smoothly on swing recovery & backswing, stay supple on stance
    const kneeBase = (isFemale ? 0.15 : 0.12) + runBlend * 0.24;
    const kneeAmp = (isFemale ? 0.48 : 0.42) + runBlend * 0.44;
    const leftSwing = Math.max(0, -cosP + 0.18 * sinP);
    const rightSwing = Math.max(0, cosP - 0.18 * sinP);
    const leftShinX = Math.max(0.05, kneeBase + leftSwing * kneeAmp * moveBlend + squat * 0.42);
    const rightShinX = Math.max(0.05, kneeBase + rightSwing * kneeAmp * moveBlend + squat * 0.42);

    // Heel-to-toe ankle roll
    const ankleAmp = (0.2 + runBlend * 0.12) * moveBlend;
    const leftFootX = (cosP * 0.7 + sinP * 0.3) * ankleAmp;
    const rightFootX = (-cosP * 0.7 - sinP * 0.3) * ankleAmp;

    // Arm swing: male athletic broad pump vs female graceful poised arm carry
    const armAmp = moveBlend * (isFemale ? 0.42 + runBlend * 0.38 : 0.48 + runBlend * 0.42);
    const leftArmX = sinP * armAmp - runBlend * 0.12;
    const rightArmX = -sinP * armAmp - runBlend * 0.12;
    const elbowBase = (isFemale ? -0.38 : -0.26) - runBlend * (isFemale ? 0.64 : 0.74);
    const elbowSwing = 0.14 + runBlend * 0.22;
    const leftForearmX = elbowBase - Math.max(0, -sinP) * elbowSwing * moveBlend;
    const rightForearmX = elbowBase - Math.max(0, sinP) * elbowSwing * moveBlend;

    // Hip sway & torso counter-balance
    const bobAmp = ((isFemale ? 0.042 : 0.036) + runBlend * 0.038) * moveBlend;
    const bob = Math.abs(cosP) * bobAmp - 0.014 * runBlend;
    const leanPitch = ((isFemale ? 0.04 : 0.055) + runBlend * (isFemale ? 0.13 : 0.155)) * moveBlend;
    const hipSwayAmp = isFemale ? 0.062 + runBlend * 0.032 : 0.028 + runBlend * 0.026;
    const torsoYawAmp = isFemale ? 0.095 + runBlend * 0.075 : 0.075 + runBlend * 0.075;
    const torsoRollAmp = isFemale ? 0.042 + runBlend * 0.022 : 0.022 + runBlend * 0.018;
    const armFlare = (isFemale ? 0.09 : 0.06) + runBlend * 0.065;

    return {
      state,
      hipsY: 0.92 + bob - squat * 0.18,
      hipsRollZ: sinP * hipSwayAmp * moveBlend,
      torsoPitchX: leanPitch + squat * 0.12 + sin2P * 0.012 * runBlend,
      torsoYawY: -sinP * torsoYawAmp * moveBlend,
      torsoRollZ: -sinP * torsoRollAmp * moveBlend,
      headPitchX: -leanPitch * 0.48,
      headYawY: sinP * (isFemale ? 0.045 : 0.035 + runBlend * 0.02) * moveBlend,
      leftArmX,
      leftArmZ: armFlare,
      leftForearmX,
      rightArmX,
      rightArmZ: -armFlare,
      rightForearmX,
      leftLegX: leftLegX - squat * 0.26,
      leftShinX,
      leftFootX,
      rightLegX: rightLegX - squat * 0.26,
      rightShinX,
      rightFootX,
    };
  }

  // IDLE + LANDING SQUAT RECOVERY
  const breath = Math.sin(elapsed * 2.0);
  const sway = Math.sin(elapsed * (isFemale ? 1.25 : 1.1));
  return {
    state: 'idle',
    hipsY: 0.92 + breath * 0.011 - squat * 0.22,
    hipsRollZ: sway * (isFemale ? 0.026 : 0.013),
    torsoPitchX: breath * 0.016 + squat * 0.16,
    torsoYawY: sway * (isFemale ? 0.048 : 0.032),
    torsoRollZ: isFemale ? -sway * 0.018 : 0,
    headPitchX: -breath * 0.014,
    headYawY: Math.sin(elapsed * 0.8) * 0.045,
    leftArmX: breath * 0.03 - squat * 0.15,
    leftArmZ: (isFemale ? 0.095 : 0.065) + squat * 0.12,
    leftForearmX: (isFemale ? -0.28 : -0.2) - squat * 0.25,
    rightArmX: -breath * 0.03 - squat * 0.15,
    rightArmZ: -(isFemale ? 0.095 : 0.065) - squat * 0.12,
    rightForearmX: (isFemale ? -0.28 : -0.2) - squat * 0.25,
    leftLegX: -squat * 0.38,
    leftShinX: squat * 0.72,
    leftFootX: -squat * 0.18,
    rightLegX: -squat * 0.38,
    rightShinX: squat * 0.72,
    rightFootX: -squat * 0.18,
  };
}

function disposeGroupGeometries(group: THREE.Group): void {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      mesh.geometry.dispose();
    }
  });
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
}

/**
 * High-detail 3rd-person Thai Audio Technician character with full wardrobe customization:
 * - Gender (male / female) with sculpted proportions & distinct fluid walk/run/jump kinematics
 * - Face (skin tones, iris colors, expression & blush / cool sunglasses)
 * - 5 detailed 3D Hairstyles + hair colors
 * - Shirts & Pants (Audio Crew Vest, Street Hoodie, Classic Polo, Cropped Jacket + Cargo, Denim Jeans, Shorts, Pleated Skirt)
 * - Shoes (Sport Sneakers, High-Tops, Work Boots)
 */
export function createDetailedCharacter(
  tex: ProceduralTexturePack,
  options: { shirtColor?: string; label?: string; isRemote?: boolean; appearance?: CharacterAppearance } = {},
): CharacterRig {
  let activeAppearance = sanitizeCharacterAppearance({
    ...(options.appearance ?? {}),
    ...(options.shirtColor && !options.appearance?.shirtColor ? { shirtColor: options.shirtColor } : {}),
  });
  const accentHex = activeAppearance.shirtColor || options.shirtColor || '#f59e0b';
  const root = new THREE.Group();

  // Warm natural skin & refined facial materials (dynamically updated by setAppearance)
  const skinPalette0 = SKIN_TONE_PALETTE[activeAppearance.skinTone];
  const eyePalette0 = EYE_COLOR_PALETTE[activeAppearance.eyeColor];
  const hairCol0 = new THREE.Color(activeAppearance.hairColor);
  const hairHighlightCol0 = hairCol0.clone().offsetHSL(0, -0.04, 0.11);
  const undercutCol0 = hairCol0.clone().multiplyScalar(0.84);

  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinPalette0.hex),
    roughness: 0.54,
    metalness: 0.02,
  });
  const skinShadowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinPalette0.shadowHex),
    roughness: 0.6,
    metalness: 0.02,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinPalette0.lipHex),
    roughness: 0.42,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinPalette0.blushHex),
    roughness: 0.55,
    transparent: true,
    opacity: 0.68,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairCol0,
    roughness: 0.5,
    metalness: 0.14,
  });
  const hairHighlightMat = new THREE.MeshStandardMaterial({
    color: hairHighlightCol0,
    roughness: 0.42,
    metalness: 0.18,
  });
  const undercutMat = new THREE.MeshStandardMaterial({
    color: undercutCol0,
    roughness: 0.78,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.12,
  });
  const irisOuterMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(eyePalette0.outerHex),
    roughness: 0.12,
  });
  const irisAmberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(eyePalette0.irisHex),
    roughness: 0.1,
    metalness: 0.08,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x060709,
    roughness: 0.06,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
  });
  const shadesFrameMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.25,
    metalness: 0.85,
  });
  const shadesLensMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.08,
    metalness: 0.9,
  });

  // Shirt & Utility Vest / Jacket materials
  const poloMainMat = new THREE.MeshStandardMaterial({
    color: 0x18202c,
    roughness: 0.72,
    metalness: 0.05,
  });
  const poloAccentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.58,
    metalness: 0.08,
  });
  const vestMat = new THREE.MeshStandardMaterial({
    color: 0x262e3d,
    roughness: 0.68,
    metalness: 0.1,
  });
  const vestPocketMat = new THREE.MeshStandardMaterial({
    color: 0x333e52,
    roughness: 0.64,
  });
  const silverChromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.9,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.28,
    roughness: 0.24,
    metalness: 0.82,
  });
  const techBadgeTex = createTechCrewBadgeTexture();
  const techBadgeMat = new THREE.MeshStandardMaterial({
    map: techBadgeTex,
    roughness: 0.38,
  });

  // Pants & Shoes materials
  const pantsMainCol = new THREE.Color(activeAppearance.pantsColor);
  const cargoMat = new THREE.MeshStandardMaterial({
    color: pantsMainCol,
    roughness: 0.8,
    metalness: 0.04,
  });
  const cargoPocketMat = new THREE.MeshStandardMaterial({
    color: pantsMainCol.clone().offsetHSL(0, 0, 0.08),
    roughness: 0.74,
  });
  const beltLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x12151c,
    roughness: 0.44,
    metalness: 0.16,
  });
  const sneakerUpperMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(activeAppearance.shoeColor),
    roughness: 0.4,
  });
  const sneakerTrimMat = new THREE.MeshStandardMaterial({
    color: 0x181d26,
    roughness: 0.5,
  });
  const sneakerSoleMat = new THREE.MeshStandardMaterial({
    color: 0x0f1217,
    roughness: 0.86,
  });
  const headphoneMat = new THREE.MeshStandardMaterial({
    color: 0x1c222d,
    roughness: 0.28,
    metalness: 0.72,
  });

  // Ground contact shadow
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 20),
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.44,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.018;
  root.add(contactShadow);

  // === HIPS & CUSTOMIZABLE WAIST / BELT / SKIRT GROUP ===
  const hips = new THREE.Group();
  hips.position.y = 0.92;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.178, 0.17, 16), cargoMat);
  pelvis.scale.set(1.04, 1, 0.7);
  hips.add(pelvis);

  const hipsGearGroup = new THREE.Group();
  hips.add(hipsGearGroup);

  // === TORSO (Customizable Top Styles: Tech Vest / Street Hoodie / Classic Polo / Cropped Jacket) ===
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const torsoOutfitGroup = new THREE.Group();
  torso.add(torsoOutfitGroup);

  // === NECK, HANDSOME/PRETTY SMOOTH-CONTOURED HEAD & STYLED HAIR ===
  const head = new THREE.Group();
  head.position.set(0, 0.555, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.075, 0.125, 18), skinMat);
  neck.position.y = 0.045;
  head.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.148, 28, 22), skinMat);
  cranium.scale.set(0.93, 1.08, 1.0);
  cranium.position.set(0, 0.216, -0.002);
  head.add(cranium);

  const lowerFaceOval = new THREE.Mesh(new THREE.SphereGeometry(0.124, 24, 18), skinMat);
  lowerFaceOval.scale.set(0.94, 0.92, 1.02);
  lowerFaceOval.position.set(0, 0.165, 0.025);
  head.add(lowerFaceOval);

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.064, 0.088, 20), skinMat);
  jaw.scale.set(0.98, 1.0, 1.12);
  jaw.position.set(0, 0.122, 0.038);
  head.add(jaw);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 14), skinMat);
  chin.scale.set(1.0, 0.78, 1.14);
  chin.position.set(0, 0.094, 0.088);
  head.add(chin);

  for (const side of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.139, 0.194, -0.004);
    earGroup.rotation.y = side * -0.18;

    const outerEar = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), skinMat);
    outerEar.scale.set(0.46, 1.22, 0.76);
    earGroup.add(outerEar);

    const innerConcha = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), skinShadowMat);
    innerConcha.scale.set(0.42, 0.88, 0.62);
    innerConcha.position.set(side * 0.007, 0, 0.004);
    earGroup.add(innerConcha);

    if (side === -1) {
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 8, 8), silverChromeMat);
      stud.position.set(-0.01, -0.024, 0.006);
      earGroup.add(stud);
    }
    head.add(earGroup);
  }

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.052, 0.208, 0.136);
    eyeGroup.rotation.y = side * 0.12;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.021, 16, 14), eyeWhiteMat);
    sclera.scale.set(1.24, 0.78, 0.48);
    eyeGroup.add(sclera);

    const limbal = new THREE.Mesh(new THREE.CircleGeometry(0.0125, 18), irisOuterMat);
    limbal.position.set(0, 0, 0.011);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.01, 18), irisAmberMat);
    iris.position.set(0, -0.0005, 0.0114);
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.0054, 14), pupilMat);
    pupil.position.set(0, 0, 0.0118);
    eyeGroup.add(limbal, iris, pupil);

    const catch1 = new THREE.Mesh(new THREE.CircleGeometry(0.003, 10), catchlightMat);
    catch1.position.set(0.0036, 0.0036, 0.0122);
    const catch2 = new THREE.Mesh(new THREE.CircleGeometry(0.0016, 8), catchlightMat);
    catch2.position.set(-0.0032, -0.003, 0.0122);
    eyeGroup.add(catch1, catch2);

    const upperLash = new THREE.Mesh(new THREE.CapsuleGeometry(0.0026, 0.034, 4, 8), hairMat);
    upperLash.rotation.z = Math.PI / 2 + side * -0.06;
    upperLash.position.set(0, 0.0125, 0.0095);
    eyeGroup.add(upperLash);

    const lidCrease = new THREE.Mesh(new THREE.CapsuleGeometry(0.0014, 0.03, 4, 6), skinShadowMat);
    lidCrease.rotation.z = Math.PI / 2 + side * -0.05;
    lidCrease.position.set(0, 0.019, 0.0082);
    eyeGroup.add(lidCrease);

    const browInner = new THREE.Mesh(new THREE.CapsuleGeometry(0.0046, 0.024, 4, 8), hairMat);
    browInner.rotation.z = Math.PI / 2 + side * -0.08;
    browInner.position.set(side * -0.009, 0.031, 0.01);
    const browOuter = new THREE.Mesh(new THREE.CapsuleGeometry(0.0036, 0.02, 4, 8), hairMat);
    browOuter.rotation.z = Math.PI / 2 + side * 0.14;
    browOuter.position.set(side * 0.016, 0.033, 0.0075);
    eyeGroup.add(browInner, browOuter);

    head.add(eyeGroup);
  }

  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.036, 6, 10), skinMat);
  noseBridge.position.set(0, 0.192, 0.144);
  noseBridge.rotation.x = -0.22;
  head.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 14, 12), skinMat);
  noseTip.scale.set(1.05, 0.85, 1.1);
  noseTip.position.set(0, 0.172, 0.154);
  head.add(noseTip);

  for (const side of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 8), skinShadowMat);
    nostril.position.set(side * 0.0095, 0.166, 0.146);
    head.add(nostril);
  }

  const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, 0.038, 4, 8), lipMat);
  upperLip.rotation.z = Math.PI / 2;
  upperLip.position.set(0, 0.136, 0.139);
  const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0048, 0.03, 4, 8), lipMat);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.position.set(0, 0.128, 0.137);
  head.add(upperLip, lowerLip);

  for (const side of [-1, 1]) {
    const smileCorner = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 6, 6), skinShadowMat);
    smileCorner.position.set(side * 0.025, 0.137, 0.134);
    head.add(smileCorner);
  }

  const faceExtrasGroup = new THREE.Group();
  head.add(faceExtrasGroup);

  const hairGroup = new THREE.Group();
  head.add(hairGroup);

  // === ARTICULATED ARMS (Customizable Sleeves -> Forearms -> Smartwatch -> Hands) ===
  const makeArticulatedArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.275, 0.455, 0);

    const armSleeveGroup = new THREE.Group();
    arm.add(armSleeveGroup);

    const upperArmSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.049, 0.075, 12), skinMat);
    upperArmSkin.position.y = -0.215;
    arm.add(upperArmSkin);

    const forearmGroup = new THREE.Group();
    forearmGroup.position.set(0, -0.245, 0);
    arm.add(forearmGroup);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.049, 10, 10), skinMat);
    forearmGroup.add(elbowJoint);

    const forearmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.041, 0.22, 14), skinMat);
    forearmMesh.position.y = -0.115;
    forearmGroup.add(forearmMesh);

    const forearmSleeveGroup = new THREE.Group();
    forearmGroup.add(forearmSleeveGroup);

    if (side === -1) {
      const watchStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.044, 0.028, 14), beltLeatherMat);
      watchStrap.position.y = -0.205;
      forearmGroup.add(watchStrap);
      const watchFace = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.032, 0.03), goldAccentMat);
      watchFace.position.set(-0.041, -0.205, 0);
      forearmGroup.add(watchFace);
    } else {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.043, 0.022, 14), vestMat);
      band.position.y = -0.205;
      forearmGroup.add(band);
    }

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.06, 0.056), skinMat);
    palm.position.set(0, -0.256, 0.004);
    forearmGroup.add(palm);

    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.044, 0.05), skinMat);
    fingers.position.set(0, -0.3, 0.008);
    fingers.rotation.x = 0.15;
    forearmGroup.add(fingers);

    const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.009, 0.038, 8), skinMat);
    thumb.position.set(side * -0.017, -0.264, 0.031);
    thumb.rotation.x = 0.55;
    forearmGroup.add(thumb);

    torso.add(arm);
    return { arm, forearm: forearmGroup, armSleeveGroup, forearmSleeveGroup };
  };

  const leftArmBuilt = makeArticulatedArm(-1);
  const rightArmBuilt = makeArticulatedArm(1);

  // === ARTICULATED LEGS (Customizable Pants + Shoes) ===
  const makeArticulatedLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.11, -0.04, 0);

    const thighOutfitGroup = new THREE.Group();
    leg.add(thighOutfitGroup);

    const shinGroup = new THREE.Group();
    shinGroup.position.set(0, -0.4, 0);
    leg.add(shinGroup);

    const shinOutfitGroup = new THREE.Group();
    shinGroup.add(shinOutfitGroup);

    const footGroup = new THREE.Group();
    footGroup.position.set(0, -0.39, 0);
    shinGroup.add(footGroup);

    const shoeOutfitGroup = new THREE.Group();
    footGroup.add(shoeOutfitGroup);

    hips.add(leg);
    return { leg, shin: shinGroup, foot: footGroup, thighOutfitGroup, shinOutfitGroup, shoeOutfitGroup };
  };

  const leftLegBuilt = makeArticulatedLeg(-1);
  const rightLegBuilt = makeArticulatedLeg(1);

  const rebuildAppearanceMeshes = (app: CharacterAppearance) => {
    activeAppearance = sanitizeCharacterAppearance(app);
    const skinPal = SKIN_TONE_PALETTE[activeAppearance.skinTone];
    const eyePal = EYE_COLOR_PALETTE[activeAppearance.eyeColor];

    skinMat.color.set(skinPal.hex);
    skinShadowMat.color.set(skinPal.shadowHex);
    lipMat.color.set(skinPal.lipHex);
    blushMat.color.set(skinPal.blushHex);

    irisOuterMat.color.set(eyePal.outerHex);
    irisAmberMat.color.set(eyePal.irisHex);

    const hCol = new THREE.Color(activeAppearance.hairColor);
    hairMat.color.copy(hCol);
    hairHighlightMat.color.copy(hCol).offsetHSL(0, -0.04, 0.11);
    undercutMat.color.copy(hCol).multiplyScalar(0.82);

    const shirtCol = new THREE.Color(activeAppearance.shirtColor);
    poloAccentMat.color.copy(shirtCol);
    poloMainMat.color.copy(
      activeAppearance.shirtStyle === 'tech_vest'
        ? new THREE.Color(0x18202c)
        : shirtCol,
    );

    const pantsCol = new THREE.Color(activeAppearance.pantsColor);
    cargoMat.color.copy(pantsCol);
    cargoPocketMat.color.copy(pantsCol).offsetHSL(0, 0, 0.08);
    sneakerUpperMat.color.set(activeAppearance.shoeColor);

    const isFemale = activeAppearance.gender === 'female';
    // Subtle gender body proportion sculpting (slimmer waist/shoulders for female, broader for male)
    pelvis.scale.set(isFemale ? 1.07 : 1.04, 1, isFemale ? 0.72 : 0.7);
    leftArmBuilt.arm.position.set(-1 * (isFemale ? 0.242 : 0.275), 0.455, 0);
    rightArmBuilt.arm.position.set(1 * (isFemale ? 0.242 : 0.275), 0.455, 0);
    leftLegBuilt.leg.position.set(-1 * (isFemale ? 0.095 : 0.11), -0.04, 0);
    rightLegBuilt.leg.position.set(1 * (isFemale ? 0.095 : 0.11), -0.04, 0);
    jaw.scale.set(isFemale ? 0.88 : 0.98, 1.0, isFemale ? 1.04 : 1.12);

    // 1) Face Extras (happy blush, cool sunglasses, delicate female lash wings)
    disposeGroupGeometries(faceExtrasGroup);
    if (activeAppearance.faceExpression === 'happy' || isFemale) {
      const blushOpacity = activeAppearance.faceExpression === 'happy' ? 0.72 : 0.42;
      blushMat.opacity = blushOpacity;
      for (const side of [-1, 1]) {
        const blush = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), blushMat);
        blush.scale.set(1.3, 0.75, 0.35);
        blush.position.set(side * 0.072, 0.175, 0.129);
        faceExtrasGroup.add(blush);
      }
      if (activeAppearance.faceExpression === 'happy') {
        const smileCurve = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0036, 6, 12, Math.PI * 0.75), lipMat);
        smileCurve.rotation.z = Math.PI * 1.12;
        smileCurve.position.set(0, 0.136, 0.139);
        faceExtrasGroup.add(smileCurve);
      }
    }
    if (activeAppearance.faceExpression === 'cool') {
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.01), shadesFrameMat);
      bridge.position.set(0, 0.214, 0.155);
      faceExtrasGroup.add(bridge);
      for (const side of [-1, 1]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.036, 0.012), shadesFrameMat);
        frame.position.set(side * 0.052, 0.21, 0.152);
        frame.rotation.y = side * 0.12;
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.028, 0.014), shadesLensMat);
        lens.position.set(side * 0.052, 0.21, 0.153);
        lens.rotation.y = side * 0.12;
        const templeArm = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.13), shadesFrameMat);
        templeArm.position.set(side * 0.09, 0.214, 0.088);
        templeArm.rotation.y = side * 0.22;
        faceExtrasGroup.add(frame, lens, templeArm);
      }
    }

    // 2) Hairstyles (5 distinct 3D hairstyles)
    disposeGroupGeometries(hairGroup);
    const hairStyle = activeAppearance.hairStyle;
    const crownMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48),
      hairMat,
    );
    crownMesh.scale.set(1.02, 1.06, 1.04);
    crownMesh.position.set(0, 0.256, -0.014);
    hairGroup.add(crownMesh);

    if (hairStyle === 'undercut') {
      const undercutBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.142, 0.124, 0.11, 20, 1, false, Math.PI * 0.62, Math.PI * 0.76),
        undercutMat,
      );
      undercutBase.position.set(0, 0.22, -0.014);
      hairGroup.add(undercutBase);
      for (const r of [
        { x: -0.04, y: 0.392, z: 0.008, rx: 0.12, rz: 0.22, rad: 0.026, len: 0.12 },
        { x: 0.004, y: 0.402, z: -0.002, rx: 0.06, rz: 0.0, rad: 0.028, len: 0.13 },
        { x: 0.044, y: 0.392, z: 0.008, rx: 0.12, rz: -0.22, rad: 0.026, len: 0.12 },
      ]) {
        const ridge = new THREE.Mesh(new THREE.CapsuleGeometry(r.rad, r.len, 6, 10), hairHighlightMat);
        ridge.rotation.x = Math.PI / 2 + r.rx;
        ridge.rotation.z = r.rz;
        ridge.position.set(r.x, r.y, r.z);
        hairGroup.add(ridge);
      }
      for (const b of [
        { x: -0.088, y: 0.195, z: -0.136, ry: -0.22, h: 0.155 },
        { x: 0.0, y: 0.174, z: -0.154, ry: 0.0, h: 0.185 },
        { x: 0.088, y: 0.195, z: -0.136, ry: 0.22, h: 0.155 },
      ]) {
        const lock = new THREE.Mesh(new THREE.ConeGeometry(0.04, b.h, 8), hairMat);
        lock.rotation.x = Math.PI * 0.92;
        lock.rotation.y = b.ry;
        lock.position.set(b.x, b.y, b.z);
        hairGroup.add(lock);
      }
      for (const bg of [
        { x: -0.085, y: 0.32, z: 0.122, rx: 2.85, rz: 0.38, r: 0.024, len: 0.098, hl: true },
        { x: -0.036, y: 0.336, z: 0.135, rx: 2.83, rz: 0.22, r: 0.021, len: 0.082, hl: false },
        { x: 0.038, y: 0.336, z: 0.135, rx: 2.83, rz: -0.22, r: 0.021, len: 0.082, hl: true },
        { x: 0.085, y: 0.32, z: 0.122, rx: 2.85, rz: -0.38, r: 0.024, len: 0.098, hl: false },
      ]) {
        const strand = new THREE.Mesh(new THREE.ConeGeometry(bg.r, bg.len, 8), bg.hl ? hairHighlightMat : hairMat);
        strand.rotation.set(bg.rx, 0, bg.rz);
        strand.position.set(bg.x, bg.y, bg.z);
        hairGroup.add(strand);
      }
    } else if (hairStyle === 'spiky') {
      for (let i = 0; i < 11; i++) {
        const angle = (i / 11) * Math.PI * 2;
        const rad = i % 2 === 0 ? 0.075 : 0.035;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.13, 7), i % 2 === 0 ? hairMat : hairHighlightMat);
        spike.position.set(Math.cos(angle) * rad, 0.385 + (i % 3) * 0.015, Math.sin(angle) * rad - 0.005);
        spike.rotation.z = -Math.cos(angle) * 0.35;
        spike.rotation.x = Math.sin(angle) * 0.35;
        hairGroup.add(spike);
      }
      const fadeSides = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.128, 0.12, 18, 1, false, Math.PI * 0.55, Math.PI * 0.9),
        undercutMat,
      );
      fadeSides.position.set(0, 0.225, -0.012);
      hairGroup.add(fadeSides);
    } else if (hairStyle === 'long_flow') {
      const backCurtain = new THREE.Mesh(
        new THREE.CylinderGeometry(0.155, 0.185, 0.42, 20, 1, false, Math.PI * 0.58, Math.PI * 0.84),
        hairMat,
      );
      backCurtain.position.set(0, 0.08, -0.035);
      hairGroup.add(backCurtain);
      for (const side of [-1, 1]) {
        const sideCascade = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.32, 6, 10), hairHighlightMat);
        sideCascade.position.set(side * 0.138, 0.12, 0.02);
        sideCascade.rotation.z = side * -0.09;
        hairGroup.add(sideCascade);
        const frontWisp = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.14, 8), hairMat);
        frontWisp.rotation.set(2.85, 0, side * -0.35);
        frontWisp.position.set(side * 0.082, 0.31, 0.115);
        hairGroup.add(frontWisp);
      }
    } else if (hairStyle === 'ponytail') {
      const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.012, 8, 14), poloAccentMat);
      hairTie.rotation.x = Math.PI * 0.35;
      hairTie.position.set(0, 0.305, -0.155);
      hairGroup.add(hairTie);
      const ponyTailMain = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.38, 12), hairMat);
      ponyTailMain.rotation.x = Math.PI * 0.86;
      ponyTailMain.position.set(0, 0.16, -0.215);
      hairGroup.add(ponyTailMain);
      const ponyTailLayer = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.3, 10), hairHighlightMat);
      ponyTailLayer.rotation.x = Math.PI * 0.82;
      ponyTailLayer.position.set(0, 0.21, -0.215);
      hairGroup.add(ponyTailLayer);
      for (const side of [-1, 1]) {
        const bang = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.105, 8), hairHighlightMat);
        bang.rotation.set(2.82, 0, side * -0.34);
        bang.position.set(side * 0.068, 0.32, 0.125);
        hairGroup.add(bang);
      }
    } else {
      // bob cut
      const bobWrap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.158, 0.172, 0.22, 22, 1, false, Math.PI * 0.45, Math.PI * 1.1),
        hairMat,
      );
      bobWrap.position.set(0, 0.19, -0.022);
      hairGroup.add(bobWrap);
      for (const side of [-1, 1]) {
        const cheekFrame = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.15, 6, 10), hairHighlightMat);
        cheekFrame.position.set(side * 0.132, 0.195, 0.042);
        cheekFrame.rotation.z = side * -0.14;
        hairGroup.add(cheekFrame);
      }
      const straightBangs = new THREE.Mesh(
        new THREE.CylinderGeometry(0.148, 0.148, 0.065, 18, 1, false, -Math.PI * 0.32, Math.PI * 0.64),
        hairMat,
      );
      straightBangs.position.set(0, 0.31, 0.014);
      hairGroup.add(straightBangs);
    }

    // 3) Hips Belt / Skirt Layer
    disposeGroupGeometries(hipsGearGroup);
    if (activeAppearance.pantsStyle === 'skirt_leggings') {
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.31, 0.28, 22), cargoMat);
      skirt.position.y = -0.06;
      hipsGearGroup.add(skirt);
      const skirtHem = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.318, 0.03, 22), poloAccentMat);
      skirtHem.position.y = -0.19;
      hipsGearGroup.add(skirtHem);
      const ribbonBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.188, 0.04, 18), beltLeatherMat);
      ribbonBelt.scale.set(1.06, 1, 0.72);
      ribbonBelt.position.y = 0.056;
      hipsGearGroup.add(ribbonBelt);
    } else {
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.194, 0.192, 0.048, 18), beltLeatherMat);
      belt.scale.set(1.04, 1, 0.72);
      belt.position.y = 0.056;
      hipsGearGroup.add(belt);
      const buckleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.054, 0.02), silverChromeMat);
      buckleFrame.position.set(0, 0.056, 0.138);
      hipsGearGroup.add(buckleFrame);
      if (activeAppearance.shirtStyle === 'tech_vest') {
        const toolPouch = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.135, 0.095), vestPocketMat);
        toolPouch.position.set(-0.205, 0.005, 0.015);
        const meterFace = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.065, 0.055), goldAccentMat);
        meterFace.position.set(-0.232, 0.02, 0.015);
        const torchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.125, 10), silverChromeMat);
        torchBody.position.set(0.202, 0.01, 0.02);
        const cableLoop = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.009, 8, 16), poloAccentMat);
        cableLoop.rotation.y = Math.PI / 2;
        cableLoop.position.set(0.202, 0.005, -0.045);
        hipsGearGroup.add(toolPouch, meterFace, torchBody, cableLoop);
      }
    }

    // 4) Torso Outfit Style
    disposeGroupGeometries(torsoOutfitGroup);
    const chestScaleX = isFemale ? 0.92 : 1.04;
    const chestTopR = isFemale ? 0.195 : 0.215;
    const chestBotR = isFemale ? 0.158 : 0.185;
    const chestCore = new THREE.Mesh(
      new THREE.CylinderGeometry(chestTopR, chestBotR, 0.51, 18),
      activeAppearance.shirtStyle === 'crop_jacket' ? sneakerUpperMat : poloMainMat,
    );
    chestCore.scale.set(chestScaleX, 1, isFemale ? 0.64 : 0.66);
    chestCore.position.y = 0.26;
    torsoOutfitGroup.add(chestCore);

    if (activeAppearance.shirtStyle === 'tech_vest') {
      const poloPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.17, 0.015), poloAccentMat);
      poloPlacket.position.set(0, 0.425, 0.136);
      const collarRing = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.124, 0.058, 18), poloAccentMat);
      collarRing.position.set(0, 0.515, 0.004);
      torsoOutfitGroup.add(poloPlacket, collarRing);
      for (const side of [-1, 1]) {
        const vestFront = new THREE.Mesh(new THREE.BoxGeometry(0.126, 0.48, 0.246), vestMat);
        vestFront.position.set(side * (isFemale ? 0.125 : 0.142), 0.255, 0.004);
        const shoulderYoke = new THREE.Mesh(new THREE.BoxGeometry(0.138, 0.042, 0.252), poloAccentMat);
        shoulderYoke.position.set(side * (isFemale ? 0.125 : 0.142), 0.485, 0.002);
        const chestPocket = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.09, 0.018), vestPocketMat);
        chestPocket.position.set(side * (isFemale ? 0.125 : 0.142), 0.34, 0.13);
        torsoOutfitGroup.add(vestFront, shoulderYoke, chestPocket);
      }
      const vestBack = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.365 : 0.415, 0.48, 0.126), vestMat);
      vestBack.position.set(0, 0.255, -0.066);
      const backPatch = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.012), techBadgeMat);
      backPatch.position.set(0, 0.36, -0.133);
      backPatch.rotation.y = Math.PI;
      const idCard = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.084, 0.008), techBadgeMat);
      idCard.position.set(-0.078, 0.34, 0.142);
      torsoOutfitGroup.add(vestBack, backPatch, idCard);
    } else if (activeAppearance.shirtStyle === 'hoodie') {
      const hoodRest = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.048, 10, 20, Math.PI * 1.45), poloAccentMat);
      hoodRest.rotation.x = Math.PI * 0.42;
      hoodRest.rotation.z = Math.PI * 0.78;
      hoodRest.position.set(0, 0.505, -0.025);
      const frontPocket = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.13, 0.026), vestMat);
      frontPocket.position.set(0, 0.125, 0.128);
      torsoOutfitGroup.add(hoodRest, frontPocket);
      for (const sx of [-0.04, 0.04]) {
        const drawstring = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6), sneakerUpperMat);
        drawstring.position.set(sx, 0.42, 0.136);
        torsoOutfitGroup.add(drawstring);
      }
    } else if (activeAppearance.shirtStyle === 'polo') {
      const collarRing = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.124, 0.058, 18), vestMat);
      collarRing.position.set(0, 0.515, 0.004);
      const poloPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.16, 0.014), vestMat);
      poloPlacket.position.set(0, 0.425, 0.132);
      const chestPatch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.048, 0.01), techBadgeMat);
      chestPatch.position.set(-0.085, 0.36, 0.132);
      torsoOutfitGroup.add(collarRing, poloPlacket, chestPatch);
    } else {
      // crop_jacket
      for (const side of [-1, 1]) {
        const jacketPanel = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.39, 0.235), poloAccentMat);
        jacketPanel.position.set(side * (isFemale ? 0.115 : 0.132), 0.305, 0.004);
        torsoOutfitGroup.add(jacketPanel);
      }
      const jacketBack = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.34 : 0.39, 0.39, 0.12), poloAccentMat);
      jacketBack.position.set(0, 0.305, -0.062);
      const jacketCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.05, 16), vestMat);
      jacketCollar.position.set(0, 0.515, 0.004);
      torsoOutfitGroup.add(jacketBack, jacketCollar);
    }

    // Studio monitor headphones subtly worn on neck across styles
    const hpBand = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.014, 10, 22, Math.PI * 1.4), headphoneMat);
    hpBand.rotation.x = Math.PI * 0.46;
    hpBand.rotation.z = Math.PI * 0.78;
    hpBand.position.set(0, 0.51, 0.022);
    torsoOutfitGroup.add(hpBand);
    for (const sx of [-0.108, 0.108]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.032, 16), headphoneMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(sx, 0.478, 0.102);
      torsoOutfitGroup.add(cup);
    }

    // 5) Arm Sleeves (long sleeve for hoodie/crop_jacket vs short sleeve for polo/tech_vest)
    const isLongSleeve = activeAppearance.shirtStyle === 'hoodie' || activeAppearance.shirtStyle === 'crop_jacket';
    const sleeveMat = activeAppearance.shirtStyle === 'crop_jacket' ? poloAccentMat : poloMainMat;
    for (const built of [leftArmBuilt, rightArmBuilt]) {
      disposeGroupGeometries(built.armSleeveGroup);
      disposeGroupGeometries(built.forearmSleeveGroup);
      const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.058 : 0.068, 12, 10), sleeveMat);
      shoulderCap.position.y = -0.015;
      const upperSleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(isFemale ? 0.056 : 0.066, isFemale ? 0.052 : 0.061, 0.185, 14),
        sleeveMat,
      );
      upperSleeve.position.y = -0.095;
      const sleeveCuff = new THREE.Mesh(
        new THREE.CylinderGeometry(isFemale ? 0.054 : 0.063, isFemale ? 0.053 : 0.062, 0.028, 14),
        poloAccentMat,
      );
      sleeveCuff.position.y = -0.18;
      built.armSleeveGroup.add(shoulderCap, upperSleeve, sleeveCuff);

      if (isLongSleeve) {
        const lowerSleeve = new THREE.Mesh(
          new THREE.CylinderGeometry(isFemale ? 0.049 : 0.054, isFemale ? 0.042 : 0.046, 0.21, 14),
          sleeveMat,
        );
        lowerSleeve.position.y = -0.1;
        built.forearmSleeveGroup.add(lowerSleeve);
      }
    }

    // 6) Legs & Pants + Shoes
    const legPairs = [
      { side: -1, built: leftLegBuilt },
      { side: 1, built: rightLegBuilt },
    ];
    for (const { side, built } of legPairs) {
      disposeGroupGeometries(built.thighOutfitGroup);
      disposeGroupGeometries(built.shinOutfitGroup);
      disposeGroupGeometries(built.shoeOutfitGroup);

      const thighTopR = isFemale ? 0.08 : 0.088;
      const thighBotR = isFemale ? 0.068 : 0.076;
      const shinTopR = isFemale ? 0.064 : 0.072;
      const shinBotR = isFemale ? 0.048 : 0.056;

      if (activeAppearance.pantsStyle === 'shorts') {
        const thighShorts = new THREE.Mesh(new THREE.CylinderGeometry(thighTopR, thighBotR + 0.004, 0.26, 14), cargoMat);
        thighShorts.position.y = -0.13;
        const thighSkin = new THREE.Mesh(new THREE.CylinderGeometry(thighBotR - 0.004, shinTopR, 0.16, 14), skinMat);
        thighSkin.position.y = -0.33;
        built.thighOutfitGroup.add(thighShorts, thighSkin);

        const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(shinTopR, 12, 10), skinMat);
        const shinMesh = new THREE.Mesh(new THREE.CylinderGeometry(shinTopR, shinBotR, 0.35, 14), skinMat);
        shinMesh.position.y = -0.185;
        const sockCuff = new THREE.Mesh(new THREE.CylinderGeometry(shinBotR + 0.004, shinBotR + 0.002, 0.07, 14), sneakerUpperMat);
        sockCuff.position.y = -0.345;
        built.shinOutfitGroup.add(kneeJoint, shinMesh, sockCuff);
      } else if (activeAppearance.pantsStyle === 'skirt_leggings') {
        const thighSkin = new THREE.Mesh(new THREE.CylinderGeometry(thighTopR - 0.006, thighBotR - 0.004, 0.4, 14), skinMat);
        thighSkin.position.y = -0.2;
        built.thighOutfitGroup.add(thighSkin);

        const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(shinTopR - 0.003, 12, 10), skinMat);
        const calfUpper = new THREE.Mesh(new THREE.CylinderGeometry(shinTopR - 0.003, shinBotR + 0.004, 0.14, 14), skinMat);
        calfUpper.position.y = -0.07;
        const kneeSock = new THREE.Mesh(new THREE.CylinderGeometry(shinBotR + 0.008, shinBotR + 0.002, 0.24, 14), vestMat);
        kneeSock.position.y = -0.255;
        const sockStripe = new THREE.Mesh(new THREE.CylinderGeometry(shinBotR + 0.009, shinBotR + 0.009, 0.02, 14), poloAccentMat);
        sockStripe.position.y = -0.145;
        built.shinOutfitGroup.add(kneeJoint, calfUpper, kneeSock, sockStripe);
      } else {
        // cargo or jeans
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(thighTopR, thighBotR, 0.4, 14), cargoMat);
        thigh.position.y = -0.2;
        built.thighOutfitGroup.add(thigh);
        if (activeAppearance.pantsStyle === 'cargo') {
          const pocketBody = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.15, 0.12), cargoPocketMat);
          pocketBody.position.set(side * 0.076, -0.23, 0.005);
          const pocketFlap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.128), vestMat);
          pocketFlap.position.set(side * 0.078, -0.164, 0.005);
          built.thighOutfitGroup.add(pocketBody, pocketFlap);
        }

        const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(shinTopR, 12, 10), cargoMat);
        const shinMesh = new THREE.Mesh(new THREE.CylinderGeometry(shinTopR, shinBotR, 0.35, 14), cargoMat);
        shinMesh.position.y = -0.185;
        const ankleCuff = new THREE.Mesh(new THREE.CylinderGeometry(shinBotR + 0.003, shinBotR, 0.046, 14), vestMat);
        ankleCuff.position.y = -0.355;
        built.shinOutfitGroup.add(kneeJoint, shinMesh, ankleCuff);
        if (activeAppearance.pantsStyle === 'cargo') {
          const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.082, 0.025), cargoPocketMat);
          kneePad.position.set(0, -0.01, 0.064);
          built.shinOutfitGroup.add(kneePad);
        }
      }

      // Shoe Style
      const isBoots = activeAppearance.shoeStyle === 'boots';
      const isHighTop = activeAppearance.shoeStyle === 'hightops';
      const collarH = isBoots ? 0.115 : isHighTop ? 0.082 : 0.048;
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.062, collarH, 14),
        isBoots ? sneakerUpperMat : sneakerTrimMat,
      );
      collar.position.set(0, isBoots ? 0.015 : isHighTop ? -0.006 : -0.022, -0.005);
      const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.07, 0.022), poloAccentMat);
      tongue.position.set(0, 0.0, 0.052);
      tongue.rotation.x = -0.28;
      const shoeBody = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.084, 0.21), sneakerUpperMat);
      shoeBody.position.set(0, -0.036, 0.035);
      const toeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.066, 0.08, 14), sneakerUpperMat);
      toeCap.position.set(0, -0.038, 0.134);
      const midsole = new THREE.Mesh(
        new THREE.BoxGeometry(0.136, 0.026, 0.27),
        isBoots ? sneakerSoleMat : sneakerUpperMat,
      );
      midsole.position.set(0, -0.074, 0.048);
      const outsole = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, isBoots ? 0.024 : 0.018, 0.276),
        sneakerSoleMat,
      );
      outsole.position.set(0, -0.092, 0.048);
      built.shoeOutfitGroup.add(collar, tongue, shoeBody, toeCap, midsole, outsole);
      for (const sSide of [-1, 1]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.028, 0.134), poloAccentMat);
        stripe.position.set(sSide * 0.065, -0.032, 0.03);
        stripe.rotation.x = 0.12;
        built.shoeOutfitGroup.add(stripe);
      }
    }

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && obj !== contactShadow) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  };

  rebuildAppearanceMeshes(activeAppearance);

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj !== contactShadow) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  let nameSprite: THREE.Sprite | undefined;
  let voiceRing: THREE.Mesh | undefined;
  if (options.label && options.label.trim().length > 0) {
    const created = createNameplateTexture(options.label, accentHex);
    const spMat = new THREE.SpriteMaterial({ map: created.tex, transparent: true, depthTest: false });
    nameSprite = new THREE.Sprite(spMat);
    nameSprite.scale.set(1.75, 0.52, 1);
    nameSprite.position.set(0, 2.38, 0);
    nameSprite.renderOrder = 20;
    root.add(nameSprite);
    const meta = Array.from(activeNameplates).find((e) => e.tex === created.tex);
    if (meta) root.userData.nameplateEntry = meta;
  }

  const micMat = new THREE.SpriteMaterial({
    map: getSpeakingMicTexture(),
    transparent: true,
    depthTest: false,
  });
  const speakingMicSprite = new THREE.Sprite(micMat);
  speakingMicSprite.scale.set(0.42, 0.42, 1);
  speakingMicSprite.position.set(0, SPEAKING_MIC_BASE_Y, 0);
  speakingMicSprite.renderOrder = 21;
  speakingMicSprite.visible = false;
  root.add(speakingMicSprite);

  if (options.isRemote) {
    voiceRing = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.62, 24),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
    );
    voiceRing.rotation.x = -Math.PI / 2;
    voiceRing.position.y = 0.04;
    voiceRing.visible = false;
    root.add(voiceRing);
  }

  // Composite 3D Curved Thai Rice Sickle (เคียวเกี่ยวข้าว) mounted in the right hand (visible inside Rice Field Work Zone)
  const sickleGroup = new THREE.Group();
  const matSickleWood = new THREE.MeshStandardMaterial({
    color: 0x8b5a2b,
    roughness: 0.78,
    metalness: 0.05,
  });
  const matSickleBrass = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.32,
    metalness: 0.82,
  });
  const matSickleSteel = new THREE.MeshStandardMaterial({
    color: 0xdbe4ee,
    roughness: 0.22,
    metalness: 0.9,
  });
  // 1) Turned wooden grip handle
  const sickleHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.022, 0.22, 10),
    matSickleWood,
  );
  sickleHandle.rotation.x = Math.PI / 2;
  sickleHandle.position.set(0, 0, 0.06);
  sickleGroup.add(sickleHandle);
  // 2) Brass bolster ferrule collar
  const sickleFerrule = new THREE.Mesh(
    new THREE.CylinderGeometry(0.021, 0.021, 0.032, 10),
    matSickleBrass,
  );
  sickleFerrule.rotation.x = Math.PI / 2;
  sickleFerrule.position.set(0, 0, 0.175);
  sickleGroup.add(sickleFerrule);
  // 3) Sweeping crescent forged-steel sickle blade (ExtrudeGeometry)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.06, 0.18, -0.05, 0.34);
  bladeShape.quadraticCurveTo(-0.18, 0.44, -0.34, 0.38);
  bladeShape.quadraticCurveTo(-0.18, 0.36, -0.08, 0.26);
  bladeShape.quadraticCurveTo(0.01, 0.15, -0.024, 0.01);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 14,
  });
  const sickleBlade = new THREE.Mesh(bladeGeo, matSickleSteel);
  sickleBlade.rotation.x = Math.PI / 2;
  sickleBlade.position.set(0, 0.004, 0.18);
  sickleGroup.add(sickleBlade);

  sickleGroup.position.set(0, -0.25, 0.04);
  sickleGroup.rotation.set(0.18, 0.15, 0.08);
  sickleGroup.visible = false;
  rightArmBuilt.forearm.add(sickleGroup);

  // Composite 3D Realistic iPhone Pro held in right palm (visible when phone UI is raised)
  const phoneGroup = new THREE.Group();
  const matPhoneTitanium = new THREE.MeshStandardMaterial({
    color: 0x8e9299,
    roughness: 0.26,
    metalness: 0.88,
  });
  const matPhoneBackGlass = new THREE.MeshStandardMaterial({
    color: 0x1e242c,
    roughness: 0.22,
    metalness: 0.35,
  });
  const matPhoneIsland = new THREE.MeshStandardMaterial({
    color: 0x05070a,
    roughness: 0.15,
    metalness: 0.1,
  });
  const matPhoneLens = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.1,
    metalness: 0.92,
  });
  const phoneScreenCanvas = document.createElement('canvas');
  phoneScreenCanvas.width = 128;
  phoneScreenCanvas.height = 256;
  const pCtx = phoneScreenCanvas.getContext('2d');
  if (pCtx) {
    const grad = pCtx.createLinearGradient(0, 0, 128, 256);
    grad.addColorStop(0, '#10242c');
    grad.addColorStop(0.5, '#1d4d58');
    grad.addColorStop(1, '#091118');
    pCtx.fillStyle = grad;
    pCtx.fillRect(0, 0, 128, 256);
    pCtx.fillStyle = '#ffffff';
    pCtx.font = 'bold 28px sans-serif';
    pCtx.textAlign = 'center';
    pCtx.fillText('18:30', 64, 58);
  }
  const phoneScreenTex = new THREE.CanvasTexture(phoneScreenCanvas);
  phoneScreenTex.colorSpace = THREE.SRGBColorSpace;
  if (typeof Image !== 'undefined') {
    const wallImg = new Image();
    wallImg.crossOrigin = 'anonymous';
    wallImg.onload = () => {
      if (pCtx) {
        pCtx.drawImage(wallImg, 0, 0, 128, 256);
        pCtx.fillStyle = 'rgba(0,0,0,0.22)';
        pCtx.fillRect(0, 0, 128, 256);
        pCtx.fillStyle = '#ffffff';
        pCtx.font = 'bold 26px sans-serif';
        pCtx.textAlign = 'center';
        pCtx.fillText('18:30', 64, 54);
        phoneScreenTex.needsUpdate = true;
      }
    };
    wallImg.src = '/assets/aistudio/images__31__45ce51e4.jpeg';
  }
  const matPhoneScreen = new THREE.MeshStandardMaterial({
    map: phoneScreenTex,
    emissiveMap: phoneScreenTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.72,
    roughness: 0.14,
    metalness: 0.08,
  });

  // Titanium frame + OLED front screen + matte glass back + camera plateau + 3 pro lenses
  const phoneChassis = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.172, 0.01), matPhoneTitanium);
  phoneGroup.add(phoneChassis);
  const phoneBack = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.166, 0.002), matPhoneBackGlass);
  phoneBack.position.set(0, 0, -0.0052);
  phoneGroup.add(phoneBack);
  const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.076, 0.162), matPhoneScreen);
  phoneScreen.position.set(0, 0, 0.0056);
  phoneGroup.add(phoneScreen);
  const dynamicIsland = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.0065, 0.0014), matPhoneIsland);
  dynamicIsland.position.set(0, 0.072, 0.006);
  phoneGroup.add(dynamicIsland);
  const camPlateau = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.038, 0.0035), matPhoneBackGlass);
  camPlateau.position.set(0.017, 0.06, -0.0072);
  phoneGroup.add(camPlateau);
  const lensOffsets: Array<[number, number]> = [
    [0.025, 0.068],
    [0.025, 0.052],
    [0.01, 0.06],
  ];
  for (const [lx, ly] of lensOffsets) {
    const lensRing = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.0068, 0.003, 12), matPhoneTitanium);
    lensRing.rotation.x = Math.PI / 2;
    lensRing.position.set(lx, ly, -0.009);
    const lensGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.0048, 0.0048, 0.0036, 12), matPhoneLens);
    lensGlass.rotation.x = Math.PI / 2;
    lensGlass.position.set(lx, ly, -0.0092);
    phoneGroup.add(lensRing, lensGlass);
  }
  const sidePowerBtn = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.022, 0.003), matPhoneTitanium);
  sidePowerBtn.position.set(0.043, 0.015, 0);
  phoneGroup.add(sidePowerBtn);

  phoneGroup.position.set(-0.01, -0.268, 0.042);
  phoneGroup.rotation.set(0.14, 0.05, 0);
  phoneGroup.visible = false;
  rightArmBuilt.forearm.add(phoneGroup);

  // Festive Christmas Santa Hat & Knitted Winter Scarf (visible during December snow festival)
  const santaVelvetMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72 });
  const santaFurMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 });
  const santaScarfGreenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });

  const winterHatGroup = new THREE.Group();
  const hatCuff = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.036, 12, 24), santaFurMat);
  hatCuff.rotation.x = Math.PI / 2;
  hatCuff.position.set(0, 0.305, -0.008);
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.142, 0.28, 18), santaVelvetMat);
  hatCone.position.set(-0.015, 0.43, -0.035);
  hatCone.rotation.x = -0.34;
  hatCone.rotation.z = 0.16;
  const hatPom = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 12), santaFurMat);
  hatPom.position.set(-0.042, 0.54, -0.095);
  winterHatGroup.add(hatCuff, hatCone, hatPom);
  winterHatGroup.visible = false;
  head.add(winterHatGroup);

  const winterScarfGroup = new THREE.Group();
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.036, 10, 22), santaVelvetMat);
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.position.set(0, 0.505, 0.01);
  const scarfTail1 = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.24, 0.022), santaVelvetMat);
  scarfTail1.position.set(0.065, 0.39, 0.146);
  scarfTail1.rotation.z = -0.08;
  const scarfTailStripe = new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.04, 0.024), santaScarfGreenMat);
  scarfTailStripe.position.set(0.068, 0.31, 0.147);
  scarfTailStripe.rotation.z = -0.08;
  const scarfFringe = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.025, 0.024), santaFurMat);
  scarfFringe.position.set(0.071, 0.268, 0.147);
  scarfFringe.rotation.z = -0.08;
  winterScarfGroup.add(scarfCollar, scarfTail1, scarfTailStripe, scarfFringe);
  winterScarfGroup.visible = false;
  torso.add(winterScarfGroup);

  const setWinterOutfit = (active: boolean) => {
    const show = Boolean(active);
    winterHatGroup.visible = show;
    winterScarfGroup.visible = show;
  };

  const rigObj: CharacterRig = {
    root,
    hips,
    torso,
    head,
    hairGroup,
    leftArm: leftArmBuilt.arm,
    leftForearm: leftArmBuilt.forearm,
    rightArm: rightArmBuilt.arm,
    rightForearm: rightArmBuilt.forearm,
    leftLeg: leftLegBuilt.leg,
    leftShin: leftLegBuilt.shin,
    leftFoot: leftLegBuilt.foot,
    rightLeg: rightLegBuilt.leg,
    rightShin: rightLegBuilt.shin,
    rightFoot: rightLegBuilt.foot,
    contactShadow,
    nameSprite,
    speakingMicSprite,
    isSpeaking: false,
    voiceRing,
    sickleGroup,
    phoneGroup,
    holdingPhone: false,
    phoneCameraFacing: 'back',
    phoneHoldBlend: 0,
    harvestSwingTimer: 0,
    walkPhase: 0,
    animState: 'idle',
    smoothedSpeed: 0,
    gender: activeAppearance.gender,
    appearance: activeAppearance,
    setAppearance: (next: CharacterAppearance) => {
      rebuildAppearanceMeshes(next);
      rigObj.gender = activeAppearance.gender;
      rigObj.appearance = activeAppearance;
    },
    winterHatGroup,
    winterScarfGroup,
    setWinterOutfit,
  };
  return rigObj;
}

/**
 * Multi-joint damped procedural animation for Idle, Walk, Run/Sprint, Jump (Ascent), and Fall (Descent).
 */
export function updateCharacterAnimation(
  rig: CharacterRig,
  dt: number,
  speed: number,
  isGrounded: boolean,
  elapsed: number,
  landingCompression = 0,
  verticalVelocity = 0,
): void {
  const prevSmooth = rig.smoothedSpeed ?? speed;
  const smoothSpeed = THREE.MathUtils.damp(prevSmooth, speed, 11.5, dt);
  rig.smoothedSpeed = smoothSpeed;
  const gender: CharacterGender = rig.gender ?? rig.appearance?.gender ?? 'male';

  if (isGrounded && smoothSpeed > 0.15) {
    const runBlend = smoothstep01((smoothSpeed - 4.3) / 4.2);
    const cadenceBase = THREE.MathUtils.lerp(2.22, 2.02, runBlend);
    const cadence = gender === 'female' ? cadenceBase * 1.07 : cadenceBase;
    rig.walkPhase += dt * smoothSpeed * cadence;
  }

  const target = computeCharacterLocomotionPose({
    walkPhase: rig.walkPhase,
    speed: smoothSpeed,
    isGrounded,
    verticalVelocity,
    elapsed,
    landingCompression,
    gender,
  });

  rig.animState = target.state;

  const dampFast = isGrounded && smoothSpeed > 0.15 ? 22 : 15;
  const dampBody = 14;

  rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, target.hipsY, 17, dt);
  rig.hips.rotation.z = THREE.MathUtils.damp(rig.hips.rotation.z, target.hipsRollZ, dampBody, dt);

  rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, target.torsoPitchX, dampBody, dt);
  rig.torso.rotation.y = THREE.MathUtils.damp(rig.torso.rotation.y, target.torsoYawY, dampBody, dt);
  rig.torso.rotation.z = THREE.MathUtils.damp(rig.torso.rotation.z, target.torsoRollZ, dampBody, dt);

  rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, target.headPitchX, dampBody, dt);
  rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, target.headYawY, dampBody, dt);

  // Hair secondary motion during jumping, falling, running, or graceful walking (enhanced for long hair / female motion)
  const longHairFactor =
    rig.appearance?.hairStyle === 'long_flow' || rig.appearance?.hairStyle === 'ponytail'
      ? 1.75
      : rig.appearance?.hairStyle === 'bob' || gender === 'female'
        ? 1.35
        : 1.0;
  const hairBounceX = !isGrounded
    ? THREE.MathUtils.clamp(-verticalVelocity * 0.022 * longHairFactor, -0.18, 0.22)
    : smoothSpeed > 0.2
      ? Math.sin(rig.walkPhase * 2) * 0.024 * longHairFactor * Math.min(1, smoothSpeed / 7)
      : 0;
  const hairSwayZ =
    isGrounded && smoothSpeed > 0.2
      ? Math.sin(rig.walkPhase) * 0.02 * longHairFactor * Math.min(1, smoothSpeed / 7)
      : 0;
  rig.hairGroup.rotation.x = THREE.MathUtils.damp(rig.hairGroup.rotation.x, hairBounceX, 14, dt);
  rig.hairGroup.rotation.z = THREE.MathUtils.damp(rig.hairGroup.rotation.z, hairSwayZ, 14, dt);

  // Arms & Elbows (blended with 3D Rice Sickle Harvest Swing when active)
  let harvestBlend = 0;
  let harvestPhase = 0;
  if ((rig.harvestSwingTimer ?? 0) > 0) {
    const duration = 0.48;
    const nextT = Math.max(0, (rig.harvestSwingTimer ?? 0) - dt);
    rig.harvestSwingTimer = nextT;
    harvestPhase = 1 - nextT / duration; // 0 -> 1
    harvestBlend = Math.sin(Math.min(1, Math.max(0, harvestPhase)) * Math.PI);
  }

  if (harvestBlend > 0.001) {
    // Realistic Thai sickle harvesting stroke: bow torso slightly forward, left hand gathers stalks, right hand sweeps crescent sickle inward
    const swingSweep = Math.sin((harvestPhase * 1.15 - 0.15) * Math.PI);
    rig.torso.rotation.x = THREE.MathUtils.lerp(rig.torso.rotation.x, 0.38, harvestBlend * 0.85);
    rig.torso.rotation.y = THREE.MathUtils.lerp(rig.torso.rotation.y, 0.28 - swingSweep * 0.58, harvestBlend * 0.85);
    rig.hips.position.y = THREE.MathUtils.lerp(rig.hips.position.y, target.hipsY - 0.08, harvestBlend * 0.8);

    const hLeftArmX = -0.78;
    const hLeftArmZ = -0.26;
    const hLeftForearmX = -0.52;
    const hRightArmX = -0.95 - swingSweep * 0.35;
    const hRightArmZ = 0.62 - swingSweep * 1.15;
    const hRightForearmX = -0.45 - swingSweep * 0.42;

    rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, THREE.MathUtils.lerp(target.leftArmX, hLeftArmX, harvestBlend), 28, dt);
    rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, THREE.MathUtils.lerp(target.leftArmZ, hLeftArmZ, harvestBlend), 28, dt);
    rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, THREE.MathUtils.lerp(target.leftForearmX, hLeftForearmX, harvestBlend), 28, dt);

    rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, THREE.MathUtils.lerp(target.rightArmX, hRightArmX, harvestBlend), 32, dt);
    rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, THREE.MathUtils.lerp(target.rightArmZ, hRightArmZ, harvestBlend), 32, dt);
    rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, THREE.MathUtils.lerp(target.rightForearmX, hRightForearmX, harvestBlend), 32, dt);
  } else {
    rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, target.leftArmX, dampFast, dt);
    rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, target.leftArmZ, dampBody, dt);
    rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, target.leftForearmX, dampFast, dt);

    // Subtle ready-hold posture when carrying the sickle inside the Rice Field Work Zone
    const holdingSickle = Boolean(rig.sickleGroup?.visible) && !rig.holdingPhone;
    const readyRightArmX = holdingSickle ? THREE.MathUtils.lerp(target.rightArmX, -0.42, 0.55) : target.rightArmX;
    const readyRightForearmX = holdingSickle ? THREE.MathUtils.lerp(target.rightForearmX, -0.48, 0.6) : target.rightForearmX;

    // Smooth raise/lower iPhone pose blend when the user opens or closes the smartphone UI
    const nextPhoneBlend = THREE.MathUtils.damp(
      rig.phoneHoldBlend ?? 0,
      rig.holdingPhone ? 1 : 0,
      11.5,
      dt,
    );
    rig.phoneHoldBlend = nextPhoneBlend;
    if (rig.phoneGroup) {
      rig.phoneGroup.visible = nextPhoneBlend > 0.025;
      rig.phoneGroup.scale.setScalar(0.88 + 0.12 * nextPhoneBlend);
    }

    if (nextPhoneBlend > 0.005) {
      const phonePose = computeCharacterPhoneHoldPose(nextPhoneBlend, rig.phoneCameraFacing ?? 'back');
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(readyRightArmX, phonePose.rightArmX, nextPhoneBlend);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(target.rightArmZ, phonePose.rightArmZ, nextPhoneBlend);
      rig.rightForearm.rotation.x = THREE.MathUtils.lerp(readyRightForearmX, phonePose.rightForearmX, nextPhoneBlend);
      rig.rightForearm.rotation.z = THREE.MathUtils.lerp(0, phonePose.rightForearmZ, nextPhoneBlend);
      rig.head.rotation.x = THREE.MathUtils.lerp(rig.head.rotation.x, phonePose.headPitchX, nextPhoneBlend * 0.85);
      rig.head.rotation.y = THREE.MathUtils.lerp(rig.head.rotation.y, phonePose.headYawY, nextPhoneBlend * 0.85);
    } else {
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, readyRightArmX, dampFast, dt);
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, target.rightArmZ, dampBody, dt);
      rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, readyRightForearmX, dampFast, dt);
      rig.rightForearm.rotation.z = THREE.MathUtils.damp(rig.rightForearm.rotation.z, 0, dampFast, dt);
    }
  }

  // Legs, Knees & Ankles
  rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, target.leftLegX, dampFast, dt);
  rig.leftShin.rotation.x = THREE.MathUtils.damp(rig.leftShin.rotation.x, target.leftShinX, dampFast, dt);
  rig.leftFoot.rotation.x = THREE.MathUtils.damp(rig.leftFoot.rotation.x, target.leftFootX, dampFast, dt);

  rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, target.rightLegX, dampFast, dt);
  rig.rightShin.rotation.x = THREE.MathUtils.damp(rig.rightShin.rotation.x, target.rightShinX, dampFast, dt);
  rig.rightFoot.rotation.x = THREE.MathUtils.damp(rig.rightFoot.rotation.x, target.rightFootX, dampFast, dt);

  if (rig.speakingMicSprite) {
    const active = Boolean(rig.isSpeaking);
    rig.speakingMicSprite.visible = active;
    if (active) {
      rig.speakingMicSprite.position.y = SPEAKING_MIC_BASE_Y + computeSpeakingMicBounceOffset(elapsed);
      const pulse = 0.42 + computeSpeakingMicBounceOffset(elapsed) * 0.35;
      rig.speakingMicSprite.scale.set(pulse, pulse, 1);
    } else {
      rig.speakingMicSprite.position.y = SPEAKING_MIC_BASE_Y;
    }
  }
}

export interface SellerNpcPose {
  hipsY: number;
  torsoPitchX: number;
  headPitchX: number;
  headYawY: number;
  leftArmX: number;
  leftArmY: number;
  leftArmZ: number;
  leftForearmX: number;
  leftForearmZ: number;
  rightArmX: number;
  rightArmY: number;
  rightArmZ: number;
  rightForearmX: number;
  rightForearmZ: number;
  leftLegX: number;
  rightLegX: number;
}

/**
 * Pure idle pose solver for the Audio Equipment Shop seller NPC:
 * - Stands completely stationary behind the counter (leftLegX = rightLegX = 0)
 * - Arms folded/crossed comfortably across chest (กอดอก)
 * - Smoothly scans left and right watching the shop floor (มองซ้ายมองขวา)
 */
export function computeSellerNpcPose(elapsed: number): SellerNpcPose {
  const t = Math.max(0, Number.isFinite(elapsed) ? elapsed : 0);
  const breathe = Math.sin(t * 1.45);
  const lookSweep = Math.sin(t * 0.92) * 0.54 + Math.sin(t * 0.41) * 0.11;

  return {
    hipsY: 0.9 + breathe * 0.004,
    torsoPitchX: 0.012 + breathe * 0.01,
    headPitchX: 0.025 + Math.sin(t * 1.35) * 0.024,
    headYawY: lookSweep,
    // Left arm (-X shoulder) swings forward & inward, forearm crosses right (+X) gracefully across waist/chest
    leftArmX: -0.54,
    leftArmY: 0.14,
    leftArmZ: 0.18,
    leftForearmX: -1.26,
    leftForearmZ: 1.24,
    // Right arm (+X shoulder) swings forward & inward, forearm crosses left (-X) cleanly over left forearm
    rightArmX: -0.58,
    rightArmY: -0.14,
    rightArmZ: -0.18,
    rightForearmX: -1.18,
    rightForearmZ: -1.24,
    leftLegX: 0,
    rightLegX: 0,
  };
}

/**
 * Builds a cute & pretty female Audio Equipment Shop Seller NPC (พนักงานขายหญิงสุดสวยน่ารัก):
 * - Delicate V-chin oval face, warm fair peach skin, rosy cheek blush, glossy rose lips, soft sweet smile
 * - Big expressive bright eyes with curved eyelashes, soft pink eyeshadow, arched eyebrows, & pearl earrings
 * - Silky long chestnut-black hair with airy bangs, cheek-framing locks, flowing back hair, & coral-pink ribbon bow clip
 * - Slim tailored showroom blouse with ribbon neck-tie & staff badge, pleated dark-navy skirt, slim legs, & cute sneakers
 */
export function createAudioShopSellerNpc(tex: ProceduralTexturePack): CharacterRig {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4ccb4, roughness: 0.52, metalness: 0.02 });
  const skinShadowMat = new THREE.MeshStandardMaterial({ color: 0xe3b295, roughness: 0.58, metalness: 0.02 });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    roughness: 0.85,
    transparent: true,
    opacity: 0.42,
  });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0xe2627b, roughness: 0.34, metalness: 0.04 });
  const eyeshadowMat = new THREE.MeshStandardMaterial({ color: 0xf4a2b8, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1d1414, roughness: 0.48, metalness: 0.18 });
  const hairHighlightMat = new THREE.MeshStandardMaterial({ color: 0x3b2621, roughness: 0.42, metalness: 0.22 });
  const bowRibbonMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.42 });
  const pearlMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.18, metalness: 0.25 });

  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12 });
  const irisOuterMat = new THREE.MeshStandardMaterial({ color: 0x2a1812, roughness: 0.12 });
  const irisWarmMat = new THREE.MeshStandardMaterial({ color: 0x7a4b32, roughness: 0.1, metalness: 0.08 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x060709, roughness: 0.08 });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // Cute high-contrast showroom uniform materials (pastel sakura-pink blouse + crisp white collar + dark navy skirt)
  const blouseMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.56 });
  const blouseTrimMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.48 });
  const skirtMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.68 });
  const skirtStripeMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.52 });
  const sneakerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.38 });
  const sneakerAccentMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.46 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });

  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.4, 18),
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.018;
  root.add(contactShadow);

  // === HIPS & PLEATED A-LINE SKIRT ===
  const hips = new THREE.Group();
  hips.position.y = 0.9;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.155, 0.13, 14), skirtMat);
  hips.add(pelvis);

  // High-waist waistband + flared pleated skirt
  const waistband = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.145, 0.055, 16), skirtMat);
  waistband.scale.set(1.06, 1, 0.78);
  waistband.position.y = 0.068;
  hips.add(waistband);

  const skirtBody = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.235, 0.31, 18), skirtMat);
  skirtBody.scale.set(1.05, 1, 0.84);
  skirtBody.position.y = -0.105;
  hips.add(skirtBody);

  // Cute twin sky-blue hem stripes on skirt
  const hemStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.222, 0.231, 0.022, 18), skirtStripeMat);
  hemStripe.scale.set(1.05, 1, 0.84);
  hemStripe.position.y = -0.235;
  hips.add(hemStripe);

  // === SLIM FEMININE TORSO & TAILORED BLOUSE ===
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.128, 0.24, 14), blouseMat);
  waist.scale.set(1.05, 1, 0.72);
  waist.position.y = 0.12;
  torso.add(waist);

  const upperChest = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.146, 0.27, 14), blouseMat);
  upperChest.scale.set(1.06, 1, 0.78);
  upperChest.position.y = 0.36;
  torso.add(upperChest);

  // Soft feminine collar lapels + cute ribbon bow tie + staff name badge
  for (const side of [-1, 1]) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.095, 0.018), blouseTrimMat);
    lapel.position.set(side * 0.048, 0.455, 0.112);
    lapel.rotation.z = side * -0.32;
    lapel.rotation.x = -0.18;
    torso.add(lapel);
  }
  const tieCenter = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.034, 0.022), bowRibbonMat);
  tieCenter.position.set(0, 0.432, 0.122);
  torso.add(tieCenter);
  for (const side of [-1, 1]) {
    const tieWing = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 4), bowRibbonMat);
    tieWing.rotation.z = side * 1.15;
    tieWing.position.set(side * 0.034, 0.432, 0.12);
    torso.add(tieWing);
  }

  // Staff ID badge pinned on left chest
  const idBadge = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.036, 0.008), blouseTrimMat);
  idBadge.position.set(-0.082, 0.34, 0.126);
  torso.add(idBadge);

  // === SLENDER NECK, CUTE PRETTY FACE & LONG FLOWING HAIR ===
  const head = new THREE.Group();
  head.position.set(0, 0.525, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.125, 14), skinMat);
  neck.position.y = 0.04;
  head.add(neck);

  // Delicate soft-oval cranium & gentle cheeks + petite V-chin
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.146, 22, 18), skinMat);
  cranium.scale.set(0.92, 1.03, 0.96);
  cranium.position.set(0, 0.21, -0.004);
  head.add(cranium);

  const lowerFace = new THREE.Mesh(new THREE.SphereGeometry(0.112, 18, 14), skinMat);
  lowerFace.scale.set(0.92, 0.95, 0.92);
  lowerFace.position.set(0, 0.145, 0.022);
  head.add(lowerFace);

  const petiteChin = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), skinMat);
  petiteChin.scale.set(0.95, 0.72, 1.05);
  petiteChin.position.set(0, 0.09, 0.072);
  head.add(petiteChin);

  // Delicate ears with pearl stud earrings
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), skinMat);
    ear.scale.set(0.45, 1.15, 0.72);
    ear.position.set(side * 0.132, 0.185, -0.008);
    head.add(ear);

    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), pearlMat);
    pearl.position.set(side * 0.138, 0.155, 0.002);
    head.add(pearl);
  }

  // Expressive pretty eyes, curved eyelashes, rose eyeshadow, blush & sweet smile lips
  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.052, 0.198, 0.132);
    eyeGroup.rotation.y = side * 0.12;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 12), eyeWhiteMat);
    sclera.scale.set(1.18, 1.02, 0.5);
    eyeGroup.add(sclera);

    const limbal = new THREE.Mesh(new THREE.CircleGeometry(0.0185, 16), irisOuterMat);
    limbal.position.set(0, 0, 0.0145);
    eyeGroup.add(limbal);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.015, 16), irisWarmMat);
    iris.position.set(0, -0.001, 0.015);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.0082, 14), pupilMat);
    pupil.position.set(0, 0, 0.0155);
    eyeGroup.add(pupil);

    // Bright sparkling catchlights
    const catch1 = new THREE.Mesh(new THREE.CircleGeometry(0.0048, 10), catchlightMat);
    catch1.position.set(0.0052, 0.0052, 0.016);
    const catch2 = new THREE.Mesh(new THREE.CircleGeometry(0.0024, 8), catchlightMat);
    catch2.position.set(-0.0044, -0.0044, 0.016);
    eyeGroup.add(catch1, catch2);

    // Soft rose-pink eyeshadow + curved upper eyelash + outer lash wing
    const shadow = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.009, 0.008), eyeshadowMat);
    shadow.position.set(0, 0.022, 0.009);
    eyeGroup.add(shadow);

    const upperLash = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.0072, 0.011), hairMat);
    upperLash.position.set(0, 0.0185, 0.011);
    upperLash.rotation.z = side * -0.06;
    eyeGroup.add(upperLash);

    const lashWing = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.0052, 0.01), hairMat);
    lashWing.position.set(side * 0.032, 0.02, 0.009);
    lashWing.rotation.z = side * 0.35;
    eyeGroup.add(lashWing);

    // Graceful slender arched eyebrow
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.0068, 0.01), hairHighlightMat);
    brow.position.set(side * 0.002, 0.038, 0.01);
    brow.rotation.z = side * -0.1;
    eyeGroup.add(brow);

    head.add(eyeGroup);

    // Soft rosy cheek blush
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), blushMat);
    blush.scale.set(1.35, 0.72, 0.3);
    blush.position.set(side * 0.072, 0.158, 0.118);
    blush.rotation.y = side * 0.35;
    head.add(blush);
  }

  // Petite cute button nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 10), skinShadowMat);
  nose.scale.set(0.95, 0.85, 1.15);
  nose.position.set(0, 0.168, 0.144);
  head.add(nose);

  // Soft glossy rose-pink lips with gentle upward smile
  const upperLip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), lipMat);
  upperLip.scale.set(1.25, 0.34, 0.45);
  upperLip.position.set(0, 0.132, 0.133);
  const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), lipMat);
  lowerLip.scale.set(1.1, 0.38, 0.48);
  lowerLip.position.set(0, 0.123, 0.131);
  head.add(upperLip, lowerLip);

  // === LONG SILKY HAIR + AIRY BANGS + RIBBON HAIR CLIP ===
  const hairGroup = new THREE.Group();
  head.add(hairGroup);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hairCrown.scale.set(1.02, 1.04, 1.02);
  hairCrown.position.set(0, 0.24, -0.012);
  hairGroup.add(hairCrown);

  // Long flowing back hair draping smoothly down past shoulders
  const backHairSheet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.195, 0.44, 18, 1, false, Math.PI * 0.58, Math.PI * 0.84),
    hairMat,
  );
  backHairSheet.position.set(0, 0.04, -0.025);
  hairGroup.add(backHairSheet);

  for (let i = -2; i <= 2; i++) {
    const lock = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.32, 8), i % 2 === 0 ? hairMat : hairHighlightMat);
    lock.rotation.x = Math.PI * 0.96;
    lock.rotation.z = i * 0.055;
    lock.position.set(i * 0.056, -0.08, -0.145 + Math.abs(i) * 0.014);
    hairGroup.add(lock);
  }

  // Cute face-framing shoulder hair strands & soft parted airy bangs
  for (const side of [-1, 1]) {
    const sideStrand = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.014, 0.32, 8), hairHighlightMat);
    sideStrand.position.set(side * 0.128, 0.09, 0.056);
    sideStrand.rotation.z = side * -0.08;
    sideStrand.rotation.x = 0.08;
    hairGroup.add(sideStrand);
  }

  const bangSpecs = [
    { x: -0.085, y: 0.305, z: 0.118, rz: 0.36, r: 0.024, len: 0.095, hi: false },
    { x: -0.046, y: 0.322, z: 0.134, rz: 0.2, r: 0.022, len: 0.085, hi: true },
    { x: -0.01, y: 0.328, z: 0.138, rz: 0.06, r: 0.019, len: 0.072, hi: false },
    { x: 0.028, y: 0.326, z: 0.138, rz: -0.12, r: 0.02, len: 0.076, hi: true },
    { x: 0.068, y: 0.314, z: 0.128, rz: -0.28, r: 0.023, len: 0.09, hi: false },
    { x: 0.098, y: 0.298, z: 0.11, rz: -0.4, r: 0.024, len: 0.096, hi: true },
  ];
  for (const b of bangSpecs) {
    const strand = new THREE.Mesh(new THREE.ConeGeometry(b.r, b.len, 6), b.hi ? hairHighlightMat : hairMat);
    strand.rotation.x = Math.PI * 0.88;
    strand.rotation.z = b.rz;
    strand.position.set(b.x, b.y, b.z);
    hairGroup.add(strand);
  }

  // Cute coral-pink bow hair clip on right temple
  const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), bowRibbonMat);
  bowCenter.position.set(0.118, 0.285, 0.085);
  hairGroup.add(bowCenter);
  for (const wSide of [-1, 1]) {
    const bowLoop = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.042, 4), bowRibbonMat);
    bowLoop.rotation.z = wSide * (Math.PI / 2);
    bowLoop.rotation.y = -0.55;
    bowLoop.position.set(0.118 + wSide * 0.02, 0.285 + wSide * 0.008, 0.085 - wSide * 0.01);
    hairGroup.add(bowLoop);
  }

  // === SLIM ARTICULATED ARMS IN BLOUSE SLEEVES ===
  const makeFemaleArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.195, 0.45, 0);

    const puffSleeve = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), blouseMat);
    puffSleeve.scale.set(1.0, 1.25, 1.0);
    puffSleeve.position.y = -0.045;
    arm.add(puffSleeve);

    const sleeveTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.05, 0.022, 12), blouseTrimMat);
    sleeveTrim.position.y = -0.105;
    arm.add(sleeveTrim);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.145, 12), skinMat);
    upperArm.position.y = -0.175;
    arm.add(upperArm);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.245, 0);
    arm.add(forearm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.031, 10, 8), skinMat);
    forearm.add(elbow);

    const lowerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.21, 12), skinMat);
    lowerArm.position.y = -0.105;
    forearm.add(lowerArm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), skinMat);
    hand.scale.set(0.85, 1.15, 0.72);
    hand.position.y = -0.22;
    forearm.add(hand);

    torso.add(arm);
    return { arm, forearm };
  };

  const leftArmBuilt = makeFemaleArm(-1);
  const rightArmBuilt = makeFemaleArm(1);

  // === SLENDER LEGS + ANKLE SOCKS + CUTE SNEAKERS ===
  const makeFemaleLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.088, -0.04, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.052, 0.4, 14), skinMat);
    thigh.position.y = -0.2;
    leg.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.4, 0);
    leg.add(shin);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), skinMat);
    shin.add(knee);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.038, 0.32, 14), skinMat);
    calf.position.y = -0.16;
    shin.add(calf);

    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.04, 0.075, 12), sneakerMat);
    sock.position.y = -0.34;
    shin.add(sock);

    const foot = new THREE.Group();
    foot.position.set(0, -0.38, 0);
    shin.add(foot);

    const shoeBody = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.068, 0.19), sneakerMat);
    shoeBody.position.set(0, -0.025, 0.032);
    foot.add(shoeBody);

    const shoeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.02, 0.11), sneakerAccentMat);
    shoeTrim.position.set(0, -0.022, 0.025);
    foot.add(shoeTrim);

    const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.026, 0.215), soleMat);
    shoeSole.position.set(0, -0.068, 0.038);
    foot.add(shoeSole);

    hips.add(leg);
    return { leg, shin, foot };
  };

  const leftLegBuilt = makeFemaleLeg(-1);
  const rightLegBuilt = makeFemaleLeg(1);

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj !== contactShadow) {
      obj.castShadow = false;
      obj.receiveShadow = true;
    }
  });

  const plateTex = createNameplateTexture('คนขายเครื่องเสียง', '#ec4899');
  const spMat = new THREE.SpriteMaterial({ map: plateTex.tex, transparent: true, depthTest: true });
  const nameSprite = new THREE.Sprite(spMat);
  nameSprite.scale.set(1.35, 0.34, 1);
  nameSprite.position.set(0, 2.22, 0);
  root.add(nameSprite);

  const rig: CharacterRig = {
    root,
    hips,
    torso,
    head,
    hairGroup,
    leftArm: leftArmBuilt.arm,
    leftForearm: leftArmBuilt.forearm,
    rightArm: rightArmBuilt.arm,
    rightForearm: rightArmBuilt.forearm,
    leftLeg: leftLegBuilt.leg,
    leftShin: leftLegBuilt.shin,
    leftFoot: leftLegBuilt.foot,
    rightLeg: rightLegBuilt.leg,
    rightShin: rightLegBuilt.shin,
    rightFoot: rightLegBuilt.foot,
    contactShadow,
    nameSprite,
    walkPhase: 0,
    animState: 'idle',
  };

  updateSellerNpcAnimation(rig, 0, 1);
  return rig;
}

export function updateSellerNpcAnimation(rig: CharacterRig, elapsed: number, dt: number): void {
  const target = computeSellerNpcPose(elapsed);
  const stepDt = Math.max(0.001, Math.min(0.25, dt));
  const damp = 10;

  rig.animState = 'idle';
  rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, target.hipsY, damp, stepDt);
  rig.hips.rotation.z = THREE.MathUtils.damp(rig.hips.rotation.z, 0, damp, stepDt);
  rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, target.torsoPitchX, damp, stepDt);
  rig.torso.rotation.y = THREE.MathUtils.damp(rig.torso.rotation.y, 0, damp, stepDt);
  rig.torso.rotation.z = THREE.MathUtils.damp(rig.torso.rotation.z, 0, damp, stepDt);

  rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, target.headPitchX, damp, stepDt);
  rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, target.headYawY, 8, stepDt);

  // Gentle secondary sway of long hair when she looks left & right
  rig.hairGroup.rotation.y = THREE.MathUtils.damp(rig.hairGroup.rotation.y, -target.headYawY * 0.08, 6, stepDt);

  rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, target.leftArmX, damp, stepDt);
  rig.leftArm.rotation.y = THREE.MathUtils.damp(rig.leftArm.rotation.y, target.leftArmY, damp, stepDt);
  rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, target.leftArmZ, damp, stepDt);
  rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, target.leftForearmX, damp, stepDt);
  rig.leftForearm.rotation.z = THREE.MathUtils.damp(rig.leftForearm.rotation.z, target.leftForearmZ, damp, stepDt);

  rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, target.rightArmX, damp, stepDt);
  rig.rightArm.rotation.y = THREE.MathUtils.damp(rig.rightArm.rotation.y, target.rightArmY, damp, stepDt);
  rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, target.rightArmZ, damp, stepDt);
  rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, target.rightForearmX, damp, stepDt);
  rig.rightForearm.rotation.z = THREE.MathUtils.damp(rig.rightForearm.rotation.z, target.rightForearmZ, damp, stepDt);

  rig.leftLeg.rotation.x = 0;
  rig.leftShin.rotation.x = 0;
  rig.leftFoot.rotation.x = 0;
  rig.rightLeg.rotation.x = 0;
  rig.rightShin.rotation.x = 0;
  rig.rightFoot.rotation.x = 0;
}

export type SevenElevenStaffRole = 'cashier_female' | 'stock_male';

export interface SevenElevenStaffPose {
  localX: number;
  localZ: number;
  rotY: number;
  task: 'walking' | 'pressing_counter' | 'checking_stock';
  hipsY: number;
  torsoPitchX: number;
  headPitchX: number;
  headYawY: number;
  leftArmX: number;
  leftArmZ: number;
  leftForearmX: number;
  rightArmX: number;
  rightArmZ: number;
  rightForearmX: number;
  leftLegX: number;
  leftShinX: number;
  rightLegX: number;
  rightShinX: number;
}

interface StaffSegment {
  duration: number;
  task: 'walking' | 'pressing_counter' | 'checking_stock';
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  facingRotY: number;
}

const CASHIER_SCHEDULE: StaffSegment[] = [
  // 1. Stand at POS Register #1 pressing touchscreen & scanning items (3.8s)
  { duration: 3.8, task: 'pressing_counter', fromX: -6.4, fromZ: 1.2, toX: -6.4, toZ: 1.2, facingRotY: Math.PI / 2 },
  // 2. Walk North along behind-counter aisle to POS Register #2 (2.2s)
  { duration: 2.2, task: 'walking', fromX: -6.4, fromZ: 1.2, toX: -6.4, toZ: -1.4, facingRotY: Math.PI },
  // 3. Stand at POS Register #2 / All Café counter pressing buttons (3.6s)
  { duration: 3.6, task: 'pressing_counter', fromX: -6.4, fromZ: -1.4, toX: -6.4, toZ: -1.4, facingRotY: Math.PI / 2 },
  // 4. Walk back South along counter to POS Register #1 (2.2s)
  { duration: 2.2, task: 'walking', fromX: -6.4, fromZ: -1.4, toX: -6.4, toZ: 1.2, facingRotY: 0 },
];

const STOCK_MALE_SCHEDULE: StaffSegment[] = [
  // 1. Check Ice Cream Chest Freezer #1 stock (ตู้ไอติม) at front-right (3.6s)
  { duration: 3.6, task: 'checking_stock', fromX: 2.0, fromZ: 3.2, toX: 2.0, toZ: 3.2, facingRotY: 0.45 },
  // 2. Walk North up Central Aisle 1 (2.8s)
  { duration: 2.8, task: 'walking', fromX: 2.0, fromZ: 3.2, toX: 1.5, toZ: -0.6, facingRotY: Math.PI - 0.12 },
  // 3. Scan & check Central Display Shelf Row A (ชั้นวางของ) (3.6s)
  { duration: 3.6, task: 'checking_stock', fromX: 1.5, fromZ: -0.6, toX: 1.5, toZ: -0.6, facingRotY: -Math.PI / 2 },
  // 4. Walk North to Beverage Cooler Vault (2.6s)
  { duration: 2.6, task: 'walking', fromX: 1.5, fromZ: -0.6, toX: 1.5, toZ: -4.2, facingRotY: Math.PI },
  // 5. Check North Beverage Cooler Vault stock (3.2s)
  { duration: 3.2, task: 'checking_stock', fromX: 1.5, fromZ: -4.2, toX: 1.5, toZ: -4.2, facingRotY: Math.PI },
  // 6. Walk East along back aisle (2.8s)
  { duration: 2.8, task: 'walking', fromX: 1.5, fromZ: -4.2, toX: 5.8, toZ: -4.2, facingRotY: Math.PI / 2 },
  // 7. Walk South down East Aisle 2 (3.0s)
  { duration: 3.0, task: 'walking', fromX: 5.8, fromZ: -4.2, toX: 5.8, toZ: 0.2, facingRotY: 0 },
  // 8. Scan & check East Shelf Row B (ชั้นวางของ) (3.4s)
  { duration: 3.4, task: 'checking_stock', fromX: 5.8, fromZ: 0.2, toX: 5.8, toZ: 0.2, facingRotY: -Math.PI / 2 },
  // 9. Walk South past Ice Cream Freezers back to front-right check point (2.4s)
  { duration: 2.4, task: 'walking', fromX: 5.8, fromZ: 0.2, toX: 5.8, toZ: 3.1, facingRotY: 0 },
  // 10. Walk West in front of Ice Cream Freezers (2.6s)
  { duration: 2.6, task: 'walking', fromX: 5.8, fromZ: 3.1, toX: 2.0, toZ: 3.2, facingRotY: -Math.PI / 2 },
];

/**
 * Pure patrol + counter-pressing + shelf stock-checking animation solver for 7-Eleven employees.
 */
export function computeSevenElevenStaffPose(
  role: SevenElevenStaffRole,
  elapsed: number,
): SevenElevenStaffPose {
  const schedule = role === 'cashier_female' ? CASHIER_SCHEDULE : STOCK_MALE_SCHEDULE;
  const totalDuration = schedule.reduce((acc, seg) => acc + seg.duration, 0);
  const safeT = Math.max(0, Number.isFinite(elapsed) ? elapsed : 0) % totalDuration;

  let cursor = 0;
  let activeSeg = schedule[0];
  let segT = 0;
  for (const seg of schedule) {
    if (safeT <= cursor + seg.duration) {
      activeSeg = seg;
      segT = safeT - cursor;
      break;
    }
    cursor += seg.duration;
  }

  const u = Math.max(0, Math.min(1, segT / Math.max(0.001, activeSeg.duration)));
  const smoothU = u * u * (3 - 2 * u);
  const localX = activeSeg.fromX + (activeSeg.toX - activeSeg.fromX) * smoothU;
  const localZ = activeSeg.fromZ + (activeSeg.toZ - activeSeg.fromZ) * smoothU;

  if (activeSeg.task === 'walking') {
    const stride = segT * 7.2;
    const legSwing = Math.sin(stride) * 0.52;
    const lShin = Math.max(0, -Math.sin(stride) * 0.55) + 0.08;
    const rShin = Math.max(0, Math.sin(stride) * 0.55) + 0.08;
    const armSwing = Math.sin(stride) * 0.42;
    return {
      localX: Number(localX.toFixed(3)),
      localZ: Number(localZ.toFixed(3)),
      rotY: activeSeg.facingRotY,
      task: 'walking',
      hipsY: 0.9 + Math.abs(Math.cos(stride)) * 0.028,
      torsoPitchX: 0.04,
      headPitchX: 0.02,
      headYawY: Math.sin(segT * 1.4) * 0.14,
      leftArmX: armSwing,
      leftArmZ: 0.06,
      leftForearmX: -0.25 - Math.max(0, -armSwing) * 0.35,
      rightArmX: role === 'stock_male' ? -0.34 + -armSwing * 0.25 : -armSwing,
      rightArmZ: -0.06,
      rightForearmX: role === 'stock_male' ? -0.58 : -0.25 - Math.max(0, armSwing) * 0.35,
      leftLegX: legSwing,
      leftShinX: lShin,
      rightLegX: -legSwing,
      rightShinX: rShin,
    };
  }

  if (activeSeg.task === 'pressing_counter') {
    // Rhythmic POS register touchscreen tapping (กดเคาน์เตอร์) + customer glance
    const tapWave = Math.sin(segT * 6.8);
    const tapPulse = Math.max(0, tapWave);
    return {
      localX: Number(localX.toFixed(3)),
      localZ: Number(localZ.toFixed(3)),
      rotY: activeSeg.facingRotY,
      task: 'pressing_counter',
      hipsY: 0.9 + Math.sin(segT * 1.6) * 0.005,
      torsoPitchX: 0.06,
      headPitchX: 0.12 + Math.sin(segT * 2.2) * 0.04,
      headYawY: Math.sin(segT * 1.1) * 0.24,
      leftArmX: -0.52,
      leftArmZ: 0.14,
      leftForearmX: -0.68 + Math.sin(segT * 2.4) * 0.06,
      rightArmX: -0.66 - tapPulse * 0.22,
      rightArmZ: -0.1,
      rightForearmX: -0.82 - tapPulse * 0.32,
      leftLegX: 0,
      leftShinX: 0,
      rightLegX: 0,
      rightShinX: 0,
    };
  }

  // 'checking_stock': holding handheld barcode scanner / clipboard up & down scanning shelves
  const scanSweep = Math.sin(segT * 2.8);
  return {
    localX: Number(localX.toFixed(3)),
    localZ: Number(localZ.toFixed(3)),
    rotY: activeSeg.facingRotY,
    task: 'checking_stock',
    hipsY: 0.9 + Math.sin(segT * 1.5) * 0.005,
    torsoPitchX: 0.07 + scanSweep * 0.04,
    headPitchX: scanSweep * 0.22 - 0.04,
    headYawY: Math.sin(segT * 1.9) * 0.28,
    leftArmX: -0.45,
    leftArmZ: 0.14,
    leftForearmX: -0.85,
    rightArmX: -0.78 - scanSweep * 0.24,
    rightArmZ: -0.08,
    rightForearmX: -0.72 + Math.sin(segT * 5.6) * 0.14,
    leftLegX: 0,
    leftShinX: 0,
    rightLegX: 0,
    rightShinX: 0,
  };
}

/**
 * Creates a detailed 7-Eleven Employee NPC (พนักงานเซเว่นผู้หญิง / ผู้ชาย)
 * featuring detailed facial features (eyes, eyelashes/brows, nose, warm smile),
 * authentic 7-Eleven striped polo uniform, chest emblem & staff name badge, green apron,
 * dark navy slacks, and handheld inventory scanner (for stock clerk).
 */
export function createSevenElevenStaffNpc(
  tex: ProceduralTexturePack,
  role: SevenElevenStaffRole,
): CharacterRig {
  const isFemale = role === 'cashier_female';
  const root = new THREE.Group();
  root.name = isFemale ? 'sevenElevenFemaleCashier' : 'sevenElevenMaleStockClerk';

  const skinMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0xf5ceb5 : 0xe4b28e,
    roughness: 0.56,
    metalness: 0.02,
  });
  const skinShadowMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0xe4b296 : 0xcf9a76,
    roughness: 0.62,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0x1e1513 : 0x14161a,
    roughness: 0.52,
    metalness: 0.14,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0xe15f7c : 0xc17d72,
    roughness: 0.36,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    roughness: 0.85,
    transparent: true,
    opacity: isFemale ? 0.38 : 0.14,
  });

  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x3b2318, roughness: 0.12 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.08 });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // Authentic 7-Eleven uniform palette
  const shirtWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const sevenGreenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
  const sevenOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
  const sevenRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.55 });
  const slacksMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
  const badgeGoldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.65 });

  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.4, 18),
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.018;
  root.add(contactShadow);

  const hips = new THREE.Group();
  hips.position.y = 0.9;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.28 : 0.31, 0.15, 0.2), slacksMat);
  hips.add(pelvis);

  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  // Polo shirt torso
  const chestW = isFemale ? 0.32 : 0.38;
  const chestD = isFemale ? 0.2 : 0.23;
  const shirtBody = new THREE.Mesh(new THREE.BoxGeometry(chestW, 0.47, chestD), shirtWhiteMat);
  shirtBody.position.y = 0.26;
  torso.add(shirtBody);

  // Iconic horizontal 7-Eleven orange, green & red chest stripes wrapping shirt
  const chestStripeSpecs = [
    { y: 0.39, h: 0.036, mat: sevenOrangeMat },
    { y: 0.352, h: 0.036, mat: sevenGreenMat },
    { y: 0.315, h: 0.032, mat: sevenRedMat },
  ];
  for (const st of chestStripeSpecs) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(chestW + 0.008, st.h, chestD + 0.008), st.mat);
    band.position.y = st.y;
    torso.add(band);
  }

  // 7-Eleven green collar & front placket
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.1, 0.055, 14), collarMat);
  collar.position.y = 0.5;
  torso.add(collar);
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.012), collarMat);
  placket.position.set(0, 0.42, chestD / 2 + 0.005);
  torso.add(placket);

  // 7-Eleven Green Apron covering lower torso & hips + pocket with red/orange trim
  const apronChest = new THREE.Mesh(
    new THREE.BoxGeometry(chestW * 0.82, 0.24, 0.022),
    sevenGreenMat,
  );
  apronChest.position.set(0, 0.15, chestD / 2 + 0.014);
  torso.add(apronChest);
  const apronSkirt = new THREE.Mesh(
    new THREE.BoxGeometry(chestW * 0.86, 0.22, 0.024),
    sevenGreenMat,
  );
  apronSkirt.position.set(0, -0.05, chestD / 2 + 0.015);
  hips.add(apronSkirt);
  const apronPocketTrim = new THREE.Mesh(
    new THREE.BoxGeometry(chestW * 0.6, 0.022, 0.028),
    sevenOrangeMat,
  );
  apronPocketTrim.position.set(0, 0.1, chestD / 2 + 0.018);
  torso.add(apronPocketTrim);

  // Left chest 7-Eleven emblem patch + right chest employee name badge
  const logoPatch = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.055, 0.012), shirtWhiteMat);
  logoPatch.position.set(-chestW * 0.25, 0.425, chestD / 2 + 0.008);
  const logoNum7 = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.036, 0.015), sevenOrangeMat);
  logoNum7.position.set(-chestW * 0.25, 0.425, chestD / 2 + 0.011);
  const nameBadge = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.032, 0.012), badgeGoldMat);
  nameBadge.position.set(chestW * 0.24, 0.365, chestD / 2 + 0.012);
  torso.add(logoPatch, logoNum7, nameBadge);

  // === HEAD & DETAILED FACE ===
  const head = new THREE.Group();
  head.position.set(0, 0.525, 0);
  torso.add(head);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.048 : 0.058, isFemale ? 0.058 : 0.068, 0.12, 12),
    skinMat,
  );
  neck.position.y = 0.045;
  head.add(neck);

  const headRadius = isFemale ? 0.14 : 0.148;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 20, 16), skinMat);
  cranium.scale.set(isFemale ? 0.92 : 0.96, 1.03, 0.96);
  cranium.position.set(0, 0.205, -0.002);
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(headRadius * 0.78, 16, 12), skinMat);
  jaw.scale.set(isFemale ? 0.9 : 0.98, 0.9, 0.92);
  jaw.position.set(0, 0.142, 0.02);
  head.add(jaw);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.027, 8, 8), skinMat);
    ear.scale.set(0.45, 1.1, 0.7);
    ear.position.set(side * (headRadius - 0.008), 0.185, -0.008);
    head.add(ear);

    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.05, 0.198, headRadius * 0.91);
    eyeGroup.rotation.y = side * 0.12;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), eyeWhiteMat);
    sclera.scale.set(1.16, 0.98, 0.5);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0155, 14), irisMat);
    iris.position.set(0, 0, 0.0135);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.0078, 12), pupilMat);
    pupil.position.set(0, 0, 0.0142);
    eyeGroup.add(pupil);

    const catch1 = new THREE.Mesh(new THREE.CircleGeometry(0.0042, 8), catchMat);
    catch1.position.set(0.0045, 0.0045, 0.0148);
    eyeGroup.add(catch1);

    if (isFemale) {
      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.0065, 0.01), hairMat);
      lash.position.set(0, 0.0175, 0.01);
      lash.rotation.z = side * -0.06;
      eyeGroup.add(lash);
    }

    const brow = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, isFemale ? 0.0068 : 0.01, 0.01),
      hairMat,
    );
    brow.position.set(side * 0.002, 0.036, 0.01);
    brow.rotation.z = side * (isFemale ? -0.09 : -0.04);
    eyeGroup.add(brow);

    head.add(eyeGroup);

    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), blushMat);
    blush.scale.set(1.3, 0.7, 0.3);
    blush.position.set(side * 0.07, 0.158, headRadius * 0.82);
    blush.rotation.y = side * 0.35;
    head.add(blush);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.012 : 0.015, 10, 8), skinShadowMat);
  nose.scale.set(0.95, 0.9, 1.2);
  nose.position.set(0, 0.168, headRadius + 0.003);
  head.add(nose);

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.012), lipMat);
  mouth.position.set(0, 0.128, headRadius * 0.92);
  head.add(mouth);

  // Hairstyle: neat work bun + soft bangs for female, short styled hair + 7-Eleven visor cap for male
  const hairGroup = new THREE.Group();
  head.add(hairGroup);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(headRadius + 0.012, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hairCrown.position.set(0, 0.236, -0.008);
  hairGroup.add(hairCrown);

  if (isFemale) {
    // Neat hair bun at back + side bangs + green hair ribbon
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), hairMat);
    bun.position.set(0, 0.2, -0.155);
    const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 8, 14), sevenGreenMat);
    hairTie.position.set(0, 0.2, -0.128);
    hairGroup.add(bun, hairTie);
    for (const side of [-1, 1]) {
      const bang = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.095, 6), hairMat);
      bang.rotation.x = Math.PI * 0.88;
      bang.rotation.z = side * -0.35;
      bang.position.set(side * 0.055, 0.305, 0.115);
      hairGroup.add(bang);
    }
  } else {
    // Short neat male hair + 7-Eleven green & orange cap with open face view
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.12), hairMat);
    backHair.position.set(0, 0.16, -0.095);
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(headRadius + 0.017, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.44),
      sevenGreenMat,
    );
    capDome.position.set(0, 0.248, -0.004);
    const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.12), sevenOrangeMat);
    capBrim.position.set(0, 0.285, 0.15);
    capBrim.rotation.x = -0.18;
    const capPatch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.036, 0.01), shirtWhiteMat);
    capPatch.position.set(0, 0.31, 0.145);
    hairGroup.add(backHair, capDome, capBrim, capPatch);
  }

  // === ARTICULATED ARMS IN 7-ELEVEN SHORT POLO SLEEVES ===
  const armSpacing = isFemale ? 0.19 : 0.235;
  const makeStaffArm = (side: number, withScanner: boolean) => {
    const arm = new THREE.Group();
    arm.position.set(side * armSpacing, 0.445, 0);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.05, 0.14, 12),
      shirtWhiteMat,
    );
    sleeve.position.y = -0.06;
    const sleeveCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.051, 0.051, 0.022, 12), collarMat);
    sleeveCuff.position.y = -0.125;
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.033, 0.14, 10), skinMat);
    upperArm.position.y = -0.18;
    arm.add(sleeve, sleeveCuff, upperArm);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.245, 0);
    arm.add(forearm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.033, 8, 8), skinMat);
    const lowerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.027, 0.21, 10), skinMat);
    lowerArm.position.y = -0.105;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.029, 8, 8), skinMat);
    hand.position.y = -0.22;
    forearm.add(elbow, lowerArm, hand);

    if (withScanner) {
      // Handheld barcode stock scanner / POS checker in right hand
      const scannerGrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, 0.08, 0.032),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }),
      );
      scannerGrip.position.set(0, -0.23, 0.04);
      const scannerHead = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, 0.035, 0.09),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35 }),
      );
      scannerHead.position.set(0, -0.19, 0.07);
      const scannerLaser = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.012, 0.01),
        new THREE.MeshBasicMaterial({ color: 0xef4444 }),
      );
      scannerLaser.position.set(0, -0.19, 0.118);
      forearm.add(scannerGrip, scannerHead, scannerLaser);
    }

    torso.add(arm);
    return { arm, forearm };
  };

  const leftArmBuilt = makeStaffArm(-1, false);
  const rightArmBuilt = makeStaffArm(1, !isFemale);

  // === LEGS IN DARK NAVY SLACKS & WORK SNEAKERS ===
  const makeStaffLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.09, -0.05, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.4, 12), slacksMat);
    thigh.position.y = -0.2;
    leg.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.4, 0);
    leg.add(shin);
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.046, 0.37, 12), slacksMat);
    calf.position.y = -0.185;
    shin.add(calf);

    const foot = new THREE.Group();
    foot.position.set(0, -0.38, 0);
    shin.add(foot);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.07, 0.21), shoeMat);
    shoe.position.set(0, -0.025, 0.035);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.22), soleMat);
    sole.position.set(0, -0.068, 0.038);
    foot.add(shoe, sole);

    hips.add(leg);
    return { leg, shin, foot };
  };

  const leftLegBuilt = makeStaffLeg(-1);
  const rightLegBuilt = makeStaffLeg(1);

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj !== contactShadow) {
      obj.castShadow = false;
      obj.receiveShadow = true;
    }
  });

  const plateTex = createNameplateTexture(
    isFemale ? 'พนักงานเซเว่น (หญิง)' : 'พนักงานเซเว่น (ชาย)',
    isFemale ? '#16a34a' : '#f97316',
  );
  const spMat = new THREE.SpriteMaterial({ map: plateTex.tex, transparent: true, depthTest: true });
  const nameSprite = new THREE.Sprite(spMat);
  nameSprite.scale.set(1.45, 0.36, 1);
  nameSprite.position.set(0, 2.24, 0);
  root.add(nameSprite);

  const rig: CharacterRig = {
    root,
    hips,
    torso,
    head,
    hairGroup,
    leftArm: leftArmBuilt.arm,
    leftForearm: leftArmBuilt.forearm,
    rightArm: rightArmBuilt.arm,
    rightForearm: rightArmBuilt.forearm,
    leftLeg: leftLegBuilt.leg,
    leftShin: leftLegBuilt.shin,
    leftFoot: leftLegBuilt.foot,
    rightLeg: rightLegBuilt.leg,
    rightShin: rightLegBuilt.shin,
    rightFoot: rightLegBuilt.foot,
    contactShadow,
    nameSprite,
    walkPhase: 0,
    animState: 'idle',
  };

  return rig;
}

export function updateSevenElevenStaffAnimation(
  rig: CharacterRig,
  role: SevenElevenStaffRole,
  storeX: number,
  storeFloorY: number,
  storeZ: number,
  elapsed: number,
  dt: number,
): void {
  const target = computeSevenElevenStaffPose(role, elapsed);
  const stepDt = Math.max(0.001, Math.min(0.25, dt));
  const damp = 10;

  rig.animState = target.task === 'walking' ? 'walk' : 'idle';
  rig.root.position.set(storeX + target.localX, storeFloorY, storeZ + target.localZ);

  // Shortest-angle yaw damping
  let rotDiff = target.rotY - rig.root.rotation.y;
  while (rotDiff > Math.PI) rotDiff -= Math.PI * 2;
  while (rotDiff < -Math.PI) rotDiff += Math.PI * 2;
  rig.root.rotation.y += rotDiff * (1 - Math.exp(-9 * stepDt));

  rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, target.hipsY, damp, stepDt);
  rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, target.torsoPitchX, damp, stepDt);
  rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, target.headPitchX, damp, stepDt);
  rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, target.headYawY, damp, stepDt);

  rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, target.leftArmX, damp, stepDt);
  rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, target.leftArmZ, damp, stepDt);
  rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, target.leftForearmX, damp, stepDt);

  rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, target.rightArmX, damp, stepDt);
  rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, target.rightArmZ, damp, stepDt);
  rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, target.rightForearmX, damp, stepDt);

  rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, target.leftLegX, damp, stepDt);
  rig.leftShin.rotation.x = THREE.MathUtils.damp(rig.leftShin.rotation.x, target.leftShinX, damp, stepDt);
  rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, target.rightLegX, damp, stepDt);
  rig.rightShin.rotation.x = THREE.MathUtils.damp(rig.rightShin.rotation.x, target.rightShinX, damp, stepDt);
}

// ============================================================================
// REALISTIC OFFSHORE JET SKI RIDERS (3 DISTINCT FACES, WATERSPORT OUTFITS,
// THROTTLE-TWISTING, HEAD-SCRATCHING, & PARKED OFFSHORE CONVERSATION)
// ============================================================================

export interface JetSkiRiderPose {
  hipsY: number;
  torsoPitchX: number;
  torsoYawY: number;
  torsoRollZ: number;
  headPitchX: number;
  headYawY: number;
  headRollZ: number;
  mouthOpen: number;
  // Anatomical right side (-X when facing +Z) = throttle hand & scratching hand
  rightArmX: number;
  rightArmY: number;
  rightArmZ: number;
  rightForearmX: number;
  rightForearmZ: number;
  rightHandX: number;
  // Anatomical left side (+X when facing +Z) = left grip / chat gesture hand
  leftArmX: number;
  leftArmY: number;
  leftArmZ: number;
  leftForearmX: number;
  leftForearmZ: number;
  leftHandX: number;
  // Seated leg pose in footwells
  legSpreadZ: number;
  thighPitchX: number;
  shinPitchX: number;
  footPitchX: number;
}

export interface JetSkiRiderRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  lowerLipGroup: THREE.Group;
  hairGroup: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  rightHand: THREE.Group;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  leftHand: THREE.Group;
  leftLeg: THREE.Group;
  leftShin: THREE.Group;
  leftFoot: THREE.Group;
  rightLeg: THREE.Group;
  rightShin: THREE.Group;
  rightFoot: THREE.Group;
  riderIndex: number;
  winterGear?: THREE.Group[];
  skateBlades?: THREE.Group[];
  setWinterMode?: (skating: boolean) => void;
}

export interface JetSkiOrbitLikePose {
  throttleTwist: number;
  bankRoll: number;
  steerAngle: number;
  chatBlend: number;
  scratchBlend: number;
  talkSpeakerIndex: number;
  actionMode: 'cruising' | 'revving' | 'scratching_head' | 'parked_chat';
}

/**
 * Pure articulated pose solver for seated Jet Ski riders:
 * - Grips handlebars & visibly twists right-hand throttle when cruising/revving
 * - Smoothly raises right hand to scratch temple/scalp during periodic scratchBlend windows
 * - Relaxes upright & turns toward partners with talking mouth & expressive hand gestures during parked_chat
 */
export function computeJetSkiRiderPose(
  timeSec: number,
  index: number,
  orbit: JetSkiOrbitLikePose,
): JetSkiRiderPose {
  const safeT = Number.isFinite(timeSec) ? timeSec : 0;
  const safeIdx = ((index % 3) + 3) % 3;
  const chat = Math.max(0, Math.min(1, orbit.chatBlend));
  const scratch = Math.max(0, Math.min(1, orbit.scratchBlend));
  const throttle = Math.max(0, Math.min(1, orbit.throttleTwist));
  const isSpeaker = safeIdx === orbit.talkSpeakerIndex;

  // 1. Torso posture: athletic forward lean when riding -> relaxed upright & turned toward friends when parked
  const cruiseTorsoPitch = 0.24 + throttle * 0.14;
  const chatLookTurn =
    safeIdx === 0
      ? isSpeaker
        ? Math.sin(safeT * 1.1) * 0.18
        : orbit.talkSpeakerIndex === 1
          ? -0.22
          : 0.22
      : safeIdx === 1
        ? isSpeaker
          ? Math.sin(safeT * 1.1 + 1.0) * 0.18
          : orbit.talkSpeakerIndex === 0
            ? 0.22
            : -0.22
        : isSpeaker
          ? Math.sin(safeT * 1.1 + 2.0) * 0.18
          : orbit.talkSpeakerIndex === 0
            ? 0.24
            : -0.24;

  const torsoPitchX =
    cruiseTorsoPitch * (1 - chat) + (0.05 + Math.sin(safeT * 2.1 + safeIdx) * 0.025) * chat;
  const torsoYawY =
    orbit.steerAngle * 0.25 * (1 - chat) + chatLookTurn * 0.55 * chat;
  const torsoRollZ =
    orbit.bankRoll * 0.65 * (1 - chat) + (isSpeaker ? Math.sin(safeT * 1.9) * 0.03 : 0) * chat;

  // 2. Head & talking mouth animation
  const cruiseHeadPitch = -0.14 - throttle * 0.08;
  const chatNod = isSpeaker
    ? Math.sin(safeT * 5.2 + safeIdx) * 0.075
    : Math.sin(safeT * 2.8 + safeIdx * 1.4) * 0.06;
  const headPitchX =
    cruiseHeadPitch * (1 - chat) +
    (-0.04 + chatNod) * chat +
    scratch * 0.12;
  const headYawY =
    (Math.sin(safeT * 0.9 + safeIdx * 1.7) * 0.18 - orbit.steerAngle * 0.35) * (1 - chat) +
    chatLookTurn * 0.9 * chat -
    scratch * 0.16;
  const headRollZ =
    -orbit.bankRoll * 0.38 * (1 - chat) -
    scratch * 0.15 +
    (isSpeaker && chat > 0.5 ? Math.sin(safeT * 2.7) * 0.055 : 0);

  const talkWave =
    chat > 0.5 && isSpeaker && scratch < 0.4
      ? Math.max(0, Math.sin(safeT * 11.2) * 0.55 + Math.sin(safeT * 17.5) * 0.45)
      : 0;
  const mouthOpen = Number((chat * talkWave).toFixed(3));

  // 3. Right Arm (-X side): Base handlebar throttle grip -> Throttle Twist -> Raise to Scratch Head -> Casual Rest
  const revBlip = orbit.actionMode === 'revving' ? Math.sin(safeT * 10.5 + safeIdx) * 0.09 : 0;
  const gripRightArmX = -0.82 - throttle * 0.06;
  const gripRightArmY = -0.04;
  const gripRightArmZ = -0.13;
  const gripRightForearmX = -0.62 + throttle * 0.08;
  const gripRightForearmZ = 0.12;
  const gripRightHandX = -0.52 * throttle + revBlip;

  // Parked casual right hand resting near handlebar / lap
  const parkRightArmX = -0.68 + Math.sin(safeT * 1.7 + safeIdx) * 0.03;
  const parkRightArmY = -0.04;
  const parkRightArmZ = -0.12;
  const parkRightForearmX = -0.74;
  const parkRightForearmZ = 0.12;
  const parkRightHandX = 0.04;

  // Blending grip -> parked right arm
  let rightArmX = gripRightArmX * (1 - chat) + parkRightArmX * chat;
  let rightArmY = gripRightArmY * (1 - chat) + parkRightArmY * chat;
  let rightArmZ = gripRightArmZ * (1 - chat) + parkRightArmZ * chat;
  let rightForearmX = gripRightForearmX * (1 - chat) + parkRightForearmX * chat;
  let rightForearmZ = gripRightForearmZ * (1 - chat) + parkRightForearmZ * chat;
  let rightHandX = gripRightHandX * (1 - chat) + parkRightHandX * chat;

  // Head-scratching override (raises right arm & folds elbow inward so fingers touch right temple/scalp)
  if (scratch > 0.001) {
    const scratchOsc = Math.sin(safeT * 14.5 + safeIdx);
    const scratchArmX = -2.38 + scratchOsc * 0.04;
    const scratchArmY = -0.14;
    const scratchArmZ = -0.08;
    const scratchForearmX = -1.84 + scratchOsc * 0.16;
    const scratchForearmZ = 0.92;
    const scratchHandX = 0.35 + Math.cos(safeT * 14.5 + safeIdx) * 0.24;

    rightArmX = rightArmX * (1 - scratch) + scratchArmX * scratch;
    rightArmY = rightArmY * (1 - scratch) + scratchArmY * scratch;
    rightArmZ = rightArmZ * (1 - scratch) + scratchArmZ * scratch;
    rightForearmX = rightForearmX * (1 - scratch) + scratchForearmX * scratch;
    rightForearmZ = rightForearmZ * (1 - scratch) + scratchForearmZ * scratch;
    rightHandX = rightHandX * (1 - scratch) + scratchHandX * scratch;
  }

  // 4. Left Arm (+X side): Steady left handlebar grip -> Expressive Talking Gestures when parked & speaking
  const gripLeftArmX = -0.82 - throttle * 0.04;
  const gripLeftArmY = 0.04;
  const gripLeftArmZ = 0.13;
  const gripLeftForearmX = -0.62;
  const gripLeftForearmZ = -0.12;
  const gripLeftHandX = 0.02;

  const gestureActive = chat * (isSpeaker ? 1 : 0.25);
  const talkWaveArm = Math.sin(safeT * 4.4 + safeIdx);
  const talkWaveWrist = Math.cos(safeT * 5.6 + safeIdx);
  const chatLeftArmX =
    isSpeaker ? -0.62 + talkWaveArm * 0.18 : -0.54;
  const chatLeftArmY = isSpeaker ? 0.12 + talkWaveWrist * 0.12 : 0.04;
  const chatLeftArmZ = isSpeaker ? 0.24 + Math.sin(safeT * 3.1) * 0.1 : 0.12;
  const chatLeftForearmX = isSpeaker ? -1.16 + talkWaveWrist * 0.24 : -0.84;
  const chatLeftForearmZ = isSpeaker ? -0.24 : -0.12;
  const chatLeftHandX = isSpeaker ? -0.22 + talkWaveArm * 0.28 : 0;

  const leftArmX = gripLeftArmX * (1 - gestureActive) + chatLeftArmX * gestureActive;
  const leftArmY = gripLeftArmY * (1 - gestureActive) + chatLeftArmY * gestureActive;
  const leftArmZ = gripLeftArmZ * (1 - gestureActive) + chatLeftArmZ * gestureActive;
  const leftForearmX = gripLeftForearmX * (1 - gestureActive) + chatLeftForearmX * gestureActive;
  const leftForearmZ = gripLeftForearmZ * (1 - gestureActive) + chatLeftForearmZ * gestureActive;
  const leftHandX = gripLeftHandX * (1 - gestureActive) + chatLeftHandX * gestureActive;

  return {
    hipsY: Number((0.59 - throttle * 0.015 + chat * 0.01).toFixed(4)),
    torsoPitchX: Number(torsoPitchX.toFixed(4)),
    torsoYawY: Number(torsoYawY.toFixed(4)),
    torsoRollZ: Number(torsoRollZ.toFixed(4)),
    headPitchX: Number(headPitchX.toFixed(4)),
    headYawY: Number(headYawY.toFixed(4)),
    headRollZ: Number(headRollZ.toFixed(4)),
    mouthOpen,
    rightArmX: Number(rightArmX.toFixed(4)),
    rightArmY: Number(rightArmY.toFixed(4)),
    rightArmZ: Number(rightArmZ.toFixed(4)),
    rightForearmX: Number(rightForearmX.toFixed(4)),
    rightForearmZ: Number(rightForearmZ.toFixed(4)),
    rightHandX: Number(rightHandX.toFixed(4)),
    leftArmX: Number(leftArmX.toFixed(4)),
    leftArmY: Number(leftArmY.toFixed(4)),
    leftArmZ: Number(leftArmZ.toFixed(4)),
    leftForearmX: Number(leftForearmX.toFixed(4)),
    leftForearmZ: Number(leftForearmZ.toFixed(4)),
    leftHandX: Number(leftHandX.toFixed(4)),
    legSpreadZ: 0.28,
    thighPitchX: -1.24,
    shinPitchX: 1.18,
    footPitchX: -0.06,
  };
}

function createRealisticSkinMap(options: {
  baseRgb: [number, number, number];
  cheekRgb: [number, number, number];
  stubbleStrength: number;
  lipShadowStrength: number;
}): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const [br, bg, bb] = options.baseRgb;

  ctx.fillStyle = `rgb(${br}, ${bg}, ${bb})`;
  ctx.fillRect(0, 0, w, h);

  // Subtle organic micro-pore skin variation (deterministic pseudo-random so textures look natural, never flat plastic)
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  let seed = 1337 + Math.round(br * 7 + bg * 3);
  for (let i = 0; i < d.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) | 0;
    const grain = ((seed >>> 24) / 255 - 0.5) * 9;
    d[i] = Math.max(0, Math.min(255, d[i] + grain));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + grain * 0.85));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + grain * 0.72));
  }
  ctx.putImageData(img, 0, 0);

  // UV layout for SphereGeometry rotated Y = -PI/2 -> front (+Z) sits at u=0.5 (x=256), face center around y=250
  // Soft warm forehead / nose-bridge sunlight highlight (subtle so sun-tanned hue stays rich)
  const tZone = ctx.createRadialGradient(256, 224, 6, 256, 232, 92);
  tZone.addColorStop(0, 'rgba(255, 228, 200, 0.09)');
  tZone.addColorStop(0.55, 'rgba(255, 214, 180, 0.03)');
  tZone.addColorStop(1, 'rgba(255, 214, 180, 0)');
  ctx.fillStyle = tZone;
  ctx.fillRect(150, 130, 212, 200);

  // Warm sun-kissed cheekbone glow & subtle under-cheekbone contour
  const [cr, cg, cb] = options.cheekRgb;
  for (const cx of [206, 306]) {
    const cheek = ctx.createRadialGradient(cx, 266, 4, cx, 266, 44);
    cheek.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, 0.34)`);
    cheek.addColorStop(0.65, `rgba(${cr}, ${cg}, ${cb}, 0.12)`);
    cheek.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
    ctx.fillStyle = cheek;
    ctx.fillRect(cx - 50, 220, 100, 96);
  }

  // Soft orbital eye-socket & brow shadow for realistic eye-depth
  for (const ex of [224, 288]) {
    const orbit = ctx.createRadialGradient(ex, 238, 6, ex, 240, 28);
    orbit.addColorStop(0, 'rgba(110, 62, 42, 0.24)');
    orbit.addColorStop(0.7, 'rgba(110, 62, 42, 0.08)');
    orbit.addColorStop(1, 'rgba(110, 62, 42, 0)');
    ctx.fillStyle = orbit;
    ctx.fillRect(ex - 32, 208, 64, 64);
  }

  // Subtle nasal bridge shadow & philtrum
  const philtrum = ctx.createLinearGradient(256, 282, 256, 314);
  philtrum.addColorStop(0, `rgba(115, 65, 45, ${0.18 * options.lipShadowStrength})`);
  philtrum.addColorStop(1, 'rgba(115, 65, 45, 0)');
  ctx.fillStyle = philtrum;
  ctx.fillRect(248, 282, 16, 32);

  // Under-jaw & temple warm ambient occlusion
  const jawShade = ctx.createLinearGradient(0, 325, 0, 440);
  jawShade.addColorStop(0, 'rgba(85, 44, 28, 0)');
  jawShade.addColorStop(0.65, 'rgba(85, 44, 28, 0.22)');
  jawShade.addColorStop(1, 'rgba(65, 32, 18, 0.36)');
  ctx.fillStyle = jawShade;
  ctx.fillRect(0, 325, w, 115);

  // Subtle natural 5-o'clock beard/stubble stipple for male riders
  if (options.stubbleStrength > 0) {
    ctx.fillStyle = `rgba(28, 22, 20, ${0.26 * options.stubbleStrength})`;
    for (let i = 0; i < 1600; i++) {
      seed = (seed * 1664525 + 1013904223) | 0;
      const rx = ((seed >>> 16) & 0xff) / 255;
      seed = (seed * 1664525 + 1013904223) | 0;
      const ry = ((seed >>> 16) & 0xff) / 255;
      const px = 178 + rx * 156;
      const py = 294 + ry * 96;
      const dx = (px - 256) / 76;
      const dy = (py - 336) / 48;
      if (dx * dx + dy * dy <= 1.0 && !(Math.abs(px - 256) < 22 && Math.abs(py - 314) < 12)) {
        ctx.fillRect(px, py, 1.5, 1.5);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createRealisticIrisTexture(outerHex: string, innerHex: string): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 12, half, half, half);
  grad.addColorStop(0, '#070606');
  grad.addColorStop(0.32, '#090707');
  grad.addColorStop(0.36, innerHex);
  grad.addColorStop(0.76, outerHex);
  grad.addColorStop(0.92, '#130b07');
  grad.addColorStop(1, '#090504');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Fine radial iris collagen fibers
  for (let i = 0; i < 56; i++) {
    const ang = (i / 56) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 224, 178, 0.22)' : 'rgba(28, 14, 8, 0.28)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(half + Math.cos(ang) * 20, half + Math.sin(ang) * 20);
    ctx.lineTo(half + Math.cos(ang) * 56, half + Math.sin(ang) * 56);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createRashGuardTexture(
  primaryHex: string,
  accentHex: string,
  stripeHex: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle lycra / neoprene knit texture
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < 256; y += 4) {
    ctx.fillRect(0, y, 256, 1.5);
  }
  // Sporty dynamic diagonal wave panel + zipper seam
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.moveTo(0, 140);
  ctx.bezierCurveTo(84, 108, 172, 168, 256, 124);
  ctx.lineTo(256, 200);
  ctx.bezierCurveTo(172, 228, 84, 174, 0, 198);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = stripeHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 138);
  ctx.bezierCurveTo(84, 106, 172, 166, 256, 122);
  ctx.stroke();

  // Center zipper & collar stitching detail
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(124, 0, 8, 256);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(124, 0, 8, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBoardshortsTexture(baseHex: string, stripeHex: string, accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp athletic horizontal stripes & weave texture
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 170, 256, 28);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 154, 256, 10);
  ctx.fillRect(0, 204, 256, 8);

  // Fine ripstop weave
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds one of 3 distinct, ultra-detailed realistic offshore Jet Ski riders:
 * - Rider 0: "ต้น" — Sun-tanned male, swept wet hair, sunglasses pushed onto forehead, crimson/black rash guard & orange pro PFD life vest
 * - Rider 1: "เมย์" — Athletic female, high ponytail + scrunchie, navy/aqua zip rash guard & emerald-lime PFD life vest
 * - Rider 2: "บอส" — Sun-bronzed male, backward cap + neat goatee, slate/yellow rash guard & magenta stunt PFD life vest
 */
export function createDetailedJetSkiRider(riderIndex: number): JetSkiRiderRig {
  const safeIdx = ((riderIndex % 3) + 3) % 3;
  const isFemale = safeIdx === 1;
  const root = new THREE.Group();
  root.name = `jetSkiRider_${safeIdx}`;

  // Calibrated sun-tanned skin shading per rider (matched face map <-> neck/arms)
  const skinConfigs = [
    {
      hex: 0xd6946a,
      shadow: 0xb06e48,
      baseRgb: [214, 148, 106] as [number, number, number],
      cheekRgb: [204, 110, 86] as [number, number, number],
      stubble: 0.65,
      lipHex: 0xb0635a,
      irisOuter: '#4a2b18',
      irisInner: '#8a5836',
      hairHex: 0x1a191b,
      hairHiHex: 0x332f32,
    },
    {
      hex: 0xe8ae88,
      shadow: 0xc98964,
      baseRgb: [232, 174, 136] as [number, number, number],
      cheekRgb: [224, 120, 122] as [number, number, number],
      stubble: 0,
      lipHex: 0xd15a72,
      irisOuter: '#3a2214',
      irisInner: '#784829',
      hairHex: 0x1e1614,
      hairHiHex: 0x3e2a24,
    },
    {
      hex: 0xc28058,
      shadow: 0x9c5e3a,
      baseRgb: [194, 128, 88] as [number, number, number],
      cheekRgb: [184, 96, 72] as [number, number, number],
      stubble: 0.85,
      lipHex: 0xa25a52,
      irisOuter: '#2d1c12',
      irisInner: '#684428',
      hairHex: 0x171719,
      hairHiHex: 0x2d2d32,
    },
  ];
  const sc = skinConfigs[safeIdx];

  const skinMap = createRealisticSkinMap({
    baseRgb: sc.baseRgb,
    cheekRgb: sc.cheekRgb,
    stubbleStrength: sc.stubble,
    lipShadowStrength: isFemale ? 0.75 : 1.0,
  });
  const faceSkinMat = new THREE.MeshPhysicalMaterial({
    map: skinMap,
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.16,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color(0xf4b292),
  });
  const bodySkinMat = new THREE.MeshPhysicalMaterial({
    color: sc.hex,
    roughness: 0.54,
    metalness: 0.0,
    sheen: 0.15,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color(0xf4b292),
  });
  const skinShadowMat = new THREE.MeshStandardMaterial({
    color: sc.shadow,
    roughness: 0.64,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: sc.lipHex,
    roughness: isFemale ? 0.3 : 0.46,
  });
  const mouthDarkMat = new THREE.MeshBasicMaterial({ color: 0x2a0e10 });
  const hairMat = new THREE.MeshStandardMaterial({
    color: sc.hairHex,
    roughness: 0.52,
    metalness: 0.05,
  });
  const hairHiMat = new THREE.MeshStandardMaterial({
    color: sc.hairHiHex,
    roughness: 0.46,
    metalness: 0.06,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.14 });
  const irisTex = createRealisticIrisTexture(sc.irisOuter, sc.irisInner);
  const irisMat = new THREE.MeshStandardMaterial({ map: irisTex, roughness: 0.12 });
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    metalness: 0.0,
    transparent: true,
    opacity: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // Watersport clothing materials (distinct outfits with calibrated PBR contrast)
  const outfitConfigs = [
    {
      rashTex: createRashGuardTexture('#111827', '#dc2626', '#f8fafc'),
      sleeveColor: 0x111827,
      sleeveAccent: 0xdc2626,
      vestHex: 0xf97316,
      vestTrimHex: 0x1e293b,
      shortsTex: createBoardshortsTexture('#1e293b', '#ef4444', '#f8fafc'),
      shoeHex: 0x0f172a,
      shoeAccent: 0xf97316,
    },
    {
      rashTex: createRashGuardTexture('#0f172a', '#06b6d4', '#a5f3fc'),
      sleeveColor: 0x0e7490,
      sleeveAccent: 0x22d3ee,
      vestHex: 0x22c55e,
      vestTrimHex: 0x0f172a,
      shortsTex: createBoardshortsTexture('#0f172a', '#06b6d4', '#e0f2fe'),
      shoeHex: 0x164e63,
      shoeAccent: 0x67e8f9,
    },
    {
      rashTex: createRashGuardTexture('#1e293b', '#eab308', '#fef08a'),
      sleeveColor: 0x334155,
      sleeveAccent: 0xfacc15,
      vestHex: 0xec4899,
      vestTrimHex: 0x18181b,
      shortsTex: createBoardshortsTexture('#1d4ed8', '#facc15', '#ffffff'),
      shoeHex: 0x18181b,
      shoeAccent: 0xfacc15,
    },
  ];
  const oc = outfitConfigs[safeIdx];

  const rashMat = new THREE.MeshStandardMaterial({
    map: oc.rashTex,
    roughness: 0.66,
    metalness: 0.04,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: oc.sleeveColor,
    roughness: 0.68,
  });
  const sleeveAccentMat = new THREE.MeshStandardMaterial({
    color: oc.sleeveAccent,
    roughness: 0.56,
  });
  const vestMat = new THREE.MeshStandardMaterial({
    color: oc.vestHex,
    roughness: 0.48,
    metalness: 0.04,
  });
  const vestStrapMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.8,
  });
  const buckleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.28,
    metalness: 0.72,
  });
  const reflectiveMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.65,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    map: oc.shortsTex,
    roughness: 0.72,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: oc.shoeHex,
    roughness: 0.55,
  });
  const shoeAccentMat = new THREE.MeshStandardMaterial({
    color: oc.shoeAccent,
    roughness: 0.4,
  });

  // === HIPS (seated on saddle) ===
  const hips = new THREE.Group();
  hips.position.set(0, 0.59, -0.22);
  root.add(hips);

  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.155 : 0.168, isFemale ? 0.168 : 0.172, 0.16, 16),
    shortsMat,
  );
  pelvis.scale.set(1.06, 1, 0.78);
  hips.add(pelvis);

  // === TORSO + RASH GUARD + SEGMENTED PFD LIFE VEST WITH WEBBING & BUCKLES ===
  const torso = new THREE.Group();
  torso.position.set(0, 0.06, 0);
  hips.add(torso);

  const chestW = isFemale ? 0.172 : 0.195;
  const waistW = isFemale ? 0.145 : 0.168;
  const chestCore = new THREE.Mesh(
    new THREE.CylinderGeometry(chestW, waistW, 0.44, 18),
    rashMat,
  );
  chestCore.scale.set(1.06, 1, 0.68);
  chestCore.position.y = 0.22;
  torso.add(chestCore);

  // High neoprene rash-guard collar
  const neckCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.088, 0.055, 16),
    sleeveAccentMat,
  );
  neckCollar.position.set(0, 0.44, 0.005);
  torso.add(neckCollar);

  // Sculpted Coast-Guard Style PFD Life Vest (front foam panels, back panel, shoulder straps + reflective strips)
  const frontChestWidth = isFemale ? 0.14 : 0.158;
  for (const side of [-1, 1]) {
    const frontPanel = new THREE.Mesh(
      new THREE.BoxGeometry(frontChestWidth, 0.34, 0.065),
      vestMat,
    );
    frontPanel.position.set(side * (isFemale ? 0.088 : 0.098), 0.225, 0.125);
    frontPanel.rotation.y = side * -0.14;
    torso.add(frontPanel);

    const shoulderStrap = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.036, 0.24),
      vestMat,
    );
    shoulderStrap.position.set(side * 0.115, 0.422, 0.005);
    torso.add(shoulderStrap);

    const refStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.054, 0.012, 0.07),
      reflectiveMat,
    );
    refStrip.position.set(side * 0.115, 0.436, 0.065);
    torso.add(refStrip);
  }
  const backPanel = new THREE.Mesh(
    new THREE.BoxGeometry(isFemale ? 0.29 : 0.33, 0.35, 0.065),
    vestMat,
  );
  backPanel.position.set(0, 0.225, -0.118);
  torso.add(backPanel);

  // Center vest zipper + 3 horizontal black webbing belts + quick-release buckles
  const vestZip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.33, 0.02), vestStrapMat);
  vestZip.position.set(0, 0.225, 0.152);
  torso.add(vestZip);

  for (const by of [0.115, 0.205, 0.295]) {
    const beltBand = new THREE.Mesh(
      new THREE.BoxGeometry(isFemale ? 0.365 : 0.405, 0.024, 0.305),
      vestStrapMat,
    );
    beltBand.position.set(0, by, 0.004);
    torso.add(beltBand);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.032, 0.024), buckleMat);
    buckle.position.set(0, by, 0.16);
    torso.add(buckle);
  }

  // === NECK & HIGH-DETAIL REALISTIC SCULPTED HEAD / FACE ===
  const head = new THREE.Group();
  head.position.set(0, 0.465, 0.006);
  torso.add(head);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.048 : 0.058, isFemale ? 0.058 : 0.068, 0.115, 18),
    bodySkinMat,
  );
  neck.position.y = 0.045;
  head.add(neck);

  // Textured UV-aligned cranium (rotation.y = -PI/2 puts u=0.5 front face straight along +Z!)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.144, 30, 24), faceSkinMat);
  cranium.scale.set(isFemale ? 0.85 : 0.88, 1.08, 0.98);
  cranium.rotation.y = -Math.PI * 0.5;
  cranium.position.set(0, 0.212, -0.002);
  head.add(cranium);

  // Sculpted cheekbones & seamless lower-face fullness
  const lowerFace = new THREE.Mesh(new THREE.SphereGeometry(0.116, 24, 18), faceSkinMat);
  lowerFace.scale.set(isFemale ? 0.83 : 0.86, 0.94, 0.95);
  lowerFace.rotation.y = -Math.PI * 0.5;
  lowerFace.position.set(0, 0.16, 0.02);
  head.add(lowerFace);

  // Tapered cohesive jawline & soft natural chin (no protruding ball crease)
  const jaw = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.084 : 0.09, isFemale ? 0.052 : 0.058, 0.095, 20),
    faceSkinMat,
  );
  jaw.scale.set(0.92, 1.0, 1.08);
  jaw.rotation.y = -Math.PI * 0.5;
  jaw.position.set(0, 0.122, 0.032);
  head.add(jaw);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.034 : 0.037, 16, 14), bodySkinMat);
  chin.scale.set(1.12, 0.7, 0.92);
  chin.position.set(0, 0.098, 0.072);
  head.add(chin);

  // Sculpted Ears (helix + concha)
  for (const side of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * (isFemale ? 0.122 : 0.127), 0.194, -0.004);
    earGroup.rotation.y = side * -0.18;

    const outerEar = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), bodySkinMat);
    outerEar.scale.set(0.45, 1.18, 0.72);
    earGroup.add(outerEar);

    const concha = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), skinShadowMat);
    concha.scale.set(0.42, 0.86, 0.6);
    concha.position.set(side * 0.005, 0, 0.004);
    earGroup.add(concha);

    if (isFemale) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0025, 8, 14), reflectiveMat);
      hoop.rotation.y = Math.PI / 2;
      hoop.position.set(side * 0.006, -0.025, 0.004);
      earGroup.add(hoop);
    }
    head.add(earGroup);
  }

  // Lifelike Multi-Layered Eyes (sclera + textured radial iris + glossy cornea + natural upper eyelid + brows)
  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.045, 0.205, 0.129);
    eyeGroup.rotation.y = side * 0.14;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0195, 16, 14), eyeWhiteMat);
    sclera.scale.set(1.2, 0.72, 0.45);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0112, 20), irisMat);
    iris.position.set(0, -0.0005, 0.0094);
    eyeGroup.add(iris);

    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.0118, 14, 10), corneaMat);
    cornea.scale.set(1.0, 1.0, 0.32);
    cornea.position.set(0, -0.0005, 0.009);
    eyeGroup.add(cornea);

    const catch1 = new THREE.Mesh(new THREE.CircleGeometry(0.0028, 10), catchlightMat);
    catch1.position.set(0.0034, 0.0032, 0.0132);
    const catch2 = new THREE.Mesh(new THREE.CircleGeometry(0.0014, 8), catchlightMat);
    catch2.position.set(-0.0028, -0.0026, 0.0132);
    eyeGroup.add(catch1, catch2);

    // Subtle skin-toned upper eyelid hood for relaxed natural expression
    const upperEyelid = new THREE.Mesh(
      new THREE.SphereGeometry(0.021, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
      bodySkinMat,
    );
    upperEyelid.scale.set(1.22, 0.74, 0.48);
    upperEyelid.rotation.x = -0.35;
    upperEyelid.position.set(0, 0.001, 0.0004);
    eyeGroup.add(upperEyelid);

    // Upper lash & double eyelid fold
    const upperLash = new THREE.Mesh(
      new THREE.CapsuleGeometry(isFemale ? 0.0028 : 0.0022, 0.032, 4, 8),
      hairMat,
    );
    upperLash.rotation.z = Math.PI / 2 + side * -0.06;
    upperLash.position.set(0, 0.0098, 0.0092);
    eyeGroup.add(upperLash);

    const lidCrease = new THREE.Mesh(new THREE.CapsuleGeometry(0.0013, 0.028, 4, 6), skinShadowMat);
    lidCrease.rotation.z = Math.PI / 2 + side * -0.04;
    lidCrease.position.set(0, 0.0168, 0.0082);
    eyeGroup.add(lidCrease);

    // Tapered natural eyebrow arch
    const browInner = new THREE.Mesh(
      new THREE.CapsuleGeometry(isFemale ? 0.0034 : 0.0044, 0.022, 4, 8),
      hairMat,
    );
    browInner.rotation.z = Math.PI / 2 + side * (isFemale ? -0.1 : -0.06);
    browInner.position.set(side * -0.008, 0.0285, 0.0095);
    const browOuter = new THREE.Mesh(
      new THREE.CapsuleGeometry(isFemale ? 0.0026 : 0.0034, 0.018, 4, 8),
      hairMat,
    );
    browOuter.rotation.z = Math.PI / 2 + side * (isFemale ? 0.16 : 0.12);
    browOuter.position.set(side * 0.014, 0.0305, 0.0072);
    eyeGroup.add(browInner, browOuter);

    head.add(eyeGroup);
  }

  // Sculpted 3D Nose (bridge + tip + alar wings + nostrils)
  const noseBridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.007, 0.0104, 0.045, 12),
    bodySkinMat,
  );
  noseBridge.position.set(0, 0.19, 0.143);
  noseBridge.rotation.x = -0.24;
  head.add(noseBridge);

  const noseTip = new THREE.Mesh(
    new THREE.SphereGeometry(isFemale ? 0.0118 : 0.0135, 14, 12),
    bodySkinMat,
  );
  noseTip.scale.set(1.02, 0.84, 1.06);
  noseTip.position.set(0, 0.171, 0.153);
  head.add(noseTip);

  for (const side of [-1, 1]) {
    const alar = new THREE.Mesh(new THREE.SphereGeometry(0.0078, 10, 8), bodySkinMat);
    alar.position.set(side * 0.0092, 0.168, 0.146);
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 8), skinShadowMat);
    nostril.position.set(side * 0.0078, 0.164, 0.147);
    head.add(alar, nostril);
  }

  // Sculpted Upper Lip (Cupid's bow) + Animated Lower Lip Group proud of lowerFace
  for (const side of [-1, 1]) {
    const cupidsBow = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.018, 4, 8), lipMat);
    cupidsBow.rotation.z = Math.PI / 2 + side * 0.14;
    cupidsBow.position.set(side * 0.009, 0.136, 0.138);
    head.add(cupidsBow);
  }

  const mouthInner = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.013, 0.012), mouthDarkMat);
  mouthInner.position.set(0, 0.13, 0.134);
  head.add(mouthInner);

  const lowerLipGroup = new THREE.Group();
  lowerLipGroup.position.set(0, 0.128, 0.138);
  const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0045, 0.026, 4, 8), lipMat);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLipGroup.add(lowerLip);
  head.add(lowerLipGroup);

  // Rider 2 neat sculpted chin goatee & mustache trim
  if (safeIdx === 2) {
    const goatee = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), hairMat);
    goatee.scale.set(0.95, 0.65, 0.35);
    goatee.position.set(0, 0.104, 0.106);
    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.0032, 0.032, 4, 8), hairMat);
    stache.rotation.z = Math.PI / 2;
    stache.position.set(0, 0.144, 0.138);
    head.add(goatee, stache);
  }

  // === DISTINCT HAIRSTYLES & OPEN-FACE WATERSPORT ACCESSORIES ===
  const hairGroup = new THREE.Group();
  head.add(hairGroup);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.149, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.45),
    hairMat,
  );
  hairCrown.scale.set(0.91, 1.03, 0.99);
  hairCrown.rotation.x = -0.18; // angles hairline cleanly back off the forehead!
  hairCrown.position.set(0, 0.228, -0.012);
  hairGroup.add(hairCrown);

  // Natural tapered sideburns in front of both ears
  for (const side of [-1, 1]) {
    const sideburn = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.048, 5, 8), hairMat);
    sideburn.position.set(side * (isFemale ? 0.114 : 0.12), 0.225, 0.035);
    sideburn.rotation.x = 0.12;
    hairGroup.add(sideburn);
  }

  if (safeIdx === 0) {
    // Rider 0: Textured swept-back wet hair + sporty polarized sunglasses pushed up onto hair/forehead
    for (let i = -3; i <= 3; i++) {
      const wave = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.125, 6, 8), i % 2 === 0 ? hairMat : hairHiMat);
      wave.rotation.x = Math.PI * 0.36;
      wave.rotation.z = i * 0.13;
      wave.position.set(i * 0.027, 0.342, 0.024 - Math.abs(i) * 0.007);
      hairGroup.add(wave);
    }
    const backTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.126, 0.108, 0.12, 18, 1, false, Math.PI * 0.62, Math.PI * 0.76),
      hairMat,
    );
    backTrim.position.set(0, 0.21, -0.016);
    hairGroup.add(backTrim);

    // Sporty polarized sunglasses pushed onto forehead
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f293a, roughness: 0.08, metalness: 0.78 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.55 });
    const shades = new THREE.Group();
    shades.position.set(0, 0.298, 0.124);
    shades.rotation.x = -0.68;
    for (const side of [-1, 1]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.036, 0.012), frameMat);
      frame.position.set(side * 0.036, 0, 0.01);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.029, 0.014), glassMat);
      lens.position.set(side * 0.036, 0, 0.011);
      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.011, 0.125), frameMat);
      temple.position.set(side * 0.068, 0.006, -0.05);
      shades.add(frame, lens, temple);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.009, 0.012), frameMat);
    bridge.position.set(0, 0.007, 0.011);
    shades.add(bridge);
    hairGroup.add(shades);
  } else if (safeIdx === 1) {
    // Rider 1 (Female): High wet athletic ponytail + turquoise scrunchie + face-framing wisps
    const scrunchie = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.012, 8, 16), sleeveAccentMat);
    scrunchie.position.set(0, 0.278, -0.144);
    hairGroup.add(scrunchie);

    const ponyBase = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.26, 12), hairMat);
    ponyBase.rotation.x = Math.PI * 0.82;
    ponyBase.position.set(0, 0.175, -0.193);
    hairGroup.add(ponyBase);

    for (const side of [-1, 1]) {
      const wisp = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.115, 7), hairHiMat);
      wisp.rotation.x = Math.PI * 0.9;
      wisp.rotation.z = side * -0.2;
      wisp.position.set(side * 0.098, 0.232, 0.064);
      hairGroup.add(wisp);
    }
  } else {
    // Rider 2: Backward navy/yellow snapback cap with exposed forehead hairline & back strap
    const capNavyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 });
    const capBrimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.62 });
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.151, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.43),
      capNavyMat,
    );
    capDome.scale.set(0.92, 1.03, 1.0);
    capDome.rotation.x = -0.12;
    capDome.position.set(0, 0.24, -0.012);
    const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.016, 0.115), capBrimMat);
    capBrim.position.set(0, 0.252, -0.156);
    capBrim.rotation.x = 0.18;
    const capBtn = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), capBrimMat);
    capBtn.position.set(0, 0.398, -0.02);
    // Front hair fringe peeking under the backward cap band
    for (let i = -2; i <= 2; i++) {
      const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.036, 4, 6), hairMat);
      tuft.position.set(i * 0.024, 0.292, 0.104 - Math.abs(i) * 0.008);
      tuft.rotation.x = 0.55;
      hairGroup.add(tuft);
    }
    hairGroup.add(capDome, capBrim, capBtn);
  }

  // === ARTICULATED ARMS (-X = Anatomical Right / Throttle Arm, +X = Anatomical Left Arm) ===
  const shoulderX = isFemale ? 0.19 : 0.215;
  const makeRiderArm = (isRightSide: boolean) => {
    const xSign = isRightSide ? -1 : 1;
    const arm = new THREE.Group();
    arm.position.set(xSign * shoulderX, 0.4, 0.01);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), sleeveMat);
    arm.add(shoulderCap);

    // Sleeved upper arm (Rider 1 has long aqua sleeve, Rider 0 short sleeve, Rider 2 sleeveless shoulder trim)
    if (safeIdx === 2) {
      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.041, 0.23, 12), bodySkinMat);
      upperArm.position.y = -0.115;
      arm.add(upperArm);
    } else if (safeIdx === 1) {
      const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.039, 0.23, 12), sleeveMat);
      upperSleeve.position.y = -0.115;
      arm.add(upperSleeve);
    } else {
      const shortSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.13, 12), sleeveMat);
      shortSleeve.position.y = -0.065;
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.049, 0.02, 12), sleeveAccentMat);
      cuff.position.y = -0.132;
      const bicepSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.04, 0.095, 12), bodySkinMat);
      bicepSkin.position.y = -0.185;
      arm.add(shortSleeve, cuff, bicepSkin);
    }

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.235, 0);
    arm.add(forearm);

    const foreMat = safeIdx === 1 ? sleeveMat : bodySkinMat;
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.036 : 0.041, 10, 8), foreMat);
    const lowerArm = new THREE.Mesh(
      new THREE.CylinderGeometry(isFemale ? 0.036 : 0.041, isFemale ? 0.029 : 0.034, 0.195, 12),
      foreMat,
    );
    lowerArm.position.y = -0.098;
    forearm.add(elbow, lowerArm);

    // Waterproof sport watch on left wrist
    if (!isRightSide) {
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.036, 0.024, 12), vestStrapMat);
      strap.position.y = -0.175;
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.028), sleeveAccentMat);
      face.position.set(0.028, -0.175, 0);
      forearm.add(strap, face);
    }

    const hand = new THREE.Group();
    hand.position.set(0, -0.205, 0);
    forearm.add(hand);

    const palm = new THREE.Mesh(
      new THREE.BoxGeometry(isFemale ? 0.034 : 0.038, 0.048, 0.048),
      bodySkinMat,
    );
    palm.position.set(0, -0.02, 0.004);
    const fingers = new THREE.Mesh(
      new THREE.BoxGeometry(isFemale ? 0.032 : 0.036, 0.038, 0.044),
      bodySkinMat,
    );
    fingers.position.set(0, -0.052, 0.012);
    fingers.rotation.x = 0.42;
    const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.008, 0.034, 8), bodySkinMat);
    thumb.position.set(xSign * -0.016, -0.024, 0.026);
    thumb.rotation.x = 0.6;
    hand.add(palm, fingers, thumb);

    torso.add(arm);
    return { arm, forearm, hand };
  };

  const rightArmBuilt = makeRiderArm(true); // -X = Rider's Right / Throttle side
  const leftArmBuilt = makeRiderArm(false); // +X = Rider's Left side

  // === SEATED LEGS IN JET SKI FOOTWELLS ===
  const makeRiderLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * (isFemale ? 0.115 : 0.125), -0.02, 0.02);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(isFemale ? 0.068 : 0.075, isFemale ? 0.056 : 0.062, 0.33, 14),
      shortsMat,
    );
    thigh.position.y = -0.165;
    leg.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.33, 0);
    leg.add(shin);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.052 : 0.056, 10, 8), bodySkinMat);
    const calf = new THREE.Mesh(
      new THREE.CylinderGeometry(isFemale ? 0.05 : 0.055, isFemale ? 0.038 : 0.042, 0.26, 14),
      bodySkinMat,
    );
    calf.position.y = -0.13;
    shin.add(knee, calf);

    const foot = new THREE.Group();
    foot.position.set(0, -0.265, 0);
    shin.add(foot);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.058, 0.19), shoeMat);
    shoe.position.set(0, -0.02, 0.04);
    const shoeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.02, 0.155), shoeAccentMat);
    shoeTrim.position.set(0, -0.04, 0.042);
    foot.add(shoe, shoeTrim);

    hips.add(leg);
    return { leg, shin, foot };
  };

  const leftLegBuilt = makeRiderLeg(1);
  const rightLegBuilt = makeRiderLeg(-1);

  // Winter Christmas / Ice-Skating Accessories for Jet Ski Riders (hidden by default unless winter mode active)
  const winterGear: THREE.Group[] = [];
  const skateBlades: THREE.Group[] = [];

  const santaRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72 });
  const furWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
  const greenTrimMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 });
  const skateSteelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.95 });
  const skateBootMat = new THREE.MeshStandardMaterial({ color: safeIdx === 1 ? 0xf8fafc : 0x1e293b, roughness: 0.45 });

  // Santa hat + ear-warming cuff
  const riderHat = new THREE.Group();
  const rHatCuff = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.032, 10, 22), furWhiteMat);
  rHatCuff.rotation.x = Math.PI / 2;
  rHatCuff.position.set(0, 0.305, -0.008);
  const rHatCone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.25, 16), santaRedMat);
  rHatCone.position.set(0, 0.41, -0.03);
  rHatCone.rotation.x = -0.35;
  const rHatPom = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), furWhiteMat);
  rHatPom.position.set(0, 0.51, -0.095);
  riderHat.add(rHatCuff, rHatCone, rHatPom);
  riderHat.visible = false;
  head.add(riderHat);
  winterGear.push(riderHat);

  // Cozy knitted festive scarf around rider neck + torso trim
  const riderScarf = new THREE.Group();
  const rScarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.032, 10, 20), safeIdx === 1 ? greenTrimMat : santaRedMat);
  rScarfRing.rotation.x = Math.PI / 2;
  rScarfRing.position.set(0, 0.445, 0.01);
  const rScarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.02), safeIdx === 1 ? santaRedMat : greenTrimMat);
  rScarfTail.position.set(0.06, 0.33, 0.162);
  rScarfTail.rotation.z = -0.14;
  riderScarf.add(rScarfRing, rScarfTail);
  riderScarf.visible = false;
  torso.add(riderScarf);
  winterGear.push(riderScarf);

  // Ice Skate Boots + Steel Blades attached neatly beneath left & right feet
  for (const footGrp of [leftLegBuilt.foot, rightLegBuilt.foot]) {
    const skateGrp = new THREE.Group();
    const skateCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.06, 0.09, 12), skateBootMat);
    skateCuff.position.set(0, 0.015, 0.01);
    const bladeHolder = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.032, 0.16), furWhiteMat);
    bladeHolder.position.set(0, -0.062, 0.042);
    const steelBlade = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.022, 0.23), skateSteelMat);
    steelBlade.position.set(0, -0.084, 0.048);
    const toePick = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.026, 0.022), skateSteelMat);
    toePick.position.set(0, -0.074, 0.162);
    toePick.rotation.x = -0.45;
    skateGrp.add(skateCuff, bladeHolder, steelBlade, toePick);
    skateGrp.visible = false;
    footGrp.add(skateGrp);
    skateBlades.push(skateGrp);
  }

  const rig: JetSkiRiderRig = {
    root,
    hips,
    torso,
    head,
    lowerLipGroup,
    hairGroup,
    rightArm: rightArmBuilt.arm,
    rightForearm: rightArmBuilt.forearm,
    rightHand: rightArmBuilt.hand,
    leftArm: leftArmBuilt.arm,
    leftForearm: leftArmBuilt.forearm,
    leftHand: leftArmBuilt.hand,
    leftLeg: leftLegBuilt.leg,
    leftShin: leftLegBuilt.shin,
    leftFoot: leftLegBuilt.foot,
    rightLeg: rightLegBuilt.leg,
    rightShin: rightLegBuilt.shin,
    rightFoot: rightLegBuilt.foot,
    riderIndex: safeIdx,
    winterGear,
    skateBlades,
    setWinterMode: (skating: boolean) => {
      for (const wg of winterGear) wg.visible = skating;
      for (const sb of skateBlades) sb.visible = skating;
    },
  };

  updateJetSkiRiderRig(rig, 0, 1, {
    throttleTwist: 0.42,
    bankRoll: 0,
    steerAngle: 0,
    chatBlend: 0,
    scratchBlend: 0,
    talkSpeakerIndex: 0,
    actionMode: 'cruising',
  });
  return rig;
}

export function updateJetSkiRiderRig(
  rig: JetSkiRiderRig,
  elapsed: number,
  dt: number,
  orbitPose: JetSkiOrbitLikePose,
): void {
  const pose = computeJetSkiRiderPose(elapsed, rig.riderIndex, orbitPose);
  const stepDt = Math.max(0.001, Math.min(0.25, dt));
  const d = 11;

  rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, pose.hipsY, d, stepDt);
  rig.hips.position.z = THREE.MathUtils.damp(rig.hips.position.z, -0.22, d, stepDt);
  rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, pose.torsoPitchX, d, stepDt);
  rig.torso.rotation.y = THREE.MathUtils.damp(rig.torso.rotation.y, pose.torsoYawY, d, stepDt);
  rig.torso.rotation.z = THREE.MathUtils.damp(rig.torso.rotation.z, pose.torsoRollZ, d, stepDt);

  rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, pose.headPitchX, d, stepDt);
  rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, pose.headYawY, 9, stepDt);
  rig.head.rotation.z = THREE.MathUtils.damp(rig.head.rotation.z, pose.headRollZ, 9, stepDt);
  rig.lowerLipGroup.position.y = THREE.MathUtils.damp(
    rig.lowerLipGroup.position.y,
    0.128 - pose.mouthOpen * 0.011,
    18,
    stepDt,
  );
  rig.hairGroup.rotation.y = THREE.MathUtils.damp(rig.hairGroup.rotation.y, -pose.headYawY * 0.08, 7, stepDt);

  rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, pose.rightArmX, d, stepDt);
  rig.rightArm.rotation.y = THREE.MathUtils.damp(rig.rightArm.rotation.y, pose.rightArmY, d, stepDt);
  rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, pose.rightArmZ, d, stepDt);
  rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, pose.rightForearmX, d, stepDt);
  rig.rightForearm.rotation.z = THREE.MathUtils.damp(rig.rightForearm.rotation.z, pose.rightForearmZ, d, stepDt);
  rig.rightHand.rotation.x = THREE.MathUtils.damp(rig.rightHand.rotation.x, pose.rightHandX, 16, stepDt);

  rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, pose.leftArmX, d, stepDt);
  rig.leftArm.rotation.y = THREE.MathUtils.damp(rig.leftArm.rotation.y, pose.leftArmY, d, stepDt);
  rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, pose.leftArmZ, d, stepDt);
  rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, pose.leftForearmX, d, stepDt);
  rig.leftForearm.rotation.z = THREE.MathUtils.damp(rig.leftForearm.rotation.z, pose.leftForearmZ, d, stepDt);
  rig.leftHand.rotation.x = THREE.MathUtils.damp(rig.leftHand.rotation.x, pose.leftHandX, 14, stepDt);

  rig.leftLeg.rotation.z = pose.legSpreadZ;
  rig.leftLeg.rotation.x = pose.thighPitchX;
  rig.leftShin.rotation.x = pose.shinPitchX;
  rig.leftFoot.rotation.x = pose.footPitchX;

  rig.rightLeg.rotation.z = -pose.legSpreadZ;
  rig.rightLeg.rotation.x = pose.thighPitchX;
  rig.rightShin.rotation.x = pose.shinPitchX;
  rig.rightFoot.rotation.x = pose.footPitchX;
}

/**
 * Standing ice-skating glide posture for the 3 Jet Ski riders when the sea freezes for Christmas.
 */
export function updateJetSkiRiderSkatingPose(
  rig: JetSkiRiderRig,
  skatePose: IceSkaterPose,
  elapsed: number,
  dt: number,
): void {
  const stepDt = Math.max(0.001, Math.min(0.25, dt));
  const push = Math.sin(skatePose.stridePhase);
  const glideCos = Math.cos(skatePose.stridePhase);
  const d = 10;

  rig.hips.position.z = THREE.MathUtils.damp(rig.hips.position.z, 0, d, stepDt);
  rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, 0.72 + Math.abs(glideCos) * 0.035, d, stepDt);
  rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, 0.16, d, stepDt);
  rig.torso.rotation.y = THREE.MathUtils.damp(rig.torso.rotation.y, push * 0.14, d, stepDt);
  rig.torso.rotation.z = THREE.MathUtils.damp(rig.torso.rotation.z, skatePose.bankRoll * 0.7, d, stepDt);

  rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, -0.06, d, stepDt);
  rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, Math.sin(elapsed * 1.4 + rig.riderIndex) * 0.18, 8, stepDt);
  rig.head.rotation.z = THREE.MathUtils.damp(rig.head.rotation.z, -skatePose.bankRoll * 0.35, 8, stepDt);

  rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -0.25 - skatePose.armSwing, d, stepDt);
  rig.rightArm.rotation.y = THREE.MathUtils.damp(rig.rightArm.rotation.y, -0.1, d, stepDt);
  rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, -0.35, d, stepDt);
  rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, -0.45, d, stepDt);
  rig.rightForearm.rotation.z = THREE.MathUtils.damp(rig.rightForearm.rotation.z, 0, d, stepDt);
  rig.rightHand.rotation.x = 0;

  rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -0.25 + skatePose.armSwing, d, stepDt);
  rig.leftArm.rotation.y = THREE.MathUtils.damp(rig.leftArm.rotation.y, 0.1, d, stepDt);
  rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0.35, d, stepDt);
  rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, -0.45, d, stepDt);
  rig.leftForearm.rotation.z = THREE.MathUtils.damp(rig.leftForearm.rotation.z, 0, d, stepDt);
  rig.leftHand.rotation.x = 0;

  // Alternating ice-skate push strides
  rig.leftLeg.rotation.z = 0.08 + Math.max(0, push) * 0.18;
  rig.leftLeg.rotation.x = -0.22 + push * 0.36;
  rig.leftShin.rotation.x = 0.24 + Math.max(0, -push) * 0.42;
  rig.leftFoot.rotation.x = -0.05;

  rig.rightLeg.rotation.z = -0.08 - Math.max(0, -push) * 0.18;
  rig.rightLeg.rotation.x = -0.22 - push * 0.36;
  rig.rightShin.rotation.x = 0.24 + Math.max(0, push) * 0.42;
  rig.rightFoot.rotation.x = -0.05;
}

// ============================================================================
// VILLAGE WINTER FESTIVAL VILLAGERS (CHILDREN & ADULTS)
// ============================================================================

export interface VillageWinterNpcRig {
  spec: VillageWinterNpcSpec;
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  broomGroup: THREE.Group;
  heldSnowball: THREE.Mesh;
  flyingSnowball: THREE.Mesh;
  pileSnow: THREE.Group;
}

export function createVillageWinterNpc(spec: VillageWinterNpcSpec): VillageWinterNpcRig {
  const root = new THREE.Group();
  root.scale.setScalar(spec.scale);

  const skinMat = new THREE.MeshStandardMaterial({ color: spec.skinHex, roughness: 0.56 });
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.72 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.16 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.14 });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0xc96b6b, roughness: 0.45 });
  const hairMat = new THREE.MeshStandardMaterial({ color: spec.hairHex, roughness: 0.58 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: spec.jacketHex, roughness: 0.65 });
  const furTrimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: spec.scarfHex, roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: spec.pantsHex, roughness: 0.78 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x3b2718, roughness: 0.66 });
  const snowBallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 });
  const strawMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 });

  const hips = new THREE.Group();
  hips.position.y = 0.84;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.165, 0.16, 14), pantsMat);
  pelvis.scale.set(1.04, 1, 0.72);
  hips.add(pelvis);

  const torso = new THREE.Group();
  torso.position.y = 0.06;
  hips.add(torso);

  // Puffy quilted winter jacket + white fleece hem trim
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.19, 0.46, 16), jacketMat);
  coat.scale.set(1.06, 1, 0.74);
  coat.position.y = 0.24;
  torso.add(coat);

  const fleeceHem = new THREE.Mesh(new THREE.CylinderGeometry(0.198, 0.204, 0.06, 16), furTrimMat);
  fleeceHem.scale.set(1.06, 1, 0.75);
  fleeceHem.position.y = 0.04;
  torso.add(fleeceHem);

  // Cozy winter scarf around collar + front tail
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.036, 10, 18), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.set(0, 0.47, 0.01);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.2, 0.022), scarfMat);
  scarfTail.position.set(0.065, 0.36, 0.145);
  scarfTail.rotation.z = -0.1;
  torso.add(scarfRing, scarfTail);

  // Expressive Detailed Head & Face (bigger eyes & rosy winter cheeks for kids/adults)
  const head = new THREE.Group();
  head.position.set(0, 0.51, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.09, 12), skinMat);
  neck.position.y = 0.03;
  head.add(neck);

  const headRadius = spec.isChild ? 0.155 : 0.144;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 22, 18), skinMat);
  cranium.scale.set(0.95, 1.03, 0.98);
  cranium.position.set(0, 0.20, 0);
  head.add(cranium);

  for (const side of [-1, 1]) {
    // Expressive eyes + white catchlight + brows
    const eyeBg = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), eyeWhiteMat);
    eyeBg.scale.set(1.1, 0.88, 0.45);
    eyeBg.position.set(side * 0.052, 0.205, headRadius * 0.88);
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.013, 12), irisMat);
    pupil.position.set(side * 0.052, 0.205, headRadius * 0.88 + 0.011);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.026, 4, 6), hairMat);
    brow.rotation.z = Math.PI / 2 + side * -0.1;
    brow.position.set(side * 0.052, 0.236, headRadius * 0.86);

    // Rosy chilly cheeks
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), cheekMat);
    blush.position.set(side * 0.078, 0.172, headRadius * 0.81);
    blush.rotation.y = side * 0.35;

    // Ears
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), skinMat);
    ear.scale.set(0.5, 1.1, 0.7);
    ear.position.set(side * (headRadius - 0.008), 0.195, 0);
    head.add(eyeBg, pupil, brow, blush, ear);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), skinMat);
  nose.position.set(0, 0.185, headRadius * 0.98);
  const smile = new THREE.Mesh(new THREE.CapsuleGeometry(0.0045, 0.032, 4, 8), lipMat);
  smile.rotation.z = Math.PI / 2;
  smile.position.set(0, 0.145, headRadius * 0.91);
  head.add(nose, smile);

  // Varied Hairstyles & Winter Headwear
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(headRadius + 0.01, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hairMat,
  );
  hairCap.rotation.x = -0.18;
  hairCap.position.set(0, 0.215, -0.008);
  head.add(hairCap);

  if (spec.hairStyle === 'beanie') {
    const beanie = new THREE.Mesh(
      new THREE.SphereGeometry(headRadius + 0.016, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
      jacketMat,
    );
    beanie.position.set(0, 0.235, -0.005);
    const beanieCuff = new THREE.Mesh(new THREE.TorusGeometry(headRadius + 0.008, 0.026, 8, 20), furTrimMat);
    beanieCuff.rotation.x = Math.PI / 2;
    beanieCuff.position.set(0, 0.275, -0.004);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), furTrimMat);
    pom.position.set(0, 0.39, -0.01);
    head.add(beanie, beanieCuff, pom);
  } else if (spec.hairStyle === 'twin_buns') {
    for (const side of [-1, 1]) {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), hairMat);
      bun.position.set(side * 0.13, 0.31, -0.03);
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.008, 8, 12), scarfMat);
      bow.position.set(side * 0.11, 0.295, -0.025);
      head.add(bun, bow);
    }
  } else if (spec.hairStyle === 'earmuffs') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(headRadius + 0.02, 0.012, 8, 18, Math.PI), scarfMat);
    band.position.set(0, 0.21, 0);
    head.add(band);
    for (const side of [-1, 1]) {
      const muff = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), furTrimMat);
      muff.position.set(side * (headRadius + 0.015), 0.195, 0);
      head.add(muff);
    }
  } else if (spec.hairStyle === 'ponytail') {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.22, 10), hairMat);
    tail.rotation.x = Math.PI * 0.84;
    tail.position.set(0, 0.19, -0.17);
    head.add(tail);
  } else if (spec.hairStyle === 'spiky') {
    for (let s = -2; s <= 2; s++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.075, 6), hairMat);
      spike.position.set(s * 0.035, 0.355, 0.03 - Math.abs(s) * 0.01);
      spike.rotation.z = -s * 0.18;
      spike.rotation.x = 0.25;
      head.add(spike);
    }
  } else {
    const backBob = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.14, 16, 1, false, Math.PI * 0.55, Math.PI * 0.9), hairMat);
    backBob.position.set(0, 0.17, -0.01);
    head.add(backBob);
  }

  // Arms & Mittens
  const makeWinterArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.25, 0.41, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.38, 12), jacketMat);
    sleeve.position.y = -0.19;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.04, 12), furTrimMat);
    cuff.position.y = -0.37;
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), scarfMat);
    mitten.position.y = -0.43;
    arm.add(sleeve, cuff, mitten);
    torso.add(arm);
    return arm;
  };
  const leftArm = makeWinterArm(-1);
  const rightArm = makeWinterArm(1);

  // Bamboo Broom attached cleanly to Right Hand (for snow sweeping)
  const broomGroup = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 1.15, 8), woodMat);
  handle.position.y = -0.15;
  const brushHead = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 10), strawMat);
  brushHead.position.y = -0.78;
  broomGroup.add(handle, brushHead);
  broomGroup.position.set(0, -0.42, 0.06);
  broomGroup.rotation.x = 0.55;
  rightArm.add(broomGroup);

  // Held Snowball in Right Hand
  const heldSnowball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), snowBallMat);
  heldSnowball.position.set(0, -0.46, 0.05);
  heldSnowball.visible = false;
  rightArm.add(heldSnowball);

  // Legs & Fur-rimmed Winter Snow Boots
  const makeWinterLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.105, -0.04, 0);
    const pants = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.058, 0.58, 12), pantsMat);
    pants.position.y = -0.29;
    const bootFur = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.055, 12), furTrimMat);
    bootFur.position.y = -0.59;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.12, 0.21), bootMat);
    boot.position.set(0, -0.68, 0.03);
    leg.add(pants, bootFur, boot);
    hips.add(leg);
    return leg;
  };
  const leftLeg = makeWinterLeg(-1);
  const rightLeg = makeWinterLeg(1);

  // World-space Snowball Mound (swept pile) & Flying Snowball (added to scene by worldBuilder)
  const pileSnow = new THREE.Group();
  const moundBase = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), snowBallMat);
  moundBase.scale.set(1.2, 0.55, 1.2);
  moundBase.position.y = 0.1;
  const topBall1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), snowBallMat);
  topBall1.position.set(-0.08, 0.24, 0.06);
  const topBall2 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), snowBallMat);
  topBall2.position.set(0.09, 0.22, -0.04);
  pileSnow.add(moundBase, topBall1, topBall2);

  const flyingSnowball = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), snowBallMat);
  flyingSnowball.visible = false;

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return {
    spec,
    root,
    hips,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    broomGroup,
    heldSnowball,
    flyingSnowball,
    pileSnow,
  };
}

export function updateVillageWinterNpcAnimation(
  rig: VillageWinterNpcRig,
  pose: VillageWinterActivityPose,
): void {
  rig.root.visible = pose.visible;
  rig.root.position.set(pose.x, pose.y, pose.z);
  rig.root.rotation.set(pose.slideTiltX, pose.rotY, pose.dodgeLeanZ);

  rig.hips.position.y = 0.84 + pose.crouchY;
  rig.broomGroup.visible = pose.showBroom;
  rig.heldSnowball.visible = pose.showHeldSnowball;

  rig.pileSnow.visible = true;
  rig.pileSnow.scale.setScalar(pose.sweepPileScale);

  rig.flyingSnowball.visible = pose.snowballFlying;
  if (pose.snowballFlying) {
    rig.flyingSnowball.position.set(pose.snowballX, pose.snowballY, pose.snowballZ);
  }

  if (pose.action === 'sweep') {
    const sw = Math.sin(pose.sweepPhase);
    rig.torso.rotation.x = 0.28;
    rig.torso.rotation.y = sw * 0.22;
    rig.rightArm.rotation.x = -0.58 + sw * 0.42;
    rig.leftArm.rotation.x = -0.45 - sw * 0.32;
    rig.leftLeg.rotation.x = Math.sin(pose.walkCyclePhase) * 0.14;
    rig.rightLeg.rotation.x = -Math.sin(pose.walkCyclePhase) * 0.14;
  } else if (pose.action === 'throw') {
    rig.torso.rotation.x = 0.14 - pose.armThrowBlend * 0.25;
    rig.torso.rotation.y = -0.2 + pose.armThrowBlend * 0.45;
    rig.rightArm.rotation.x = -2.2 + pose.armThrowBlend * 2.5;
    rig.leftArm.rotation.x = -0.4;
    rig.leftLeg.rotation.x = -0.25;
    rig.rightLeg.rotation.x = 0.2;
  } else if (pose.action === 'dodge') {
    rig.torso.rotation.x = 0.26;
    rig.torso.rotation.y = 0.2;
    rig.leftArm.rotation.x = -1.1;
    rig.rightArm.rotation.x = -1.1;
    rig.leftLeg.rotation.x = -0.35;
    rig.rightLeg.rotation.x = 0.25;
  } else if (pose.action === 'slide') {
    rig.torso.rotation.x = 0.18;
    rig.torso.rotation.y = 0;
    rig.leftArm.rotation.x = -0.5;
    rig.leftArm.rotation.z = -0.55;
    rig.rightArm.rotation.x = -0.5;
    rig.rightArm.rotation.z = 0.55;
    rig.leftLeg.rotation.x = -0.25;
    rig.rightLeg.rotation.x = 0.3;
  } else {
    const step = Math.sin(pose.walkCyclePhase) * 0.55;
    rig.torso.rotation.x = 0.08;
    rig.torso.rotation.y = 0;
    rig.leftArm.rotation.x = step * 0.8;
    rig.leftArm.rotation.z = 0;
    rig.rightArm.rotation.x = -step * 0.8;
    rig.rightArm.rotation.z = 0;
    rig.leftLeg.rotation.x = -step;
    rig.rightLeg.rotation.x = step;
  }
}


