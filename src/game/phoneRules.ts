import type {
  AudioMeterSnapshot,
  PhoneCameraFacing,
  PhonePhotoItem,
  PhoneSettings,
  PhoneSide,
  PhoneWallpaperId,
  SpeakerListenZone,
} from './types';

export const ATTACHED_IPHONE_WALLPAPER_URL = '/assets/aistudio/images__31__45ce51e4.jpeg';
export const PHONE_SETTINGS_STORAGE_KEY = 'kfw2_iphone_settings_v1';
export const PHONE_GALLERY_STORAGE_KEY = 'kfw2_iphone_gallery_v1';
export const MAX_PHONE_GALLERY_ITEMS = 18;

export interface PhoneWallpaperPreset {
  id: PhoneWallpaperId;
  labelTh: string;
  labelEn: string;
  imageUrl?: string;
  gradientCss: string;
}

export const PHONE_WALLPAPERS: PhoneWallpaperPreset[] = [
  {
    id: 'attached',
    labelTh: 'iPhone Titanium (ค่าเริ่มต้น)',
    labelEn: 'iPhone Titanium (Default)',
    imageUrl: ATTACHED_IPHONE_WALLPAPER_URL,
    gradientCss: 'linear-gradient(160deg, #0b141a 0%, #163038 55%, #070b0f 100%)',
  },
  {
    id: 'midnight',
    labelTh: 'รัตติกาลสีคราม',
    labelEn: 'Midnight Deep',
    gradientCss: 'linear-gradient(165deg, #050814 0%, #0f1c3d 52%, #070a14 100%)',
  },
  {
    id: 'amber_studio',
    labelTh: 'เครื่องไฟแสงอำพัน',
    labelEn: 'Amber Sound Stage',
    gradientCss: 'linear-gradient(160deg, #1b1106 0%, #522909 48%, #0c0907 100%)',
  },
];

export const DEFAULT_PHONE_SETTINGS: PhoneSettings = {
  side: 'right',
  brightness: 1,
  wallpaperId: 'attached',
  show3dPhoneInHand: true,
  cameraGrid: true,
  shutterSound: true,
  scale: 1,
};

export function sanitizePhoneSettings(raw: unknown): PhoneSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PHONE_SETTINGS };
  const r = raw as Partial<PhoneSettings>;
  const side: PhoneSide = r.side === 'left' ? 'left' : 'right';
  const wallpaperId: PhoneWallpaperId =
    r.wallpaperId === 'midnight' || r.wallpaperId === 'amber_studio' || r.wallpaperId === 'attached'
      ? r.wallpaperId
      : DEFAULT_PHONE_SETTINGS.wallpaperId;
  const brightness =
    typeof r.brightness === 'number' && Number.isFinite(r.brightness)
      ? Math.max(0.45, Math.min(1, r.brightness))
      : DEFAULT_PHONE_SETTINGS.brightness;
  const scale =
    typeof r.scale === 'number' && Number.isFinite(r.scale)
      ? Math.max(0.85, Math.min(1.15, r.scale))
      : DEFAULT_PHONE_SETTINGS.scale;

  return {
    side,
    brightness,
    wallpaperId,
    show3dPhoneInHand: typeof r.show3dPhoneInHand === 'boolean' ? r.show3dPhoneInHand : true,
    cameraGrid: typeof r.cameraGrid === 'boolean' ? r.cameraGrid : true,
    shutterSound: typeof r.shutterSound === 'boolean' ? r.shutterSound : true,
    scale,
  };
}

export function readStoredPhoneSettings(): PhoneSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_PHONE_SETTINGS };
    }
    const raw = window.localStorage.getItem(PHONE_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PHONE_SETTINGS };
    return sanitizePhoneSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PHONE_SETTINGS };
  }
}

export function writeStoredPhoneSettings(settings: PhoneSettings): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(PHONE_SETTINGS_STORAGE_KEY, JSON.stringify(sanitizePhoneSettings(settings)));
  } catch {
    // Ignore storage quota/privacy restrictions
  }
}

