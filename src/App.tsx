import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Anchor, Car, CarFront, Gauge, Hammer, Music, Power, ShoppingBag, SlidersHorizontal, VolumeX, X, Zap } from './components/Icons';
import { AdminVehicleDrawer } from './components/AdminVehicleDrawer';
import { BuildDock } from './components/BuildDock';
import {
  BuildCheckoutModal,
  type BuildCheckoutSuccessReceipt,
} from './components/BuildCheckoutModal';
import { BuildZonePrompt } from './components/BuildZonePrompt';
import { FreeCamHud } from './components/FreeCamHud';
import { GraphicsGateOverlay } from './components/GraphicsGateOverlay';
import { IntroVideoOverlay } from './components/IntroVideoOverlay';
import { LanguageGateOverlay } from './components/LanguageGateOverlay';
import { MixerPanel } from './components/MixerPanel';
import { MobileControls, PortraitLockOverlay } from './components/MobileControls';
import { MultiplayerDrawer } from './components/MultiplayerDrawer';
import { MusicModal } from './components/MusicModal';
import { PhoneOverlay } from './components/PhoneOverlay';
import { QuickMenuModal, type ReportCategory } from './components/QuickMenuModal';
import { RiceFieldHud } from './components/RiceFieldHud';
import { SaveLoadModal } from './components/SaveLoadModal';
import { ServerLoadingOverlay } from './components/ServerLoadingOverlay';
import { ServerRestartOverlay } from './components/ServerRestartOverlay';
import { StoreShopModal } from './components/StoreShopModal';
import { TeamModal } from './components/TeamModal';
import { CreditsModal, SettingsModal, TitleOverlay } from './components/TitleOverlay';
import { TopHud } from './components/TopHud';
import { VehicleWorkshopModal } from './components/VehicleWorkshopModal';
import { WardrobeModal, type WardrobePreviewMotion } from './components/WardrobeModal';
import { WarehouseInspectorPanel } from './components/WarehouseInspectorPanel';
import { SoundSystemAudioEngine } from './game/audioEngine';
import { maskProfanityText } from './game/profanityFilter';
import {
  getRestartTtsUrl,
  loadClientRestartState,
  loadLastPlayedRestartAnnouncementKey,
  reconcileServerRestartStateOnLoad,
  saveClientRestartState,
  saveLastPlayedRestartAnnouncementKey,
  stepServerRestartState,
  type ServerRestartMinuteMark,
  type ServerRestartState,
} from './game/serverRestart';
import {
  WAREHOUSE_STUDIO_MAX_UNITS,
  applyBatchMoveSpeakers,
  applyBatchResetRotation,
  applyBatchSnapFloor,
  computeStudioTotalValue,
  duplicateSpeakerInWarehouse,
  popDraftUndoSnapshot,
  pushDraftUndoSnapshot,
} from './game/warehouseBuilder';
import {
  DEFAULT_BASE_SPEAKER_DB,
  DEFAULT_FICTIONAL_WORLD_MINUTES,
  DEFAULT_SPEAKER_STACK_MULTIPLIER,
  PASSIVE_INCOME_AMOUNT,
  PASSIVE_INCOME_INTERVAL_SEC,
  MAX_CINEMA_IMAGE_DATA_URL_CHARS,
  PUBLIC_PARK_LAYOUT,
  STARTING_MONEY,
  WAREHOUSE_BUILD_ZONE,
  anchorSpeakerToVehicle,
  applyBuyCustomBassBoost,
  applyBuyToInventory,
  applyConnectSpeakers,
  applyDeleteSpeaker,
  applyMoveSpeaker,
  applyPackAllSpeakersToInventory,
  applyPlaceFromInventory,
  applyReturnSpeakerToInventory,
  applyScaleSpeaker,
  applySellFromInventory,
  applySetCinemaScreenImage,
  applySetSpeakerTransform,
  applySpeakerBuildCheckoutToBackpack,
  applyUpdateDraftCatalogAmpBands,
  applyUpdateLedSign,
  applyUpdateSpeakerAmpBands,
  clampCustomBassBoostLevel,
  autoConnectMatchingRigCables,
  canEditCinemaScreen,
  canEditLedSign,
  canPlayMusicWithSpeakers,
  computeRigPowerAmplification,
  computeSystemMetrics,
  createDraftBuildSpeakers,
  createEmptyCharacterSlots,
  createFreeCamState,
  deployCharacterSlotAtPosition,
  getCatalogItem,
  getChristmasHolidayState,
  getNextMusicTrack,
  getPrevMusicTrack,
  getSpeakerLockNoticeKey,
  getThailandTimeInfo,
  getTotalInventoryCount,
  getVehicleCatalogItem,
  isPointInWarehouseBuildZone,
  isPointInWarehouseFrontYard,
  isPointOverVehicleBed,
  isSpeakerOwner,
  resolvePlayerRankBadges,
  sanitizeAmpBands,
  sanitizeMixerState,
  saveRigToCharacterSlot,
  stepPassiveIncomeTimer,
  toggleAmpBandSelection,
  unanchorSpeakerFromVehicle,
  validateCharacterSlotWorldPlacement,
  validateWarehouseSpeakerBuildPlacement,
  validateWorldSpeakerPlacement,
  type FreeCamState,
} from './game/catalog';
import { SoundSystemGameEngine } from './game/GameEngine';
import { pickLangText, t } from './game/i18n';
import {
  classifyResponsiveModalLayout,
  classifyViewportDevice,
  detectDesktopMouseKeyboard,
  detectIsMobileBrowser,
  readBrowserHardwareCapabilities,
  readLiveViewportDimensions,
  resolveEffectiveShowTouchControls,
  shouldIgnoreKeyboardEventForInputDetection,
  type HardwareInputCapabilities,
  type ResponsiveModalLayout,
  type ViewportProfile,
} from './game/inputHelpers';
import {
  MultiplayerClient,
  getPersistentClientId,
  isSecondaryBrowserTabClient,
} from './game/multiplayer';
import {
  loadCharacterAppearance,
  saveCharacterAppearance,
} from './game/characterRules';
import {
  appendPhonePhoto,
  readStoredPhoneGallery,
  readStoredPhoneSettings,
  removePhonePhoto,
  writeStoredPhoneGallery,
  writeStoredPhoneSettings,
} from './game/phoneRules';
import { reconcileInitSpeakersAndCables, shouldAcceptRemoteSpeakerAdd } from './game/roomSync';
import {
  applyGraphicsSettingsUpdate,
  buildLockedGraphicsSettings,
  buildSavePayload,
  deleteSaveSlot,
  filterOwnedSpeakersAndCablesForPersonalSave,
  listSaveSlotSummaries,
  persistStoredGraphicsLock,
  pickLatestSaveForAutoLoad,
  readSaveSlot,
  readStoredEntitlements,
  readStoredGraphicsLock,
  resolveOwnedSavedSpeakers,
  writeSaveSlot,
  writeStoredEntitlements,
  type SaveSlotId,
  type SaveSlotSummary,
} from './game/saveSystem';
import {
  loadGameDataFromCookieAfterIntro,
  syncSessionDataCookie,
} from './game/cookieDataLoader';
import {
  applyShopEntitlementUnlock,
  type ShopCatalogItem,
} from './game/shopRules';
import {
  WORLD_STREAM_WAVE_COUNT,
  computeWorldStreamWaveIndex,
  createInitialServerLoadState,
  runServerConnectAndAssetLoadPipeline,
  type ServerLoadState,
} from './game/worldLoader';
import type {
  ActiveWeather,
  AmpBand,
  BuildZoneKind,
  CableConnection,
  CharacterAppearance,
  CharacterSlotNumber,
  CharacterSlotsMap,
  ChatMessage,
  ChatScope,
  CreateServerPayload,
  CustomServerSummary,
  DirectionalAudioSnapshot,
  GamePhase,
  GameSettings,
  GizmoMode,
  InventoryMap,
  LanguageCode,
  LedSignMode,
  MixerState,
  MusicCategory,
  PhoneAppId,
  PhoneCameraFacing,
  PhonePhotoItem,
  PhoneSettings,
  PlacedSpeaker,
  PlayerStoreEntitlements,
  RemotePlayerState,
  RemoteRigAudioState,
  RiceFieldShiftSummary,
  RiceFieldWorkSnapshot,
  ServerOnlinePlayerEntry,
  ShopPurchaseReceipt,
  SoundTeamSummary,
  SpawnedVehicleState,
  SpeakerBuildCheckoutDestination,
  SpeakerListenZone,
  StartupGraphicsTier,
  TeamChatMessage,
  VehicleModelId,
  WarehouseQuietZoneStatus,
  WeatherMode,
} from './game/types';

async function compressCinemaImageFile(file: File): Promise<string | null> {
  if (!file.type.startsWith('image/')) return null;
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = objectUrl;
    });
    const maxW = 640;
    const maxH = 360;
    const canvas = document.createElement('canvas');
    canvas.width = maxW;
    canvas.height = maxH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#090b10';
    ctx.fillRect(0, 0, maxW, maxH);
    const scale = Math.min(maxW / Math.max(1, img.width), maxH / Math.max(1, img.height));
    const drawW = Math.max(1, Math.round(img.width * scale));
    const drawH = Math.max(1, Math.round(img.height * scale));
    const dx = Math.round((maxW - drawW) * 0.5);
    const dy = Math.round((maxH - drawH) * 0.5);
    ctx.drawImage(img, dx, dy, drawW, drawH);
    const jpegUrl = canvas.toDataURL('image/jpeg', 0.85);
    if (jpegUrl && jpegUrl.startsWith('data:image/') && jpegUrl.length <= MAX_CINEMA_IMAGE_DATA_URL_CHARS) {
      return jpegUrl;
    }
    const lowJpegUrl = canvas.toDataURL('image/jpeg', 0.65);
    return lowJpegUrl && lowJpegUrl.length <= MAX_CINEMA_IMAGE_DATA_URL_CHARS ? lowJpegUrl : null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

const DEFAULT_SETTINGS: GameSettings = {
  graphics: {
    preset: 'high',
    resolutionScale: 1.0,
    shadows: true,
    grassDensity: 0.85,
    sunGlare: true,
    antiLagOptimizer: true,
    cameraShakeBlur: true,
    potatoMode: false,
  },
  audio: {
    masterVolume: 0.85,
    bgmVolume: 0.34,
    rigVolume: 0.9,
    voiceVolume: 0.9,
    muted: false,
    vehicleMuted: false,
  },
  controls: {
    mouseSensitivity: 1.0,
    invertY: false,
    keyForward: 'KeyW',
    keyBackward: 'KeyS',
    keyLeft: 'KeyA',
    keyRight: 'KeyD',
    keyJump: 'Space',
    keySprint: 'ShiftLeft',
    keyVoice: 'KeyV',
    touchControlsMode: 'auto',
    mobileWalkControlStyle: 'joystick',
  },
  worldTimeMode: 'auto_fictional',
  manualWorldTimeMinutes: DEFAULT_FICTIONAL_WORLD_MINUTES,
};

const DEFAULT_MIXER: MixerState = {
  trackId: 'macarena_sound_check',
  isPlaying: false,
  masterVolume: 0.85,
  bassGain: 4.5,
  midGain: 0,
  trebleGain: 2.0,
  subCrossoverHz: 110,
  highCrossoverHz: 3400,
  subBoost: false,
  customBassBoostUnlocked: false,
  customBassBoostLevel: 0,
};

