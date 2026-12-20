export type GamePhase = 'title' | 'streaming_world' | 'flying_in' | 'playing' | 'paused';

export type LanguageCode = 'th' | 'en' | 'my' | 'id' | 'km';

export type WorldTimeMode = 'auto_fictional' | 'real_thailand' | 'manual';

export type SpeakerCategory = 'sub' | 'mid' | 'high' | 'full_range' | 'amp' | 'other' | 'decorations' | 'blocks';

export type BuildZoneKind = 'none' | 'speaker' | 'vehicle';

export type GizmoMode = 'move' | 'rotate' | 'stretch';

export type VehicleModelId = 'isuzu_dmax_2021_box' | 'isuzu_dmax_racing_rack' | 'isuzu_snow_sweeper_truck';

export interface VehicleCatalogItem {
  id: VehicleModelId;
  name: string;
  thaiName: string;
  description: string;
  price: number;
  referenceImage: string;
  buildDurationSec: number;
  bedFloorY: number;
  bedHalfWidth: number;
  bedMinZ: number;
  bedMaxZ: number;
  cabSeatOffset: [number, number, number];
  doorStepOffset: [number, number, number];
  maxSpeed: number;
  accel: number;
}

export interface SpawnedVehicleState {
  id: string;
  modelId: VehicleModelId;
  ownerId: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  speed: number;
  steerAngle: number;
  wheelSpin: number;
  engineState: 'off' | 'starting' | 'running';
  startTimerSec: number;
  throttle: number;
  turboSpool: number;
}

export type MusicCategory =
  | 'custom'
  | 'soundcheck'
  | 'dance_edm'
  | 'movie_sound'
  | 'lukthung'
  | 'rock_pop'
  | 'synth'
  | 'burmese_sound'
  | 'indo_sound'
  | 'battle_mix'
  | 'christmas';

export type InventoryMap = Record<string, number>;

export type WeatherMode = 'auto' | 'sunny' | 'overcast' | 'rain' | 'sunset' | 'night';

export type ActiveWeather = 'sunny' | 'overcast' | 'rain' | 'sunset' | 'night';

export type GraphicsPreset = 'low' | 'medium' | 'high' | 'ultra' | 'max';

export type StartupGraphicsTier = 'low' | 'max';

export interface SpeakerCatalogItem {
  id: string;
  name: string;
  thaiName: string;
  category: SpeakerCategory;
  price: number;
  wattage: number;
  size: [number, number, number]; // width, height, depth in meters
  description: string;
  referenceImage?: string;
  accentHex: string;
  stretchable?: boolean;
}

export type LedSignMode = 'rainbow_scroll' | 'border_blink' | 'rainbow_blink';

export type AmpBand = 'low' | 'mid' | 'horn' | 'high' | 'mid_high' | 'full_range';
export type AmpSplitSelectableBand = 'mid' | 'horn' | 'high';
export type AmpLoadZone = 'underpowered_headroom' | 'optimal' | 'overdrive' | 'severe_clip';

export interface PlacedSpeaker {
  id: string;
  catalogId: string;
  ownerId: string;
  clientId?: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  scaleX?: number;
  scaleY?: number;
  scaleZ?: number;
  customScreenImage?: string;
  customSignText?: string;
  ledSignMode?: LedSignMode;
  ampBands?: AmpBand[];
  anchoredVehicleId?: string;
  anchoredLocalX?: number;
  anchoredLocalY?: number;
  anchoredLocalZ?: number;
  anchoredLocalRotY?: number;
  isDraftBuild?: boolean;
}

export type SpeakerBuildCheckoutDestination = 'backpack_items' | 'backpack_slot' | 'keep_placed';

export interface SpeakerBuildCheckoutLineItem {
  catalogId: string;
  name: string;
  thaiName: string;
  category?: SpeakerCategory;
  ampBands?: AmpBand[];
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  unitWatts: number;
  totalWatts: number;
  accentHex: string;
  referenceImage?: string;
}

export interface WarehouseQuietZoneStatus {
  inQuietZone: boolean;
  inFrontYard: boolean;
  inWarehouse: boolean;
}

export interface SpeakerBuildCheckoutSummary {
  items: SpeakerBuildCheckoutLineItem[];
  totalUnits: number;
  totalWatts: number;
  totalPrice: number;
  affordable: boolean;
  remainingMoney: number;
  allInsideBuildZone: boolean;
}

export interface CableConnection {
  id: string;
  fromId: string;
  toId: string;
  ownerId: string;
}

