import {
  readStoredPhoneGallery,
  readStoredPhoneSettings,
} from './phoneRules';
import {
  listSaveSlotSummaries,
  persistStoredGraphicsLock,
  pickLatestSaveForAutoLoad,
  readSaveSlot,
  readSavedEqCurvePresets,
  readStoredEntitlements,
  readStoredGraphicsLock,
  type GameSaveData,
  type SaveSlotId,
  type SaveSlotSummary,
  type StorageLike,
} from './saveSystem';
import type {
  EqCurvePreset,
  GameSettings,
  LanguageCode,
  MixerState,
  PhonePhotoItem,
  PhoneSettings,
  PlayerStoreEntitlements,
  StartupGraphicsTier,
} from './types';

export const COOKIE_MANIFEST_URL = '/kfw2-cookie-manifest.json';
export const DEFAULT_DATA_COOKIE_NAME = 'kfw2_data_cookie_v1';
export const MAX_COOKIE_BYTES = 3072;
export const DEFAULT_COOKIE_MAX_AGE_SEC = 31536000;

export interface CookieManifestSpec {
  schema: 1;
  cookieName: string;
  maxCookieBytes: number;
  maxAgeSec: number;
  dataKeys: string[];
}

export interface SessionCookiePayload {
  v: 1;
  lang: LanguageCode;
  langConfirmed: boolean;
  graphicsTier: StartupGraphicsTier | null;
  playerName: string;
  activeSlot: SaveSlotId;
  lastLoadedAt: number;
  dataVersion: number;
}

export interface CookieDocumentLike {
  cookie: string;
}

export interface IntroCookieLoadResult {
  manifest: CookieManifestSpec;
  manifestFetchedFromFile: boolean;
  cookieExisted: boolean;
  cookie: SessionCookiePayload;
  saveData: GameSaveData | null;
  saveSummaries: Record<SaveSlotId, SaveSlotSummary | null>;
  entitlements: PlayerStoreEntitlements;
  eqPresets: EqCurvePreset[];
  graphicsLock: { locked: boolean; tier: StartupGraphicsTier | null };
  phoneSettings: PhoneSettings;
  phonePhotos: PhonePhotoItem[];
  loadedAt: number;
}

const VALID_LANGS: ReadonlySet<LanguageCode> = new Set(['th', 'en', 'my', 'id', 'km']);
const VALID_SLOTS: ReadonlySet<SaveSlotId> = new Set(['auto', 'slot_1', 'slot_2', 'slot_3']);

export const DEFAULT_COOKIE_MANIFEST: CookieManifestSpec = {
  schema: 1,
  cookieName: DEFAULT_DATA_COOKIE_NAME,
  maxCookieBytes: MAX_COOKIE_BYTES,
  maxAgeSec: DEFAULT_COOKIE_MAX_AGE_SEC,
  dataKeys: ['save_slots', 'entitlements', 'phone_data', 'eq_presets', 'preferences'],
};

function getBrowserCookieDoc(): CookieDocumentLike | null {
  try {
    if (typeof document !== 'undefined' && typeof document.cookie === 'string') {
      return document;
    }
  } catch {
    // Document cookie unavailable
  }
  return null;
}

function getBrowserStorageSafe(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Storage unavailable
  }
  return null;
}

function sanitizePlayerName(raw: unknown, fallback = 'ช่างเครื่องเสียง'): string {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.replace(/[\r\n\t;]+/g, ' ').trim().slice(0, 24);
  return clean || fallback;
}

