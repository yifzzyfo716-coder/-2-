import {
  CHARACTER_SLOT_NUMBERS,
  PUBLIC_PARK_LAYOUT,
  STARTING_MONEY,
  createEmptyCharacterSlots,
  getCatalogItem,
  getTotalInventoryCount,
  groundHeightAt,
  sanitizeAmpBands,
  sanitizeCinemaScreenImageUrl,
  sanitizeEqCurveGains,
  sanitizeLedSignMode,
  sanitizeLedSignText,
  sanitizeMixerState,
} from './catalog';
import type {
  BlueprintCableEdge,
  BlueprintSpeakerNode,
  CableConnection,
  CharacterInventorySlotData,
  CharacterSlotNumber,
  CharacterSlotsMap,
  EqCurvePreset,
  GameSettings,
  GraphicsSettings,
  InventoryMap,
  MixerState,
  PlacedSpeaker,
  PlayerStoreEntitlements,
  StartupGraphicsTier,
  WeatherMode,
} from './types';
import { createDefaultStoreEntitlements, sanitizeStoreEntitlements } from './shopRules';

export type SaveSlotId = 'auto' | 'slot_1' | 'slot_2' | 'slot_3';

export interface PlayerTransformSave {
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export interface GameSaveData {
  version: 1;
  slotId: SaveSlotId;
  label: string;
  savedAt: number;
  money: number;
  inventory: InventoryMap;
  characterSlots?: CharacterSlotsMap;
  speakers: PlacedSpeaker[];
  cables: CableConnection[];
  mixer: MixerState;
  weatherMode: WeatherMode;
  settings: GameSettings;
  playerTransform: PlayerTransformSave;
  entitlements?: PlayerStoreEntitlements;
}

export interface SaveSlotSummary {
  slotId: SaveSlotId;
  label: string;
  savedAt: number;
  money: number;
  speakerCount: number;
  inventoryCount: number;
  cableCount: number;
  weatherMode: WeatherMode;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const SAVE_STORAGE_PREFIX = 'kfw2_save_v1_';

export const MANUAL_SAVE_SLOTS: Array<{ id: Exclude<SaveSlotId, 'auto'>; label: string }> = [
  { id: 'slot_1', label: 'ช่องเซฟที่ 1' },
  { id: 'slot_2', label: 'ช่องเซฟที่ 2' },
  { id: 'slot_3', label: 'ช่องเซฟที่ 3' },
];

const VALID_WEATHER_MODES: ReadonlySet<WeatherMode> = new Set([
  'auto',
  'sunny',
  'overcast',
  'rain',
  'sunset',
  'night',
]);

function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Storage blocked in restricted contexts
  }
  return null;
}

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function sanitizeInventory(raw: unknown): InventoryMap {
  if (!raw || typeof raw !== 'object') return {};
  const result: InventoryMap = {};
  for (const [catalogId, count] of Object.entries(raw as Record<string, unknown>)) {
    if (!getCatalogItem(catalogId)) continue;
    const qty = typeof count === 'number' && Number.isFinite(count) ? Math.floor(count) : 0;
    if (qty > 0) {
      result[catalogId] = Math.min(999, qty);
    }
  }
  return result;
}

