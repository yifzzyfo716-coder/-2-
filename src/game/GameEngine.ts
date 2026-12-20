import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BassWaveShader } from './bassWaveShader';
import {
  computeEnvironmentCullDistances,
  evaluateDistanceCullVisibility,
} from './distanceCulling';
import {
  AUDIO_SHOP_LAYOUT,
  CANAL_BRIDGE_LAYOUT,
  CANAL2_BRIDGE_LAYOUT,
  CLASSIC_VU_GREEN_HEX,
  CLASSIC_VU_RED_HEX,
  COMMERCIAL_DISTRICT_LAYOUT,
  DEFAULT_BASE_SPEAKER_DB,
  DEFAULT_FICTIONAL_WORLD_MINUTES,
  DEFAULT_SPEAKER_STACK_MULTIPLIER,
  FREE_CAM_FOV_DEFAULT,
  LOCOMOTION_SPEED_CONFIG,
  MADE_TO_ORDER_RESTAURANT_LAYOUT,
  PUBLIC_PARK_LAYOUT,
  RICE_FIELD_BRIDGE_LAYOUT,
  RICE_FIELD_ZONE_LAYOUT,
  RURAL_VILLAGE_LAYOUT,
  VEHICLE_BUILD_ZONE,
  VEHICLE_WAREHOUSE_FOOTPRINT,
  VEHICLE_WAREHOUSE_LAYOUT,
  WAREHOUSE_BUILD_ZONE,
  WAREHOUSE_FOOTPRINT,
  WAT_NA_KHOK_LAYOUT,
  beachRoadCenterX,
  clampFreeCamFov,
  computeAmpFanSpatialGain,
  computeAmpKickLedIntensities,
  computeAmpUnitChannelsVu,
  computeAudioShopPresence,
  computeCameraBeatEffect,
  computeChickenAmbienceGain,
  computeDecorationLightState,
  computeDirectionalSpeakerAudio,
  computeDriverShowcaseExcursion,
  computeGeneratorExhaustSmokeIntensity,
  computeGeneratorSpatialGain,
  computeNatureAmbienceGain,
  computeOutdoorCinemaProjectionState,
  computeRiceFieldShiftSummary,
  computeRigPowerAmplification,
  computeSevenElevenAcPresence,
  computeSingleBeatBarState,
  computeVuBarWithPeakHold,
  createFreeCamState,
  createVuPeakHoldState,
  evaluatePaTowerBroadcast,
  evaluateRiceHarvestTiming,
  evaluateSevenElevenDoorSensor,
  evaluateWarehouseQuietZone,
  stepVuPeakHold,
  stepSingleDotPeakIndicator,
  computeSingleDotPeakLedIndex,
  computePm2009BandPeakInputs,
  computeFir26MeterLevels,
  computeSuttiraxMeterLevels,
  computeTeamAudio4ChLedState,
  supportsSingleDotPeakAmp,
  supportsVuPeakHold,
  type VuPeakHoldChannelState,
  type VuPeakHoldRigState,
  getCatalogItem,
  getChristmasHolidayState,
  getFreeCamLookVector,
  getPoweredSpeakerIds,
  getThailandTimeInfo,
  getVehicleCatalogItem,
  groundHeightAt,
  isPointInRiceFieldWorkZone,
  isPointInWarehouseBuildZone,
  isPointInWarehouseFrontYard,
  isPointInsideAudioShop,
  isPointInsideRestaurantHall,
  isPointInsideSevenEleven,
  isPointInsideVehicleWarehouse,
  isPointInsideWarehouse,
  isPointInsideWatNaKhokCompound,
  isPointOnCanalBridge,
  isPointOnCanal2Bridge,
  isPointOnWatNaKhokDriveway,
  isPointOverVehicleBed,
  isSpeakerOwner,
  resolveActiveBuildZoneKind,
  resolveAnchoredSpeakerWorldTransform,
  resolveAutoWeatherForMinutes,
  resolvePlayerRankBadges,
  stepFictionalWorldTime,
  stepBassWaveEnvelope,
  stepFreeCamMovement,
  stepVehiclePhysics,
  validateCharacterSlotWorldPlacement,
  validateWarehouseSpeakerBuildPlacement,
  validateWorldSpeakerPlacement,
  watRoadCenterX,
  type FreeCamInput,
  type FreeCamState,
  type VillageJarSpeakerInput,
} from './catalog';
import { createOptimizerState, stepPerformanceOptimizer, type OptimizerState } from './optimizer';
import {
  createDetailedCharacter,
  setCharacterSpeaking,
  setCharacterStoreCosmetics,
  updateCharacterAnimation,
  updateCharacterNameplate,
  updateRainbowNameplates,
  type CharacterRig,
} from './characterModel';
import {
  cancelCameraDrag,
  createInitialCameraDragState,
  detectIsMobileBrowser,
  endCameraDrag,
  moveCameraDrag,
  startCameraDrag,
  type CameraDragState,
} from './inputHelpers';
import { SpeakerModelFactory, type SpeakerVisualRig } from './speakerModels';
import { createTexturePack } from './textures';
import { computePhoneCameraRigPose } from './phoneRules';
import { loadCharacterAppearance, sanitizeCharacterAppearance } from './characterRules';
import type {
  ActiveWeather,
  AudioMeterSnapshot,
  BuildZoneKind,
  CableConnection,
  CharacterAppearance,
  CharacterInventorySlotData,
  ControlSettings,
  DirectionalAudioSnapshot,
  GamePhase,
  GizmoMode,
  GraphicsSettings,
  PhoneCameraFacing,
  PlacedSpeaker,
  RemotePlayerState,
  RiceFieldShiftSummary,
  RiceFieldWorkSnapshot,
  RiceHarvestGrade,
  RigPowerAmplification,
  SpawnedVehicleState,
  VehicleModelId,
  WarehouseQuietZoneStatus,
  WeatherMode,
  WorldTimeMode,
} from './types';
import { buildVehicleVisualRig, type VehicleVisualRig } from './vehicleModels';
import { buildWorld, type WorldHandles } from './worldBuilder';

export interface GameEngineCallbacks {
  onSpeakerSelected: (speakerId: string | null) => void;
  onPlaceSpeakerRequest: (catalogId: string, pos: { x: number; y: number; z: number; rotY: number }) => void;
  onPlaceCharacterSlotRequest?: (pos: { x: number; y: number; z: number; rotY: number }) => void;
  onGhostValidityChange?: (valid: boolean, x: number, z: number) => void;
  onOutOfBuildZonePlacementBlocked?: (
    x: number,
    z: number,
    errorKey?: 'outOfBuildZonePlaceWarning' | 'warehouseFrontYardNoPlaceWarning',
  ) => void;
  onConnectSpeakerClick: (speakerId: string) => void;
  onActiveWeatherChange: (weather: ActiveWeather) => void;
  onBuildZoneChange?: (inZone: boolean, zoneKind?: BuildZoneKind) => void;
  onWarehouseQuietZoneChange?: (status: WarehouseQuietZoneStatus) => void;
  onTransformSelectedSpeaker?: (id: string, pos: { x: number; y: number; z: number; rotY: number }) => void;
  onScaleSelectedSpeaker?: (id: string, scale: { scaleX: number; scaleY: number; scaleZ: number }) => void;
  onTryScaleNonStretchable?: (catalogId: string) => void;
  onVehicleStateChange?: (snap: {
    vehicles: SpawnedVehicleState[];
    drivingVehicleId: string | null;
    nearestVehicleId: string | null;
    nearVehicle: boolean;
  }) => void;
  onVehicleEngineStart?: () => void;
  onVehicleEngineAudioUpdate?: (audio: {
    active: boolean;
    engineState: 'off' | 'starting' | 'running';
    speed: number;
    throttle: number;
    turboSpool: number;
  }) => void;
  onVehicleTurboBlowOff?: (strength: number) => void;
  onSyncAnchoredSpeakers?: (updates: Array<{ id: string; x: number; y: number; z: number; rotY: number }>) => void;
  onPlayerMoveBroadcast: (x: number, y: number, z: number, rotY: number, speed: number, isGrounded: boolean) => void;
  onFootstep: () => void;
  onAudioDistance: (snapshot: DirectionalAudioSnapshot, localAudioSnapshot?: DirectionalAudioSnapshot) => void;
  getAudioMeter: () => AudioMeterSnapshot;
  getRemoteAudioMeter?: (ownerId: string) => AudioMeterSnapshot;
  getMicLevel?: () => number;
  onRemoteAudioUpdate?: (
    snapshots: Record<string, { dir: DirectionalAudioSnapshot; amp: RigPowerAmplification }>,
  ) => void;
  onFreeCamChange?: (state: FreeCamState) => void;
  onAudioShopPresence?: (inside: boolean, proximityGain: number, bgmDuckFactor: number) => void;
  onSevenElevenSensor?: (event: 'chime' | 'door_open' | 'door_close') => void;
  onSevenElevenAcPresence?: (acGain: number) => void;
  onNatureAmbience?: (natureGain: number) => void;
  onChickenAmbience?: (chickenGain: number) => void;
  onGeneratorPresence?: (generatorGain: number) => void;
  onAmpFanPresence?: (ampFanGain: number) => void;
  onSnowSweeperAudio?: (spatialGain: number, speed: number) => void;
  onPaAnthemUpdate?: (state: {
    shouldPlay: boolean;
    scheduledSlot: 'morning_0800' | 'evening_1800' | null;
    spatialGain: number;
    echoWetMix: number;
    lowpassHz: number;
    formattedTime: string;
    distance: number;
    elapsedBroadcastSec: number;
  }) => void;
  onTimeClocksUpdate?: (clocks: { worldTimeFormatted: string; thaiTimeFormatted: string }) => void;
  onSprintStateChange?: (sprinting: boolean) => void;
  onRiceFieldStateChange?: (snap: RiceFieldWorkSnapshot) => void;
  onRiceFieldMusicPresence?: (inZone: boolean) => void;
  onRiceFieldHarvestPayout?: (payload: {
    payout: number;
    grade: RiceHarvestGrade;
    combo: number;
    totalSessionEarnings: number;
    harvestedCount: number;
  }) => void;
  onRiceFieldShiftComplete?: (summary: RiceFieldShiftSummary) => void;
}

const WEATHER_CYCLE: ActiveWeather[] = ['sunny', 'sunset', 'night', 'sunny', 'overcast', 'rain'];

export class SoundSystemGameEngine {
  private renderer: THREE.WebGLRenderer;
  private composer!: EffectComposer;
  private composerRenderTarget!: THREE.WebGLRenderTarget;
  private bassWavePass!: ShaderPass;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private isMobileDevice: boolean;
  private world: WorldHandles;
  private speakerFactory: SpeakerModelFactory;
  private texPack: ReturnType<typeof createTexturePack>;

  // Local player state & realistic walking physics (spawns at distant Public Park facing rotating 3D logo)
  private playerRig: CharacterRig;
  private playerPos = new THREE.Vector3(PUBLIC_PARK_LAYOUT.spawnX, 0, PUBLIC_PARK_LAYOUT.spawnZ);
  private playerVel = new THREE.Vector3(0, 0, 0);
  private playerRotY = PUBLIC_PARK_LAYOUT.spawnRotY; // Facing North (-Z) toward the rotating logo monument
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private landingCompression = 0;
  private footstepAccum = 0;
  private selfId = '';

  // Camera rig
  private phase: GamePhase = 'title';
  private camYaw = 0; // Behind player (+Z offset) looking toward -Z
  private camPitch = 0.2;
  private camDistance = 4.8;
  private camCurrentPos = new THREE.Vector3(PUBLIC_PARK_LAYOUT.centerX + 18, 12.5, PUBLIC_PARK_LAYOUT.centerZ + 22);
  private camCurrentLook = new THREE.Vector3(PUBLIC_PARK_LAYOUT.centerX, 4.2, PUBLIC_PARK_LAYOUT.centerZ);
  private flyInStartPos = new THREE.Vector3();
  private flyInStartLook = new THREE.Vector3();
  private flyInElapsed = 1.0;
  private flyInDuration = 0.85;
  private titleOrbitAngle = 0.38;
  private cameraDrag: CameraDragState = createInitialCameraDragState();
  private inWarehouseBuildZone = false;
  private activeBuildZoneKind: BuildZoneKind = 'none';
  private lastQuietZoneStatus: WarehouseQuietZoneStatus = {
    inQuietZone: false,
    inFrontYard: false,
    inWarehouse: false,
  };
  private lastDatasetSync = '';
  // Rice Field Part-Time Work Zone state
  private riceInZone = false;
  private riceSessionStartMs = 0;
  private riceHarvestedCount = 0;
  private riceSessionEarnings = 0;
  private riceCombo = 0;
  private riceMaxCombo = 0;
  private ricePerfectHits = 0;
  private riceTimingPhase = 0;
  private riceTimingCursor = 0.5;
  private riceNearestClumpId: number | null = null;
  private riceNearRipeClump = false;
  private riceRipeCount = 24;
  private riceTotalClumps = 24;
  private riceSwingCooldown = 0;
  private riceLastCutGrade: RiceHarvestGrade | null = null;
  private riceLastCutPayout = 0;
  private riceLastCutSeq = 0;
  private riceLastEmitAt = 0;
  private freeCam: FreeCamState = createFreeCamState();
  private freeCamUiInput = {
    forward: 0,
    right: 0,
    up: 0,
    yawRate: 0,
    pitchRate: 0,
    zoomRate: 0,
  };

  // Input state (Keyboard + Mobile Virtual Joystick/Jump/Sprint)
  private heldKeys = new Set<string>();
  private shiftHeldFallback = false;
  private virtualJoyX = 0;
  private virtualJoyY = 0;
  private virtualSprint = false;
  private lastSprintActive = false;
  private sprintFovExtra = 0;
  private controlSettings: ControlSettings = {
    mouseSensitivity: 1.0,
    invertY: false,
    keyForward: 'KeyW',
    keyBackward: 'KeyS',
    keyLeft: 'KeyA',
    keyRight: 'KeyD',
    keyJump: 'Space',
    keySprint: 'ShiftLeft',
    keyVoice: 'KeyV',
  };
  private graphicsSettings: GraphicsSettings = {
    preset: 'high',
    resolutionScale: 1.0,
    shadows: true,
    grassDensity: 0.85,
    sunGlare: true,
    antiLagOptimizer: true,
    cameraShakeBlur: true,
  };
  private optimizerState: OptimizerState = createOptimizerState();
  private appliedDynamicResScale = 1.0;
  private appliedDynamicGrassDensity = 0.85;
  private lastDirectionalAudio: DirectionalAudioSnapshot = {
    hasSpeakers: false,
    distance: 999,
    frontDot: 0,
    directivity: 0,
    gain: 0,
    lowpassHz: 1200,
    zone: 'none',
  };
  private lastAppliedCanvasFilter = 'none';
  private lastAppliedCanvasTransform = 'none';
  private localPlayerName = 'ช่างเครื่องเสียง';
  private localAppearance: CharacterAppearance = loadCharacterAppearance();
  private wardrobePreview: {
    active: boolean;
    motion: 'idle' | 'walk' | 'run' | 'jump';
    yawOffset: number;
  } = {
    active: false,
    motion: 'idle',
    yawOffset: 0,
  };
  private bassBoostActive = true;
  private customBassBoostLevel = 0;
  private lastLedActiveCount = 0;
  private speakerDbConfig = {
    baseSpeakerDB: DEFAULT_BASE_SPEAKER_DB,
    speakerStackMultiplier: DEFAULT_SPEAKER_STACK_MULTIPLIER,
  };
  private ampVuSmooth = new Map<string, { left: number; right: number }>();
  private ampPeakHold = new Map<string, VuPeakHoldRigState>();
  private ampFourChVuSmooth = new Map<string, [number, number, number, number]>();
  private ampFourChPeakHold = new Map<
    string,
    [VuPeakHoldChannelState, VuPeakHoldChannelState, VuPeakHoldChannelState, VuPeakHoldChannelState]
  >();
  private generatorSmokeSmooth = new Map<string, number>();
  private pm2009PeakHold = new Map<string, VuPeakHoldChannelState[]>();
  private suttiraxPeakHold = new Map<string, VuPeakHoldChannelState[]>();
  private rigPowerAmp: RigPowerAmplification = computeRigPowerAmplification([]);
  private mixerBandConfig: {
    lowGain: number;
    midGain: number;
    trebleGain: number;
    manualOpenBands?: { low?: boolean; mid?: boolean; high?: boolean };
  } = { lowGain: 4.5, midGain: 0, trebleGain: 2.0 };
  private lastKickLevel = 0;
  private lastBeatBlur = 0;
  private waveEnvelope = 0;
  private shockwaveEnvelope = 0;
  private lastWavePhase = 0;
  private lastAudioShopInside = false;
  private lastAudioShopGain = 0;
  private lastSevenNearSensor = false;
  private lastSevenChimeMs = -10000;
  private lastSevenInside = false;
  private lastSevenDoorOpen = false;
  private sevenChimeTriggers = 0;
  private lastSevenAcGain = 0;
  private lastNatureGain = 0;
  private lastChickenGain = 0;
  private lastGeneratorGain = 0;
  private lastAmpFanGain = 0;
  private lastGeneratorSmokeLevel = 0;
  private lastJarLidVibration = 0;
  private jarSpeakerScratch: VillageJarSpeakerInput[] = [];
  private worldTimeMode: WorldTimeMode = 'auto_fictional';
  private manualWorldTimeMinutes = DEFAULT_FICTIONAL_WORLD_MINUTES;
  private worldTimeMinutes = DEFAULT_FICTIONAL_WORLD_MINUTES;
  private lastWorldFormattedTime = '10:00';
  private gameTimeMinutes = getThailandTimeInfo().minutesOfDay;
  private customTimeOverride = false;
  private manualAnthemTimerSec = 0;
  private lastAnthemBroadcasting = false;
  private lastFormattedTime = getThailandTimeInfo().formattedHhMm;
  private lastAnthemEmitMs = 0;
  private lastWarehouseNeonHex = '#00f5d4';
  private vipVehicleBoost = false;

  // Weather & Christmas Festival state
  private weatherMode: WeatherMode = 'auto';
  private activeWeather: ActiveWeather = 'sunny';
  private weatherCycleTimer = 0;
  private holidayOverrideParam: string | null = null;
  private lastHolidayOutfitActive: boolean | null = null;
  private lastSweeperPosSnap = { x: 0, z: 0, speed: 0, active: false };

  // Speaker & cable scene graph
  private speakerRigs = new Map<string, SpeakerVisualRig>();
  private speakerDataMap = new Map<string, PlacedSpeaker>();
  private cableMeshes = new Map<string, THREE.Mesh>();
  private cablesData: CableConnection[] = [];
  private poweredIds = new Set<string>();
  private selectedSpeakerId: string | null = null;
  private connectSourceId: string | null = null;
  private anchoredSpeakersCount = 0;
  private selfClientId = '';
  private worldStreamProgress01 = 1;

  // Interactive 3D Transform Gizmo (Move X/Y/Z/XZ, Rotate Y, Stretch Block X/Y/Z)
  private gizmoMode: GizmoMode = 'move';
  private gizmoVisible = true;
  private maintenanceCameraActive = false;
  private gizmoGroup!: THREE.Group;
  private gizmoMoveHandles: THREE.Object3D[] = [];
  private gizmoRotateHandle!: THREE.Object3D;
  private gizmoScaleHandles: THREE.Object3D[] = [];
  private gizmoRaycastTargets: THREE.Object3D[] = [];
  private activeGizmoDrag: {
    axis: 'x' | 'y' | 'z' | 'xz' | 'rotY' | 'sx' | 'sy' | 'sz';
    speakerId: string;
    pointerId: number;
    startPos: THREE.Vector3;
    startRotY: number;
    startScale: THREE.Vector3;
    startClientX: number;
    startClientY: number;
    startHitPoint: THREE.Vector3;
    dragPlane: THREE.Plane;
    stretchable: boolean;
    warnedNonStretch: boolean;
    warnedOutOfZone?: boolean;
  } | null = null;

  // Drivable Vehicles (Isuzu D-Max Box Truck & Pickup Racing Rack)
  private vehicles = new Map<string, { state: SpawnedVehicleState; rig: VehicleVisualRig }>();
  private drivingVehicleId: string | null = null;
  private lastNearestVehicleId: string | null = null;
  private lastVehicleEmitSig = '';
  private vehicleTouchInput = { throttle: 0, brake: 0, steer: 0 };
  private prevVehicleThrottle = 0;
  private prevVehicleTurboSpool = 0;
  private vehicleTransition: {
    active: boolean;
    mode: 'entering' | 'exiting';
    vehicleId: string;
    progress: number;
    duration: number;
    startPos: THREE.Vector3;
    startRotY: number;
  } | null = null;
  private anchoredSyncCooldown = 0;

  // Placement ghost preview (single catalog item OR multi-speaker Character Inventory Slot 1-4)
  private placementCatalogId: string | null = null;
  private placementRestrictedToBuildZone = false;
  private placementBatchQty = 1;
  private lastGhostValiditySent: boolean | null = null;
  private placementSlotData: CharacterInventorySlotData | null = null;
  private placementRotY = 0;
  private ghostGroup: THREE.Group | null = null;
  private ghostPos = new THREE.Vector3(0, 0, 2);
  private ghostPositionedByPointer = false;
  private placementCooldownUntilMs = 0;
  private _normalMatrix = new THREE.Matrix3();
  private _worldNormal = new THREE.Vector3();

  // Remote multiplayer avatars
  private onlinePlayerIds = new Set<string>();
  private remoteRigs = new Map<
    string,
    {
      rig: CharacterRig;
      targetPos: THREE.Vector3;
      prevTargetY: number;
      targetRotY: number;
      speed: number;
      isGrounded: boolean;
      estVelY: number;
      landingCompression: number;
      lastMoveTs: number;
    }
  >();