export type CharacterSlotNumber = 1 | 2 | 3 | 4;

export interface BlueprintSpeakerNode {
  catalogId: string;
  dx: number;
  dy: number;
  dz: number;
  dRotY: number;
  scaleX?: number;
  scaleY?: number;
  scaleZ?: number;
  customScreenImage?: string;
  customSignText?: string;
  ledSignMode?: LedSignMode;
  ampBands?: AmpBand[];
}

export interface BlueprintCableEdge {
  fromIndex: number;
  toIndex: number;
}

export interface CharacterInventorySlotData {
  slot: CharacterSlotNumber;
  title: string;
  savedAt: number;
  totalWatts: number;
  totalPrice: number;
  nodes: BlueprintSpeakerNode[];
  cables: BlueprintCableEdge[];
}

export type CharacterSlotsMap = Record<CharacterSlotNumber, CharacterInventorySlotData | null>;

export interface MixerState {
  trackId: string;
  customTrackName?: string;
  isPlaying: boolean;
  masterVolume: number; // 0..1
  bassGain: number; // -12..+12 dB
  midGain: number; // -12..+12 dB
  trebleGain: number; // -12..+12 dB
  subCrossoverHz: number; // 50..220 Hz
  highCrossoverHz: number; // 1800..7500 Hz
  subBoost: boolean;
  customBassBoostUnlocked?: boolean;
  customBassBoostLevel?: number; // 0..10 (locked unless customBassBoostUnlocked)
  baseSpeakerDB?: number; // BuildData BaseSpeakerDB (default 15.0)
  speakerStackMultiplier?: number; // BuildData SpeakerStackMultiplier (default 3.5)
  manualOpenBands?: {
    low?: boolean;
    mid?: boolean;
    high?: boolean;
  };
  eqCurveGains?: number[]; // 7-band graphic/parametric EQ gains (-12..+12 dB)
  backgroundMode?: boolean;
  autoNextTrack?: boolean;
}

export interface EqCurvePreset {
  id: string;
  name: string;
  gains: number[]; // length 7 (-12..+12 dB)
  isFactory?: boolean;
  savedAt?: number;
}

export interface GraphicsSettings {
  preset: GraphicsPreset;
  resolutionScale: number; // 0.5 .. 1.0
  shadows: boolean;
  grassDensity: number; // 0.25 .. 1.0
  sunGlare: boolean;
  antiLagOptimizer: boolean;
  cameraShakeBlur: boolean;
  potatoMode?: boolean;
}

export type SpeakerListenZone = 'none' | 'front' | 'side' | 'behind';

export interface DirectionalAudioSnapshot {
  hasSpeakers: boolean;
  distance: number;
  frontDot: number; // -1 (behind) .. 0 (side) .. +1 (front)
  directivity: number; // 0.22 (behind) .. 0.68 (side) .. 1.0 (front)
  gain: number; // combined distance * directivity gain (0..1)
  lowpassHz: number; // 1400 Hz behind .. 6800 Hz side .. 18000 Hz front
  zone: SpeakerListenZone;
}

export interface AudioSettings {
  masterVolume: number; // 0..1
  bgmVolume: number; // 0..1
  rigVolume: number; // 0..1
  voiceVolume: number; // 0..1
  muted: boolean;
  vehicleMuted?: boolean;
}

export type TouchControlsMode = 'auto' | 'always' | 'off';
export type MobileWalkControlStyle = 'joystick' | 'dpad';

export interface ControlSettings {
  mouseSensitivity: number; // 0.3 .. 2.0
  invertY: boolean;
  keyForward: string;
  keyBackward: string;
  keyLeft: string;
  keyRight: string;
  keyJump: string;
  keySprint: string;
  keyVoice: string;
  touchControlsMode?: TouchControlsMode;
  mobileWalkControlStyle?: MobileWalkControlStyle;
}

export interface GameSettings {
  graphics: GraphicsSettings;
  audio: AudioSettings;
  controls: ControlSettings;
  worldTimeMode?: WorldTimeMode;
  manualWorldTimeMinutes?: number;
}

export type ShopItemId =
  | 'rainbow_nameplate'
  | 'bass_boost'
  | 'vip_golden_aura'
  | 'vip_vehicle_pack'
  | 'tycoon_cash_pack'
  | 'legend_bundle';

export interface ShopPurchaseReceipt {
  orderId: string;
  itemId: ShopItemId;
  itemName?: string;
  amountBaht: number;
  voucherId: string;
  txRef?: string;
  verifiedAt: number;
}