function sanitizeSpeakers(raw: unknown): PlacedSpeaker[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: PlacedSpeaker[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Partial<PlacedSpeaker>;
    if (typeof s.id !== 'string' || !s.id.trim() || seen.has(s.id)) continue;
    if (typeof s.catalogId !== 'string' || !getCatalogItem(s.catalogId)) continue;
    const x = clampNumber(s.x, -475, 850, 0);
    const z = clampNumber(s.z, -475, 475, 0);
    const minY = groundHeightAt(x, z);
    const y = clampNumber(s.y, minY, 30, minY);
    const rotY = clampNumber(s.rotY, -Math.PI * 100, Math.PI * 100, 0);
    seen.add(s.id);
    const customScreenImage =
      s.catalogId === 'deco_outdoor_cinema_screen' ? sanitizeCinemaScreenImageUrl(s.customScreenImage) : undefined;
    const customSignText =
      s.catalogId === 'deco_led_marquee_sign' ? sanitizeLedSignText(s.customSignText) : undefined;
    const ledSignMode =
      s.catalogId === 'deco_led_marquee_sign' ? sanitizeLedSignMode(s.ledSignMode) : undefined;
    const ampBands = Array.isArray(s.ampBands) ? sanitizeAmpBands(s.ampBands, s.catalogId) : undefined;
    out.push({
      id: s.id,
      catalogId: s.catalogId,
      ownerId: typeof s.ownerId === 'string' && s.ownerId ? s.ownerId : 'local',
      clientId: typeof s.clientId === 'string' && s.clientId ? s.clientId.slice(0, 48) : undefined,
      x,
      y,
      z,
      rotY,
      scaleX: typeof s.scaleX === 'number' && Number.isFinite(s.scaleX) ? clampNumber(s.scaleX, 0.25, 6, 1) : undefined,
      scaleY: typeof s.scaleY === 'number' && Number.isFinite(s.scaleY) ? clampNumber(s.scaleY, 0.25, 6, 1) : undefined,
      scaleZ: typeof s.scaleZ === 'number' && Number.isFinite(s.scaleZ) ? clampNumber(s.scaleZ, 0.25, 6, 1) : undefined,
      customScreenImage,
      customSignText,
      ledSignMode,
      ...(ampBands !== undefined ? { ampBands } : {}),
    });
  }
  return out;
}

function sanitizeCables(raw: unknown, speakers: PlacedSpeaker[]): CableConnection[] {
  if (!Array.isArray(raw)) return [];
  const validSpeakerIds = new Set(speakers.map((s) => s.id));
  const seenIds = new Set<string>();
  const seenPairs = new Set<string>();
  const out: CableConnection[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Partial<CableConnection>;
    if (typeof c.id !== 'string' || !c.id.trim() || seenIds.has(c.id)) continue;
    if (typeof c.fromId !== 'string' || typeof c.toId !== 'string') continue;
    if (c.fromId === c.toId) continue;
    if (!validSpeakerIds.has(c.fromId) || !validSpeakerIds.has(c.toId)) continue;
    const pairKey = c.fromId < c.toId ? `${c.fromId}|${c.toId}` : `${c.toId}|${c.fromId}`;
    if (seenPairs.has(pairKey)) continue;
    seenIds.add(c.id);
    seenPairs.add(pairKey);
    out.push({
      id: c.id,
      fromId: c.fromId,
      toId: c.toId,
      ownerId: typeof c.ownerId === 'string' && c.ownerId ? c.ownerId : 'local',
    });
  }
  return out;
}