  // Raycaster & scratch objects (zero-GC loop)
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private warehouseFloorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -WAREHOUSE_BUILD_ZONE.floorY);
  private vehicleWarehouseFloorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -VEHICLE_BUILD_ZONE.floorY);
  private bridgeDeckPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -CANAL_BRIDGE_LAYOUT.deckY);
  private bridge2DeckPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -CANAL2_BRIDGE_LAYOUT.deckY);
  private watCourtyardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -WAT_NA_KHOK_LAYOUT.courtyardFloorY);
  private watDrivewayPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -WAT_NA_KHOK_LAYOUT.drivewayFloorY);
  private _vecA = new THREE.Vector3();
  private _vecB = new THREE.Vector3();
  private _vecC = new THREE.Vector3();
  private _dirForward = new THREE.Vector3();
  private _dirRight = new THREE.Vector3();
  private _moveWish = new THREE.Vector3();
  private _camTargetPos = new THREE.Vector3();
  private _camTargetLook = new THREE.Vector3();
  private _tmpLightColor = new THREE.Color();

  // Smartphone 3D viewfinder & offscreen photo capture
  private phoneCam: THREE.PerspectiveCamera | null = null;
  private phonePreviewTarget: THREE.WebGLRenderTarget | null = null;
  private phoneCaptureTarget: THREE.WebGLRenderTarget | null = null;
  private phonePreviewPixels: Uint8Array | null = null;
  private phoneCapturePixels: Uint8Array | null = null;
  private phoneTempCanvas: HTMLCanvasElement | null = null;
  private phonePreviewImgData: ImageData | null = null;
  private static readonly PHONE_SRGB_LUT: Uint8ClampedArray = (() => {
    const lut = new Uint8ClampedArray(256);
    for (let i = 0; i < 256; i++) {
      const lin = Math.min(1, (i / 255) * 1.15);
      lut[i] = Math.min(255, Math.round(Math.pow(lin, 1 / 2.2) * 255));
    }
    return lut;
  })();

  // Loop management
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private lightElapsed = 0;
  private resizeObserver: ResizeObserver;

  constructor(
    private mountEl: HTMLElement,
    private cb: GameEngineCallbacks,
  ) {
    // Detect software WebGL strictly via GPU renderer string (Three.js skill mandate)
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.isMobileDevice = detectIsMobileBrowser();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    const initBaseDpr = this.isSoftwareGl
      ? 1
      : this.isMobileDevice
        ? Math.min(window.devicePixelRatio || 1, 1.45)
        : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(initBaseDpr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(mountEl.clientWidth || window.innerWidth, mountEl.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.style.userSelect = 'none';

    mountEl.innerHTML = '';
    mountEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    // Mandatory studio environment reflection map via RoomEnvironment + PMREMGenerator
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      58,
      (mountEl.clientWidth || window.innerWidth) / Math.max(1, mountEl.clientHeight || window.innerHeight),
      0.15,
      1900,
    );

    const initW = mountEl.clientWidth || window.innerWidth;
    const initH = Math.max(1, mountEl.clientHeight || window.innerHeight);
    const initDpr = this.renderer.getPixelRatio();
    this.composerRenderTarget = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(initW * initDpr)),
      Math.max(1, Math.floor(initH * initDpr)),
      {
        type: THREE.HalfFloatType,
        samples: this.isSoftwareGl ? 0 : this.isMobileDevice ? 2 : 4,
      },
    );
    this.composer = new EffectComposer(this.renderer, this.composerRenderTarget);
    this.composer.setPixelRatio(initDpr);
    this.composer.setSize(initW, initH);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bassWavePass = new ShaderPass(BassWaveShader);
    this.composer.addPass(this.bassWavePass);
    this.composer.addPass(new OutputPass());

    this.texPack = createTexturePack(this.renderer.capabilities.getMaxAnisotropy());
    this.world = buildWorld(this.scene, this.texPack, this.isSoftwareGl, this.isMobileDevice);
    this.speakerFactory = new SpeakerModelFactory(this.texPack);

    this.holidayOverrideParam =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('holiday') : null;
    const holidayInit = getChristmasHolidayState(new Date(), this.holidayOverrideParam);
    this.lastHolidayOutfitActive = holidayInit.isHolidayActive;

    // Local 3rd-person character spawned at distant Public Park facing rotating 3D logo (with overhead rank nameplate)
    this.playerRig = createDetailedCharacter(this.texPack, {
      shirtColor: this.localAppearance.shirtColor,
      appearance: this.localAppearance,
      label: this.localPlayerName,
      isRemote: false,
    });
    this.playerRig.setWinterOutfit?.(holidayInit.isHolidayActive);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerRotY;
    this.scene.add(this.playerRig.root);

    this.initGizmoGroup();

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.mountEl);

    this.lastTime = performance.now();
    this.tick();
  }

  private initGizmoGroup(): void {
    this.gizmoGroup = new THREE.Group();
    this.gizmoGroup.visible = false;
    this.gizmoGroup.renderOrder = 999;

    const makeMat = (hex: number, opacity = 0.94) =>
      new THREE.MeshBasicMaterial({
        color: hex,
        depthTest: false,
        transparent: true,
        opacity,
      });

    const makeMoveAxis = (axis: 'x' | 'y' | 'z', hex: number, dir: THREE.Vector3) => {
      const grp = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.05, 8), makeMat(hex));
      shaft.position.y = 0.58;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.24, 10), makeMat(hex));
      tip.position.y = 1.18;
      // Invisible thicker hit cylinder for effortless mouse/touch grabbing
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 1.35, 8),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false }),
      );
      hitMesh.position.y = 0.68;
      shaft.userData.gizmoAxis = axis;
      tip.userData.gizmoAxis = axis;
      hitMesh.userData.gizmoAxis = axis;
      shaft.renderOrder = 999;
      tip.renderOrder = 999;
      grp.add(shaft, tip, hitMesh);
      grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      this.gizmoGroup.add(grp);
      this.gizmoMoveHandles.push(grp);
      this.gizmoRaycastTargets.push(shaft, tip, hitMesh);
    };

    makeMoveAxis('x', 0xef4444, new THREE.Vector3(1, 0, 0));
    makeMoveAxis('y', 0x22c55e, new THREE.Vector3(0, 1, 0));
    makeMoveAxis('z', 0x3b82f6, new THREE.Vector3(0, 0, 1));

    const xzOrb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), makeMat(0xf59e0b, 0.9));
    xzOrb.userData.gizmoAxis = 'xz';
    xzOrb.renderOrder = 999;
    this.gizmoGroup.add(xzOrb);
    this.gizmoMoveHandles.push(xzOrb);
    this.gizmoRaycastTargets.push(xzOrb);

    // Rotation Y Ring
    const rotRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 8, 36), makeMat(0x38bdf8, 0.92));
    rotRing.rotation.x = Math.PI / 2;
    rotRing.userData.gizmoAxis = 'rotY';
    rotRing.renderOrder = 999;
    const rotHit = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.16, 8, 24),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false }),
    );
    rotHit.rotation.x = Math.PI / 2;
    rotHit.userData.gizmoAxis = 'rotY';
    const rotGroup = new THREE.Group();
    rotGroup.add(rotRing, rotHit);
    this.gizmoGroup.add(rotGroup);
    this.gizmoRotateHandle = rotGroup;
    this.gizmoRaycastTargets.push(rotRing, rotHit);

    // Block-only Stretch Handles (sx, sy, sz)
    const makeScaleAxis = (axis: 'sx' | 'sy' | 'sz', hex: number, dir: THREE.Vector3) => {
      const grp = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), makeMat(hex));
      shaft.position.y = 0.52;
      const cubeTip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), makeMat(hex));
      cubeTip.position.y = 1.08;
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 1.25, 8),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false }),
      );
      hitMesh.position.y = 0.65;
      shaft.userData.gizmoAxis = axis;
      cubeTip.userData.gizmoAxis = axis;
      hitMesh.userData.gizmoAxis = axis;
      shaft.renderOrder = 999;
      cubeTip.renderOrder = 999;
      grp.add(shaft, cubeTip, hitMesh);
      grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      this.gizmoGroup.add(grp);
      this.gizmoScaleHandles.push(grp);
      this.gizmoRaycastTargets.push(shaft, cubeTip, hitMesh);
    };

    makeScaleAxis('sx', 0xf43f5e, new THREE.Vector3(1, 0, 0));
    makeScaleAxis('sy', 0x4ade80, new THREE.Vector3(0, 1, 0));
    makeScaleAxis('sz', 0xa855f7, new THREE.Vector3(0, 0, 1));

    this.scene.add(this.gizmoGroup);
  }

  public setGizmoMode(mode: GizmoMode): void {
    this.gizmoMode = mode;
    this.refreshGizmoTransform();
  }

  public setGizmoVisible(visible: boolean): void {
    this.gizmoVisible = visible;
    this.refreshGizmoTransform();
  }

  public setMaintenanceCamera(active: boolean): void {
    if (this.maintenanceCameraActive === active) return;
    this.maintenanceCameraActive = active;
    if (active) {
      this.heldKeys.clear();
      this.virtualJoyX = 0;
      this.virtualJoyY = 0;
      this.virtualSprint = false;
      this.activeGizmoDrag = null;
      this.refreshGizmoTransform();
    } else {
      this.refreshGizmoTransform();
    }
  }

  private refreshGizmoTransform(): void {
    if (!this.gizmoGroup) return;
    const sp = this.selectedSpeakerId ? this.speakerDataMap.get(this.selectedSpeakerId) : undefined;
    if (
      !this.gizmoVisible ||
      !sp ||
      !isSpeakerOwner(sp, this.selfId || 'local', this.selfClientId, this.onlinePlayerIds) ||
      this.phase !== 'playing' ||
      this.drivingVehicleId ||
      this.placementCatalogId ||
      this.placementSlotData
    ) {
      this.gizmoGroup.visible = false;
      return;
    }

    const item = getCatalogItem(sp.catalogId);
    const sx = item?.stretchable ? sp.scaleX ?? 1 : 1;
    const sy = item?.stretchable ? sp.scaleY ?? 1 : 1;
    const sz = item?.stretchable ? sp.scaleZ ?? 1 : 1;
    const h = (item?.size[1] ?? 0.6) * sy;

    this.gizmoGroup.visible = true;
    this.gizmoGroup.position.set(sp.x, sp.y + Math.max(0.32, h * 0.5), sp.z);
    this.gizmoGroup.rotation.y = this.gizmoMode === 'stretch' ? sp.rotY : 0;

    const showMove = this.gizmoMode === 'move';
    const showRot = this.gizmoMode === 'rotate';
    const showScale = this.gizmoMode === 'stretch' && Boolean(item?.stretchable);
    for (const hObj of this.gizmoMoveHandles) hObj.visible = showMove;
    this.gizmoRotateHandle.visible = showRot;
    for (const sObj of this.gizmoScaleHandles) sObj.visible = showScale;
    void sx;
    void sz;
  }

  private syncSprintState(active: boolean): void {
    if (active !== this.lastSprintActive) {
      this.lastSprintActive = active;
      this.renderer.domElement.dataset.sprint = active ? '1' : '0';
      this.cb.onSprintStateChange?.(active);
    }
  }

  public setWorldStreamProgress(progress01: number): void {
    const p = Math.max(0, Math.min(1, Number.isFinite(progress01) ? progress01 : 1));
    this.worldStreamProgress01 = p;
    this.world.setWorldStreamProgress(p);
    this.renderer.domElement.dataset.worldStreamProgress = p.toFixed(2);
    this.renderer.domElement.dataset.worldStreamWave = String(Math.round(p * 7));
  }

  public setPhase(phase: GamePhase): void {
    const prev = this.phase;
    this.phase = phase;
    this.renderer.domElement.dataset.state = phase;
    if (phase === 'streaming_world') {
      this.setWorldStreamProgress(0);
      const radius = 152;
      const height = 104 + Math.sin(this.titleOrbitAngle * 0.8) * 4.5;
      this.camCurrentPos.set(
        Math.sin(this.titleOrbitAngle) * radius,
        height,
        -60 + Math.cos(this.titleOrbitAngle) * radius,
      );
      this.camCurrentLook.set(0, 4, -65);
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
      if (!this.disposed) {
        this.renderer.render(this.scene, this.camera);
      }
    } else if (phase === 'playing') {
      this.setWorldStreamProgress(1);
      this.heldKeys.clear();
      this.shiftHeldFallback = false;
      this.virtualJoyX = 0;
      this.virtualJoyY = 0;
      this.virtualSprint = false;
      this.syncSprintState(false);
      this.cameraDrag = createInitialCameraDragState();
      if (prev === 'title' || prev === 'streaming_world') {
        this.flyInStartPos.copy(this.camCurrentPos);
        this.flyInStartLook.copy(this.camCurrentLook);
        this.flyInElapsed = prev === 'streaming_world' ? this.flyInDuration * 0.5 : 0;
      }
    }
  }

  public setVirtualJoystick(x: number, y: number): void {
    this.virtualJoyX = THREE.MathUtils.clamp(x, -1, 1);
    this.virtualJoyY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public setVirtualSprint(sprinting: boolean): void {
    this.virtualSprint = sprinting;
    this.syncSprintState(
      sprinting ||
        this.heldKeys.has(this.controlSettings.keySprint) ||
        this.heldKeys.has('ShiftLeft') ||
        this.heldKeys.has('ShiftRight') ||
        this.shiftHeldFallback,
    );
  }

  public toggleSprint(): boolean {
    const next = !this.virtualSprint;
    this.setVirtualSprint(next);
    return next;
  }

  public triggerJump(): void {
    if (this.phase === 'playing') {
      this.jumpBufferTimer = 0.24;
      if (this.isGrounded) {
        this.coyoteTimer = 0.18;
      }
    }
  }

  public applyGraphicsSettings(next: GraphicsSettings): void {
    const potato = Boolean(next.potatoMode);
    this.graphicsSettings = { ...next, potatoMode: potato };
    this.renderer.domElement.dataset.cameraShakeBlur = next.cameraShakeBlur ? '1' : '0';
    this.renderer.domElement.dataset.potatoMode = potato ? '1' : '0';
    if (!next.cameraShakeBlur) {
      this.lastAppliedCanvasFilter = 'none';
      this.lastAppliedCanvasTransform = 'none';
      this.lastBeatBlur = 0;
      this.waveEnvelope = 0;
      this.shockwaveEnvelope = 0;
      this.lastDatasetSync = '';
      this.renderer.domElement.dataset.beatBlur = '0.00';
      this.renderer.domElement.dataset.beatWave = '0.00';
      const waveUniforms = this.bassWavePass.uniforms;
      waveUniforms.uWaveAmp.value = 0;
      waveUniforms.uShockAmp.value = 0;
      waveUniforms.uRadialBlur.value = 0;
      waveUniforms.uRgbSplit.value = 0;
      this.renderer.domElement.style.filter = 'none';
      this.renderer.domElement.style.transform = 'none';
    }
    this.optimizerState = createOptimizerState();
    const effectiveResScale = potato ? 0.5 : next.resolutionScale;
    const effectiveGrass = potato ? 0.25 : next.grassDensity;
    this.appliedDynamicResScale = effectiveResScale;
    this.appliedDynamicGrassDensity = effectiveGrass;
    const dprCap = this.isMobileDevice && next.antiLagOptimizer ? 1.45 : 2;
    const baseDpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, dprCap);
    const nextDpr = Math.max(0.5, baseDpr * effectiveResScale);
    this.renderer.setPixelRatio(nextDpr);
    this.composer.setPixelRatio(nextDpr);
    const shadowsOn = !this.isSoftwareGl && !potato && next.shadows;
    this.renderer.shadowMap.enabled = shadowsOn;
    this.renderer.shadowMap.autoUpdate = !next.antiLagOptimizer;
    this.renderer.shadowMap.needsUpdate = true;
    this.world.sunLight.castShadow = shadowsOn;
    this.world.setGrassDensity(effectiveGrass);
    this.handleResize();
  }

  public applyControlSettings(next: ControlSettings): void {
    this.controlSettings = { ...next };
  }

  public setWeatherMode(mode: WeatherMode): void {
    this.weatherMode = mode;
    this.weatherCycleTimer = 0;
    if (mode !== 'auto') {
      this.activeWeather = mode;
    } else {
      this.activeWeather = resolveAutoWeatherForMinutes(this.worldTimeMinutes);
    }
    this.cb.onActiveWeatherChange(this.activeWeather);
    this.lastDatasetSync = '';
  }

  public setPlacementCatalogId(
    catalogId: string | null,
    options?: { restrictToBuildZone?: boolean; batchQty?: number },
  ): void {
    this.placementCatalogId = catalogId;
    this.placementRestrictedToBuildZone = Boolean(catalogId && options?.restrictToBuildZone);
    this.placementBatchQty = Math.max(1, Math.min(4, Math.floor(options?.batchQty ?? 1)));
    this.lastGhostValiditySent = null;
    this.ghostPositionedByPointer = false;
    this.activeGizmoDrag = null;
    if (catalogId) {
      this.placementSlotData = null;
    }
    if (this.ghostGroup) {
      this.scene.remove(this.ghostGroup);
      this.ghostGroup = null;
    }
    if (catalogId) {
      const rig = this.speakerFactory.createSpeaker(catalogId, 'ghost_preview');
      rig.group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.castShadow = false;
          m.receiveShadow = false;
          if (!Array.isArray(m.material)) {
            const clone = m.material.clone();
            clone.transparent = true;
            clone.opacity = 0.65;
            m.material = clone;
          }
        }
      });
      this.ghostGroup = rig.group;
      this.scene.add(this.ghostGroup);
      this.updateGhostPositionAheadOfPlayer();
    } else {
      this.renderer.domElement.dataset.ghostValid = '1';
      this.renderer.domElement.dataset.ghostBuildRestricted = '0';
    }
    this.refreshGizmoTransform();
  }

  public setPlacementCharacterSlot(slotData: CharacterInventorySlotData | null): void {
    this.placementSlotData = slotData;
    this.placementRestrictedToBuildZone = false;
    this.placementBatchQty = 1;
    this.lastGhostValiditySent = null;
    this.ghostPositionedByPointer = false;
    this.activeGizmoDrag = null;
    if (slotData) {
      this.placementCatalogId = null;
    }
    if (this.ghostGroup) {
      this.scene.remove(this.ghostGroup);
      this.ghostGroup = null;
    }
    if (slotData && slotData.nodes.length > 0) {
      const root = new THREE.Group();
      for (let i = 0; i < slotData.nodes.length; i++) {
        const node = slotData.nodes[i];
        const rig = this.speakerFactory.createSpeaker(node.catalogId, `ghost_slot_${i}`);
        rig.group.position.set(node.dx, node.dy, node.dz);
        rig.group.rotation.y = node.dRotY;
        const itemMeta = getCatalogItem(node.catalogId);
        if (itemMeta?.stretchable) {
          rig.group.scale.set(node.scaleX ?? 1, node.scaleY ?? 1, node.scaleZ ?? 1);
        }
        rig.group.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.castShadow = false;
            m.receiveShadow = false;
            if (!Array.isArray(m.material)) {
              const clone = m.material.clone();
              clone.transparent = true;
              clone.opacity = 0.68;
              m.material = clone;
            }
          }
        });
        root.add(rig.group);
      }
      this.ghostGroup = root;
      this.scene.add(this.ghostGroup);
      this.updateGhostPositionAheadOfPlayer();
    } else if (!this.placementCatalogId) {
      this.renderer.domElement.dataset.ghostValid = '1';
      this.renderer.domElement.dataset.ghostBuildRestricted = '0';
    }
    this.refreshGizmoTransform();
  }

  public rotatePlacementPreview(deltaRad: number): void {
    this.placementRotY += deltaRad;
    if (this.ghostGroup) {
      this.ghostGroup.rotation.y = this.placementRotY;
      this.syncGhostPlacementTint();
    }
  }

  public resetPlacementAndDragState(): void {
    this.activeGizmoDrag = null;
    this.ghostPositionedByPointer = false;
    this.placementCooldownUntilMs = performance.now() + 380;
    this.refreshGizmoTransform();
  }

  public getSuggestedPlacementPos(useCurrentGhost = false): { x: number; y: number; z: number; rotY: number } {
    if (!(useCurrentGhost && this.ghostGroup && this.ghostPositionedByPointer)) {
      this.updateGhostPositionAheadOfPlayer();
    }
    this.placementCooldownUntilMs = performance.now() + 380;
    return {
      x: Number(this.ghostPos.x.toFixed(2)),
      y: Number(this.ghostPos.y.toFixed(2)),
      z: Number(this.ghostPos.z.toFixed(2)),
      rotY: this.placementRotY,
    };
  }

  public setSelectedSpeakerId(id: string | null): void {
    this.selectedSpeakerId = id;
    for (const [sid, rig] of this.speakerRigs.entries()) {
      rig.selectionBox.visible = sid === id || sid === this.connectSourceId;
      (rig.selectionBox.material as THREE.LineBasicMaterial).color.setHex(
        sid === this.connectSourceId ? 0x22c55e : 0xf59e0b,
      );
    }
    this.refreshGizmoTransform();
  }

  public setConnectSourceId(id: string | null): void {
    this.connectSourceId = id;
    this.setSelectedSpeakerId(this.selectedSpeakerId);
  }

  public syncSpeakersAndCables(speakers: PlacedSpeaker[], cables: CableConnection[]): void {
    const incomingIds = new Set(speakers.map((s) => s.id));

    // Remove deleted speakers
    for (const [id, rig] of this.speakerRigs.entries()) {
      if (!incomingIds.has(id)) {
        this.scene.remove(rig.group);
        this.speakerFactory.disposeSpeakerVisualRig(rig);
        this.speakerRigs.delete(id);
        this.speakerDataMap.delete(id);
        this.pm2009PeakHold.delete(id);
        this.suttiraxPeakHold.delete(id);
      }
    }

    let anchoredCount = 0;
    // Add or update speakers
    for (const sp of speakers) {
      let effectiveSp = sp;
      if (sp.anchoredVehicleId) {
        const veh = this.vehicles.get(sp.anchoredVehicleId);
        if (veh) {
          const wt = resolveAnchoredSpeakerWorldTransform(sp, veh.state);
          effectiveSp = { ...sp, x: wt.x, y: wt.y, z: wt.z, rotY: wt.rotY };
        }
        anchoredCount += 1;
      }
      this.speakerDataMap.set(sp.id, effectiveSp);
      let rig = this.speakerRigs.get(sp.id);
      if (!rig) {
        rig = this.speakerFactory.createSpeaker(sp.catalogId, sp.id);
        this.speakerRigs.set(sp.id, rig);
        this.scene.add(rig.group);
      }
      if (sp.catalogId === 'deco_outdoor_cinema_screen') {
        this.speakerFactory.updateCinemaScreenImage(rig, effectiveSp.customScreenImage);
      } else if (sp.catalogId === 'deco_led_marquee_sign') {
        this.speakerFactory.updateLedSignConfig(rig, effectiveSp.customSignText, effectiveSp.ledSignMode);
      }
      rig.group.position.set(effectiveSp.x, effectiveSp.y, effectiveSp.z);
      rig.group.rotation.y = effectiveSp.rotY;

      // Enforce strictly non-stretchable 3D models for all audio/decoration gear; only stretchable Block Parts scale
      const meta = getCatalogItem(sp.catalogId);
      if (meta?.stretchable) {
        rig.group.scale.set(sp.scaleX ?? 1, sp.scaleY ?? 1, sp.scaleZ ?? 1);
      } else {
        rig.group.scale.set(1, 1, 1);
      }
      rig.selectionBox.visible = sp.id === this.selectedSpeakerId || sp.id === this.connectSourceId;
    }
    this.anchoredSpeakersCount = anchoredCount;

    this.cablesData = cables;
    this.poweredIds = getPoweredSpeakerIds(speakers, cables);
    this.rigPowerAmp = computeRigPowerAmplification(speakers, cables, this.speakerDbConfig);
    this.rebuildCables();
    this.refreshGizmoTransform();
  }

  public setSpeakerDbConfig(baseSpeakerDB: number, speakerStackMultiplier: number): void {
    this.speakerDbConfig = { baseSpeakerDB, speakerStackMultiplier };
    const list = Array.from(this.speakerDataMap.values());
    this.rigPowerAmp = computeRigPowerAmplification(list, this.cablesData, this.speakerDbConfig);
  }

  private rebuildCables(): void {
    for (const mesh of this.cableMeshes.values()) {
      this.scene.remove(mesh);
      mesh.geometry.dispose();
    }
    this.cableMeshes.clear();

    const cableMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.3,
    });

    for (const cab of this.cablesData) {
      const rigA = this.speakerRigs.get(cab.fromId);
      const rigB = this.speakerRigs.get(cab.toId);
      if (!rigA || !rigB) continue;

      rigA.group.updateMatrixWorld(true);
      rigB.group.updateMatrixWorld(true);
      const pA = rigA.cableAnchorLocal.clone().applyMatrix4(rigA.group.matrixWorld);
      const pB = rigB.cableAnchorLocal.clone().applyMatrix4(rigB.group.matrixWorld);
      const mid = pA.clone().lerp(pB, 0.5);
      const dist = pA.distanceTo(pB);
      mid.y = Math.max(groundHeightAt(mid.x, mid.z) + 0.05, mid.y - Math.min(0.65, dist * 0.28));

      const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
      const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.022, 6, false);
      const tubeMesh = new THREE.Mesh(tubeGeo, cableMat);
      tubeMesh.castShadow = true;
      this.scene.add(tubeMesh);
      this.cableMeshes.set(cab.id, tubeMesh);
    }
  }

  public setSelfClientId(clientId: string): void {
    this.selfClientId = clientId;
    this.refreshGizmoTransform();
  }

  public syncRemotePlayers(players: RemotePlayerState[], selfId: string): void {
    if (selfId) this.selfId = selfId;
    const activeIds = new Set<string>();
    this.onlinePlayerIds.clear();
    for (const p of players) {
      if (p.id) this.onlinePlayerIds.add(p.id);
      if (p.id === selfId) continue;
      activeIds.add(p.id);
      let entry = this.remoteRigs.get(p.id);
      if (!entry) {
        const rig = createDetailedCharacter(this.texPack, {
          shirtColor: p.appearance?.shirtColor || p.color,
          appearance: p.appearance,
          label: p.name,
          isRemote: true,
        });
        const holidayNow = getChristmasHolidayState(new Date(), this.holidayOverrideParam);
        rig.setWinterOutfit?.(holidayNow.isHolidayActive);
        rig.root.userData.playerName = p.name;
        rig.root.userData.accentHex = p.color;
        rig.root.userData.appearanceJson = p.appearance ? JSON.stringify(p.appearance) : '';
        rig.root.position.set(p.x, p.y, p.z);
        rig.root.rotation.y = p.rotY;
        this.scene.add(rig.root);
        entry = {
          rig,
          targetPos: new THREE.Vector3(p.x, p.y, p.z),
          prevTargetY: p.y,
          targetRotY: p.rotY,
          speed: p.speed,
          isGrounded: p.isGrounded,
          estVelY: 0,
          landingCompression: 0,
          lastMoveTs: 0,
        };
        this.remoteRigs.set(p.id, entry);
      } else {
        if (entry.lastMoveTs === 0) {
          entry.targetPos.set(p.x, p.y, p.z);
          entry.prevTargetY = p.y;
          entry.targetRotY = p.rotY;
          entry.speed = p.speed;
          entry.isGrounded = p.isGrounded;
        }
        if (entry.rig.root.userData.playerName !== p.name) {
          entry.rig.root.userData.playerName = p.name;
          updateCharacterNameplate(entry.rig, p.name, p.color);
        }
        if (p.appearance) {
          const nextJson = JSON.stringify(p.appearance);
          if (entry.rig.root.userData.appearanceJson !== nextJson) {
            entry.rig.root.userData.appearanceJson = nextJson;
            entry.rig.setAppearance?.(p.appearance);
          }
        }
      }
      setCharacterStoreCosmetics(entry.rig, {
        rainbowNameplate: Boolean(p.rainbowNameplate),
        vipAura: Boolean(p.vipAura),
      });
      setCharacterSpeaking(entry.rig, p.speaking);
      entry.rig.holdingPhone = Boolean(p.holdingPhone);
      entry.rig.phoneCameraFacing = p.phoneCameraFacing === 'front' ? 'front' : 'back';
    }

    for (const [id, entry] of this.remoteRigs.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(entry.rig.root);
        this.remoteRigs.delete(id);
      }
    }
    this.refreshGizmoTransform();
  }

  public updateRemotePlayerTransform(m: {
    id: string;
    x: number;
    y: number;
    z: number;
    rotY: number;
    speed: number;
    isGrounded: boolean;
  }): void {
    if (!m.id || m.id === this.selfId) return;
    const entry = this.remoteRigs.get(m.id);
    if (!entry) return;
    const now = performance.now();
    const dtMove = entry.lastMoveTs > 0 ? Math.max(0.016, Math.min(0.25, (now - entry.lastMoveTs) / 1000)) : 0.05;
    const wasGrounded = entry.isGrounded;
    entry.prevTargetY = entry.targetPos.y;
    entry.targetPos.set(m.x, m.y, m.z);
    entry.targetRotY = m.rotY;
    entry.speed = m.speed;
    entry.isGrounded = Boolean(m.isGrounded);
    if (entry.isGrounded) {
      entry.estVelY = 0;
      if (!wasGrounded) {
        entry.landingCompression = 0.72;
      }
    } else {
      entry.estVelY = THREE.MathUtils.clamp((m.y - entry.prevTargetY) / dtMove, -12, 12);
    }
    entry.lastMoveTs = now;
  }

  public setLocalPlayerName(name: string): void {
    const clean = name.trim().slice(0, 24);
    if (!clean) return;
    this.localPlayerName = clean;
    updateCharacterNameplate(this.playerRig, clean, '#f59e0b');
    const ds = this.renderer.domElement.dataset;
    ds.playerName = clean;
    ds.isCreator = resolvePlayerRankBadges(clean).isCreator ? '1' : '0';
    this.lastDatasetSync = '';
  }

  public updateRemotePlayerName(playerId: string, name: string): void {
    const clean = name.trim().slice(0, 24);
    if (!clean) return;
    const entry = this.remoteRigs.get(playerId);
    if (!entry) return;
    entry.rig.root.userData.playerName = clean;
    const accent = typeof entry.rig.root.userData.accentHex === 'string' ? entry.rig.root.userData.accentHex : '#38bdf8';
    updateCharacterNameplate(entry.rig, clean, accent);
  }

  public setLocalStoreCosmetics(cfg: {
    rainbowNameplate?: boolean;
    vipAura?: boolean;
    vipVehicleBoost?: boolean;
  }): void {
    setCharacterStoreCosmetics(this.playerRig, {
      rainbowNameplate: Boolean(cfg.rainbowNameplate),
      vipAura: Boolean(cfg.vipAura),
    });
    if (typeof cfg.vipVehicleBoost === 'boolean') {
      this.vipVehicleBoost = cfg.vipVehicleBoost;
    }
    const ds = this.renderer.domElement.dataset;
    ds.rainbowNameplate = cfg.rainbowNameplate ? '1' : '0';
    ds.vipAura = cfg.vipAura ? '1' : '0';
    ds.vipVehicleBoost = this.vipVehicleBoost ? '1' : '0';
    this.lastDatasetSync = '';
  }

  public updateRemotePlayerCosmetics(
    playerId: string,
    rainbowNameplate: boolean,
    vipAura: boolean,
  ): void {
    const entry = this.remoteRigs.get(playerId);
    if (!entry) return;
    setCharacterStoreCosmetics(entry.rig, { rainbowNameplate, vipAura });
  }

  public setLocalCharacterAppearance(appearance: CharacterAppearance): void {
    const clean = sanitizeCharacterAppearance(appearance);
    this.localAppearance = clean;
    this.playerRig.setAppearance?.(clean);
    const ds = this.renderer.domElement.dataset;
    ds.characterGender = clean.gender;
    ds.hairStyle = clean.hairStyle;
    ds.shirtStyle = clean.shirtStyle;
    this.lastDatasetSync = '';
  }

  public updateRemotePlayerAppearance(playerId: string, appearance: CharacterAppearance): void {
    const entry = this.remoteRigs.get(playerId);
    if (!entry) return;
    const clean = sanitizeCharacterAppearance(appearance);
    entry.rig.root.userData.appearanceJson = JSON.stringify(clean);
    entry.rig.setAppearance?.(clean);
  }

  public setWardrobePreview(
    active: boolean,
    motion: 'idle' | 'walk' | 'run' | 'jump' = 'idle',
    yawOffset = 0,
  ): void {
    this.wardrobePreview = {
      active: Boolean(active),
      motion,
      yawOffset: Number.isFinite(yawOffset) ? yawOffset : 0,
    };
    if (!active) {
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.y = this.playerRotY;
    }
  }

  public setBassBoost(active: boolean, customLevel = 0): void {
    this.bassBoostActive = Boolean(active);
    this.customBassBoostLevel = Math.max(0, Math.min(10, Math.round(Number.isFinite(customLevel) ? customLevel : 0)));
    this.renderer.domElement.dataset.bassBoost = this.bassBoostActive ? '1' : '0';
    this.renderer.domElement.dataset.customBassBoost = String(this.customBassBoostLevel);
    this.lastDatasetSync = '';
  }

  public setMixerBandConfig(cfg: {
    lowGain: number;
    midGain: number;
    trebleGain: number;
    manualOpenBands?: { low?: boolean; mid?: boolean; high?: boolean };
  }): void {
    this.mixerBandConfig = { ...cfg };
  }

  public setWorldTimeConfig(mode: WorldTimeMode, manualMinutes?: number): void {
    this.worldTimeMode = mode;
    if (typeof manualMinutes === 'number' && Number.isFinite(manualMinutes)) {
      this.manualWorldTimeMinutes = ((manualMinutes % 1440) + 1440) % 1440;
    }
    if (mode === 'manual') {
      this.worldTimeMinutes = this.manualWorldTimeMinutes;
    } else if (mode === 'real_thailand') {
      this.worldTimeMinutes = getThailandTimeInfo().minutesOfDay;
    }
  }

  private formatMinutesHhMm(minutes: number): string {
    const norm = ((minutes % 1440) + 1440) % 1440;
    const hh = Math.floor(norm / 60);
    const mm = Math.floor(norm % 60);
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  public setLocalPlayerSpeaking(speaking: boolean): void {
    setCharacterSpeaking(this.playerRig, speaking);
    this.lastDatasetSync = '';
  }

  public setRemotePlayerSpeaking(playerId: string, speaking: boolean): void {
    const entry = this.remoteRigs.get(playerId);
    if (entry) {
      setCharacterSpeaking(entry.rig, speaking);
    }
    this.lastDatasetSync = '';
  }

  public setLocalPlayerPhoneState(holdingPhone: boolean, facing: PhoneCameraFacing = 'back'): void {
    this.playerRig.holdingPhone = Boolean(holdingPhone);
    this.playerRig.phoneCameraFacing = facing;
    const ds = this.renderer.domElement.dataset;
    ds.holdingPhone = this.playerRig.holdingPhone ? '1' : '0';
    ds.phoneFacing = facing;
    this.lastDatasetSync = '';
  }

  public setRemotePlayerPhoneState(
    playerId: string,
    holdingPhone: boolean,
    facing: PhoneCameraFacing = 'back',
  ): void {
    const entry = this.remoteRigs.get(playerId);
    if (!entry) return;
    entry.rig.holdingPhone = Boolean(holdingPhone);
    entry.rig.phoneCameraFacing = facing;
  }

  private renderPhoneViewToCanvas(
    w: number,
    h: number,
    facing: PhoneCameraFacing,
    isPreview: boolean,
    outCanvas: HTMLCanvasElement,
  ): boolean {
    if (this.disposed) return false;
    if (!this.phoneCam) {
      this.phoneCam = new THREE.PerspectiveCamera(62, w / h, 0.12, 1600);
    }
    this.phoneCam.aspect = w / h;
    this.phoneCam.updateProjectionMatrix();

    const pose = computePhoneCameraRigPose({
      playerX: this.playerPos.x,
      playerY: this.playerPos.y,
      playerZ: this.playerPos.z,
      playerRotY: this.playerRotY,
      camPitch: this.camPitch,
      facing,
    });
    this.phoneCam.position.set(pose.eye[0], pose.eye[1], pose.eye[2]);
    this.phoneCam.lookAt(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);

    let rt: THREE.WebGLRenderTarget;
    let pixels: Uint8Array;
    if (isPreview) {
      if (!this.phonePreviewTarget || this.phonePreviewTarget.width !== w || this.phonePreviewTarget.height !== h) {
        this.phonePreviewTarget?.dispose();
        this.phonePreviewTarget = new THREE.WebGLRenderTarget(w, h, {
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
        });
        this.phonePreviewPixels = new Uint8Array(w * h * 4);
      }
      rt = this.phonePreviewTarget;
      pixels = this.phonePreviewPixels!;
    } else {
      if (!this.phoneCaptureTarget || this.phoneCaptureTarget.width !== w || this.phoneCaptureTarget.height !== h) {
        this.phoneCaptureTarget?.dispose();
        this.phoneCaptureTarget = new THREE.WebGLRenderTarget(w, h, {
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
        });
        this.phoneCapturePixels = new Uint8Array(w * h * 4);
      }
      rt = this.phoneCaptureTarget;
      pixels = this.phoneCapturePixels!;
    }

    const prevGizmoVis = this.gizmoGroup.visible;
    const prevPhoneVis = this.playerRig.phoneGroup?.visible ?? false;
    this.gizmoGroup.visible = false;
    if (facing === 'front' && this.playerRig.phoneGroup && this.playerRig.holdingPhone) {
      this.playerRig.phoneGroup.visible = true;
    }

    const prevTarget = this.renderer.getRenderTarget();
    try {
      this.renderer.setRenderTarget(rt);
      this.renderer.clear();
      this.renderer.render(this.scene, this.phoneCam);
      this.renderer.readRenderTargetPixels(rt, 0, 0, w, h, pixels);
    } finally {
      this.renderer.setRenderTarget(prevTarget);
      this.gizmoGroup.visible = prevGizmoVis;
      if (this.playerRig.phoneGroup) {
        this.playerRig.phoneGroup.visible = prevPhoneVis;
      }
    }

    if (outCanvas.width !== w) outCanvas.width = w;
    if (outCanvas.height !== h) outCanvas.height = h;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return false;

    let imgData = isPreview ? this.phonePreviewImgData : null;
    if (!imgData || imgData.width !== w || imgData.height !== h) {
      imgData = ctx.createImageData(w, h);
      if (isPreview) this.phonePreviewImgData = imgData;
    }
    const dst = imgData.data;
    const lut = SoundSystemGameEngine.PHONE_SRGB_LUT;
    for (let y = 0; y < h; y++) {
      const srcRowOffset = (h - 1 - y) * w * 4;
      const dstRowOffset = y * w * 4;
      for (let x = 0; x < w; x++) {
        const si = srcRowOffset + x * 4;
        const di = dstRowOffset + x * 4;
        dst[di] = lut[pixels[si]];
        dst[di + 1] = lut[pixels[si + 1]];
        dst[di + 2] = lut[pixels[si + 2]];
        dst[di + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return true;
  }

  public renderPhoneCameraPreview(targetCanvas: HTMLCanvasElement, facing: PhoneCameraFacing): boolean {
    return this.renderPhoneViewToCanvas(210, 280, facing, true, targetCanvas);
  }

  public capturePhoneCameraPhoto(facing: PhoneCameraFacing): string | null {
    if (this.disposed) return null;
    if (!this.phoneTempCanvas) {
      this.phoneTempCanvas = document.createElement('canvas');
    }
    const ok = this.renderPhoneViewToCanvas(420, 560, facing, false, this.phoneTempCanvas);
    if (!ok) return null;
    try {
      return this.phoneTempCanvas.toDataURL('image/jpeg', 0.9);
    } catch {
      return null;
    }
  }

  public setTimeOfDayMinutes(minutes: number): void {
    const m = ((minutes % 1440) + 1440) % 1440;
    this.customTimeOverride = true;
    this.gameTimeMinutes = m;
    this.worldTimeMode = 'manual';
    this.manualWorldTimeMinutes = m;
    this.worldTimeMinutes = m;
    this.manualAnthemTimerSec = 0;
  }

  public resetToRealThailandTime(): void {
    this.customTimeOverride = false;
    this.manualAnthemTimerSec = 0;
    this.gameTimeMinutes = getThailandTimeInfo().minutesOfDay;
  }

  public triggerAnthemBroadcastNow(): void {
    // Preview / stop the PA anthem sound without overwriting real Thailand time display
    this.manualAnthemTimerSec = this.manualAnthemTimerSec > 0 ? 0 : 78;
  }

  public teleportPlayerTo(
    area:
      | 'park'
      | 'warehouse'
      | 'carwarehouse'
      | 'ricefield'
      | 'ricebridge'
      | 'buildzone'
      | 'zone_edge'
      | 'bridge'
      | 'banner'
      | 'temple'
      | 'temple_courtyard'
      | 'village'
      | 'beach'
      | 'shop'
      | 'seven'
      | 'restaurant',
  ): void {
    if (this.drivingVehicleId) {
      this.drivingVehicleId = null;
      this.vehicleTransition = null;
      this.cb.onVehicleEngineAudioUpdate?.({
        active: false,
        engineState: 'off',
        speed: 0,
        throttle: 0,
        turboSpool: 0,
      });
    }
    this.camPitch = 0.2;
    if (area === 'park') {
      this.playerPos.set(PUBLIC_PARK_LAYOUT.spawnX, 0, PUBLIC_PARK_LAYOUT.spawnZ);
      this.playerRotY = PUBLIC_PARK_LAYOUT.spawnRotY;
      this.camYaw = 0;
    } else if (area === 'warehouse') {
      this.playerPos.set(0, groundHeightAt(0, -6), -6);
      this.playerRotY = Math.PI;
      this.camYaw = 0;
    } else if (area === 'carwarehouse') {
      const cx = VEHICLE_WAREHOUSE_LAYOUT.centerX - 4.0;
      const cz = VEHICLE_WAREHOUSE_LAYOUT.vehicleSpawnZ + 3.6;
      this.playerPos.set(cx, groundHeightAt(cx, cz), cz);
      this.playerRotY = Math.PI - 0.45;
      this.camYaw = -0.45;
    } else if (area === 'ricefield') {
      const rx = RICE_FIELD_ZONE_LAYOUT.spawnX;
      const rz = RICE_FIELD_ZONE_LAYOUT.spawnZ;
      this.playerPos.set(rx, groundHeightAt(rx, rz), rz);
      this.playerRotY = RICE_FIELD_ZONE_LAYOUT.spawnRotY;
      this.camYaw = 0;
      this.camPitch = 0.22;
    } else if (area === 'ricebridge') {
      const rx = RICE_FIELD_BRIDGE_LAYOUT.rampEastX + 12;
      const rz = RICE_FIELD_BRIDGE_LAYOUT.centerZ;
      this.playerPos.set(rx, groundHeightAt(rx, rz), rz);
      this.playerRotY = -Math.PI / 2;
      this.camYaw = Math.PI / 2;
      this.camPitch = 0.16;
    } else if (area === 'buildzone') {
      const bzX = WAREHOUSE_BUILD_ZONE.centerX;
      const bzZ = WAREHOUSE_BUILD_ZONE.centerZ;
      this.playerPos.set(bzX, groundHeightAt(bzX, bzZ), bzZ);
      this.playerRotY = Math.PI;
      this.camYaw = 0;
    } else if (area === 'zone_edge') {
      const ezZ = WAREHOUSE_BUILD_ZONE.maxZ + 1.5;
      this.playerPos.set(0, groundHeightAt(0, ezZ), ezZ);
      this.playerRotY = Math.PI;
      this.camYaw = 0;
    } else if (area === 'bridge') {
      const bx = CANAL_BRIDGE_LAYOUT.centerX;
      const bz = -205;
      this.playerPos.set(bx, groundHeightAt(bx, bz), bz);
      this.playerRotY = Math.PI;
      this.camYaw = 0;
    } else if (area === 'banner') {
      const px = -116.2;
      const pz = -155.6;
      this.playerPos.set(px, groundHeightAt(px, pz), pz);
      this.playerRotY = -Math.PI * 0.78;
      this.camYaw = Math.PI * 0.06;
      this.camPitch = 0.05;
      this.camDistance = 5.4;
    } else if (area === 'temple') {
      // Teleport to the roadside entrance driveway right in front of ประตูวัดนาโคก (looking West -X into the temple)
      const tz = WAT_NA_KHOK_LAYOUT.entranceZ;
      const tx = watRoadCenterX(tz) - 2.6;
      const y = groundHeightAt(tx, tz);
      this.playerPos.set(tx, y, tz);
      this.playerRotY = -Math.PI / 2;
      this.camYaw = Math.PI / 2;
    } else if (area === 'temple_courtyard') {
      const tx = WAT_NA_KHOK_LAYOUT.demoPlazaX;
      const tz = WAT_NA_KHOK_LAYOUT.demoPlazaZ;
      this.playerPos.set(tx, groundHeightAt(tx, tz), tz);
      this.playerRotY = -Math.PI / 2;
      this.camYaw = Math.PI / 2;
    } else if (area === 'village') {
      // Teleport to the rural village entrance framing both village houses/chickens and the full Lattice PA Speaker Tower
      const vx = RURAL_VILLAGE_LAYOUT.spawnX;
      const vz = RURAL_VILLAGE_LAYOUT.spawnZ;
      this.playerPos.set(vx, groundHeightAt(vx, vz), vz);
      this.playerRotY = RURAL_VILLAGE_LAYOUT.spawnRotY;
      this.camYaw = 0.62;
      this.camPitch = 0.08;
    } else if (area === 'shop') {
      // Teleport right outside the distant Audio Equipment Shop open entrance facing inside
      const sx = AUDIO_SHOP_LAYOUT.spawnX;
      const sz = AUDIO_SHOP_LAYOUT.spawnZ;
      this.playerPos.set(sx, groundHeightAt(sx, sz), sz);
      this.playerRotY = AUDIO_SHOP_LAYOUT.spawnRotY;
      this.camYaw = 0;
    } else if (area === 'seven') {
      // Teleport right outside 7-Eleven automatic sliding doors facing North into the store
      const sx = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX;
      const sz = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenDoorZ + 4.5;
      this.playerPos.set(sx, groundHeightAt(sx, sz), sz);
      this.playerRotY = Math.PI;
      this.camYaw = 0;
    } else if (area === 'restaurant') {
      // Teleport right in front of Made-to-Order Thai Restaurant looking South at Entrance/Exit, Stall & Vinyl Banners
      const rx = MADE_TO_ORDER_RESTAURANT_LAYOUT.spawnX;
      const rz = MADE_TO_ORDER_RESTAURANT_LAYOUT.spawnZ;
      this.playerPos.set(rx, groundHeightAt(rx, rz), rz);
      this.playerRotY = MADE_TO_ORDER_RESTAURANT_LAYOUT.spawnRotY;
      this.camYaw = Math.PI;
      this.camPitch = 0.14;
    } else {
      const bz = 172;
      const bx = beachRoadCenterX(bz);
      const y = groundHeightAt(bx, bz);
      this.playerPos.set(bx, y, bz);
      this.playerRotY = 0;
      this.camYaw = Math.PI;
    }
    this.playerVel.set(0, 0, 0);
    this.flyInElapsed = this.flyInDuration;
    this.syncBuildZoneState();
    this.emitVehicleStateChange(true);
    if (this.ghostGroup) {
      this.ghostPositionedByPointer = false;
      this.updateGhostPositionAheadOfPlayer();
    }

    // Snap camera immediately behind player so distant 200m+ teleports never fly through trees
    const headY = this.playerPos.y + 1.55;
    const horizDist = Math.cos(this.camPitch) * this.camDistance;
    const vertOffset = Math.sin(this.camPitch) * this.camDistance;
    this.camCurrentPos.set(
      this.playerPos.x + Math.sin(this.camYaw) * horizDist,
      Math.max(groundHeightAt(this.playerPos.x, this.playerPos.z) + 0.65, headY + vertOffset),
      this.playerPos.z + Math.cos(this.camYaw) * horizDist,
    );
    this.camCurrentLook.set(this.playerPos.x, headY, this.playerPos.z);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerRotY;
    const ds = this.renderer.domElement.dataset;
    ds.playerX = this.playerPos.x.toFixed(2);
    ds.playerY = this.playerPos.y.toFixed(2);
    ds.playerZ = this.playerPos.z.toFixed(2);
    ds.camYaw = this.camYaw.toFixed(2);
    if (this.freeCam.active) {
      this.freeCam = {
        ...this.freeCam,
        x: Number(this.camCurrentPos.x.toFixed(3)),
        y: Number(Math.max(this.camCurrentPos.y, this.playerPos.y + 3.2).toFixed(3)),
        z: Number(this.camCurrentPos.z.toFixed(3)),
        yaw: Number(this.camYaw.toFixed(4)),
        pitch: Number(this.camPitch.toFixed(4)),
      };
      this.applyFreeCamToThreeCamera();
      this.cb.onFreeCamChange?.({ ...this.freeCam });
    }
    if (!this.disposed) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public triggerRiceHarvest(): boolean {
    if (this.phase !== 'playing') return false;
    if (!this.riceInZone || this.drivingVehicleId || this.freeCam.active) return false;
    if (this.riceSwingCooldown > 0) return false;
    if (this.riceNearestClumpId === null || !this.riceNearRipeClump) return false;

    const targetPos = this.world.riceField.getClumpPosition(this.riceNearestClumpId);
    if (!this.world.riceField.harvestClump(this.riceNearestClumpId)) return false;

    if (targetPos) {
      const dx = targetPos.x - this.playerPos.x;
      const dz = targetPos.z - this.playerPos.z;
      if (dx * dx + dz * dz > 0.002) {
        this.playerRotY = Math.atan2(dx, dz);
        this.playerRig.root.rotation.y = this.playerRotY;
      }
    }
    this.playerRig.harvestSwingTimer = 0.48;
    this.riceSwingCooldown = 0.42;

    const result = evaluateRiceHarvestTiming(this.riceTimingCursor, this.riceCombo);
    this.riceCombo = result.nextCombo;
    if (this.riceCombo > this.riceMaxCombo) this.riceMaxCombo = this.riceCombo;
    if (result.grade === 'perfect') this.ricePerfectHits += 1;
    this.riceHarvestedCount += 1;
    this.riceSessionEarnings += result.payout;
    this.riceLastCutGrade = result.grade;
    this.riceLastCutPayout = result.payout;
    this.riceLastCutSeq += 1;
    this.riceNearestClumpId = null;
    this.riceNearRipeClump = false;
    this.riceRipeCount = Math.max(0, this.riceRipeCount - 1);

    this.cb.onRiceFieldHarvestPayout?.({
      payout: result.payout,
      grade: result.grade,
      combo: this.riceCombo,
      totalSessionEarnings: this.riceSessionEarnings,
      harvestedCount: this.riceHarvestedCount,
    });
    this.emitRiceFieldSnapshot(true);
    return true;
  }

  private emitRiceFieldSnapshot(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.riceLastEmitAt < 42) return;
    this.riceLastEmitAt = now;
    this.cb.onRiceFieldStateChange?.({
      inZone: this.riceInZone,
      nearRipeClump: this.riceNearRipeClump,
      nearestClumpId: this.riceNearestClumpId,
      ripeCount: this.riceRipeCount,
      totalClumps: this.riceTotalClumps,
      harvestedCount: this.riceHarvestedCount,
      sessionEarnings: this.riceSessionEarnings,
      combo: this.riceCombo,
      maxCombo: this.riceMaxCombo,
      perfectHits: this.ricePerfectHits,
      sessionDurationSec:
        this.riceInZone && this.riceSessionStartMs > 0
          ? Math.max(0, Math.round((Date.now() - this.riceSessionStartMs) / 1000))
          : 0,
      timingCursor: this.riceTimingCursor,
      isSwinging: this.riceSwingCooldown > 0,
      lastCutGrade: this.riceLastCutGrade,
      lastCutPayout: this.riceLastCutPayout,
      lastCutSeq: this.riceLastCutSeq,
    });
  }

  private updateRiceFieldWorkZone(dt: number): void {
    const isPlaying = this.phase === 'playing';
    const inZone = isPlaying && isPointInRiceFieldWorkZone(this.playerPos.x, this.playerPos.z);
    const wasInZone = this.riceInZone;
    const prevNear = this.riceNearRipeClump;
    const prevRipe = this.riceRipeCount;
    const prevCooldown = this.riceSwingCooldown > 0;

    if (this.riceSwingCooldown > 0) {
      this.riceSwingCooldown = Math.max(0, this.riceSwingCooldown - dt);
    }

    if (inZone && !wasInZone) {
      this.riceInZone = true;
      this.riceSessionStartMs = Date.now();
      this.riceHarvestedCount = 0;
      this.riceSessionEarnings = 0;
      this.riceCombo = 0;
      this.riceMaxCombo = 0;
      this.ricePerfectHits = 0;
      this.riceLastCutGrade = null;
      this.riceLastCutPayout = 0;
      this.riceTimingPhase = 0;
      this.riceTimingCursor = 0.5;
    } else if (!inZone && wasInZone) {
      this.riceInZone = false;
      const durationSec =
        this.riceSessionStartMs > 0
          ? Math.max(1, Math.round((Date.now() - this.riceSessionStartMs) / 1000))
          : 1;
      const summary = computeRiceFieldShiftSummary({
        harvestedCount: this.riceHarvestedCount,
        sessionEarnings: this.riceSessionEarnings,
        perfectHits: this.ricePerfectHits,
        maxCombo: this.riceMaxCombo,
        durationSec,
      });
      this.riceHarvestedCount = 0;
      this.riceSessionEarnings = 0;
      this.riceCombo = 0;
      this.riceMaxCombo = 0;
      this.ricePerfectHits = 0;
      this.riceNearestClumpId = null;
      this.riceNearRipeClump = false;
      if (summary) {
        this.cb.onRiceFieldShiftComplete?.(summary);
      }
    }

    if (this.playerRig.sickleGroup) {
      this.playerRig.sickleGroup.visible = this.riceInZone && !this.drivingVehicleId;
    }

    const fieldState = this.world.riceField.update(
      dt,
      this.elapsed,
      this.playerPos.x,
      this.playerPos.z,
      this.riceInZone && !this.drivingVehicleId,
    );
    this.riceNearestClumpId = fieldState.nearestClumpId;
    this.riceNearRipeClump = fieldState.nearRipeClump;
    this.riceRipeCount = fieldState.ripeCount;
    this.riceTotalClumps = fieldState.totalClumps;

    if (this.riceNearRipeClump && !this.drivingVehicleId) {
      this.riceTimingPhase += dt * 3.15;
      this.riceTimingCursor = 0.5 - 0.5 * Math.cos(this.riceTimingPhase);
    }

    this.cb.onRiceFieldMusicPresence?.(this.riceInZone);

    const ds = this.renderer.domElement.dataset;
    ds.riceInZone = this.riceInZone ? '1' : '0';
    ds.riceNearClump = this.riceNearRipeClump ? '1' : '0';
    ds.riceHarvested = String(this.riceHarvestedCount);
    ds.riceEarned = String(this.riceSessionEarnings);

    const stateChanged =
      wasInZone !== this.riceInZone ||
      prevNear !== this.riceNearRipeClump ||
      prevRipe !== this.riceRipeCount ||
      prevCooldown !== (this.riceSwingCooldown > 0);
    if (stateChanged) {
      this.emitRiceFieldSnapshot(true);
    } else if (this.riceInZone && this.riceNearRipeClump) {
      this.emitRiceFieldSnapshot(false);
    }
  }

  public getPlayerTransform(): { x: number; y: number; z: number; rotY: number } {
    return {
      x: Number(this.playerPos.x.toFixed(2)),
      y: Number(this.playerPos.y.toFixed(2)),
      z: Number(this.playerPos.z.toFixed(2)),
      rotY: Number(this.playerRotY.toFixed(3)),
    };
  }

  public setPlayerTransform(t: { x: number; y: number; z: number; rotY: number }): void {
    const floorY = groundHeightAt(t.x, t.z);
    const safeY = Math.max(floorY, t.y);
    this.playerPos.set(t.x, safeY, t.z);
    this.playerRotY = t.rotY;
    this.playerVel.set(0, 0, 0);
    this.camYaw = t.rotY - Math.PI;
    this.flyInElapsed = this.flyInDuration;
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerRotY;
    this.syncBuildZoneState();

    const headY = this.playerPos.y + 1.55;
    const horizDist = Math.cos(this.camPitch) * this.camDistance;
    const vertOffset = Math.sin(this.camPitch) * this.camDistance;
    this.camCurrentPos.set(
      this.playerPos.x + Math.sin(this.camYaw) * horizDist,
      Math.max(floorY + 0.65, headY + vertOffset),
      this.playerPos.z + Math.cos(this.camYaw) * horizDist,
    );
    this.camCurrentLook.set(this.playerPos.x, headY, this.playerPos.z);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
  }

  private syncBuildZoneState(): void {
    const kind = resolveActiveBuildZoneKind(this.playerPos.x, this.playerPos.z);
    const inside = kind !== 'none';
    if (inside !== this.inWarehouseBuildZone || kind !== this.activeBuildZoneKind) {
      this.inWarehouseBuildZone = inside;
      this.activeBuildZoneKind = kind;
      this.renderer.domElement.dataset.inBuildZone = inside ? '1' : '0';
      this.renderer.domElement.dataset.buildZoneKind = kind;
      this.cb.onBuildZoneChange?.(inside, kind);
    }
    const quietStatus = evaluateWarehouseQuietZone(this.playerPos.x, this.playerPos.z);
    if (
      quietStatus.inQuietZone !== this.lastQuietZoneStatus.inQuietZone ||
      quietStatus.inFrontYard !== this.lastQuietZoneStatus.inFrontYard ||
      quietStatus.inWarehouse !== this.lastQuietZoneStatus.inWarehouse
    ) {
      this.lastQuietZoneStatus = quietStatus;
      this.renderer.domElement.dataset.warehouseQuietZone = quietStatus.inQuietZone ? '1' : '0';
      this.renderer.domElement.dataset.warehouseFrontYard = quietStatus.inFrontYard ? '1' : '0';
      this.cb.onWarehouseQuietZoneChange?.(quietStatus);
    }
    const nextPy = this.playerPos.y.toFixed(2);
    if (this.renderer.domElement.dataset.playerY !== nextPy) {
      this.renderer.domElement.dataset.playerY = nextPy;
    }
    const nextPx = this.playerPos.x.toFixed(1);
    if (this.renderer.domElement.dataset.playerX !== nextPx) {
      this.renderer.domElement.dataset.playerX = nextPx;
    }
    const nextPz = this.playerPos.z.toFixed(1);
    if (this.renderer.domElement.dataset.playerZ !== nextPz) {
      this.renderer.domElement.dataset.playerZ = nextPz;
    }
  }

  public spawnVehicle(modelId: VehicleModelId): SpawnedVehicleState {
    const offsets = [0, -5.2, 5.2, -10.4, 10.4, -15.2, 15.2];
    let spawnX: number = VEHICLE_WAREHOUSE_LAYOUT.vehicleSpawnX;
    const spawnZ: number = VEHICLE_WAREHOUSE_LAYOUT.vehicleSpawnZ;
    for (const off of offsets) {
      const candX = VEHICLE_WAREHOUSE_LAYOUT.vehicleSpawnX + off;
      let occupied = false;
      for (const { state } of this.vehicles.values()) {
        if (Math.hypot(state.x - candX, state.z - spawnZ) < 4.0) {
          occupied = true;
          break;
        }
      }
      if (!occupied) {
        spawnX = candX;
        break;
      }
    }
    const spawnY = groundHeightAt(spawnX, spawnZ);
    const state: SpawnedVehicleState = {
      id: `veh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      modelId,
      ownerId: this.selfId || 'local',
      x: spawnX,
      y: spawnY,
      z: spawnZ,
      rotY: VEHICLE_WAREHOUSE_LAYOUT.vehicleSpawnRotY,
      speed: 0,
      steerAngle: 0,
      wheelSpin: 0,
      engineState: 'off',
      startTimerSec: 0,
      throttle: 0,
      turboSpool: 0,
    };
    const rig = buildVehicleVisualRig(modelId, this.texPack);
    rig.root.position.set(state.x, state.y, state.z);
    rig.root.rotation.y = state.rotY;
    this.scene.add(rig.root);
    this.vehicles.set(state.id, { state, rig });
    this.emitVehicleStateChange(true);
    return { ...state };
  }

  public getSpawnedVehiclesSnapshot(): {
    vehicles: SpawnedVehicleState[];
    drivingVehicleId: string | null;
    nearestVehicleId: string | null;
    nearVehicle: boolean;
  } {
    let nearestId: string | null = null;
    let bestDist = 5.8;
    const list: SpawnedVehicleState[] = [];
    for (const { state } of this.vehicles.values()) {
      list.push({ ...state });
      const d = Math.hypot(state.x - this.playerPos.x, state.z - this.playerPos.z);
      if (d < bestDist) {
        bestDist = d;
        nearestId = state.id;
      }
    }
    return {
      vehicles: list,
      drivingVehicleId: this.drivingVehicleId,
      nearestVehicleId: nearestId,
      nearVehicle: Boolean(nearestId),
    };
  }

  private emitVehicleStateChange(force = false): void {
    const snap = this.getSpawnedVehiclesSnapshot();
    const first = snap.drivingVehicleId
      ? snap.vehicles.find((v) => v.id === snap.drivingVehicleId)
      : snap.nearestVehicleId
        ? snap.vehicles.find((v) => v.id === snap.nearestVehicleId)
        : snap.vehicles[0];
    const sig = `${snap.vehicles.length}|${snap.drivingVehicleId ?? ''}|${snap.nearestVehicleId ?? ''}|${first?.engineState ?? 'off'}|${Math.round((first?.speed ?? 0) * 3.6)}`;
    if (!force && sig === this.lastVehicleEmitSig) return;
    this.lastVehicleEmitSig = sig;
    this.lastNearestVehicleId = snap.nearestVehicleId;
    this.cb.onVehicleStateChange?.(snap);
  }

  public enterOrExitNearestVehicle(targetId?: string): boolean {
    if (this.phase !== 'playing' || this.freeCam.active || this.vehicleTransition?.active) return false;
    if (this.drivingVehicleId) {
      const entry = this.vehicles.get(this.drivingVehicleId);
      if (!entry) {
        this.drivingVehicleId = null;
        this.emitVehicleStateChange(true);
        return false;
      }
      this.vehicleTransition = {
        active: true,
        mode: 'exiting',
        vehicleId: entry.state.id,
        progress: 0,
        duration: 0.24,
        startPos: this.playerPos.clone(),
        startRotY: this.playerRotY,
      };
      this.playerVel.set(0, 0, 0);
      return true;
    }

    const snap = this.getSpawnedVehiclesSnapshot();
    const chosenId = targetId ?? snap.nearestVehicleId;
    if (!chosenId) return false;
    const entry = this.vehicles.get(chosenId);
    if (!entry) return false;

    this.vehicleTransition = {
      active: true,
      mode: 'entering',
      vehicleId: chosenId,
      progress: 0,
      duration: 0.24,
      startPos: this.playerPos.clone(),
      startRotY: this.playerRotY,
    };
    this.playerVel.set(0, 0, 0);
    this.placementCatalogId = null;
    this.placementSlotData = null;
    this.refreshGizmoTransform();
    return true;
  }

  public toggleEngineStart(): 'off' | 'starting' | 'running' | null {
    const snap = this.getSpawnedVehiclesSnapshot();
    const targetId = this.drivingVehicleId ?? snap.nearestVehicleId;
    if (!targetId) return null;
    const entry = this.vehicles.get(targetId);
    if (!entry) return null;
    if (entry.state.engineState === 'off') {
      entry.state = { ...entry.state, engineState: 'starting', startTimerSec: 0 };
      this.cb.onVehicleEngineStart?.();
    } else {
      entry.state = {
        ...entry.state,
        engineState: 'off',
        startTimerSec: 0,
        throttle: 0,
        turboSpool: 0,
      };
    }
    this.emitVehicleStateChange(true);
    return entry.state.engineState;
  }

  public setVehicleTouchInput(input: { throttle?: number; brake?: number; steer?: number }): void {
    this.vehicleTouchInput = {
      throttle: input.throttle ?? this.vehicleTouchInput.throttle,
      brake: input.brake ?? this.vehicleTouchInput.brake,
      steer: input.steer ?? this.vehicleTouchInput.steer,
    };
  }

  private getVehicleSeatWorldPos(v: SpawnedVehicleState, meta: NonNullable<ReturnType<typeof getVehicleCatalogItem>>): THREE.Vector3 {
    const [sx, sy, sz] = meta.cabSeatOffset;
    const c = Math.cos(v.rotY);
    const s = Math.sin(v.rotY);
    return new THREE.Vector3(
      v.x + (sx * c + sz * s),
      v.y + sy - 0.42,
      v.z + (-sx * s + sz * c),
    );
  }

  private getVehicleDoorStepWorldPos(v: SpawnedVehicleState, meta: NonNullable<ReturnType<typeof getVehicleCatalogItem>>): THREE.Vector3 {
    const [dx, , dz] = meta.doorStepOffset;
    const c = Math.cos(v.rotY);
    const s = Math.sin(v.rotY);
    const wx = v.x + (dx * c + dz * s);
    const wz = v.z + (-dx * s + dz * c);
    return new THREE.Vector3(wx, groundHeightAt(wx, wz), wz);
  }

  private applySeatedDriverPose(steerAngle: number): void {
    this.playerRig.hips.position.y = 0.54;
    this.playerRig.torso.rotation.x = 0.08;
    this.playerRig.torso.rotation.y = 0;
    this.playerRig.head.rotation.x = 0.02;
    this.playerRig.head.rotation.y = THREE.MathUtils.clamp(-steerAngle * 0.25, -0.25, 0.25);
    this.playerRig.leftLeg.rotation.x = -1.32;
    this.playerRig.leftShin.rotation.x = 1.35;
    this.playerRig.rightLeg.rotation.x = -1.32;
    this.playerRig.rightShin.rotation.x = 1.35;
    this.playerRig.leftArm.rotation.x = -0.95;
    this.playerRig.leftArm.rotation.z = -0.18 + steerAngle * 0.22;
    this.playerRig.leftForearm.rotation.x = -0.55;
    this.playerRig.rightArm.rotation.x = -0.95;
    this.playerRig.rightArm.rotation.z = 0.18 + steerAngle * 0.22;
    this.playerRig.rightForearm.rotation.x = -0.55;
    this.playerRig.animState = 'idle';
  }

  public focusCharacterFaceView(): void {
    if (this.freeCam.active) {
      this.resetFreeCamView();
      return;
    }
    // Rotate camera in front of character (+Z local forward) so player can inspect detailed face & outfit
    this.camYaw = this.playerRotY;
    this.camPitch = 0.05;
    this.camDistance = 2.25;
    const headAnchorY = this.playerPos.y + 1.48;
    const horizDist = Math.cos(this.camPitch) * this.camDistance;
    const vertOffset = Math.sin(this.camPitch) * this.camDistance;
    this.camCurrentPos.set(
      this.playerPos.x + Math.sin(this.camYaw) * horizDist,
      headAnchorY + vertOffset,
      this.playerPos.z + Math.cos(this.camYaw) * horizDist,
    );
    this.camCurrentLook.set(this.playerPos.x, headAnchorY, this.playerPos.z);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
    if (!this.disposed) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public isFreeCamActive(): boolean {
    return this.freeCam.active;
  }

  public getFreeCamState(): FreeCamState {
    return { ...this.freeCam };
  }

  public setFreeCamActive(active: boolean): FreeCamState {
    if (active) {
      const startY = Math.max(
        groundHeightAt(this.camCurrentPos.x, this.camCurrentPos.z) + 1.2,
        this.camCurrentPos.y + 1.0,
      );
      this.freeCam = {
        active: true,
        x: Number(this.camCurrentPos.x.toFixed(3)),
        y: Number(startY.toFixed(3)),
        z: Number(this.camCurrentPos.z.toFixed(3)),
        yaw: Number(this.camYaw.toFixed(4)),
        pitch: Number(THREE.MathUtils.clamp(this.camPitch, -1.45, 1.45).toFixed(4)),
        fov: FREE_CAM_FOV_DEFAULT,
        speedMultiplier: this.freeCam.speedMultiplier || 1,
      };
      this.freeCamUiInput = { forward: 0, right: 0, up: 0, yawRate: 0, pitchRate: 0, zoomRate: 0 };
      this.playerVel.set(0, 0, 0);
      this.applyFreeCamToThreeCamera();
    } else {
      this.freeCam = {
        ...this.freeCam,
        active: false,
        fov: FREE_CAM_FOV_DEFAULT,
      };
      this.freeCamUiInput = { forward: 0, right: 0, up: 0, yawRate: 0, pitchRate: 0, zoomRate: 0 };
      this.camera.fov = FREE_CAM_FOV_DEFAULT;
      this.camera.updateProjectionMatrix();
      const headY = this.playerPos.y + 1.55;
      const horizDist = Math.cos(this.camPitch) * this.camDistance;
      const vertOffset = Math.sin(this.camPitch) * this.camDistance;
      this.camCurrentPos.set(
        this.playerPos.x + Math.sin(this.camYaw) * horizDist,
        Math.max(groundHeightAt(this.playerPos.x, this.playerPos.z) + 0.65, headY + vertOffset),
        this.playerPos.z + Math.cos(this.camYaw) * horizDist,
      );
      this.camCurrentLook.set(this.playerPos.x, headY, this.playerPos.z);
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
    }
    this.syncFreeCamDataset();
    this.cb.onFreeCamChange?.({ ...this.freeCam });
    if (!this.disposed) {
      this.renderer.render(this.scene, this.camera);
    }
    return { ...this.freeCam };
  }

  public toggleFreeCam(): FreeCamState {
    return this.setFreeCamActive(!this.freeCam.active);
  }

  public setFreeCamUiInput(
    partial: Partial<{
      forward: number;
      right: number;
      up: number;
      yawRate: number;
      pitchRate: number;
      zoomRate: number;
    }>,
  ): void {
    this.freeCamUiInput = {
      ...this.freeCamUiInput,
      ...partial,
    };
  }

  public nudgeFreeCam(delta: Partial<FreeCamInput>, dtSec = 0.16): FreeCamState {
    if (!this.freeCam.active) {
      this.setFreeCamActive(true);
    }
    this.freeCam = stepFreeCamMovement(
      this.freeCam,
      {
        forward: delta.forward ?? 0,
        right: delta.right ?? 0,
        up: delta.up ?? 0,
        yawDelta: delta.yawDelta ?? 0,
        pitchDelta: delta.pitchDelta ?? 0,
        fovDelta: delta.fovDelta ?? 0,
        fast: delta.fast ?? false,
      },
      dtSec,
    );
    this.applyFreeCamToThreeCamera();
    this.syncFreeCamDataset();
    this.cb.onFreeCamChange?.({ ...this.freeCam });
    if (!this.disposed) {
      this.renderer.render(this.scene, this.camera);
    }
    return { ...this.freeCam };
  }

  public setFreeCamFov(fov: number): FreeCamState {
    this.freeCam = {
      ...this.freeCam,
      fov: clampFreeCamFov(fov),
    };
    this.applyFreeCamToThreeCamera();
    this.syncFreeCamDataset();
    this.cb.onFreeCamChange?.({ ...this.freeCam });
    if (!this.disposed) {
      this.renderer.render(this.scene, this.camera);
    }
    return { ...this.freeCam };
  }

  public setFreeCamSpeedMultiplier(mult: number): FreeCamState {
    this.freeCam = {
      ...this.freeCam,
      speedMultiplier: Math.max(0.5, Math.min(3.5, mult)),
    };
    this.cb.onFreeCamChange?.({ ...this.freeCam });
    return { ...this.freeCam };
  }

  public setJetSkiTimeOffset(offsetSec: number): void {
    this.world.setJetSkiTimeOffset(offsetSec);
  }

  public setFreeCamPose(
    pose: Partial<{ x: number; y: number; z: number; yaw: number; pitch: number; fov: number }>,
  ): FreeCamState {
    const nextX = Number.isFinite(pose.x) ? Number(pose.x) : this.freeCam.x;
    const nextY = Number.isFinite(pose.y) ? Number(pose.y) : this.freeCam.y;
    const nextZ = Number.isFinite(pose.z) ? Number(pose.z) : this.freeCam.z;
    const nextYaw = Number.isFinite(pose.yaw) ? Number(pose.yaw) : this.freeCam.yaw;
    const nextPitch = Number.isFinite(pose.pitch)
      ? Math.max(-1.45, Math.min(1.45, Number(pose.pitch)))
      : this.freeCam.pitch;
    const nextFov = Number.isFinite(pose.fov) ? clampFreeCamFov(Number(pose.fov)) : this.freeCam.fov;
    this.freeCam = {
      ...this.freeCam,
      active: true,
      x: Number(nextX.toFixed(3)),
      y: Number(nextY.toFixed(3)),
      z: Number(nextZ.toFixed(3)),
      yaw: Number(nextYaw.toFixed(4)),
      pitch: Number(nextPitch.toFixed(4)),
      fov: nextFov,
    };
    this.applyFreeCamToThreeCamera();
    this.syncFreeCamDataset();
    this.cb.onFreeCamChange?.({ ...this.freeCam });
    if (!this.disposed) {
      this.renderer.render(this.scene, this.camera);
    }
    return { ...this.freeCam };
  }

  public resetFreeCamView(): FreeCamState {
    const yaw = this.playerRotY;
    const pitch = 0.18;
    const dist = 5.5;
    const x = this.playerPos.x + Math.sin(yaw) * dist;
    const z = this.playerPos.z + Math.cos(yaw) * dist;
    const y = Math.max(groundHeightAt(x, z) + 1.5, this.playerPos.y + 2.8);
    this.freeCam = {
      ...this.freeCam,
      active: true,
      x: Number(x.toFixed(3)),
      y: Number(y.toFixed(3)),
      z: Number(z.toFixed(3)),
      yaw: Number(yaw.toFixed(4)),
      pitch,
      fov: FREE_CAM_FOV_DEFAULT,
    };
    this.applyFreeCamToThreeCamera();
    this.syncFreeCamDataset();
    this.cb.onFreeCamChange?.({ ...this.freeCam });
    if (!this.disposed) {
      this.renderer.render(this.scene, this.camera);
    }
    return { ...this.freeCam };
  }

  public capturePhotoDataUrl(): string {
    if (!this.disposed) {
      this.renderer.render(this.scene, this.camera);
    }
    try {
      return this.renderer.domElement.toDataURL('image/png');
    } catch {
      return '';
    }
  }

  private applyFreeCamToThreeCamera(): void {
    const { lx, ly, lz } = getFreeCamLookVector(this.freeCam.yaw, this.freeCam.pitch);
    this.camCurrentPos.set(this.freeCam.x, this.freeCam.y, this.freeCam.z);
    this.camCurrentLook.set(
      this.freeCam.x + lx * 10,
      this.freeCam.y + ly * 10,
      this.freeCam.z + lz * 10,
    );
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
    if (Math.abs(this.camera.fov - this.freeCam.fov) > 0.02) {
      this.camera.fov = this.freeCam.fov;
      this.camera.updateProjectionMatrix();
    }
  }

  private syncFreeCamDataset(): void {
    const ds = this.renderer.domElement.dataset;
    ds.freecam = this.freeCam.active ? '1' : '0';
    ds.freecamX = this.freeCam.x.toFixed(2);
    ds.freecamY = this.freeCam.y.toFixed(2);
    ds.freecamZ = this.freeCam.z.toFixed(2);
    ds.freecamYaw = this.freeCam.yaw.toFixed(2);
    ds.freecamPitch = this.freeCam.pitch.toFixed(2);
    ds.freecamFov = this.freeCam.fov.toFixed(1);
  }

  private isCurrentGhostPlacementValid(): boolean {
    if (this.placementSlotData) {
      return validateCharacterSlotWorldPlacement(this.placementSlotData, {
        x: this.ghostPos.x,
        z: this.ghostPos.z,
        rotY: this.placementRotY,
      }).ok;
    }
    if (!this.placementCatalogId) {
      return true;
    }
    return validateWorldSpeakerPlacement({
      x: this.ghostPos.x,
      z: this.ghostPos.z,
      catalogId: this.placementCatalogId,
      batchQty: this.placementBatchQty,
      rotY: this.placementRotY,
      restrictToBuildZone: this.placementRestrictedToBuildZone,
    }).ok;
  }

  private syncGhostPlacementTint(): void {
    if (!this.ghostGroup) return;
    const valid = this.isCurrentGhostPlacementValid();
    this.renderer.domElement.dataset.ghostValid = valid ? '1' : '0';
    this.renderer.domElement.dataset.ghostBuildRestricted = this.placementRestrictedToBuildZone ? '1' : '0';
    if (this.lastGhostValiditySent !== valid) {
      this.lastGhostValiditySent = valid;
      this.cb.onGhostValidityChange?.(valid, this.ghostPos.x, this.ghostPos.z);
    }
    const emissiveHex = valid ? 0x10b981 : 0xef4444;
    const emissiveIntensity = valid ? 0.25 : 0.58;
    this.ghostGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat && 'emissive' in mat) {
          mat.emissive.setHex(emissiveHex);
          mat.emissiveIntensity = emissiveIntensity;
        }
      }
    });
  }

  private updateGhostPositionAheadOfPlayer(): void {
    const aheadX = this.playerPos.x + Math.sin(this.playerRotY) * 2.6;
    const aheadZ = this.playerPos.z + Math.cos(this.playerRotY) * 2.6;
    const gy = groundHeightAt(aheadX, aheadZ);
    this.ghostPos.set(aheadX, gy, aheadZ);
    if (this.ghostGroup) {
      this.ghostGroup.position.copy(this.ghostPos);
      this.ghostGroup.rotation.y = this.placementRotY;
      this.syncGhostPlacementTint();
    }
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('lostpointercapture', this.onPointerCancel);
    dom.addEventListener('touchmove', this.onCanvasTouchMove, { passive: false });
    dom.addEventListener('webglcontextlost', this.onWebglContextLost);
    dom.addEventListener('webglcontextrestored', this.onWebglContextRestored);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerCancel);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    dom.addEventListener('contextmenu', this.onContextMenu);
  }

  private onWebglContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onWebglContextRestored = () => {
    this.applyGraphicsSettings(this.graphicsSettings);
  };

  private onCanvasTouchMove = (e: TouchEvent) => {
    if (this.phase === 'playing') {
      e.preventDefault();
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
      return;
    }
    this.heldKeys.add(e.code);
    this.shiftHeldFallback = Boolean(e.shiftKey);

    if (this.phase === 'playing') {
      if (!this.freeCam.active) {
        if (e.code === this.controlSettings.keyJump) {
          this.jumpBufferTimer = 0.24;
        }
        if (e.code === 'KeyR' && (this.placementCatalogId || this.placementSlotData)) {
          this.placementRotY += Math.PI / 4;
        }
        if (e.code === 'KeyC') {
          this.focusCharacterFaceView();
        }
      } else if (e.code === 'KeyR' && !this.placementCatalogId && !this.placementSlotData) {
        this.setFreeCamFov(FREE_CAM_FOV_DEFAULT);
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
    this.shiftHeldFallback = Boolean(e.shiftKey);
  };

  private onWindowBlur = () => {
    this.heldKeys.clear();
    this.shiftHeldFallback = false;
    this.cameraDrag = createInitialCameraDragState();
    this.activeGizmoDrag = null;
    this.virtualJoyX = 0;
    this.virtualJoyY = 0;
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.heldKeys.clear();
      this.shiftHeldFallback = false;
      this.cameraDrag = createInitialCameraDragState();
      this.activeGizmoDrag = null;
      this.virtualJoyX = 0;
      this.virtualJoyY = 0;
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private tryStartGizmoDrag(e: PointerEvent): boolean {
    if (
      e.button !== 0 ||
      performance.now() < this.placementCooldownUntilMs ||
      !this.selectedSpeakerId ||
      !this.gizmoGroup.visible ||
      this.drivingVehicleId ||
      this.placementCatalogId ||
      this.placementSlotData
    ) {
      return false;
    }
    const sp = this.speakerDataMap.get(this.selectedSpeakerId);
    if (!sp || !isSpeakerOwner(sp, this.selfId || 'local', this.selfClientId, this.onlinePlayerIds)) return false;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const visibleTargets = this.gizmoRaycastTargets.filter((t) => {
      let cur: THREE.Object3D | null = t;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    });
    const hits = this.raycaster.intersectObjects(visibleTargets, false);
    if (hits.length === 0) return false;
    const axis = hits[0].object.userData?.gizmoAxis as
      | 'x'
      | 'y'
      | 'z'
      | 'xz'
      | 'rotY'
      | 'sx'
      | 'sy'
      | 'sz'
      | undefined;
    if (!axis) return false;

    const item = getCatalogItem(sp.catalogId);
    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir);
    let planeNormal = new THREE.Vector3(0, 1, 0);
    if (axis === 'y' || axis === 'sy') {
      planeNormal.set(camDir.x, 0, camDir.z).normalize();
      if (planeNormal.lengthSq() < 0.01) planeNormal.set(0, 0, 1);
    } else if (axis === 'x' || axis === 'sx' || axis === 'z' || axis === 'sz') {
      planeNormal.set(0, 1, 0);
    }
    const dragPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(planeNormal, hits[0].point);
    const hitPt = new THREE.Vector3();
    this.raycaster.ray.intersectPlane(dragPlane, hitPt);

    this.activeGizmoDrag = {
      axis,
      speakerId: sp.id,
      pointerId: e.pointerId,
      startPos: new THREE.Vector3(sp.x, sp.y, sp.z),
      startRotY: sp.rotY,
      startScale: new THREE.Vector3(sp.scaleX ?? 1, sp.scaleY ?? 1, sp.scaleZ ?? 1),
      startClientX: e.clientX,
      startClientY: e.clientY,
      startHitPoint: hitPt.clone(),
      dragPlane,
      stretchable: Boolean(item?.stretchable),
      warnedNonStretch: false,
    };
    try {
      this.renderer.domElement.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    return true;
  }

  private onPointerDown = (e: PointerEvent) => {
    if (this.phase !== 'playing') return;
    if (this.tryStartGizmoDrag(e)) {
      return;
    }
    if (e.button === 2 || e.button === 0 || e.pointerType === 'touch' || e.pointerType === 'pen') {
      this.cameraDrag = startCameraDrag(
        this.cameraDrag,
        e.pointerId,
        e.pointerType,
        e.clientX,
        e.clientY,
        performance.now(),
      );
      try {
        this.renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic or iframe touch pointers may decline capture; window listeners still track cleanly
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.phase !== 'playing') return;

    if (this.activeGizmoDrag && e.pointerId === this.activeGizmoDrag.pointerId) {
      const drag = this.activeGizmoDrag;
      const sp = this.speakerDataMap.get(drag.speakerId);
      if (!sp) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);

      if (drag.axis === 'rotY') {
        const dxPx = e.clientX - drag.startClientX;
        const nextRot = drag.startRotY + dxPx * 0.015;
        sp.rotY = nextRot;
        const rig = this.speakerRigs.get(sp.id);
        if (rig) rig.group.rotation.y = nextRot;
        this.refreshGizmoTransform();
        this.rebuildCables();
        this.cb.onTransformSelectedSpeaker?.(sp.id, { x: sp.x, y: sp.y, z: sp.z, rotY: nextRot });
        return;
      }

      if (this.raycaster.ray.intersectPlane(drag.dragPlane, this._vecA)) {
        const delta = this._vecA.clone().sub(drag.startHitPoint);
        if (drag.axis === 'x' || drag.axis === 'y' || drag.axis === 'z' || drag.axis === 'xz') {
          let nx = drag.startPos.x + (drag.axis === 'x' || drag.axis === 'xz' ? delta.x : 0);
          let nz = drag.startPos.z + (drag.axis === 'z' || drag.axis === 'xz' ? delta.z : 0);
          nx = THREE.MathUtils.clamp(nx, -460, 460);
          nz = THREE.MathUtils.clamp(nz, -465, 265);
          if (sp.isDraftBuild) {
            const clampedX = THREE.MathUtils.clamp(nx, WAREHOUSE_BUILD_ZONE.minX + 0.25, WAREHOUSE_BUILD_ZONE.maxX - 0.25);
            const clampedZ = THREE.MathUtils.clamp(nz, WAREHOUSE_BUILD_ZONE.minZ + 0.25, WAREHOUSE_BUILD_ZONE.maxZ - 0.25);
            if ((Math.abs(clampedX - nx) > 0.05 || Math.abs(clampedZ - nz) > 0.05) && !drag.warnedOutOfZone) {
              drag.warnedOutOfZone = true;
              this.cb.onOutOfBuildZonePlacementBlocked?.(nx, nz, 'outOfBuildZonePlaceWarning');
            }
            nx = clampedX;
            nz = clampedZ;
          } else if (!sp.anchoredVehicleId && isPointInWarehouseFrontYard(nx, nz)) {
            if (!drag.warnedOutOfZone) {
              drag.warnedOutOfZone = true;
              this.cb.onOutOfBuildZonePlacementBlocked?.(nx, nz, 'warehouseFrontYardNoPlaceWarning');
            }
            nx = sp.x;
            nz = sp.z;
          }
          const minY = sp.anchoredVehicleId ? -5 : groundHeightAt(nx, nz);
          const ny =
            drag.axis === 'y'
              ? THREE.MathUtils.clamp(drag.startPos.y + delta.y, minY, minY + 16)
              : drag.startPos.y;
          sp.x = Number(nx.toFixed(3));
          sp.y = Number(ny.toFixed(3));
          sp.z = Number(nz.toFixed(3));
          const rig = this.speakerRigs.get(sp.id);
          if (rig) rig.group.position.set(sp.x, sp.y, sp.z);
          this.refreshGizmoTransform();
          this.rebuildCables();
          this.cb.onTransformSelectedSpeaker?.(sp.id, { x: sp.x, y: sp.y, z: sp.z, rotY: sp.rotY });
        } else if (drag.axis === 'sx' || drag.axis === 'sy' || drag.axis === 'sz') {
          if (!drag.stretchable) {
            if (!drag.warnedNonStretch) {
              drag.warnedNonStretch = true;
              this.cb.onTryScaleNonStretchable?.(sp.catalogId);
            }
            return;
          }
          const c = Math.cos(-drag.startRotY);
          const s = Math.sin(-drag.startRotY);
          const localDx = delta.x * c - delta.z * s;
          const localDz = delta.x * s + delta.z * c;
          const nsx =
            drag.axis === 'sx'
              ? THREE.MathUtils.clamp(drag.startScale.x + localDx * 0.9, 0.25, 6.0)
              : drag.startScale.x;
          const nsy =
            drag.axis === 'sy'
              ? THREE.MathUtils.clamp(drag.startScale.y + delta.y * 0.9, 0.25, 6.0)
              : drag.startScale.y;
          const nsz =
            drag.axis === 'sz'
              ? THREE.MathUtils.clamp(drag.startScale.z + localDz * 0.9, 0.25, 6.0)
              : drag.startScale.z;
          sp.scaleX = Number(nsx.toFixed(3));
          sp.scaleY = Number(nsy.toFixed(3));
          sp.scaleZ = Number(nsz.toFixed(3));
          const rig = this.speakerRigs.get(sp.id);
          if (rig) rig.group.scale.set(sp.scaleX, sp.scaleY, sp.scaleZ);
          this.refreshGizmoTransform();
          this.rebuildCables();
          this.cb.onScaleSelectedSpeaker?.(sp.id, {
            scaleX: sp.scaleX,
            scaleY: sp.scaleY,
            scaleZ: sp.scaleZ,
          });
        }
      }
      return;
    }

    const { next, dx, dy } = moveCameraDrag(
      this.cameraDrag,
      e.pointerId,
      e.pointerType,
      e.buttons,
      e.clientX,
      e.clientY,
      performance.now(),
    );
    this.cameraDrag = next;

    if (dx !== 0 || dy !== 0) {
      const touchBoost = e.pointerType === 'touch' ? 1.45 : 1.0;
      const sens = 0.0048 * this.controlSettings.mouseSensitivity * touchBoost;
      const ySign = this.controlSettings.invertY ? -1 : 1;
      if (this.freeCam.active) {
        this.freeCam = stepFreeCamMovement(
          this.freeCam,
          {
            forward: 0,
            right: 0,
            up: 0,
            yawDelta: -dx * sens,
            pitchDelta: dy * sens * ySign,
            fovDelta: 0,
          },
          0.016,
        );
        this.applyFreeCamToThreeCamera();
        this.syncFreeCamDataset();
      } else {
        this.camYaw -= dx * sens;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens * ySign, -0.25, 1.15);
      }
    }

    // Update ghost placement position under cursor
    if ((this.placementCatalogId || this.placementSlotData) && this.ghostGroup) {
      this.raycastPlacement(e.clientX, e.clientY);
    }
  };

  private onPointerCancel = (e: PointerEvent) => {
    if (this.activeGizmoDrag?.pointerId === e.pointerId) {
      this.activeGizmoDrag = null;
    }
    this.cameraDrag = cancelCameraDrag(this.cameraDrag, e.pointerId);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.activeGizmoDrag?.pointerId === e.pointerId) {
      this.activeGizmoDrag = null;
      return;
    }
    const { next, wasActive, movedDist } = endCameraDrag(
      this.cameraDrag,
      e.pointerId,
      e.clientX,
      e.clientY,
    );
    this.cameraDrag = next;

    if (!wasActive) return;
    const isPlacing = Boolean(this.placementCatalogId || this.placementSlotData);
    const maxClickMove = isPlacing ? 14 : 9;
    if (this.phase !== 'playing' || movedDist > maxClickMove || (e.pointerType !== 'touch' && e.button !== 0)) return;

    if (this.placementSlotData) {
      this.raycastPlacement(e.clientX, e.clientY);
      this.placementCooldownUntilMs = performance.now() + 380;
      this.activeGizmoDrag = null;
      const slotCheck = validateCharacterSlotWorldPlacement(this.placementSlotData, {
        x: this.ghostPos.x,
        z: this.ghostPos.z,
        rotY: this.placementRotY,
      });
      if (!slotCheck.ok) {
        this.cb.onOutOfBuildZonePlacementBlocked?.(
          Number(this.ghostPos.x.toFixed(2)),
          Number(this.ghostPos.z.toFixed(2)),
          slotCheck.errorKey ?? 'warehouseFrontYardNoPlaceWarning',
        );
        return;
      }
      this.cb.onPlaceCharacterSlotRequest?.({
        x: Number(this.ghostPos.x.toFixed(2)),
        y: Number(this.ghostPos.y.toFixed(2)),
        z: Number(this.ghostPos.z.toFixed(2)),
        rotY: this.placementRotY,
      });
      return;
    }

    if (this.placementCatalogId) {
      this.raycastPlacement(e.clientX, e.clientY);
      this.placementCooldownUntilMs = performance.now() + 380;
      this.activeGizmoDrag = null;
      const worldCheck = validateWorldSpeakerPlacement({
        x: this.ghostPos.x,
        z: this.ghostPos.z,
        catalogId: this.placementCatalogId,
        batchQty: this.placementBatchQty,
        rotY: this.placementRotY,
        restrictToBuildZone: this.placementRestrictedToBuildZone,
      });
      if (!worldCheck.ok) {
        this.cb.onOutOfBuildZonePlacementBlocked?.(
          Number(this.ghostPos.x.toFixed(2)),
          Number(this.ghostPos.z.toFixed(2)),
          worldCheck.errorKey,
        );
        return;
      }
      this.cb.onPlaceSpeakerRequest(this.placementCatalogId, {
        x: Number(this.ghostPos.x.toFixed(2)),
        y: Number(this.ghostPos.y.toFixed(2)),
        z: Number(this.ghostPos.z.toFixed(2)),
        rotY: this.placementRotY,
      });
      return;
    }

    // Raycast against placed speakers to select or connect
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const targets = Array.from(this.speakerRigs.values()).map((r) => r.group);
    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length > 0) {
      let obj: THREE.Object3D | null = hits[0].object;
      let foundId: string | null = null;
      while (obj) {
        if (obj.userData?.speakerId) {
          foundId = obj.userData.speakerId;
          break;
        }
        obj = obj.parent;
      }
      if (foundId) {
        if (this.connectSourceId) {
          this.cb.onConnectSpeakerClick(foundId);
        } else {
          this.cb.onSpeakerSelected(foundId);
        }
        return;
      }
    }
    this.cb.onSpeakerSelected(null);
  };

  private raycastPlacement(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    // 1. Check stacking on top of existing speakers (single-item placement only, using true WORLD-SPACE top normal)
    if (!this.placementSlotData) {
      const targets = Array.from(this.speakerRigs.values()).map((r) => r.group);
      const hits = this.raycaster.intersectObjects(targets, true);
      if (hits.length > 0 && hits[0].face) {
        this._normalMatrix.getNormalMatrix(hits[0].object.matrixWorld);
        this._worldNormal.copy(hits[0].face.normal).applyMatrix3(this._normalMatrix).normalize();
        if (this._worldNormal.y > 0.72) {
          let obj: THREE.Object3D | null = hits[0].object;
          while (obj && !obj.userData?.speakerId) obj = obj.parent;
          const baseId = obj?.userData?.speakerId;
          const baseData = baseId ? this.speakerDataMap.get(baseId) : undefined;
          const baseItem = baseData ? getCatalogItem(baseData.catalogId) : undefined;
          if (baseData && baseItem) {
            const baseScaleY = baseItem.stretchable ? baseData.scaleY ?? 1 : 1;
            const topY = baseData.y + baseItem.size[1] * baseScaleY;
            if (hits[0].point.y >= baseData.y + baseItem.size[1] * baseScaleY * 0.65) {
              const isStageOrWideDeck =
                baseItem.category === 'blocks' ||
                baseItem.id === 'deco_truss_stage_stairs' ||
                baseItem.id === 'deco_folding_x_stage' ||
                baseItem.id === 'deco_folding_x_table';
              this.ghostPos.set(
                isStageOrWideDeck ? hits[0].point.x : baseData.x,
                topY,
                isStageOrWideDeck ? hits[0].point.z : baseData.z,
              );
              this.ghostPositionedByPointer = true;
              if (this.ghostGroup) {
                this.ghostGroup.position.copy(this.ghostPos);
                this.ghostGroup.rotation.y = this.placementRotY;
                this.syncGhostPlacementTint();
              }
              return;
            }
          }
        }
      }
    }

    // 2. Check spawned truck cargo bed/box surfaces BEFORE terrain/warehouse floor
    if (this.vehicles.size > 0) {
      const vehRoots = Array.from(this.vehicles.values()).map((v) => v.rig.chassisBodyGroup);
      const vehHits = this.raycaster.intersectObjects(vehRoots, true);
      if (vehHits.length > 0) {
        const pt = vehHits[0].point;
        for (const { state } of this.vehicles.values()) {
          if (isPointOverVehicleBed(pt.x, pt.z, state)) {
            const vMeta = getVehicleCatalogItem(state.modelId);
            if (vMeta) {
              this.ghostPos.set(pt.x, state.y + vMeta.bedFloorY, pt.z);
              this.ghostPositionedByPointer = true;
              if (this.ghostGroup) {
                this.ghostGroup.position.copy(this.ghostPos);
                this.ghostGroup.rotation.y = this.placementRotY;
                this.syncGhostPlacementTint();
              }
              return;
            }
          }
        }
      }
    }

    // 3. Check raised concrete Speaker Warehouse floor plane (y = 0.35)
    if (this.raycaster.ray.intersectPlane(this.warehouseFloorPlane, this._vecA)) {
      if (
        this._vecA.x >= WAREHOUSE_FOOTPRINT.minX &&
        this._vecA.x <= WAREHOUSE_FOOTPRINT.maxX &&
        this._vecA.z >= WAREHOUSE_FOOTPRINT.minZ &&
        this._vecA.z <= WAREHOUSE_FOOTPRINT.maxZ
      ) {
        this.ghostPos.set(this._vecA.x, WAREHOUSE_BUILD_ZONE.floorY, this._vecA.z);
        this.ghostPositionedByPointer = true;
        if (this.ghostGroup) {
          this.ghostGroup.position.copy(this.ghostPos);
          this.ghostGroup.rotation.y = this.placementRotY;
          this.syncGhostPlacementTint();
        }
        return;
      }
    }

    // 4. Check raised concrete Vehicle Build Warehouse floor plane (y = 0.35)
    if (this.raycaster.ray.intersectPlane(this.vehicleWarehouseFloorPlane, this._vecA)) {
      if (
        this._vecA.x >= VEHICLE_WAREHOUSE_FOOTPRINT.minX &&
        this._vecA.x <= VEHICLE_WAREHOUSE_FOOTPRINT.maxX &&
        this._vecA.z >= VEHICLE_WAREHOUSE_FOOTPRINT.minZ &&
        this._vecA.z <= VEHICLE_WAREHOUSE_FOOTPRINT.maxZ
      ) {
        this.ghostPos.set(this._vecA.x, VEHICLE_BUILD_ZONE.floorY, this._vecA.z);
        this.ghostPositionedByPointer = true;
        if (this.ghostGroup) {
          this.ghostGroup.position.copy(this.ghostPos);
          this.ghostGroup.rotation.y = this.placementRotY;
          this.syncGhostPlacementTint();
        }
        return;
      }
    }

    // Check raised canal 1 & canal 2 bridge deck planes
    if (this.raycaster.ray.intersectPlane(this.bridgeDeckPlane, this._vecA)) {
      if (isPointOnCanalBridge(this._vecA.x, this._vecA.z)) {
        const by = groundHeightAt(this._vecA.x, this._vecA.z);
        this.ghostPos.set(this._vecA.x, by, this._vecA.z);
        this.ghostPositionedByPointer = true;
        if (this.ghostGroup) {
          this.ghostGroup.position.copy(this.ghostPos);
          this.ghostGroup.rotation.y = this.placementRotY;
          this.syncGhostPlacementTint();
        }
        return;
      }
    }

    if (this.raycaster.ray.intersectPlane(this.bridge2DeckPlane, this._vecA)) {
      if (isPointOnCanal2Bridge(this._vecA.x, this._vecA.z)) {
        const by = groundHeightAt(this._vecA.x, this._vecA.z);
        this.ghostPos.set(this._vecA.x, by, this._vecA.z);
        this.ghostPositionedByPointer = true;
        if (this.ghostGroup) {
          this.ghostGroup.position.copy(this.ghostPos);
          this.ghostGroup.rotation.y = this.placementRotY;
          this.syncGhostPlacementTint();
        }
        return;
      }
    }

    // Check raised Wat Na Khok concrete courtyard slab (y = 0.24) and entrance driveway (y = 0.20)
    if (this.raycaster.ray.intersectPlane(this.watCourtyardPlane, this._vecA)) {
      if (isPointInsideWatNaKhokCompound(this._vecA.x, this._vecA.z)) {
        this.ghostPos.set(this._vecA.x, WAT_NA_KHOK_LAYOUT.courtyardFloorY, this._vecA.z);
        this.ghostPositionedByPointer = true;
        if (this.ghostGroup) {
          this.ghostGroup.position.copy(this.ghostPos);
          this.ghostGroup.rotation.y = this.placementRotY;
          this.syncGhostPlacementTint();
        }
        return;
      }
    }

    if (this.raycaster.ray.intersectPlane(this.watDrivewayPlane, this._vecA)) {
      if (isPointOnWatNaKhokDriveway(this._vecA.x, this._vecA.z)) {
        this.ghostPos.set(this._vecA.x, WAT_NA_KHOK_LAYOUT.drivewayFloorY, this._vecA.z);
        this.ghostPositionedByPointer = true;
        if (this.ghostGroup) {
          this.ghostGroup.position.copy(this.ghostPos);
          this.ghostGroup.rotation.y = this.placementRotY;
          this.syncGhostPlacementTint();
        }
        return;
      }
    }

    // Otherwise intersect horizontal ground plane anywhere across the expanded map and snap to terrain height
    // Clamp reach relative to player/camera so shallow-angle taps near the horizon never fling speakers far away
    if (this.raycaster.ray.intersectPlane(this.groundPlane, this._vecA)) {
      const anchorX = this.freeCam.active ? this.camera.position.x : this.playerPos.x;
      const anchorZ = this.freeCam.active ? this.camera.position.z : this.playerPos.z;
      const maxReach = this.freeCam.active ? 85 : 36;
      const dx = this._vecA.x - anchorX;
      const dz = this._vecA.z - anchorZ;
      const dist = Math.hypot(dx, dz);
      let hitX = this._vecA.x;
      let hitZ = this._vecA.z;
      if (dist > maxReach && dist > 0.001) {
        const scale = maxReach / dist;
        hitX = anchorX + dx * scale;
        hitZ = anchorZ + dz * scale;
      }
      const clampedX = THREE.MathUtils.clamp(hitX, -460, 820);
      const clampedZ = THREE.MathUtils.clamp(hitZ, -465, 265);
      const gy = groundHeightAt(clampedX, clampedZ);
      this.ghostPos.set(clampedX, gy, clampedZ);
      this.ghostPositionedByPointer = true;
      if (this.ghostGroup) {
        this.ghostGroup.position.copy(this.ghostPos);
        this.ghostGroup.rotation.y = this.placementRotY;
        this.syncGhostPlacementTint();
      }
    }
  }

  private onWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing') return;
    e.preventDefault();
    if (this.freeCam.active) {
      this.setFreeCamFov(this.freeCam.fov + e.deltaY * 0.032);
    } else {
      this.camDistance = THREE.MathUtils.clamp(this.camDistance + e.deltaY * 0.005, 2.1, 14.5);
    }
  };

  private handleResize(): void {
    const w = this.mountEl.clientWidth || window.innerWidth;
    const h = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
    if (!this.disposed) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private updateVehiclesAndTransitions(dt: number, rawDt = dt): void {
    if (this.vehicles.size === 0 && !this.vehicleTransition) return;
    const vehDt = Math.min(Math.max(rawDt, dt), 0.14);
    const transDt = Math.min(Math.max(rawDt, dt), 0.25);

    const k = this.controlSettings;
    let driverInput = { throttle: 0, brake: 0, steer: 0 };
    if (this.drivingVehicleId && !this.vehicleTransition?.active && !this.freeCam.active) {
      const fwd = this.heldKeys.has(k.keyForward) || this.heldKeys.has('ArrowUp') ? 1 : 0;
      const rev = this.heldKeys.has(k.keyBackward) || this.heldKeys.has('ArrowDown') ? 1 : 0;
      const left = this.heldKeys.has(k.keyLeft) || this.heldKeys.has('ArrowLeft') ? 1 : 0;
      const right = this.heldKeys.has(k.keyRight) || this.heldKeys.has('ArrowRight') ? 1 : 0;
      driverInput = {
        throttle: Math.max(fwd, this.vehicleTouchInput.throttle),
        brake: Math.max(rev, this.vehicleTouchInput.brake),
        steer: THREE.MathUtils.clamp(left - right + this.vehicleTouchInput.steer, -1, 1),
      };
    }

    const movedVehicleIds = new Set<string>();
    for (const [id, entry] of this.vehicles.entries()) {
      const isDriven = id === this.drivingVehicleId;
      const inp = isDriven ? driverInput : { throttle: 0, brake: 0, steer: 0 };
      const prev = entry.state;
      const next = stepVehiclePhysics(prev, inp, vehDt, this.vipVehicleBoost);
      entry.state = next;

      if (
        Math.abs(next.x - prev.x) > 0.0005 ||
        Math.abs(next.z - prev.z) > 0.0005 ||
        Math.abs(next.rotY - prev.rotY) > 0.0005
      ) {
        movedVehicleIds.add(id);
      }

      // Sync visual chassis, wheels, steering, suspension & lights
      entry.rig.root.position.set(next.x, next.y, next.z);
      entry.rig.root.rotation.y = next.rotY;
      entry.rig.frontLeftSteerPivot.rotation.y = next.steerAngle;
      entry.rig.frontRightSteerPivot.rotation.y = next.steerAngle;
      for (const wMesh of entry.rig.wheelSpinMeshes) {
        wMesh.rotation.x = -next.wheelSpin;
      }

      // Dynamic suspension squat / roll & idle engine vibration
      const idleVib = next.engineState === 'running' ? Math.sin(this.elapsed * 36) * 0.003 : 0;
      const accelPitch = (next.throttle * 0.025 - inp.brake * 0.032) * (next.engineState === 'running' ? 1 : 0);
      const steerRoll = next.steerAngle * Math.min(1, Math.abs(next.speed) / 14) * 0.05;
      entry.rig.chassisBodyGroup.position.y = idleVib;
      entry.rig.chassisBodyGroup.rotation.x = THREE.MathUtils.damp(
        entry.rig.chassisBodyGroup.rotation.x,
        accelPitch,
        8,
        dt,
      );
      entry.rig.chassisBodyGroup.rotation.z = THREE.MathUtils.damp(
        entry.rig.chassisBodyGroup.rotation.z,
        steerRoll,
        8,
        dt,
      );
      entry.rig.brakeLightMat.emissiveIntensity = inp.brake > 0.05 ? 3.2 : 0.7;
      entry.rig.headLightMat.emissiveIntensity = next.engineState === 'off' ? 0.65 : 1.75;
      if (entry.rig.sweeperBrushes && next.engineState === 'running') {
        const brushSpin = this.elapsed * (5.2 + Math.abs(next.speed) * 0.65);
        if (entry.rig.sweeperBrushes[0]) entry.rig.sweeperBrushes[0].rotation.y = brushSpin;
        if (entry.rig.sweeperBrushes[1]) entry.rig.sweeperBrushes[1].rotation.y = -brushSpin;
        if (entry.rig.sweeperBrushes[2]) entry.rig.sweeperBrushes[2].rotation.x = -brushSpin * 0.9;
      }
      if (entry.rig.beaconMats) {
        for (let bi = 0; bi < entry.rig.beaconMats.length; bi++) {
          const pulseB = next.engineState === 'running' ? 0.5 + 0.5 * Math.sin(this.elapsed * 7 + bi * 1.8) : 0;
          entry.rig.beaconMats[bi].emissiveIntensity = next.engineState === 'running' ? 1.0 + pulseB * 2.2 : 0.35;
        }
      }

      // Turbo blow-off valve flutter when lifting off throttle under boost
      if (isDriven) {
        if (this.prevVehicleThrottle > 0.35 && next.throttle < 0.08 && this.prevVehicleTurboSpool > 0.45) {
          this.cb.onVehicleTurboBlowOff?.(this.prevVehicleTurboSpool);
        }
        this.prevVehicleThrottle = next.throttle;
        this.prevVehicleTurboSpool = next.turboSpool;
        this.cb.onVehicleEngineAudioUpdate?.({
          active: next.engineState !== 'off',
          engineState: next.engineState,
          speed: Math.abs(next.speed),
          throttle: next.throttle,
          turboSpool: next.turboSpool,
        });
      }
    }

    // Handle enter / exit cab transition animation
    if (this.vehicleTransition?.active) {
      const tr = this.vehicleTransition;
      const entry = this.vehicles.get(tr.vehicleId);
      const meta = entry ? getVehicleCatalogItem(entry.state.modelId) : undefined;
      if (!entry || !meta) {
        this.vehicleTransition = null;
      } else {
        tr.progress += transDt / tr.duration;
        const p = Math.min(1, tr.progress);
        const smooth = p * p * (3 - 2 * p);
        const targetPos =
          tr.mode === 'entering'
            ? this.getVehicleSeatWorldPos(entry.state, meta)
            : this.getVehicleDoorStepWorldPos(entry.state, meta);
        const targetRotY =
          tr.mode === 'entering' ? entry.state.rotY + Math.PI : entry.state.rotY + Math.PI * 0.5;

        this.playerPos.lerpVectors(tr.startPos, targetPos, smooth);
        this.playerPos.y += Math.sin(smooth * Math.PI) * 0.34;
        let diff = targetRotY - tr.startRotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerRotY = tr.startRotY + diff * smooth;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerRotY;

        if (tr.mode === 'entering' && smooth > 0.55) {
          this.applySeatedDriverPose(entry.state.steerAngle);
        } else {
          updateCharacterAnimation(this.playerRig, dt, 2.8, true, this.elapsed, 0);
        }

        if (p >= 1) {
          this.vehicleTransition = null;
          if (tr.mode === 'entering') {
            this.drivingVehicleId = entry.state.id;
            this.playerPos.copy(targetPos);
            this.playerRotY = entry.state.rotY + Math.PI;
          } else {
            this.drivingVehicleId = null;
            this.playerPos.copy(targetPos);
            this.playerRotY = entry.state.rotY + Math.PI * 0.5;
            this.isGrounded = true;
            this.cb.onVehicleEngineAudioUpdate?.({
              active: false,
              engineState: 'off',
              speed: 0,
              throttle: 0,
              turboSpool: 0,
            });
          }
          this.refreshGizmoTransform();
          this.emitVehicleStateChange(true);
        }
      }
    } else if (this.drivingVehicleId) {
      const entry = this.vehicles.get(this.drivingVehicleId);
      const meta = entry ? getVehicleCatalogItem(entry.state.modelId) : undefined;
      if (entry && meta) {
        const seatPos = this.getVehicleSeatWorldPos(entry.state, meta);
        this.playerPos.copy(seatPos);
        this.playerRotY = entry.state.rotY + Math.PI;
        this.playerRig.root.position.copy(seatPos);
        this.playerRig.root.rotation.y = this.playerRotY;
        this.applySeatedDriverPose(entry.state.steerAngle);
        this.syncBuildZoneState();
        this.cb.onPlayerMoveBroadcast(
          seatPos.x,
          seatPos.y,
          seatPos.z,
          this.playerRotY,
          Math.abs(entry.state.speed),
          true,
        );
      } else {
        this.drivingVehicleId = null;
      }
    }

    // Update any speakers anchored onto moved vehicles + rebuild attached cables
    if (movedVehicleIds.size > 0) {
      let anchoredChanged = false;
      const syncUpdates: Array<{ id: string; x: number; y: number; z: number; rotY: number }> = [];
      for (const [spId, sp] of this.speakerDataMap.entries()) {
        if (!sp.anchoredVehicleId || !movedVehicleIds.has(sp.anchoredVehicleId)) continue;
        const veh = this.vehicles.get(sp.anchoredVehicleId);
        if (!veh) continue;
        const wt = resolveAnchoredSpeakerWorldTransform(sp, veh.state);
        const updatedSp: PlacedSpeaker = { ...sp, x: wt.x, y: wt.y, z: wt.z, rotY: wt.rotY };
        this.speakerDataMap.set(spId, updatedSp);
        const rig = this.speakerRigs.get(spId);
        if (rig) {
          rig.group.position.set(wt.x, wt.y, wt.z);
          rig.group.rotation.y = wt.rotY;
        }
        syncUpdates.push({ id: spId, x: wt.x, y: wt.y, z: wt.z, rotY: wt.rotY });
        anchoredChanged = true;
      }
      if (anchoredChanged) {
        this.rebuildCables();
        this.refreshGizmoTransform();
        this.anchoredSyncCooldown += dt;
        if (this.anchoredSyncCooldown >= 0.35) {
          this.anchoredSyncCooldown = 0;
          this.cb.onSyncAnchoredSpeakers?.(syncUpdates);
        }
      }
    }

    this.emitVehicleStateChange(false);
  }

  private updatePlayerPhysics(dt: number): void {
    // Camera-relative horizontal directions
    this._dirForward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw)).normalize();
    this._dirRight.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw)).normalize();

    this._moveWish.set(0, 0, 0);
    const k = this.controlSettings;
    if (this.heldKeys.has(k.keyForward) || this.heldKeys.has('ArrowUp')) this._moveWish.add(this._dirForward);
    if (this.heldKeys.has(k.keyBackward) || this.heldKeys.has('ArrowDown')) this._moveWish.sub(this._dirForward);
    if (this.heldKeys.has(k.keyRight) || this.heldKeys.has('ArrowRight')) this._moveWish.add(this._dirRight);
    if (this.heldKeys.has(k.keyLeft) || this.heldKeys.has('ArrowLeft')) this._moveWish.sub(this._dirRight);

    // Blend analog mobile virtual joystick input (-Y = forward, +X = right)
    const joyMag = Math.hypot(this.virtualJoyX, this.virtualJoyY);
    if (joyMag > 0.08) {
      this._moveWish.addScaledVector(this._dirForward, -this.virtualJoyY);
      this._moveWish.addScaledVector(this._dirRight, this.virtualJoyX);
    }

    const sprinting =
      this.heldKeys.has(k.keySprint) ||
      this.heldKeys.has('ShiftLeft') ||
      this.heldKeys.has('ShiftRight') ||
      this.shiftHeldFallback ||
      this.virtualSprint ||
      joyMag > 0.92;
    this.syncSprintState(sprinting);
    const maxSpeed = sprinting ? LOCOMOTION_SPEED_CONFIG.sprintMaxSpeed : LOCOMOTION_SPEED_CONFIG.walkMaxSpeed;

    if (this._moveWish.lengthSq() > 0.001) {
      const speedScale = joyMag > 0.08 && this._moveWish.length() < 1 ? Math.min(1, joyMag) : 1;
      this._moveWish.normalize();
      const accel = this.isGrounded ? LOCOMOTION_SPEED_CONFIG.groundAccel : LOCOMOTION_SPEED_CONFIG.airAccel;
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, this._moveWish.x * maxSpeed * speedScale, accel, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, this._moveWish.z * maxSpeed * speedScale, accel, dt);

      // Smooth character yaw turn toward walking direction
      const desiredRot = Math.atan2(this._moveWish.x, this._moveWish.z);
      let diff = desiredRot - this.playerRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerRotY += diff * (1 - Math.exp(-12 * dt));
    } else {
      const friction = this.isGrounded ? 14 : 2.5;
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, friction, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, friction, dt);
    }

    // Coyote time & jump buffer
    if (this.isGrounded) {
      this.coyoteTimer = 0.18;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.jumpBufferTimer > 0 && (this.isGrounded || this.coyoteTimer > 0)) {
      this.playerVel.y = 7.8;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
    }

    // Gravity
    this.playerVel.y -= 20.5 * dt;

    // Integrate & resolve world colliders across expanded open world (Park -> Warehouse -> Tunnel/Bridges -> Far Huge Wat Khok Nao -> Green Market -> Beach)
    const nextX = THREE.MathUtils.clamp(this.playerPos.x + this.playerVel.x * dt, -465, 830);
    const nextZ = THREE.MathUtils.clamp(this.playerPos.z + this.playerVel.z * dt, -470, 265);

    let blockedX = false;
    let blockedZ = false;
    const rad = 0.42;
    for (const c of this.world.colliders) {
      if (nextX + rad > c.minX && nextX - rad < c.maxX && this.playerPos.z + rad > c.minZ && this.playerPos.z - rad < c.maxZ) {
        blockedX = true;
      }
      if (this.playerPos.x + rad > c.minX && this.playerPos.x - rad < c.maxX && nextZ + rad > c.minZ && nextZ - rad < c.maxZ) {
        blockedZ = true;
      }
    }
    if (!blockedX) this.playerPos.x = nextX;
    if (!blockedZ) this.playerPos.z = nextZ;

    this.playerPos.y += this.playerVel.y * dt;
    const terrainY = groundHeightAt(this.playerPos.x, this.playerPos.z);

    if (this.playerPos.y <= terrainY) {
      if (!this.isGrounded && this.playerVel.y < -3.5) {
        this.landingCompression = Math.min(1, Math.abs(this.playerVel.y) / 10);
        this.cb.onFootstep();
      }
      this.playerPos.y = terrainY;
      this.playerVel.y = 0;
      this.isGrounded = true;
    } else {
      this.isGrounded = false;
    }

    this.landingCompression = THREE.MathUtils.damp(this.landingCompression, 0, 12, dt);
    this.syncBuildZoneState();

    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if ((this.placementCatalogId || this.placementSlotData) && this.ghostGroup && horizSpeed > 0.12) {
      this.ghostPositionedByPointer = false;
      this.updateGhostPositionAheadOfPlayer();
    }
    if (this.isGrounded && horizSpeed > 0.65) {
      this.footstepAccum += horizSpeed * dt;
      if (this.footstepAccum > 1.75) {
        this.footstepAccum = 0;
        this.cb.onFootstep();
      }
    }

    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerRotY;
    updateCharacterAnimation(
      this.playerRig,
      dt,
      horizSpeed,
      this.isGrounded,
      this.elapsed,
      this.landingCompression,
      this.playerVel.y,
    );

    this.cb.onPlayerMoveBroadcast(
      this.playerPos.x,
      this.playerPos.y,
      this.playerPos.z,
      this.playerRotY,
      horizSpeed,
      this.isGrounded,
    );
  }

  private updateFreeCam(dt: number): void {
    const k = this.controlSettings;
    let forward = this.freeCamUiInput.forward;
    let right = this.freeCamUiInput.right;
    let up = this.freeCamUiInput.up;

    if (this.heldKeys.has(k.keyForward) || this.heldKeys.has('ArrowUp')) forward += 1;
    if (this.heldKeys.has(k.keyBackward) || this.heldKeys.has('ArrowDown')) forward -= 1;
    if (this.heldKeys.has(k.keyRight) || this.heldKeys.has('ArrowRight')) right += 1;
    if (this.heldKeys.has(k.keyLeft) || this.heldKeys.has('ArrowLeft')) right -= 1;
    if (this.heldKeys.has('Space') || this.heldKeys.has('KeyE')) up += 1;
    if (this.heldKeys.has('KeyC') || this.heldKeys.has('KeyQ')) up -= 1;

    // Virtual mobile joystick also flies Free Cam forward/backward/left/right
    if (Math.hypot(this.virtualJoyX, this.virtualJoyY) > 0.08) {
      forward += -this.virtualJoyY;
      right += this.virtualJoyX;
    }

    let fovDelta = this.freeCamUiInput.zoomRate * 38 * dt;
    if (this.heldKeys.has('Equal') || this.heldKeys.has('NumpadAdd')) fovDelta -= 34 * dt;
    if (this.heldKeys.has('Minus') || this.heldKeys.has('NumpadSubtract')) fovDelta += 34 * dt;

    const yawDelta = this.freeCamUiInput.yawRate * 1.65 * dt;
    const pitchDelta = this.freeCamUiInput.pitchRate * 1.35 * dt;
    const fast =
      this.heldKeys.has(k.keySprint) ||
      this.heldKeys.has('ShiftLeft') ||
      this.heldKeys.has('ShiftRight') ||
      this.shiftHeldFallback ||
      this.virtualSprint;

    if (
      Math.abs(forward) > 0.001 ||
      Math.abs(right) > 0.001 ||
      Math.abs(up) > 0.001 ||
      Math.abs(yawDelta) > 0.0001 ||
      Math.abs(pitchDelta) > 0.0001 ||
      Math.abs(fovDelta) > 0.001
    ) {
      this.freeCam = stepFreeCamMovement(
        this.freeCam,
        {
          forward,
          right,
          up,
          yawDelta,
          pitchDelta,
          fovDelta,
          fast,
        },
        dt,
      );
      this.cb.onFreeCamChange?.({ ...this.freeCam });
    }
    this.applyFreeCamToThreeCamera();
  }

  private updateCamera(dt: number, rawWallDt: number): void {
    if (this.maintenanceCameraActive) {
      // Smoothly move to and freeze at a high-angle aerial overview during server maintenance
      this._camTargetPos.set(
        PUBLIC_PARK_LAYOUT.centerX + 58,
        66,
        PUBLIC_PARK_LAYOUT.centerZ + 62,
      );
      this._camTargetLook.set(PUBLIC_PARK_LAYOUT.centerX, 2, PUBLIC_PARK_LAYOUT.centerZ);
      const damp = 1 - Math.exp(-2.8 * dt);
      this.camCurrentPos.lerp(this._camTargetPos, damp);
      this.camCurrentLook.lerp(this._camTargetLook, damp);
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
      return;
    }

    if (this.phase === 'streaming_world') {
      // High-angle scenic aerial overview sweeping smoothly while map environment waves load in
      this.titleOrbitAngle += dt * 0.24;
      const radius = 152 - this.worldStreamProgress01 * 28;
      const height = 104 - this.worldStreamProgress01 * 18 + Math.sin(this.titleOrbitAngle * 0.8) * 4.5;
      this._camTargetPos.set(
        Math.sin(this.titleOrbitAngle) * radius,
        height,
        -60 + Math.cos(this.titleOrbitAngle) * radius,
      );
      this._camTargetLook.set(0, 4, -65);

      const damp = 1 - Math.exp(-10 * dt);
      this.camCurrentPos.lerp(this._camTargetPos, damp);
      this.camCurrentLook.lerp(this._camTargetLook, damp);
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
      return;
    }

    if (this.phase === 'title') {
      if (this.wardrobePreview.active) {
        const aspect = this.camera.aspect || 1.6;
        const sideShift = aspect >= 1.15 ? 0.56 : 0.08;
        const camDist = aspect >= 1.15 ? 2.85 : 3.3;
        this._camTargetLook.set(this.playerPos.x + sideShift, this.playerPos.y + 1.04, this.playerPos.z);
        this._camTargetPos.set(
          this.playerPos.x + sideShift,
          this.playerPos.y + 1.32,
          this.playerPos.z - camDist,
        );
        const damp = 1 - Math.exp(-8.5 * dt);
        this.camCurrentPos.lerp(this._camTargetPos, damp);
        this.camCurrentLook.lerp(this._camTargetLook, damp);
        this.camera.position.copy(this.camCurrentPos);
        this.camera.lookAt(this.camCurrentLook);
        return;
      }
      // High-angle scenic aerial tour overlooking the Public Park & slowly rotating 3D logo monument
      this.titleOrbitAngle += dt * 0.085;
      const radius = 24;
      this._camTargetPos.set(
        PUBLIC_PARK_LAYOUT.centerX + Math.sin(this.titleOrbitAngle) * radius,
        11.2 + Math.sin(this.titleOrbitAngle * 0.7) * 1.4,
        PUBLIC_PARK_LAYOUT.centerZ + Math.cos(this.titleOrbitAngle) * radius,
      );
      this._camTargetLook.set(PUBLIC_PARK_LAYOUT.centerX, 4.2, PUBLIC_PARK_LAYOUT.centerZ);

      const damp = 1 - Math.exp(-3.5 * dt);
      this.camCurrentPos.lerp(this._camTargetPos, damp);
      this.camCurrentLook.lerp(this._camTargetLook, damp);
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
      return;
    }

    if (this.freeCam.active) {
      this.updateFreeCam(dt);
      return;
    }

    // Smooth 3rd-person damped camera (with crisp wall-clock PLAY fly-in swoop + wider framing when driving!)
    const drivingEntry = this.drivingVehicleId ? this.vehicles.get(this.drivingVehicleId) : undefined;
    const headAnchorY = drivingEntry ? drivingEntry.state.y + 1.45 : this.playerPos.y + 1.55;
    const focusX = drivingEntry ? drivingEntry.state.x : this.playerPos.x;
    const focusZ = drivingEntry ? drivingEntry.state.z : this.playerPos.z;
    const effectiveDist = drivingEntry ? Math.max(this.camDistance + 2.2, 6.8) : this.camDistance;
    const horizDist = Math.cos(this.camPitch) * effectiveDist;
    const vertOffset = Math.sin(this.camPitch) * effectiveDist;

    this._camTargetPos.set(
      focusX + Math.sin(this.camYaw) * horizDist,
      headAnchorY + vertOffset,
      focusZ + Math.cos(this.camYaw) * horizDist,
    );

    // Keep camera inside enclosed buildings when player is inside so back/side walls never occlude clicks or view
    if (isPointInsideWarehouse(focusX, focusZ)) {
      this._camTargetPos.x = THREE.MathUtils.clamp(this._camTargetPos.x, -21.8, 21.8);
      this._camTargetPos.z = Math.max(-36.0, this._camTargetPos.z);
      this._camTargetPos.y = Math.min(10.2, this._camTargetPos.y);
    } else if (isPointInsideVehicleWarehouse(focusX, focusZ)) {
      this._camTargetPos.x = THREE.MathUtils.clamp(
        this._camTargetPos.x,
        VEHICLE_WAREHOUSE_FOOTPRINT.minX + 1.5,
        VEHICLE_WAREHOUSE_FOOTPRINT.maxX - 1.5,
      );
      this._camTargetPos.z = Math.max(VEHICLE_WAREHOUSE_FOOTPRINT.minZ + 1.5, this._camTargetPos.z);
      this._camTargetPos.y = Math.min(VEHICLE_WAREHOUSE_LAYOUT.height - 0.8, this._camTargetPos.y);
    } else if (isPointInsideAudioShop(focusX, focusZ)) {
      this._camTargetPos.x = THREE.MathUtils.clamp(
        this._camTargetPos.x,
        AUDIO_SHOP_LAYOUT.minX + 0.85,
        AUDIO_SHOP_LAYOUT.maxX - 0.85,
      );
      this._camTargetPos.z = Math.max(AUDIO_SHOP_LAYOUT.minZ + 0.85, this._camTargetPos.z);
      this._camTargetPos.y = Math.min(
        AUDIO_SHOP_LAYOUT.floorY + AUDIO_SHOP_LAYOUT.wallHeight - 0.45,
        this._camTargetPos.y,
      );
    } else if (isPointInsideSevenEleven(focusX, focusZ)) {
      const s7HalfW = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenW / 2;
      const s7HalfD = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenD / 2;
      this._camTargetPos.x = THREE.MathUtils.clamp(
        this._camTargetPos.x,
        COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX - s7HalfW + 0.65,
        COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX + s7HalfW - 0.65,
      );
      this._camTargetPos.z = THREE.MathUtils.clamp(
        this._camTargetPos.z,
        COMMERCIAL_DISTRICT_LAYOUT.sevenElevenZ - s7HalfD + 0.65,
        COMMERCIAL_DISTRICT_LAYOUT.sevenElevenZ + s7HalfD + 1.8,
      );
      this._camTargetPos.y = Math.min(
        COMMERCIAL_DISTRICT_LAYOUT.sevenElevenFloorY + 4.1,
        this._camTargetPos.y,
      );
    } else if (isPointInsideRestaurantHall(focusX, focusZ)) {
      this._camTargetPos.x = THREE.MathUtils.clamp(
        this._camTargetPos.x,
        MADE_TO_ORDER_RESTAURANT_LAYOUT.minX + 0.75,
        MADE_TO_ORDER_RESTAURANT_LAYOUT.maxX - 0.75,
      );
      this._camTargetPos.z = Math.min(MADE_TO_ORDER_RESTAURANT_LAYOUT.maxZ - 0.75, this._camTargetPos.z);
      this._camTargetPos.y = Math.min(
        MADE_TO_ORDER_RESTAURANT_LAYOUT.floorY + MADE_TO_ORDER_RESTAURANT_LAYOUT.wallHeight - 0.45,
        this._camTargetPos.y,
      );
    }

    const camGround = groundHeightAt(this._camTargetPos.x, this._camTargetPos.z) + 0.55;
    if (this._camTargetPos.y < camGround) {
      this._camTargetPos.y = camGround;
    }

    this._camTargetLook.set(focusX, headAnchorY, focusZ);

    if (this.flyInElapsed < this.flyInDuration) {
      this.flyInElapsed = Math.min(this.flyInDuration, this.flyInElapsed + Math.min(rawWallDt, 0.25));
      const t = this.flyInElapsed / this.flyInDuration;
      const ease = 1 - Math.pow(1 - t, 3);
      this.camCurrentPos.lerpVectors(this.flyInStartPos, this._camTargetPos, ease);
      this.camCurrentLook.lerpVectors(this.flyInStartLook, this._camTargetLook, ease);
    } else {
      this.camCurrentPos.lerp(this._camTargetPos, 1 - Math.exp(-12.5 * dt));
      this.camCurrentLook.lerp(this._camTargetLook, 1 - Math.exp(-14.5 * dt));
    }

    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
  }

  private updateDistanceCulling(): void {
    const isAerialOrFreeCam =
      this.phase === 'title' ||
      this.phase === 'streaming_world' ||
      this.phase === 'flying_in' ||
      this.freeCam.active;
    const cullDistances = computeEnvironmentCullDistances({
      isMobileDevice: this.isMobileDevice,
      graphicsSettings: this.graphicsSettings,
      isAerialOrFreeCam,
    });
    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    const cx = this.camera.position.x;
    const cz = this.camera.position.z;

    this.world.updateEnvironmentCulling(px, pz, cx, cz, cullDistances);

    for (const [id, rig] of this.speakerRigs.entries()) {
      const sp = this.speakerDataMap.get(id);
      const anchorVehId = sp?.anchoredVehicleId;
      const forceVisible =
        id === this.selectedSpeakerId ||
        id === this.connectSourceId ||
        (Boolean(anchorVehId) &&
          (anchorVehId === this.drivingVehicleId ||
            anchorVehId === this.vehicleTransition?.vehicleId));
      const objX = rig.group.position.x;
      const objZ = rig.group.position.z;
      rig.group.visible = evaluateDistanceCullVisibility({
        objX,
        objZ,
        radius: 6,
        playerX: px,
        playerZ: pz,
        camX: cx,
        camZ: cz,
        maxDistance: cullDistances.prop,
        currentlyVisible: rig.group.visible,
        forceVisible,
      });
    }

    for (let i = 0; i < this.cablesData.length; i++) {
      const cab = this.cablesData[i];
      const mesh = this.cableMeshes.get(cab.id);
      if (!mesh) continue;
      const rigA = this.speakerRigs.get(cab.fromId);
      const rigB = this.speakerRigs.get(cab.toId);
      mesh.visible = Boolean(rigA?.group.visible) || Boolean(rigB?.group.visible);
    }

    for (const [id, entry] of this.vehicles.entries()) {
      const forceVisible =
        id === this.drivingVehicleId || id === this.vehicleTransition?.vehicleId;
      entry.rig.root.visible = evaluateDistanceCullVisibility({
        objX: entry.state.x,
        objZ: entry.state.z,
        radius: 5.5,
        playerX: px,
        playerZ: pz,
        camX: cx,
        camZ: cz,
        maxDistance: cullDistances.prop,
        currentlyVisible: entry.rig.root.visible,
        forceVisible,
      });
    }
  }

  private updateAudioVisuals(dt: number, visualDt = dt): void {
    // Update distant Audio Equipment Shop radio proximity fade ("Café Mellow")
    const shopPresence = computeAudioShopPresence(this.playerPos.x, this.playerPos.z);
    this.lastAudioShopInside = shopPresence.inside;
    this.lastAudioShopGain = shopPresence.proximityGain;
    this.cb.onAudioShopPresence?.(
      shopPresence.inside,
      shopPresence.proximityGain,
      shopPresence.bgmDuckFactor,
    );

    // Update 7-Eleven infrared door sensor, motorized sliding doors & welcome chime
    const nowMs = this.elapsed * 1000;
    const sevenSnap = evaluateSevenElevenDoorSensor(
      this.playerPos.x,
      this.playerPos.z,
      this.lastSevenNearSensor,
      nowMs,
      this.lastSevenChimeMs,
    );
    this.world.setSevenElevenDoorTarget(sevenSnap.doorOpenTarget);
    const doorOpenNow = sevenSnap.doorOpenTarget > 0.5;
    if (doorOpenNow !== this.lastSevenDoorOpen) {
      this.lastSevenDoorOpen = doorOpenNow;
      this.cb.onSevenElevenSensor?.(doorOpenNow ? 'door_open' : 'door_close');
    }
    if (sevenSnap.shouldTriggerChime) {
      this.lastSevenChimeMs = nowMs;
      this.sevenChimeTriggers += 1;
      this.cb.onSevenElevenSensor?.('chime');
    }
    this.lastSevenNearSensor = sevenSnap.nearSensor;
    this.lastSevenInside = sevenSnap.inside;

    const sevenAcSnap = computeSevenElevenAcPresence(this.playerPos.x, this.playerPos.z);
    this.lastSevenAcGain = sevenAcSnap.acGain;
    this.cb.onSevenElevenAcPresence?.(sevenAcSnap.acGain);

    // Compute directional 3D speaker dispersion overall AND separately per speaker owner (self vs remote friends)
    const speakersList = Array.from(this.speakerDataMap.values());
    const listenerPos = { x: this.playerPos.x, z: this.playerPos.z };
    const localSpeakers = this.selfId
      ? speakersList.filter((s) => s.ownerId === this.selfId || s.ownerId === 'local')
      : speakersList;
    const localCables = this.selfId
      ? this.cablesData.filter((c) => {
          const sp = this.speakerDataMap.get(c.fromId);
          return !sp || sp.ownerId === this.selfId || sp.ownerId === 'local';
        })
      : this.cablesData;

    this.rigPowerAmp = computeRigPowerAmplification(
      localSpeakers.length > 0 ? localSpeakers : speakersList,
      localCables.length > 0 ? localCables : this.cablesData,
      this.speakerDbConfig,
    );

    const dirSnap = computeDirectionalSpeakerAudio(listenerPos, speakersList);
    const localAudioDir =
      localSpeakers.length > 0 ? computeDirectionalSpeakerAudio(listenerPos, localSpeakers) : dirSnap;

    // Group remote speakers by ownerId so friends' tracks + Bass/Mid/Treble EQ play spatially at their rigs
    const remoteByOwner = new Map<string, PlacedSpeaker[]>();
    for (const sp of speakersList) {
      if (!sp.ownerId || sp.ownerId === 'local' || (this.selfId && sp.ownerId === this.selfId)) continue;
      let arr = remoteByOwner.get(sp.ownerId);
      if (!arr) {
        arr = [];
        remoteByOwner.set(sp.ownerId, arr);
      }
      arr.push(sp);
    }

    const remoteSnapshots: Record<string, { dir: DirectionalAudioSnapshot; amp: RigPowerAmplification }> = {};
    const remoteMeters = new Map<string, AudioMeterSnapshot>();
    for (const [ownerId, ownerSpeakers] of remoteByOwner.entries()) {
      const ownedIds = new Set(ownerSpeakers.map((s) => s.id));
      const ownerCables = this.cablesData.filter(
        (c) => ownedIds.has(c.fromId) || ownedIds.has(c.toId) || c.ownerId === ownerId,
      );
      remoteSnapshots[ownerId] = {
        dir: computeDirectionalSpeakerAudio(listenerPos, ownerSpeakers),
        amp: computeRigPowerAmplification(ownerSpeakers, ownerCables),
      };
      if (this.cb.getRemoteAudioMeter) {
        remoteMeters.set(ownerId, this.cb.getRemoteAudioMeter(ownerId));
      }
    }
    this.cb.onRemoteAudioUpdate?.(remoteSnapshots);

    this.lastDirectionalAudio = dirSnap;
    this.cb.onAudioDistance(dirSnap, localAudioDir);
    const meter = this.cb.getAudioMeter();

    const natureGain = this.maintenanceCameraActive
      ? 0.62
      : computeNatureAmbienceGain({
          inGameplay: this.phase === 'playing' || this.phase === 'flying_in' || this.phase === 'streaming_world',
          muted: false,
          sevenAcGain: this.lastSevenAcGain,
          audioShopGain: this.lastAudioShopGain,
          rigPlaying: dirSnap.hasSpeakers && meter.peak > 0.015,
          rigSpatialGain: dirSnap.gain,
        });
    this.lastNatureGain = natureGain;
    this.cb.onNatureAmbience?.(natureGain);

    // Village Chicken zone-fading ambience (ไก่ในหมู่บ้าน: เข้าโซนจางขึ้น ออกจากโซนจางลง)
    const chickenGain = computeChickenAmbienceGain({
      x: this.playerPos.x,
      z: this.playerPos.z,
      inGameplay: this.phase === 'playing' || this.phase === 'flying_in',
      muted: false,
    });
    this.lastChickenGain = chickenGain;
    this.cb.onChickenAmbience?.(chickenGain);

    // UGY25KS Diesel Generator & Power Amp cooling fan spatial ambience audio
    const generatorPositions: Array<{ x: number; z: number }> = [];
    const ampFanPositions: Array<{ x: number; z: number }> = [];
    for (const sp of speakersList) {
      if (sp.catalogId === 'deco_ugy25ks_generator') {
        generatorPositions.push({ x: sp.x, z: sp.z });
      }
      if (getCatalogItem(sp.catalogId)?.category === 'amp') {
        ampFanPositions.push({ x: sp.x, z: sp.z });
      }
    }
    const generatorGain = computeGeneratorSpatialGain({
      listenerX: this.playerPos.x,
      listenerZ: this.playerPos.z,
      generators: generatorPositions,
      inGameplay: this.phase === 'playing' || this.phase === 'flying_in',
      muted: false,
    });
    this.lastGeneratorGain = generatorGain;
    this.cb.onGeneratorPresence?.(generatorGain);

    const ampFanGain = computeAmpFanSpatialGain({
      listenerX: listenerPos.x,
      listenerZ: listenerPos.z,
      amps: ampFanPositions,
      inGameplay: this.phase === 'playing' || this.phase === 'flying_in',
      muted: false,
    });
    this.lastAmpFanGain = ampFanGain;
    this.cb.onAmpFanPresence?.(ampFanGain);

    // Autonomous Municipal Snow-Sweeping Truck spatial diesel & rotary brush audio
    const sweeperPos = this.world.getSnowSweeperPosition();
    this.lastSweeperPosSnap = sweeperPos;
    const sweeperDist = Math.hypot(sweeperPos.x - listenerPos.x, sweeperPos.z - listenerPos.z);
    const inGameplayAudio = this.phase === 'playing' || this.phase === 'flying_in';
    const sweeperGain =
      inGameplayAudio && sweeperPos.active && sweeperDist < 58
        ? Math.pow(Math.max(0, 1 - sweeperDist / 58), 1.65)
        : 0;
    this.cb.onSnowSweeperAudio?.(sweeperGain, sweeperPos.speed);

    // 1) Fictional World Time (controls sky, sun/stars, streetlights — decoupled from PA anthem real Thailand time)
    if (this.phase !== 'paused') {
      this.worldTimeMinutes = stepFictionalWorldTime(
        this.worldTimeMinutes,
        this.worldTimeMode,
        dt,
        this.manualWorldTimeMinutes,
      );
    }
    const worldFormatted = this.formatMinutesHhMm(this.worldTimeMinutes);

    // 2) Real Thailand Time (Asia/Bangkok, UTC+7) strictly triggers Village PA Tower Thai National Anthem (08:00 & 18:00)
    if (!this.customTimeOverride) {
      this.gameTimeMinutes = getThailandTimeInfo().minutesOfDay;
    } else if (this.phase === 'playing') {
      this.gameTimeMinutes = (this.gameTimeMinutes + dt / 60) % 1440;
    }
    if (this.phase === 'playing' && this.manualAnthemTimerSec > 0) {
      this.manualAnthemTimerSec = Math.max(0, this.manualAnthemTimerSec - dt);
    }
    const paBroadcast = evaluatePaTowerBroadcast({
      timeOfDayMinutes: this.gameTimeMinutes,
      listenerX: this.playerPos.x,
      listenerZ: this.playerPos.z,
      manualOverrideActive: this.manualAnthemTimerSec > 0,
      muted: this.lastQuietZoneStatus.inQuietZone,
    });
    this.world.updatePaBroadcastVisuals(paBroadcast.shouldPlay, this.elapsed);
    const nowRealMs = performance.now();
    if (
      paBroadcast.shouldPlay !== this.lastAnthemBroadcasting ||
      paBroadcast.formattedTime !== this.lastFormattedTime ||
      worldFormatted !== this.lastWorldFormattedTime ||
      nowRealMs - this.lastAnthemEmitMs > 180
    ) {
      this.lastAnthemBroadcasting = paBroadcast.shouldPlay;
      this.lastFormattedTime = paBroadcast.formattedTime;
      this.lastWorldFormattedTime = worldFormatted;
      this.lastAnthemEmitMs = nowRealMs;
      this.cb.onTimeClocksUpdate?.({
        worldTimeFormatted: worldFormatted,
        thaiTimeFormatted: paBroadcast.formattedTime,
      });
      this.cb.onPaAnthemUpdate?.({
        shouldPlay: paBroadcast.shouldPlay,
        scheduledSlot: paBroadcast.scheduledSlot,
        spatialGain: paBroadcast.spatialGain,
        echoWetMix: paBroadcast.echoWetMix,
        lowpassHz: paBroadcast.lowpassHz,
        formattedTime: paBroadcast.formattedTime,
        distance: paBroadcast.distance,
        elapsedBroadcastSec: paBroadcast.elapsedBroadcastSec,
      });
    } else if (paBroadcast.shouldPlay) {
      this.cb.onPaAnthemUpdate?.({
        shouldPlay: paBroadcast.shouldPlay,
        scheduledSlot: paBroadcast.scheduledSlot,
        spatialGain: paBroadcast.spatialGain,
        echoWetMix: paBroadcast.echoWetMix,
        lowpassHz: paBroadcast.lowpassHz,
        formattedTime: paBroadcast.formattedTime,
        distance: paBroadcast.distance,
        elapsedBroadcastSec: paBroadcast.elapsedBroadcastSec,
      });
    }

    // All placed speakers react immediately to their owner's live music (local or remote player's rig)!
    let totalLitLeds = 0;
    let maxGeneratorSmoke = 0;
    for (const [id, rig] of this.speakerRigs.entries()) {
      if (!rig.group.visible) continue;
      const sp = this.speakerDataMap.get(id);
      const isRemoteOwner = Boolean(
        sp && sp.ownerId && sp.ownerId !== 'local' && (!this.selfId || sp.ownerId !== this.selfId),
      );
      const rigMeter = (isRemoteOwner && sp ? remoteMeters.get(sp.ownerId) : undefined) ?? meter;
      const rigAmp = (isRemoteOwner && sp ? remoteSnapshots[sp.ownerId]?.amp : undefined) ?? this.rigPowerAmp;
      const isActive = true;
      const isCabled = this.poweredIds.has(id);
      const rigBassBoost = isRemoteOwner ? false : this.bassBoostActive;

      // Animate speaker cones & amp LED meters proportionally to live audio FFT
      const hasPlacedAmps = (rigAmp.placedAmpCount ?? rigAmp.ampCount) > 0;
      const manualBands = isRemoteOwner ? undefined : this.mixerBandConfig.manualOpenBands;
      const lowBandPowered =
        (isRemoteOwner || this.mixerBandConfig.lowGain > -11.9) &&
        (!hasPlacedAmps || rigAmp.ampTotals.Low > 0 || Boolean(manualBands?.low));
      const midBandPowered =
        (isRemoteOwner || this.mixerBandConfig.midGain > -11.9) &&
        (!hasPlacedAmps || rigAmp.ampTotals.Mid > 0 || Boolean(manualBands?.mid));
      const hornHighPowered =
        (isRemoteOwner || this.mixerBandConfig.trebleGain > -11.9) &&
        (!hasPlacedAmps || rigAmp.ampTotals.Horn > 0 || rigAmp.ampTotals.High > 0 || Boolean(manualBands?.high));

      const spBands = sp?.ampBands && sp.ampBands.length > 0 ? sp.ampBands : null;
      const bandPowered = spBands
        ? spBands.some((b) =>
            b === 'low'
              ? lowBandPowered
              : b === 'mid'
                ? midBandPowered
                : b === 'horn' || b === 'high'
                  ? hornHighPowered
                  : b === 'mid_high'
                    ? midBandPowered || hornHighPowered
                    : lowBandPowered || midBandPowered || hornHighPowered,
          )
        : rig.category === 'sub'
          ? lowBandPowered
          : rig.category === 'mid'
            ? midBandPowered || (rigAmp.ampTotals.Horn > 0 && hornHighPowered)
            : rig.category === 'high'
              ? hornHighPowered
              : rig.category === 'full_range'
                ? lowBandPowered || midBandPowered || hornHighPowered
                : rigAmp.ampCount > 0 || Boolean(manualBands?.low || manualBands?.mid || manualBands?.high);

      const activeEnergyForCustomBands = spBands
        ? spBands.reduce((maxE, b) => {
            if (b === 'low') return Math.max(maxE, lowBandPowered ? rigMeter.sub : 0);
            if (b === 'mid') return Math.max(maxE, midBandPowered ? rigMeter.mid : 0);
            if (b === 'horn' || b === 'high') return Math.max(maxE, hornHighPowered ? rigMeter.high : 0);
            if (b === 'mid_high') return Math.max(maxE, midBandPowered ? rigMeter.mid : 0, hornHighPowered ? rigMeter.high : 0);
            return Math.max(maxE, rigMeter.peak);
          }, 0)
        : rig.category === 'sub'
          ? rigMeter.sub
          : rig.category === 'mid'
            ? rigMeter.mid
            : rig.category === 'high'
              ? rigMeter.high
              : rig.category === 'full_range'
                ? Math.max(rigMeter.sub, rigMeter.mid, rigMeter.high)
                : rigMeter.peak;

      const energy = !isActive || !bandPowered ? 0 : activeEnergyForCustomBands;

      const ampPunchFactor =
        rig.category === 'sub' || rig.category === 'full_range'
          ? 0.75 + Math.min(1.65, (rigAmp.bassPunchBoost || 1) * 0.34)
          : 1.0;
      for (const cone of rig.cones) {
        const pulse = 1 + Math.min(0.28, energy * (rig.category === 'sub' ? 0.095 : rig.category === 'full_range' ? 0.075 : 0.045) * ampPunchFactor);
        cone.scale.set(pulse, pulse, 1 + Math.min(0.45, energy * 0.18 * ampPunchFactor));
      }

      const drumBassDetected =
        !rigMeter.vocalOnly &&
        ((rigMeter.kick ?? 0) > 0.03 ||
          (rigMeter.drum ?? 0) > 0.04 ||
          rigMeter.sub > 0.035 ||
          Boolean(rigMeter.kickHit || rigMeter.drumHit));

      const ampUnit = rigAmp.ampUnits?.[id];
      const ampIsAssigned = rig.category !== 'amp' || Boolean(ampUnit?.isAssigned && ampUnit.bands.length > 0);
      const channelsVu =
        rig.category === 'amp' && ampUnit
          ? computeAmpUnitChannelsVu(ampUnit, rigMeter, rigBassBoost, rigAmp.ampStackDistortion ?? 0)
          : undefined;

      if (rig.category === 'amp' && !ampIsAssigned) {
        this.ampVuSmooth.set(id, { left: 0, right: 0 });
        this.ampPeakHold.set(id, {
          left: createVuPeakHoldState(),
          right: createVuPeakHoldState(),
        });
        const prev4ChSmooth = this.ampFourChVuSmooth.get(id);
        if (prev4ChSmooth) {
          prev4ChSmooth[0] = 0;
          prev4ChSmooth[1] = 0;
          prev4ChSmooth[2] = 0;
          prev4ChSmooth[3] = 0;
        }
        const prev4ChPeak = this.ampFourChPeakHold.get(id);
        if (prev4ChPeak) {
          for (let c = 0; c < 4; c++) {
            prev4ChPeak[c].peakLevel = 0;
            prev4ChPeak[c].holdTimer = 0;
          }
        }
        const turnOffMaterials = (mats?: THREE.MeshStandardMaterial[]) => {
          if (!mats) return;
          for (let i = 0; i < mats.length; i++) {
            const mat = mats[i];
            mat.color.setHex(0x090d14);
            mat.emissive.setHex(0x020408);
            mat.emissiveIntensity = 0;
          }
        };
        turnOffMaterials(rig.ampLeftLedMaterials);
        turnOffMaterials(rig.ampRightLedMaterials);
        if (rig.ampFourChannelLedMaterials) {
          for (let c = 0; c < 4; c++) {
            turnOffMaterials(rig.ampFourChannelLedMaterials[c]);
          }
        }
        turnOffMaterials(rig.ledMaterials);
        turnOffMaterials(rig.ampAccentLedMaterials);
        turnOffMaterials(rig.singleBeatLedMaterials);
      } else if (
        rig.category === 'amp' &&
        ampUnit &&
        rig.ampFourChannelLedMaterials &&
        rig.ampFourChannelLedMaterials.length === 4
      ) {
        const fourCh = computeTeamAudio4ChLedState(ampUnit, rigMeter, rigBassBoost, rigAmp.ampStackDistortion);
        let smoothArr = this.ampFourChVuSmooth.get(id);
        if (!smoothArr) {
          smoothArr = [0, 0, 0, 0];
          this.ampFourChVuSmooth.set(id, smoothArr);
        }
        let peakArr = this.ampFourChPeakHold.get(id);
        if (!peakArr) {
          peakArr = [
            createVuPeakHoldState(),
            createVuPeakHoldState(),
            createVuPeakHoldState(),
            createVuPeakHoldState(),
          ];
          this.ampFourChPeakHold.set(id, peakArr);
        }
        for (let c = 0; c < 4; c++) {
          const targetVu = fourCh.channels[c].vuLevel;
          const isClip = fourCh.channels[c].clip;
          const prevVal = smoothArr[c];
          const followRate = targetVu >= prevVal ? 26 : 11;
          const follow = Math.min(1, visualDt * followRate);
          const rawSmoothed = prevVal + (targetVu - prevVal) * follow;
          const smoothed = rawSmoothed < 0.008 && targetVu <= 0.005 ? 0 : rawSmoothed;
          smoothArr[c] = smoothed;

          const colMats = rig.ampFourChannelLedMaterials[c];
          const total = colMats.length;
          const nextPeak = stepVuPeakHold(peakArr[c], smoothed, visualDt, total);
          peakArr[c] = nextPeak;

          const barState = computeVuBarWithPeakHold(smoothed, nextPeak.peakLevel, total, isClip);
          for (let i = 0; i < total; i++) {
            const mat = colMats[i];
            const baseHex = typeof mat.userData.baseHex === 'number' ? mat.userData.baseHex : mat.emissive.getHex();
            const isPeakDot = i === barState.peakIndex;
            const isMainLit = i < barState.litCount && i !== barState.gapIndex;
            const isClipPeak = isClip && i >= total - 1;
            if (isPeakDot) {
              const peakHex = i >= total - 2 || isClip ? CLASSIC_VU_RED_HEX : baseHex;
              this._tmpLightColor.setHex(peakHex);
              mat.color.copy(this._tmpLightColor);
              mat.emissive.setHex(peakHex);
              mat.emissiveIntensity = 3.4;
              totalLitLeds += 1;
            } else if (isMainLit || isClipPeak) {
              const intensity = isClipPeak ? 2.9 : 1.55 + Math.min(1.15, smoothed * 1.15);
              this._tmpLightColor.setHex(isClipPeak ? CLASSIC_VU_RED_HEX : baseHex);
              mat.color.copy(this._tmpLightColor);
              mat.emissive.setHex(isClipPeak ? CLASSIC_VU_RED_HEX : baseHex);
              mat.emissiveIntensity = intensity;
              totalLitLeds += 1;
            } else {
              mat.color.setHex(0x090d14);
              mat.emissive.setHex(0x020408);
              mat.emissiveIntensity = 0;
            }
          }
        }
        this.ampVuSmooth.set(id, {
          left: Math.max(smoothArr[0], smoothArr[1]),
          right: Math.max(smoothArr[2], smoothArr[3]),
        });
      } else if (
        rig.category === 'amp' &&
        ampUnit &&
        channelsVu &&
        rig.ampLeftLedMaterials &&
        rig.ampRightLedMaterials &&
        rig.ampLeftLedMaterials.length > 0 &&
        rig.ampRightLedMaterials.length > 0
      ) {
        const useSingleDotPeak = supportsSingleDotPeakAmp(ampUnit.catalogId);
        const usePeakHold = !useSingleDotPeak && supportsVuPeakHold(ampUnit.catalogId);
        const prevVu = this.ampVuSmooth.get(id) ?? { left: 0, right: 0 };
        const attackRate = useSingleDotPeak ? 30 : usePeakHold ? 24 : 16;
        const releaseRate = useSingleDotPeak ? 12 : usePeakHold ? 11 : 9;
        const leftFollow = Math.min(1, visualDt * (channelsVu.left.vuLevel >= prevVu.left ? attackRate : releaseRate));
        const rightFollow = Math.min(1, visualDt * (channelsVu.right.vuLevel >= prevVu.right ? attackRate : releaseRate));
        const rawLeftSmoothed = prevVu.left + (channelsVu.left.vuLevel - prevVu.left) * leftFollow;
        const rawRightSmoothed = prevVu.right + (channelsVu.right.vuLevel - prevVu.right) * rightFollow;
        const leftSmoothed = rawLeftSmoothed < 0.008 && channelsVu.left.vuLevel <= 0.005 ? 0 : rawLeftSmoothed;
        const rightSmoothed = rawRightSmoothed < 0.008 && channelsVu.right.vuLevel <= 0.005 ? 0 : rawRightSmoothed;
        this.ampVuSmooth.set(id, { left: leftSmoothed, right: rightSmoothed });

        let nextPeakHold: VuPeakHoldRigState | undefined;
        if (useSingleDotPeak) {
          const prevPeak = this.ampPeakHold.get(id) ?? {
            left: createVuPeakHoldState(),
            right: createVuPeakHoldState(),
          };
          nextPeakHold = {
            left: stepSingleDotPeakIndicator(prevPeak.left, channelsVu.left.vuLevel, visualDt),
            right: stepSingleDotPeakIndicator(prevPeak.right, channelsVu.right.vuLevel, visualDt),
          };
          this.ampPeakHold.set(id, nextPeakHold);
        } else if (usePeakHold) {
          const prevPeak = this.ampPeakHold.get(id) ?? {
            left: createVuPeakHoldState(),
            right: createVuPeakHoldState(),
          };
          nextPeakHold = {
            left: stepVuPeakHold(prevPeak.left, leftSmoothed, visualDt, rig.ampLeftLedMaterials.length),
            right: stepVuPeakHold(prevPeak.right, rightSmoothed, visualDt, rig.ampRightLedMaterials.length),
          };
          this.ampPeakHold.set(id, nextPeakHold);
        }

        const applyVuBar = (
          mats: THREE.MeshStandardMaterial[],
          vuVal: number,
          isClip: boolean,
          peakLevel?: number,
        ) => {
          const total = mats.length;
          if (useSingleDotPeak && typeof peakLevel === 'number') {
            const dotIdx = isClip ? total - 1 : computeSingleDotPeakLedIndex(peakLevel, total);
            for (let i = 0; i < total; i++) {
              const mat = mats[i];
              const baseHex = typeof mat.userData.baseHex === 'number' ? mat.userData.baseHex : mat.emissive.getHex();
              if (i === dotIdx) {
                const dotHex = isClip || i >= total - 3 ? CLASSIC_VU_RED_HEX : baseHex;
                this._tmpLightColor.setHex(dotHex);
                mat.color.copy(this._tmpLightColor);
                mat.emissive.setHex(dotHex);
                mat.emissiveIntensity = 3.5;
                totalLitLeds += 1;
              } else {
                mat.color.setHex(0x090d14);
                mat.emissive.setHex(0x020408);
                mat.emissiveIntensity = 0;
              }
            }
            return;
          }

          if (usePeakHold && typeof peakLevel === 'number') {
            const barState = computeVuBarWithPeakHold(vuVal, peakLevel, total, isClip);
            for (let i = 0; i < total; i++) {
              const mat = mats[i];
              const baseHex = typeof mat.userData.baseHex === 'number' ? mat.userData.baseHex : mat.emissive.getHex();
              const isPeakDot = i === barState.peakIndex;
              const isMainLit = i < barState.litCount && i !== barState.gapIndex;
              const isClipPeak = isClip && i >= total - 1;
              if (isPeakDot) {
                const peakHex = i >= total - 2 || isClip ? CLASSIC_VU_RED_HEX : baseHex;
                this._tmpLightColor.setHex(peakHex);
                mat.color.copy(this._tmpLightColor);
                mat.emissive.setHex(peakHex);
                mat.emissiveIntensity = 3.4;
                totalLitLeds += 1;
              } else if (isMainLit || isClipPeak) {
                const intensity = isClipPeak ? 2.9 : 1.5 + Math.min(1.1, vuVal * 1.15);
                this._tmpLightColor.setHex(isClipPeak ? CLASSIC_VU_RED_HEX : baseHex);
                mat.color.copy(this._tmpLightColor);
                mat.emissive.setHex(isClipPeak ? CLASSIC_VU_RED_HEX : baseHex);
                mat.emissiveIntensity = intensity;
                totalLitLeds += 1;
              } else {
                mat.color.setHex(0x090d14);
                mat.emissive.setHex(0x020408);
                mat.emissiveIntensity = 0;
              }
            }
            return;
          }

          const litThreshold = vuVal * total;
          for (let i = 0; i < total; i++) {
            const mat = mats[i];
            const baseHex = typeof mat.userData.baseHex === 'number' ? mat.userData.baseHex : mat.emissive.getHex();
            const isClipPeak = isClip && i >= total - 1;
            const isLit = i + 0.35 <= litThreshold || isClipPeak || (vuVal >= 0.04 && i === 0);
            if (isLit) {
              const intensity = isClipPeak ? 2.9 : 1.55 + Math.min(1.1, vuVal * 1.15);
              this._tmpLightColor.setHex(isClipPeak ? 0xff1133 : baseHex);
              mat.color.copy(this._tmpLightColor);
              mat.emissive.setHex(isClipPeak ? 0xff1133 : baseHex);
              mat.emissiveIntensity = intensity;
              totalLitLeds += 1;
            } else {
              mat.color.setHex(0x090d14);
              mat.emissive.setHex(0x020408);
              mat.emissiveIntensity = 0;
            }
          }
        };

        applyVuBar(rig.ampLeftLedMaterials, leftSmoothed, channelsVu.left.clip, nextPeakHold?.left.peakLevel);
        applyVuBar(rig.ampRightLedMaterials, rightSmoothed, channelsVu.right.clip, nextPeakHold?.right.peakLevel);
      } else if (rig.ledMaterials.length > 0) {
        if (rig.category === 'amp' && channelsVu) {
          const total = rig.ledMaterials.length;
          const barVu = Math.max(channelsVu.left.vuLevel, channelsVu.right.vuLevel);
          const barClip = channelsVu.left.clip || channelsVu.right.clip;
          const litThreshold = barVu * total;
          for (let i = 0; i < total; i++) {
            const mat = rig.ledMaterials[i];
            const baseHex = typeof mat.userData.baseHex === 'number' ? mat.userData.baseHex : mat.emissive.getHex();
            const isClipPeak = barClip && i >= total - 1;
            const isLit = i + 0.35 <= litThreshold || isClipPeak || (barVu >= 0.04 && i === 0);
            if (isLit) {
              const intensity = isClipPeak ? 2.9 : 1.55 + Math.min(1.1, barVu * 1.15);
              this._tmpLightColor.setHex(isClipPeak ? 0xff1133 : baseHex);
              mat.color.copy(this._tmpLightColor);
              mat.emissive.setHex(isClipPeak ? 0xff1133 : baseHex);
              mat.emissiveIntensity = intensity;
              totalLitLeds += 1;
            } else {
              mat.color.setHex(0x090d14);
              mat.emissive.setHex(0x020408);
              mat.emissiveIntensity = 0;
            }
          }
        } else {
          const ledLevels = computeAmpKickLedIntensities(
            rigMeter,
            rig.ledMaterials.length,
            isCabled || drumBassDetected,
            Math.max(0.75, rigAmp.bassPunchBoost),
            rigBassBoost,
          );
          for (let i = 0; i < rig.ledMaterials.length; i++) {
            const mat = rig.ledMaterials[i];
            const level = ledLevels[i] ?? 0.02;
            const baseHex = typeof mat.userData.baseHex === 'number' ? mat.userData.baseHex : mat.emissive.getHex();
            if (level > 0.16) {
              const brightFrac = Math.min(1, 0.42 + (level - 0.16) * 0.28);
              this._tmpLightColor.setHex(baseHex).multiplyScalar(brightFrac);
              mat.color.copy(this._tmpLightColor);
              mat.emissive.setHex(baseHex);
              mat.emissiveIntensity = level;
              totalLitLeds += 1;
            } else {
              mat.color.setHex(0x090d14);
              mat.emissive.setHex(0x020408);
              mat.emissiveIntensity = 0;
            }
          }
        }
      }

      if (rig.ampAccentLedMaterials && rig.ampAccentLedMaterials.length > 0 && ampIsAssigned) {
        const vuAccent = channelsVu ? Math.max(channelsVu.left.vuLevel, channelsVu.right.vuLevel) : 0;
        const kickVal = Math.max(rigMeter.kick ?? 0, rigMeter.drum ?? 0);
        const subEnergy = rigMeter.sub ?? 0;
        const bandHasSignal =
          rig.category === 'amp' && channelsVu
            ? vuAccent > 0.025
            : vuAccent > 0.04 || drumBassDetected;
        const playingNow = (isCabled || drumBassDetected) && bandHasSignal;
        const accentPulse = playingNow
          ? rig.category === 'amp' && channelsVu
            ? Math.max(
                0.08,
                Math.min(
                  1.0,
                  vuAccent * 0.95 + (vuAccent > 0.5 && (rigMeter.kickHit || rigMeter.drumHit) ? 0.16 : 0),
                ),
              )
            : Math.max(
                0.06,
                Math.min(
                  1.0,
                  Math.max(
                    vuAccent,
                    kickVal * 0.85 + (rigMeter.kickHit || rigMeter.drumHit ? 0.25 : 0) + subEnergy * 0.12,
                  ),
                ),
              )
          : 0.12;
        const colorScale = 0.12 + accentPulse * 0.88;
        const emissiveScale = playingNow
          ? 0.05 + accentPulse * (rigBassBoost ? 2.4 : 1.85)
          : 0.14;
        for (let i = 0; i < rig.ampAccentLedMaterials.length; i++) {
          const mat = rig.ampAccentLedMaterials[i];
          const baseHex = typeof mat.userData.baseHex === 'number' ? mat.userData.baseHex : mat.emissive.getHex();
          this._tmpLightColor.setHex(baseHex).multiplyScalar(colorScale);
          mat.color.copy(this._tmpLightColor);
          mat.emissive.setHex(baseHex);
          mat.emissiveIntensity = emissiveScale;
          if (playingNow && accentPulse > 0.35) totalLitLeds += 1;
        }
      }

      let singleBarIntensity = 0;
      if (rig.singleBeatLedMaterials && rig.singleBeatLedMaterials.length > 0 && ampIsAssigned) {
        const vuAccent = channelsVu ? Math.max(channelsVu.left.vuLevel, channelsVu.right.vuLevel) : 0;
        const singleState =
          rig.category === 'amp' && channelsVu && vuAccent <= 0.025
            ? { active: false, intensity: 0 }
            : computeSingleBeatBarState(rigMeter, rigBassBoost);
        singleBarIntensity = singleState.intensity;
        for (let i = 0; i < rig.singleBeatLedMaterials.length; i++) {
          const mat = rig.singleBeatLedMaterials[i];
          const baseHex = typeof mat.userData.baseHex === 'number' ? mat.userData.baseHex : 0x00e5ff;
          if (singleState.active) {
            this._tmpLightColor.setHex(baseHex);
            mat.color.copy(this._tmpLightColor);
            mat.emissive.setHex(baseHex);
            mat.emissiveIntensity = singleState.intensity;
            totalLitLeds += 1;
          } else {
            mat.color.setHex(0x090d14);
            mat.emissive.setHex(0x020408);
            mat.emissiveIntensity = 0;
          }
        }
      }

      if (rig.animatedLightRig) {
        const lr = rig.animatedLightRig;
        if (lr.type === 'single_beat_bar') {
          if (lr.pointLight) {
            lr.pointLight.intensity = singleBarIntensity > 0 ? Math.min(4.2, singleBarIntensity * 0.65) : 0;
          }
        } else if (lr.type === 'pm2009_peak_hold') {
          if (lr.pm2009BandColumns) {
            const micLvl = !isRemoteOwner && this.cb.getMicLevel ? this.cb.getMicLevel() : 0;
            const micActive = micLvl > 0.015;
            const musicPlaying =
              isActive &&
              ((rigMeter.peak ?? 0) > 0.02 ||
                (rigMeter.sub ?? 0) > 0.02 ||
                (rigMeter.kick ?? 0) > 0.02 ||
                (rigMeter.music ?? 0) > 0.02 ||
                (rigMeter.vocal ?? 0) > 0.02 ||
                (rigMeter.shaker ?? 0) > 0.02 ||
                Boolean(rigMeter.vocalOnly));
            const leftBands = computePm2009BandPeakInputs(rigMeter, micLvl, musicPlaying, micActive);
            const rightBands = computePm2009BandPeakInputs(rigMeter, micLvl * 0.94, musicPlaying, micActive);
            let channels = this.pm2009PeakHold.get(id);
            if (!channels || channels.length !== 8) {
              channels = Array.from({ length: 8 }, () => ({ peakLevel: 0, holdTimer: 0 }));
            }
            for (let b = 0; b < 4; b++) {
              const bandCols = lr.pm2009BandColumns[b];
              if (!bandCols) continue;
              for (let col = 0; col < 2; col++) {
                const chIdx = b * 2 + col;
                const colMats = bandCols[col];
                if (!colMats) continue;
                const inputLvl = col === 0 ? leftBands[b] : Math.min(1, rightBands[b] * 0.96);
                const nextCh = stepSingleDotPeakIndicator(channels[chIdx], inputLvl, dt);
                channels[chIdx] = nextCh;
                const dotIdx = computeSingleDotPeakLedIndex(nextCh.peakLevel, colMats.length);
                for (let i = 0; i < colMats.length; i++) {
                  const mat = colMats[i];
                  const baseHex = typeof mat.userData.baseHex === 'number' ? mat.userData.baseHex : 0x00ff44;
                  if (i === dotIdx) {
                    this._tmpLightColor.setHex(baseHex);
                    mat.color.copy(this._tmpLightColor);
                    mat.emissive.setHex(baseHex);
                    mat.emissiveIntensity = 3.2;
                    totalLitLeds += 1;
                  } else {
                    mat.color.setHex(0x090d14);
                    mat.emissive.setHex(0x020408);
                    mat.emissiveIntensity = 0;
                  }
                }
              }
            }
            this.pm2009PeakHold.set(id, channels);
          }
        } else if (lr.type === 'fir26_dsp_meters') {
          const musicPlaying =
            isActive &&
            ((rigMeter.peak ?? 0) > 0.02 ||
              (rigMeter.sub ?? 0) > 0.02 ||
              (rigMeter.kick ?? 0) > 0.02 ||
              (rigMeter.mid ?? 0) > 0.02 ||
              (rigMeter.music ?? 0) > 0.02 ||
              (rigMeter.high ?? 0) > 0.02);
          const firLevels = computeFir26MeterLevels(rigMeter, musicPlaying);
          const paintColumn = (colMats: THREE.MeshStandardMaterial[], lvl: number) => {
            const total = colMats.length;
            const litCount = lvl > 0.02 ? Math.max(1, Math.min(total, Math.round(lvl * total))) : 0;
            for (let i = 0; i < total; i++) {
              const mat = colMats[i];
              const baseHex = typeof mat.userData.baseHex === 'number' ? mat.userData.baseHex : 0x00ff44;
              if (i < litCount) {
                this._tmpLightColor.setHex(baseHex);
                mat.color.copy(this._tmpLightColor);
                mat.emissive.setHex(baseHex);
                mat.emissiveIntensity = i === total - 1 ? 3.2 : 2.15;
                totalLitLeds += 1;
              } else {
                mat.color.setHex(0x090d14);
                mat.emissive.setHex(0x020408);
                mat.emissiveIntensity = 0;
              }
            }
          };
          if (lr.fir26InputCols) {
            for (let i = 0; i < lr.fir26InputCols.length; i++) {
              paintColumn(lr.fir26InputCols[i], firLevels.inputs[i] ?? 0);
            }
          }
          if (lr.fir26OutputCols) {
            for (let o = 0; o < lr.fir26OutputCols.length; o++) {
              paintColumn(lr.fir26OutputCols[o], firLevels.outputs[o] ?? 0);
            }
          }
          if (lr.fir26LcdMat) {
            const pulse = musicPlaying ? 1.35 + (rigMeter.kick ?? rigMeter.sub ?? 0) * 0.65 : 1.15 + Math.sin(this.lightElapsed * 1.8 + lr.phaseOffset) * 0.1;
            lr.fir26LcdMat.emissiveIntensity = pulse;
          }
          if (lr.fir26ButtonMats) {
            for (let b = 0; b < lr.fir26ButtonMats.length; b++) {
              const bMat = lr.fir26ButtonMats[b];
              const baseHex = typeof bMat.userData.baseHex === 'number' ? bMat.userData.baseHex : 0x38bdf8;
              const activeBtn = b === 3 || (musicPlaying && b === 1);
              bMat.emissive.setHex(activeBtn ? baseHex : 0x1e293b);
              bMat.emissiveIntensity = activeBtn ? (musicPlaying ? 1.8 : 1.15) : 0.28;
            }
          }
        } else if (lr.type === 'suttirax_vu_meters') {
          const musicPlaying =
            isActive &&
            ((rigMeter.peak ?? 0) > 0.02 ||
              (rigMeter.sub ?? 0) > 0.02 ||
              (rigMeter.kick ?? 0) > 0.02 ||
              (rigMeter.mid ?? 0) > 0.02 ||
              (rigMeter.music ?? 0) > 0.02 ||
              (rigMeter.high ?? 0) > 0.02);
          const bandLevels = computeSuttiraxMeterLevels(rigMeter, musicPlaying);
          if (lr.suttiraxPowerLedMat) {
            lr.suttiraxPowerLedMat.emissiveIntensity = musicPlaying
              ? 2.4 + (rigMeter.kick ?? rigMeter.sub ?? 0) * 1.15
              : 2.0 + Math.sin(this.lightElapsed * 2.2 + lr.phaseOffset) * 0.25;
          }
          if (lr.suttiraxBandRows) {
            let peaks = this.suttiraxPeakHold.get(id);
            if (!peaks || peaks.length !== lr.suttiraxBandRows.length) {
              peaks = lr.suttiraxBandRows.map(() => createVuPeakHoldState());
            }
            for (let b = 0; b < lr.suttiraxBandRows.length; b++) {
              const rowMats = lr.suttiraxBandRows[b];
              const total = rowMats.length;
              const level = bandLevels[b] ?? 0;
              peaks[b] = stepSingleDotPeakIndicator(peaks[b], level, visualDt);
              const isClip = level >= 0.9;
              const dotIdx = musicPlaying
                ? isClip
                  ? total - 1
                  : computeSingleDotPeakLedIndex(peaks[b].peakLevel, total)
                : 0; // Gentle standby pilot dot on leftmost green LED when powered idle
              for (let i = 0; i < total; i++) {
                const mat = rowMats[i];
                const baseHex = typeof mat.userData.baseHex === 'number' ? mat.userData.baseHex : CLASSIC_VU_GREEN_HEX;
                if (!musicPlaying) {
                  if (i === 0) {
                    this._tmpLightColor.setHex(CLASSIC_VU_GREEN_HEX);
                    mat.color.copy(this._tmpLightColor);
                    mat.emissive.setHex(CLASSIC_VU_GREEN_HEX);
                    mat.emissiveIntensity = 1.15;
                    totalLitLeds += 1;
                  } else {
                    mat.color.setHex(0x090d14);
                    mat.emissive.setHex(0x020408);
                    mat.emissiveIntensity = 0;
                  }
                } else if (i === dotIdx) {
                  // Crisp bright single-dot chasing peak LED (green -> vivid red at clip/peak)
                  const dotHex = isClip || i >= total - 3 ? CLASSIC_VU_RED_HEX : baseHex;
                  this._tmpLightColor.setHex(dotHex);
                  mat.color.copy(this._tmpLightColor);
                  mat.emissive.setHex(dotHex);
                  mat.emissiveIntensity = 3.55;
                  totalLitLeds += 1;
                } else if (i === dotIdx - 1 && dotIdx >= 1) {
                  // Subtle liquid tail shimmer immediately behind the chasing dot ("ไฟน้ำขีดเดียว")
                  this._tmpLightColor.setHex(baseHex);
                  mat.color.copy(this._tmpLightColor);
                  mat.emissive.setHex(baseHex);
                  mat.emissiveIntensity = 0.85;
                  totalLitLeds += 1;
                } else {
                  mat.color.setHex(0x090d14);
                  mat.emissive.setHex(0x020408);
                  mat.emissiveIntensity = 0;
                }
              }
            }
            this.suttiraxPeakHold.set(id, peaks);
          }
        } else if (lr.type === 'led_marquee_sign') {
          const animTime = this.lightElapsed + lr.phaseOffset;
          if (
            lr.ledSignLastDrawTime === undefined ||
            Math.abs(animTime - lr.ledSignLastDrawTime) >= 0.08
          ) {
            this.speakerFactory.redrawLedMarqueeTexture(lr, animTime);
          }
          if (lr.pointLight) {
            const hue = ((animTime * 0.25) % 1 + 1) % 1;
            this._tmpLightColor.setHSL(hue, 1.0, 0.55);
            lr.pointLight.color.copy(this._tmpLightColor);
            lr.pointLight.intensity = 1.25 + (rigMeter.kick ?? rigMeter.sub) * 0.9;
          }
        } else if (lr.type === 'nexon_wartech_neon') {
          const kickLevel = rigMeter.kick ?? rigMeter.sub ?? 0;
          const midLevel = rigMeter.mid ?? rigMeter.high ?? 0;
          const peakLevel = rigMeter.peak ?? 0;
          if (lr.neonRedMat) {
            lr.neonRedMat.emissiveIntensity =
              2.0 + kickLevel * 1.35 + 0.25 * Math.sin(this.lightElapsed * 3.2 + lr.phaseOffset);
          }
          if (lr.neonAmberMat) {
            lr.neonAmberMat.emissiveIntensity = 1.95 + peakLevel * 1.15;
          }
          if (lr.neonWhiteMat) {
            lr.neonWhiteMat.emissiveIntensity = 2.05 + midLevel * 0.55;
          }
          if (lr.pointLight) {
            lr.pointLight.intensity = 1.35 + kickLevel * 1.6;
          }
          totalLitLeds += 6;
        } else if (lr.type === 'aek_sound_3d_neon') {
          const kickLevel = rigMeter.kick ?? rigMeter.sub ?? 0;
          const midLevel = rigMeter.mid ?? rigMeter.high ?? 0;
          const peakLevel = rigMeter.peak ?? 0;
          const shimmer = 0.22 * Math.sin(this.lightElapsed * 3.4 + lr.phaseOffset);
          if (lr.aekYellowMat) {
            lr.aekYellowMat.emissiveIntensity = 2.1 + peakLevel * 1.05 + shimmer;
          }
          if (lr.aekOrangeMat) {
            lr.aekOrangeMat.emissiveIntensity = 2.05 + midLevel * 1.1 - shimmer * 0.6;
          }
          if (lr.aekRedMat) {
            lr.aekRedMat.emissiveIntensity = 2.15 + kickLevel * 1.45;
          }
          if (lr.aekSubMat) {
            lr.aekSubMat.emissiveIntensity = 1.95 + midLevel * 0.85 + kickLevel * 0.45;
          }
          if (lr.aekHaloMat) {
            lr.aekHaloMat.emissiveIntensity = 1.2 + kickLevel * 1.15;
          }
          if (lr.pointLight) {
            lr.pointLight.intensity = 1.45 + kickLevel * 1.65;
          }
          totalLitLeds += 8;
        } else if (lr.type === 'outdoor_cinema' || lr.type === 'thai_flag') {
          const cinemaState = computeOutdoorCinemaProjectionState(
            this.lightElapsed,
            lr.phaseOffset,
            rigMeter.kick ?? rigMeter.sub,
          );
          if (lr.waveShaderUniform) {
            lr.waveShaderUniform.value = cinemaState.waveTime;
          }
          if (lr.screenShaderUniform) {
            lr.screenShaderUniform.value = cinemaState.waveTime;
          }
          if (lr.screenMat) {
            lr.screenMat.emissiveIntensity = cinemaState.screenEmissiveIntensity;
          }
          if (lr.marqueeBulbMats) {
            for (let b = 0; b < lr.marqueeBulbMats.length; b++) {
              const chase =
                0.5 + 0.5 * Math.sin(this.lightElapsed * 4.5 + b * ((Math.PI * 2) / 3) + lr.phaseOffset);
              lr.marqueeBulbMats[b].emissiveIntensity = 1.1 + chase * 2.2;
            }
          }
          if (lr.pointLight) {
            lr.pointLight.intensity = 2.1 * cinemaState.projectorFlicker + (rigMeter.kick ?? 0) * 0.6;
          }
        } else if (lr.type === 'raham_driver') {
          const ex = computeDriverShowcaseExcursion(
            rigMeter,
            this.lightElapsed,
            lr.phaseOffset,
            lr.driverType ?? 'woofer',
            lr.driverInches ?? 18,
          );
          if (lr.driverConeGroup) {
            if (typeof lr.driverConeGroup.userData.baseConeZ !== 'number') {
              lr.driverConeGroup.userData.baseConeZ = lr.driverConeGroup.position.z;
            }
            lr.driverConeGroup.position.z = lr.driverConeGroup.userData.baseConeZ + ex.coneOffsetZ;
            lr.driverConeGroup.scale.setScalar(ex.conePulseScale);
          }
          if (lr.driverShowcaseGroup) {
            if (typeof lr.driverShowcaseGroup.userData.baseRotX !== 'number') {
              lr.driverShowcaseGroup.userData.baseRotX = lr.driverShowcaseGroup.rotation.x;
            }
            lr.driverShowcaseGroup.rotation.x = lr.driverShowcaseGroup.userData.baseRotX + ex.showcaseTiltRad;
          }
        } else if (
          lr.type === 'butterfly_rainbow' ||
          lr.type === 'horizontal_rainbow' ||
          lr.type === 'starburst_rainbow' ||
          lr.type === 'equalizer_rainbow' ||
          lr.type === 'scanner_rainbow' ||
          lr.type === 'victory_rainbow_rings'
        ) {
          this.speakerFactory.updateRainbowLightRig(lr, this.lightElapsed, rigMeter, this._tmpLightColor);
          totalLitLeds += 12;
        } else if (lr.type === 'ugy25ks_generator') {
          const lowMuted = !isRemoteOwner && this.mixerBandConfig.lowGain <= -11.9;
          const genIsPlaying =
            !lowMuted &&
            ((rigMeter.peak ?? 0) > 0.015 ||
              (rigMeter.sub ?? 0) > 0.015 ||
              (rigMeter.kick ?? 0) > 0.015 ||
              (rigMeter.music ?? 0) > 0.015 ||
              (rigMeter.vocal ?? 0) > 0.015 ||
              Boolean(rigMeter.vocalOnly));
          const instantBassLoad = lowMuted
            ? 0
            : Math.max(rigMeter.sub ?? 0, rigMeter.kick ?? 0, rigMeter.sustainedSub ?? 0);
          const prevLoad = this.generatorSmokeSmooth.get(id) ?? 0;
          const smoothLoad = lowMuted
            ? 0
            : !genIsPlaying && instantBassLoad <= 0.015
              ? Math.max(0, prevLoad - visualDt * 1.45)
              : instantBassLoad >= prevLoad
                ? prevLoad + (instantBassLoad - prevLoad) * Math.min(1, visualDt * 14)
                : Math.max(instantBassLoad, prevLoad - visualDt * 0.55);
          this.generatorSmokeSmooth.set(id, smoothLoad);
          const smoke = computeGeneratorExhaustSmokeIntensity({
            bassLevel: Math.max(rigMeter.sub ?? 0, smoothLoad * 0.88),
            kickLevel: Math.max(rigMeter.kick ?? 0, smoothLoad * 0.92),
            sustainedSub: Math.max(rigMeter.sustainedSub ?? 0, smoothLoad * 0.85),
            bassGainDb: isRemoteOwner ? 4 : this.mixerBandConfig.lowGain,
            bassBoostActive: rigBassBoost,
            customBassBoostLevel: isRemoteOwner ? 0 : this.customBassBoostLevel,
            lowBandMuted: lowMuted,
            isPlaying: genIsPlaying || smoothLoad > 0.05,
          });
          maxGeneratorSmoke = Math.max(maxGeneratorSmoke, smoke.intensity);
          this.speakerFactory.updateGeneratorExhaustSmoke(lr, visualDt, smoke, this.elapsed);
        } else if (lr.type === 'amp_fan_spin') {
          if (lr.ampFanBlades && lr.ampFanBlades.length > 0) {
            const fanSpeedRad = ampIsAssigned && isActive ? 22 : 12;
            for (let f = 0; f < lr.ampFanBlades.length; f++) {
              lr.ampFanBlades[f].rotation.z += visualDt * fanSpeedRad;
            }
          }
        } else {
          const lightState = computeDecorationLightState(
            lr.type,
            this.lightElapsed,
            lr.phaseOffset,
            rigMeter.kick ?? rigMeter.sub,
          );
          const hues = [lightState.hue, lightState.secondaryHue, lightState.tertiaryHue];
          for (let i = 0; i < lr.lensMats.length; i++) {
            this._tmpLightColor.setHSL(hues[i % hues.length], 1.0, 0.56);
            lr.lensMats[i].color.copy(this._tmpLightColor);
            lr.lensMats[i].emissive.copy(this._tmpLightColor);
            lr.lensMats[i].emissiveIntensity = 3.4 * lightState.intensity;
          }
          this._tmpLightColor.setHSL(lightState.hue, 1.0, 0.58);
          if (lr.beamMat) {
            lr.beamMat.color.copy(this._tmpLightColor);
            lr.beamMat.opacity = Math.min(0.24, 0.14 * lightState.intensity);
          }
          if (lr.innerBeamMat) {
            this._tmpLightColor.setHSL(lightState.hue, 0.85, 0.72);
            lr.innerBeamMat.color.copy(this._tmpLightColor);
            lr.innerBeamMat.opacity = Math.min(0.32, 0.2 * lightState.intensity);
          }
          if (lr.washHaloMat) {
            this._tmpLightColor.setHSL(lightState.secondaryHue, 1.0, 0.56);
            lr.washHaloMat.color.copy(this._tmpLightColor);
            lr.washHaloMat.opacity = Math.min(0.2, 0.12 * lightState.intensity);
          }
          if (lr.pointLight) {
            this._tmpLightColor.setHSL(lightState.hue, 1.0, 0.58);
            lr.pointLight.color.copy(this._tmpLightColor);
            lr.pointLight.intensity = (lr.type === 'par_led' ? 2.6 : 2.1) * lightState.intensity;
          }
          if (lr.panPivot) {
            lr.panPivot.rotation.y = lightState.panRad;
          }
          if (lr.tiltPivot) {
            lr.tiltPivot.rotation.x = lightState.tiltRad;
          }
        }
      }
    }

    this.lastLedActiveCount = totalLitLeds;
    this.lastGeneratorSmokeLevel = maxGeneratorSmoke;

    // Drive Rural Village bathing water jar lids (ฝาโอ่งอาบน้ำสั่นตามจังหวะเบสจากลำโพงใกล้เคียง)
    this.jarSpeakerScratch.length = 0;
    for (const sp of speakersList) {
      if (sp.isDraftBuild) continue;
      const item = getCatalogItem(sp.catalogId);
      if (!item) continue;
      this.jarSpeakerScratch.push({
        x: sp.x,
        z: sp.z,
        wattage: item.wattage,
        category: item.category,
      });
    }
    const jarMusicPlaying =
      this.jarSpeakerScratch.length > 0 &&
      (meter.sub > 0.015 || (meter.kick ?? 0) > 0.015 || (meter.drum ?? 0) > 0.015 || Boolean(meter.kickHit) || meter.peak > 0.025);
    this.lastJarLidVibration = this.world.updateVillageJarLids({
      speakers: this.jarSpeakerScratch,
      isPlaying: jarMusicPlaying,
      sub: meter.sub,
      kick: meter.kick,
      drum: meter.drum,
      kickHit: meter.kickHit,
      bassPunchBoost: this.rigPowerAmp.bassPunchBoost,
      bassBoostActive: this.bassBoostActive,
      elapsedSec: this.elapsed,
    });

    // Apply beat-synced camera bass shake, vivid warehouse neon tubes & screen blur strictly on drum/bass
    const isDrumBassPlaying =
      ((meter.kick ?? 0) > 0.015 || meter.sub > 0.015 || Boolean(meter.kickHit)) && this.speakerRigs.size > 0;
    const neonInfo = this.world.updateWarehouseNeon(meter, this.lightElapsed, isDrumBassPlaying);
    this.lastWarehouseNeonHex = neonInfo.primaryHex;
    const beat = computeCameraBeatEffect(
      meter,
      dirSnap.gain,
      isDrumBassPlaying,
      this.graphicsSettings.cameraShakeBlur,
      this.elapsed,
      this.rigPowerAmp.bassPunchBoost,
      this.bassBoostActive,
      this.customBassBoostLevel,
    );
    const waveAllowed = this.phase === 'playing' && this.graphicsSettings.cameraShakeBlur;
    this.waveEnvelope = stepBassWaveEnvelope(
      this.waveEnvelope,
      beat.waveAmount,
      Boolean(meter.kickHit && isDrumBassPlaying && dirSnap.gain > 0.01),
      waveAllowed,
      dt,
    );
    if (!waveAllowed) {
      this.shockwaveEnvelope = 0;
    } else if (meter.kickHit && isDrumBassPlaying && dirSnap.gain > 0.01) {
      this.shockwaveEnvelope = Math.max(this.shockwaveEnvelope, beat.shockwave);
    } else {
      this.shockwaveEnvelope =
        beat.shockwave + (this.shockwaveEnvelope - beat.shockwave) * Math.exp(-dt * 12.5);
      if (this.shockwaveEnvelope < 0.004) this.shockwaveEnvelope = 0;
    }
    this.lastWavePhase = beat.wavePhase || this.elapsed * 24.0;
    this.lastKickLevel = meter.kick ?? meter.sub;
    this.lastBeatBlur = beat.blurPx;

    if (this.phase === 'playing' && (beat.offsetX !== 0 || beat.offsetY !== 0 || beat.rotZ !== 0)) {
      this.camera.position.x += beat.offsetX;
      this.camera.position.y += beat.offsetY;
      this.camera.rotation.z += beat.rotZ + beat.offsetX * 0.032;
    }

    const baseFov = this.freeCam.active ? this.freeCam.fov : FREE_CAM_FOV_DEFAULT;
    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    const targetSprintFov =
      this.phase === 'playing' && !this.freeCam.active && this.lastSprintActive && horizSpeed > 5.0
        ? LOCOMOTION_SPEED_CONFIG.sprintFovBoost
        : 0;
    this.sprintFovExtra = THREE.MathUtils.damp(this.sprintFovExtra, targetSprintFov, 7.5, dt);
    const desiredFov = baseFov + beat.fovDelta + this.sprintFovExtra;
    if (Math.abs(this.camera.fov - desiredFov) > 0.04) {
      this.camera.fov = desiredFov;
      this.camera.updateProjectionMatrix();
    }

    // Drive WebGL BassWaveShader uniforms for fluid jelly/rolling-shutter screen waves + ghosting
    const waveUniforms = this.bassWavePass.uniforms;
    waveUniforms.uWaveAmp.value = this.waveEnvelope * 0.021;
    waveUniforms.uWavePhase.value = this.lastWavePhase;
    waveUniforms.uShockAmp.value = this.shockwaveEnvelope * 0.016;
    waveUniforms.uRadialBlur.value = Math.max(this.waveEnvelope * 0.85, beat.radialBlur) * 0.013;
    waveUniforms.uRgbSplit.value = Math.max(this.waveEnvelope * 0.72, beat.rgbSplit) * 0.0042;
    waveUniforms.uAspect.value = this.camera.aspect || 1.7778;

    // On normal/high/ultra, keep CSS crystal-clear so the WebGL BassWaveShader renders sharp waves;
    // in Potato Mode, fall back to lightweight CSS blur + punch scale.
    const useCssFallback = Boolean(this.graphicsSettings.potatoMode);
    const nextFilter =
      useCssFallback && beat.blurPx > 0.05
        ? `blur(${beat.blurPx.toFixed(2)}px) contrast(${(1 + beat.blurPx * 0.03).toFixed(2)})`
        : 'none';
    if (nextFilter !== this.lastAppliedCanvasFilter) {
      this.lastAppliedCanvasFilter = nextFilter;
      this.renderer.domElement.style.filter = nextFilter;
    }

    const nextTransform =
      useCssFallback && beat.scalePunch > 1.001 ? `scale(${beat.scalePunch.toFixed(4)})` : 'none';
    if (nextTransform !== this.lastAppliedCanvasTransform) {
      this.lastAppliedCanvasTransform = nextTransform;
      this.renderer.domElement.style.transform = nextTransform;
    }

    // Interpolate remote multiplayer characters smoothly (walk, sprint, shortest-angle turn, jump arc)
    for (const entry of this.remoteRigs.values()) {
      const alpha = 1 - Math.exp(-16 * dt);
      entry.rig.root.position.lerp(entry.targetPos, alpha);
      let rotDiff = entry.targetRotY - entry.rig.root.rotation.y;
      while (rotDiff > Math.PI) rotDiff -= Math.PI * 2;
      while (rotDiff < -Math.PI) rotDiff += Math.PI * 2;
      entry.rig.root.rotation.y += rotDiff * (1 - Math.exp(-14 * dt));
      entry.landingCompression = THREE.MathUtils.damp(entry.landingCompression, 0, 12, dt);
      updateCharacterAnimation(
        entry.rig,
        dt,
        entry.speed,
        entry.isGrounded,
        this.elapsed,
        entry.landingCompression,
        entry.estVelY,
      );
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 20);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    try {
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      this.elapsed += dt;
      this.lightElapsed += Math.min(Math.max(rawDt, 0.001), 0.25);

      // Real-time automatic weather cycle (every 75 seconds)
      if (this.weatherMode === 'auto' && this.phase !== 'paused') {
        this.weatherCycleTimer += dt;
        if (this.weatherCycleTimer >= 75) {
          this.weatherCycleTimer = 0;
          const idx = (WEATHER_CYCLE.indexOf(this.activeWeather) + 1) % WEATHER_CYCLE.length;
          this.activeWeather = WEATHER_CYCLE[idx];
          this.cb.onActiveWeatherChange(this.activeWeather);
        }
      }

      if (this.phase === 'playing') {
        this.updateVehiclesAndTransitions(dt, rawDt);
        if (this.freeCam.active || this.maintenanceCameraActive) {
          updateCharacterAnimation(this.playerRig, dt, 0, this.isGrounded, this.elapsed, 0);
        } else if (!this.drivingVehicleId && !this.vehicleTransition?.active) {
          this.updatePlayerPhysics(dt);
        }
      } else if (this.phase === 'title' || this.phase === 'streaming_world') {
        if (this.phase === 'title' && this.wardrobePreview.active) {
          const targetYaw = this.playerRotY + this.wardrobePreview.yawOffset;
          const rotDelta = Math.atan2(
            Math.sin(targetYaw - this.playerRig.root.rotation.y),
            Math.cos(targetYaw - this.playerRig.root.rotation.y),
          );
          this.playerRig.root.rotation.y += rotDelta * (1 - Math.exp(-12 * dt));
          let previewSpeed = 0;
          let previewGrounded = true;
          let previewVelY = 0;
          let previewHeight = 0;
          if (this.wardrobePreview.motion === 'walk') {
            previewSpeed = 3.4;
          } else if (this.wardrobePreview.motion === 'run') {
            previewSpeed = 8.4;
          } else if (this.wardrobePreview.motion === 'jump') {
            const cycle = (this.elapsed * 0.95) % 1.35;
            if (cycle < 0.78) {
              const p = cycle / 0.78;
              previewHeight = Math.sin(p * Math.PI) * 1.15;
              previewVelY = Math.cos(p * Math.PI) * 4.6;
              previewGrounded = false;
              previewSpeed = 2.6;
            }
          }
          this.playerRig.root.position.set(this.playerPos.x, this.playerPos.y + previewHeight, this.playerPos.z);
          updateCharacterAnimation(this.playerRig, dt, previewSpeed, previewGrounded, this.elapsed, 0, previewVelY);
        } else {
          updateCharacterAnimation(this.playerRig, dt, 0, true, this.elapsed);
        }
      }

      const visualDt = Math.min(Math.max(rawDt, 0.001), 0.28);
      this.updateRiceFieldWorkZone(dt);
      this.updateCamera(dt, rawDt);
      this.updateDistanceCulling();
      this.updateAudioVisuals(dt, visualDt);
      updateRainbowNameplates(this.elapsed);
      const holiday = getChristmasHolidayState(new Date(), this.holidayOverrideParam);
      if (holiday.isHolidayActive !== this.lastHolidayOutfitActive) {
        this.lastHolidayOutfitActive = holiday.isHolidayActive;
        this.playerRig.setWinterOutfit?.(holiday.isHolidayActive);
        for (const r of this.remoteRigs.values()) {
          r.rig.setWinterOutfit?.(holiday.isHolidayActive);
        }
      }
      this.world.updateWeatherVisuals(
        this.activeWeather,
        this.graphicsSettings.potatoMode ? false : this.graphicsSettings.sunGlare,
        this.elapsed,
        this.camera,
        this.worldTimeMinutes,
        this.weatherMode,
        this.holidayOverrideParam,
      );

      const targetExposure =
        this.activeWeather === 'night'
          ? 1.22
          : this.activeWeather === 'sunset'
            ? 1.16
            : this.activeWeather === 'overcast' || this.activeWeather === 'rain'
              ? 1.18
              : 1.14;
      if (Math.abs(this.renderer.toneMappingExposure - targetExposure) > 0.005) {
        this.renderer.toneMappingExposure = THREE.MathUtils.damp(
          this.renderer.toneMappingExposure,
          targetExposure,
          4.0,
          dt,
        );
      }

      // Adaptive Anti-Lag / Mobile Performance Optimizer for Max/Ultra graphics & phones
      const opt = stepPerformanceOptimizer(
        this.optimizerState,
        rawDt * 1000,
        this.graphicsSettings,
        this.isSoftwareGl,
        this.isMobileDevice,
      );
      this.optimizerState = opt.state;
      if (!this.isSoftwareGl && !this.graphicsSettings.potatoMode && this.graphicsSettings.antiLagOptimizer) {
        if (Math.abs(opt.effectiveResolutionScale - this.appliedDynamicResScale) >= 0.04) {
          this.appliedDynamicResScale = opt.effectiveResolutionScale;
          const dprCap = this.isMobileDevice ? 1.45 : 2;
          const baseDpr = Math.min(window.devicePixelRatio || 1, dprCap);
          const nextDpr = Math.max(0.5, baseDpr * opt.effectiveResolutionScale);
          this.renderer.setPixelRatio(nextDpr);
          const w = this.mountEl.clientWidth || window.innerWidth;
          const h = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
          this.renderer.setSize(w, h, false);
          this.composer.setPixelRatio(nextDpr);
          this.composer.setSize(w, h);
        }
        if (Math.abs(opt.effectiveGrassDensity - this.appliedDynamicGrassDensity) >= 0.06) {
          this.appliedDynamicGrassDensity = opt.effectiveGrassDensity;
          this.world.setGrassDensity(opt.effectiveGrassDensity);
        }
        if (this.renderer.shadowMap.enabled) {
          this.renderer.shadowMap.autoUpdate = false;
          if (opt.shouldUpdateShadowMap) {
            this.renderer.shadowMap.needsUpdate = true;
          }
        }
      } else if (!this.isSoftwareGl && this.renderer.shadowMap.enabled) {
        this.renderer.shadowMap.autoUpdate = true;
      }

      // Expose lightweight rounded telemetry on canvas dataset only when changed (no React re-render)
      const activeVeh = this.drivingVehicleId ? this.vehicles.get(this.drivingVehicleId)?.state : undefined;
      const horizSpd = activeVeh ? Math.abs(activeVeh.speed) : Math.hypot(this.playerVel.x, this.playerVel.z);
      const vehEngine = activeVeh?.engineState ?? 'off';
      const speedKmh = Math.round(horizSpd * 3.6);
      const { isCreator } = resolvePlayerRankBadges(this.localPlayerName);
      let customCinemaCount = 0;
      let ledSignCount = 0;
      for (const sp of this.speakerDataMap.values()) {
        if (sp.catalogId === 'deco_outdoor_cinema_screen' && sp.customScreenImage) {
          customCinemaCount += 1;
        }
        if (sp.catalogId === 'deco_led_marquee_sign') {
          ledSignCount += 1;
        }
      }
      const remoteSpeakingCount = Array.from(this.remoteRigs.values()).filter((r) => Boolean(r.rig.isSpeaking)).length;
      const localSpeakingFlag = this.playerRig.isSpeaking ? 1 : 0;
      const sig = `${this.playerPos.x.toFixed(2)},${this.playerPos.y.toFixed(2)},${this.playerPos.z.toFixed(2)},${this.camYaw.toFixed(2)},${this.camPitch.toFixed(2)},${this.playerRig.animState},${this.lastSprintActive ? 1 : 0},${horizSpd.toFixed(1)},${this.lastDirectionalAudio.zone},${this.lastDirectionalAudio.gain.toFixed(2)},${this.graphicsSettings.cameraShakeBlur ? 1 : 0},${this.graphicsSettings.potatoMode ? 1 : 0},${this.freeCam.active ? 1 : 0},${this.freeCam.x.toFixed(1)},${this.freeCam.y.toFixed(1)},${this.freeCam.z.toFixed(1)},${this.freeCam.fov.toFixed(1)},${this.rigPowerAmp.ampTotalWatts},${this.rigPowerAmp.loudnessGain.toFixed(2)},${this.lastBeatBlur.toFixed(1)},${this.waveEnvelope.toFixed(2)},${this.lastKickLevel.toFixed(2)},${this.lastLedActiveCount},${this.bassBoostActive ? 1 : 0},${this.customBassBoostLevel},${this.localPlayerName},${isCreator ? 1 : 0},${localSpeakingFlag},${remoteSpeakingCount},${this.lastAudioShopInside ? 1 : 0},${this.lastAudioShopGain.toFixed(2)},${this.lastSevenInside ? 1 : 0},${this.lastSevenDoorOpen ? 1 : 0},${this.sevenChimeTriggers},${this.lastSevenAcGain.toFixed(2)},${this.lastNatureGain.toFixed(2)},${this.lastChickenGain.toFixed(2)},${this.lastGeneratorGain.toFixed(2)},${this.lastGeneratorSmokeLevel.toFixed(2)},${this.lastJarLidVibration.toFixed(2)},${this.lastAnthemBroadcasting ? 1 : 0},${this.lastFormattedTime},${this.lastWorldFormattedTime},${this.worldTimeMode},${this.weatherMode},${this.activeWeather},${this.lastWarehouseNeonHex},${this.activeBuildZoneKind},${this.vehicles.size},${this.drivingVehicleId ? 1 : 0},${vehEngine},${speedKmh},${this.anchoredSpeakersCount},${customCinemaCount},${ledSignCount},${this.gizmoMode},${holiday.phase},${this.lastSweeperPosSnap.x.toFixed(1)},${this.lastSweeperPosSnap.z.toFixed(1)},${this.lastSweeperPosSnap.speed.toFixed(0)}`;
      if (sig !== this.lastDatasetSync) {
        this.lastDatasetSync = sig;
        const ds = this.renderer.domElement.dataset;
        ds.playerX = this.playerPos.x.toFixed(2);
        ds.playerY = this.playerPos.y.toFixed(2);
        ds.playerZ = this.playerPos.z.toFixed(2);
        ds.camYaw = this.camYaw.toFixed(2);
        ds.camPitch = this.camPitch.toFixed(2);
        ds.playerAnim = this.playerRig.animState;
        ds.sprint = this.lastSprintActive ? '1' : '0';
        ds.speed = horizSpd.toFixed(2);
        ds.listenZone = this.lastDirectionalAudio.zone;
        ds.listenGain = this.lastDirectionalAudio.gain.toFixed(2);
        ds.cameraShakeBlur = this.graphicsSettings.cameraShakeBlur ? '1' : '0';
        ds.potatoMode = this.graphicsSettings.potatoMode ? '1' : '0';
        ds.ampWatts = String(this.rigPowerAmp.ampTotalWatts);
        ds.splDb = String(this.rigPowerAmp.splDb);
        ds.loudnessGain = this.rigPowerAmp.loudnessGain.toFixed(2);
        ds.beatBlur = this.lastBeatBlur.toFixed(2);
        ds.beatWave = this.waveEnvelope.toFixed(2);
        ds.kickLevel = this.lastKickLevel.toFixed(2);
        ds.ledActiveCount = String(this.lastLedActiveCount);
        ds.bassBoost = this.bassBoostActive ? '1' : '0';
        ds.customBassBoost = String(this.customBassBoostLevel);
        ds.playerName = this.localPlayerName;
        ds.isCreator = isCreator ? '1' : '0';
        ds.audioShop = this.lastAudioShopInside ? 'inside' : 'outside';
        ds.audioShopGain = this.lastAudioShopGain.toFixed(2);
        ds.sevenInside = this.lastSevenInside ? 'inside' : 'outside';
        ds.sevenDoor = this.lastSevenDoorOpen ? 'open' : 'closed';
        ds.sevenChimes = String(this.sevenChimeTriggers);
        ds.sevenAcGain = this.lastSevenAcGain.toFixed(2);
        ds.natureGain = this.lastNatureGain.toFixed(2);
        ds.chickenGain = this.lastChickenGain.toFixed(2);
        ds.generatorGain = this.lastGeneratorGain.toFixed(2);
        ds.ampFanGain = this.lastAmpFanGain.toFixed(2);
        ds.generatorSmoke = this.lastGeneratorSmokeLevel.toFixed(2);
        ds.jarLidVibration = this.lastJarLidVibration.toFixed(2);
        ds.anthemActive = this.lastAnthemBroadcasting ? '1' : '0';
        ds.gameTime = this.lastFormattedTime;
        ds.thaiTime = this.lastFormattedTime;
        ds.worldTime = this.lastWorldFormattedTime;
        ds.worldTimeMode = this.worldTimeMode;
        ds.weatherMode = this.weatherMode;
        ds.activeWeather = this.activeWeather;
        ds.warehouseNeon = this.lastWarehouseNeonHex;
        ds.buildZoneKind = this.activeBuildZoneKind;
        ds.vehiclesCount = String(this.vehicles.size);
        ds.driving = this.drivingVehicleId ? '1' : '0';
        ds.engineState = vehEngine;
        ds.speedKmh = String(speedKmh);
        ds.anchoredCount = String(this.anchoredSpeakersCount);
        ds.cinemaCustomCount = String(customCinemaCount);
        ds.ledSignCount = String(ledSignCount);
        ds.gizmoMode = this.gizmoMode;
        ds.localSpeaking = localSpeakingFlag ? '1' : '0';
        ds.remoteSpeakingCount = String(remoteSpeakingCount);
        ds.holidayActive = holiday.isHolidayActive ? '1' : '0';
        ds.snowActive = holiday.snowActive ? '1' : '0';
        ds.holidayPhase = holiday.phase;
        ds.skatersActive = holiday.skatersActive ? '1' : '0';
        ds.villageWinterNpcs = holiday.villageWinterActive ? '6' : '0';
        ds.sweeperTruckSpeed = String(Math.round(this.lastSweeperPosSnap.speed));
        ds.sweeperX = this.lastSweeperPosSnap.x.toFixed(1);
        ds.sweeperZ = this.lastSweeperPosSnap.z.toFixed(1);
        this.syncFreeCamDataset();
      }

      const focusX = this.freeCam.active ? this.freeCam.x : this.playerPos.x;
      const focusZ = this.freeCam.active ? this.freeCam.z : this.playerPos.z;
      this.world.updateShadowFocus(focusX, focusZ);
      const useBassWavePass =
        !this.graphicsSettings.potatoMode &&
        this.graphicsSettings.cameraShakeBlur &&
        (this.waveEnvelope > 0.002 || this.shockwaveEnvelope > 0.002);
      if (useBassWavePass) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    } catch (err) {
      console.error('[SoundSystemGameEngine] tick error:', err);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerCancel);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('lostpointercapture', this.onPointerCancel);
    dom.removeEventListener('touchmove', this.onCanvasTouchMove);
    dom.removeEventListener('webglcontextlost', this.onWebglContextLost);
    dom.removeEventListener('webglcontextrestored', this.onWebglContextRestored);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    this.phonePreviewTarget?.dispose();
    this.phoneCaptureTarget?.dispose();
    this.composer.dispose();
    this.composerRenderTarget.dispose();
    this.renderer.dispose();
  }
}