export function sanitizePhoneGallery(raw: unknown): PhonePhotoItem[] {
  if (!Array.isArray(raw)) return [];
  const valid: PhonePhotoItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Partial<PhonePhotoItem>;
    if (typeof p.id !== 'string' || !p.id.trim()) continue;
    if (typeof p.dataUrl !== 'string' || !p.dataUrl.startsWith('data:image/')) continue;
    const facing: PhoneCameraFacing = p.facing === 'front' ? 'front' : 'back';
    const takenAt = typeof p.takenAt === 'number' && Number.isFinite(p.takenAt) ? p.takenAt : Date.now();
    valid.push({
      id: p.id,
      dataUrl: p.dataUrl,
      facing,
      takenAt,
      ...(typeof p.splDb === 'number' && Number.isFinite(p.splDb) ? { splDb: Math.round(p.splDb) } : {}),
    });
    if (valid.length >= MAX_PHONE_GALLERY_ITEMS) break;
  }
  return valid;
}

export function readStoredPhoneGallery(): PhonePhotoItem[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(PHONE_GALLERY_STORAGE_KEY);
    if (!raw) return [];
    return sanitizePhoneGallery(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeStoredPhoneGallery(items: PhonePhotoItem[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    let list = sanitizePhoneGallery(items).slice(0, MAX_PHONE_GALLERY_ITEMS);
    // Step down count gracefully if storage quota is tight
    while (list.length > 0) {
      try {
        window.localStorage.setItem(PHONE_GALLERY_STORAGE_KEY, JSON.stringify(list));
        return;
      } catch {
        list = list.slice(0, list.length - 1);
      }
    }
    window.localStorage.setItem(PHONE_GALLERY_STORAGE_KEY, '[]');
  } catch {
    // Ignore storage error
  }
}

export function appendPhonePhoto(existing: PhonePhotoItem[], nextPhoto: PhonePhotoItem): PhonePhotoItem[] {
  const deduped = existing.filter((p) => p.id !== nextPhoto.id);
  return [nextPhoto, ...deduped].slice(0, MAX_PHONE_GALLERY_ITEMS);
}

export function removePhonePhoto(existing: PhonePhotoItem[], photoId: string): PhonePhotoItem[] {
  return existing.filter((p) => p.id !== photoId);
}

/**
 * Resolves which horizontal side ('left' or 'right') the handheld iPhone snaps to
 * after the player drags it with finger or mouse pointer.
 */
export function resolveDraggedPhoneSide(
  pointerX: number,
  viewportWidth: number,
  currentSide: PhoneSide,
): PhoneSide {
  if (!Number.isFinite(pointerX) || !Number.isFinite(viewportWidth) || viewportWidth <= 0) {
    return currentSide;
  }
  const ratio = pointerX / viewportWidth;
  if (ratio < 0.48) return 'left';
  if (ratio > 0.52) return 'right';
  return currentSide;
}

export type DecibelTier = 'quiet' | 'moderate' | 'loud' | 'extreme';

export interface LiveDecibelReadout {
  splDb: number;
  subPct: number;
  midPct: number;
  highPct: number;
  peakPct: number;
  tier: DecibelTier;
}

/**
 * Computes realistic listener-position SPL (dB) measured by the iPhone Decibel Meter app
 * from the active speaker rig's rated SPL, directional distance gain, and real-time audio energy.
 */
export function computeLiveDecibelReadout(input: {
  rigSplDb: number;
  listenGain: number;
  listenZone: SpeakerListenZone;
  meter: AudioMeterSnapshot;
  isPlaying: boolean;
  hasSpeakers: boolean;
}): LiveDecibelReadout {
  const ambientDb = 39.2;
  const sub = Math.max(0, Math.min(1, Number.isFinite(input.meter.sub) ? input.meter.sub : 0));
  const mid = Math.max(0, Math.min(1, Number.isFinite(input.meter.mid) ? input.meter.mid : 0));
  const high = Math.max(0, Math.min(1, Number.isFinite(input.meter.high) ? input.meter.high : 0));
  const peak = Math.max(0, Math.min(1, Number.isFinite(input.meter.peak) ? input.meter.peak : 0));

  if (!input.hasSpeakers || !input.isPlaying || input.listenZone === 'none' || input.listenGain <= 0.005) {
    const idleDb = Number((ambientDb + peak * 2.5).toFixed(1));
    return {
      splDb: idleDb,
      subPct: Math.round(sub * 15),
      midPct: Math.round(mid * 15),
      highPct: Math.round(high * 15),
      peakPct: Math.round(peak * 15),
      tier: 'quiet',
    };
  }

  const rigMax = Math.max(88, Number.isFinite(input.rigSplDb) ? input.rigSplDb : 102);
  const gain = Math.max(0, Math.min(1, input.listenGain));
  // Realistic inverse-square attenuation: full loudness close in front, gentler drop at distance
  const effectiveRigDb = Math.max(ambientDb, rigMax - (1 - gain) * 34);
  const dynamicEnergy = Math.max(0.18, sub * 0.42 + mid * 0.25 + high * 0.13 + peak * 0.35);
  const liveDb = ambientDb + (effectiveRigDb - ambientDb) * (0.58 + 0.42 * Math.min(1, dynamicEnergy));
  const splDb = Number(Math.max(36, Math.min(158, liveDb)).toFixed(1));

  const tier: DecibelTier =
    splDb >= 118 ? 'extreme' : splDb >= 92 ? 'loud' : splDb >= 65 ? 'moderate' : 'quiet';

  const weight = 0.25 + 0.75 * gain;
  return {
    splDb,
    subPct: Math.round(Math.min(100, sub * 100 * weight)),
    midPct: Math.round(Math.min(100, mid * 100 * weight)),
    highPct: Math.round(Math.min(100, high * 100 * weight)),
    peakPct: Math.round(Math.min(100, peak * 100 * weight)),
    tier,
  };
}

export interface PhoneCameraPose {
  eye: [number, number, number];
  lookAt: [number, number, number];
}

/**
 * Pure camera framing solver for the iPhone Camera app:
 * - 'back': aims outward into the 3D scene from the character's raised hand.
 * - 'front': stands ~1.18m in front of the character looking back at their face & raised iPhone hand!
 */
export function computePhoneCameraRigPose(input: {
  playerX: number;
  playerY: number;
  playerZ: number;
  playerRotY: number;
  camPitch: number;
  facing: PhoneCameraFacing;
}): PhoneCameraPose {
  const sinY = Math.sin(input.playerRotY);
  const cosY = Math.cos(input.playerRotY);
  // Character right vector in world XZ when facing (sinY, 0, cosY)
  const rightX = -cosY;
  const rightZ = sinY;
  const px = input.playerX;
  const py = input.playerY;
  const pz = input.playerZ;

  if (input.facing === 'front') {
    const eyeX = px + sinY * 1.18 + rightX * 0.2;
    const eyeY = py + 1.52;
    const eyeZ = pz + cosY * 1.18 + rightZ * 0.2;
    const lookX = px + sinY * 0.08 + rightX * 0.06;
    const lookY = py + 1.38;
    const lookZ = pz + cosY * 0.08 + rightZ * 0.06;
    return {
      eye: [eyeX, eyeY, eyeZ],
      lookAt: [lookX, lookY, lookZ],
    };
  }

  const pitchDrop = Math.max(-4.5, Math.min(4.5, Math.sin(input.camPitch) * 4.5));
  const eyeX = px + sinY * 0.42 + rightX * 0.2;
  const eyeY = py + 1.44;
  const eyeZ = pz + cosY * 0.42 + rightZ * 0.2;
  const lookX = px + sinY * 14 + rightX * 0.2;
  const lookY = py + 1.42 - pitchDrop;
  const lookZ = pz + cosY * 14 + rightZ * 0.2;
  return {
    eye: [eyeX, eyeY, eyeZ],
    lookAt: [lookX, lookY, lookZ],
  };
}