export function sanitizeSettings(raw: unknown, fallback: GameSettings): GameSettings {
  if (!raw || typeof raw !== 'object') return fallback;
  const s = raw as Partial<GameSettings>;
  const g = (s.graphics ?? {}) as Partial<GameSettings['graphics']>;
  const a = (s.audio ?? {}) as Partial<GameSettings['audio']>;
  const c = (s.controls ?? {}) as Partial<GameSettings['controls']>;
  const preset =
    g.preset === 'low' ||
    g.preset === 'medium' ||
    g.preset === 'high' ||
    g.preset === 'ultra' ||
    g.preset === 'max'
      ? g.preset
      : fallback.graphics.preset;

  const rawWorldTimeMode = s.worldTimeMode;
  const worldTimeMode =
    rawWorldTimeMode === 'auto_fictional' || rawWorldTimeMode === 'real_thailand' || rawWorldTimeMode === 'manual'
      ? rawWorldTimeMode
      : fallback.worldTimeMode ?? 'auto_fictional';
  const manualWorldTimeMinutes = clampNumber(
    s.manualWorldTimeMinutes,
    0,
    1439,
    fallback.manualWorldTimeMinutes ?? 600,
  );

  return {
    graphics: {
      preset,
      resolutionScale: clampNumber(g.resolutionScale, 0.5, 1.0, fallback.graphics.resolutionScale),
      shadows: typeof g.shadows === 'boolean' ? g.shadows : fallback.graphics.shadows,
      grassDensity: clampNumber(g.grassDensity, 0.25, 1.0, fallback.graphics.grassDensity),
      sunGlare: typeof g.sunGlare === 'boolean' ? g.sunGlare : fallback.graphics.sunGlare,
      antiLagOptimizer:
        typeof g.antiLagOptimizer === 'boolean' ? g.antiLagOptimizer : fallback.graphics.antiLagOptimizer,
      cameraShakeBlur:
        typeof g.cameraShakeBlur === 'boolean' ? g.cameraShakeBlur : (fallback.graphics.cameraShakeBlur ?? true),
      potatoMode: typeof g.potatoMode === 'boolean' ? g.potatoMode : (fallback.graphics.potatoMode ?? false),
    },
    audio: {
      masterVolume: clampNumber(a.masterVolume, 0, 1, fallback.audio.masterVolume),
      bgmVolume: clampNumber(a.bgmVolume, 0, 1, fallback.audio.bgmVolume),
      rigVolume: clampNumber(a.rigVolume, 0, 1, fallback.audio.rigVolume),
      voiceVolume: clampNumber(a.voiceVolume, 0, 1, fallback.audio.voiceVolume),
      muted: typeof a.muted === 'boolean' ? a.muted : fallback.audio.muted,
      vehicleMuted: typeof a.vehicleMuted === 'boolean' ? a.vehicleMuted : (fallback.audio.vehicleMuted ?? false),
    },
    controls: {
      mouseSensitivity: clampNumber(c.mouseSensitivity, 0.3, 2.0, fallback.controls.mouseSensitivity),
      invertY: typeof c.invertY === 'boolean' ? c.invertY : fallback.controls.invertY,
      keyForward: typeof c.keyForward === 'string' && c.keyForward ? c.keyForward : fallback.controls.keyForward,
      keyBackward: typeof c.keyBackward === 'string' && c.keyBackward ? c.keyBackward : fallback.controls.keyBackward,
      keyLeft: typeof c.keyLeft === 'string' && c.keyLeft ? c.keyLeft : fallback.controls.keyLeft,
      keyRight: typeof c.keyRight === 'string' && c.keyRight ? c.keyRight : fallback.controls.keyRight,
      keyJump: typeof c.keyJump === 'string' && c.keyJump ? c.keyJump : fallback.controls.keyJump,
      keySprint: typeof c.keySprint === 'string' && c.keySprint ? c.keySprint : fallback.controls.keySprint,
      keyVoice: typeof c.keyVoice === 'string' && c.keyVoice ? c.keyVoice : fallback.controls.keyVoice,
      touchControlsMode:
        c.touchControlsMode === 'auto' || c.touchControlsMode === 'always' || c.touchControlsMode === 'off'
          ? c.touchControlsMode
          : (fallback.controls.touchControlsMode ?? 'auto'),
      mobileWalkControlStyle:
        c.mobileWalkControlStyle === 'joystick' || c.mobileWalkControlStyle === 'dpad'
          ? c.mobileWalkControlStyle
          : (fallback.controls.mobileWalkControlStyle ?? 'joystick'),
    },
    worldTimeMode,
    manualWorldTimeMinutes,
  };
}

function sanitizePlayerTransform(raw: unknown): PlayerTransformSave {
  if (!raw || typeof raw !== 'object') {
    return {
      x: PUBLIC_PARK_LAYOUT.spawnX,
      y: 0,
      z: PUBLIC_PARK_LAYOUT.spawnZ,
      rotY: PUBLIC_PARK_LAYOUT.spawnRotY,
    };
  }
  const p = raw as Partial<PlayerTransformSave>;
  const x = clampNumber(p.x, -475, 850, PUBLIC_PARK_LAYOUT.spawnX);
  const z = clampNumber(p.z, -475, 475, PUBLIC_PARK_LAYOUT.spawnZ);
  const floorY = groundHeightAt(x, z);
  const y = clampNumber(p.y, floorY, floorY + 20, floorY);
  const rotY = clampNumber(p.rotY, -Math.PI * 100, Math.PI * 100, PUBLIC_PARK_LAYOUT.spawnRotY);
  return { x, y, z, rotY };
}

export function getSlotLabel(slotId: SaveSlotId): string {
  if (slotId === 'auto') return 'เซฟอัตโนมัติ (Auto-Save)';
  return MANUAL_SAVE_SLOTS.find((s) => s.id === slotId)?.label ?? slotId;
}