export interface PlayerStoreEntitlements {
  rainbowNameplateUnlocked: boolean;
  bassBoostUnlocked: boolean;
  vipGoldenAuraUnlocked: boolean;
  vipVehiclePackUnlocked: boolean;
  purchasedItemIds: ShopItemId[];
  purchaseHistory: ShopPurchaseReceipt[];
}

export type CharacterGender = 'male' | 'female';
export type CharacterSkinTone = 'fair' | 'warm' | 'tan' | 'deep';
export type CharacterEyeColor = 'amber' | 'obsidian' | 'sky' | 'emerald' | 'violet';
export type CharacterFaceExpression = 'confident' | 'happy' | 'cool';
export type CharacterHairStyle = 'undercut' | 'spiky' | 'long_flow' | 'ponytail' | 'bob';
export type CharacterShirtStyle = 'tech_vest' | 'hoodie' | 'polo' | 'crop_jacket';
export type CharacterPantsStyle = 'cargo' | 'jeans' | 'shorts' | 'skirt_leggings';
export type CharacterShoeStyle = 'sneakers' | 'hightops' | 'boots';

export interface CharacterAppearance {
  gender: CharacterGender;
  skinTone: CharacterSkinTone;
  eyeColor: CharacterEyeColor;
  faceExpression: CharacterFaceExpression;
  hairStyle: CharacterHairStyle;
  hairColor: string;
  shirtStyle: CharacterShirtStyle;
  shirtColor: string;
  pantsStyle: CharacterPantsStyle;
  pantsColor: string;
  shoeStyle: CharacterShoeStyle;
  shoeColor: string;
}

export interface RemotePlayerState {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  speed: number;
  isGrounded: boolean;
  speaking: boolean;
  rainbowNameplate?: boolean;
  vipAura?: boolean;
  holdingPhone?: boolean;
  phoneCameraFacing?: PhoneCameraFacing;
  appearance?: CharacterAppearance;
}

export type ChatScope = 'room' | 'global';

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  scope?: ChatScope;
  roomId?: string;
  roomName?: string;
}

export interface ServerOnlinePlayerEntry {
  id: string;
  name: string;
  color: string;
  roomId: string;
  roomName: string;
}

export type DrumHitCadence = 'idle' | 'slow' | 'normal' | 'rapid';

export interface AudioMeterSnapshot {
  sub: number; // 0..1
  mid: number; // 0..1
  high: number; // 0..1
  peak: number; // 0..1
  kick?: number; // 0..1 decaying kick-drum onset impulse
  kickHit?: boolean; // true on frames where a kick transient just fired
  sustainedSub?: number; // 0..1 long sustained bass hold for hot-red VU pinning
  drum?: number; // 0..1 combined bass-kick & snare/tom drum hit envelope
  drumHit?: boolean; // true on frames where any kick or drum strike fired
  drumCadence?: DrumHitCadence; // idle / slow ("ตีช้า") / normal / rapid ("ตีหลายครั้ง")
  drumHitCount?: number; // cumulative detected drum hits for multi-hit tracking
  vocalOnly?: boolean; // true when singing voice plays without bass or drum instrumentation
  music?: number; // 0..1 instrument / rhythm accompaniment energy (for ML band)
  vocal?: number; // 0..1 singing vocal formant energy (for MH band)
  shaker?: number; // 0..1 high-frequency shaker / tambourine / hi-hat shake transients (for HI band)
}

export interface AmpBandTotalsMap {
  Low: number;
  Mid: number;
  Horn: number;
  High: number;
}

export interface AmpChannelVuStatus {
  band: AmpBand;
  allocatedRms: number;
  bandLoadRatio: number;
  loadZone: AmpLoadZone;
  vuLevel: number; // 0..1
  clip: boolean;
}

export interface AmpUnitAnalysis {
  speakerId: string;
  catalogId: string;
  totalRms: number;
  bands: AmpBand[];
  isAssigned: boolean;
  isSplitDual: boolean;
  leftChannel: AmpChannelVuStatus;
  rightChannel: AmpChannelVuStatus;
}