export function sanitizeCookieManifest(raw: unknown): CookieManifestSpec {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_COOKIE_MANIFEST, dataKeys: [...DEFAULT_COOKIE_MANIFEST.dataKeys] };
  }
  const obj = raw as Partial<CookieManifestSpec>;
  const rawName = typeof obj.cookieName === 'string' ? obj.cookieName.trim() : '';
  const cookieName = /^[A-Za-z0-9_-]{3,48}$/.test(rawName)
    ? rawName
    : DEFAULT_COOKIE_MANIFEST.cookieName;
  const maxCookieBytes =
    typeof obj.maxCookieBytes === 'number' && Number.isFinite(obj.maxCookieBytes)
      ? Math.max(512, Math.min(3800, Math.round(obj.maxCookieBytes)))
      : DEFAULT_COOKIE_MANIFEST.maxCookieBytes;
  const maxAgeSec =
    typeof obj.maxAgeSec === 'number' && Number.isFinite(obj.maxAgeSec)
      ? Math.max(60, Math.min(315360000, Math.round(obj.maxAgeSec)))
      : DEFAULT_COOKIE_MANIFEST.maxAgeSec;
  const dataKeys = Array.isArray(obj.dataKeys)
    ? obj.dataKeys
        .filter((k): k is string => typeof k === 'string' && /^[a-z0-9_]{2,32}$/.test(k))
        .slice(0, 12)
    : [...DEFAULT_COOKIE_MANIFEST.dataKeys];
  return {
    schema: 1,
    cookieName,
    maxCookieBytes,
    maxAgeSec,
    dataKeys: dataKeys.length > 0 ? dataKeys : [...DEFAULT_COOKIE_MANIFEST.dataKeys],
  };
}

export function sanitizeSessionCookiePayload(
  raw: unknown,
  fallback?: Partial<SessionCookiePayload>,
  now = Date.now(),
): SessionCookiePayload {
  const obj = raw && typeof raw === 'object' ? (raw as Partial<SessionCookiePayload>) : {};
  const fb = fallback ?? {};

  const langCandidate = obj.lang ?? fb.lang;
  const lang: LanguageCode =
    typeof langCandidate === 'string' && VALID_LANGS.has(langCandidate as LanguageCode)
      ? (langCandidate as LanguageCode)
      : 'th';

  const tierCandidate = obj.graphicsTier !== undefined ? obj.graphicsTier : fb.graphicsTier;
  const graphicsTier: StartupGraphicsTier | null =
    tierCandidate === 'low' || tierCandidate === 'max' ? tierCandidate : null;

  const slotCandidate = obj.activeSlot ?? fb.activeSlot;
  const activeSlot: SaveSlotId =
    typeof slotCandidate === 'string' && VALID_SLOTS.has(slotCandidate as SaveSlotId)
      ? (slotCandidate as SaveSlotId)
      : 'auto';

  const lastLoadedRaw = typeof obj.lastLoadedAt === 'number' ? obj.lastLoadedAt : fb.lastLoadedAt;
  const lastLoadedAt =
    typeof lastLoadedRaw === 'number' && Number.isFinite(lastLoadedRaw) && lastLoadedRaw > 0
      ? Math.round(lastLoadedRaw)
      : now;

  const dataVersionRaw = typeof obj.dataVersion === 'number' ? obj.dataVersion : fb.dataVersion;
  const dataVersion =
    typeof dataVersionRaw === 'number' && Number.isFinite(dataVersionRaw) && dataVersionRaw >= 1
      ? Math.round(dataVersionRaw)
      : 1;

  return {
    v: 1,
    lang,
    langConfirmed:
      typeof obj.langConfirmed === 'boolean' ? obj.langConfirmed : Boolean(fb.langConfirmed),
    graphicsTier,
    playerName: sanitizePlayerName(
      obj.playerName ?? fb.playerName,
      sanitizePlayerName(fb.playerName, 'ช่างเครื่องเสียง'),
    ),
    activeSlot,
    lastLoadedAt,
    dataVersion,
  };
}

export function readSessionDataCookie(
  cookieName = DEFAULT_DATA_COOKIE_NAME,
  doc: CookieDocumentLike | null = getBrowserCookieDoc(),
): SessionCookiePayload | null {
  if (!doc || typeof doc.cookie !== 'string' || !doc.cookie) return null;
  try {
    const pairs = doc.cookie.split(';');
    const prefix = `${cookieName}=`;
    for (const part of pairs) {
      const trimmed = part.trim();
      if (!trimmed.startsWith(prefix)) continue;
      const encoded = trimmed.slice(prefix.length);
      if (!encoded || encoded.length > 4096) return null;
      const parsed = JSON.parse(decodeURIComponent(encoded));
      if (!parsed || typeof parsed !== 'object') return null;
      return sanitizeSessionCookiePayload(parsed);
    }
  } catch {
    return null;
  }
  return null;
}