function sanitizeCharacterSlots(raw: unknown): CharacterSlotsMap {
  const empty = createEmptyCharacterSlots();
  if (!raw || typeof raw !== 'object') return empty;
  const src = raw as Record<string, unknown>;

  for (const slotNum of CHARACTER_SLOT_NUMBERS) {
    const entry = src[String(slotNum)] ?? src[slotNum];
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Partial<CharacterInventorySlotData>;
    if (!Array.isArray(item.nodes) || item.nodes.length === 0) continue;

    const cleanNodes: BlueprintSpeakerNode[] = [];
    let totalWatts = 0;
    let totalPrice = 0;
    for (const rawNode of item.nodes.slice(0, 64)) {
      if (!rawNode || typeof rawNode !== 'object') continue;
      const n = rawNode as Partial<BlueprintSpeakerNode>;
      if (typeof n.catalogId !== 'string') continue;
      const cat = getCatalogItem(n.catalogId);
      if (!cat) continue;
      if (cat.category !== 'amp') totalWatts += cat.wattage;
      totalPrice += cat.price;
      cleanNodes.push({
        catalogId: n.catalogId,
        dx: clampNumber(n.dx, -40, 40, 0),
        dy: clampNumber(n.dy, 0, 20, 0),
        dz: clampNumber(n.dz, -40, 40, 0),
        dRotY: clampNumber(n.dRotY, -Math.PI * 100, Math.PI * 100, 0),
        ...(cat.stretchable && typeof n.scaleX === 'number' ? { scaleX: clampNumber(n.scaleX, 0.25, 6, 1) } : {}),
        ...(cat.stretchable && typeof n.scaleY === 'number' ? { scaleY: clampNumber(n.scaleY, 0.25, 6, 1) } : {}),
        ...(cat.stretchable && typeof n.scaleZ === 'number' ? { scaleZ: clampNumber(n.scaleZ, 0.25, 6, 1) } : {}),
        ...(typeof n.customScreenImage === 'string' && n.customScreenImage ? { customScreenImage: n.customScreenImage } : {}),
        ...(typeof n.customSignText === 'string' && n.customSignText ? { customSignText: n.customSignText } : {}),
        ...(n.ledSignMode === 'rainbow_scroll' || n.ledSignMode === 'border_blink' || n.ledSignMode === 'rainbow_blink'
          ? { ledSignMode: n.ledSignMode }
          : {}),
        ...(Array.isArray(n.ampBands) ? { ampBands: sanitizeAmpBands(n.ampBands, n.catalogId) } : {}),
      });
    }
    if (cleanNodes.length === 0) continue;

    const cleanCables: BlueprintCableEdge[] = [];
    if (Array.isArray(item.cables)) {
      for (const rawEdge of item.cables.slice(0, 128)) {
        if (!rawEdge || typeof rawEdge !== 'object') continue;
        const e = rawEdge as Partial<BlueprintCableEdge>;
        if (
          typeof e.fromIndex === 'number' &&
          typeof e.toIndex === 'number' &&
          e.fromIndex >= 0 &&
          e.fromIndex < cleanNodes.length &&
          e.toIndex >= 0 &&
          e.toIndex < cleanNodes.length &&
          e.fromIndex !== e.toIndex
        ) {
          cleanCables.push({ fromIndex: Math.floor(e.fromIndex), toIndex: Math.floor(e.toIndex) });
        }
      }
    }

    empty[slotNum] = {
      slot: slotNum as CharacterSlotNumber,
      title:
        typeof item.title === 'string' && item.title.trim()
          ? item.title.trim().slice(0, 60)
          : `ชุดลำโพงช่องที่ ${slotNum} (${cleanNodes.length} ตู้)`,
      savedAt:
        typeof item.savedAt === 'number' && Number.isFinite(item.savedAt) && item.savedAt > 0
          ? item.savedAt
          : Date.now(),
      totalWatts,
      totalPrice,
      nodes: cleanNodes,
      cables: cleanCables,
    };
  }
  return empty;
}