export interface RigPowerAmplification {
  placedAmpCount: number;
  ampCount: number;
  ampTotalWatts: number;
  midHighCount: number;
  subCount: number;
  speakerTotalWatts: number;
  loudnessGain: number;
  bassPunchBoost: number;
  bassShelfBoostDb: number;
  splDb: number;
  ampTotals: AmpBandTotalsMap;
  speakerTotals: AmpBandTotalsMap;
  dominantLoadRatio: number;
  dominantLoadZone: AmpLoadZone;
  overdriveAmount: number; // 0..1
  ampStackDistortion: number; // 0..1 progressive breakup as more power amps are stacked
  headroomOutputScale: number;
  vuResponseSpeed: number;
  baseSpeakerDB: number;
  speakerStackMultiplier: number;
  loudestSingleSpeakerDB: number;
  stackSpeakerCount: number;
  maxPossibleDB: number;
  ampUnits: Record<string, AmpUnitAnalysis>;
}

export interface RemoteRigAudioState {
  playerId: string;
  playerName: string;
  mixer: MixerState;
  updatedAt: number;
}

export interface CustomServerSummary {
  id: string;
  serverName: string;
  hostIp: string;
  port: number;
  hasPassword: boolean;
  maxPlayers: number;
  playerCount: number;
  description: string;
  ownerName: string;
  isDefault?: boolean;
  createdAt: number;
}

export interface CreateServerPayload {
  serverName: string;
  hostIp: string;
  port: number;
  password?: string;
  maxPlayers: number;
  description?: string;
  ownerName?: string;
}

export type RiceHarvestGrade = 'perfect' | 'good' | 'normal';

export interface RiceFieldWorkSnapshot {
  inZone: boolean;
  nearRipeClump: boolean;
  nearestClumpId: number | null;
  ripeCount: number;
  totalClumps: number;
  harvestedCount: number;
  sessionEarnings: number;
  combo: number;
  maxCombo: number;
  perfectHits: number;
  sessionDurationSec: number;
  timingCursor: number; // 0..1 oscillating timing marker
  isSwinging: boolean;
  lastCutGrade: RiceHarvestGrade | null;
  lastCutPayout: number;
  lastCutSeq: number;
}

export interface RiceFieldShiftSummary {
  harvestedCount: number;
  totalEarnings: number;
  perfectHits: number;
  maxCombo: number;
  durationSec: number;
}

export type PhoneSide = 'left' | 'right';
export type PhoneCameraFacing = 'back' | 'front';
export type PhoneAppId = 'home' | 'messages' | 'settings' | 'decibel' | 'camera' | 'gallery';
export type PhoneWallpaperId = 'attached' | 'midnight' | 'amber_studio';

export interface PhoneSettings {
  side: PhoneSide;
  brightness: number; // 0.45 .. 1.0
  wallpaperId: PhoneWallpaperId;
  show3dPhoneInHand: boolean;
  cameraGrid: boolean;
  shutterSound: boolean;
  scale: number; // 0.85 .. 1.15
}

export interface PhonePhotoItem {
  id: string;
  dataUrl: string;
  facing: PhoneCameraFacing;
  takenAt: number;
  splDb?: number;
}

export type TeamVisibility = 'public' | 'private';
export type TeamMemberRole = 'owner' | 'admin' | 'member';
export type TeamModerationAction =
  | 'timeout'
  | 'untimeout'
  | 'suspend'
  | 'unsuspend'
  | 'ban'
  | 'unban'
  | 'promote_admin'
  | 'demote_admin';

export interface TeamMemberEntry {
  clientId: string;
  name: string;
  role: TeamMemberRole;
  joinedAt: number;
  timedOutUntil?: number | null;
  suspendedUntil?: number | null;
  isOnline?: boolean;
}

export interface TeamBanEntry {
  clientId: string;
  name: string;
  bannedAt: number;
  bannedBy: string;
}

export interface TeamChatMessage {
  id: string;
  teamId: string;
  senderClientId: string;
  senderName: string;
  senderRole: TeamMemberRole;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

export interface SoundTeamSummary {
  id: string;
  name: string;
  visibility: TeamVisibility;
  hasPassword: boolean;
  discordUrl?: string;
  logoDataUrl?: string;
  maxMembers: number;
  memberCount: number;
  ownerClientId: string;
  ownerName: string;
  createdAt: number;
  inviteCode: string;
}

export interface SoundTeamDetail extends SoundTeamSummary {
  members: TeamMemberEntry[];
  bannedMembers: TeamBanEntry[];
  chat: TeamChatMessage[];
  requiresJoin?: boolean;
}

export interface CreateTeamPayload {
  name: string;
  password?: string;
  discordUrl?: string;
  visibility: TeamVisibility;
  logoDataUrl?: string;
  maxMembers: number;
  ownerClientId: string;
  ownerName: string;
  paidFee?: number;
}