export function writeSessionDataCookie(
  payload: SessionCookiePayload,
  manifest: CookieManifestSpec = DEFAULT_COOKIE_MANIFEST,
  doc: CookieDocumentLike | null = getBrowserCookieDoc(),
): { written: boolean; encodedBytes: number; cookie: SessionCookiePayload } {
  let clean = sanitizeSessionCookiePayload(payload);
  let encoded = encodeURIComponent(JSON.stringify(clean));
  if (encoded.length > manifest.maxCookieBytes) {
    clean = { ...clean, playerName: clean.playerName.slice(0, 10) };
    encoded = encodeURIComponent(JSON.stringify(clean));
  }
  if (!doc || encoded.length > manifest.maxCookieBytes) {
    return { written: false, encodedBytes: encoded.length, cookie: clean };
  }
  try {
    const isHttps =
      typeof window !== 'undefined' &&
      typeof window.location !== 'undefined' &&
      window.location.protocol === 'https:';
    const secureAttr = isHttps ? '; Secure' : '';
    doc.cookie = `${manifest.cookieName}=${encoded}; path=/; max-age=${manifest.maxAgeSec}; SameSite=Lax${secureAttr}`;
    return { written: true, encodedBytes: encoded.length, cookie: clean };
  } catch {
    return { written: false, encodedBytes: encoded.length, cookie: clean };
  }
}

export async function fetchCookieBootManifest(
  manifestUrl = COOKIE_MANIFEST_URL,
  fetchImpl: typeof fetch | null = typeof fetch === 'function' ? fetch : null,
): Promise<{ manifest: CookieManifestSpec; fetchedFromFile: boolean }> {
  if (!fetchImpl) {
    return { manifest: sanitizeCookieManifest(null), fetchedFromFile: false };
  }
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer =
    ctrl && typeof globalThis.setTimeout === 'function'
      ? globalThis.setTimeout(() => ctrl.abort(), 1400)
      : null;
  try {
    const res = await fetchImpl(manifestUrl, {
      method: 'GET',
      cache: 'default',
      credentials: 'same-origin',
      ...(ctrl ? { signal: ctrl.signal } : {}),
    });
    if (!res.ok) {
      return { manifest: sanitizeCookieManifest(null), fetchedFromFile: false };
    }
    const text = await res.text();
    if (!text || text.length > 8192) {
      return { manifest: sanitizeCookieManifest(null), fetchedFromFile: false };
    }
    const parsed = JSON.parse(text);
    return { manifest: sanitizeCookieManifest(parsed), fetchedFromFile: true };
  } catch {
    return { manifest: sanitizeCookieManifest(null), fetchedFromFile: false };
  } finally {
    if (timer !== null && typeof globalThis.clearTimeout === 'function') {
      globalThis.clearTimeout(timer);
    }
  }
}

/**
 * Executed right when the opening intro video finishes:
 * 1. Fetches the lightweight cookie manifest file (`/kfw2-cookie-manifest.json`).
 * 2. Reads or initializes the compact browser cookie (`kfw2_data_cookie_v1`).
 * 3. Loads saved game data (`save_slots`, `entitlements`, `eq_presets`, `phone_data`, `preferences`).
 * 4. Refreshes the compact cookie with the loaded session state.
 */