export function buildSavePayload(params: {
  slotId: SaveSlotId;
  money: number;
  inventory: InventoryMap;
  characterSlots?: CharacterSlotsMap;
  speakers: PlacedSpeaker[];
  cables: CableConnection[];
  mixer: MixerState;
  weatherMode: WeatherMode;
  settings: GameSettings;
  playerTransform: PlayerTransformSave;
  entitlements?: PlayerStoreEntitlements;
  now?: number;
}): GameSaveData {
  // Never persist temporary uploaded blob custom track IDs or active playback flag on reopen
  const cleanEntitlements = sanitizeStoreEntitlements(params.entitlements);
  const safeMixer = sanitizeMixerState({
    ...params.mixer,
    customBassBoostUnlocked: Boolean(params.mixer.customBassBoostUnlocked || cleanEntitlements.bassBoostUnlocked),
    trackId: params.mixer.trackId === 'custom' ? 'macarena_sound_check' : params.mixer.trackId,
    customTrackName: undefined,
    isPlaying: false,
  });

  return {
    version: 1,
    slotId: params.slotId,
    label: getSlotLabel(params.slotId),
    savedAt: params.now ?? Date.now(),
    money: Math.max(0, Math.round(params.money)),
    inventory: sanitizeInventory(params.inventory),
    characterSlots: sanitizeCharacterSlots(params.characterSlots),
    speakers: sanitizeSpeakers(params.speakers),
    cables: sanitizeCables(params.cables, params.speakers),
    mixer: safeMixer,
    weatherMode: VALID_WEATHER_MODES.has(params.weatherMode) ? params.weatherMode : 'auto',
    settings: params.settings,
    playerTransform: sanitizePlayerTransform(params.playerTransform),
    entitlements: cleanEntitlements,
  };
}

export function parseSavePayload(
  rawJson: string | null,
  expectedSlotId: SaveSlotId,
  fallbackMixer: MixerState,
  fallbackSettings: GameSettings,
): GameSaveData | null {
  if (!rawJson) return null;
  try {
    const parsed = JSON.parse(rawJson) as Partial<GameSaveData>;
    if (!parsed || typeof parsed !== 'object') return null;

    const speakers = sanitizeSpeakers(parsed.speakers);
    const cables = sanitizeCables(parsed.cables, speakers);
    const inventory = sanitizeInventory(parsed.inventory);
    const characterSlots = sanitizeCharacterSlots(parsed.characterSlots);
    const money = clampNumber(parsed.money, 0, 10_000_000, STARTING_MONEY);
    const savedAt =
      typeof parsed.savedAt === 'number' && Number.isFinite(parsed.savedAt) && parsed.savedAt > 0
        ? parsed.savedAt
        : Date.now();
    const weatherMode: WeatherMode =
      typeof parsed.weatherMode === 'string' && VALID_WEATHER_MODES.has(parsed.weatherMode as WeatherMode)
        ? (parsed.weatherMode as WeatherMode)
        : 'auto';

    const entitlements = sanitizeStoreEntitlements(parsed.entitlements);
    const mixerRaw = (parsed.mixer ?? fallbackMixer) as Partial<MixerState>;
    const mixer = sanitizeMixerState({
      ...fallbackMixer,
      ...mixerRaw,
      customBassBoostUnlocked: Boolean(mixerRaw.customBassBoostUnlocked || entitlements.bassBoostUnlocked),
      trackId:
        typeof mixerRaw.trackId === 'string' && mixerRaw.trackId && mixerRaw.trackId !== 'custom'
          ? mixerRaw.trackId
          : fallbackMixer.trackId,
      customTrackName: undefined,
      isPlaying: false,
    });

    const settings = sanitizeSettings(parsed.settings, fallbackSettings);
    const playerTransform = sanitizePlayerTransform(parsed.playerTransform);

    return {
      version: 1,
      slotId: expectedSlotId,
      label: typeof parsed.label === 'string' && parsed.label ? parsed.label : getSlotLabel(expectedSlotId),
      savedAt,
      money,
      inventory,
      characterSlots,
      speakers,
      cables,
      mixer,
      weatherMode,
      settings,
      playerTransform,
      entitlements,
    };
  } catch {
    return null;
  }
}