export default function App() {
  const autostart = useMemo(() => {
    try {
      return new URLSearchParams(window.location.search).get('autostart') === '1';
    } catch {
      return false;
    }
  }, []);

  const urlLangParam = useMemo<LanguageCode | null>(() => {
    try {
      const lp = new URLSearchParams(window.location.search).get('lang');
      return lp === 'en' || lp === 'th' || lp === 'my' || lp === 'id' || lp === 'km' ? lp : null;
    } catch {
      return null;
    }
  }, []);

  const urlNameParam = useMemo<string | null>(() => {
    try {
      const np = new URLSearchParams(window.location.search).get('name')?.trim();
      return np ? np.slice(0, 24) : null;
    } catch {
      return null;
    }
  }, []);

  const [lang, setLang] = useState<LanguageCode>(() => {
    if (urlLangParam) return urlLangParam;
    try {
      const stored = localStorage.getItem('kfw2_lang');
      if (stored === 'en' || stored === 'th' || stored === 'my' || stored === 'id' || stored === 'km') return stored;
    } catch {
      // ignore
    }
    return 'th';
  });

  const skipIntroParam = useMemo(() => {
    try {
      return new URLSearchParams(window.location.search).get('skipIntro') === '1';
    } catch {
      return false;
    }
  }, []);

  const [introVideoDone, setIntroVideoDone] = useState<boolean>(() => autostart || skipIntroParam);

  const [langConfirmed, setLangConfirmed] = useState<boolean>(() => {
    if (autostart || urlLangParam) return true;
    try {
      return localStorage.getItem('kfw2_lang_confirmed') === '1';
    } catch {
      return false;
    }
  });

  const initialGraphicsLock = useMemo(() => readStoredGraphicsLock(), []);
  const [graphicsConfirmed, setGraphicsConfirmed] = useState<boolean>(
    () => autostart || initialGraphicsLock.locked,
  );

  const [playerName, setPlayerName] = useState<string>(() => {
    if (urlNameParam) return urlNameParam;
    try {
      const stored = localStorage.getItem('kfw2_player_name')?.trim();
      if (stored) return stored.slice(0, 24);
    } catch {
      // ignore
    }
    return 'ช่างเครื่องเสียง';
  });

  const [selfClientId] = useState<string>(() => getPersistentClientId());

  const initialAutoLoad = useMemo(
    () => pickLatestSaveForAutoLoad(DEFAULT_MIXER, DEFAULT_SETTINGS),
    [],
  );

  const [initialRestored] = useState<{ speakers: PlacedSpeaker[]; cables: CableConnection[] }>(() => {
    if (!initialAutoLoad) return { speakers: [], cables: [] };
    const ownedSpeakers = resolveOwnedSavedSpeakers(initialAutoLoad.speakers, 'local', selfClientId);
    const ownedIds = new Set(ownedSpeakers.map((s) => s.id));
    const ownedCables = initialAutoLoad.cables.filter((c) => ownedIds.has(c.fromId) && ownedIds.has(c.toId));
    return { speakers: ownedSpeakers, cables: ownedCables };
  });

  const [phase, setPhase] = useState<GamePhase>(autostart ? 'playing' : 'title');
  const [serverLoadState, setServerLoadState] = useState<ServerLoadState>(() =>
    createInitialServerLoadState(),
  );
  const [restartState, setRestartState] = useState<ServerRestartState>(() =>
    loadClientRestartState(Date.now()),
  );
  const [restartNowMs, setRestartNowMs] = useState<number>(() => Date.now());
  const [announceBannerUntilMs, setAnnounceBannerUntilMs] = useState<number>(0);
  const lastPlayedRestartAnnouncementRef = useRef<string>(loadLastPlayedRestartAnnouncementKey());
  const restartFromServerRef = useRef<boolean>(false);
  const restartStateRef = useRef<ServerRestartState>(restartState);
  restartStateRef.current = restartState;
  const [showSettings, setShowSettings] = useState(false);
  const [showWardrobe, setShowWardrobe] = useState(false);
  const [characterAppearance, setCharacterAppearance] = useState<CharacterAppearance>(() =>
    loadCharacterAppearance(),
  );
  const [wardrobePreviewMotion, setWardrobePreviewMotion] = useState<WardrobePreviewMotion>('idle');
  const [wardrobePreviewYawOffset, setWardrobePreviewYawOffset] = useState<number>(0);
  const [showCredits, setShowCredits] = useState(false);
  const [showQuickMenu, setShowQuickMenu] = useState(false);
  const [showMultiplayer, setShowMultiplayer] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [showVehicleSpawner, setShowVehicleSpawner] = useState(false);
  const [showStoreShop, setShowStoreShop] = useState(false);
  const [storeEntitlements, setStoreEntitlements] = useState<PlayerStoreEntitlements>(
    () => initialAutoLoad?.entitlements ?? readStoredEntitlements(),
  );
  const holidayState = useMemo(() => {
    const param =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('holiday') : null;
    return getChristmasHolidayState(new Date(), param);
  }, []);
  const [showMusicModal, setShowMusicModal] = useState(false);
  const [showMixerModal, setShowMixerModal] = useState(false);
  const [showSaveLoad, setShowSaveLoad] = useState(false);
  const [saveSummaries, setSaveSummaries] = useState<Record<SaveSlotId, SaveSlotSummary | null>>(() =>
    listSaveSlotSummaries(DEFAULT_MIXER, DEFAULT_SETTINGS),
  );
  const [lastAutoSavedAt, setLastAutoSavedAt] = useState<number | null>(
    () => initialAutoLoad?.savedAt ?? null,
  );

  const [settings, setSettings] = useState<GameSettings>(() => {
    const base = initialAutoLoad?.settings ?? DEFAULT_SETTINGS;
    if (initialGraphicsLock.locked && initialGraphicsLock.tier) {
      return {
        ...base,
        graphics: buildLockedGraphicsSettings(initialGraphicsLock.tier, base.graphics),
      };
    }
    return base;
  });
  const [mixer, setMixer] = useState<MixerState>(() => {
    const base = initialAutoLoad?.mixer ?? DEFAULT_MIXER;
    const ent = initialAutoLoad?.entitlements ?? readStoredEntitlements();
    if (ent.bassBoostUnlocked && !base.customBassBoostUnlocked) {
      return sanitizeMixerState({ ...base, customBassBoostUnlocked: true, customBassBoostLevel: base.customBassBoostLevel ?? 3 });
    }
    return base;
  });
  const hardwareInputRef = useRef<HardwareInputCapabilities>(readBrowserHardwareCapabilities());
  const [hasMouseKeyboard, setHasMouseKeyboard] = useState<boolean>(() =>
    detectDesktopMouseKeyboard(hardwareInputRef.current),
  );
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? !detectDesktopMouseKeyboard(hardwareInputRef.current) &&
        window.innerHeight > window.innerWidth &&
        window.innerWidth < 1024
      : false,
  );
  const [viewportProfile, setViewportProfile] = useState<ViewportProfile>(() =>
    typeof window !== 'undefined'
      ? classifyViewportDevice(
          window.innerWidth,
          window.innerHeight,
          'ontouchstart' in window || navigator.maxTouchPoints > 0,
          detectDesktopMouseKeyboard(hardwareInputRef.current),
          Boolean(hardwareInputRef.current.isMobileDevice),
        )
      : { deviceMode: 'desktop', showTouchControls: false, isCompactMobile: false, uiScale: 1 },
  );
  const [modalLayout, setModalLayout] = useState<ResponsiveModalLayout>(() => {
    const dims = readLiveViewportDimensions();
    return classifyResponsiveModalLayout(dims.width, dims.height);
  });
  const effectiveShowTouchControls = resolveEffectiveShowTouchControls(
    viewportProfile.showTouchControls,
    settings.controls.touchControlsMode ?? 'auto',
  );
  const compactMobile = viewportProfile.isCompactMobile;
  const [shopCollapsed, setShopCollapsed] = useState<boolean>(true);
  const [inBuildZone, setInBuildZone] = useState<boolean>(false);
  const [buildZoneKind, setBuildZoneKind] = useState<BuildZoneKind>('none');
  const [buildModeActive, setBuildModeActive] = useState<boolean>(false);
  const [showVehicleWorkshop, setShowVehicleWorkshop] = useState<boolean>(false);
  const [ownedVehicleModels, setOwnedVehicleModels] = useState<VehicleModelId[]>([]);
  const [vehicleSnap, setVehicleSnap] = useState<{
    vehicles: SpawnedVehicleState[];
    drivingVehicleId: string | null;
    nearestVehicleId: string | null;
    nearVehicle: boolean;
  }>({
    vehicles: [],
    drivingVehicleId: null,
    nearestVehicleId: null,
    nearVehicle: false,
  });
  const [gizmoMode, setGizmoMode] = useState<GizmoMode>('move');
  const [zonePromptDismissed, setZonePromptDismissed] = useState<boolean>(false);
  const [dockModeRequest, setDockModeRequest] = useState<{ mode: 'shop' | 'inventory'; seq: number }>({
    mode: 'shop',
    seq: 0,
  });

  const [money, setMoney] = useState<number>(() => initialAutoLoad?.money ?? STARTING_MONEY);
  const [passiveIncomeElapsedSec, setPassiveIncomeElapsedSec] = useState<number>(0);
  const [inventory, setInventory] = useState<InventoryMap>(() => initialAutoLoad?.inventory ?? {});
  const [characterSlots, setCharacterSlots] = useState<CharacterSlotsMap>(
    () => initialAutoLoad?.characterSlots ?? createEmptyCharacterSlots(),
  );
  const [targetSaveSlot, setTargetSaveSlot] = useState<CharacterSlotNumber>(1);
  const [activePlacementSlot, setActivePlacementSlot] = useState<CharacterSlotNumber | null>(null);
  const [speakers, setSpeakers] = useState<PlacedSpeaker[]>(() => initialRestored.speakers);
  const [cables, setCables] = useState<CableConnection[]>(() => initialRestored.cables);
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<string | null>(null);
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null);
  const [placementCatalogId, setPlacementCatalogId] = useState<string | null>(null);
  const [buildCatalogId, setBuildCatalogId] = useState<string | null>(null);
  const [buildBatchQty, setBuildBatchQty] = useState<number>(1);
  const [pendingAmpBands, setPendingAmpBands] = useState<AmpBand[]>(['low']);
  const [ghostValidInZone, setGhostValidInZone] = useState<boolean>(true);
  const [warehouseQuietStatus, setWarehouseQuietStatus] = useState<WarehouseQuietZoneStatus>({
    inQuietZone: false,
    inFrontYard: false,
    inWarehouse: false,
  });
  const [draftSpeakers, setDraftSpeakers] = useState<PlacedSpeaker[]>([]);
  const [draftUndoStack, setDraftUndoStack] = useState<PlacedSpeaker[][]>([]);
  const [studioGizmoVisible, setStudioGizmoVisible] = useState<boolean>(true);
  const [studioSnapStep, setStudioSnapStep] = useState<number>(1);
  const [studioAngleStepDeg, setStudioAngleStepDeg] = useState<number>(45);
  const [studioEditPurchased, setStudioEditPurchased] = useState<boolean>(false);
  const [studioMultiSelect, setStudioMultiSelect] = useState<boolean>(false);
  const [studioSelectedIds, setStudioSelectedIds] = useState<string[]>([]);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState<boolean>(false);
  const [checkoutReceipt, setCheckoutReceipt] = useState<BuildCheckoutSuccessReceipt | null>(null);

  const [weatherMode, setWeatherMode] = useState<WeatherMode>(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const wp = sp.get('weather');
      if (wp === 'sunny' || wp === 'overcast' || wp === 'rain' || wp === 'sunset' || wp === 'night' || wp === 'auto') {
        return wp;
      }
      const tp = sp.get('time');
      if (tp && /^\d{1,2}:\d{2}$/.test(tp)) {
        const [hh, mm] = tp.split(':').map((n) => parseInt(n, 10));
        if (Number.isFinite(hh) && Number.isFinite(mm)) {
          const mins = hh * 60 + mm;
          if (mins >= 6 * 60 && mins < 17 * 60 + 30) return 'sunny';
          if (mins >= 17 * 60 + 30 && mins < 19 * 60) return 'sunset';
          return 'night';
        }
      }
    } catch {
      // ignore
    }
    return initialAutoLoad?.weatherMode ?? 'auto';
  });
  const [activeWeather, setActiveWeather] = useState<ActiveWeather>('sunny');
  const [worldTimeFormatted, setWorldTimeFormatted] = useState<string>('10:00');
  const [gameTimeFormatted, setGameTimeFormatted] = useState<string>(() => getThailandTimeInfo().formattedHhMm);
  const [paAnthemActive, setPaAnthemActive] = useState<boolean>(false);

  const [mpStatus, setMpStatus] = useState<'connecting' | 'connected' | 'reconnecting'>('connecting');
  const [selfId, setSelfId] = useState<string>('');
  const [roomName, setRoomName] = useState<string>('wat-khok-nao-1');
  const [currentServerInfo, setCurrentServerInfo] = useState<CustomServerSummary | null>(null);
  const [serversList, setServersList] = useState<CustomServerSummary[]>([]);
  const [mpJoinError, setMpJoinError] = useState<string | null>(null);
  const [players, setPlayers] = useState<RemotePlayerState[]>([]);
  const [remoteMixers, setRemoteMixers] = useState<RemoteRigAudioState[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [globalChatMessages, setGlobalChatMessages] = useState<ChatMessage[]>([]);
  const [onlineDirectory, setOnlineDirectory] = useState<ServerOnlinePlayerEntry[]>([]);
  const [teamsList, setTeamsList] = useState<SoundTeamSummary[]>([]);
  const [activeTeamId, setActiveTeamIdState] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem('kfw2_my_team_id_v1')?.trim() || null;
    } catch {
      return null;
    }
  });
  const [teamDetailRefreshNonce, setTeamDetailRefreshNonce] = useState<number>(0);
  const [latestTeamChatEvent, setLatestTeamChatEvent] = useState<{
    teamId: string;
    message: TeamChatMessage;
    seq: number;
  } | null>(null);
  const teamChatSeqRef = useRef<number>(0);
  const [pendingDeepLinkTeamId, setPendingDeepLinkTeamId] = useState<string | null>(() => {
    try {
      const q = new URLSearchParams(window.location.search).get('team');
      return q ? q.trim().toUpperCase().slice(0, 24) : null;
    } catch {
      return null;
    }
  });
  const handleSetActiveTeamId = useCallback((teamId: string | null) => {
    setActiveTeamIdState(teamId);
    try {
      if (teamId) {
        window.localStorage.setItem('kfw2_my_team_id_v1', teamId);
      } else {
        window.localStorage.removeItem('kfw2_my_team_id_v1');
      }
    } catch {
      // Ignore storage restriction
    }
  }, []);
  const [phoneOpen, setPhoneOpen] = useState<boolean>(false);
  const [phoneApp, setPhoneApp] = useState<PhoneAppId>('home');
  const [phoneCameraFacing, setPhoneCameraFacing] = useState<PhoneCameraFacing>('back');
  const [phoneSettings, setPhoneSettings] = useState<PhoneSettings>(() => readStoredPhoneSettings());
  const [phonePhotos, setPhonePhotos] = useState<PhonePhotoItem[]>(() => readStoredPhoneGallery());
  const phonePoseRef = useRef<{ holdingPhone: boolean; facing: PhoneCameraFacing; shutterSound: boolean }>({
    holdingPhone: false,
    facing: 'back',
    shutterSound: true,
  });
  phonePoseRef.current = {
    holdingPhone: phase === 'playing' && phoneOpen && phoneSettings.show3dPhoneInHand,
    facing: phoneCameraFacing,
    shutterSound: phoneSettings.shutterSound,
  };
  const [micActive, setMicActive] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [moneyGainEvent, setMoneyGainEvent] = useState<{ id: number; amount: number } | null>(null);
  const moneyGainSeqRef = useRef<number>(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [listenZone, setListenZone] = useState<SpeakerListenZone>('none');
  const [listenGain, setListenGain] = useState<number>(0);
  const [freeCam, setFreeCam] = useState<FreeCamState>(() => createFreeCamState());
  const [freeCamUiHidden, setFreeCamUiHidden] = useState<boolean>(false);
  const [lastCapturedPhotoUrl, setLastCapturedPhotoUrl] = useState<string | null>(null);
  const [sprintActive, setSprintActive] = useState<boolean>(false);
  const lastDirUiRef = useRef<{ zone: SpeakerListenZone; gainBucket: number }>({
    zone: 'none',
    gainBucket: 0,
  });

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SoundSystemGameEngine | null>(null);
  const audioRef = useRef<SoundSystemAudioEngine | null>(null);
  const mpRef = useRef<MultiplayerClient | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const hasAutoLoadedNoticeShownRef = useRef<boolean>(false);
  const initialMountAutoSaveSkippedRef = useRef<boolean>(false);
  const clearedSpeakerIdsRef = useRef<Set<string>>(new Set());
  const skipNextAutoSaveRef = useRef<boolean>(false);
  const hasResetToCleanRef = useRef<boolean>(false);
  const hasSessionMutatedRef = useRef<boolean>(false);
  const manualRoomSwitchRef = useRef<boolean>(false);
  const serverLoadAbortRef = useRef<AbortController | null>(null);
  const streamAnimFrameRef = useRef<number | null>(null);
  const onlinePlayerIds = useMemo(() => new Set(players.map((p) => p.id).filter(Boolean)), [players]);

  const [riceFieldState, setRiceFieldState] = useState<RiceFieldWorkSnapshot>({
    inZone: false,
    nearRipeClump: false,
    nearestClumpId: null,
    ripeCount: 24,
    totalClumps: 24,
    harvestedCount: 0,
    sessionEarnings: 0,
    combo: 0,
    maxCombo: 0,
    perfectHits: 0,
    sessionDurationSec: 0,
    timingCursor: 0.5,
    isSwinging: false,
    lastCutGrade: null,
    lastCutPayout: 0,
    lastCutSeq: 0,
  });
  const [riceFieldSummary, setRiceFieldSummary] = useState<RiceFieldShiftSummary | null>(null);

  // Refs to allow stable callbacks inside the WebGL engine without tearing it down
  const stateRef = useRef({
    lang,
    playerName,
    money,
    inventory,
    characterSlots,
    targetSaveSlot,
    activePlacementSlot,
    speakers,
    cables,
    selectedSpeakerId,
    placementCatalogId,
    buildCatalogId,
    buildBatchQty,
    pendingAmpBands,
    warehouseQuietStatus,
    draftSpeakers,
    checkoutModalOpen,
    checkoutReceiptOpen: checkoutReceipt !== null,
    mixer,
    weatherMode,
    settings,
    connectSourceId,
    selfId,
    players,
    phase,
    introVideoDone,
    langConfirmed,
    graphicsConfirmed,
    showSettings,
    showWardrobe,
    showCredits,
    showQuickMenu,
    showTeamModal,
    showMusicModal,
    showMixerModal,
    showSaveLoad,
    showVehicleWorkshop,
    showStoreShop,
    storeEntitlements,
    inBuildZone,
    buildZoneKind,
    inSpeakerBuildZone: inBuildZone && buildZoneKind === 'speaker',
    buildModeActive,
    freeCamActive: freeCam.active,
    drivingVehicleId: vehicleSnap.drivingVehicleId,
    nearVehicle: vehicleSnap.nearVehicle,
    vehicles: vehicleSnap.vehicles,
    riceFieldInZone: riceFieldState.inZone,
    riceFieldNearClump: riceFieldState.nearRipeClump,
    riceFieldSummaryOpen: riceFieldSummary !== null,
  });
  stateRef.current = {
    lang,
    playerName,
    money,
    inventory,
    characterSlots,
    targetSaveSlot,
    activePlacementSlot,
    speakers,
    cables,
    selectedSpeakerId,
    placementCatalogId,
    buildCatalogId,
    buildBatchQty,
    pendingAmpBands,
    warehouseQuietStatus,
    draftSpeakers,
    checkoutModalOpen,
    checkoutReceiptOpen: checkoutReceipt !== null,
    mixer,
    weatherMode,
    settings,
    connectSourceId,
    selfId,
    players,
    phase,
    introVideoDone,
    langConfirmed,
    graphicsConfirmed,
    showSettings,
    showWardrobe,
    showCredits,
    showQuickMenu,
    showTeamModal,
    showMusicModal,
    showMixerModal,
    showSaveLoad,
    showVehicleWorkshop,
    showStoreShop,
    storeEntitlements,
    inBuildZone,
    buildZoneKind,
    inSpeakerBuildZone: inBuildZone && buildZoneKind === 'speaker',
    buildModeActive,
    freeCamActive: freeCam.active,
    drivingVehicleId: vehicleSnap.drivingVehicleId,
    nearVehicle: vehicleSnap.nearVehicle,
    vehicles: vehicleSnap.vehicles,
    riceFieldInZone: riceFieldState.inZone,
    riceFieldNearClump: riceFieldState.nearRipeClump,
    riceFieldSummaryOpen: riceFieldSummary !== null,
  };

  const pushNotice = useCallback((text: string) => {
    setNotice(text);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 2800);
  }, []);

  const handleIntroVideoFinished = useCallback(() => {
    setIntroVideoDone(true);
    void loadGameDataFromCookieAfterIntro({
      fallbackMixer: DEFAULT_MIXER,
      fallbackSettings: DEFAULT_SETTINGS,
    }).then((res) => {
      try {
        document.body.dataset.cookieDataLoaded = '1';
        document.body.dataset.cookieLoadedAt = String(res.loadedAt);
        document.body.dataset.cookieManifestFetched = res.manifestFetchedFromFile ? '1' : '0';
      } catch {
        // ignore DOM dataset errors
      }

      if (!urlLangParam && res.cookie.langConfirmed) {
        setLang(res.cookie.lang);
        setLangConfirmed(true);
      }
      if (!urlNameParam && res.cookie.playerName) {
        setPlayerName(res.cookie.playerName);
      }
      if (res.graphicsLock.locked && res.graphicsLock.tier) {
        const tier = res.graphicsLock.tier;
        setGraphicsConfirmed(true);
        if (!res.saveData) {
          setSettings((prev) => ({
            ...prev,
            graphics: buildLockedGraphicsSettings(tier, prev.graphics, detectIsMobileBrowser()),
          }));
        }
      }

      setSaveSummaries(res.saveSummaries);
      setStoreEntitlements(res.entitlements);
      setPhoneSettings(res.phoneSettings);
      setPhonePhotos(res.phonePhotos);

      if (res.saveData && !hasResetToCleanRef.current && !hasSessionMutatedRef.current) {
        const loaded = res.saveData;
        const ownerNow = stateRef.current.selfId || 'local';
        const clientNow = mpRef.current?.getClientId() || selfClientId;
        const ownedLoadedSpeakers = resolveOwnedSavedSpeakers(loaded.speakers, ownerNow, clientNow);
        const ownedLoadedIds = new Set(ownedLoadedSpeakers.map((s) => s.id));
        const ownedLoadedCables = loaded.cables.filter(
          (c) => ownedLoadedIds.has(c.fromId) && ownedLoadedIds.has(c.toId),
        );

        skipNextAutoSaveRef.current = true;
        setMoney(loaded.money);
        setInventory(loaded.inventory);
        setCharacterSlots(loaded.characterSlots ?? createEmptyCharacterSlots());
        setSpeakers(ownedLoadedSpeakers);
        setCables(ownedLoadedCables);
        setMixer(loaded.mixer);
        setWeatherMode(loaded.weatherMode);
        setLastAutoSavedAt(loaded.savedAt);
        setSettings((prev) => ({
          ...loaded.settings,
          graphics: res.graphicsLock.locked && res.graphicsLock.tier
            ? buildLockedGraphicsSettings(res.graphicsLock.tier, loaded.settings.graphics)
            : applyGraphicsSettingsUpdate(prev.graphics, loaded.settings.graphics, stateRef.current.graphicsConfirmed),
        }));

        if (engineRef.current) {
          engineRef.current.syncSpeakersAndCables(ownedLoadedSpeakers, ownedLoadedCables);
          engineRef.current.setPlayerTransform(loaded.playerTransform);
        }

        const activeLang = !urlLangParam && res.cookie.langConfirmed ? res.cookie.lang : stateRef.current.lang;
        pushNotice(
          pickLangText(activeLang, {
            th: `โหลดคุกกี้และข้อมูลเกมสำเร็จ ($${loaded.money.toLocaleString()})`,
            en: `Cookie & saved data loaded ($${loaded.money.toLocaleString()})`,
            my: `ကွတ်ကီးနှင့် ဂိမ်းဒေတာ ဖွင့်ပြီး ($${loaded.money.toLocaleString()})`,
            id: `Cookie & data tersimpan dimuat ($${loaded.money.toLocaleString()})`,
            km: `បានផ្ទុកខូគី និងទិន្នន័យហ្គេម ($${loaded.money.toLocaleString()})`,
          }),
        );
      }
    });
  }, [pushNotice, selfClientId, urlLangParam, urlNameParam]);

  const handleChangeLanguage = useCallback((nextLang: LanguageCode) => {
    setLang(nextLang);
    try {
      localStorage.setItem('kfw2_lang', nextLang);
      localStorage.setItem('kfw2_lang_confirmed', '1');
    } catch {
      // ignore
    }
    syncSessionDataCookie({ lang: nextLang, langConfirmed: true });
  }, []);

  const handleConfirmLanguage = useCallback((chosen: LanguageCode) => {
    setLang(chosen);
    setLangConfirmed(true);
    try {
      localStorage.setItem('kfw2_lang', chosen);
      localStorage.setItem('kfw2_lang_confirmed', '1');
    } catch {
      // ignore
    }
    syncSessionDataCookie({ lang: chosen, langConfirmed: true });
    audioRef.current?.unlock();
  }, []);

  const handleConfirmGraphics = useCallback((tier: StartupGraphicsTier) => {
    persistStoredGraphicsLock(tier);
    setGraphicsConfirmed(true);
    setSettings((prev) => ({
      ...prev,
      graphics: buildLockedGraphicsSettings(tier, prev.graphics, detectIsMobileBrowser()),
    }));
    syncSessionDataCookie({ graphicsTier: tier });
    audioRef.current?.unlock();
  }, []);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings((prev) => ({
      ...next,
      graphics: applyGraphicsSettingsUpdate(prev.graphics, next.graphics, stateRef.current.graphicsConfirmed),
    }));
  }, []);

  const handleSubmitQuickReport = useCallback(
    (category: ReportCategory, details: string) => {
      try {
        const key = 'kfw2_reports_v1';
        const raw = localStorage.getItem(key);
        const list = raw ? (JSON.parse(raw) as unknown[]) : [];
        const entry = {
          id: `rep_${Date.now()}`,
          category,
          details,
          playerName: stateRef.current.playerName,
          room: roomName,
          createdAt: Date.now(),
        };
        const updated = Array.isArray(list) ? [...list.slice(-19), entry] : [entry];
        localStorage.setItem(key, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      audioRef.current?.playSfx('click');
      pushNotice(t(stateRef.current.lang, 'quickMenuReportSentToast'));
    },
    [pushNotice, roomName],
  );

  const handleChangePlayerName = useCallback(
    (nextName: string) => {
      const clean = nextName.trim().slice(0, 24);
      if (!clean) return;
      setPlayerName(clean);
      try {
        localStorage.setItem('kfw2_player_name', clean);
      } catch {
        // ignore
      }
      syncSessionDataCookie({ playerName: clean });
      engineRef.current?.setLocalPlayerName(clean);
      mpRef.current?.renamePlayer(clean);
      setPlayers((prev) => prev.map((p) => (p.id === stateRef.current.selfId ? { ...p, name: clean } : p)));
      const { isCreator } = resolvePlayerRankBadges(clean);
      pushNotice(
        isCreator
          ? t(stateRef.current.lang, 'toastCreatorUnlocked')
          : `${t(stateRef.current.lang, 'toastNameUpdated')} ${clean}`,
      );
    },
    [pushNotice],
  );

  const handleToggleSubBoost = useCallback(() => {
    audioRef.current?.unlock();
    setMixer((prev) => {
      const nextBoost = !prev.subBoost;
      pushNotice(
        nextBoost
          ? t(stateRef.current.lang, 'toastBassBoostOn')
          : t(stateRef.current.lang, 'toastBassBoostOff'),
      );
      return sanitizeMixerState({ ...prev, subBoost: nextBoost });
    });
  }, [pushNotice]);

  const handleLockedCustomBassBoostAttempt = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.playSfx('click');
    pushNotice(t(stateRef.current.lang, 'toastCustomBassLocked'));
  }, [pushNotice]);

  const handleChangeCustomBassBoostLevel = useCallback(
    (nextLevel: number) => {
      audioRef.current?.unlock();
      if (!stateRef.current.mixer.customBassBoostUnlocked) {
        pushNotice(t(stateRef.current.lang, 'toastCustomBassLocked'));
        return;
      }
      audioRef.current?.playSfx('click');
      setMixer((prev) => {
        if (!prev.customBassBoostUnlocked) return prev;
        return sanitizeMixerState({
          ...prev,
          customBassBoostLevel: clampCustomBassBoostLevel(nextLevel, true),
        });
      });
    },
    [pushNotice],
  );

  const handleBuyCustomBassBoost = useCallback(() => {
    const curr = stateRef.current;
    const res = applyBuyCustomBassBoost(curr.money, Boolean(curr.mixer.customBassBoostUnlocked));
    if (!res.ok) {
      pushNotice(curr.lang === 'th' ? res.reason || t(curr.lang, 'toastCustomBassLocked') : t(curr.lang, 'toastCustomBassLocked'));
      return;
    }
    setMoney(res.money);
    setMixer((prev) =>
      sanitizeMixerState({
        ...prev,
        customBassBoostUnlocked: true,
        customBassBoostLevel: prev.customBassBoostLevel ?? 0,
      }),
    );
    hasResetToCleanRef.current = false;
    audioRef.current?.unlock();
    audioRef.current?.playSfx('click');
    pushNotice(t(curr.lang, 'toastCustomBassPurchased'));
  }, [pushNotice]);

  const triggerMoneyGainFeedback = useCallback((amount: number) => {
    if (!(amount > 0)) return;
    moneyGainSeqRef.current += 1;
    setMoneyGainEvent({ id: moneyGainSeqRef.current, amount });
    audioRef.current?.unlock();
    audioRef.current?.playSfx('money');
  }, []);

  const handleStorePurchaseVerified = useCallback(
    (item: ShopCatalogItem, receipt: ShopPurchaseReceipt) => {
      const curr = stateRef.current;
      const unlocked = applyShopEntitlementUnlock(curr.storeEntitlements, curr.money, item, receipt);
      writeStoredEntitlements(unlocked.entitlements);
      stateRef.current = {
        ...curr,
        storeEntitlements: unlocked.entitlements,
        money: unlocked.money,
      };
      setStoreEntitlements(unlocked.entitlements);
      if (unlocked.money > curr.money) {
        setMoney(unlocked.money);
        triggerMoneyGainFeedback(unlocked.money - curr.money);
      }
      if (unlocked.entitlements.bassBoostUnlocked) {
        setMixer((prev) =>
          sanitizeMixerState({
            ...prev,
            customBassBoostUnlocked: true,
            customBassBoostLevel: Math.max(4, prev.customBassBoostLevel ?? 0),
          }),
        );
      }
      engineRef.current?.setLocalStoreCosmetics({
        rainbowNameplate: unlocked.entitlements.rainbowNameplateUnlocked,
        vipAura: unlocked.entitlements.vipGoldenAuraUnlocked,
        vipVehicleBoost: unlocked.entitlements.vipVehiclePackUnlocked,
      });
      mpRef.current?.sendCosmetics(
        unlocked.entitlements.rainbowNameplateUnlocked,
        unlocked.entitlements.vipGoldenAuraUnlocked,
      );
      audioRef.current?.unlock();
      audioRef.current?.playSfx('money');
      pushNotice(
        pickLangText(curr.lang, {
          th: `ชำระเงินสำเร็จ! ปลดล็อก ${item.name} เรียบร้อยแล้ว`,
          en: `Payment verified! Unlocked ${item.englishName}`,
          my: `ငွေပေးချေမှုအောင်မြင်သည်! ${item.englishName} ဖွင့်ပြီးပါပြီ`,
          id: `Pembayaran berhasil! ${item.englishName} telah dibuka`,
          km: `ការទូទាត់ជោគជ័យ! បានដោះសោ ${item.englishName}`,
        }),
      );
    },
    [pushNotice, triggerMoneyGainFeedback],
  );

  const markSpeakersCleared = useCallback((ids: string[]) => {
    for (const id of ids) {
      if (id) clearedSpeakerIdsRef.current.add(id);
    }
  }, []);

  const unmarkSpeakersCleared = useCallback((ids: string[]) => {
    for (const id of ids) {
      clearedSpeakerIdsRef.current.delete(id);
    }
  }, []);

  // Mirror state machine to document.body.dataset.state & track landscape/portrait orientation
  useEffect(() => {
    document.body.dataset.state = phase === 'flying_in' ? 'playing' : phase;
  }, [phase]);

  useEffect(() => {
    document.documentElement.dataset.device = viewportProfile.deviceMode;
    document.documentElement.dataset.uiTier = modalLayout.tier;
    document.documentElement.dataset.mouseKeyboard = hasMouseKeyboard ? '1' : '0';
    document.documentElement.dataset.touchControls = effectiveShowTouchControls ? '1' : '0';
  }, [viewportProfile.deviceMode, effectiveShowTouchControls, modalLayout.tier, hasMouseKeyboard]);

  useEffect(() => {
    let lastTouchEventMs = 0;

    const syncHardwareAndViewport = () => {
      const nextCaps = readBrowserHardwareCapabilities(hardwareInputRef.current);
      hardwareInputRef.current = nextCaps;
      const nextHasMk = detectDesktopMouseKeyboard(nextCaps);
      setHasMouseKeyboard(nextHasMk);

      const dims = readLiveViewportDimensions();
      const w = dims.width;
      const h = dims.height;
      setIsPortrait(!nextHasMk && h > w && w < 1024);
      const nextProfile = classifyViewportDevice(
        w,
        h,
        nextCaps.hasTouch,
        nextHasMk,
        Boolean(nextCaps.isMobileDevice),
      );
      setViewportProfile(nextProfile);
      setModalLayout((prev) => {
        const next = classifyResponsiveModalLayout(w, h);
        if (
          prev.tier === next.tier &&
          prev.isShortLandscape === next.isShortLandscape &&
          prev.width === next.width &&
          prev.height === next.height
        ) {
          return prev;
        }
        return next;
      });
      if (nextProfile.isCompactMobile) {
        setShopCollapsed(true);
      }
    };

    const onTouchStartEvent = () => {
      lastTouchEventMs = performance.now();
      const prev = hardwareInputRef.current;
      if (prev.lastInputType !== 'touch') {
        hardwareInputRef.current = {
          ...prev,
          hasTouch: true,
          lastInputType: 'touch',
        };
        syncHardwareAndViewport();
      }
    };

    const onPointerEvent = (e: PointerEvent) => {
      const prev = hardwareInputRef.current;
      if (e.pointerType === 'touch') {
        lastTouchEventMs = performance.now();
        if (prev.lastInputType !== 'touch') {
          hardwareInputRef.current = {
            ...prev,
            hasTouch: true,
            lastInputType: 'touch',
          };
          syncHardwareAndViewport();
        }
      } else if (e.pointerType === 'mouse') {
        // Ignore browser-synthesized compatibility mouse events fired right after touch on mobile WebViews
        if (performance.now() - lastTouchEventMs < 1000) return;
        if (prev.isMobileDevice && prev.hasTouch && e.type === 'pointermove' && e.buttons === 0) {
          return;
        }
        if (!prev.seenMouseEvent || prev.lastInputType !== 'mouse_keyboard') {
          hardwareInputRef.current = {
            ...prev,
            seenMouseEvent: true,
            lastInputType: 'mouse_keyboard',
          };
          syncHardwareAndViewport();
        }
      }
    };

    const onWheelEvent = () => {
      const prev = hardwareInputRef.current;
      if (!prev.seenMouseEvent || prev.lastInputType !== 'mouse_keyboard') {
        hardwareInputRef.current = {
          ...prev,
          seenMouseEvent: true,
          lastInputType: 'mouse_keyboard',
        };
        syncHardwareAndViewport();
      }
    };

    const onKeyDownEvent = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        shouldIgnoreKeyboardEventForInputDetection(
          target?.tagName,
          target?.isContentEditable,
          e.key,
          e.code,
          e.isComposing,
        )
      ) {
        return;
      }
      const prev = hardwareInputRef.current;
      if (prev.isMobileDevice && prev.hasTouch && performance.now() - lastTouchEventMs < 600) {
        return;
      }
      if (!prev.seenKeyboardEvent || prev.lastInputType !== 'mouse_keyboard') {
        hardwareInputRef.current = {
          ...prev,
          seenKeyboardEvent: true,
          lastInputType: 'mouse_keyboard',
        };
        syncHardwareAndViewport();
      }
    };

    const mediaQueries = [
      '(pointer: fine)',
      '(hover: hover)',
      '(any-pointer: fine)',
      '(any-hover: hover)',
    ].map((q) => (typeof window.matchMedia === 'function' ? window.matchMedia(q) : null));

    for (const mq of mediaQueries) {
      mq?.addEventListener?.('change', syncHardwareAndViewport);
    }
    window.addEventListener('resize', syncHardwareAndViewport);
    window.addEventListener('orientationchange', syncHardwareAndViewport);
    window.visualViewport?.addEventListener('resize', syncHardwareAndViewport);
    let rootResizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && document.documentElement) {
      rootResizeObserver = new ResizeObserver(syncHardwareAndViewport);
      rootResizeObserver.observe(document.documentElement);
    }
    window.addEventListener('touchstart', onTouchStartEvent, { capture: true, passive: true });
    window.addEventListener('pointerdown', onPointerEvent, { capture: true, passive: true });
    window.addEventListener('pointermove', onPointerEvent, { passive: true });
    window.addEventListener('wheel', onWheelEvent, { passive: true });
    window.addEventListener('keydown', onKeyDownEvent, { capture: true, passive: true });

    syncHardwareAndViewport();

    return () => {
      for (const mq of mediaQueries) {
        mq?.removeEventListener?.('change', syncHardwareAndViewport);
      }
      window.removeEventListener('resize', syncHardwareAndViewport);
      window.removeEventListener('orientationchange', syncHardwareAndViewport);
      window.visualViewport?.removeEventListener('resize', syncHardwareAndViewport);
      rootResizeObserver?.disconnect();
      window.removeEventListener('touchstart', onTouchStartEvent, { capture: true });
      window.removeEventListener('pointerdown', onPointerEvent, { capture: true });
      window.removeEventListener('pointermove', onPointerEvent);
      window.removeEventListener('wheel', onWheelEvent);
      window.removeEventListener('keydown', onKeyDownEvent, { capture: true });
    };
  }, []);

  // Automatic +$20,000 passive income every 15 minutes (900 seconds) while playing
  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = window.setInterval(() => {
      setPassiveIncomeElapsedSec((prevElapsed) => {
        const stepped = stepPassiveIncomeTimer(stateRef.current.money, prevElapsed, 1);
        if (stepped.payouts > 0) {
          hasSessionMutatedRef.current = true;
          setMoney((m) => m + stepped.addedMoney);
          triggerMoneyGainFeedback(stepped.addedMoney);
          const msg = pickLangText(stateRef.current.lang, {
            th: `รับเงินโบนัสอัตโนมัติ +$${stepped.addedMoney.toLocaleString()}! (ทุก 15 นาที)`,
            en: `Passive income bonus +$${stepped.addedMoney.toLocaleString()}! (Every 15 min)`,
            my: `၁၅ မိနစ်တိုင်း အပိုဆုငွေ +$${stepped.addedMoney.toLocaleString()} ရရှိပါပြီ!`,
            id: `Bonus dana otomatis +$${stepped.addedMoney.toLocaleString()}! (Setiap 15 menit)`,
            km: `ទទួលប្រាក់ឧបត្ថម្ភស្វ័យប្រវត្តិ +$${stepped.addedMoney.toLocaleString()}! (រៀងរាល់ 15 នាទី)`,
          });
          pushNotice(msg);
        }
        return stepped.nextElapsedSec;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase, pushNotice, triggerMoneyGainFeedback]);

  // Buy equipment from shop strictly into player's Backpack / Inventory (never creating ghost clones in Hotbar Slots 1-4)
  const handleBuyToInventory = useCallback(
    (catalogId: string, quantity = 1) => {
      const curr = stateRef.current;
      const res = applyBuyToInventory(curr.money, curr.inventory, catalogId, quantity);
      if (!res.ok) {
        pushNotice(
          curr.lang === 'th'
            ? res.reason || 'ไม่สามารถซื้ออุปกรณ์ได้'
            : pickLangText(curr.lang, {
                th: 'ไม่สามารถซื้ออุปกรณ์ได้',
                en: `Insufficient funds or unable to buy item ($${res.totalPrice.toLocaleString()})`,
                my: `ငွေမလုံလောက်ပါ သို့မဟုတ် ဝယ်ယူ၍မရပါ ($${res.totalPrice.toLocaleString()})`,
                id: `Saldo tidak cukup atau tidak dapat membeli ($${res.totalPrice.toLocaleString()})`,
                km: `ថវិកាមិនគ្រប់គ្រាន់ ឬមិនអាចទិញឧបករណ៍បាន ($${res.totalPrice.toLocaleString()})`,
              }),
        );
        return;
      }
      stateRef.current = {
        ...curr,
        money: res.money,
        inventory: res.inventory,
      };
      hasSessionMutatedRef.current = true;
      setMoney(res.money);
      setInventory(res.inventory);
      hasResetToCleanRef.current = false;

      audioRef.current?.unlock();
      audioRef.current?.playSfx('click');
      const item = getCatalogItem(catalogId);
      const itemName = curr.lang === 'th' ? (item?.thaiName ?? 'อุปกรณ์') : (item?.name ?? 'Equipment');
      pushNotice(
        pickLangText(curr.lang, {
          th: `ซื้อสำเร็จ! ${itemName} x${res.quantity} อยู่ในแถบ Backpack ด้านล่าง และคลังของฉันแล้ว`,
          en: `Purchased ${itemName} x${res.quantity}! Added to your Backpack & Inventory.`,
          my: `${itemName} x${res.quantity} ဝယ်ယူပြီးပါပြီ! အောက်ခြေ Backpack နှင့် ကျောပိုးအိတ်ထဲသို့ ထည့်ပြီးပါပြီ။`,
          id: `Berhasil membeli ${itemName} x${res.quantity}! Tersimpan di Backpack & Inventaris.`,
          km: `ទិញបានជោគជ័យ! ${itemName} x${res.quantity} ត្រូវបានបញ្ចូលក្នុង Backpack និងឃ្លាំងរបស់ខ្ញុំ។`,
        }),
      );
    },
    [pushNotice],
  );

  // Save completed owned speaker rig into Character Inventory Slot 1-4 (optionally packing all owned speakers cleanly into the slot)
  const handleSaveRigToCharacterSlot = useCallback(
    (slot: CharacterSlotNumber, packIntoSlot = false) => {
      const curr = stateRef.current;
      const actorOwner = curr.selfId || 'local';
      const actorClient = mpRef.current?.getClientId() || selfClientId;
      const onlineIds = new Set(curr.players.map((p) => p.id).filter(Boolean));
      const res = saveRigToCharacterSlot(curr.characterSlots, slot, curr.speakers, curr.cables, {
        packFromBuildZone: packIntoSlot,
        packAllOwned: packIntoSlot,
        ownerId: actorOwner,
        clientId: actorClient,
        onlinePlayerIds: onlineIds,
      });
      if (!res.ok || !res.saved) {
        pushNotice(
          curr.lang === 'th'
            ? res.reason || 'ยังไม่มีลำโพงของคุณที่สร้างไว้สำหรับบันทึกเข้าช่องเก็บของตัวละคร'
            : pickLangText(curr.lang, {
                th: 'ยังไม่มีลำโพงของคุณที่สร้างไว้สำหรับบันทึกเข้าช่องเก็บของตัวละคร',
                en: 'No owned speaker rig placed yet to save into Character Slots.',
                my: 'ဇာတ်ကောင်စလော့ထဲသို့ သိမ်းဆည်းရန် သင့်စပီကာအတွဲ မရှိသေးပါ။',
                id: 'Belum ada rig speaker milik Anda untuk disimpan ke Slot Karakter.',
                km: 'មិនទាន់មានឈុតបំពងសំឡេងរបស់អ្នកសម្រាប់រក្សាទុកក្នុងរន្ធតួអង្គនៅឡើយទេ។',
              }),
        );
        return;
      }
      stateRef.current = {
        ...curr,
        characterSlots: res.slots,
        targetSaveSlot: slot,
        ...(packIntoSlot
          ? {
              speakers: res.speakers,
              cables: res.cables,
              selectedSpeakerId: null,
              connectSourceId: null,
              placementCatalogId: null,
              activePlacementSlot: null,
            }
          : {}),
      };
      setCharacterSlots(res.slots);
      setTargetSaveSlot(slot);
      if (packIntoSlot) {
        if (res.packedIds.length > 0) {
          markSpeakersCleared(res.packedIds);
          mpRef.current?.sendSpeakersClear(res.packedIds, false);
        }
        setSpeakers(res.speakers);
        setCables(res.cables);
        if (res.speakers.length === 0) {
          setMixer((prev) => (prev.isPlaying ? { ...prev, isPlaying: false } : prev));
        }
        setSelectedSpeakerId(null);
        setConnectSourceId(null);
        setPlacementCatalogId(null);
        setActivePlacementSlot(null);
        engineRef.current?.resetPlacementAndDragState();
      }
      audioRef.current?.unlock();
      audioRef.current?.playSfx('place');
      pushNotice(
        packIntoSlot
          ? pickLangText(curr.lang, {
              th: `เก็บชุดลำโพง (${res.saved.nodes.length} ตู้ · ${res.saved.totalWatts}W) เข้าช่อง ${slot} เรียบร้อยแล้ว! กด "วางทั้งชุด" ได้ทุกเมื่อ`,
              en: `Packed rig (${res.saved.nodes.length} units · ${res.saved.totalWatts}W) into Slot ${slot}! Deploy full rig anytime.`,
              my: `စပီကာအတွဲ (${res.saved.nodes.length} လုံး · ${res.saved.totalWatts}W) ကို စလော့ ${slot} ထဲသို့ သိမ်းပြီးပါပြီ!`,
              id: `Rig disimpan (${res.saved.nodes.length} unit · ${res.saved.totalWatts}W) ke Slot ${slot}! Pasang kapan saja.`,
              km: `រក្សាទុកឈុតបំពងសំឡេង (${res.saved.nodes.length} ធុង · ${res.saved.totalWatts}W) ចូលរន្ធ ${slot} រួចរាល់!`,
            })
          : pickLangText(curr.lang, {
              th: `บันทึกชุดลำโพงที่สร้างเสร็จ (${res.saved.nodes.length} ตู้ · ${res.saved.totalWatts}W) ลง Hotbar ช่อง ${slot} เรียบร้อยแล้ว!`,
              en: `Saved completed rig (${res.saved.nodes.length} units · ${res.saved.totalWatts}W) to Hotbar Slot ${slot}!`,
              my: `တည်ဆောက်ပြီးစပီကာအတွဲ (${res.saved.nodes.length} လုံး · ${res.saved.totalWatts}W) ကို Hotbar စလော့ ${slot} ထဲသိမ်းပြီးပါပြီ!`,
              id: `Rig selesai (${res.saved.nodes.length} unit · ${res.saved.totalWatts}W) disimpan ke Hotbar Slot ${slot}!`,
              km: `រក្សាទុកឈុតបំពងសំឡេង (${res.saved.nodes.length} ធុង · ${res.saved.totalWatts}W) ក្នុង Hotbar រន្ធ ${slot} រួចរាល់!`,
            }),
      );
    },
    [pushNotice, markSpeakersCleared, selfClientId],
  );

  const handleClearCharacterSlot = useCallback(
    (slot: CharacterSlotNumber) => {
      setCharacterSlots((prev) => ({ ...prev, [slot]: null }));
      setActivePlacementSlot((prev) => (prev === slot ? null : prev));
      audioRef.current?.playSfx('click');
      pushNotice(
        pickLangText(stateRef.current.lang, {
          th: `ล้างรายการใน Hotbar ช่อง ${slot} แล้ว`,
          en: `Cleared Hotbar Slot ${slot}.`,
          my: `Hotbar စလော့ ${slot} ကို ရှင်းလင်းပြီးပါပြီ။`,
          id: `Hotbar Slot ${slot} dikosongkan.`,
          km: `បានសម្អាត Hotbar រន្ធ ${slot} រួចរាល់។`,
        }),
      );
    },
    [pushNotice],
  );

  // Deploy a saved Character Inventory Slot (1-4) onto any area in the 3D world (including vehicle beds)
  const handleDeployCharacterSlot = useCallback(
    (slot: CharacterSlotNumber, pos: { x: number; y: number; z: number; rotY: number }) => {
      const curr = stateRef.current;
      const slotData = curr.characterSlots[slot];
      if (!slotData) {
        pushNotice(
          pickLangText(curr.lang, {
            th: `ช่องเก็บของตัวละคร ช่องที่ ${slot} ยังว่างอยู่`,
            en: `Character Slot ${slot} is still empty.`,
            my: `ဇာတ်ကောင်စလော့ ${slot} သည် ဗလာဖြစ်နေပါသည်။`,
            id: `Slot Karakter ${slot} masih kosong.`,
            km: `រន្ធតួអង្គលេខ ${slot} នៅទំនេរនៅឡើយ។`,
          }),
        );
        setActivePlacementSlot(null);
        return;
      }
      const placementCheck = validateCharacterSlotWorldPlacement(slotData, pos);
      if (!placementCheck.ok) {
        audioRef.current?.unlock();
        audioRef.current?.playSfx('error');
        pushNotice(t(curr.lang, placementCheck.errorKey ?? 'warehouseFrontYardNoPlaceWarning'));
        return;
      }
      const res = deployCharacterSlotAtPosition(
        slotData,
        pos,
        curr.speakers,
        curr.cables,
        curr.selfId || 'local',
        mpRef.current?.getClientId() || selfClientId,
      );
      if (!res.ok) {
        pushNotice(
          curr.lang === 'th'
            ? res.reason || 'ไม่สามารถวางชุดลำโพงจากช่องเก็บของตัวละครได้'
            : pickLangText(curr.lang, {
                th: 'ไม่สามารถวางชุดลำโพงจากช่องเก็บของตัวละครได้',
                en: 'Unable to deploy speaker rig from Character Slot.',
                my: 'ဇာတ်ကောင်စလော့မှ စပီကာအတွဲကို ချထား၍မရပါ။',
                id: 'Tidak dapat memasang rig speaker dari Slot Karakter.',
                km: 'មិនអាចដាក់ឈុតបំពងសំឡេងពីរន្ធតួអង្គបានទេ។',
              }),
        );
        return;
      }
      const addedById = new Map<string, PlacedSpeaker>();
      const finalAddedSpeakers = res.addedSpeakers.map((sp) => {
        const matchedVeh = curr.vehicles.find((v) => isPointOverVehicleBed(sp.x, sp.z, v));
        const finalSp = matchedVeh ? anchorSpeakerToVehicle(sp, matchedVeh) : sp;
        addedById.set(finalSp.id, finalSp);
        return finalSp;
      });
      const finalAllSpeakers = res.speakers.map((sp) => addedById.get(sp.id) ?? sp);

      hasResetToCleanRef.current = false;
      hasSessionMutatedRef.current = true;
      unmarkSpeakersCleared(finalAddedSpeakers.map((s) => s.id));
      stateRef.current = {
        ...curr,
        speakers: finalAllSpeakers,
        cables: res.cables,
        selectedSpeakerId: finalAddedSpeakers.length > 0 ? finalAddedSpeakers[0].id : curr.selectedSpeakerId,
        activePlacementSlot: null,
      };
      setSpeakers(finalAllSpeakers);
      setCables(res.cables);
      if (finalAddedSpeakers.length > 0) {
        setSelectedSpeakerId(finalAddedSpeakers[0].id);
      }
      setActivePlacementSlot(null);
      audioRef.current?.unlock();
      audioRef.current?.playSfx('place');
      for (const sp of finalAddedSpeakers) {
        mpRef.current?.sendSpeakerAdd(sp);
      }
      for (const cab of res.addedCables) {
        mpRef.current?.sendCableAdd(cab);
      }
      pushNotice(
        pickLangText(curr.lang, {
          th: `วางชุดลำโพงจาก Hotbar ช่อง ${slot} (${finalAddedSpeakers.length} ตู้ · ${slotData.totalWatts}W) สำเร็จ!`,
          en: `Deployed rig from Hotbar Slot ${slot} (${finalAddedSpeakers.length} units · ${slotData.totalWatts}W)!`,
          my: `Hotbar စလော့ ${slot} မှ စပီကာအတွဲ (${finalAddedSpeakers.length} လုံး · ${slotData.totalWatts}W) ချထားပြီးပါပြီ!`,
          id: `Rig dari Hotbar Slot ${slot} (${finalAddedSpeakers.length} unit · ${slotData.totalWatts}W) terpasang!`,
          km: `ដាក់ឈុតបំពងសំឡេងពី Hotbar រន្ធ ${slot} (${finalAddedSpeakers.length} ធុង · ${slotData.totalWatts}W) បានជោគជ័យ!`,
        }),
      );
    },
    [pushNotice, selfClientId, unmarkSpeakersCleared],
  );

  // Place equipment from Inventory onto the 3D scene (inside the red build zone, onto a truck bed, or anywhere in the world except front yard)
  const handlePlaceSpeaker = useCallback(
    (catalogId: string, pos: { x: number; y: number; z: number; rotY: number }) => {
      const curr = stateRef.current;
      const placementCheck = validateWorldSpeakerPlacement({
        x: pos.x,
        z: pos.z,
        catalogId,
        batchQty: 1,
        rotY: pos.rotY,
        restrictToBuildZone: false,
      });
      if (!placementCheck.ok) {
        audioRef.current?.unlock();
        audioRef.current?.playSfx('error');
        pushNotice(t(curr.lang, placementCheck.errorKey ?? 'warehouseFrontYardNoPlaceWarning'));
        return;
      }
      const placingMeta = getCatalogItem(catalogId);
      const isPlacingAmp = placingMeta?.category === 'amp';
      const resolvedAmpBands = isPlacingAmp ? sanitizeAmpBands(curr.pendingAmpBands, catalogId) : [];
      let newSpeaker: PlacedSpeaker = {
        id: `sp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        catalogId,
        ownerId: curr.selfId || 'local',
        clientId: mpRef.current?.getClientId() || selfClientId,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        rotY: pos.rotY,
        ...(isPlacingAmp ? { ampBands: resolvedAmpBands } : {}),
      };
      const matchedVehicle = curr.vehicles.find((v) => isPointOverVehicleBed(newSpeaker.x, newSpeaker.z, v));
      if (matchedVehicle) {
        newSpeaker = anchorSpeakerToVehicle(newSpeaker, matchedVehicle);
      }
      const res = applyPlaceFromInventory(curr.inventory, curr.speakers, newSpeaker);
      if (!res.ok) {
        pushNotice(
          curr.lang === 'th'
            ? res.reason || 'ยังไม่มีอุปกรณ์รุ่นนี้ในช่องเก็บของ'
            : pickLangText(curr.lang, {
                th: 'ยังไม่มีอุปกรณ์รุ่นนี้ในช่องเก็บของ',
                en: 'Out of stock in your inventory — please buy first.',
                my: 'သင့်အိတ်ထဲတွင် ဤပစ္စည်းမရှိသေးပါ — ဦးစွာဝယ်ယူပါ။',
                id: 'Stok tidak tersedia di inventaris — silakan beli dulu.',
                km: 'មិនទាន់មានឧបករណ៍នេះក្នុងឃ្លាំងទេ — សូមទិញជាមុនសិន។',
              }),
        );
        setPlacementCatalogId(null);
        return;
      }
      hasResetToCleanRef.current = false;
      hasSessionMutatedRef.current = true;
      unmarkSpeakersCleared([newSpeaker.id]);
      const actorOwner = curr.selfId || 'local';
      const actorClient = mpRef.current?.getClientId() || selfClientId;
      const autoConn =
        isPlacingAmp && resolvedAmpBands.length === 0
          ? { cables: curr.cables, added: [] as CableConnection[] }
          : autoConnectMatchingRigCables(res.speakers, curr.cables, newSpeaker.id, actorOwner, actorClient);
      const nextCables = autoConn.added.length > 0 ? autoConn.cables : curr.cables;
      const nextPlacementCatalogId =
        (res.inventory[catalogId] ?? 0) <= 0 ? null : curr.placementCatalogId;
      // Keep selection cleared while continuous placement still has stock so the move gizmo never steals the next tap
      const nextSelectedSpeakerId = nextPlacementCatalogId ? null : newSpeaker.id;
      stateRef.current = {
        ...curr,
        inventory: res.inventory,
        speakers: res.speakers,
        cables: nextCables,
        selectedSpeakerId: nextSelectedSpeakerId,
        placementCatalogId: nextPlacementCatalogId,
      };
      setInventory(res.inventory);
      setSpeakers(res.speakers);
      if (autoConn.added.length > 0) {
        setCables(autoConn.cables);
        for (const cab of autoConn.added) {
          mpRef.current?.sendCableAdd(cab);
        }
      }
      setSelectedSpeakerId(nextSelectedSpeakerId);
      // Exit placement mode once stock of this item hits 0
      if ((res.inventory[catalogId] ?? 0) <= 0) {
        setPlacementCatalogId(null);
      }
      audioRef.current?.unlock();
      audioRef.current?.playSfx(autoConn.added.length > 0 ? 'connect' : 'place');
      mpRef.current?.sendSpeakerAdd(newSpeaker);
      pushNotice(
        isPlacingAmp
          ? resolvedAmpBands.length > 0
            ? pickLangText(curr.lang, {
                th: `วางเพาเวอร์แอมป์ (ย่าน ${resolvedAmpBands.join('+').toUpperCase()}) สำเร็จ!${autoConn.added.length > 0 ? ` เชื่อมต่อสายอัตโนมัติ ${autoConn.added.length} เส้น` : ''}`,
                en: `Power Amp placed (${resolvedAmpBands.join('+').toUpperCase()})!${autoConn.added.length > 0 ? ` Auto-wired ${autoConn.added.length} cables` : ''}`,
                my: `ပါဝါအမ်ပလီဖိုင်ယာ (${resolvedAmpBands.join('+').toUpperCase()}) ချပြီးပါပြီ!${autoConn.added.length > 0 ? ` ကြိုး ${autoConn.added.length} ချောင်း အလိုအလျောက်ချိတ်ပြီး` : ''}`,
                id: `Power Amp terpasang (${resolvedAmpBands.join('+').toUpperCase()})!${autoConn.added.length > 0 ? ` Terhubung otomatis ${autoConn.added.length} kabel` : ''}`,
                km: `ដាក់អំភ្លីភ្លើង (${resolvedAmpBands.join('+').toUpperCase()}) បានជោគជ័យ!${autoConn.added.length > 0 ? ` ភ្ជាប់ខ្សែស្វ័យប្រវត្តិ ${autoConn.added.length} ខ្សែ` : ''}`,
              })
            : pickLangText(curr.lang, {
                th: 'วางเพาเวอร์แอมป์แล้ว! กรุณากดเลือกโหมด Low / Mid / Horn / High ด้านล่างเพื่อเปิดเสียงและไฟตามจังหวะเพลง',
                en: 'Power Amp placed! Select Low / Mid / Horn / High bands below to enable audio & beat LEDs.',
                my: 'ပါဝါအမ်ပလီဖိုင်ယာ ချပြီးပါပြီ! အသံနှင့် မီးများဖွင့်ရန် အောက်မှ Low / Mid / Horn / High ရွေးပါ။',
                id: 'Power Amp terpasang! Pilih mode Low / Mid / Horn / High di bawah untuk mengaktifkan suara & lampu.',
                km: 'ដាក់អំភ្លីភ្លើងរួចហើយ! សូមជ្រើស Low / Mid / Horn / High ខាងក្រោមដើម្បីបើកសំឡេង និងភ្លើងតាមចង្វាក់។',
              })
          : autoConn.added.length > 0
            ? pickLangText(curr.lang, {
                th: `วางลำโพงและเชื่อมต่อสายเข้าเพาเวอร์แอมป์อัตโนมัติ ${autoConn.added.length} เส้น!`,
                en: `Speaker placed & auto-wired ${autoConn.added.length} cable(s) to Power Amp!`,
                my: `စပီကာချပြီး ပါဝါအမ်သို့ ကြိုး ${autoConn.added.length} ချောင်း အလိုအလျောက်ချိတ်ပြီး!`,
                id: `Speaker terpasang & terhubung otomatis ${autoConn.added.length} kabel ke Power Amp!`,
                km: `ដាក់បំពងសំឡេង និងភ្ជាប់ខ្សែទៅអំភ្លីស្វ័យប្រវត្តិ ${autoConn.added.length} ខ្សែ!`,
              })
            : matchedVehicle
              ? pickLangText(curr.lang, {
                  th: 'วางอุปกรณ์บนท้ายรถและเชื่อมต่อสมอเรือเรียบร้อย! ขับรถเคลื่อนที่ได้ทันที',
                  en: 'Gear placed & anchored to truck bed! Ready to drive immediately.',
                  my: 'ကားနောက်ခန်းပေါ် တပ်ဆင်ချိတ်ဆက်ပြီးပါပြီ! ချက်ချင်းမောင်းနိုင်ပါပြီ။',
                  id: 'Perangkat terpasang & tertambat di bak truk! Siap dikendarai langsung.',
                  km: 'ដាក់ឧបករណ៍លើគូទឡាន និងភ្ជាប់យុថ្ការួចរាល់! អាចបើកបរបានភ្លាម។',
                })
              : pickLangText(curr.lang, {
                  th: 'วางชุดเครื่องเสียงสำเร็จ! กดบันทึกเข้าช่องเก็บของตัวละคร 1–4 หรือเปิดเพลงทดสอบได้ทันที',
                  en: 'Audio gear placed! Save to Character Slots 1–4 or start testing music.',
                  my: 'စပီကာချထားပြီးပါပြီ! စလော့ ၁–၄ ထဲသိမ်းနိုင်သည် သို့မဟုတ် သီချင်းစမ်းဖွင့်နိုင်သည်။',
                  id: 'Perangkat audio terpasang! Simpan ke Slot Karakter 1–4 atau langsung tes musik.',
                  km: 'ដាក់ឧបករណ៍សំឡេងជោគជ័យ! រក្សាទុកក្នុងរន្ធ 1–4 ឬសាកល្បងចាក់ភ្លេងភ្លាម។',
                }),
      );
    },
    [pushNotice, selfClientId, unmarkSpeakersCleared],
  );

  // Core connect handler
  const handleConnectClick = useCallback(
    (targetSpeakerId: string) => {
      const curr = stateRef.current;
      if (!curr.connectSourceId) return;
      const res = applyConnectSpeakers(
        curr.speakers,
        curr.cables,
        curr.connectSourceId,
        targetSpeakerId,
        curr.selfId || 'local',
      );
      if (res.added) {
        setCables(res.cables);
        mpRef.current?.sendCableAdd(res.added);
        audioRef.current?.playSfx('connect');
        pushNotice(
          pickLangText(curr.lang, {
            th: 'เชื่อมต่อสาย Speakon สำเร็จ!',
            en: 'Speakon cable connected!',
            my: 'Speakon ကြိုးချိတ်ဆက်ပြီးပါပြီ!',
            id: 'Kabel Speakon terhubung!',
            km: 'ភ្ជាប់ខ្សែ Speakon បានជោគជ័យ!',
          }),
        );
      } else if (res.reason) {
        pushNotice(
          curr.lang === 'th'
            ? res.reason
            : pickLangText(curr.lang, {
                th: res.reason,
                en: 'Cannot connect cable between these units.',
                my: 'ဤစက်များကြား ကြိုးချိတ်ဆက်၍မရပါ။',
                id: 'Tidak dapat menghubungkan kabel antar unit ini.',
                km: 'មិនអាចភ្ជាប់ខ្សែរវាងឧបករណ៍ទាំងនេះបានទេ។',
              }),
        );
      }
      setConnectSourceId(null);
    },
    [pushNotice],
  );

  const handleSelectCatalogForBuild = useCallback(
    (catalogId: string | null, qty = 1) => {
      const curr = stateRef.current;
      if (!catalogId) {
        setBuildCatalogId(null);
        setGhostValidInZone(true);
        return;
      }
      if (!curr.inSpeakerBuildZone) {
        audioRef.current?.unlock();
        audioRef.current?.playSfx('error');
        pushNotice(t(curr.lang, 'buildZoneOnlyWarning'));
        return;
      }
      const safeQty = Math.max(1, Math.min(4, Math.floor(qty || 1)));
      setPlacementCatalogId(null);
      setActivePlacementSlot(null);
      setSelectedSpeakerId(null);
      setConnectSourceId(null);
      setBuildCatalogId(catalogId);
      setBuildBatchQty(safeQty);
      audioRef.current?.unlock();
      audioRef.current?.playSfx('click');
    },
    [pushNotice],
  );

  const handleStageBuildInZone = useCallback(
    (catalogId: string, pos: { x: number; y: number; z: number; rotY: number }, qty = 1) => {
      const curr = stateRef.current;
      const check = validateWarehouseSpeakerBuildPlacement(pos.x, pos.z, catalogId, qty, pos.rotY);
      if (!check.ok) {
        audioRef.current?.unlock();
        audioRef.current?.playSfx('error');
        pushNotice(t(curr.lang, 'outOfBuildZonePlaceWarning'));
        return;
      }
      const res = createDraftBuildSpeakers(
        catalogId,
        pos,
        qty,
        curr.selfId || 'local',
        mpRef.current?.getClientId() || selfClientId,
        curr.pendingAmpBands,
      );
      if (!res.ok || res.addedSpeakers.length === 0) {
        audioRef.current?.unlock();
        audioRef.current?.playSfx('error');
        pushNotice(curr.lang === 'th' ? res.reason || t(curr.lang, 'outOfBuildZonePlaceWarning') : t(curr.lang, 'outOfBuildZonePlaceWarning'));
        return;
      }
      const nextDrafts = [...curr.draftSpeakers, ...res.addedSpeakers];
      const addedIds = res.addedSpeakers.map((s) => s.id);
      setDraftUndoStack((prev) => pushDraftUndoSnapshot(prev, curr.draftSpeakers));
      stateRef.current = {
        ...curr,
        draftSpeakers: nextDrafts,
        buildCatalogId: null,
        selectedSpeakerId: addedIds[0] ?? null,
      };
      setDraftSpeakers(nextDrafts);
      setBuildCatalogId(null);
      setGhostValidInZone(true);
      setSelectedSpeakerId(addedIds[0] ?? null);
      setStudioSelectedIds(addedIds[0] ? [addedIds[0]] : []);
      setCheckoutReceipt(null);
      audioRef.current?.unlock();
      audioRef.current?.playSfx('place');
      pushNotice(
        pickLangText(curr.lang, {
          th: `วางงานร่าง +${addedIds.length} ชิ้นแล้ว (กด "ซื้อ" ด้านขวาเมื่อพร้อม)`,
          en: `Staged +${addedIds.length} unit(s) — click Buy when ready`,
          my: `မူကြမ်း +${addedIds.length} ခုချပြီးပါပြီ (ဝယ်ရန် ညာဘက်နှိပ်ပါ)`,
          id: `Ditambahkan +${addedIds.length} unit — klik Beli saat siap`,
          km: `បានដាក់ព្រាង +${addedIds.length} គ្រឿង — ចុចទិញពេលរួចរាល់`,
        }),
      );
    },
    [pushNotice, selfClientId],
  );

  const handleQuickBuildInZone = useCallback(
    (catalogId: string, qty = 1) => {
      const curr = stateRef.current;
      if (!curr.inSpeakerBuildZone) {
        audioRef.current?.unlock();
        audioRef.current?.playSfx('error');
        pushNotice(t(curr.lang, 'buildZoneOnlyWarning'));
        return;
      }
      const useCurrentGhost = curr.buildCatalogId === catalogId;
      const suggested = engineRef.current?.getSuggestedPlacementPos(useCurrentGhost) ?? {
        x: WAREHOUSE_BUILD_ZONE.centerX,
        y: WAREHOUSE_BUILD_ZONE.floorY,
        z: WAREHOUSE_BUILD_ZONE.centerZ,
        rotY: 0,
      };
      handleStageBuildInZone(catalogId, suggested, qty);
    },
    [handleStageBuildInZone, pushNotice],
  );

  const handleConfirmBuildCheckout = useCallback(
    (destination: SpeakerBuildCheckoutDestination, slot: CharacterSlotNumber) => {
      const curr = stateRef.current;
      const actorOwner = curr.selfId || 'local';
      const actorClient = mpRef.current?.getClientId() || selfClientId;
      const res = applySpeakerBuildCheckoutToBackpack({
        money: curr.money,
        inventory: curr.inventory,
        characterSlots: curr.characterSlots,
        speakers: curr.speakers,
        cables: curr.cables,
        draftSpeakers: curr.draftSpeakers,
        destination,
        targetSlot: slot,
        ownerId: actorOwner,
        clientId: actorClient,
      });
      if (!res.ok) {
        audioRef.current?.unlock();
        audioRef.current?.playSfx('error');
        pushNotice(curr.lang === 'th' ? res.reason || t(curr.lang, 'checkoutInsufficientFunds') : t(curr.lang, 'checkoutInsufficientFunds'));
        return;
      }

      let nextSpeakers = res.speakers;
      let nextCables = res.cables;
      const extraAddedCables: CableConnection[] = [];
      for (const addedSp of res.addedSpeakers) {
        const autoConn = autoConnectMatchingRigCables(
          nextSpeakers,
          nextCables,
          addedSp.id,
          actorOwner,
          actorClient,
        );
        if (autoConn.added.length > 0) {
          nextCables = autoConn.cables;
          extraAddedCables.push(...autoConn.added);
        }
      }

      hasResetToCleanRef.current = false;
      hasSessionMutatedRef.current = true;
      if (res.addedSpeakers.length > 0) {
        unmarkSpeakersCleared(res.addedSpeakers.map((s) => s.id));
        for (const sp of res.addedSpeakers) {
          mpRef.current?.sendSpeakerAdd(sp);
        }
      }
      for (const cab of [...res.addedCables, ...extraAddedCables]) {
        mpRef.current?.sendCableAdd(cab);
      }

      stateRef.current = {
        ...curr,
        money: res.money,
        inventory: res.inventory,
        characterSlots: res.characterSlots,
        speakers: nextSpeakers,
        cables: nextCables,
        draftSpeakers: [],
        buildCatalogId: null,
        selectedSpeakerId: null,
      };

      setMoney(res.money);
      setInventory(res.inventory);
      setCharacterSlots(res.characterSlots);
      setSpeakers(nextSpeakers);
      setCables(nextCables);
      setDraftSpeakers([]);
      setBuildCatalogId(null);
      setSelectedSpeakerId(null);
      setTargetSaveSlot(slot);

      const itemNames = res.summary.items.map(
        (line) => `${curr.lang === 'th' ? line.thaiName : line.name} ×${line.quantity}`,
      );
      setCheckoutReceipt({
        totalPrice: res.summary.totalPrice,
        totalUnits: res.summary.totalUnits,
        totalWatts: res.summary.totalWatts,
        destination,
        packedSlot: res.packedSlot,
        itemNames,
      });

      audioRef.current?.unlock();
      audioRef.current?.playSfx('money');
      audioRef.current?.playSfx('place');
      pushNotice(`${t(curr.lang, 'checkoutSuccessTitle')} (-$${res.summary.totalPrice.toLocaleString()})`);
    },
    [pushNotice, selfClientId, unmarkSpeakersCleared],
  );

  const handleCloseCheckoutAfterSuccess = useCallback(() => {
    setCheckoutModalOpen(false);
    setCheckoutReceipt(null);
    setDockModeRequest((prev) => ({ mode: 'inventory', seq: prev.seq + 1 }));
    setShopCollapsed(false);
  }, []);

  const handleTogglePendingAmpBand = useCallback((band: AmpBand) => {
    setPendingAmpBands((prev) => {
      const next = toggleAmpBandSelection(prev, band);
      stateRef.current.pendingAmpBands = next;
      return next;
    });
    audioRef.current?.unlock();
    audioRef.current?.playSfx('click');
  }, []);

  const handleToggleDraftAmpBand = useCallback((catalogId: string, band: AmpBand) => {
    setDraftSpeakers((prev) => {
      const res = applyUpdateDraftCatalogAmpBands(prev, catalogId, band);
      stateRef.current.draftSpeakers = res.draftSpeakers;
      return res.draftSpeakers;
    });
    audioRef.current?.unlock();
    audioRef.current?.playSfx('click');
  }, []);

  const handleRemoveCatalogFromDraft = useCallback((catalogId: string) => {
    setDraftSpeakers((prev) => {
      const next = prev.filter((sp) => sp.catalogId !== catalogId);
      if (next.length === 0) {
        setCheckoutModalOpen(false);
      }
      return next;
    });
    audioRef.current?.playSfx('click');
  }, []);

  const handleClearDraftBuild = useCallback(() => {
    const curr = stateRef.current;
    if (curr.draftSpeakers.length > 0) {
      setDraftUndoStack((prev) => pushDraftUndoSnapshot(prev, curr.draftSpeakers));
    }
    setDraftSpeakers([]);
    setBuildCatalogId(null);
    setCheckoutModalOpen(false);
    setCheckoutReceipt(null);
    setSelectedSpeakerId((prev) => (prev && prev.startsWith('draft_') ? null : prev));
    setStudioSelectedIds((prev) => prev.filter((id) => !id.startsWith('draft_')));
    audioRef.current?.playSfx('click');
  }, []);

  const handleStudioUndo = useCallback(() => {
    setDraftUndoStack((prevStack) => {
      const { nextStack, restored } = popDraftUndoSnapshot(prevStack);
      if (restored !== null) {
        stateRef.current.draftSpeakers = restored;
        setDraftSpeakers(restored);
        const stillHasSelected =
          stateRef.current.selectedSpeakerId &&
          restored.some((s) => s.id === stateRef.current.selectedSpeakerId);
        if (!stillHasSelected && stateRef.current.selectedSpeakerId?.startsWith('draft_')) {
          setSelectedSpeakerId(restored[restored.length - 1]?.id ?? null);
          setStudioSelectedIds(restored.length > 0 ? [restored[restored.length - 1].id] : []);
        }
        audioRef.current?.unlock();
        audioRef.current?.playSfx('click');
        pushNotice(
          pickLangText(stateRef.current.lang, {
            th: 'ย้อนกลับ 1 ขั้นตอนแล้ว (UNDO)',
            en: 'Undid last draft action',
            my: 'နောက်ဆုံးလုပ်ဆောင်ချက် ပြန်ဖျက်ပြီး',
            id: 'Langkah terakhir dibatalkan',
            km: 'បានត្រឡប់សកម្មភាពចុងក្រោយ',
          }),
        );
      }
      return nextStack;
    });
  }, [pushNotice]);

  const handleDuplicateSelected = useCallback(() => {
    const curr = stateRef.current;
    const ids =
      studioMultiSelect && studioSelectedIds.length > 0
        ? studioSelectedIds
        : curr.selectedSpeakerId
          ? [curr.selectedSpeakerId]
          : [];
    if (ids.length === 0) return;

    const idSet = new Set(ids);
    const matchingDrafts = curr.draftSpeakers.filter((s) => idSet.has(s.id));
    if (matchingDrafts.length > 0) {
      if (curr.draftSpeakers.length + matchingDrafts.length > WAREHOUSE_STUDIO_MAX_UNITS) {
        audioRef.current?.playSfx('error');
        pushNotice(
          pickLangText(curr.lang, {
            th: `เกินจำนวนสูงสุด ${WAREHOUSE_STUDIO_MAX_UNITS} ชิ้นในโกดัง`,
            en: `Max ${WAREHOUSE_STUDIO_MAX_UNITS} units reached`,
            my: `အများဆုံး ${WAREHOUSE_STUDIO_MAX_UNITS} ခုပြည့်ပါပြီ`,
            id: `Maksimal ${WAREHOUSE_STUDIO_MAX_UNITS} unit tercapai`,
            km: `ដល់ចំនួនអតិបរមា ${WAREHOUSE_STUDIO_MAX_UNITS} ហើយ`,
          }),
        );
        return;
      }
      setDraftUndoStack((prev) => pushDraftUndoSnapshot(prev, curr.draftSpeakers));
      const clones = matchingDrafts.map((src) =>
        duplicateSpeakerInWarehouse(src, studioSnapStep, 0, 'draft_'),
      );
      const nextDrafts = [...curr.draftSpeakers, ...clones];
      stateRef.current.draftSpeakers = nextDrafts;
      setDraftSpeakers(nextDrafts);
      const cloneIds = clones.map((c) => c.id);
      setSelectedSpeakerId(cloneIds[0] ?? null);
      setStudioSelectedIds(cloneIds);
      audioRef.current?.unlock();
      audioRef.current?.playSfx('place');
      pushNotice(
        pickLangText(curr.lang, {
          th: `ก็อปปี้แล้ว +${clones.length} ชิ้น`,
          en: `Duplicated +${clones.length} unit(s)`,
          my: `ကူးယူပြီး +${clones.length} ခု`,
          id: `Diduplikat +${clones.length} unit`,
          km: `បានចម្លង +${clones.length} គ្រឿង`,
        }),
      );
      return;
    }

    // If an owned speaker is selected inside the warehouse, duplicate it into the draft cart ready to buy
    const matchingOwned = curr.speakers.filter((s) => idSet.has(s.id));
    if (matchingOwned.length > 0 && curr.inSpeakerBuildZone) {
      setDraftUndoStack((prev) => pushDraftUndoSnapshot(prev, curr.draftSpeakers));
      const clones = matchingOwned.map((src) =>
        duplicateSpeakerInWarehouse(
          {
            ...src,
            anchoredVehicleId: undefined,
            anchoredLocalX: undefined,
            anchoredLocalY: undefined,
            anchoredLocalZ: undefined,
            anchoredLocalRotY: undefined,
          },
          studioSnapStep,
          0,
          'draft_',
        ),
      );
      const nextDrafts = [...curr.draftSpeakers, ...clones];
      stateRef.current.draftSpeakers = nextDrafts;
      setDraftSpeakers(nextDrafts);
      setStudioEditPurchased(false);
      setSelectedSpeakerId(clones[0].id);
      setStudioSelectedIds(clones.map((c) => c.id));
      audioRef.current?.unlock();
      audioRef.current?.playSfx('place');
      pushNotice(
        pickLangText(curr.lang, {
          th: `ก็อปปี้เข้ารายการงานร่าง +${clones.length} ชิ้น (กดซื้อเพื่อยืนยัน)`,
          en: `Cloned +${clones.length} into draft — click Buy to checkout`,
          my: `မူကြမ်းထဲကူးယူပြီး +${clones.length} ခု`,
          id: `Disalin ke draf +${clones.length} unit`,
          km: `ចម្លងទៅព្រាង +${clones.length} គ្រឿង`,
        }),
      );
    }
  }, [studioMultiSelect, studioSelectedIds, studioSnapStep, pushNotice]);

  const studioMultiSelectRef = useRef<boolean>(studioMultiSelect);
  studioMultiSelectRef.current = studioMultiSelect;

  const getActiveStudioTargetIds = useCallback((): string[] => {
    const curr = stateRef.current;
    const raw =
      studioMultiSelect && studioSelectedIds.length > 0
        ? studioSelectedIds
        : curr.selectedSpeakerId
          ? [curr.selectedSpeakerId]
          : [];
    if (studioEditPurchased) {
      return raw.filter((id) => !id.startsWith('draft_'));
    }
    const hasDraftMatch = raw.some((id) => id.startsWith('draft_'));
    if (hasDraftMatch) return raw.filter((id) => id.startsWith('draft_'));
    return raw;
  }, [studioMultiSelect, studioSelectedIds, studioEditPurchased]);

  const handleStudioNudge = useCallback(
    (delta: { dx?: number; dy?: number; dz?: number; dRotY?: number }) => {
      const targetIds = getActiveStudioTargetIds();
      if (targetIds.length === 0) return;
      const idSet = new Set(targetIds);
      const curr = stateRef.current;
      const hasDraft = targetIds.some((id) => id.startsWith('draft_'));
      if (hasDraft) {
        setDraftUndoStack((prev) => pushDraftUndoSnapshot(prev, curr.draftSpeakers));
        setDraftSpeakers((prev) => {
          const next = applyBatchMoveSpeakers(prev, idSet, delta, true);
          stateRef.current.draftSpeakers = next;
          return next;
        });
        audioRef.current?.playSfx('click');
        return;
      }
      const actorOwner = curr.selfId || 'local';
      const actorClient = mpRef.current?.getClientId() || selfClientId;
      const onlineIds = new Set(curr.players.map((p) => p.id).filter(Boolean));
      setSpeakers((prev) => {
        const ownedSet = new Set<string>();
        for (const sp of prev) {
          if (idSet.has(sp.id) && isSpeakerOwner(sp, actorOwner, actorClient, onlineIds)) {
            ownedSet.add(sp.id);
          }
        }
        if (ownedSet.size === 0) return prev;
        let next = applyBatchMoveSpeakers(prev, ownedSet, delta, false);
        for (const sp of next) {
          if (!ownedSet.has(sp.id)) continue;
          let finalSp = sp;
          if (sp.anchoredVehicleId) {
            const veh = stateRef.current.vehicles.find((v) => v.id === sp.anchoredVehicleId);
            if (veh) {
              finalSp = anchorSpeakerToVehicle(sp, veh);
              next = next.map((x) => (x.id === sp.id ? finalSp : x));
            }
          }
          mpRef.current?.sendSpeakerUpdate(finalSp);
        }
        return next;
      });
      audioRef.current?.playSfx('click');
    },
    [getActiveStudioTargetIds, selfClientId],
  );

  const handleStudioSnapFloor = useCallback(() => {
    const targetIds = getActiveStudioTargetIds();
    if (targetIds.length === 0) return;
    const idSet = new Set(targetIds);
    const curr = stateRef.current;
    if (targetIds.some((id) => id.startsWith('draft_'))) {
      setDraftUndoStack((prev) => pushDraftUndoSnapshot(prev, curr.draftSpeakers));
      setDraftSpeakers((prev) => {
        const next = applyBatchSnapFloor(prev, idSet, WAREHOUSE_BUILD_ZONE.floorY);
        stateRef.current.draftSpeakers = next;
        return next;
      });
      audioRef.current?.playSfx('place');
      return;
    }
    const actorOwner = curr.selfId || 'local';
    const actorClient = mpRef.current?.getClientId() || selfClientId;
    const onlineIds = new Set(curr.players.map((p) => p.id).filter(Boolean));
    setSpeakers((prev) => {
      const ownedSet = new Set<string>();
      for (const sp of prev) {
        if (idSet.has(sp.id) && isSpeakerOwner(sp, actorOwner, actorClient, onlineIds)) {
          ownedSet.add(sp.id);
        }
      }
      if (ownedSet.size === 0) return prev;
      const next = applyBatchSnapFloor(prev, ownedSet, WAREHOUSE_BUILD_ZONE.floorY);
      for (const sp of next) {
        if (ownedSet.has(sp.id)) mpRef.current?.sendSpeakerUpdate(sp);
      }
      return next;
    });
    audioRef.current?.playSfx('place');
  }, [getActiveStudioTargetIds, selfClientId]);

  const handleStudioResetRotation = useCallback(() => {
    const targetIds = getActiveStudioTargetIds();
    if (targetIds.length === 0) return;
    const idSet = new Set(targetIds);
    const curr = stateRef.current;
    if (targetIds.some((id) => id.startsWith('draft_'))) {
      setDraftUndoStack((prev) => pushDraftUndoSnapshot(prev, curr.draftSpeakers));
      setDraftSpeakers((prev) => {
        const next = applyBatchResetRotation(prev, idSet);
        stateRef.current.draftSpeakers = next;
        return next;
      });
      audioRef.current?.playSfx('click');
      return;
    }
    const actorOwner = curr.selfId || 'local';
    const actorClient = mpRef.current?.getClientId() || selfClientId;
    const onlineIds = new Set(curr.players.map((p) => p.id).filter(Boolean));
    setSpeakers((prev) => {
      const ownedSet = new Set<string>();
      for (const sp of prev) {
        if (idSet.has(sp.id) && isSpeakerOwner(sp, actorOwner, actorClient, onlineIds)) {
          ownedSet.add(sp.id);
        }
      }
      if (ownedSet.size === 0) return prev;
      const next = applyBatchResetRotation(prev, ownedSet);
      for (const sp of next) {
        if (ownedSet.has(sp.id)) mpRef.current?.sendSpeakerUpdate(sp);
      }
      return next;
    });
    audioRef.current?.playSfx('click');
  }, [getActiveStudioTargetIds, selfClientId]);

  const persistCurrentStateRef = useRef<(slotId: SaveSlotId) => number | null>(() => null);

  const handleStudioDelete = useCallback(() => {
    const targetIds = getActiveStudioTargetIds();
    if (targetIds.length === 0) return;
    const idSet = new Set(targetIds);
    const curr = stateRef.current;
    if (targetIds.some((id) => id.startsWith('draft_'))) {
      setDraftUndoStack((prev) => pushDraftUndoSnapshot(prev, curr.draftSpeakers));
      setDraftSpeakers((prev) => {
        const next = prev.filter((s) => !idSet.has(s.id));
        stateRef.current.draftSpeakers = next;
        return next;
      });
      setSelectedSpeakerId(null);
      setStudioSelectedIds([]);
      setConnectSourceId(null);
      audioRef.current?.playSfx('click');
      return;
    }
    // Owned speaker delete (single or batch)
    const actorOwner = curr.selfId || 'local';
    const actorClient = mpRef.current?.getClientId() || selfClientId;
    const onlineIds = new Set(curr.players.map((p) => p.id).filter(Boolean));
    let moneyAcc = curr.money;
    let speakersAcc = curr.speakers;
    let cablesAcc = curr.cables;
    const deletedIds: string[] = [];
    for (const id of targetIds) {
      const sp = speakersAcc.find((s) => s.id === id);
      if (!sp || !isSpeakerOwner(sp, actorOwner, actorClient, onlineIds)) continue;
      const res = applyDeleteSpeaker(moneyAcc, speakersAcc, cablesAcc, id);
      moneyAcc = res.money;
      speakersAcc = res.speakers;
      cablesAcc = res.cables;
      deletedIds.push(id);
    }
    if (deletedIds.length === 0) return;
    stateRef.current = {
      ...curr,
      money: moneyAcc,
      speakers: speakersAcc,
      cables: cablesAcc,
      selectedSpeakerId: null,
      connectSourceId: null,
    };
    hasSessionMutatedRef.current = true;
    markSpeakersCleared(deletedIds);
    setMoney(moneyAcc);
    setSpeakers(speakersAcc);
    setCables(cablesAcc);
    setSelectedSpeakerId(null);
    setStudioSelectedIds([]);
    setConnectSourceId(null);
    if (speakersAcc.length === 0) {
      setMixer((prev) => (prev.isPlaying ? { ...prev, isPlaying: false } : prev));
    }
    persistCurrentStateRef.current('auto');
    for (const id of deletedIds) mpRef.current?.sendSpeakerRemove(id);
    audioRef.current?.playSfx('money');
  }, [getActiveStudioTargetIds, selfClientId, markSpeakersCleared]);

  const handleStudioConfirm = useCallback(() => {
    if (selectedSpeakerId || studioSelectedIds.length > 0) {
      setSelectedSpeakerId(null);
      setStudioSelectedIds([]);
      setConnectSourceId(null);
      audioRef.current?.playSfx('place');
      pushNotice(
        pickLangText(stateRef.current.lang, {
          th: 'ยืนยันตำแหน่งเรียบร้อย',
          en: 'Position confirmed',
          my: 'နေရာအတည်ပြုပြီး',
          id: 'Posisi dikonfirmasi',
          km: 'បានបញ្ជាក់ទីតាំង',
        }),
      );
      return;
    }
    if (stateRef.current.draftSpeakers.length > 0) {
      setCheckoutReceipt(null);
      setCheckoutModalOpen(true);
      audioRef.current?.playSfx('click');
    }
  }, [selectedSpeakerId, studioSelectedIds, pushNotice]);

  const studioShortcutRef = useRef({
    onDuplicate: handleDuplicateSelected,
    onUndo: handleStudioUndo,
  });
  studioShortcutRef.current = {
    onDuplicate: handleDuplicateSelected,
    onUndo: handleStudioUndo,
  };

  const engineHandlersRef = useRef({
    handlePlaceSpeaker,
    handleStageBuildInZone,
    handleDeployCharacterSlot,
    handleConnectClick,
  });
  engineHandlersRef.current = {
    handlePlaceSpeaker,
    handleStageBuildInZone,
    handleDeployCharacterSlot,
    handleConnectClick,
  };

  // Initialize Web Audio DSP and Real WebSocket Multiplayer ONCE
  useEffect(() => {
    const audio = new SoundSystemAudioEngine();
    audio.setOnTrackAutoAdvance((nextTrackId) => {
      setMixer((prev) => sanitizeMixerState({ ...prev, trackId: nextTrackId, isPlaying: true }));
    });
    audioRef.current = audio;

    const unlockOnce = () => {
      audio.unlock();
      audio.setPowerAmplification(
        computeRigPowerAmplification(stateRef.current.speakers, stateRef.current.cables),
      );
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true });
    window.addEventListener('keydown', unlockOnce, { once: true });

    const mp = new MultiplayerClient({
      onStatus: (st) => setMpStatus(st),
      onInit: (data) => {
        setSelfId(data.selfId);
        setRoomName(data.room);
        setCurrentServerInfo(data.serverInfo ?? null);
        setMpJoinError(null);
        setPlayers(data.players);
        setChatMessages(data.chat);
        setGlobalChatMessages(data.globalChat ?? []);
        setOnlineDirectory(data.onlineDirectory ?? []);
        if (Array.isArray(data.teams)) {
          setTeamsList(data.teams);
        }
        setRemoteMixers((data.rigMixers ?? []).filter((r) => r.playerId !== data.selfId));

        const curr = stateRef.current;
        const activeClientId = mp.getClientId() || selfClientId;
        engineRef.current?.setSelfClientId(activeClientId);
        const wasManualSwitch = manualRoomSwitchRef.current;
        manualRoomSwitchRef.current = false;

        const onlineIds = new Set(data.players.map((p) => p.id).filter(Boolean));
        // ALWAYS isolate ONLY this player's own speakers before reconciling with the room server,
        // so another player's speakers seen in an earlier session can NEVER be copied or re-uploaded!
        const ownedLocal = filterOwnedSpeakersAndCablesForPersonalSave(
          curr.speakers,
          curr.cables,
          curr.selfId || 'local',
          activeClientId,
          onlineIds,
        );

        const normalizedLocalSpeakers = ownedLocal.speakers.map((s) => ({
          ...s,
          ownerId: data.selfId,
          clientId: activeClientId,
        }));

        const reconciled = reconcileInitSpeakersAndCables({
          localSpeakers: normalizedLocalSpeakers,
          localCables: ownedLocal.cables,
          serverSpeakers: data.speakers,
          serverCables: data.cables,
          clearedSpeakerIds: clearedSpeakerIdsRef.current,
          roomPlayerCount: data.players.length,
          selfClientId: activeClientId,
          selfId: data.selfId,
          onlinePlayerIds: onlineIds,
        });

        let nextSpeakers = reconciled.speakers;
        let nextCables = reconciled.cables;

        // If user manually joined a room that already has speakers while holding 0 local speakers, keep server speakers
        if (wasManualSwitch && normalizedLocalSpeakers.length === 0 && data.speakers.length > 0) {
          nextSpeakers = data.speakers;
          nextCables = data.cables;
        } else if (reconciled.shouldReplaceServerRoom) {
          mp.sendSpeakersReplaceRoom(reconciled.speakers, reconciled.cables);
        } else {
          if (reconciled.staleSelfServerSpeakerIds.length > 0) {
            mp.sendSpeakersClear(reconciled.staleSelfServerSpeakerIds, false);
          }
          for (const sp of reconciled.missingOnServerSpeakers) {
            mp.sendSpeakerAdd(sp);
          }
          for (const sp of reconciled.updatedOnServerSpeakers) {
            mp.sendSpeakerUpdate(sp);
          }
          for (const cab of reconciled.missingOnServerCables) {
            mp.sendCableAdd(cab);
          }
        }

        // Synchronously update ref so any immediate auto-save/unload sees authoritative selfId & speaker owners
        stateRef.current = {
          ...curr,
          selfId: data.selfId,
          players: data.players,
          speakers: nextSpeakers,
          cables: nextCables,
        };

        const speakersChanged =
          wasManualSwitch ||
          nextSpeakers.length !== curr.speakers.length ||
          nextSpeakers.some(
            (s, i) =>
              s.id !== curr.speakers[i]?.id ||
              s.ownerId !== curr.speakers[i]?.ownerId ||
              s.clientId !== curr.speakers[i]?.clientId,
          );
        if (speakersChanged) {
          setSpeakers(nextSpeakers);
        }
        const cablesChanged =
          wasManualSwitch ||
          nextCables.length !== curr.cables.length ||
          nextCables.some((c, i) => c.id !== curr.cables[i]?.id);
        if (cablesChanged) {
          setCables(nextCables);
        }

        // Broadcast our current transform, mixer & EQ state so friends in the room see & hear us immediately
        const tNow = engineRef.current?.getPlayerTransform();
        if (tNow) {
          mp.sendMove(tNow.x, tNow.y, tNow.z, tNow.rotY, 0, true, true);
        }
        mp.sendMixerState(curr.mixer, true);
        mp.sendPhoneState(phonePoseRef.current.holdingPhone, phonePoseRef.current.facing);
        mp.fetchServers();
        void mp.fetchTeams();
      },
      onPlayerJoined: (player) => {
        setPlayers((prev) => (prev.some((p) => p.id === player.id) ? prev : [...prev, player]));
      },
      onPlayerMoved: (m) => {
        engineRef.current?.updateRemotePlayerTransform(m);
      },
      onPlayerLeft: (playerId) => {
        setPlayers((prev) => prev.filter((p) => p.id !== playerId));
        setRemoteMixers((prev) => prev.filter((r) => r.playerId !== playerId));
      },
      onPlayerSpeaking: (playerId, speaking) => {
        setPlayers((prev) => prev.map((p) => (p.id === playerId ? { ...p, speaking } : p)));
        if (playerId === stateRef.current.selfId) {
          engineRef.current?.setLocalPlayerSpeaking(speaking);
        } else {
          engineRef.current?.setRemotePlayerSpeaking(playerId, speaking);
        }
      },
      onPlayerRenamed: (playerId, name) => {
        setPlayers((prev) => prev.map((p) => (p.id === playerId ? { ...p, name } : p)));
        engineRef.current?.updateRemotePlayerName(playerId, name);
      },
      onPlayerCosmeticsUpdated: (playerId, rainbowNameplate, vipAura) => {
        setPlayers((prev) =>
          prev.map((p) => (p.id === playerId ? { ...p, rainbowNameplate, vipAura } : p)),
        );
        engineRef.current?.updateRemotePlayerCosmetics(playerId, rainbowNameplate, vipAura);
      },
      onPlayerAppearanceUpdated: (playerId, appearance) => {
        setPlayers((prev) =>
          prev.map((p) => (p.id === playerId ? { ...p, appearance } : p)),
        );
        engineRef.current?.updateRemotePlayerAppearance(playerId, appearance);
      },
      onSpeakerAdded: (sp) => {
        setSpeakers((prev) =>
          shouldAcceptRemoteSpeakerAdd(prev, sp, clearedSpeakerIdsRef.current, mp.getClientId())
            ? [...prev, sp]
            : prev,
        );
      },
      onSpeakerUpdated: (sp) => {
        if (clearedSpeakerIdsRef.current.has(sp.id)) return;
        setSpeakers((prev) => prev.map((s) => (s.id === sp.id ? sp : s)));
      },
      onSpeakerRemoved: (id) => {
        setSpeakers((prev) => prev.filter((s) => s.id !== id));
        setCables((prev) => prev.filter((c) => c.fromId !== id && c.toId !== id));
      },
      onSpeakersCleared: (ids) => {
        const idSet = new Set(ids);
        setSpeakers((prev) => prev.filter((s) => !idSet.has(s.id)));
        setCables((prev) => prev.filter((c) => !idSet.has(c.fromId) && !idSet.has(c.toId)));
      },
      onSpeakerError: (err) => {
        const langNow = stateRef.current.lang;
        pushNotice(
          langNow === 'th'
            ? err.message
            : pickLangText(langNow, {
                th: err.message,
                en: 'Cannot modify another player’s speaker.',
                my: 'အခြားကစားသမား၏ စပီကာကို ပြင်ဆင်၍မရပါ။',
                id: 'Tidak dapat mengubah speaker milik pemain lain.',
                km: 'មិនអាចកែប្រែឧបករណ៍បំពងសំឡេងរបស់អ្នកលេងផ្សេងបានទេ។',
              }),
        );
      },
      onCableAdded: (cab) => {
        if (clearedSpeakerIdsRef.current.has(cab.fromId) || clearedSpeakerIdsRef.current.has(cab.toId)) {
          return;
        }
        setCables((prev) => (prev.some((c) => c.id === cab.id) ? prev : [...prev, cab]));
      },
      onRemoteMixerUpdated: (rig) => {
        setRemoteMixers((prev) => [...prev.filter((r) => r.playerId !== rig.playerId), rig]);
      },
      onRemoteMixerRemoved: (playerId) => {
        setRemoteMixers((prev) => prev.filter((r) => r.playerId !== playerId));
      },
      onServerList: (servers) => {
        setServersList(servers);
      },
      onJoinError: (err) => {
        const langNow = stateRef.current.lang;
        const localizedErr =
          langNow === 'th' || !/[\u0E00-\u0E7F]/.test(err.message)
            ? err.message
            : pickLangText(langNow, {
                th: err.message,
                en: 'Unable to join server.',
                my: 'ဆာဗာသို့ ဝင်ရောက်၍မရပါ။',
                id: 'Tidak dapat bergabung ke server.',
                km: 'មិនអាចចូលរួមម៉ាស៊ីនមេបានទេ។',
              });
        setMpJoinError(localizedErr);
        pushNotice(localizedErr);
      },
      onChatMessage: (msg) => {
        const cleanMsg = { ...msg, text: maskProfanityText(msg.text) };
        setChatMessages((prev) => [...prev.slice(-49), cleanMsg]);
      },
      onGlobalChatMessage: (msg) => {
        const cleanMsg = { ...msg, text: maskProfanityText(msg.text) };
        setGlobalChatMessages((prev) => [...prev.slice(-79), cleanMsg]);
      },
      onOnlineDirectory: (list) => {
        setOnlineDirectory(list);
      },
      onPlayerPhone: (playerId, holdingPhone, facing) => {
        setPlayers((prev) =>
          prev.map((p) => (p.id === playerId ? { ...p, holdingPhone, phoneCameraFacing: facing } : p)),
        );
        engineRef.current?.setRemotePlayerPhoneState(playerId, holdingPhone, facing);
      },
      onWeatherChanged: (w) => {
        setWeatherMode(w as WeatherMode);
      },
      onVoiceError: (err) => {
        const langNow = stateRef.current.lang;
        setVoiceError(
          langNow === 'th' || !/[\u0E00-\u0E7F]/.test(err)
            ? err
            : err.includes('ไม่รองรับ')
              ? pickLangText(langNow, {
                  th: err,
                  en: 'Browser does not support microphone input.',
                  my: 'ဘရောက်ဇာသည် မိုက်ခရိုဖုန်းကို မပံ့ပိုးပါ။',
                  id: 'Browser tidak mendukung input mikrofon.',
                  km: 'កម្មវិធីរុករកមិនគាំទ្រមីក្រូហ្វូនទេ។',
                })
              : pickLangText(langNow, {
                  th: err,
                  en: 'Cannot access microphone. Please allow mic permission.',
                  my: 'မိုက်ခရိုဖုန်းသို့ ဝင်ရောက်၍မရပါ။ ခွင့်ပြုချက်ပေးပါ။',
                  id: 'Tidak dapat mengakses mikrofon. Izinkan akses mikrofon.',
                  km: 'មិនអាចប្រើមីក្រូហ្វូនបានទេ សូមអនុញ្ញាតសិទ្ធិមីក្រូហ្វូន។',
                }),
        );
      },
      onTeamsList: (teams) => {
        setTeamsList(teams);
      },
      onTeamUpdated: () => {
        setTeamDetailRefreshNonce((n) => n + 1);
      },
      onTeamChatMessage: (teamId, message) => {
        teamChatSeqRef.current += 1;
        setLatestTeamChatEvent({
          teamId,
          message: { ...message, text: maskProfanityText(message.text) },
          seq: teamChatSeqRef.current,
        });
      },
      onTeamDisbanded: (teamId) => {
        setTeamsList((prev) => prev.filter((tm) => tm.id !== teamId));
        setActiveTeamIdState((prev) => {
          if (prev === teamId) {
            try {
              window.localStorage.removeItem('kfw2_my_team_id_v1');
            } catch {
              // ignore
            }
            return null;
          }
          return prev;
        });
        setTeamDetailRefreshNonce((n) => n + 1);
      },
      onServerRestartState: (nextState) => {
        restartFromServerRef.current = true;
        const reconciled = reconcileServerRestartStateOnLoad(nextState, Date.now());
        setRestartState(reconciled);
        saveClientRestartState(reconciled);
        setRestartNowMs(Date.now());
      },
      onServerRestartAnnounce: (payload) => {
        const key = `${payload.cycleId}:${payload.minutes}`;
        if (lastPlayedRestartAnnouncementRef.current === key) return;
        lastPlayedRestartAnnouncementRef.current = key;
        saveLastPlayedRestartAnnouncementKey(key);
        setAnnounceBannerUntilMs(Date.now() + 9000);
        audioRef.current?.playServerAnnouncementTts(payload.ttsUrl || getRestartTtsUrl(payload.minutes));
      },
    });
    mp.connect(stateRef.current.playerName);
    mpRef.current = mp;

    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
      if (streamAnimFrameRef.current !== null) cancelAnimationFrame(streamAnimFrameRef.current);
      serverLoadAbortRef.current?.abort();
      engineRef.current?.dispose();
      engineRef.current = null;
      audioRef.current?.dispose();
      mpRef.current?.dispose();
    };
  }, [autostart, selfClientId]);

  // Persist restart timer on every change & immediately when leaving/reopening the app or tab
  useEffect(() => {
    saveClientRestartState(restartState);
  }, [restartState]);

  useEffect(() => {
    const flushState = () => saveClientRestartState(restartStateRef.current);
    const onVisibility = () => {
      const now = Date.now();
      if (document.hidden) {
        flushState();
      } else {
        setRestartNowMs(now);
        setRestartState((prev) => {
          const reconciled = reconcileServerRestartStateOnLoad(prev, now);
          saveClientRestartState(reconciled);
          return reconciled;
        });
      }
    };
    window.addEventListener('beforeunload', flushState);
    window.addEventListener('pagehide', flushState);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('beforeunload', flushState);
      window.removeEventListener('pagehide', flushState);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Keep restart countdown ticking every second (local fallback only when not synced from server)
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setRestartNowMs(now);
      if (restartFromServerRef.current && mpStatus === 'connected') return;
      setRestartState((prev) => {
        const stepped = stepServerRestartState(prev, now);
        if (stepped.announcedMinute !== null) {
          const minMark: ServerRestartMinuteMark = stepped.announcedMinute;
          const key = `${stepped.next.cycleId}:${minMark}`;
          if (lastPlayedRestartAnnouncementRef.current !== key) {
            lastPlayedRestartAnnouncementRef.current = key;
            saveLastPlayedRestartAnnouncementKey(key);
            setAnnounceBannerUntilMs(now + 9000);
            if (stateRef.current.phase === 'playing') {
              audioRef.current?.playServerAnnouncementTts(getRestartTtsUrl(minMark));
            }
          }
        }
        return stepped.next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mpStatus]);

  // Play TTS once if active announcement arrives right as player enters gameplay
  useEffect(() => {
    if (phase !== 'playing' || restartState.mode !== 'countdown') return;
    const min = restartState.activeAnnouncementMin;
    if (min === null) return;
    const key = `${restartState.cycleId}:${min}`;
    if (lastPlayedRestartAnnouncementRef.current === key) return;
    // Only trigger if the announcement is fresh (within 20s)
    if (restartState.activeAnnouncementAt && Date.now() - restartState.activeAnnouncementAt > 20_000) return;
    lastPlayedRestartAnnouncementRef.current = key;
    saveLastPlayedRestartAnnouncementKey(key);
    setAnnounceBannerUntilMs(Date.now() + 9000);
    audioRef.current?.playServerAnnouncementTts(restartState.ttsUrl || getRestartTtsUrl(min));
  }, [phase, restartState]);

  // Lock camera overhead and keep only ambient nature sound during server maintenance
  useEffect(() => {
    const inMaintenance = phase === 'playing' && restartState.mode === 'maintenance';
    engineRef.current?.setMaintenanceCamera(inMaintenance);
    audioRef.current?.setMaintenanceAudioMode(inMaintenance);
    return () => {
      engineRef.current?.setMaintenanceCamera(false);
      audioRef.current?.setMaintenanceAudioMode(false);
    };
  }, [phase, restartState.mode]);

  // Initialize Three.js engine ONCE after intro video, language, and graphics tier are confirmed (or immediately on ?autostart=1)
  useEffect(() => {
    if (!introVideoDone || !langConfirmed || !graphicsConfirmed || engineRef.current || !canvasMountRef.current) return;

    try {
      const engine = new SoundSystemGameEngine(canvasMountRef.current, {
        onSpeakerSelected: (id) => {
          if (id && stateRef.current.inSpeakerBuildZone && studioMultiSelectRef.current) {
            setStudioSelectedIds((prev) =>
              prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
            );
            setSelectedSpeakerId(id);
          } else {
            setSelectedSpeakerId(id);
            setStudioSelectedIds(id ? [id] : []);
          }
          if (!id) setConnectSourceId(null);
        },
        onPlaceSpeakerRequest: (catalogId, pos) => {
          if (stateRef.current.buildCatalogId === catalogId) {
            engineHandlersRef.current.handleStageBuildInZone(catalogId, pos, stateRef.current.buildBatchQty);
          } else {
            engineHandlersRef.current.handlePlaceSpeaker(catalogId, pos);
          }
        },
        onGhostValidityChange: (valid) => setGhostValidInZone(valid),
        onOutOfBuildZonePlacementBlocked: (_x, _z, errorKey) => {
          audioRef.current?.unlock();
          audioRef.current?.playSfx('error');
          pushNotice(t(stateRef.current.lang, errorKey ?? 'outOfBuildZonePlaceWarning'));
        },
        onWarehouseQuietZoneChange: (status) => {
          const prevInQuiet = stateRef.current.warehouseQuietStatus.inQuietZone;
          stateRef.current.warehouseQuietStatus = status;
          setWarehouseQuietStatus(status);
          audioRef.current?.setWarehouseQuietZone(status.inQuietZone);
          if (status.inQuietZone && stateRef.current.mixer.isPlaying) {
            const pausedMixer = sanitizeMixerState({ ...stateRef.current.mixer, isPlaying: false });
            stateRef.current.mixer = pausedMixer;
            setMixer(pausedMixer);
          }
          if (status.inQuietZone && !prevInQuiet) {
            pushNotice(t(stateRef.current.lang, 'warehouseQuietZoneTitle'));
          }
        },
        onPlaceCharacterSlotRequest: (pos) => {
          const slot = stateRef.current.activePlacementSlot;
          if (slot) {
            engineHandlersRef.current.handleDeployCharacterSlot(slot, pos);
          }
        },
        onConnectSpeakerClick: (targetId) => engineHandlersRef.current.handleConnectClick(targetId),
        onActiveWeatherChange: (w) => setActiveWeather(w),
        onBuildZoneChange: (inside, kind = 'none') => {
          setInBuildZone(inside);
          setBuildZoneKind(inside ? kind : 'none');
          if (!inside) {
            setZonePromptDismissed(false);
          }
        },
        onTransformSelectedSpeaker: (id, pos) => {
          if (id.startsWith('draft_')) {
            setDraftSpeakers((prev) => {
              const target = prev.find((s) => s.id === id);
              if (!target) return prev;
              const nx = pos.x ?? target.x;
              const nz = pos.z ?? target.z;
              const clampedX = Math.max(WAREHOUSE_BUILD_ZONE.minX + 0.35, Math.min(WAREHOUSE_BUILD_ZONE.maxX - 0.35, nx));
              const clampedZ = Math.max(WAREHOUSE_BUILD_ZONE.minZ + 0.35, Math.min(WAREHOUSE_BUILD_ZONE.maxZ - 0.35, nz));
              const clampedY = Math.max(WAREHOUSE_BUILD_ZONE.floorY, pos.y ?? target.y);
              return applySetSpeakerTransform(prev, id, {
                x: clampedX,
                y: clampedY,
                z: clampedZ,
                rotY: pos.rotY,
              });
            });
            return;
          }
          const actorOwner = stateRef.current.selfId || 'local';
          const actorClient = mpRef.current?.getClientId() || selfClientId;
          const onlineIds = new Set(stateRef.current.players.map((p) => p.id).filter(Boolean));
          setSpeakers((prev) => {
            const target = prev.find((s) => s.id === id);
            if (!target || !isSpeakerOwner(target, actorOwner, actorClient, onlineIds)) return prev;
            const nextX = pos.x ?? target.x;
            const nextZ = pos.z ?? target.z;
            if (!target.anchoredVehicleId && isPointInWarehouseFrontYard(nextX, nextZ)) {
              audioRef.current?.unlock();
              audioRef.current?.playSfx('error');
              pushNotice(t(stateRef.current.lang, 'warehouseFrontYardNoPlaceWarning'));
              return prev;
            }
            let next = applySetSpeakerTransform(prev, id, pos);
            const updated = next.find((s) => s.id === id);
            if (updated) {
              let finalSp = updated;
              if (updated.anchoredVehicleId) {
                const veh = stateRef.current.vehicles.find((v) => v.id === updated.anchoredVehicleId);
                if (veh) {
                  finalSp = anchorSpeakerToVehicle(updated, veh);
                  next = next.map((s) => (s.id === id ? finalSp : s));
                }
              }
              mpRef.current?.sendSpeakerUpdate(finalSp);
            }
            return next;
          });
        },
        onScaleSelectedSpeaker: (id, scale) => {
          const actorOwner = stateRef.current.selfId || 'local';
          const actorClient = mpRef.current?.getClientId() || selfClientId;
          const onlineIds = new Set(stateRef.current.players.map((p) => p.id).filter(Boolean));
          setSpeakers((prev) => {
            const target = prev.find((s) => s.id === id);
            if (!target || !isSpeakerOwner(target, actorOwner, actorClient, onlineIds)) return prev;
            const res = applyScaleSpeaker(prev, id, scale);
            if (!res.ok) return prev;
            const updated = res.speakers.find((s) => s.id === id);
            if (updated) mpRef.current?.sendSpeakerUpdate(updated);
            return res.speakers;
          });
        },
        onTryScaleNonStretchable: () => {
          pushNotice(
            pickLangText(stateRef.current.lang, {
              th: 'โมเดลเครื่องเสียง/ของตกแต่งสำเร็จรูปไม่สามารถยืดขนาดได้ (ยืดได้เฉพาะบล็อกพาร์ท)',
              en: 'Audio models & props cannot be stretched (only structural Part Blocks can resize).',
              my: 'အသံပစ္စည်းနှင့် အလှဆင်မော်ဒယ်များကို ဆွဲဆန့်၍မရပါ (ဘလောက်အပိုင်းများသာ ချဲ့/ချုံ့နိုင်သည်)။',
              id: 'Model audio/dekorasi tidak dapat diregangkan (hanya Part Block yang bisa diubah ukurannya).',
              km: 'ម៉ូដែលឧបករណ៍សំឡេង/គ្រឿងតុបតែងមិនអាចពង្រីកខ្នាតបានទេ (បានតែប្លុកផ្គុំប៉ុណ្ណោះ)។',
            }),
          );
        },
        onVehicleStateChange: (snap) => setVehicleSnap(snap),
        onVehicleEngineStart: () => {
          audioRef.current?.unlock();
          audioRef.current?.triggerEngineStart();
        },
        onVehicleEngineAudioUpdate: (st) => {
          audioRef.current?.updateVehicleEngineAudio(st);
        },
        onVehicleTurboBlowOff: (strength) => {
          audioRef.current?.triggerTurboBlowOffFlutter(strength);
        },
        onSyncAnchoredSpeakers: (updates) => {
          if (updates.length === 0) return;
          const byId = new Map(updates.map((u) => [u.id, u]));
          setSpeakers((prev) => {
            let changed = false;
            const next = prev.map((sp) => {
              const upd = byId.get(sp.id);
              if (!upd) return sp;
              if (
                Math.abs(sp.x - upd.x) < 0.002 &&
                Math.abs(sp.y - upd.y) < 0.002 &&
                Math.abs(sp.z - upd.z) < 0.002 &&
                Math.abs(sp.rotY - upd.rotY) < 0.002
              ) {
                return sp;
              }
              changed = true;
              return { ...sp, x: upd.x, y: upd.y, z: upd.z, rotY: upd.rotY };
            });
            return changed ? next : prev;
          });
        },
        onPlayerMoveBroadcast: (x, y, z, rotY, speed, isGrounded) => {
          mpRef.current?.sendMove(x, y, z, rotY, speed, isGrounded);
        },
        onFootstep: () => audioRef.current?.playSfx('footstep'),
        onFreeCamChange: (st) => setFreeCam(st),
        onAudioDistance: (snap: DirectionalAudioSnapshot, localAudioSnap?: DirectionalAudioSnapshot) => {
          audioRef.current?.setDirectionalSpatialAudio(localAudioSnap ?? snap);
          const bucket = Math.round(snap.gain * 20);
          if (
            snap.zone !== lastDirUiRef.current.zone ||
            bucket !== lastDirUiRef.current.gainBucket
          ) {
            lastDirUiRef.current = { zone: snap.zone, gainBucket: bucket };
            setListenZone(snap.zone);
            setListenGain(snap.gain);
          }
        },
        getAudioMeter: () =>
          audioRef.current?.getEngineMeterSnapshot() ?? {
            sub: 0,
            mid: 0,
            high: 0,
            peak: 0,
            kick: 0,
            kickHit: false,
          },
        getRemoteAudioMeter: (ownerId) =>
          audioRef.current?.getRemoteMeterSnapshot(ownerId) ?? {
            sub: 0,
            mid: 0,
            high: 0,
            peak: 0,
            kick: 0,
            kickHit: false,
          },
        getMicLevel: () => mpRef.current?.getMicInputLevel() ?? 0,
        onRemoteAudioUpdate: (snapshots) => audioRef.current?.updateRemoteSpatialAudio(snapshots),
        onAudioShopPresence: (_inside, proximityGain, bgmDuckFactor) => {
          audioRef.current?.setAudioShopProximity(proximityGain, bgmDuckFactor);
        },
        onSevenElevenSensor: (evt) => {
          if (evt === 'chime') {
            audioRef.current?.playSevenElevenDoorChime();
          } else {
            audioRef.current?.playSevenElevenDoorSlide(evt === 'door_open');
          }
        },
        onSevenElevenAcPresence: (acGain) => {
          audioRef.current?.setSevenElevenAcProximity(acGain);
        },
        onNatureAmbience: (natureGain) => {
          audioRef.current?.setNatureAmbience(natureGain);
        },
        onChickenAmbience: (chickenGain) => {
          audioRef.current?.setChickenAmbience(chickenGain);
        },
        onGeneratorPresence: (generatorGain) => {
          audioRef.current?.setGeneratorProximity(generatorGain);
        },
        onAmpFanPresence: (ampFanGain) => {
          audioRef.current?.setAmpFanProximity(ampFanGain);
        },
        onSnowSweeperAudio: (spatialGain, speed) => {
          audioRef.current?.setSweeperTruckAudio(spatialGain, speed);
        },
        onTimeClocksUpdate: (clocks) => {
          setWorldTimeFormatted((prev) =>
            prev === clocks.worldTimeFormatted ? prev : clocks.worldTimeFormatted,
          );
          setGameTimeFormatted((prev) =>
            prev === clocks.thaiTimeFormatted ? prev : clocks.thaiTimeFormatted,
          );
        },
        onPaAnthemUpdate: (st) => {
          audioRef.current?.updatePaAnthemAudio(
            st.shouldPlay,
            st.spatialGain,
            st.echoWetMix,
            st.lowpassHz,
            st.elapsedBroadcastSec,
          );
          setGameTimeFormatted((prev) => (prev === st.formattedTime ? prev : st.formattedTime));
          setPaAnthemActive((prev) => (prev === st.shouldPlay ? prev : st.shouldPlay));
        },
        onSprintStateChange: (sp) => setSprintActive(sp),
        onRiceFieldStateChange: (snap) => setRiceFieldState(snap),
        onRiceFieldMusicPresence: (inZone) => audioRef.current?.setRiceFieldMusicPresence(inZone),
        onRiceFieldHarvestPayout: (payload) => {
          setMoney((m) => m + payload.payout);
          audioRef.current?.unlock();
          audioRef.current?.playSfx(payload.grade === 'perfect' ? 'harvest_perfect' : 'harvest');
        },
        onRiceFieldShiftComplete: (summary) => {
          setRiceFieldSummary(summary);
          audioRef.current?.playSfx('money');
        },
      });
      let customSpawnApplied = false;
      if (autostart) {
        engine.setPhase('playing');
        try {
          const params = new URLSearchParams(window.location.search);
          const spawnParam = params.get('spawn');
          if (
            spawnParam === 'park' ||
            spawnParam === 'warehouse' ||
            spawnParam === 'carwarehouse' ||
            spawnParam === 'ricefield' ||
            spawnParam === 'ricebridge' ||
            spawnParam === 'buildzone' ||
            spawnParam === 'zone_edge' ||
            spawnParam === 'bridge' ||
            spawnParam === 'banner' ||
            spawnParam === 'temple' ||
            spawnParam === 'temple_courtyard' ||
            spawnParam === 'village' ||
            spawnParam === 'beach' ||
            spawnParam === 'shop' ||
            spawnParam === 'seven' ||
            spawnParam === 'restaurant'
          ) {
            engine.teleportPlayerTo(spawnParam);
            customSpawnApplied = true;
          }
          const timeParam = params.get('time');
          if (timeParam && /^\d{1,2}:\d{2}$/.test(timeParam)) {
            const [hh, mm] = timeParam.split(':').map((n) => parseInt(n, 10));
            if (Number.isFinite(hh) && Number.isFinite(mm)) {
              engine.setTimeOfDayMinutes(hh * 60 + mm);
            }
          }
          const jetSkiTimeParam = params.get('jetSkiTime');
          if (jetSkiTimeParam !== null) {
            const sec = Number(jetSkiTimeParam);
            if (Number.isFinite(sec)) {
              engine.setJetSkiTimeOffset(sec);
            }
          }
          const freeCamParam = params.get('freeCam');
          if (freeCamParam) {
            const nums = freeCamParam.split(',').map((n) => Number(n));
            if (nums.length >= 3 && nums.slice(0, 3).every((n) => Number.isFinite(n))) {
              engine.setFreeCamPose({
                x: nums[0],
                y: nums[1],
                z: nums[2],
                yaw: Number.isFinite(nums[3]) ? nums[3] : undefined,
                pitch: Number.isFinite(nums[4]) ? nums[4] : undefined,
                fov: Number.isFinite(nums[5]) ? nums[5] : undefined,
              });
            }
          }
        } catch {
          // ignore invalid query params
        }
      } else {
        engine.setPhase(stateRef.current.phase);
      }
      if (!customSpawnApplied && initialAutoLoad?.playerTransform) {
        engine.setPlayerTransform(initialAutoLoad.playerTransform);
      }
      engine.setLocalPlayerName(stateRef.current.playerName);
      engine.setSelfClientId(mpRef.current?.getClientId() || selfClientId);
      engine.applyGraphicsSettings(stateRef.current.settings.graphics);
      engine.applyControlSettings(stateRef.current.settings.controls);
      engine.setSpeakerDbConfig(
        stateRef.current.mixer.baseSpeakerDB ?? DEFAULT_BASE_SPEAKER_DB,
        stateRef.current.mixer.speakerStackMultiplier ?? DEFAULT_SPEAKER_STACK_MULTIPLIER,
      );
      engine.syncSpeakersAndCables([...stateRef.current.speakers, ...stateRef.current.draftSpeakers], stateRef.current.cables);
      engine.setBassBoost(
        stateRef.current.mixer.subBoost,
        stateRef.current.mixer.customBassBoostUnlocked
          ? (stateRef.current.mixer.customBassBoostLevel ?? 0)
          : 0,
      );
      engine.setWeatherMode(stateRef.current.weatherMode);
      engine.syncRemotePlayers(stateRef.current.players, stateRef.current.selfId);
      engine.setLocalStoreCosmetics({
        rainbowNameplate: stateRef.current.storeEntitlements.rainbowNameplateUnlocked,
        vipAura: stateRef.current.storeEntitlements.vipGoldenAuraUnlocked,
        vipVehicleBoost: stateRef.current.storeEntitlements.vipVehiclePackUnlocked,
      });
      engine.setLocalCharacterAppearance(characterAppearance);
      engine.setWorldTimeConfig(
        stateRef.current.settings.worldTimeMode ?? 'auto_fictional',
        stateRef.current.settings.manualWorldTimeMinutes ?? DEFAULT_FICTIONAL_WORLD_MINUTES,
      );
      engineRef.current = engine;
      mpRef.current?.sendCosmetics(
        stateRef.current.storeEntitlements.rainbowNameplateUnlocked,
        stateRef.current.storeEntitlements.vipGoldenAuraUnlocked,
      );
      mpRef.current?.sendAppearance(characterAppearance);
      const tInit = engine.getPlayerTransform();
      mpRef.current?.sendMove(tInit.x, tInit.y, tInit.z, tInit.rotY, 0, true, true);
    } catch (err) {
      console.error('WebGL engine initialization failed:', err);
      pushNotice(
        pickLangText(stateRef.current.lang, {
          th: 'เบราว์เซอร์ไม่รองรับ WebGL หรือกราฟิก 3D ชั่วคราว กรุณาเปิดใช้ Hardware Acceleration แล้วรีเฟรช',
          en: 'WebGL / 3D graphics unavailable. Enable Hardware Acceleration and refresh.',
          my: 'WebGL / 3D ဂရပ်ဖစ် မရနိုင်ပါ။ Hardware Acceleration ဖွင့်ပြီး ပြန်လည်စတင်ပါ။',
          id: 'WebGL / grafis 3D tidak tersedia. Aktifkan Akselerasi Perangkat Keras lalu muat ulang.',
          km: 'WebGL / ក្រាហ្វិក 3D មិនដំណើរការជាបណ្ដោះអាសន្ន។ សូមបើក Hardware Acceleration ហើយផ្ទុកឡើងវិញ។',
        }),
      );
    }
  }, [introVideoDone, langConfirmed, graphicsConfirmed, autostart, selfClientId, initialAutoLoad, pushNotice]);

  // Live 1-second clock ticker while full-screen server splash is waiting (1 min..5+ hrs)
  useEffect(() => {
    if (serverLoadState.phase !== 'loading_splash') return;
    const id = window.setInterval(() => {
      setServerLoadState((prev) =>
        prev.phase === 'loading_splash'
          ? { ...prev, elapsedMs: Math.max(0, Date.now() - prev.startedAtMs) }
          : prev,
      );
    }, 500);
    return () => window.clearInterval(id);
  }, [serverLoadState.phase]);

  // Sync React state -> Engine / Audio without remounting WebGL
  useEffect(() => {
    engineRef.current?.setPhase(phase);
    if (phase === 'title' && !introVideoDone) {
      audioRef.current?.fadeOutTitleBgm(0);
    } else if (phase === 'title' && introVideoDone && serverLoadState.phase !== 'loading_splash') {
      audioRef.current?.startTitleBgm();
    } else if (phase === 'streaming_world' || phase === 'playing' || phase === 'flying_in') {
      audioRef.current?.fadeOutTitleBgm(1200);
    }
  }, [phase, introVideoDone, serverLoadState.phase]);

  const allRenderSpeakers = useMemo(
    () => (draftSpeakers.length > 0 ? [...speakers, ...draftSpeakers] : speakers),
    [speakers, draftSpeakers],
  );

  useEffect(() => {
    engineRef.current?.syncSpeakersAndCables(allRenderSpeakers, cables);
  }, [allRenderSpeakers, cables]);

  useEffect(() => {
    engineRef.current?.setSelectedSpeakerId(selectedSpeakerId);
  }, [selectedSpeakerId]);

  useEffect(() => {
    engineRef.current?.setConnectSourceId(connectSourceId);
  }, [connectSourceId]);

  useEffect(() => {
    if (buildCatalogId) {
      engineRef.current?.setPlacementCatalogId(buildCatalogId, {
        restrictToBuildZone: true,
        batchQty: buildBatchQty,
      });
    } else if (placementCatalogId) {
      engineRef.current?.setPlacementCatalogId(placementCatalogId, {
        restrictToBuildZone: false,
      });
    } else if (!activePlacementSlot) {
      engineRef.current?.setPlacementCatalogId(null);
    }
  }, [buildCatalogId, buildBatchQty, placementCatalogId, activePlacementSlot]);

  useEffect(() => {
    engineRef.current?.setGizmoMode(gizmoMode);
  }, [gizmoMode]);

  useEffect(() => {
    engineRef.current?.setGizmoVisible(studioGizmoVisible);
  }, [studioGizmoVisible]);

  useEffect(() => {
    const slotData = activePlacementSlot ? characterSlots[activePlacementSlot] : null;
    engineRef.current?.setPlacementCharacterSlot(slotData);
  }, [activePlacementSlot, characterSlots]);

  useEffect(() => {
    engineRef.current?.applyGraphicsSettings(settings.graphics);
    engineRef.current?.applyControlSettings(settings.controls);
    engineRef.current?.setWorldTimeConfig(
      settings.worldTimeMode ?? 'auto_fictional',
      settings.manualWorldTimeMinutes ?? DEFAULT_FICTIONAL_WORLD_MINUTES,
    );
    audioRef.current?.setAudioSettings(settings.audio);
    mpRef.current?.setVoiceVolume(settings.audio.voiceVolume);
  }, [settings]);

  useEffect(() => {
    audioRef.current?.updateMixer(mixer);
    engineRef.current?.setBassBoost(
      mixer.subBoost,
      mixer.customBassBoostUnlocked ? (mixer.customBassBoostLevel ?? 0) : 0,
    );
    engineRef.current?.setMixerBandConfig({
      lowGain: mixer.bassGain,
      midGain: mixer.midGain,
      trebleGain: mixer.trebleGain,
      manualOpenBands: mixer.manualOpenBands,
    });
    engineRef.current?.setSpeakerDbConfig(
      mixer.baseSpeakerDB ?? DEFAULT_BASE_SPEAKER_DB,
      mixer.speakerStackMultiplier ?? DEFAULT_SPEAKER_STACK_MULTIPLIER,
    );
    mpRef.current?.sendMixerState(mixer);
  }, [mixer]);

  useEffect(() => {
    audioRef.current?.syncRemoteRigMixers(remoteMixers);
  }, [remoteMixers]);

  useEffect(() => {
    engineRef.current?.setWeatherMode(weatherMode);
  }, [weatherMode]);

  useEffect(() => {
    engineRef.current?.syncRemotePlayers(players, selfId);
  }, [players, selfId]);

  useEffect(() => {
    engineRef.current?.setLocalStoreCosmetics({
      rainbowNameplate: storeEntitlements.rainbowNameplateUnlocked,
      vipAura: storeEntitlements.vipGoldenAuraUnlocked,
      vipVehicleBoost: storeEntitlements.vipVehiclePackUnlocked,
    });
    mpRef.current?.sendCosmetics(
      storeEntitlements.rainbowNameplateUnlocked,
      storeEntitlements.vipGoldenAuraUnlocked,
    );
  }, [storeEntitlements]);

  useEffect(() => {
    engineRef.current?.setLocalPlayerSpeaking(micActive);
  }, [micActive]);

  const handleUpdateCharacterAppearance = useCallback((next: CharacterAppearance) => {
    const clean = saveCharacterAppearance(next);
    setCharacterAppearance(clean);
    engineRef.current?.setLocalCharacterAppearance(clean);
    mpRef.current?.sendAppearance(clean);
  }, []);

  useEffect(() => {
    engineRef.current?.setLocalCharacterAppearance(characterAppearance);
  }, [characterAppearance]);

  useEffect(() => {
    const previewActive = phase === 'title' && showWardrobe;
    engineRef.current?.setWardrobePreview(
      previewActive,
      wardrobePreviewMotion,
      wardrobePreviewYawOffset,
    );
  }, [phase, showWardrobe, wardrobePreviewMotion, wardrobePreviewYawOffset]);

  const refreshSaveSummaries = useCallback(() => {
    setSaveSummaries(listSaveSlotSummaries(DEFAULT_MIXER, DEFAULT_SETTINGS));
  }, []);

  const persistCurrentState = useCallback(
    (slotId: SaveSlotId): number | null => {
      const curr = stateRef.current;
      const activeClientId = mpRef.current?.getClientId() || selfClientId;
      if (slotId === 'auto' && isSecondaryBrowserTabClient(activeClientId)) {
        // Secondary simultaneous browser tab must never clobber the primary tab's auto-save
        return null;
      }
      const transform = engineRef.current?.getPlayerTransform() ?? {
        x: PUBLIC_PARK_LAYOUT.spawnX,
        y: 0,
        z: PUBLIC_PARK_LAYOUT.spawnZ,
        rotY: PUBLIC_PARK_LAYOUT.spawnRotY,
      };
      const activeOwner = curr.selfId || 'local';
      const onlineIds = new Set(curr.players.map((p) => p.id).filter(Boolean));
      const ownedOnly = filterOwnedSpeakersAndCablesForPersonalSave(
        curr.speakers,
        curr.cables,
        activeOwner,
        activeClientId,
        onlineIds,
      );
      const payload = buildSavePayload({
        slotId,
        money: curr.money,
        inventory: curr.inventory,
        characterSlots: curr.characterSlots,
        speakers: ownedOnly.speakers,
        cables: ownedOnly.cables,
        mixer: curr.mixer,
        weatherMode: curr.weatherMode,
        settings: curr.settings,
        playerTransform: transform,
        entitlements: curr.storeEntitlements,
      });
      const ok = writeSaveSlot(slotId, payload);
      if (!ok) return null;
      if (slotId === 'auto') {
        setLastAutoSavedAt(payload.savedAt);
      }
      refreshSaveSummaries();
      return payload.savedAt;
    },
    [refreshSaveSummaries, selfClientId],
  );
  persistCurrentStateRef.current = persistCurrentState;

  // Automatic save whenever game state changes (debounced so zero frame drops)
  useEffect(() => {
    if (!initialMountAutoSaveSkippedRef.current) {
      initialMountAutoSaveSkippedRef.current = true;
      return;
    }
    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      persistCurrentState('auto');
    }, 120);
    return () => window.clearTimeout(timer);
  }, [money, inventory, characterSlots, speakers, cables, mixer, weatherMode, settings, storeEntitlements, persistCurrentState]);

  // Flush automatic save right when closing tab, leaving app, or backgrounding mobile browser
  useEffect(() => {
    const flushAutoSave = () => {
      const curr = stateRef.current;
      const hasProgress =
        curr.money !== STARTING_MONEY ||
        curr.speakers.length > 0 ||
        Object.keys(curr.inventory).length > 0 ||
        Boolean(curr.characterSlots[1] || curr.characterSlots[2] || curr.characterSlots[3] || curr.characterSlots[4]) ||
        curr.cables.length > 0 ||
        curr.weatherMode !== 'auto';
      if (
        !hasResetToCleanRef.current &&
        (hasProgress || Boolean(initialAutoLoad) || hasSessionMutatedRef.current)
      ) {
        persistCurrentState('auto');
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushAutoSave();
      }
    };
    window.addEventListener('beforeunload', flushAutoSave);
    window.addEventListener('pagehide', flushAutoSave);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('beforeunload', flushAutoSave);
      window.removeEventListener('pagehide', flushAutoSave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [persistCurrentState, initialAutoLoad]);

  // Show a concise confirmation toast once when entering gameplay with auto-loaded save data
  useEffect(() => {
    if (phase === 'playing' && initialAutoLoad && !hasAutoLoadedNoticeShownRef.current) {
      hasAutoLoadedNoticeShownRef.current = true;
      const moneyStr = `$${initialAutoLoad.money.toLocaleString()}`;
      const cnt = initialRestored.speakers.length;
      pushNotice(
        pickLangText(stateRef.current.lang, {
          th: `โหลดเซฟอัตโนมัติเรียบร้อย! (${moneyStr} · ${cnt} ตู้)`,
          en: `Auto-save loaded! (${moneyStr} · ${cnt} units)`,
          my: `အလိုအလျောက်သိမ်းဆည်းမှု ဖွင့်ပြီး! (${moneyStr} · ${cnt} လုံး)`,
          id: `Simpan otomatis dimuat! (${moneyStr} · ${cnt} unit)`,
          km: `បានផ្ទុកការរក្សាទុកស្វ័យប្រវត្តិ! (${moneyStr} · ${cnt} ធុង)`,
        }),
      );
    }
  }, [phase, initialAutoLoad, initialRestored.speakers.length, pushNotice]);

  const handleManualSave = useCallback(
    (slotId: Exclude<SaveSlotId, 'auto'>) => {
      const savedAt = persistCurrentState(slotId);
      persistCurrentState('auto');
      audioRef.current?.playSfx('click');
      const langNow = stateRef.current.lang;
      if (savedAt) {
        syncSessionDataCookie({ activeSlot: slotId });
        pushNotice(
          pickLangText(langNow, {
            th: 'บันทึกเกมลงช่องเซฟเรียบร้อยแล้ว!',
            en: 'Game saved to slot!',
            my: 'ဂိမ်းကို သိမ်းဆည်းပြီးပါပြီ!',
            id: 'Permainan berhasil disimpan ke slot!',
            km: 'បានរក្សាទុកហ្គេមក្នុងរន្ធរួចរាល់!',
          }),
        );
      } else {
        pushNotice(
          pickLangText(langNow, {
            th: 'ไม่สามารถบันทึกข้อมูลได้ (พื้นที่จัดเก็บไม่พร้อมใช้งาน)',
            en: 'Unable to save game (storage unavailable).',
            my: 'သိမ်းဆည်း၍မရပါ (သိုလှောင်မှုမရနိုင်ပါ)။',
            id: 'Tidak dapat menyimpan permainan (penyimpanan tidak tersedia).',
            km: 'មិនអាចរក្សាទុកទិន្នន័យបានទេ (កន្លែងផ្ទុកមិនអាចប្រើបាន)។',
          }),
        );
      }
    },
    [persistCurrentState, pushNotice],
  );

  const handleLoadSlot = useCallback(
    (slotId: SaveSlotId) => {
      const loaded = readSaveSlot(slotId, DEFAULT_MIXER, DEFAULT_SETTINGS);
      if (!loaded) {
        pushNotice(
          pickLangText(stateRef.current.lang, {
            th: 'ไม่พบข้อมูลเซฟในช่องนี้',
            en: 'No save data found in this slot.',
            my: 'ဤစလော့တွင် သိမ်းထားသည့်ဒေတာ မရှိပါ။',
            id: 'Tidak ada data simpanan di slot ini.',
            km: 'រកមិនឃើញទិន្នន័យរក្សាទុកក្នុងរន្ធនេះទេ។',
          }),
        );
        return;
      }
      const ownerNow = stateRef.current.selfId || 'local';
      const clientNow = mpRef.current?.getClientId() || selfClientId;
      const onlineIds = new Set(stateRef.current.players.map((p) => p.id).filter(Boolean));
      const prevSpeakers = stateRef.current.speakers;
      const prevCables = stateRef.current.cables;
      const ownedLoadedSpeakers = resolveOwnedSavedSpeakers(loaded.speakers, ownerNow, clientNow);
      const ownedLoadedIds = new Set(ownedLoadedSpeakers.map((s) => s.id));
      const ownedLoadedCables = loaded.cables.filter((c) => ownedLoadedIds.has(c.fromId) && ownedLoadedIds.has(c.toId));

      // Preserve other online players' speakers/cables in the room while replacing only our own
      const foreignSpeakers = prevSpeakers.filter(
        (s) => !isSpeakerOwner(s, ownerNow, clientNow, onlineIds) && !ownedLoadedIds.has(s.id),
      );
      const foreignIds = new Set(foreignSpeakers.map((s) => s.id));
      const foreignCables = prevCables.filter((c) => foreignIds.has(c.fromId) && foreignIds.has(c.toId));
      const removedOwnedIds = prevSpeakers
        .filter((s) => isSpeakerOwner(s, ownerNow, clientNow, onlineIds) && !ownedLoadedIds.has(s.id))
        .map((s) => s.id);
      markSpeakersCleared(removedOwnedIds);
      unmarkSpeakersCleared(ownedLoadedSpeakers.map((s) => s.id));
      hasResetToCleanRef.current = false;

      const combinedSpeakers = [...foreignSpeakers, ...ownedLoadedSpeakers];
      const combinedCables = [...foreignCables, ...ownedLoadedCables];
      setMoney(loaded.money);
      setInventory(loaded.inventory);
      setCharacterSlots(loaded.characterSlots ?? createEmptyCharacterSlots());
      setSpeakers(combinedSpeakers);
      setCables(combinedCables);
      setMixer(loaded.mixer);
      setWeatherMode(loaded.weatherMode);
      if (loaded.entitlements) {
        setStoreEntitlements(loaded.entitlements);
        engineRef.current?.setLocalStoreCosmetics({
          rainbowNameplate: loaded.entitlements.rainbowNameplateUnlocked,
          vipAura: loaded.entitlements.vipGoldenAuraUnlocked,
          vipVehicleBoost: loaded.entitlements.vipVehiclePackUnlocked,
        });
      }
      setSettings((prev) => ({
        ...loaded.settings,
        graphics: applyGraphicsSettingsUpdate(
          prev.graphics,
          loaded.settings.graphics,
          stateRef.current.graphicsConfirmed,
        ),
      }));
      setSelectedSpeakerId(null);
      setConnectSourceId(null);
      setPlacementCatalogId(null);
      setBuildCatalogId(null);
      setDraftSpeakers([]);
      setCheckoutModalOpen(false);
      setCheckoutReceipt(null);
      setActivePlacementSlot(null);
      engineRef.current?.syncSpeakersAndCables(combinedSpeakers, combinedCables);
      engineRef.current?.setPlayerTransform(loaded.playerTransform);
      mpRef.current?.sendSpeakersReplaceRoom(ownedLoadedSpeakers, ownedLoadedCables);
      setShowSaveLoad(false);
      setPhase('playing');
      syncSessionDataCookie({ activeSlot: slotId });
      audioRef.current?.playSfx('place');
      const langNow = stateRef.current.lang;
      const slotNum = slotId.replace('slot_', '');
      const localizedSlotLabel =
        slotId === 'auto'
          ? pickLangText(langNow, {
              th: 'เซฟอัตโนมัติ (Auto-Save)',
              en: 'Auto-Save',
              my: 'အလိုအလျောက်သိမ်း (Auto-Save)',
              id: 'Simpan Otomatis (Auto-Save)',
              km: 'រក្សាទុកស្វ័យប្រវត្តិ (Auto-Save)',
            })
          : pickLangText(langNow, {
              th: `ช่องเซฟที่ ${slotNum}`,
              en: `Save Slot ${slotNum}`,
              my: `သိမ်းဆည်းစလော့ ${slotNum}`,
              id: `Slot Simpanan ${slotNum}`,
              km: `រន្ធរក្សាទុក ${slotNum}`,
            });
      const loadedMoneyStr = `$${loaded.money.toLocaleString()}`;
      pushNotice(
        pickLangText(langNow, {
          th: `โหลด${loaded.label}สำเร็จ! (${loadedMoneyStr} · ${ownedLoadedSpeakers.length} ตู้)`,
          en: `Loaded ${localizedSlotLabel}! (${loadedMoneyStr} · ${ownedLoadedSpeakers.length} units)`,
          my: `${localizedSlotLabel} ဖွင့်ပြီး! (${loadedMoneyStr} · ${ownedLoadedSpeakers.length} လုံး)`,
          id: `${localizedSlotLabel} dimuat! (${loadedMoneyStr} · ${ownedLoadedSpeakers.length} unit)`,
          km: `បានផ្ទុក ${localizedSlotLabel}! (${loadedMoneyStr} · ${ownedLoadedSpeakers.length} ធុង)`,
        }),
      );
    },
    [pushNotice, markSpeakersCleared, unmarkSpeakersCleared, selfClientId],
  );

  const handleDeleteSlot = useCallback(
    (slotId: SaveSlotId) => {
      deleteSaveSlot(slotId);
      if (slotId === 'auto') {
        setLastAutoSavedAt(null);
      }
      refreshSaveSummaries();
      audioRef.current?.playSfx('delete');
      pushNotice(
        pickLangText(stateRef.current.lang, {
          th: 'ลบข้อมูลช่องเซฟเรียบร้อยแล้ว',
          en: 'Save slot deleted.',
          my: 'သိမ်းဆည်းစလော့ကို ဖျက်ပြီးပါပြီ။',
          id: 'Slot simpanan dihapus.',
          km: 'បានលុបទិន្នន័យរន្ធរក្សាទុករួចរាល់។',
        }),
      );
    },
    [refreshSaveSummaries, pushNotice],
  );

  const handleResetNewGame = useCallback(
    (clearAllSlots = false) => {
      const curr = stateRef.current;
      const ownerNow = curr.selfId || 'local';
      const clientNow = mpRef.current?.getClientId() || selfClientId;
      const onlineIds = new Set(curr.players.map((p) => p.id).filter(Boolean));
      const clearedOwnedIds = curr.speakers
        .filter((s) => isSpeakerOwner(s, ownerNow, clientNow, onlineIds))
        .map((s) => s.id);
      const remainingForeignSpeakers = curr.speakers.filter(
        (s) => !isSpeakerOwner(s, ownerNow, clientNow, onlineIds),
      );
      const foreignIds = new Set(remainingForeignSpeakers.map((s) => s.id));
      const remainingForeignCables = curr.cables.filter(
        (c) => foreignIds.has(c.fromId) && foreignIds.has(c.toId),
      );
      markSpeakersCleared(clearedOwnedIds);
      mpRef.current?.sendSpeakersClear(clearedOwnedIds, curr.players.length <= 1);
      hasResetToCleanRef.current = true;

      setMoney(STARTING_MONEY);
      setPassiveIncomeElapsedSec(0);
      setInventory({});
      setCharacterSlots(createEmptyCharacterSlots());
      setSpeakers(remainingForeignSpeakers);
      setCables(remainingForeignCables);
      setMixer(DEFAULT_MIXER);
      setWeatherMode('auto');
      setSelectedSpeakerId(null);
      setConnectSourceId(null);
      setPlacementCatalogId(null);
      setBuildCatalogId(null);
      setDraftSpeakers([]);
      setCheckoutModalOpen(false);
      setCheckoutReceipt(null);
      setActivePlacementSlot(null);
      engineRef.current?.syncSpeakersAndCables(remainingForeignSpeakers, remainingForeignCables);
      engineRef.current?.teleportPlayerTo('park');

      if (clearAllSlots) {
        skipNextAutoSaveRef.current = true;
        deleteSaveSlot('auto');
        deleteSaveSlot('slot_1');
        deleteSaveSlot('slot_2');
        deleteSaveSlot('slot_3');
        setLastAutoSavedAt(null);
      } else {
        // Persist a clean empty auto-save with current timestamp so older manual slots do not auto-load on reload
        const cleanPayload = buildSavePayload({
          slotId: 'auto',
          money: STARTING_MONEY,
          inventory: {},
          characterSlots: createEmptyCharacterSlots(),
          speakers: [],
          cables: [],
          mixer: DEFAULT_MIXER,
          weatherMode: 'auto',
          settings: curr.settings,
          playerTransform: {
            x: PUBLIC_PARK_LAYOUT.spawnX,
            y: 0,
            z: PUBLIC_PARK_LAYOUT.spawnZ,
            rotY: PUBLIC_PARK_LAYOUT.spawnRotY,
          },
        });
        writeSaveSlot('auto', cleanPayload);
        setLastAutoSavedAt(cleanPayload.savedAt);
      }

      refreshSaveSummaries();
      setShowSaveLoad(false);
      setPhase('playing');
      syncSessionDataCookie({ activeSlot: 'auto' });
      audioRef.current?.playSfx('click');
      pushNotice(
        clearAllSlots
          ? pickLangText(stateRef.current.lang, {
              th: 'ล้างข้อมูลทั้งหมดและช่องเซฟ 1–3 เรียบร้อยแล้ว! (เริ่มใหม่ $25,000)',
              en: 'Cleared all data and Save Slots 1–3! (New budget $25,000)',
              my: 'ဒေတာအားလုံးနှင့် စလော့ ၁–၃ ကို ရှင်းလင်းပြီးပါပြီ! (စတင်ငွေ $25,000)',
              id: 'Semua data & Slot Simpanan 1–3 dihapus! (Mulai baru $25,000)',
              km: 'បានសម្អាតទិន្នន័យទាំងអស់ និងរន្ធ 1–3 រួចរាល់! (ចាប់ផ្ដើមថ្មី $25,000)',
            })
          : pickLangText(stateRef.current.lang, {
              th: 'ล้างชุดเครื่องเสียงปัจจุบันและเริ่มเกมใหม่เรียบร้อยแล้ว (งบ $25,000)',
              en: 'Reset current rig & started a new game ($25,000 budget).',
              my: 'လက်ရှိစပီကာများကို ရှင်းလင်းပြီး ဂိမ်းအသစ်စတင်ပါပြီ ($25,000)။',
              id: 'Rig saat ini direset & permainan baru dimulai (saldo $25,000).',
              km: 'បានសម្អាតឈុតបច្ចុប្បន្ន ហើយចាប់ផ្ដើមហ្គេមថ្មី ($25,000)។',
            }),
      );
    },
    [refreshSaveSummaries, pushNotice, markSpeakersCleared],
  );

  const handleStartGame = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.playSfx('click');
    setShowSettings(false);
    setShowWardrobe(false);
    setShowCredits(false);
    setShowSaveLoad(false);
    setPhase('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleToggleFreeCam = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const nextActive = !engine.isFreeCamActive();
    engine.setFreeCamActive(nextActive);
    setFreeCamUiHidden(false);
    audioRef.current?.unlock();
    audioRef.current?.playSfx('click');
    pushNotice(
      nextActive
        ? pickLangText(stateRef.current.lang, {
            th: 'เปิดโหมดฟรีแคมถ่ายรูปแล้ว! บิน หน้า/ถอยหลัง/ซ้าย/ขวา/ขึ้น/ลง หมุนกล้อง 360° และซูมเข้าออกได้อิสระ',
            en: 'Free Cam Photo Mode enabled! Fly in 6-DOF, orbit 360°, and zoom freely.',
            my: 'Free Cam ဓာတ်ပုံမုဒ် ဖွင့်ပြီးပါပြီ! 360° လွတ်လပ်စွာ ပျံသန်းရိုက်ကူးနိုင်သည်။',
            id: 'Mode Foto Free Cam aktif! Terbang bebas 6-DOF, putar 360°, dan zoom.',
            km: 'បានបើកម៉ូដ Free Cam ថតរូប! ហោះហើរ បង្វិល 360° និងពង្រីកបង្រួមដោយសេរី។',
          })
        : pickLangText(stateRef.current.lang, {
            th: 'ออกจากโหมดฟรีแคม กลับสู่มุมมองตัวละครปกติ',
            en: 'Exited Free Cam back to normal character view.',
            my: 'Free Cam မှထွက်ပြီး ပုံမှန်မြင်ကွင်းသို့ ပြန်သွားပါပြီ။',
            id: 'Keluar dari Free Cam ke tampilan karakter normal.',
            km: 'បានចេញពី Free Cam ត្រឡប់ទៅមុំមើលតួអង្គធម្មតា។',
          }),
    );
  }, [pushNotice]);

  const handleCaptureFreeCamPhoto = useCallback(() => {
    const dataUrl = engineRef.current?.capturePhotoDataUrl();
    if (!dataUrl) {
      pushNotice(
        pickLangText(stateRef.current.lang, {
          th: 'ไม่สามารถบันทึกภาพได้ในขณะนี้',
          en: 'Unable to capture photo right now.',
          my: 'ယခုအချိန်တွင် ဓာတ်ပုံရိုက်၍မရပါ။',
          id: 'Tidak dapat mengambil foto saat ini.',
          km: 'មិនអាចថតរូបបាននៅពេលនេះទេ។',
        }),
      );
      return;
    }
    setLastCapturedPhotoUrl(dataUrl);
    audioRef.current?.unlock();
    audioRef.current?.playSfx('click');
    try {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `thai-sound-freecam-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // ignore if download attribute is blocked in headless environment
    }
    pushNotice(
      pickLangText(stateRef.current.lang, {
        th: 'ถ่ายรูปสำเร็จ! บันทึกภาพ PNG และแสดงตัวอย่างมุมขวาล่างแล้ว',
        en: 'Photo captured! Saved PNG and previewed at bottom-right.',
        my: 'ဓာတ်ပုံရိုက်ပြီးပါပြီ! PNG သိမ်းဆည်းပြီး ညာဘက်အောက်တွင် ပြသထားသည်။',
        id: 'Foto berhasil diambil! PNG disimpan dan ditampilkan di kanan bawah.',
        km: 'ថតរូបជោគជ័យ! រក្សាទុក PNG និងបង្ហាញរូបគំរូនៅជ្រុងខាងស្តាំក្រោម។',
      }),
    );
  }, [pushNotice]);

  useEffect(() => {
    const holding = phase === 'playing' && phoneOpen && phoneSettings.show3dPhoneInHand;
    engineRef.current?.setLocalPlayerPhoneState(holding, phoneCameraFacing);
    mpRef.current?.sendPhoneState(holding, phoneCameraFacing);
  }, [phase, phoneOpen, phoneSettings.show3dPhoneInHand, phoneCameraFacing]);

  const handleTogglePhone = useCallback(() => {
    audioRef.current?.unlock();
    setPhoneOpen((prev) => {
      const next = !prev;
      audioRef.current?.playSfx(next ? 'phone_open' : 'phone_close');
      return next;
    });
  }, []);

  const handleUpdatePhoneSettings = useCallback((next: PhoneSettings) => {
    setPhoneSettings(next);
    writeStoredPhoneSettings(next);
  }, []);

  const handleRenderPhoneCameraPreview = useCallback(
    (canvas: HTMLCanvasElement, facing: PhoneCameraFacing) =>
      engineRef.current?.renderPhoneCameraPreview(canvas, facing) ?? false,
    [],
  );

  const handleDeletePhonePhoto = useCallback((id: string) => {
    setPhonePhotos((prev) => {
      const next = removePhonePhoto(prev, id);
      writeStoredPhoneGallery(next);
      return next;
    });
  }, []);

  // Global keyboard shortcuts (Title Enter/Space start, Playing F FreeCam, H Hide FreeCam UI, Esc/P close popups or pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const curr = stateRef.current;

      if (
        curr.phase === 'title' &&
        curr.introVideoDone &&
        curr.langConfirmed &&
        curr.graphicsConfirmed &&
        !curr.showSettings &&
        !curr.showWardrobe &&
        !curr.showCredits
      ) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleStartGame();
        }
        return;
      }

      const modalOpen =
        curr.showSettings ||
        curr.showCredits ||
        curr.showQuickMenu ||
        curr.showTeamModal ||
        curr.showMusicModal ||
        curr.showMixerModal ||
        curr.showSaveLoad ||
        curr.showVehicleWorkshop ||
        curr.showStoreShop ||
        curr.checkoutModalOpen ||
        curr.riceFieldSummaryOpen;

      if (e.code === 'KeyM' && curr.phase === 'playing') {
        const otherModalOpen =
          curr.showSettings ||
          curr.showCredits ||
          curr.showTeamModal ||
          curr.showMusicModal ||
          curr.showMixerModal ||
          curr.showSaveLoad ||
          curr.showVehicleWorkshop ||
          curr.showStoreShop ||
          curr.checkoutModalOpen ||
          curr.riceFieldSummaryOpen;
        if (!otherModalOpen) {
          e.preventDefault();
          setShowQuickMenu((v) => !v);
          return;
        }
      }

      if (e.code === 'KeyF' && curr.phase === 'playing' && !modalOpen) {
        e.preventDefault();
        handleToggleFreeCam();
        return;
      }

      if (e.code === 'KeyH' && curr.phase === 'playing' && curr.freeCamActive && !modalOpen) {
        e.preventDefault();
        setFreeCamUiHidden((v) => !v);
        return;
      }

      if (
        (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4') &&
        curr.phase === 'playing' &&
        !curr.freeCamActive &&
        !modalOpen
      ) {
        const slotNum = Number(e.code.slice(5)) as CharacterSlotNumber;
        setTargetSaveSlot(slotNum);
        const slotData = curr.characterSlots[slotNum];
        if (slotData) {
          setPlacementCatalogId(null);
          setSelectedSpeakerId(null);
          setActivePlacementSlot((prev) => (prev === slotNum ? null : slotNum));
        } else {
          setActivePlacementSlot(null);
        }
        return;
      }

      if (e.code === 'KeyE' && curr.phase === 'playing' && !curr.freeCamActive && !modalOpen) {
        if (curr.riceFieldInZone && curr.riceFieldNearClump && !curr.drivingVehicleId) {
          e.preventDefault();
          audioRef.current?.unlock();
          engineRef.current?.triggerRiceHarvest();
          return;
        }
        if (curr.drivingVehicleId || curr.nearVehicle) {
          e.preventDefault();
          audioRef.current?.unlock();
          engineRef.current?.enterOrExitNearestVehicle();
          return;
        }
        if (curr.inBuildZone) {
          e.preventDefault();
          audioRef.current?.unlock();
          audioRef.current?.playSfx('click');
          if (curr.buildZoneKind === 'vehicle' && !curr.buildModeActive) {
            setShowVehicleWorkshop(true);
          } else if (!curr.buildModeActive) {
            setBuildModeActive(true);
            setShopCollapsed(false);
            setDockModeRequest((prev) => ({ mode: 'shop', seq: prev.seq + 1 }));
          }
          return;
        }
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (curr.checkoutModalOpen) {
          if (curr.checkoutReceiptOpen) {
            handleCloseCheckoutAfterSuccess();
          } else {
            setCheckoutModalOpen(false);
          }
        } else if (curr.riceFieldSummaryOpen) {
          setRiceFieldSummary(null);
        } else if (curr.showQuickMenu) {
          setShowQuickMenu(false);
        } else if (curr.showTeamModal) {
          setShowTeamModal(false);
        } else if (curr.showSettings) {
          setShowSettings(false);
        } else if (curr.showCredits) {
          setShowCredits(false);
        } else if (curr.showSaveLoad) {
          setShowSaveLoad(false);
        } else if (curr.showMusicModal) {
          setShowMusicModal(false);
        } else if (curr.showMixerModal) {
          setShowMixerModal(false);
        } else if (curr.showVehicleWorkshop) {
          setShowVehicleWorkshop(false);
        } else if (curr.showStoreShop) {
          setShowStoreShop(false);
        } else if (e.code === 'Escape' && curr.freeCamActive) {
          engineRef.current?.setFreeCamActive(false);
        } else if (curr.phase === 'playing') {
          setPhase('paused');
        } else if (curr.phase === 'paused') {
          setPhase('playing');
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyV' && curr.inSpeakerBuildZone && curr.phase === 'playing') {
        e.preventDefault();
        studioShortcutRef.current.onDuplicate();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && curr.inSpeakerBuildZone && curr.phase === 'playing') {
        e.preventDefault();
        studioShortcutRef.current.onUndo();
        return;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStartGame, handleToggleFreeCam, handleCloseCheckoutAfterSuccess]);

  const handleMoveSelected = useCallback(
    (delta: { dx?: number; dy?: number; dz?: number; dRotY?: number }) => {
      if (!selectedSpeakerId) return;
      if (selectedSpeakerId.startsWith('draft_')) {
        setDraftSpeakers((prev) => {
          const target = prev.find((s) => s.id === selectedSpeakerId);
          if (!target) return prev;
          const nextX = target.x + (delta.dx ?? 0);
          const nextZ = target.z + (delta.dz ?? 0);
          if (!isPointInWarehouseBuildZone(nextX, nextZ)) {
            audioRef.current?.unlock();
            audioRef.current?.playSfx('error');
            pushNotice(t(stateRef.current.lang, 'outOfBuildZonePlaceWarning'));
            return prev;
          }
          return applyMoveSpeaker(prev, selectedSpeakerId, delta);
        });
        return;
      }
      const actorOwner = stateRef.current.selfId || 'local';
      const actorClient = mpRef.current?.getClientId() || selfClientId;
      const onlineIds = new Set(stateRef.current.players.map((p) => p.id).filter(Boolean));
      setSpeakers((prev) => {
        const target = prev.find((s) => s.id === selectedSpeakerId);
        if (!target || !isSpeakerOwner(target, actorOwner, actorClient, onlineIds)) return prev;
        const nextX = target.x + (delta.dx ?? 0);
        const nextZ = target.z + (delta.dz ?? 0);
        if (!target.anchoredVehicleId && isPointInWarehouseFrontYard(nextX, nextZ)) {
          audioRef.current?.unlock();
          audioRef.current?.playSfx('error');
          pushNotice(t(stateRef.current.lang, 'warehouseFrontYardNoPlaceWarning'));
          return prev;
        }
        let next = applyMoveSpeaker(prev, selectedSpeakerId, delta);
        const updated = next.find((s) => s.id === selectedSpeakerId);
        if (updated) {
          let finalSp = updated;
          if (updated.anchoredVehicleId) {
            const veh = stateRef.current.vehicles.find((v) => v.id === updated.anchoredVehicleId);
            if (veh) {
              finalSp = anchorSpeakerToVehicle(updated, veh);
              next = next.map((s) => (s.id === selectedSpeakerId ? finalSp : s));
            }
          }
          mpRef.current?.sendSpeakerUpdate(finalSp);
        }
        return next;
      });
    },
    [selectedSpeakerId, selfClientId, pushNotice],
  );

  const handleSetSelectedTransform = useCallback(
    (pos: { x?: number; y?: number; z?: number; rotY?: number }) => {
      if (!selectedSpeakerId) return;
      if (selectedSpeakerId.startsWith('draft_')) {
        setDraftSpeakers((prev) => {
          const target = prev.find((s) => s.id === selectedSpeakerId);
          if (!target) return prev;
          const nextX = pos.x ?? target.x;
          const nextZ = pos.z ?? target.z;
          if (!isPointInWarehouseBuildZone(nextX, nextZ)) {
            audioRef.current?.unlock();
            audioRef.current?.playSfx('error');
            pushNotice(t(stateRef.current.lang, 'outOfBuildZonePlaceWarning'));
            return prev;
          }
          return applySetSpeakerTransform(prev, selectedSpeakerId, pos);
        });
        return;
      }
      const actorOwner = stateRef.current.selfId || 'local';
      const actorClient = mpRef.current?.getClientId() || selfClientId;
      const onlineIds = new Set(stateRef.current.players.map((p) => p.id).filter(Boolean));
      setSpeakers((prev) => {
        const target = prev.find((s) => s.id === selectedSpeakerId);
        if (!target || !isSpeakerOwner(target, actorOwner, actorClient, onlineIds)) return prev;
        const nextX = pos.x ?? target.x;
        const nextZ = pos.z ?? target.z;
        if (!target.anchoredVehicleId && isPointInWarehouseFrontYard(nextX, nextZ)) {
          audioRef.current?.unlock();
          audioRef.current?.playSfx('error');
          pushNotice(t(stateRef.current.lang, 'warehouseFrontYardNoPlaceWarning'));
          return prev;
        }
        let next = applySetSpeakerTransform(prev, selectedSpeakerId, pos);
        const updated = next.find((s) => s.id === selectedSpeakerId);
        if (updated) {
          let finalSp = updated;
          if (updated.anchoredVehicleId) {
            const veh = stateRef.current.vehicles.find((v) => v.id === updated.anchoredVehicleId);
            if (veh) {
              finalSp = anchorSpeakerToVehicle(updated, veh);
              next = next.map((s) => (s.id === selectedSpeakerId ? finalSp : s));
            }
          }
          mpRef.current?.sendSpeakerUpdate(finalSp);
        }
        return next;
      });
    },
    [selectedSpeakerId, selfClientId, pushNotice],
  );

  const handleScaleSelected = useCallback(
    (scale: { scaleX?: number; scaleY?: number; scaleZ?: number }) => {
      if (!selectedSpeakerId) return;
      const actorOwner = stateRef.current.selfId || 'local';
      const actorClient = mpRef.current?.getClientId() || selfClientId;
      const onlineIds = new Set(stateRef.current.players.map((p) => p.id).filter(Boolean));
      const target = stateRef.current.speakers.find((s) => s.id === selectedSpeakerId);
      if (!target || !isSpeakerOwner(target, actorOwner, actorClient, onlineIds)) {
        pushNotice(t(stateRef.current.lang, getSpeakerLockNoticeKey(target?.catalogId)));
        return;
      }
      const res = applyScaleSpeaker(stateRef.current.speakers, selectedSpeakerId, scale);
      if (!res.ok) {
        pushNotice(
          stateRef.current.lang === 'th'
            ? res.reason || 'โมเดลเครื่องเสียงไม่สามารถยืดขนาดได้'
            : pickLangText(stateRef.current.lang, {
                th: 'โมเดลเครื่องเสียงไม่สามารถยืดขนาดได้',
                en: 'Audio models cannot be resized.',
                my: 'အသံပစ္စည်းမော်ဒယ်များကို အရွယ်အစားပြောင်း၍မရပါ။',
                id: 'Model audio tidak dapat diubah ukurannya.',
                km: 'ម៉ូដែលឧបករណ៍សំឡេងមិនអាចកែខ្នាតបានទេ។',
              }),
        );
        return;
      }
      setSpeakers(res.speakers);
      const updated = res.speakers.find((s) => s.id === selectedSpeakerId);
      if (updated) mpRef.current?.sendSpeakerUpdate(updated);
    },
    [selectedSpeakerId, selfClientId, pushNotice],
  );

  const handleUploadCinemaImage = useCallback(
    async (speakerId: string, file: File) => {
      const curr = stateRef.current;
      const actorOwner = curr.selfId || 'local';
      const actorClient = mpRef.current?.getClientId() || selfClientId;
      const target = curr.speakers.find((s) => s.id === speakerId);
      if (!canEditCinemaScreen(target, actorOwner, actorClient)) {
        pushNotice(t(curr.lang, 'toastCinemaNotOwner'));
        return;
      }
      const compressedDataUrl = await compressCinemaImageFile(file);
      if (!compressedDataUrl) {
        pushNotice(t(curr.lang, 'toastCinemaImageInvalid'));
        return;
      }
      const res = applySetCinemaScreenImage(
        stateRef.current.speakers,
        speakerId,
        stateRef.current.selfId || 'local',
        compressedDataUrl,
        mpRef.current?.getClientId() || selfClientId,
      );
      if (!res.ok || !res.updated) {
        pushNotice(curr.lang === 'th' ? res.reason || t(curr.lang, 'toastCinemaNotOwner') : t(curr.lang, 'toastCinemaNotOwner'));
        return;
      }
      setSpeakers(res.speakers);
      mpRef.current?.sendSpeakerUpdate(res.updated);
      audioRef.current?.playSfx('click');
      pushNotice(t(stateRef.current.lang, 'toastCinemaImageUpdated'));
    },
    [pushNotice, selfClientId],
  );

  const handleResetCinemaImage = useCallback(
    (speakerId: string) => {
      const curr = stateRef.current;
      const actorOwner = curr.selfId || 'local';
      const actorClient = mpRef.current?.getClientId() || selfClientId;
      const res = applySetCinemaScreenImage(curr.speakers, speakerId, actorOwner, undefined, actorClient);
      if (!res.ok || !res.updated) {
        pushNotice(curr.lang === 'th' ? res.reason || t(curr.lang, 'toastCinemaNotOwner') : t(curr.lang, 'toastCinemaNotOwner'));
        return;
      }
      setSpeakers(res.speakers);
      mpRef.current?.sendSpeakerUpdate(res.updated);
      audioRef.current?.playSfx('click');
      pushNotice(t(curr.lang, 'toastCinemaImageReset'));
    },
    [pushNotice, selfClientId],
  );

  const handleUpdateLedSign = useCallback(
    (speakerId: string, text: string, mode: LedSignMode) => {
      const curr = stateRef.current;
      const actorOwner = curr.selfId || 'local';
      const actorClient = mpRef.current?.getClientId() || selfClientId;
      const target = curr.speakers.find((s) => s.id === speakerId);
      if (!canEditLedSign(target, actorOwner, actorClient)) {
        pushNotice(t(curr.lang, 'ledSignOwnerOnlyNotice'));
        return;
      }
      const res = applyUpdateLedSign(curr.speakers, speakerId, actorOwner, text, mode, actorClient);
      if (!res.ok || !res.updated) {
        pushNotice(curr.lang === 'th' ? res.reason || t(curr.lang, 'toastLedSignTooLong') : t(curr.lang, 'toastLedSignTooLong'));
        return;
      }
      setSpeakers(res.speakers);
      mpRef.current?.sendSpeakerUpdate(res.updated);
      audioRef.current?.playSfx('click');
      pushNotice(t(curr.lang, 'toastLedSignUpdated'));
    },
    [pushNotice, selfClientId],
  );

  const handleUpdateAmpBands = useCallback(
    (speakerId: string, band: AmpBand) => {
      const curr = stateRef.current;
      const actorOwner = curr.selfId || 'local';
      const actorClient = mpRef.current?.getClientId() || selfClientId;
      const onlineIds = new Set(curr.players.map((p) => p.id).filter(Boolean));
      const target = curr.speakers.find((s) => s.id === speakerId);
      if (!target || !isSpeakerOwner(target, actorOwner, actorClient, onlineIds)) {
        pushNotice(t(curr.lang, getSpeakerLockNoticeKey(target?.catalogId)));
        return;
      }
      const res = applyUpdateSpeakerAmpBands(curr.speakers, speakerId, band);
      if (!res.updated) return;
      const targetMeta = getCatalogItem(target.catalogId);
      const isAmpTarget = targetMeta?.category === 'amp';
      const autoConn = autoConnectMatchingRigCables(
        res.speakers,
        curr.cables,
        speakerId,
        actorOwner,
        actorClient,
      );
      setSpeakers(res.speakers);
      stateRef.current.speakers = res.speakers;
      if (isAmpTarget && curr.mixer.manualOpenBands) {
        const nextMixer = sanitizeMixerState({ ...curr.mixer, manualOpenBands: undefined });
        setMixer(nextMixer);
        stateRef.current.mixer = nextMixer;
      }
      if (autoConn.added.length > 0) {
        setCables(autoConn.cables);
        stateRef.current.cables = autoConn.cables;
        for (const cab of autoConn.added) {
          mpRef.current?.sendCableAdd(cab);
        }
        audioRef.current?.playSfx('connect');
        pushNotice(
          pickLangText(curr.lang, {
            th: `เลือกโหมดและเชื่อมต่อสายแยกย่านเสียงอัตโนมัติ ${autoConn.added.length} เส้น!`,
            en: `Selected band mode & auto-wired ${autoConn.added.length} band cable(s)!`,
            my: `မုဒ်ရွေးချယ်ပြီး ကြိုး ${autoConn.added.length} ချောင်း အလိုအလျောက်ချိတ်ပြီး!`,
            id: `Mode dipilih & terhubung otomatis ${autoConn.added.length} kabel band!`,
            km: `បានជ្រើសម៉ូដ និងភ្ជាប់ខ្សែបែងចែកសំឡេងស្វ័យប្រវត្តិ ${autoConn.added.length} ខ្សែ!`,
          }),
        );
      } else {
        audioRef.current?.playSfx('click');
      }
      hasSessionMutatedRef.current = true;
      persistCurrentState('auto');
      mpRef.current?.sendSpeakerUpdate(res.updated);
    },
    [pushNotice, selfClientId, persistCurrentState],
  );

  const handleToggleAnchorToVehicle = useCallback(() => {
    if (!selectedSpeakerId) return;
    const curr = stateRef.current;
    const actorOwner = curr.selfId || 'local';
    const actorClient = mpRef.current?.getClientId() || selfClientId;
    const onlineIds = new Set(curr.players.map((p) => p.id).filter(Boolean));
    const sp = curr.speakers.find((s) => s.id === selectedSpeakerId);
    if (!sp) return;
    if (!isSpeakerOwner(sp, actorOwner, actorClient, onlineIds)) {
      pushNotice(t(curr.lang, getSpeakerLockNoticeKey(sp.catalogId)));
      return;
    }
    if (sp.anchoredVehicleId) {
      const released = unanchorSpeakerFromVehicle(sp);
      setSpeakers((prev) => prev.map((item) => (item.id === sp.id ? released : item)));
      mpRef.current?.sendSpeakerUpdate(released);
      audioRef.current?.playSfx('click');
      pushNotice(
        pickLangText(curr.lang, {
          th: 'ปลดสมอเรือออกจากรถเรียบร้อยแล้ว',
          en: 'Unanchored gear from vehicle.',
          my: 'ကားမှ ကျောက်ဆူးဖြုတ်ပြီးပါပြီ။',
          id: 'Jangkar dilepas dari kendaraan.',
          km: 'បានដោះយុថ្កាចេញពីរថយន្តរួចរាល់។',
        }),
      );
      return;
    }
    if (curr.vehicles.length === 0) {
      pushNotice(
        pickLangText(curr.lang, {
          th: 'ยังไม่มีรถในลาน — กรุณาเสกรถที่โกดังสร้างรถยนต์ก่อน',
          en: 'No vehicle in yard — spawn one at the Vehicle Warehouse first.',
          my: 'ကွင်းထဲတွင် ကားမရှိသေးပါ — ကားဂိုဒေါင်တွင် အရင်ထုတ်ပါ။',
          id: 'Belum ada kendaraan di halaman — buat di Gudang Kendaraan dulu.',
          km: 'មិនទាន់មានរថយន្តនៅទីលានទេ — សូមបង្កើតនៅឃ្លាំងរថយន្តជាមុនសិន។',
        }),
      );
      return;
    }
    let closest = curr.vehicles[0];
    let bestD = Infinity;
    for (const v of curr.vehicles) {
      const d = Math.hypot(v.x - sp.x, v.z - sp.z);
      if (d < bestD) {
        bestD = d;
        closest = v;
      }
    }
    const anchored = anchorSpeakerToVehicle(sp, closest);
    setSpeakers((prev) => prev.map((item) => (item.id === sp.id ? anchored : item)));
    mpRef.current?.sendSpeakerUpdate(anchored);
    audioRef.current?.playSfx('connect');
    const carMeta = getVehicleCatalogItem(closest.modelId);
    const carName = curr.lang === 'th' ? (carMeta?.thaiName ?? 'รถ') : (carMeta?.name ?? 'Vehicle');
    pushNotice(
      pickLangText(curr.lang, {
        th: `เชื่อมต่อสมอเรือเข้ากับ ${carName} เรียบร้อย!`,
        en: `Anchored gear to ${carName}!`,
        my: `${carName} ပေါ်သို့ ကျောက်ဆူးချိတ်ဆက်ပြီးပါပြီ!`,
        id: `Perangkat ditambatkan ke ${carName}!`,
        km: `បានភ្ជាប់យុថ្កាទៅកាន់ ${carName} រួចរាល់!`,
      }),
    );
  }, [selectedSpeakerId, selfClientId, pushNotice]);

  const handleBuildAndSpawnVehicle = useCallback(
    (modelId: VehicleModelId, isFreeRespawn: boolean) => {
      const car = getVehicleCatalogItem(modelId);
      if (!car) return;
      const langNow = stateRef.current.lang;
      const effectivePrice = stateRef.current.storeEntitlements.vipVehiclePackUnlocked
        ? Math.round(car.price * 0.65)
        : car.price;
      if (!isFreeRespawn) {
        if (stateRef.current.money < effectivePrice) {
          const priceStr = `$${effectivePrice.toLocaleString()}`;
          pushNotice(
            pickLangText(langNow, {
              th: `เงินไม่เพียงพอ (ต้องใช้ ${priceStr})`,
              en: `Insufficient funds (need ${priceStr})`,
              my: `ငွေမလုံလောက်ပါ (${priceStr} လိုအပ်သည်)`,
              id: `Saldo tidak cukup (perlu ${priceStr})`,
              km: `ថវិកាមិនគ្រប់គ្រាន់ (ត្រូវការ ${priceStr})`,
            }),
          );
          return;
        }
        setMoney((m) => m - effectivePrice);
        setOwnedVehicleModels((prev) => (prev.includes(modelId) ? prev : [...prev, modelId]));
      }
      engineRef.current?.spawnVehicle(modelId);
      setShowVehicleWorkshop(false);
      setZonePromptDismissed(true);
      audioRef.current?.unlock();
      audioRef.current?.playSfx('place');
      const carLabel = langNow === 'th' ? car.thaiName : car.name;
      pushNotice(
        pickLangText(langNow, {
          th: `ประกอบและเสกรถ ${carLabel} สำเร็จ! เดินไปกด E เพื่อขึ้นรถได้เลย`,
          en: `Built & spawned ${carLabel}! Walk near and press E to drive.`,
          my: `${carLabel} တည်ဆောက်ထုတ်ယူပြီး! အနားသို့သွား၍ E နှိပ်ပြီးမောင်းပါ။`,
          id: `${carLabel} dirakit & dikeluarkan! Dekati dan tekan E untuk mengemudi.`,
          km: `ដំឡើង និងបញ្ចេញរថយន្ត ${carLabel} ជោគជ័យ! ដើរទៅជិតហើយចុច E ដើម្បីបើកបរ។`,
        }),
      );
    },
    [pushNotice],
  );

  const handleReturnSelectedToInventory = useCallback(() => {
    const curr = stateRef.current;
    const targetId = curr.selectedSpeakerId;
    if (!targetId) return;
    if (targetId.startsWith('draft_')) {
      setDraftSpeakers((prev) => prev.filter((s) => s.id !== targetId));
      setSelectedSpeakerId(null);
      setConnectSourceId(null);
      audioRef.current?.playSfx('click');
      pushNotice(t(curr.lang, 'checkoutClearDraftBtn'));
      return;
    }
    const actorOwner = curr.selfId || 'local';
    const actorClient = mpRef.current?.getClientId() || selfClientId;
    const onlineIds = new Set(curr.players.map((p) => p.id).filter(Boolean));
    const target = curr.speakers.find((s) => s.id === targetId);
    if (!target) {
      setSelectedSpeakerId(null);
      setConnectSourceId(null);
      return;
    }
    if (!isSpeakerOwner(target, actorOwner, actorClient, onlineIds)) {
      pushNotice(t(curr.lang, getSpeakerLockNoticeKey(target.catalogId)));
      return;
    }
    const res = applyReturnSpeakerToInventory(curr.inventory, curr.speakers, curr.cables, targetId);
    stateRef.current = {
      ...curr,
      inventory: res.inventory,
      speakers: res.speakers,
      cables: res.cables,
      selectedSpeakerId: null,
      connectSourceId: null,
    };
    hasSessionMutatedRef.current = true;
    markSpeakersCleared([targetId]);
    setInventory(res.inventory);
    setSpeakers(res.speakers);
    setCables(res.cables);
    if (res.speakers.length === 0) {
      setMixer((prev) => (prev.isPlaying ? { ...prev, isPlaying: false } : prev));
    }
    persistCurrentState('auto');
    mpRef.current?.sendSpeakerRemove(targetId);
    setSelectedSpeakerId(null);
    setConnectSourceId(null);
    audioRef.current?.playSfx('click');
    pushNotice(
      pickLangText(curr.lang, {
        th: 'เก็บอุปกรณ์กลับเข้าช่องเก็บของเรียบร้อยแล้ว',
        en: 'Returned gear to inventory.',
        my: 'ပစ္စည်းကို အိတ်ထဲသို့ ပြန်သိမ်းပြီးပါပြီ။',
        id: 'Perangkat dikembalikan ke inventaris.',
        km: 'បានទុកឧបករណ៍ចូលក្នុងឃ្លាំងវិញរួចរាល់។',
      }),
    );
  }, [selfClientId, pushNotice, markSpeakersCleared, persistCurrentState]);

  const handlePackAllToInventory = useCallback(() => {
    const curr = stateRef.current;
    const actorOwner = curr.selfId || 'local';
    const actorClient = mpRef.current?.getClientId() || selfClientId;
    const onlineIds = new Set(curr.players.map((p) => p.id).filter(Boolean));
    const res = applyPackAllSpeakersToInventory(
      curr.inventory,
      curr.speakers,
      curr.cables,
      actorOwner,
      actorClient,
      onlineIds,
    );
    if (!res.ok || res.packedIds.length === 0) {
      pushNotice(
        curr.lang === 'th'
          ? res.reason || 'ยังไม่มีลำโพงของคุณในฉากสำหรับเก็บเข้าคลัง'
          : pickLangText(curr.lang, {
              th: 'ยังไม่มีลำโพงของคุณในฉากสำหรับเก็บเข้าคลัง',
              en: 'No owned speakers in scene to pack into Backpack.',
              my: 'အိတ်ထဲသိမ်းရန် နေရာတွင် သင့်စပီကာ မရှိသေးပါ။',
              id: 'Belum ada speaker milik Anda di area untuk disimpan.',
              km: 'មិនទាន់មានបំពងសំឡេងរបស់អ្នកនៅលើទីលានសម្រាប់ទុកក្នុងឃ្លាំងទេ។',
            }),
      );
      return;
    }
    stateRef.current = {
      ...curr,
      inventory: res.inventory,
      speakers: res.speakers,
      cables: res.cables,
      selectedSpeakerId: null,
      connectSourceId: null,
      placementCatalogId: null,
      activePlacementSlot: null,
    };
    hasSessionMutatedRef.current = true;
    markSpeakersCleared(res.packedIds);
    mpRef.current?.sendSpeakersClear(res.packedIds, false);
    setInventory(res.inventory);
    setSpeakers(res.speakers);
    setCables(res.cables);
    if (res.speakers.length === 0) {
      setMixer((prev) => (prev.isPlaying ? { ...prev, isPlaying: false } : prev));
    }
    persistCurrentState('auto');
    setSelectedSpeakerId(null);
    setConnectSourceId(null);
    setPlacementCatalogId(null);
    setActivePlacementSlot(null);
    engineRef.current?.resetPlacementAndDragState();
    audioRef.current?.playSfx('place');
    pushNotice(
      pickLangText(curr.lang, {
        th: `เก็บอุปกรณ์ทั้งหมด ${res.packedCount} ชิ้นกลับเข้า Backpack / คลังของฉันเรียบร้อยแล้ว!`,
        en: `Packed all ${res.packedCount} unit(s) into Backpack / Inventory!`,
        my: `ပစ္စည်း ${res.packedCount} ခုလုံးကို Backpack ထဲသို့ သိမ်းပြီးပါပြီ!`,
        id: `Semua ${res.packedCount} unit dikemas ke Backpack / Inventaris!`,
        km: `បានទុកឧបករណ៍ទាំង ${res.packedCount} គ្រឿងចូល Backpack / ឃ្លាំងរបស់ខ្ញុំរួចរាល់!`,
      }),
    );
  }, [selfClientId, pushNotice, markSpeakersCleared, persistCurrentState]);

  const handleSellFromInventory = useCallback(
    (catalogId: string, quantity = 1) => {
      const curr = stateRef.current;
      const res = applySellFromInventory(curr.money, curr.inventory, catalogId, quantity);
      if (!res.ok) {
        pushNotice(
          curr.lang === 'th'
            ? res.reason || 'ไม่มีอุปกรณ์รุ่นนี้ในคลังสำหรับขายคืน'
            : pickLangText(curr.lang, {
                th: 'ไม่มีอุปกรณ์รุ่นนี้ในคลังสำหรับขายคืน',
                en: 'Item not available in inventory to sell.',
                my: 'ပြန်ရောင်းရန် ဤပစ္စည်း အိတ်ထဲတွင် မရှိပါ။',
                id: 'Item tidak tersedia di inventaris untuk dijual.',
                km: 'មិនមានឧបករណ៍នេះក្នុងឃ្លាំងសម្រាប់លក់វិញទេ។',
              }),
        );
        return;
      }
      const nextPlacement =
        curr.placementCatalogId === catalogId && (res.inventory[catalogId] ?? 0) <= 0
          ? null
          : curr.placementCatalogId;
      stateRef.current = {
        ...curr,
        money: res.money,
        inventory: res.inventory,
        placementCatalogId: nextPlacement,
      };
      hasSessionMutatedRef.current = true;
      setMoney(res.money);
      setInventory(res.inventory);
      if (nextPlacement !== curr.placementCatalogId) {
        setPlacementCatalogId(null);
      }
      persistCurrentState('auto');
      triggerMoneyGainFeedback(res.refund);
      const item = getCatalogItem(catalogId);
      const itemLabel = curr.lang === 'th' ? (item?.thaiName ?? 'อุปกรณ์') : (item?.name ?? 'Equipment');
      const refundStr = `$${res.refund.toLocaleString()}`;
      pushNotice(
        pickLangText(curr.lang, {
          th: `ขายคืน ${itemLabel} x${res.soldQuantity} จากคลังแล้ว ได้รับเงินคืน ${refundStr}`,
          en: `Sold ${itemLabel} x${res.soldQuantity} from inventory for ${refundStr}.`,
          my: `${itemLabel} x${res.soldQuantity} ပြန်ရောင်းပြီး ${refundStr} ရရှိပါသည်။`,
          id: `Menjual ${itemLabel} x${res.soldQuantity} dari inventaris seharga ${refundStr}.`,
          km: `បានលក់ ${itemLabel} x${res.soldQuantity} ពីឃ្លាំង ទទួលប្រាក់វិញ ${refundStr}។`,
        }),
      );
    },
    [pushNotice, persistCurrentState, triggerMoneyGainFeedback],
  );

  const handleDeleteSelected = useCallback(() => {
    const curr = stateRef.current;
    const targetId = curr.selectedSpeakerId;
    if (!targetId) return;
    if (targetId.startsWith('draft_')) {
      setDraftSpeakers((prev) => prev.filter((s) => s.id !== targetId));
      setSelectedSpeakerId(null);
      setConnectSourceId(null);
      audioRef.current?.playSfx('click');
      pushNotice(t(curr.lang, 'checkoutClearDraftBtn'));
      return;
    }
    const actorOwner = curr.selfId || 'local';
    const actorClient = mpRef.current?.getClientId() || selfClientId;
    const onlineIds = new Set(curr.players.map((p) => p.id).filter(Boolean));
    const target = curr.speakers.find((s) => s.id === targetId);
    if (!target) {
      setSelectedSpeakerId(null);
      setConnectSourceId(null);
      return;
    }
    if (!isSpeakerOwner(target, actorOwner, actorClient, onlineIds)) {
      pushNotice(t(curr.lang, getSpeakerLockNoticeKey(target.catalogId)));
      return;
    }
    const res = applyDeleteSpeaker(curr.money, curr.speakers, curr.cables, targetId);
    stateRef.current = {
      ...curr,
      money: res.money,
      speakers: res.speakers,
      cables: res.cables,
      selectedSpeakerId: null,
      connectSourceId: null,
    };
    hasSessionMutatedRef.current = true;
    markSpeakersCleared([targetId]);
    setMoney(res.money);
    setSpeakers(res.speakers);
    setCables(res.cables);
    if (res.speakers.length === 0) {
      setMixer((prev) => (prev.isPlaying ? { ...prev, isPlaying: false } : prev));
    }
    persistCurrentState('auto');
    mpRef.current?.sendSpeakerRemove(targetId);
    setSelectedSpeakerId(null);
    setConnectSourceId(null);
    triggerMoneyGainFeedback(res.refund);
    const refundStr = `$${res.refund.toLocaleString()}`;
    pushNotice(
      pickLangText(curr.lang, {
        th: `ขายคืนตู้ลำโพงแล้ว ได้รับเงินคืน ${refundStr}`,
        en: `Sold unit & refunded ${refundStr}`,
        my: `စပီကာပြန်ရောင်းပြီး ${refundStr} ပြန်ရရှိပါသည်`,
        id: `Unit terjual & dana kembali ${refundStr}`,
        km: `បានលក់ធុងបំពងសំឡេង ទទួលប្រាក់វិញ ${refundStr}`,
      }),
    );
  }, [selfClientId, pushNotice, markSpeakersCleared, persistCurrentState, triggerMoneyGainFeedback]);

  const handleCancelServerConnect = useCallback(() => {
    serverLoadAbortRef.current?.abort();
    serverLoadAbortRef.current = null;
    if (streamAnimFrameRef.current !== null) {
      cancelAnimationFrame(streamAnimFrameRef.current);
      streamAnimFrameRef.current = null;
    }
    mpRef.current?.cancelPendingJoinWaiters('Cancelled by user');
    audioRef.current?.stopLoadingBgm();
    setServerLoadState(createInitialServerLoadState());
    if (stateRef.current.phase === 'streaming_world') {
      engineRef.current?.setWorldStreamProgress(1);
      setPhase('playing');
    }
  }, []);

  const handleConnectToServer = useCallback(
    async (opts: {
      roomId: string;
      password?: string;
      playerName?: string;
      hostIp?: string;
      port?: number;
      serverConfig?: CreateServerPayload;
      displayName?: string;
      minSplashMs?: number;
    }) => {
      const mp = mpRef.current;
      if (!mp) return;

      // Cancel any in-flight loading/streaming pipeline first
      serverLoadAbortRef.current?.abort();
      if (streamAnimFrameRef.current !== null) {
        cancelAnimationFrame(streamAnimFrameRef.current);
        streamAnimFrameRef.current = null;
      }

      const ctrl = new AbortController();
      serverLoadAbortRef.current = ctrl;

      setShowMultiplayer(false);
      setShowSettings(false);
      setShowSaveLoad(false);
      setShowMusicModal(false);
      setShowMixerModal(false);
      setSelectedSpeakerId(null);

      const serverSummary = serversList.find((s) => s.id === opts.roomId);
      const targetServerName =
        opts.displayName ||
        opts.serverConfig?.serverName ||
        serverSummary?.serverName ||
        opts.roomId;
      const endpointHost = opts.hostIp || serverSummary?.hostIp || '127.0.0.1';
      const endpointPort = opts.port || serverSummary?.port || 3000;
      const targetEndpoint = `${endpointHost}:${endpointPort}`;

      audioRef.current?.unlock();
      audioRef.current?.fadeOutTitleBgm(500);
      audioRef.current?.startLoadingBgm();

      manualRoomSwitchRef.current = true;
      const handshakePromise = mp.waitForRoomInit(opts.roomId);
      mp.switchServer({
        roomId: opts.roomId,
        password: opts.password,
        playerName: opts.playerName || stateRef.current.playerName,
        hostIp: endpointHost,
        port: endpointPort,
        serverConfig: opts.serverConfig,
      });

      const loadRes = await runServerConnectAndAssetLoadPipeline({
        targetServerName,
        targetEndpoint,
        waitForServerHandshake: () => handshakePromise,
        onStateChange: (nextLoadState) => {
          setServerLoadState(nextLoadState);
        },
        signal: ctrl.signal,
        minSplashMs: opts.minSplashMs,
      });

      if (!loadRes.ok || ctrl.signal.aborted) {
        audioRef.current?.fadeOutLoadingBgm(800);
        return;
      }

      // Transition cleanly from Splash -> High-Angle Aerial World Streaming + Ambient Wind
      audioRef.current?.fadeOutLoadingBgm(1400);
      engineRef.current?.setWorldStreamProgress(0);
      engineRef.current?.setPhase('streaming_world');
      setPhase('streaming_world');

      const streamDurationMs = 3800;
      const streamStartMs = performance.now();
      let lastUiBucket = -1;

      await new Promise<void>((resolve) => {
        const tick = (now: number) => {
          if (ctrl.signal.aborted) {
            resolve();
            return;
          }
          const p = Math.max(0, Math.min(1, (now - streamStartMs) / streamDurationMs));
          engineRef.current?.setWorldStreamProgress(p);
          const waveIdx = computeWorldStreamWaveIndex(p, WORLD_STREAM_WAVE_COUNT);
          const uiBucket = Math.round(p * 25);
          if (uiBucket !== lastUiBucket || p >= 1) {
            lastUiBucket = uiBucket;
            setServerLoadState((prev) => ({
              ...prev,
              phase: 'streaming_world',
              streamProgress01: p,
              streamWaveIndex: waveIdx,
              elapsedMs: Math.max(0, Date.now() - prev.startedAtMs),
              categories: {
                ...prev.categories,
                world: { loaded: waveIdx, total: WORLD_STREAM_WAVE_COUNT, done: p >= 1 },
              },
            }));
          }
          if (p >= 1) {
            resolve();
            return;
          }
          streamAnimFrameRef.current = requestAnimationFrame(tick);
        };
        streamAnimFrameRef.current = requestAnimationFrame(tick);
      });

      streamAnimFrameRef.current = null;
      if (ctrl.signal.aborted) return;

      engineRef.current?.setWorldStreamProgress(1);
      engineRef.current?.setPhase('playing');
      setPhase('playing');
      setServerLoadState(createInitialServerLoadState());
      pushNotice(`${t(stateRef.current.lang, 'serverLoadConnected')}: ${targetServerName}`);
    },
    [serversList, pushNotice],
  );

  const handleToggleMic = useCallback(async () => {
    setVoiceError(null);
    const ids = players.map((p) => p.id);
    const next = await mpRef.current?.toggleMicrophone(ids);
    setMicActive(Boolean(next));
  }, [players]);

  const handleToggleCameraShakeBlur = useCallback(() => {
    setSettings((prev) => {
      const nextVal = !prev.graphics.cameraShakeBlur;
      pushNotice(
        nextVal
          ? pickLangText(stateRef.current.lang, {
              th: 'เปิดเอฟเฟกต์กล้องสั่นเบลอตามจังหวะเพลงแล้ว',
              en: 'Beat-synced camera shake blur enabled',
              my: 'သီချင်းစည်းချက်လိုက် ကင်မရာတုန်ခါမှု ဖွင့်ပြီး',
              id: 'Efek getar kamera sesuai ketukan diaktifkan',
              km: 'បានបើកបែបផែនកាមេរ៉ាញ័រតាមចង្វាក់ភ្លេង',
            })
          : pickLangText(stateRef.current.lang, {
              th: 'ปิดเอฟเฟกต์กล้องสั่นเบลอตามจังหวะเพลงแล้ว',
              en: 'Beat-synced camera shake blur disabled',
              my: 'သီချင်းစည်းချက်လိုက် ကင်မရာတုန်ခါမှု ပိတ်ပြီး',
              id: 'Efek getar kamera sesuai ketukan dimatikan',
              km: 'បានបិទបែបផែនកាមេរ៉ាញ័រតាមចង្វាក់ភ្លេង',
            }),
      );
      return {
        ...prev,
        graphics: {
          ...prev.graphics,
          cameraShakeBlur: nextVal,
        },
      };
    });
  }, [pushNotice]);

  const handleUploadCustomAudio = useCallback(
    (file: File) => {
      audioRef.current?.unlock();
      audioRef.current?.loadCustomAudioFile(file);
      const curr = stateRef.current;
      const check = canPlayMusicWithSpeakers(curr.speakers);
      setMixer((prev) => ({
        ...prev,
        trackId: 'custom',
        customTrackName: file.name,
        isPlaying: check.ok,
      }));
      if (!check.ok) {
        pushNotice(
          curr.lang === 'th'
            ? check.reason || t(curr.lang, 'toastNoSpeakersToPlay')
            : t(curr.lang, 'toastNoSpeakersToPlay'),
        );
      } else {
        pushNotice(
          pickLangText(curr.lang, {
            th: `โหลดเพลง ${file.name} และเริ่มเล่นทันที`,
            en: `Loaded ${file.name} and playing now`,
            my: `${file.name} ဖွင့်ပြီး စတင်ဖွင့်နေပါသည်`,
            id: `Memuat ${file.name} dan langsung diputar`,
            km: `បានផ្ទុកបទ ${file.name} ហើយចាក់ភ្លាម`,
          }),
        );
      }
    },
    [pushNotice],
  );

  const metrics = useMemo(() => computeSystemMetrics(speakers, cables), [speakers, cables]);
  const ampPower = useMemo(
    () =>
      computeRigPowerAmplification(speakers, cables, {
        baseSpeakerDB: mixer.baseSpeakerDB,
        speakerStackMultiplier: mixer.speakerStackMultiplier,
      }),
    [speakers, cables, mixer.baseSpeakerDB, mixer.speakerStackMultiplier],
  );
  const totalInventoryCount = useMemo(() => getTotalInventoryCount(inventory), [inventory]);
  const ownedPlacedSpeakerCount = useMemo(() => {
    const actorOwner = selfId || 'local';
    return speakers.filter((s) => isSpeakerOwner(s, actorOwner, selfClientId, onlinePlayerIds)).length;
  }, [speakers, selfId, selfClientId, onlinePlayerIds]);

  useEffect(() => {
    audioRef.current?.setPowerAmplification(ampPower);
  }, [ampPower]);
  const selectedSpeaker = useMemo(
    () =>
      speakers.find((s) => s.id === selectedSpeakerId) ||
      draftSpeakers.find((s) => s.id === selectedSpeakerId) ||
      null,
    [speakers, draftSpeakers, selectedSpeakerId],
  );

  const inSpeakerBuildZone = inBuildZone && buildZoneKind === 'speaker';

  const handleCapturePhonePhoto = useCallback(
    (facing: PhoneCameraFacing): PhonePhotoItem | null => {
      audioRef.current?.unlock();
      const dataUrl = engineRef.current?.capturePhoneCameraPhoto(facing);
      if (!dataUrl) return null;
      if (phonePoseRef.current.shutterSound) {
        audioRef.current?.playSfx('shutter');
      }
      const item: PhonePhotoItem = {
        id: `ph_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        dataUrl,
        facing,
        takenAt: Date.now(),
        splDb: Math.round(ampPower.splDb * 10) / 10,
      };
      setPhonePhotos((prev) => {
        const next = appendPhonePhoto(prev, item);
        writeStoredPhoneGallery(next);
        return next;
      });
      pushNotice(t(stateRef.current.lang, 'phoneCamSavedToast'));
      return item;
    },
    [ampPower.splDb, pushNotice],
  );

  const handleEnterBuildMode = useCallback(
    (initialMode: 'shop' | 'inventory') => {
      audioRef.current?.unlock();
      audioRef.current?.playSfx('click');
      const canOpenBuildShop = stateRef.current.inSpeakerBuildZone;
      const effectiveMode: 'shop' | 'inventory' =
        initialMode === 'shop' && !canOpenBuildShop ? 'inventory' : initialMode;
      setBuildModeActive(true);
      setShopCollapsed(false);
      setZonePromptDismissed(false);
      setDockModeRequest((prev) => ({ mode: effectiveMode, seq: prev.seq + 1 }));
      if (initialMode === 'shop' && !canOpenBuildShop) {
        pushNotice(t(stateRef.current.lang, 'buildZoneOnlyWarning'));
      } else {
        pushNotice(
          effectiveMode === 'shop'
            ? t(stateRef.current.lang, 'inBuildZoneGhostHint')
            : t(stateRef.current.lang, 'backpackDeployAnywhereHint'),
        );
      }
    },
    [pushNotice],
  );

  const handleExitBuildMode = useCallback(() => {
    setBuildModeActive(false);
    setShopCollapsed(true);
    setPlacementCatalogId(null);
    setBuildCatalogId(null);
    setConnectSourceId(null);
    setZonePromptDismissed(true);
  }, []);

  useEffect(() => {
    if (phase === 'playing' && pendingDeepLinkTeamId) {
      setShowTeamModal(true);
    }
  }, [phase, pendingDeepLinkTeamId]);

  const anyModalOpen =
    showSettings ||
    showWardrobe ||
    showCredits ||
    showQuickMenu ||
    showMultiplayer ||
    showTeamModal ||
    showMusicModal ||
    showMixerModal ||
    showSaveLoad ||
    showVehicleWorkshop ||
    showStoreShop ||
    checkoutModalOpen;

  const studioInspectorVisible =
    inSpeakerBuildZone &&
    !freeCam.active &&
    !vehicleSnap.drivingVehicleId &&
    !anyModalOpen &&
    !shopCollapsed;

  const activeStudioSelectedIds = useMemo(() => {
    const raw =
      studioMultiSelect && studioSelectedIds.length > 0
        ? studioSelectedIds
        : selectedSpeakerId
          ? [selectedSpeakerId]
          : [];
    if (studioEditPurchased) {
      return raw.filter((id) => !id.startsWith('draft_'));
    }
    return raw;
  }, [studioMultiSelect, studioSelectedIds, selectedSpeakerId, studioEditPurchased]);

  const studioTotalPrice = useMemo(() => {
    if (studioEditPurchased) {
      const selSet = new Set(activeStudioSelectedIds);
      const list = selSet.size > 0 ? speakers.filter((s) => selSet.has(s.id)) : speakers;
      return computeStudioTotalValue(list);
    }
    return computeStudioTotalValue(draftSpeakers);
  }, [studioEditPurchased, activeStudioSelectedIds, speakers, draftSpeakers]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b0d11] select-none">
      {/* Isolated WebGL Canvas Container (never torn down by React HUD updates) */}
      <div ref={canvasMountRef} data-testid="webgl-viewport" className="fixed inset-0 z-0 touch-none" />

      {/* First-Screen Auto-Playing Intro Video (Fades out smoothly on completion) */}
      {phase === 'title' && !introVideoDone && (
        <IntroVideoOverlay onFinished={handleIntroVideoFinished} />
      )}

      {/* First-Screen Language Selection Gate */}
      {phase === 'title' && introVideoDone && !langConfirmed && (
        <LanguageGateOverlay
          initialLanguage={lang}
          modalLayout={modalLayout}
          onConfirm={handleConfirmLanguage}
        />
      )}

      {/* Post-Language Graphics Tier Gate (Low / Max — locked once confirmed) */}
      {phase === 'title' && introVideoDone && langConfirmed && !graphicsConfirmed && (
        <GraphicsGateOverlay
          lang={lang}
          initialTier={settings.graphics.preset === 'low' ? 'low' : 'max'}
          modalLayout={modalLayout}
          onConfirm={handleConfirmGraphics}
        />
      )}

      {/* Title Screen */}
      {phase === 'title' && introVideoDone && langConfirmed && graphicsConfirmed && !showWardrobe && (
        <TitleOverlay
          lang={lang}
          compactMobile={compactMobile}
          playerName={playerName}
          rainbowNameplate={storeEntitlements.rainbowNameplateUnlocked}
          vipGoldenAura={storeEntitlements.vipGoldenAuraUnlocked}
          onChangePlayerName={handleChangePlayerName}
          onPlay={handleStartGame}
          onOpenSettings={() => {
            audioRef.current?.unlock();
            setShowSettings(true);
          }}
          onOpenWardrobe={() => {
            audioRef.current?.unlock();
            audioRef.current?.playSfx('click');
            setWardrobePreviewMotion('idle');
            setWardrobePreviewYawOffset(0);
            setShowWardrobe(true);
          }}
          onOpenCredits={() => {
            audioRef.current?.unlock();
            setShowCredits(true);
          }}
          muted={settings.audio.muted}
          onToggleMute={() => {
            audioRef.current?.unlock();
            setSettings((prev) => ({
              ...prev,
              audio: { ...prev.audio, muted: !prev.audio.muted },
            }));
          }}
          savedSummary={
            initialAutoLoad
              ? {
                  money,
                  speakerCount: speakers.length,
                  inventoryCount: totalInventoryCount,
                }
              : null
          }
        />
      )}

      {/* Active Playing HUD */}
      {phase === 'playing' && (
        <>
          <ServerRestartOverlay
            lang={lang}
            compactMobile={compactMobile}
            restartState={restartState}
            nowMs={restartNowMs}
            announcementToastVisible={restartNowMs < announceBannerUntilMs}
          />
          {!freeCamUiHidden && (
            <TopHud
              lang={lang}
              compactMobile={compactMobile}
              money={money}
              moneyGainEvent={moneyGainEvent}
              passiveIncomeCountdownSec={Math.max(1, PASSIVE_INCOME_INTERVAL_SEC - Math.floor(passiveIncomeElapsedSec))}
              totalWatts={metrics.totalWatts}
              ampTotalWatts={ampPower.ampTotalWatts}
              loudnessGain={ampPower.loudnessGain}
              splDb={ampPower.splDb}
              speakerCount={speakers.length}
              cableCount={cables.length}
              listenZone={listenZone}
              listenGain={listenGain}
              cameraShakeBlur={settings.graphics.cameraShakeBlur}
              onToggleCameraShakeBlur={handleToggleCameraShakeBlur}
              freeCamActive={freeCam.active}
              onToggleFreeCam={handleToggleFreeCam}
              weatherMode={weatherMode}
              activeWeather={activeWeather}
              onChangeWeather={(mode) => {
                setWeatherMode(mode);
                mpRef.current?.sendWeather(mode);
              }}
              onlineCount={Math.max(1, players.length)}
              mpStatus={mpStatus}
              micActive={micActive}
              onToggleMic={handleToggleMic}
              onToggleMultiplayer={() => {
                setShowVehicleSpawner(false);
                setShowMultiplayer((v) => !v);
              }}
              onTeleport={(area) => engineRef.current?.teleportPlayerTo(area)}
              worldTimeFormatted={worldTimeFormatted}
              gameTimeFormatted={gameTimeFormatted}
              paAnthemActive={paAnthemActive}
              holidayPhase={holidayState.phase}
              onTriggerAnthem={() => {
                audioRef.current?.unlock();
                engineRef.current?.triggerAnthemBroadcastNow();
                pushNotice(t(lang, 'villagePaNoticeSub'));
              }}
              onInspectFace={() => engineRef.current?.focusCharacterFaceView()}
              phoneOpen={phoneOpen}
              onTogglePhone={handleTogglePhone}
              teamOpen={showTeamModal}
              hasActiveTeam={Boolean(activeTeamId)}
              onOpenTeam={() => {
                audioRef.current?.unlock();
                audioRef.current?.playSfx('click');
                setShowMultiplayer(false);
                setShowVehicleSpawner(false);
                setShowStoreShop(false);
                setShowTeamModal(true);
              }}
              onOpenSaveLoad={() => {
                refreshSaveSummaries();
                setShowSaveLoad(true);
              }}
              onOpenSettings={() => setShowSettings(true)}
              onPause={() => setPhase('paused')}
            />
          )}

          {/* Rice Field Part-Time Work Zone HUD, Timing Bar & Exit Earnings Summary Modal */}
          {!freeCam.active && (
            <RiceFieldHud
              lang={lang}
              compactMobile={compactMobile}
              workState={riceFieldState}
              summary={riceFieldSummary}
              walletMoney={money}
              drivingVehicle={Boolean(vehicleSnap.drivingVehicleId)}
              onHarvest={() => {
                audioRef.current?.unlock();
                engineRef.current?.triggerRiceHarvest();
              }}
              onCloseSummary={() => {
                audioRef.current?.playSfx('click');
                setRiceFieldSummary(null);
              }}
            />
          )}

          {/* Separated Left-Edge Floating Buttons: Music, Mixer, Admin Car */}
          <div
            data-testid="left-audio-dock"
            className={`fixed z-20 flex flex-col pointer-events-auto ${
              compactMobile ? 'left-1.5 top-[38%] -translate-y-1/2 gap-1.5' : 'left-3 top-1/2 -translate-y-1/2 gap-2.5'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                audioRef.current?.unlock();
                setShowMixerModal(false);
                setShowMusicModal(true);
              }}
              aria-label={t(lang, 'dockMusicBtn')}
              className={`flex items-center rounded-lg border shadow-xl transition-colors cursor-pointer ${
                compactMobile ? 'gap-1.5 px-2 py-1.5' : 'gap-2 px-3.5 py-2.5'
              } ${
                mixer.isPlaying
                  ? 'bg-[#171d29]/95 border-amber-400/70 text-amber-200 hover:bg-[#1e2636]'
                  : 'bg-[#0e1118]/95 border-white/15 text-slate-100 hover:border-amber-400/60 hover:text-amber-300'
              }`}
            >
              <Music className={`${compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-amber-400 shrink-0`} />
              <div className="text-left">
                <p className={`${compactMobile ? 'text-[10px]' : 'text-xs'} font-bold leading-none`}>
                  {t(lang, 'dockMusicBtn')}
                </p>
                {!compactMobile && (
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-none">
                    {mixer.isPlaying ? t(lang, 'musicPlayingBadge') : t(lang, 'musicPlayBtn')}
                  </p>
                )}
              </div>
              {mixer.isPlaying && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                audioRef.current?.unlock();
                setShowMusicModal(false);
                setShowMixerModal(true);
              }}
              aria-label={t(lang, 'dockEqBtn')}
              className={`flex items-center rounded-lg bg-[#0e1118]/95 border border-white/15 hover:border-sky-400/60 text-slate-100 hover:text-sky-300 shadow-xl transition-colors cursor-pointer ${
                compactMobile ? 'gap-1.5 px-2 py-1.5' : 'gap-2 px-3.5 py-2.5'
              }`}
            >
              <SlidersHorizontal className={`${compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-sky-400 shrink-0`} />
              <div className="text-left">
                <p className={`${compactMobile ? 'text-[10px]' : 'text-xs'} font-bold leading-none`}>
                  {t(lang, 'dockEqBtn')}
                </p>
                {!compactMobile && (
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-none">EQ & X-Over</p>
                )}
              </div>
            </button>

            <div className={`flex items-center ${compactMobile ? 'gap-1' : 'gap-2'}`}>
              <button
                type="button"
                data-testid="toggle-vehicle-spawner-btn"
                onClick={() => {
                  audioRef.current?.unlock();
                  audioRef.current?.playSfx('click');
                  setShowMultiplayer(false);
                  setShowStoreShop(false);
                  setShowVehicleSpawner((v) => !v);
                }}
                aria-label={t(lang, 'dockAdminCarBtn')}
                className={`flex items-center rounded-lg border shadow-xl transition-colors cursor-pointer ${
                  compactMobile ? 'gap-1.5 px-2 py-1.5' : 'gap-2 px-3.5 py-2.5'
                } ${
                  showVehicleSpawner
                    ? 'bg-[#1f1810]/95 border-amber-400 text-amber-200'
                    : 'bg-[#0e1118]/95 border-white/15 text-slate-100 hover:border-amber-400/60 hover:text-amber-300'
                }`}
              >
                <Car className={`${compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-amber-400 shrink-0`} />
                <div className="text-left">
                  <p className={`${compactMobile ? 'text-[10px]' : 'text-xs'} font-bold leading-none`}>
                    {t(lang, 'dockAdminCarBtn')}
                  </p>
                  {!compactMobile && (
                    <p className="text-[10px] text-slate-400 mt-0.5 leading-none">Admin</p>
                  )}
                </div>
              </button>

              <button
                type="button"
                data-testid="open-store-shop-btn"
                onClick={() => {
                  audioRef.current?.unlock();
                  audioRef.current?.playSfx('click');
                  setShowMultiplayer(false);
                  setShowVehicleSpawner(false);
                  setShowMusicModal(false);
                  setShowMixerModal(false);
                  setShowStoreShop(true);
                }}
                aria-label={t(lang, 'storeBtnLabel')}
                className={`flex items-center rounded-lg border shadow-xl transition-colors cursor-pointer ${
                  compactMobile ? 'gap-1 px-2 py-1.5' : 'gap-2 px-3 py-2.5'
                } ${
                  showStoreShop
                    ? 'bg-[#1f1224]/95 border-pink-400 text-pink-200'
                    : 'bg-[#0e1118]/95 border-pink-400/35 text-slate-100 hover:border-pink-400 hover:text-pink-300'
                }`}
              >
                <ShoppingBag className={`${compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-pink-400 shrink-0`} />
                <div className="text-left">
                  <p className={`${compactMobile ? 'text-[10px]' : 'text-xs'} font-bold leading-none`}>
                    {t(lang, 'storeBtnLabel')}
                  </p>
                  {!compactMobile && (
                    <p className="text-[10px] text-pink-300/80 mt-0.5 leading-none">TrueMoney</p>
                  )}
                </div>
              </button>
            </div>
          </div>

          {/* Centered Categorized Music Pop-up */}
          <MusicModal
            lang={lang}
            compactMobile={compactMobile}
            open={showMusicModal}
            mixer={mixer}
            speakerCount={speakers.length}
            listenZone={listenZone}
            listenGain={listenGain}
            cameraShakeBlur={settings.graphics.cameraShakeBlur}
            onToggleCameraShakeBlur={handleToggleCameraShakeBlur}
            onToggleSubBoost={handleToggleSubBoost}
            onOpenBuildShop={() => handleEnterBuildMode('shop')}
            onClose={() => setShowMusicModal(false)}
            onOpenMixer={() => {
              setShowMusicModal(false);
              setShowMixerModal(true);
            }}
            onSelectTrack={(trackId) => {
              audioRef.current?.unlock();
              if (stateRef.current.warehouseQuietStatus.inQuietZone) {
                audioRef.current?.playSfx('error');
                setMixer((prev) => sanitizeMixerState({ ...prev, trackId, isPlaying: false }));
                pushNotice(t(lang, 'warehouseFrontYardNoPlayWarning'));
                return;
              }
              const check = canPlayMusicWithSpeakers(stateRef.current.speakers);
              if (!check.ok) {
                audioRef.current?.playSfx('error');
                setMixer((prev) => sanitizeMixerState({ ...prev, trackId, isPlaying: false }));
                pushNotice(lang === 'th' ? check.reason || t(lang, 'toastNoSpeakersToPlay') : t(lang, 'toastNoSpeakersToPlay'));
                return;
              }
              setMixer((prev) => sanitizeMixerState({ ...prev, trackId, isPlaying: true }));
            }}
            onTogglePlay={() => {
              audioRef.current?.unlock();
              const curr = stateRef.current;
              if (!curr.mixer.isPlaying) {
                if (curr.warehouseQuietStatus.inQuietZone) {
                  audioRef.current?.playSfx('error');
                  pushNotice(t(lang, 'warehouseFrontYardNoPlayWarning'));
                  return;
                }
                const check = canPlayMusicWithSpeakers(curr.speakers);
                if (!check.ok) {
                  audioRef.current?.playSfx('error');
                  pushNotice(lang === 'th' ? check.reason || t(lang, 'toastNoSpeakersToPlay') : t(lang, 'toastNoSpeakersToPlay'));
                  return;
                }
              }
              setMixer((prev) => sanitizeMixerState({ ...prev, isPlaying: !prev.isPlaying }));
            }}
            onUploadFile={handleUploadCustomAudio}
            onNextTrack={(cat: MusicCategory | 'all', query: string) => {
              audioRef.current?.unlock();
              audioRef.current?.setActiveMusicFilter(cat, query);
              const nextTrack = getNextMusicTrack(stateRef.current.mixer.trackId, cat, query);
              if (stateRef.current.warehouseQuietStatus.inQuietZone) {
                audioRef.current?.playSfx('error');
                setMixer((prev) => sanitizeMixerState({ ...prev, trackId: nextTrack.id, isPlaying: false }));
                pushNotice(t(lang, 'warehouseFrontYardNoPlayWarning'));
                return;
              }
              const check = canPlayMusicWithSpeakers(stateRef.current.speakers);
              const keepBg = stateRef.current.mixer.backgroundMode !== false;
              if (!check.ok && !keepBg) {
                audioRef.current?.playSfx('error');
                setMixer((prev) => sanitizeMixerState({ ...prev, trackId: nextTrack.id, isPlaying: false }));
                pushNotice(lang === 'th' ? check.reason || t(lang, 'toastNoSpeakersToPlay') : t(lang, 'toastNoSpeakersToPlay'));
                return;
              }
              setMixer((prev) => sanitizeMixerState({ ...prev, trackId: nextTrack.id, isPlaying: true }));
            }}
            onPrevTrack={(cat: MusicCategory | 'all', query: string) => {
              audioRef.current?.unlock();
              audioRef.current?.setActiveMusicFilter(cat, query);
              const prevTrack = getPrevMusicTrack(stateRef.current.mixer.trackId, cat, query);
              if (stateRef.current.warehouseQuietStatus.inQuietZone) {
                audioRef.current?.playSfx('error');
                setMixer((prev) => sanitizeMixerState({ ...prev, trackId: prevTrack.id, isPlaying: false }));
                pushNotice(t(lang, 'warehouseFrontYardNoPlayWarning'));
                return;
              }
              const check = canPlayMusicWithSpeakers(stateRef.current.speakers);
              const keepBg = stateRef.current.mixer.backgroundMode !== false;
              if (!check.ok && !keepBg) {
                audioRef.current?.playSfx('error');
                setMixer((prev) => sanitizeMixerState({ ...prev, trackId: prevTrack.id, isPlaying: false }));
                pushNotice(lang === 'th' ? check.reason || t(lang, 'toastNoSpeakersToPlay') : t(lang, 'toastNoSpeakersToPlay'));
                return;
              }
              setMixer((prev) => sanitizeMixerState({ ...prev, trackId: prevTrack.id, isPlaying: true }));
            }}
            onToggleAutoNext={() => {
              audioRef.current?.unlock();
              audioRef.current?.playSfx('click');
              setMixer((prev) =>
                sanitizeMixerState({
                  ...prev,
                  autoNextTrack: prev.autoNextTrack === false,
                }),
              );
            }}
            onToggleBackgroundMode={() => {
              audioRef.current?.unlock();
              audioRef.current?.playSfx('click');
              setMixer((prev) =>
                sanitizeMixerState({
                  ...prev,
                  backgroundMode: prev.backgroundMode === false,
                }),
              );
            }}
          />

          {/* Centered Mixer & 3-Way Crossover Pop-up */}
          <MixerPanel
            lang={lang}
            compactMobile={compactMobile}
            open={showMixerModal}
            mixer={mixer}
            speakerCount={speakers.length}
            ampTotalWatts={ampPower.ampTotalWatts}
            loudnessGain={ampPower.loudnessGain}
            splDb={ampPower.splDb}
            ampPower={ampPower}
            listenZone={listenZone}
            listenGain={listenGain}
            cameraShakeBlur={settings.graphics.cameraShakeBlur}
            onToggleCameraShakeBlur={handleToggleCameraShakeBlur}
            onClose={() => setShowMixerModal(false)}
            onOpenMusic={() => {
              setShowMixerModal(false);
              setShowMusicModal(true);
            }}
            onChangeMixer={(next) => {
              if (next.isPlaying) {
                audioRef.current?.unlock();
                if (stateRef.current.warehouseQuietStatus.inQuietZone) {
                  audioRef.current?.playSfx('error');
                  setMixer(sanitizeMixerState({ ...next, isPlaying: false }));
                  pushNotice(t(lang, 'warehouseFrontYardNoPlayWarning'));
                  return;
                }
                const check = canPlayMusicWithSpeakers(stateRef.current.speakers);
                if (!check.ok) {
                  audioRef.current?.playSfx('error');
                  setMixer(sanitizeMixerState({ ...next, isPlaying: false }));
                  pushNotice(lang === 'th' ? check.reason || t(lang, 'toastNoSpeakersToPlay') : t(lang, 'toastNoSpeakersToPlay'));
                  return;
                }
              }
              setMixer(sanitizeMixerState(next));
            }}
            getMeterSnapshot={() =>
              audioRef.current?.getMeterSnapshot() ?? { sub: 0, mid: 0, high: 0, peak: 0, kick: 0, kickHit: false }
            }
          />

          {/* Active Build Mode Top Banner (only while physically inside warehouse build zone) */}
          {buildModeActive && inBuildZone && !freeCam.active && !anyModalOpen && (
            <div
              data-testid="build-mode-active-bar"
              className={`fixed left-1/2 -translate-x-1/2 z-20 flex items-center rounded-full bg-[#1a0d12]/95 border border-red-500/70 shadow-xl ${
                compactMobile ? 'top-10 gap-1.5 px-2.5 py-0.5' : 'top-[74px] 2xl:top-14 gap-2.5 px-3.5 py-1.5'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <Hammer className={`${compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-red-400`} />
              <span className={`${compactMobile ? 'text-[10px]' : 'text-xs'} font-bold text-red-100`}>
                {t(lang, 'zoneSpeakerTitle')}
              </span>
              <button
                type="button"
                onClick={handleExitBuildMode}
                aria-label={t(lang, 'zoneExitBtn')}
                className={`flex items-center gap-1 rounded-full bg-red-600/80 hover:bg-red-500 font-semibold text-white cursor-pointer ${
                  compactMobile ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
                }`}
              >
                <X className="w-3 h-3" />
                <span>{t(lang, 'zoneExitBtn')}</span>
              </button>
            </div>
          )}

          {/* Warehouse & Front Yard Quiet / Mute Zone Alert Banner */}
          {warehouseQuietStatus.inQuietZone && !freeCam.active && !anyModalOpen && (
            <div
              data-testid="warehouse-quiet-zone-alert"
              role="status"
              className={`fixed left-1/2 -translate-x-1/2 z-20 pointer-events-none flex items-center gap-2.5 rounded-xl bg-[#180d12]/95 border border-rose-500/75 shadow-xl max-w-[92vw] ${
                compactMobile
                  ? `${buildModeActive && inBuildZone ? 'top-[72px]' : 'top-10'} px-2.5 py-1`
                  : `${buildModeActive && inBuildZone ? 'top-[112px] 2xl:top-24' : 'top-[74px] 2xl:top-14'} px-3.5 py-2`
              }`}
            >
              <div className="flex items-center gap-1.5 text-rose-400 shrink-0">
                <VolumeX className={`${compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'}`} />
                <AlertTriangle className={`${compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-amber-400`} />
              </div>
              <div className="min-w-0">
                <p className={`${compactMobile ? 'text-[10px]' : 'text-xs'} font-bold text-rose-100 leading-tight truncate`}>
                  {t(lang, 'warehouseQuietZoneTitle')}
                </p>
                {!compactMobile && (
                  <p className="text-[10px] text-rose-200/90 leading-snug">
                    {t(lang, 'warehouseQuietZoneBody')}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Free Cam & Photo Mode 6-DOF Flight / Rotation / Zoom / Shutter Overlay */}
          {freeCam.active && (
            <FreeCamHud
              lang={lang}
              compactMobile={compactMobile}
              showTouchControls={effectiveShowTouchControls}
              freeCam={freeCam}
              uiHidden={freeCamUiHidden}
              onToggleHideUi={() => setFreeCamUiHidden((v) => !v)}
              onNudge={(delta, dtSec) => engineRef.current?.nudgeFreeCam(delta, dtSec ?? 0.14)}
              onHoldInput={(partial) => engineRef.current?.setFreeCamUiInput(partial)}
              onChangeFov={(fov) => engineRef.current?.setFreeCamFov(fov)}
              onToggleSpeed={() =>
                engineRef.current?.setFreeCamSpeedMultiplier(freeCam.speedMultiplier > 1.5 ? 1 : 2.5)
              }
              onResetView={() => engineRef.current?.resetFreeCamView()}
              onCapturePhoto={handleCaptureFreeCamPhoto}
              lastPhotoUrl={lastCapturedPhotoUrl}
              onClearPhoto={() => setLastCapturedPhotoUrl(null)}
              onExitFreeCam={() => engineRef.current?.setFreeCamActive(false)}
            />
          )}

          {/* Warehouse Translucent Red Zone Entry Interface */}
          <BuildZonePrompt
            lang={lang}
            compactMobile={compactMobile}
            visible={inBuildZone && !freeCam.active && !buildModeActive && !zonePromptDismissed && !anyModalOpen}
            zoneKind={buildZoneKind}
            money={money}
            inventoryCount={totalInventoryCount}
            placedCount={speakers.length}
            onEnterBuildMode={handleEnterBuildMode}
            onOpenVehicleWorkshop={() => {
              audioRef.current?.unlock();
              audioRef.current?.playSfx('click');
              setShowVehicleWorkshop(true);
            }}
            onDismiss={() => setZonePromptDismissed(true)}
          />

          {/* Shop -> Buy to Inventory -> Place from Inventory / Character Slots 1-4 Dock */}
          {!freeCam.active && !vehicleSnap.drivingVehicleId && (
            <BuildDock
              lang={lang}
              compactMobile={compactMobile}
              money={money}
              inventory={inventory}
              collapsed={shopCollapsed}
              onToggleCollapse={() => {
                setShopCollapsed((prev) => {
                  const next = !prev;
                  if (!next) setBuildModeActive(true);
                  return next;
                });
              }}
              externalDockMode={dockModeRequest}
              placementCatalogId={placementCatalogId}
              customBassBoostUnlocked={Boolean(mixer.customBassBoostUnlocked)}
              onBuyCustomBassBoost={handleBuyCustomBassBoost}
              onBuyToInventory={handleBuyToInventory}
              onSelectCatalogForPlacement={(id) => {
                setPlacementCatalogId(id);
                if (id) {
                  setBuildCatalogId(null);
                  setActivePlacementSlot(null);
                  setSelectedSpeakerId(null);
                }
              }}
              onQuickPlaceAhead={(id) => {
                const useCurrentGhost = stateRef.current.placementCatalogId === id;
                const suggested = engineRef.current?.getSuggestedPlacementPos(useCurrentGhost) ?? {
                  x: 0,
                  y: 0,
                  z: 2.5,
                  rotY: 0,
                };
                handlePlaceSpeaker(id, suggested);
              }}
              onRotatePlacement={() => engineRef.current?.rotatePlacementPreview(Math.PI / 4)}
              characterSlots={characterSlots}
              targetSaveSlot={targetSaveSlot}
              onSelectTargetSaveSlot={(slot) => setTargetSaveSlot(slot)}
              activePlacementSlot={activePlacementSlot}
              onSaveRigToCharacterSlot={handleSaveRigToCharacterSlot}
              onClearCharacterSlot={handleClearCharacterSlot}
              onSelectCharacterSlotForPlacement={(slot) => {
                setActivePlacementSlot(slot);
                if (slot) {
                  setPlacementCatalogId(null);
                  setBuildCatalogId(null);
                  setSelectedSpeakerId(null);
                }
              }}
              onQuickPlaceCharacterSlotAhead={(slot) => {
                const useCurrentGhost = stateRef.current.activePlacementSlot === slot;
                const suggested = engineRef.current?.getSuggestedPlacementPos(useCurrentGhost) ?? {
                  x: 0,
                  y: 0,
                  z: 2.5,
                  rotY: 0,
                };
                handleDeployCharacterSlot(slot, suggested);
              }}
              placedSpeakerCount={ownedPlacedSpeakerCount}
              selectedSpeaker={selectedSpeaker}
              ampPower={ampPower}
              getMeterSnapshot={() =>
                audioRef.current?.getMeterSnapshot() ?? { sub: 0, mid: 0, high: 0, peak: 0, kick: 0, kickHit: false }
              }
              bassBoostActive={mixer.subBoost}
              onUpdateAmpBands={handleUpdateAmpBands}
              selfId={selfId || 'local'}
              selfClientId={selfClientId}
              onlinePlayerIds={onlinePlayerIds}
              connectSourceId={connectSourceId}
              gizmoMode={gizmoMode}
              onChangeGizmoMode={setGizmoMode}
              onMoveSelected={handleMoveSelected}
              onSetSelectedTransform={handleSetSelectedTransform}
              onScaleSelected={handleScaleSelected}
              onUploadCinemaImage={handleUploadCinemaImage}
              onResetCinemaImage={handleResetCinemaImage}
              onUpdateLedSign={handleUpdateLedSign}
              spawnedVehicles={vehicleSnap.vehicles}
              onToggleAnchorToVehicle={handleToggleAnchorToVehicle}
              onToggleConnectMode={() => {
                if (!selectedSpeaker) return;
                if (connectSourceId === selectedSpeaker.id) {
                  setConnectSourceId(null);
                } else {
                  setConnectSourceId(selectedSpeaker.id);
                  pushNotice(t(lang, 'dockConnectingCable'));
                }
              }}
              onReturnSelectedToInventory={handleReturnSelectedToInventory}
              onPackAllToInventory={handlePackAllToInventory}
              onSellFromInventory={handleSellFromInventory}
              onDeleteSelected={handleDeleteSelected}
              onDeselect={() => {
                setSelectedSpeakerId(null);
                setConnectSourceId(null);
              }}
              inSpeakerBuildZone={inSpeakerBuildZone}
              inWarehouseFrontYard={warehouseQuietStatus.inFrontYard}
              buildCatalogId={buildCatalogId}
              buildBatchQty={buildBatchQty}
              pendingAmpBands={pendingAmpBands}
              onTogglePendingAmpBand={handleTogglePendingAmpBand}
              ghostValidInZone={ghostValidInZone}
              draftSpeakers={draftSpeakers}
              onSelectCatalogForBuild={handleSelectCatalogForBuild}
              onQuickBuildInZone={handleQuickBuildInZone}
              onOpenBuildCheckout={() => {
                setCheckoutReceipt(null);
                setCheckoutModalOpen(true);
              }}
              onClearDraftBuild={handleClearDraftBuild}
              onGoToSpeakerWarehouse={() => {
                audioRef.current?.unlock();
                audioRef.current?.playSfx('click');
                engineRef.current?.teleportPlayerTo('buildzone');
                pushNotice(t(lang, 'zoneSpeakerTitle'));
              }}
              onLockedBuildShopClick={() => {
                audioRef.current?.unlock();
                audioRef.current?.playSfx('error');
                pushNotice(t(lang, 'buildZoneOnlyWarning'));
              }}
              studioInspectorActive={studioInspectorVisible}
              onOpenVehicleWorkshop={() => {
                audioRef.current?.unlock();
                audioRef.current?.playSfx('click');
                setShowVehicleWorkshop(true);
              }}
              onOpenMixer={() => {
                audioRef.current?.unlock();
                audioRef.current?.playSfx('click');
                setShowMixerModal(true);
              }}
              onOpenSettings={() => {
                audioRef.current?.unlock();
                audioRef.current?.playSfx('click');
                setShowSettings(true);
              }}
            />
          )}

          {/* Right-Side Studio Warehouse Inspector Panel */}
          {studioInspectorVisible && (
            <WarehouseInspectorPanel
              lang={lang}
              compactMobile={compactMobile}
              totalPrice={studioTotalPrice}
              unitCount={studioEditPurchased ? ownedPlacedSpeakerCount : draftSpeakers.length}
              maxUnits={WAREHOUSE_STUDIO_MAX_UNITS}
              hasSelection={activeStudioSelectedIds.length > 0}
              selectedCount={activeStudioSelectedIds.length}
              editPurchasedMode={studioEditPurchased}
              gizmoMode={gizmoMode}
              gizmoVisible={studioGizmoVisible}
              multiSelectMode={studioMultiSelect}
              snapStep={studioSnapStep}
              angleStepDeg={studioAngleStepDeg}
              canUndo={draftUndoStack.length > 0}
              canCheckout={draftSpeakers.length > 0}
              onChangeSnapStep={(step) => {
                setStudioSnapStep(step);
                audioRef.current?.playSfx('click');
              }}
              onChangeAngleStep={(deg) => {
                setStudioAngleStepDeg(deg);
                audioRef.current?.playSfx('click');
              }}
              onDuplicate={handleDuplicateSelected}
              onToggleEditPurchased={() => {
                setStudioEditPurchased((prev) => {
                  const next = !prev;
                  setSelectedSpeakerId(null);
                  setStudioSelectedIds([]);
                  pushNotice(
                    pickLangText(lang, {
                      th: next ? 'โหมดแก้ไขงานที่ซื้อแล้ว' : 'โหมดสร้างงานร่างใหม่',
                      en: next ? 'Editing owned speakers' : 'Draft warehouse build mode',
                      my: next ? 'ဝယ်ပြီးသားပြင်မုဒ်' : 'မူကြမ်းတည်ဆောက်မုဒ်',
                      id: next ? 'Mode edit milik sendiri' : 'Mode draf gudang',
                      km: next ? 'របៀបកែរបស់ទិញរួច' : 'របៀបសាងសង់ព្រាង',
                    }),
                  );
                  return next;
                });
                audioRef.current?.playSfx('click');
              }}
              onCycleGizmoMode={() => {
                setGizmoMode((prev) => (prev === 'move' ? 'rotate' : prev === 'rotate' ? 'stretch' : 'move'));
                audioRef.current?.playSfx('click');
              }}
              onToggleGizmoVisible={() => {
                setStudioGizmoVisible((prev) => !prev);
                audioRef.current?.playSfx('click');
              }}
              onToggleMultiSelect={() => {
                setStudioMultiSelect((prev) => {
                  const next = !prev;
                  if (!next && selectedSpeakerId) {
                    setStudioSelectedIds([selectedSpeakerId]);
                  }
                  return next;
                });
                audioRef.current?.playSfx('click');
              }}
              onResetDraft={handleClearDraftBuild}
              onOpenCheckout={() => {
                if (draftSpeakers.length === 0) {
                  pushNotice(
                    pickLangText(lang, {
                      th: 'ยังไม่มีรายการงานร่าง กรุณาเลือกลำโพงก่อนกดซื้อ',
                      en: 'No staged speakers yet — select equipment to build first',
                      my: 'မူကြမ်းမရှိသေးပါ စပီကာအရင်ရွေးပါ',
                      id: 'Belum ada draf speaker',
                      km: 'មិនទាន់មានធុងបាសព្រាងទេ',
                    }),
                  );
                  return;
                }
                setCheckoutReceipt(null);
                setCheckoutModalOpen(true);
              }}
              onOpenSaveLoad={() => {
                audioRef.current?.unlock();
                audioRef.current?.playSfx('click');
                setShowSaveLoad(true);
              }}
              onUndo={handleStudioUndo}
              onNudge={handleStudioNudge}
              onSnapFloor={handleStudioSnapFloor}
              onResetRotation={handleStudioResetRotation}
              onDelete={handleStudioDelete}
              onConfirm={handleStudioConfirm}
            />
          )}

          {/* Price Summary & Purchase-to-Backpack Checkout Modal inside Speaker Build Zone */}
          <BuildCheckoutModal
            lang={lang}
            compactMobile={compactMobile}
            open={checkoutModalOpen}
            money={money}
            draftSpeakers={draftSpeakers}
            characterSlots={characterSlots}
            targetSaveSlot={targetSaveSlot}
            successReceipt={checkoutReceipt}
            onChangeTargetSlot={(slot) => setTargetSaveSlot(slot)}
            onToggleDraftAmpBand={handleToggleDraftAmpBand}
            onRemoveCatalogFromDraft={handleRemoveCatalogFromDraft}
            onClearDraft={handleClearDraftBuild}
            onConfirmCheckout={handleConfirmBuildCheckout}
            onKeepBuildingInZone={() => {
              setCheckoutModalOpen(false);
              setShopCollapsed(false);
              setDockModeRequest((prev) => ({ mode: 'shop', seq: prev.seq + 1 }));
            }}
            onCloseAfterSuccess={handleCloseCheckoutAfterSuccess}
          />

          <MultiplayerDrawer
            lang={lang}
            playerName={playerName}
            rainbowNameplate={storeEntitlements.rainbowNameplateUnlocked}
            vipGoldenAura={storeEntitlements.vipGoldenAuraUnlocked}
            onRenamePlayer={handleChangePlayerName}
            compactMobile={compactMobile}
            open={showMultiplayer}
            onClose={() => setShowMultiplayer(false)}
            status={mpStatus}
            roomName={roomName}
            currentServerInfo={currentServerInfo}
            selfId={selfId}
            selfClientId={selfClientId}
            players={players}
            speakers={speakers}
            remoteMixers={remoteMixers}
            servers={serversList}
            joinError={mpJoinError}
            messages={chatMessages}
            micActive={micActive}
            voiceError={voiceError}
            onToggleMic={handleToggleMic}
            onSendChat={(text) => mpRef.current?.sendChat(text)}
            onRefreshServers={() => {
              mpRef.current?.fetchServers();
            }}
            onCreateServer={async (payload: CreateServerPayload) => {
              const mp = mpRef.current;
              if (!mp) return { ok: false, error: 'Not ready' };
              const res = await mp.createCustomServer(payload);
              if (res.ok && res.server) {
                void handleConnectToServer({
                  roomId: res.server.id,
                  password: payload.password,
                  playerName: payload.ownerName || playerName,
                  hostIp: res.server.hostIp,
                  port: res.server.port,
                  serverConfig: payload,
                  displayName: res.server.serverName,
                });
              }
              return { ok: res.ok, error: res.error };
            }}
            onJoinServer={(opts) => {
              void handleConnectToServer({
                ...opts,
                playerName: opts.playerName || playerName,
              });
            }}
            onClearJoinError={() => setMpJoinError(null)}
          />

          <TeamModal
            lang={lang}
            open={showTeamModal}
            compactMobile={compactMobile}
            onClose={() => setShowTeamModal(false)}
            money={money}
            playerName={playerName}
            selfClientId={selfClientId}
            teams={teamsList}
            activeTeamId={activeTeamId}
            detailRefreshNonce={teamDetailRefreshNonce}
            latestChatEvent={latestTeamChatEvent}
            initialTeamId={pendingDeepLinkTeamId}
            onConsumeInitialTeamId={() => setPendingDeepLinkTeamId(null)}
            onSetActiveTeamId={handleSetActiveTeamId}
            onDeductMoney={(amount) => setMoney((prev) => Math.max(0, prev - Math.max(0, amount)))}
            onNotice={pushNotice}
            onFetchTeams={async () => (await mpRef.current?.fetchTeams()) ?? []}
            onFetchTeamDetail={async (teamId) =>
              (await mpRef.current?.fetchTeamDetail(teamId)) ?? { ok: false, error: 'Not ready' }
            }
            onCreateTeam={async (payload) =>
              (await mpRef.current?.createTeam(payload)) ?? { ok: false, error: 'Not ready' }
            }
            onJoinTeam={async (teamId, password) =>
              (await mpRef.current?.joinTeam(teamId, password)) ?? { ok: false, error: 'Not ready' }
            }
            onLeaveTeam={async (teamId) =>
              (await mpRef.current?.leaveTeam(teamId)) ?? { ok: false, error: 'Not ready' }
            }
            onModerateMember={async (teamId, targetClientId, action, durationSec) =>
              (await mpRef.current?.moderateTeamMember(teamId, targetClientId, action, durationSec)) ?? {
                ok: false,
                error: 'Not ready',
              }
            }
            onSendTeamChat={async (teamId, text) =>
              (await mpRef.current?.sendTeamChat(teamId, text)) ?? { ok: false, error: 'Not ready' }
            }
            onDisbandTeam={async (teamId) =>
              (await mpRef.current?.disbandTeam(teamId)) ?? { ok: false, error: 'Not ready' }
            }
          />

          {!freeCamUiHidden && (
            <PhoneOverlay
              lang={lang}
              compactMobile={compactMobile}
              isOpen={phoneOpen}
              activeApp={phoneApp}
              cameraFacing={phoneCameraFacing}
              phoneSettings={phoneSettings}
              worldTimeFormatted={worldTimeFormatted}
              selfId={selfId}
              roomName={roomName}
              players={players}
              onlineDirectory={onlineDirectory}
              roomMessages={chatMessages}
              globalMessages={globalChatMessages}
              rigSplDb={ampPower.splDb}
              listenGain={listenGain}
              listenZone={listenZone}
              hasSpeakers={speakers.length > 0}
              isPlaying={mixer.isPlaying}
              getAudioMeter={() =>
                audioRef.current?.getMeterSnapshot() ?? { sub: 0, mid: 0, high: 0, peak: 0, kick: 0, kickHit: false }
              }
              photos={phonePhotos}
              onClose={() => {
                audioRef.current?.playSfx('phone_close');
                setPhoneOpen(false);
              }}
              onSelectApp={setPhoneApp}
              onChangeCameraFacing={setPhoneCameraFacing}
              onUpdatePhoneSettings={handleUpdatePhoneSettings}
              onSendChat={(text: string, scope: ChatScope) => mpRef.current?.sendChat(text, scope)}
              onRenderCameraPreview={handleRenderPhoneCameraPreview}
              onCapturePhoto={handleCapturePhonePhoto}
              onDeletePhoto={handleDeletePhonePhoto}
            />
          )}

          <AdminVehicleDrawer
            lang={lang}
            compactMobile={compactMobile}
            open={showVehicleSpawner}
            onClose={() => setShowVehicleSpawner(false)}
          />

          <StoreShopModal
            lang={lang}
            open={showStoreShop}
            compactMobile={compactMobile}
            money={money}
            entitlements={storeEntitlements}
            onPurchaseVerified={handleStorePurchaseVerified}
            onClose={() => setShowStoreShop(false)}
          />

          <VehicleWorkshopModal
            lang={lang}
            open={showVehicleWorkshop}
            compactMobile={compactMobile}
            money={money}
            ownedModels={ownedVehicleModels}
            spawnedCount={vehicleSnap.vehicles.length}
            vipVehicleDiscountActive={storeEntitlements.vipVehiclePackUnlocked}
            onBuildAndSpawn={handleBuildAndSpawnVehicle}
            onOpenGearDock={() => handleEnterBuildMode('inventory')}
            onClose={() => setShowVehicleWorkshop(false)}
          />

          {/* Floating Enter Vehicle Action when standing beside a spawned Isuzu truck */}
          {vehicleSnap.nearVehicle && !vehicleSnap.drivingVehicleId && !freeCam.active && !anyModalOpen && (
            <button
              type="button"
              data-testid="enter-exit-vehicle-btn"
              onClick={() => {
                audioRef.current?.unlock();
                engineRef.current?.enterOrExitNearestVehicle();
              }}
              aria-label={t(lang, 'vehicleEnterBtn')}
              className={`fixed left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-full border-2 border-sky-400 bg-[#0d1624]/95 hover:bg-[#142238] text-sky-100 shadow-2xl cursor-pointer transition-transform active:scale-95 ${
                compactMobile
                  ? shopCollapsed && !selectedSpeaker
                    ? 'bottom-20 px-3.5 py-1.5 text-xs'
                    : 'top-20 px-3.5 py-1.5 text-xs'
                  : shopCollapsed && !selectedSpeaker
                    ? 'bottom-28 px-5 py-2.5 text-sm font-bold'
                    : 'top-24 px-5 py-2.5 text-sm font-bold'
              }`}
            >
              <CarFront className="w-4 h-4 text-sky-400 shrink-0" />
              <span>{t(lang, 'vehicleEnterBtn')}</span>
            </button>
          )}

          {/* Active Vehicle Driving HUD */}
          {vehicleSnap.drivingVehicleId && !freeCam.active && !anyModalOpen && (() => {
            const activeVeh = vehicleSnap.vehicles.find((v) => v.id === vehicleSnap.drivingVehicleId);
            if (!activeVeh) return null;
            const vehMeta = getVehicleCatalogItem(activeVeh.modelId);
            const speedKmh = Math.round(Math.abs(activeVeh.speed) * 3.6);
            const anchoredOnTruck = speakers.filter((s) => s.anchoredVehicleId === activeVeh.id).length;
            return (
              <div
                data-testid="vehicle-driving-hud"
                className={`fixed inset-x-0 z-20 flex flex-col items-center pointer-events-none gap-2 ${
                  compactMobile ? 'bottom-2 px-2' : 'bottom-4 px-4'
                }`}
              >
                <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-xl bg-[#0d1118]/95 border border-sky-400/50 px-3.5 py-2 shadow-2xl">
                  <div className="flex items-center gap-2 pr-2 border-r border-white/10">
                    <CarFront className="w-4 h-4 text-amber-400 shrink-0" />
                    <div>
                      <p className="text-[11px] font-bold text-white leading-tight">
                        {lang === 'th' ? (vehMeta?.thaiName ?? 'Isuzu D-Max') : (vehMeta?.name ?? 'Isuzu D-Max')}
                      </p>
                      <p className="text-[10px] text-slate-400 flex items-center gap-1.5">
                        <span
                          className={
                            activeVeh.engineState === 'running'
                              ? 'text-emerald-400 font-semibold'
                              : activeVeh.engineState === 'starting'
                                ? 'text-amber-300 font-semibold animate-pulse'
                                : 'text-rose-300 font-semibold'
                          }
                        >
                          {activeVeh.engineState === 'running'
                            ? t(lang, 'vehicleEngineRunning')
                            : activeVeh.engineState === 'starting'
                              ? t(lang, 'vehicleEngineStarting')
                              : t(lang, 'vehicleEngineOff')}
                        </span>
                        {anchoredOnTruck > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-sky-300">
                            · <Anchor className="w-2.5 h-2.5" /> {anchoredOnTruck}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-1 px-2">
                    <Gauge className="w-4 h-4 text-sky-400 self-center" />
                    <span className="font-mono-num text-xl font-bold text-white leading-none">{speedKmh}</span>
                    <span className="text-[10px] text-slate-400 font-semibold">{t(lang, 'vehicleSpeedUnit')}</span>
                  </div>

                  <button
                    type="button"
                    data-testid="toggle-engine-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioRef.current?.unlock();
                      engineRef.current?.toggleEngineStart();
                    }}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                      activeVeh.engineState === 'off'
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-[#0b0d11]'
                        : 'bg-rose-600 hover:bg-rose-500 text-white'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{activeVeh.engineState === 'off' ? t(lang, 'dockStartEngineBtn') : t(lang, 'dockStopEngineBtn')}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="enter-exit-vehicle-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioRef.current?.unlock();
                      engineRef.current?.enterOrExitNearestVehicle();
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-[#1d2433] hover:bg-[#273145] border border-white/15 px-3 py-1.5 text-xs font-bold text-slate-100 cursor-pointer"
                  >
                    <span>{t(lang, 'vehicleExitDriveBtn')}</span>
                  </button>
                </div>

                {effectiveShowTouchControls && (
                  <div className="pointer-events-auto flex items-center justify-between w-full max-w-md px-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Steer Left"
                        onPointerDown={() => engineRef.current?.setVehicleTouchInput({ steer: 1 })}
                        onPointerUp={() => engineRef.current?.setVehicleTouchInput({ steer: 0 })}
                        onPointerLeave={() => engineRef.current?.setVehicleTouchInput({ steer: 0 })}
                        className="px-4 py-2.5 rounded-xl bg-[#111622]/90 border border-white/20 text-white font-bold text-xs active:bg-sky-500/40"
                      >
                        {pickLangText(lang, { th: 'ซ้าย', en: 'Left', my: 'ဘယ်', id: 'Kiri', km: 'ឆ្វេង' })}
                      </button>
                      <button
                        type="button"
                        aria-label="Steer Right"
                        onPointerDown={() => engineRef.current?.setVehicleTouchInput({ steer: -1 })}
                        onPointerUp={() => engineRef.current?.setVehicleTouchInput({ steer: 0 })}
                        onPointerLeave={() => engineRef.current?.setVehicleTouchInput({ steer: 0 })}
                        className="px-4 py-2.5 rounded-xl bg-[#111622]/90 border border-white/20 text-white font-bold text-xs active:bg-sky-500/40"
                      >
                        {pickLangText(lang, { th: 'ขวา', en: 'Right', my: 'ညာ', id: 'Kanan', km: 'ស្តាំ' })}
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Brake / Reverse"
                        onPointerDown={() => engineRef.current?.setVehicleTouchInput({ brake: 1 })}
                        onPointerUp={() => engineRef.current?.setVehicleTouchInput({ brake: 0 })}
                        onPointerLeave={() => engineRef.current?.setVehicleTouchInput({ brake: 0 })}
                        className="px-4 py-2.5 rounded-xl bg-rose-900/90 border border-rose-400/50 text-white font-bold text-xs active:bg-rose-600"
                      >
                        {pickLangText(lang, { th: 'เบรก', en: 'Brake', my: 'ဘရိတ်', id: 'Rem', km: 'ហ្វ្រាំង' })}
                      </button>
                      <button
                        type="button"
                        aria-label="Throttle"
                        onPointerDown={() => engineRef.current?.setVehicleTouchInput({ throttle: 1 })}
                        onPointerUp={() => engineRef.current?.setVehicleTouchInput({ throttle: 0 })}
                        onPointerLeave={() => engineRef.current?.setVehicleTouchInput({ throttle: 0 })}
                        className="px-4 py-2.5 rounded-xl bg-emerald-600/95 border border-emerald-300/60 text-white font-bold text-xs active:bg-emerald-500"
                      >
                        {pickLangText(lang, { th: 'คันเร่ง', en: 'Gas', my: 'လီဗာ', id: 'Gas', km: 'ហ្គាស' })}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Desktop Sprint Toggle Button (synced with Shift key & Engine Sprint) */}
          {!effectiveShowTouchControls && !vehicleSnap.drivingVehicleId && !freeCam.active && !anyModalOpen && (
            <button
              type="button"
              data-testid="desktop-sprint-btn"
              aria-label={t(lang, 'mobileSprint')}
              aria-pressed={sprintActive}
              onClick={(e) => {
                e.currentTarget.blur();
                engineRef.current?.toggleSprint();
              }}
              className={`fixed right-4 bottom-4 z-20 flex items-center gap-1.5 px-3.5 py-2 rounded-lg border-2 font-bold text-xs shadow-xl cursor-pointer transition-all active:scale-95 ${
                sprintActive
                  ? 'bg-emerald-500 text-[#0b0d11] border-emerald-200'
                  : 'bg-[#0d1016]/90 text-slate-200 border-white/20 hover:border-emerald-400/70'
              }`}
            >
              <Zap className={`w-4 h-4 ${sprintActive ? 'text-[#0b0d11]' : 'text-emerald-400'}`} />
              <span>{t(lang, 'mobileSprint')} (Shift)</span>
            </button>
          )}

          {/* Mobile Landscape Virtual Joystick / 4-Way D-Pad & Jump Controls */}
          <MobileControls
            lang={lang}
            visible={effectiveShowTouchControls && !vehicleSnap.drivingVehicleId && !isPortrait && !anyModalOpen && !freeCam.active}
            compact={compactMobile}
            sprinting={sprintActive}
            walkStyle={settings.controls.mobileWalkControlStyle ?? 'joystick'}
            onChangeWalkStyle={(nextStyle) =>
              handleUpdateSettings({
                ...settings,
                controls: {
                  ...settings.controls,
                  mobileWalkControlStyle: nextStyle,
                },
              })
            }
            onJoystickMove={(x, y) => engineRef.current?.setVirtualJoystick(x, y)}
            onJump={() => engineRef.current?.triggerJump()}
            onToggleSprint={() => engineRef.current?.toggleSprint()}
          />

          {/* Compact Non-Blocking Action Toast */}
          {notice && (
            <div
              className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none rounded-md bg-[#0e1118]/95 border border-amber-500/50 font-medium text-amber-300 shadow-lg max-w-[90vw] truncate ${
                compactMobile ? 'top-11 px-3 py-1 text-[10px]' : 'top-24 px-4 py-2 text-xs'
              }`}
            >
              {notice}
            </div>
          )}
        </>
      )}

      {/* Pause Modal */}
      {phase === 'paused' && (
        <div
          className={`fixed inset-0 z-30 flex items-center justify-center bg-black/70 ${
            compactMobile ? 'p-2' : 'p-4'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={t(lang, 'pauseTitle')}
        >
          <div
            className={`w-full rounded-lg bg-[#11151d] border border-white/15 shadow-2xl ${
              compactMobile ? 'max-w-xs p-3.5 space-y-2.5' : 'max-w-sm p-6 space-y-5'
            }`}
          >
            <div>
              <h2 className={`font-display font-bold text-white ${compactMobile ? 'text-lg' : 'text-2xl'}`}>
                {t(lang, 'pauseTitle')}
              </h2>
              <p className={`${compactMobile ? 'text-[11px]' : 'text-xs'} text-slate-400 mt-0.5`}>
                {t(lang, 'pauseSubtitle')}
              </p>
            </div>

            <div
              className={`grid grid-cols-3 gap-2 text-center bg-[#181d28] rounded-md border border-white/10 ${
                compactMobile ? 'p-2' : 'p-3'
              }`}
            >
              <div>
                <p className="text-[10px] text-slate-400">{t(lang, 'hudBudget')}</p>
                <p className={`font-mono-num font-bold text-amber-400 ${compactMobile ? 'text-xs' : 'text-sm'}`}>
                  ${money.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400">{t(lang, 'hudSpeakersUnit')}</p>
                <p className={`font-mono-num font-bold text-white ${compactMobile ? 'text-xs' : 'text-sm'}`}>
                  {speakers.length}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400">{t(lang, 'hudAmpTooltip')}</p>
                <p className={`font-mono-num font-bold text-emerald-400 ${compactMobile ? 'text-xs' : 'text-sm'}`}>
                  {metrics.totalWatts}W
                </p>
              </div>
            </div>

            <div className={`flex flex-col ${compactMobile ? 'gap-1.5' : 'gap-2.5'}`}>
              <button
                type="button"
                onClick={() => setPhase('playing')}
                className={`w-full rounded-md bg-amber-500 hover:bg-amber-400 text-[#0b0d11] font-bold cursor-pointer ${
                  compactMobile ? 'py-1.5 text-xs' : 'py-2.5 text-sm'
                }`}
              >
                {t(lang, 'pauseResume')}
              </button>
              <button
                type="button"
                onClick={() => {
                  refreshSaveSummaries();
                  setShowSaveLoad(true);
                }}
                className={`w-full rounded-md bg-emerald-600/90 hover:bg-emerald-500 text-white font-semibold cursor-pointer ${
                  compactMobile ? 'py-1.5 text-xs' : 'py-2.5 text-sm'
                }`}
              >
                {t(lang, 'pauseSaveLoad')}
              </button>
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className={`w-full rounded-md bg-[#1a202c] hover:bg-[#242c3d] border border-white/15 text-slate-100 font-semibold cursor-pointer ${
                  compactMobile ? 'py-1.5 text-xs' : 'py-2.5 text-sm'
                }`}
              >
                {t(lang, 'pauseSettings')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMixer((prev) => ({ ...prev, isPlaying: false }));
                  setPhase('title');
                }}
                className={`w-full rounded-md bg-[#161a24] hover:bg-rose-950/60 border border-white/10 text-slate-300 font-medium cursor-pointer ${
                  compactMobile ? 'py-1.5 text-xs' : 'py-2.5 text-sm'
                }`}
              >
                {t(lang, 'pauseReturnTitle')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shared Modals */}
      <SaveLoadModal
        lang={lang}
        compactMobile={compactMobile}
        open={showSaveLoad}
        onClose={() => setShowSaveLoad(false)}
        summaries={saveSummaries}
        currentMoney={money}
        currentSpeakerCount={speakers.length}
        currentInventoryCount={totalInventoryCount}
        currentCableCount={cables.length}
        lastAutoSavedAt={lastAutoSavedAt}
        onSaveSlot={handleManualSave}
        onLoadSlot={handleLoadSlot}
        onDeleteSlot={handleDeleteSlot}
        onResetNewGame={handleResetNewGame}
      />

      <QuickMenuModal
        lang={lang}
        open={showQuickMenu}
        compactMobile={compactMobile}
        onClose={() => setShowQuickMenu(false)}
        onOpenSettings={() => setShowSettings(true)}
        onOpenSaveLoad={() => {
          refreshSaveSummaries();
          setShowSaveLoad(true);
        }}
        onOpenMultiplayer={() => setShowMultiplayer(true)}
        onOpenTeam={() => setShowTeamModal(true)}
        onPause={() => setPhase('paused')}
        onReturnTitle={() => {
          setMixer((prev) => ({ ...prev, isPlaying: false }));
          setPhase('title');
        }}
        onSubmitReport={handleSubmitQuickReport}
      />

      {showSettings && (
        <SettingsModal
          lang={lang}
          onChangeLanguage={handleChangeLanguage}
          playerName={playerName}
          onChangePlayerName={handleChangePlayerName}
          worldTimeFormatted={worldTimeFormatted}
          thaiTimeFormatted={gameTimeFormatted}
          compactMobile={compactMobile}
          modalLayout={modalLayout}
          graphicsLocked={graphicsConfirmed}
          settings={settings}
          mixer={mixer}
          onChange={handleUpdateSettings}
          onToggleSubBoost={handleToggleSubBoost}
          onChangeCustomBassBoostLevel={handleChangeCustomBassBoostLevel}
          onLockedCustomBassBoostAttempt={handleLockedCustomBassBoostAttempt}
          onClose={() => setShowSettings(false)}
        />
      )}

      {phase === 'title' && showWardrobe && (
        <WardrobeModal
          lang={lang}
          compactMobile={compactMobile}
          appearance={characterAppearance}
          previewMotion={wardrobePreviewMotion}
          previewYawOffset={wardrobePreviewYawOffset}
          onChangeAppearance={handleUpdateCharacterAppearance}
          onChangePreviewMotion={setWardrobePreviewMotion}
          onChangePreviewYawOffset={setWardrobePreviewYawOffset}
          onClose={() => {
            audioRef.current?.playSfx('click');
            setShowWardrobe(false);
          }}
        />
      )}

      {showCredits && <CreditsModal lang={lang} compactMobile={compactMobile} onClose={() => setShowCredits(false)} />}

      {/* Full-Screen Server Connect Splash + High-Angle World Streaming HUD */}
      <ServerLoadingOverlay
        lang={lang}
        compactMobile={compactMobile}
        loadState={serverLoadState}
        onCancel={handleCancelServerConnect}
      />

      {/* Strict Landscape-Only Lock Overlay for Vertical/Portrait Mobile Screens (never shown when mouse+keyboard connected) */}
      <PortraitLockOverlay visible={isPortrait && !hasMouseKeyboard} lang={lang} />
    </div>
  );
}