export async function loadGameDataFromCookieAfterIntro(params: {
  fallbackMixer: MixerState;
  fallbackSettings: GameSettings;
  storage?: StorageLike | null;
  doc?: CookieDocumentLike | null;
  fetchImpl?: typeof fetch | null;
  manifestUrl?: string;
  now?: number;
}): Promise<IntroCookieLoadResult> {
  const now = params.now ?? Date.now();
  const storage = params.storage !== undefined ? params.storage : getBrowserStorageSafe();
  const doc = params.doc !== undefined ? params.doc : getBrowserCookieDoc();
  const fallbackMixer = params.fallbackMixer;
  const fallbackSettings = params.fallbackSettings;

  const { manifest, fetchedFromFile } = await fetchCookieBootManifest(
    params.manifestUrl ?? COOKIE_MANIFEST_URL,
    params.fetchImpl,
  );

  const existingCookie = readSessionDataCookie(manifest.cookieName, doc);
  const storedLangRaw = storage?.getItem('kfw2_lang');
  const storedLangConfirmed = storage?.getItem('kfw2_lang_confirmed') === '1';
  const storedNameRaw = storage?.getItem('kfw2_player_name');
  const graphicsLock = readStoredGraphicsLock(storage);

  const mergedCookie = sanitizeSessionCookiePayload(
    existingCookie ?? {},
    {
      lang:
        storedLangRaw === 'th' ||
        storedLangRaw === 'en' ||
        storedLangRaw === 'my' ||
        storedLangRaw === 'id' ||
        storedLangRaw === 'km'
          ? storedLangRaw
          : 'th',
      langConfirmed: storedLangConfirmed,
      graphicsTier: graphicsLock.locked ? graphicsLock.tier : null,
      playerName: storedNameRaw ?? 'ช่างเครื่องเสียง',
      activeSlot: 'auto',
      lastLoadedAt: now,
    },
    now,
  );

  // Restore preference keys back into localStorage if cookie had confirmed prefs
  if (storage) {
    try {
      if (!storedLangConfirmed && mergedCookie.langConfirmed) {
        storage.setItem('kfw2_lang', mergedCookie.lang);
        storage.setItem('kfw2_lang_confirmed', '1');
      }
      if (!storedNameRaw && mergedCookie.playerName) {
        storage.setItem('kfw2_player_name', mergedCookie.playerName);
      }
      if (!graphicsLock.locked && mergedCookie.graphicsTier) {
        persistStoredGraphicsLock(mergedCookie.graphicsTier, storage);
      }
    } catch {
      // ignore storage errors
    }
  }

  const resolvedGraphicsLock = readStoredGraphicsLock(storage);
  const saveSummaries = listSaveSlotSummaries(fallbackMixer, fallbackSettings, storage);
  const preferredSave =
    readSaveSlot(mergedCookie.activeSlot, fallbackMixer, fallbackSettings, storage) ??
    pickLatestSaveForAutoLoad(fallbackMixer, fallbackSettings, storage);
  const entitlements = readStoredEntitlements(storage);
  const eqPresets = readSavedEqCurvePresets(storage);
  const phoneSettings = readStoredPhoneSettings();
  const phonePhotos = readStoredPhoneGallery();

  const refreshedCookie: SessionCookiePayload = {
    ...mergedCookie,
    activeSlot: preferredSave?.slotId ?? mergedCookie.activeSlot,
    lastLoadedAt: now,
    dataVersion: mergedCookie.dataVersion + (existingCookie ? 1 : 0),
  };
  writeSessionDataCookie(refreshedCookie, manifest, doc);

  return {
    manifest,
    manifestFetchedFromFile: fetchedFromFile,
    cookieExisted: existingCookie !== null,
    cookie: refreshedCookie,
    saveData: preferredSave,
    saveSummaries,
    entitlements,
    eqPresets,
    graphicsLock: resolvedGraphicsLock,
    phoneSettings,
    phonePhotos,
    loadedAt: now,
  };
}

export function syncSessionDataCookie(
  partial: Partial<SessionCookiePayload>,
  doc: CookieDocumentLike | null = getBrowserCookieDoc(),
  now = Date.now(),
): void {
  const existing = readSessionDataCookie(DEFAULT_DATA_COOKIE_NAME, doc);
  const next = sanitizeSessionCookiePayload(
    { ...(existing ?? {}), ...partial, lastLoadedAt: now },
    existing ?? undefined,
    now,
  );
  writeSessionDataCookie(next, DEFAULT_COOKIE_MANIFEST, doc);
}