export function writeSaveSlot(
  slotId: SaveSlotId,
  payload: GameSaveData,
  storage: StorageLike | null = getBrowserStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(`${SAVE_STORAGE_PREFIX}${slotId}`, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function readSaveSlot(
  slotId: SaveSlotId,
  fallbackMixer: MixerState,
  fallbackSettings: GameSettings,
  storage: StorageLike | null = getBrowserStorage(),
): GameSaveData | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(`${SAVE_STORAGE_PREFIX}${slotId}`);
    return parseSavePayload(raw, slotId, fallbackMixer, fallbackSettings);
  } catch {
    return null;
  }
}

export function deleteSaveSlot(
  slotId: SaveSlotId,
  storage: StorageLike | null = getBrowserStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(`${SAVE_STORAGE_PREFIX}${slotId}`);
    return true;
  } catch {
    return false;
  }
}

export function listSaveSlotSummaries(
  fallbackMixer: MixerState,
  fallbackSettings: GameSettings,
  storage: StorageLike | null = getBrowserStorage(),
): Record<SaveSlotId, SaveSlotSummary | null> {
  const slots: SaveSlotId[] = ['auto', 'slot_1', 'slot_2', 'slot_3'];
  const result: Record<SaveSlotId, SaveSlotSummary | null> = {
    auto: null,
    slot_1: null,
    slot_2: null,
    slot_3: null,
  };
  for (const id of slots) {
    const data = readSaveSlot(id, fallbackMixer, fallbackSettings, storage);
    if (data) {
      result[id] = {
        slotId: id,
        label: data.label,
        savedAt: data.savedAt,
        money: data.money,
        speakerCount: data.speakers.length,
        inventoryCount: getTotalInventoryCount(data.inventory),
        cableCount: data.cables.length,
        weatherMode: data.weatherMode,
      };
    }
  }
  return result;
}

/**
 * Picks the most recent valid save to auto-load when reopening the site/app.
 * Prefers the newest timestamp across auto-save and manual slots so users
 * always resume from their latest progress automatically.
 */
export function pickLatestSaveForAutoLoad(
  fallbackMixer: MixerState,
  fallbackSettings: GameSettings,
  storage: StorageLike | null = getBrowserStorage(),
): GameSaveData | null {
  const slots: SaveSlotId[] = ['auto', 'slot_1', 'slot_2', 'slot_3'];
  let best: GameSaveData | null = null;
  for (const id of slots) {
    const data = readSaveSlot(id, fallbackMixer, fallbackSettings, storage);
    if (!data) continue;
    if (!best || data.savedAt > best.savedAt) {
      best = data;
    }
  }
  return best;
}

export function formatThaiSaveTimestamp(ts: number): string {
  try {
    return new Intl.DateTimeFormat('th-TH', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleString();
  }
}

/**
 * Filters live room speakers & cables down to ONLY items belonging to the local player
 * before writing browser personal saves (`auto`, `slot_1..3`), preventing other
 * multiplayer players' speakers from leaking into personal save slots.
 */
export function filterOwnedSpeakersAndCablesForPersonalSave(
  speakers: PlacedSpeaker[],
  cables: CableConnection[],
  selfId: string,
  selfClientId?: string,
  onlinePlayerIds?: ReadonlySet<string>,
): { speakers: PlacedSpeaker[]; cables: CableConnection[] } {
  const cleanSelfId = (selfId || '').trim();
  const cleanSelfClientId = (selfClientId || '').trim();
  const ownedSpeakers = speakers.filter((sp) => {
    const spOwner = typeof sp.ownerId === 'string' ? sp.ownerId.trim() : '';
    const spClient = typeof sp.clientId === 'string' ? sp.clientId.trim() : '';

    // Never save a speaker owned by another currently online player
    if (
      onlinePlayerIds &&
      spOwner &&
      spOwner !== 'local' &&
      spOwner !== cleanSelfId &&
      onlinePlayerIds.has(spOwner)
    ) {
      return false;
    }

    // When speaker carries a persistent clientId, it must strictly match our clientId
    if (spClient) {
      return Boolean(cleanSelfClientId) && spClient === cleanSelfClientId;
    }

    // Legacy / offline speaker without clientId: only allow 'local' or exact live selfId match
    if (!spOwner) return false;
    if (spOwner === 'local') return true;
    return Boolean(cleanSelfId) && cleanSelfId !== 'local' && spOwner === cleanSelfId;
  });

  const ownedIds = new Set(ownedSpeakers.map((s) => s.id));
  const ownedCables = cables.filter((cab) => ownedIds.has(cab.fromId) && ownedIds.has(cab.toId));
  return {
    speakers: ownedSpeakers,
    cables: ownedCables,
  };
}

/**
 * Restores a player's saved speakers after page reload or manual slot load,
 * updating ephemeral session `ownerId` + attaching `clientId` ONLY for the player's
 * own items while stripping any leaked foreign `clientId` or foreign `ownerId` speakers.
 */
export function resolveOwnedSavedSpeakers(
  speakers: PlacedSpeaker[],
  selfId: string,
  selfClientId: string,
): PlacedSpeaker[] {
  const cleanSelfId = (selfId || '').trim();
  const cleanSelfClientId = (selfClientId || '').trim();
  const resolvedOwnerId = cleanSelfId || 'local';
  const result: PlacedSpeaker[] = [];
  for (const sp of speakers) {
    const spOwner = typeof sp.ownerId === 'string' ? sp.ownerId.trim() : '';
    const spClient = typeof sp.clientId === 'string' ? sp.clientId.trim() : '';

    if (spClient) {
      if (cleanSelfClientId && spClient !== cleanSelfClientId) {
        // Leaked from another player's session — never claim as our own!
        continue;
      }
    } else {
      // Legacy save entry without clientId: only accept 'local' or matching selfId
      if (!spOwner) continue;
      if (spOwner !== 'local' && (!cleanSelfId || spOwner !== cleanSelfId)) {
        continue;
      }
    }

    result.push({
      ...sp,
      ownerId: resolvedOwnerId,
      clientId: cleanSelfClientId || spClient || undefined,
    });
  }
  return result;
}

export const GRAPHICS_LOCK_STORAGE_KEY = 'kfw2_graphics_locked';
export const GRAPHICS_TIER_STORAGE_KEY = 'kfw2_graphics_tier';

export function buildLockedGraphicsSettings(
  tier: StartupGraphicsTier,
  current?: Partial<GraphicsSettings>,
  isMobileDevice = false,
): GraphicsSettings {
  if (tier === 'low') {
    return {
      preset: 'low',
      resolutionScale: 0.65,
      shadows: false,
      grassDensity: 0.3,
      sunGlare: false,
      antiLagOptimizer: true,
      cameraShakeBlur: current?.cameraShakeBlur ?? true,
      potatoMode: current?.potatoMode ?? false,
    };
  }
  return {
    preset: 'max',
    resolutionScale: isMobileDevice ? 0.9 : 1.0,
    shadows: true,
    grassDensity: isMobileDevice ? 0.75 : 1.0,
    sunGlare: true,
    antiLagOptimizer: isMobileDevice,
    cameraShakeBlur: current?.cameraShakeBlur ?? true,
    potatoMode: current?.potatoMode ?? false,
  };
}

export function applyGraphicsSettingsUpdate(
  current: GraphicsSettings,
  next: GraphicsSettings,
  isLocked: boolean,
): GraphicsSettings {
  if (isLocked) {
    return {
      ...current,
      cameraShakeBlur: next.cameraShakeBlur,
      potatoMode: Boolean(next.potatoMode),
    };
  }
  return next;
}

export function readStoredGraphicsLock(
  storage: StorageLike | null = getBrowserStorage(),
): { locked: boolean; tier: StartupGraphicsTier | null } {
  if (!storage) return { locked: false, tier: null };
  try {
    const locked = storage.getItem(GRAPHICS_LOCK_STORAGE_KEY) === '1';
    const rawTier = storage.getItem(GRAPHICS_TIER_STORAGE_KEY);
    const tier: StartupGraphicsTier | null =
      rawTier === 'low' || rawTier === 'max' ? rawTier : null;
    return { locked: locked && tier !== null, tier };
  } catch {
    return { locked: false, tier: null };
  }
}

export function persistStoredGraphicsLock(
  tier: StartupGraphicsTier,
  storage: StorageLike | null = getBrowserStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(GRAPHICS_LOCK_STORAGE_KEY, '1');
    storage.setItem(GRAPHICS_TIER_STORAGE_KEY, tier);
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

export const EQ_PRESETS_STORAGE_KEY = 'kfw2_eq_curve_presets_v1';
const MAX_SAVED_EQ_PRESETS = 16;

export function readSavedEqCurvePresets(
  storage: StorageLike | null = getBrowserStorage(),
): EqCurvePreset[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(EQ_PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned: EqCurvePreset[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const name = String((entry as { name?: unknown }).name ?? '').trim().slice(0, 24);
      const id = String((entry as { id?: unknown }).id ?? '').trim().slice(0, 64);
      if (!name || !id) continue;
      const gains = sanitizeEqCurveGains((entry as { gains?: unknown }).gains);
      const savedAtRaw = Number((entry as { savedAt?: unknown }).savedAt);
      cleaned.push({
        id,
        name,
        gains,
        isFactory: false,
        savedAt: Number.isFinite(savedAtRaw) && savedAtRaw > 0 ? savedAtRaw : Date.now(),
      });
      if (cleaned.length >= MAX_SAVED_EQ_PRESETS) break;
    }
    return cleaned;
  } catch {
    return [];
  }
}

function writeSavedEqCurvePresets(
  presets: EqCurvePreset[],
  storage: StorageLike | null = getBrowserStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(EQ_PRESETS_STORAGE_KEY, JSON.stringify(presets.slice(0, MAX_SAVED_EQ_PRESETS)));
  } catch {
    // ignore storage quota errors
  }
}

export function saveEqCurvePreset(
  rawName: string,
  gains: readonly number[],
  storage: StorageLike | null = getBrowserStorage(),
  now = Date.now(),
): { ok: boolean; presets: EqCurvePreset[]; saved?: EqCurvePreset; reason?: string } {
  const existing = readSavedEqCurvePresets(storage);
  const cleanName = String(rawName ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 24);
  if (!cleanName) {
    return { ok: false, presets: existing, reason: 'กรุณาตั้งชื่อกราฟ EQ ก่อนบันทึก' };
  }
  const safeGains = sanitizeEqCurveGains(gains);
  const lower = cleanName.toLowerCase();
  const matchIdx = existing.findIndex((p) => p.name.toLowerCase() === lower);
  const saved: EqCurvePreset = {
    id: matchIdx >= 0 ? existing[matchIdx].id : `eq_custom_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    gains: safeGains,
    isFactory: false,
    savedAt: now,
  };
  const filtered = existing.filter((p) => p.id !== saved.id);
  const next = [saved, ...filtered].slice(0, MAX_SAVED_EQ_PRESETS);
  writeSavedEqCurvePresets(next, storage);
  return { ok: true, presets: next, saved };
}

export function deleteEqCurvePreset(
  presetId: string,
  storage: StorageLike | null = getBrowserStorage(),
): EqCurvePreset[] {
  const existing = readSavedEqCurvePresets(storage);
  const next = existing.filter((p) => p.id !== presetId);
  writeSavedEqCurvePresets(next, storage);
  return next;
}

export const STORE_ENTITLEMENTS_STORAGE_KEY = 'kfw2_store_entitlements_v1';

export function readStoredEntitlements(
  storage: StorageLike | null = getBrowserStorage(),
): PlayerStoreEntitlements {
  if (!storage) return createDefaultStoreEntitlements();
  try {
    const raw = storage.getItem(STORE_ENTITLEMENTS_STORAGE_KEY);
    if (!raw) return createDefaultStoreEntitlements();
    return sanitizeStoreEntitlements(JSON.parse(raw));
  } catch {
    return createDefaultStoreEntitlements();
  }
}

export function writeStoredEntitlements(
  entitlements: PlayerStoreEntitlements,
  storage: StorageLike | null = getBrowserStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(STORE_ENTITLEMENTS_STORAGE_KEY, JSON.stringify(sanitizeStoreEntitlements(entitlements)));
  } catch {
    // ignore storage quota errors
  }
}

