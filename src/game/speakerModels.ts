import * as THREE from 'three';
import {
  CLASSIC_VU_GREEN_HEX,
  CLASSIC_VU_RED_HEX,
  CLASSIC_VU_YELLOW_HEX,
  DEFAULT_LED_SIGN_MODE,
  DEFAULT_LED_SIGN_TEXT,
  RAHAM_DRIVER_SPECS,
  TEAM_AUDIO_4CH_SEGMENTS,
  VICTORY_GORILLA_LOGO_URL,
  computeRainbowLedState,
  computeVictoryRainbowRingColorHsl,
  getCatalogItem,
  getChatriVuLedPalette,
  getClassicVuLedPalette,
  getQSoundVuLedPalette,
  getTeamAudioVuLedPalette,
  isAnimatedSpeakerDriverCatalogId,
  sanitizeLedSignMode,
  sanitizeLedSignText,
} from './catalog';
import type { ProceduralTexturePack } from './textures';
import type { AudioMeterSnapshot, LedSignMode, SpeakerCategory } from './types';

export interface AnimatedLightRig {
  type:
    | 'par_led'
    | 'moving_beam'
    | 'outdoor_cinema'
    | 'thai_flag'
    | 'single_beat_bar'
    | 'led_marquee_sign'
    | 'raham_driver'
    | 'butterfly_rainbow'
    | 'horizontal_rainbow'
    | 'starburst_rainbow'
    | 'equalizer_rainbow'
    | 'scanner_rainbow'
    | 'victory_rainbow_rings'
    | 'pm2009_peak_hold'
    | 'fir26_dsp_meters'
    | 'ugy25ks_generator'
    | 'nexon_wartech_neon'
    | 'aek_sound_3d_neon'
    | 'amp_fan_spin'
    | 'suttirax_vu_meters';
  ampFanBlades?: THREE.Object3D[];
  neonWhiteMat?: THREE.MeshStandardMaterial;
  neonRedMat?: THREE.MeshStandardMaterial;
  neonAmberMat?: THREE.MeshStandardMaterial;
  aekYellowMat?: THREE.MeshStandardMaterial;
  aekOrangeMat?: THREE.MeshStandardMaterial;
  aekRedMat?: THREE.MeshStandardMaterial;
  aekSubMat?: THREE.MeshStandardMaterial;
  aekHaloMat?: THREE.MeshStandardMaterial;
  panPivot?: THREE.Object3D;
  tiltPivot?: THREE.Object3D;
  beamMat?: THREE.MeshBasicMaterial;
  innerBeamMat?: THREE.MeshBasicMaterial;
  washHaloMat?: THREE.MeshBasicMaterial;
  pointLight?: THREE.PointLight;
  lensMats: THREE.MeshStandardMaterial[];
  waveShaderUniform?: { value: number };
  screenShaderUniform?: { value: number };
  screenMat?: THREE.MeshStandardMaterial;
  cinemaMesh?: THREE.Mesh;
  defaultScreenMat?: THREE.MeshStandardMaterial;
  customScreenMat?: THREE.MeshStandardMaterial;
  customScreenTexture?: THREE.Texture;
  appliedCustomImageUrl?: string;
  marqueeBulbMats?: THREE.MeshStandardMaterial[];
  ledSignCanvas?: HTMLCanvasElement;
  ledSignTexture?: THREE.CanvasTexture;
  ledSignMat?: THREE.MeshStandardMaterial;
  ledSignText?: string;
  ledSignMode?: LedSignMode;
  ledSignLastDrawTime?: number;
  driverConeGroup?: THREE.Object3D;
  driverShowcaseGroup?: THREE.Object3D;
  driverType?: 'woofer' | 'tweeter';
  driverInches?: number;
  rainbowLedMesh?: THREE.InstancedMesh;
  rainbowLedMeta?: Array<{
    nx: number;
    ny: number;
    dist: number;
    angle: number;
    isBorder?: boolean;
    col?: number;
    row?: number;
    ringIndex?: number;
  }>;
  scannerHeads?: THREE.Object3D[];
  scannerBeams?: THREE.MeshBasicMaterial[];
  pm2009BandColumns?: THREE.MeshStandardMaterial[][][];
  fir26InputCols?: THREE.MeshStandardMaterial[][];
  fir26OutputCols?: THREE.MeshStandardMaterial[][];
  fir26LcdMat?: THREE.MeshStandardMaterial;
  fir26ButtonMats?: THREE.MeshStandardMaterial[];
  suttiraxBandRows?: THREE.MeshStandardMaterial[][];
  suttiraxPowerLedMat?: THREE.MeshStandardMaterial;
  generatorChassisGroup?: THREE.Object3D;
  exhaustSmokeGroup?: THREE.Group;
  exhaustSmokeParticles?: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    active: boolean;
    age: number;
    maxAge: number;
    vx: number;
    vy: number;
    vz: number;
    baseScale: number;
    darkness: number;
  }>;
  smokeEmitAcc?: number;
  phaseOffset: number;
}

export interface SpeakerVisualRig {
  group: THREE.Group;
  cones: THREE.Object3D[];
  ledMaterials: THREE.MeshStandardMaterial[];
  ampLeftLedMaterials?: THREE.MeshStandardMaterial[];
  ampRightLedMaterials?: THREE.MeshStandardMaterial[];
  ampFourChannelLedMaterials?: [
    THREE.MeshStandardMaterial[],
    THREE.MeshStandardMaterial[],
    THREE.MeshStandardMaterial[],
    THREE.MeshStandardMaterial[],
  ];
  ampAccentLedMaterials?: THREE.MeshStandardMaterial[];
  singleBeatLedMaterials?: THREE.MeshStandardMaterial[];
  selectionBox: THREE.LineSegments;
  cableAnchorLocal: THREE.Vector3;
  category: SpeakerCategory;
  animatedLightRig?: AnimatedLightRig;
}

export class SpeakerModelFactory {
  private matBlackDuratex: THREE.MeshStandardMaterial;
  private matDarkInterior: THREE.MeshStandardMaterial;
  private matCHBlue: THREE.MeshStandardMaterial;
  private matBrushedMetal: THREE.MeshStandardMaterial;
  private matChrome: THREE.MeshStandardMaterial;
  private matConePaper: THREE.MeshStandardMaterial;
  private matConeSurround: THREE.MeshStandardMaterial;
  private matHexGrille: THREE.MeshStandardMaterial;
  private matWartechBadge: THREE.MeshStandardMaterial;
  private matNexonBadge: THREE.MeshStandardMaterial;
  private matCHBadge: THREE.MeshStandardMaterial;
  private matGipDecal: THREE.MeshStandardMaterial;
  private matMeowFront: THREE.MeshStandardMaterial;
  private matUAcBadge: THREE.MeshStandardMaterial;
  private matUAcSide: THREE.MeshStandardMaterial;
  private matAmpFace: THREE.MeshStandardMaterial;
  private matContactShadow: THREE.MeshBasicMaterial;
  private matGoldAccent: THREE.MeshStandardMaterial;
  private matSpeakonBlue: THREE.MeshStandardMaterial;
  private matGlossWhite: THREE.MeshStandardMaterial;
  private matTamumiRed: THREE.MeshStandardMaterial;
  private matTamumiCone: THREE.MeshStandardMaterial;
  private matNexonTurboCap: THREE.MeshStandardMaterial;
  private matNexonRearSpec: THREE.MeshStandardMaterial;
  private matDXCutoutFin: THREE.MeshStandardMaterial;
  private matGalvTruss: THREE.MeshStandardMaterial;
  private matMarqueeBanner: THREE.MeshStandardMaterial;
  private matTealGeneratorCanopy: THREE.MeshStandardMaterial;
  private matGeneratorCharcoal: THREE.MeshStandardMaterial;
  private matSaHornDecal: THREE.MeshStandardMaterial;
  private matSaDriverCap: THREE.MeshStandardMaterial;
  private matGenSideFascia: THREE.MeshStandardMaterial;
  private matGenControlPanel: THREE.MeshStandardMaterial;
  private matScaffoldNavy: THREE.MeshStandardMaterial;
  private matChatriSideSticker: THREE.MeshStandardMaterial;
  private matVictoryMaxOnnutPlaque: THREE.MeshStandardMaterial;
  private matVictoryBottomPlaque: THREE.MeshStandardMaterial;
  private matVictoryWhiteBezel: THREE.MeshStandardMaterial;
  private matVictoryGorillaDustcap: THREE.MeshStandardMaterial;
  private matStomZombieCenter: THREE.MeshStandardMaterial;
  private matPhitoonCenter: THREE.MeshStandardMaterial;
  private matEkachaiStencil: THREE.MeshStandardMaterial;
  private matGreenTurboGloss: THREE.MeshStandardMaterial;
  private matAluminumTrim: THREE.MeshStandardMaterial;
  private matAddNoeySlate: THREE.MeshStandardMaterial;
  private matAddNoeyFullSystemBadge: THREE.MeshStandardMaterial;
  private matCastBasket: THREE.MeshStandardMaterial;
  private matFerriteMagnet: THREE.MeshStandardMaterial;
  private matStageModularDeck: THREE.MeshStandardMaterial;
  private matTeamAudioHexGrille: THREE.MeshStandardMaterial;
  private matAmpFaces = new Map<string, THREE.MeshStandardMaterial>();

  constructor(private tex: ProceduralTexturePack) {
    this.matBlackDuratex = new THREE.MeshStandardMaterial({
      color: 0x1a1d23,
      roughness: 0.86,
      metalness: 0.08,
      bumpMap: tex.duratexBump,
      bumpScale: 0.018,
    });
    this.matDarkInterior = new THREE.MeshStandardMaterial({
      color: 0x0c0e12,
      roughness: 0.92,
      metalness: 0.05,
    });
    this.matCHBlue = new THREE.MeshStandardMaterial({
      color: 0x11227c,
      roughness: 0.56,
      metalness: 0.16,
      bumpMap: tex.duratexBump,
      bumpScale: 0.01,
    });
    this.matBrushedMetal = new THREE.MeshStandardMaterial({
      color: 0x262c36,
      roughness: 0.36,
      metalness: 0.78,
    });
    this.matChrome = new THREE.MeshStandardMaterial({
      color: 0xdbe3ee,
      roughness: 0.16,
      metalness: 0.94,
    });
    this.matConePaper = new THREE.MeshStandardMaterial({
      color: 0x1c1f26,
      roughness: 0.78,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });
    this.matConeSurround = new THREE.MeshStandardMaterial({
      color: 0x0e1014,
      roughness: 0.42,
      metalness: 0.1,
    });
    this.matHexGrille = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.hexGrilleAlbedo,
      alphaMap: tex.hexGrilleAlpha,
      alphaTest: 0.4,
      roughness: 0.42,
      metalness: 0.72,
      side: THREE.DoubleSide,
    });
    this.matTeamAudioHexGrille = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.teamAudioHexAlbedo,
      alphaMap: tex.teamAudioHexAlpha,
      alphaTest: 0.4,
      roughness: 0.38,
      metalness: 0.74,
      side: THREE.DoubleSide,
    });
    this.matWartechBadge = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.wartechBadge,
      roughness: 0.32,
      metalness: 0.5,
    });
    this.matNexonBadge = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.nexonBadge,
      roughness: 0.32,
      metalness: 0.5,
    });
    this.matCHBadge = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.chAudioBadge,
      roughness: 0.28,
      metalness: 0.65,
    });
    this.matGipDecal = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.gipOutline,
      transparent: true,
      roughness: 0.4,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.matMeowFront = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.meowEngrave,
      bumpMap: tex.duratexBump,
      bumpScale: 0.02,
      roughness: 0.82,
      metalness: 0.1,
    });
    this.matUAcBadge = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.uAcousticBadge,
      roughness: 0.3,
      metalness: 0.5,
    });
    this.matUAcSide = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.uAcousticSide,
      roughness: 0.72,
      metalness: 0.15,
    });
    this.matAmpFace = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.wartechAmpFace,
      roughness: 0.3,
      metalness: 0.6,
    });
    this.matContactShadow = new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    });
    this.matGoldAccent = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.28,
      metalness: 0.82,
    });
    this.matSpeakonBlue = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.35,
      metalness: 0.35,
    });
    this.matGlossWhite = new THREE.MeshStandardMaterial({
      color: 0xf4f7fb,
      roughness: 0.18,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    this.matTamumiRed = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.46,
      metalness: 0.12,
      bumpMap: tex.duratexBump,
      bumpScale: 0.012,
    });
    this.matTamumiCone = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.tamumiConeTex,
      roughness: 0.62,
      metalness: 0.16,
      side: THREE.DoubleSide,
    });
    this.matNexonTurboCap = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.nexonTurboCap,
      roughness: 0.25,
      metalness: 0.3,
    });
    this.matNexonRearSpec = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.nexonRearSpec,
      roughness: 0.38,
      metalness: 0.08,
    });
    this.matDXCutoutFin = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.dxCutoutAlbedo,
      alphaMap: tex.dxCutoutAlpha,
      alphaTest: 0.5,
      roughness: 0.86,
      metalness: 0.08,
      bumpMap: tex.duratexBump,
      bumpScale: 0.016,
      side: THREE.DoubleSide,
    });
    this.matGalvTruss = new THREE.MeshStandardMaterial({
      color: 0xb8c4d4,
      roughness: 0.3,
      metalness: 0.82,
    });
    this.matMarqueeBanner = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.cinemaMarqueeBanner,
      roughness: 0.38,
      metalness: 0.15,
      emissive: 0x551212,
      emissiveIntensity: 0.35,
    });
    this.matTealGeneratorCanopy = new THREE.MeshStandardMaterial({
      color: 0x00a5b7,
      roughness: 0.36,
      metalness: 0.22,
    });
    this.matGeneratorCharcoal = new THREE.MeshStandardMaterial({
      color: 0x2d323b,
      roughness: 0.56,
      metalness: 0.42,
    });
    this.matSaHornDecal = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.saHornLogoDecal,
      transparent: true,
      alphaTest: 0.25,
      roughness: 0.22,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      side: THREE.DoubleSide,
    });
    this.matSaDriverCap = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.saDriverCap,
      roughness: 0.32,
      metalness: 0.28,
    });
    this.matGenSideFascia = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.generatorCanopySide,
      roughness: 0.34,
      metalness: 0.2,
    });
    this.matGenControlPanel = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.generatorControlPanel,
      roughness: 0.35,
      metalness: 0.22,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.35,
    });
    this.matScaffoldNavy = new THREE.MeshStandardMaterial({
      color: 0x17356e,
      roughness: 0.42,
      metalness: 0.62,
    });
    this.matChatriSideSticker = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.chatriSideSticker,
      roughness: 0.38,
      metalness: 0.08,
    });
    this.matVictoryMaxOnnutPlaque = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.victoryMaxOnnutPlaque,
      roughness: 0.3,
      metalness: 0.25,
    });
    this.matVictoryBottomPlaque = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.victoryBottomPlaque,
      roughness: 0.3,
      metalness: 0.28,
    });
    this.matVictoryWhiteBezel = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      map: tex.victoryWhiteBezelGrain,
      bumpMap: tex.victoryWhiteBezelGrain,
      bumpScale: 0.006,
      roughness: 0.44,
      metalness: 0.18,
    });
    this.matVictoryGorillaDustcap = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.victoryGorillaDustcap,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex.victoryGorillaDustcap,
      emissiveIntensity: 0.42,
      roughness: 0.24,
      metalness: 0.14,
    });
    this.matStomZombieCenter = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.stomZombieCenter,
      bumpMap: tex.duratexBump,
      bumpScale: 0.015,
      roughness: 0.82,
      metalness: 0.12,
    });
    this.matPhitoonCenter = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.phitoonCenterPlate,
      bumpMap: tex.duratexBump,
      bumpScale: 0.02,
      roughness: 0.84,
      metalness: 0.1,
    });
    this.matEkachaiStencil = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.ekachaiStencil,
      transparent: true,
      alphaTest: 0.1,
      roughness: 0.65,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.matGreenTurboGloss = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.22,
      metalness: 0.12,
    });
    this.matAluminumTrim = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.24,
      metalness: 0.86,
    });
    this.matAddNoeySlate = new THREE.MeshStandardMaterial({
      color: 0x2c3240,
      roughness: 0.78,
      metalness: 0.14,
      bumpMap: tex.duratexBump,
      bumpScale: 0.014,
    });
    this.matAddNoeyFullSystemBadge = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.addNoeyFullSystemBadge,
      roughness: 0.28,
      metalness: 0.35,
    });
    this.matCastBasket = new THREE.MeshStandardMaterial({
      color: 0x3b4252,
      roughness: 0.38,
      metalness: 0.74,
    });
    this.matFerriteMagnet = new THREE.MeshStandardMaterial({
      color: 0x1e222b,
      roughness: 0.56,
      metalness: 0.35,
    });
    if (typeof window !== 'undefined') {
      const loader = new THREE.TextureLoader();
      loader.load(
        VICTORY_GORILLA_LOGO_URL,
        (loadedTex) => {
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          loadedTex.anisotropy = 4;
          loadedTex.needsUpdate = true;
          this.matVictoryGorillaDustcap.map = loadedTex;
          this.matVictoryGorillaDustcap.emissiveMap = loadedTex;
          this.matVictoryGorillaDustcap.needsUpdate = true;
        },
        undefined,
        () => {
          // Keep crisp procedural VICTORY gorilla fallback texture
        },
      );
    }
    for (const [id, map] of Object.entries(tex.ampFaces)) {
      this.matAmpFaces.set(
        id,
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map,
          roughness: 0.32,
          metalness: 0.45,
        }),
      );
    }

    const deckCanvas = document.createElement('canvas');
    deckCanvas.width = 512;
    deckCanvas.height = 512;
    const dCtx = deckCanvas.getContext('2d');
    if (dCtx) {
      dCtx.fillStyle = '#1b1f26';
      dCtx.fillRect(0, 0, 512, 512);
      // Anti-slip diamond-crosshatch micro texture
      dCtx.strokeStyle = 'rgba(255,255,255,0.045)';
      dCtx.lineWidth = 1;
      for (let i = -512; i < 1024; i += 14) {
        dCtx.beginPath();
        dCtx.moveTo(i, 0);
        dCtx.lineTo(i + 512, 512);
        dCtx.stroke();
        dCtx.beginPath();
        dCtx.moveTo(i + 512, 0);
        dCtx.lineTo(i, 512);
        dCtx.stroke();
      }
      // Subtle specular plywood grain variation per 4x2 modular panel
      const cols = 4;
      const rows = 2;
      const pw = 512 / cols;
      const ph = 512 / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          dCtx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.05)';
          dCtx.fillRect(c * pw + 2, r * ph + 2, pw - 4, ph - 4);
        }
      }
      // Crisp 4x2 modular panel seam lines with slim aluminum edge highlight
      dCtx.strokeStyle = '#090b0f';
      dCtx.lineWidth = 5;
      for (let c = 1; c < cols; c++) {
        dCtx.beginPath();
        dCtx.moveTo(c * pw, 0);
        dCtx.lineTo(c * pw, 512);
        dCtx.stroke();
      }
      for (let r = 1; r < rows; r++) {
        dCtx.beginPath();
        dCtx.moveTo(0, r * ph);
        dCtx.lineTo(512, r * ph);
        dCtx.stroke();
      }
      dCtx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
      dCtx.lineWidth = 1.5;
      for (let c = 1; c < cols; c++) {
        dCtx.beginPath();
        dCtx.moveTo(c * pw, 0);
        dCtx.lineTo(c * pw, 512);
        dCtx.stroke();
      }
      for (let r = 1; r < rows; r++) {
        dCtx.beginPath();
        dCtx.moveTo(0, r * ph);
        dCtx.lineTo(512, r * ph);
        dCtx.stroke();
      }
    }
    const deckTex = new THREE.CanvasTexture(deckCanvas);
    deckTex.colorSpace = THREE.SRGBColorSpace;
    deckTex.anisotropy = 4;
    deckTex.needsUpdate = true;
    this.matStageModularDeck = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: deckTex,
      bumpMap: tex.duratexBump,
      bumpScale: 0.014,
      roughness: 0.80,
      metalness: 0.08,
    });
  }

  public createSpeaker(catalogId: string, instanceId: string): SpeakerVisualRig {
    const item = getCatalogItem(catalogId);
    const [w, h, d] = item ? item.size : [0.9, 0.9, 0.9];
    const category = item ? item.category : 'sub';

    const root = new THREE.Group();
    root.userData = { speakerId: instanceId, catalogId };

    const cones: THREE.Object3D[] = [];
    const ledMaterials: THREE.MeshStandardMaterial[] = [];
    const ampLeftLedMaterials: THREE.MeshStandardMaterial[] = [];
    const ampRightLedMaterials: THREE.MeshStandardMaterial[] = [];
    const ampFourChannelLedMaterials: [
      THREE.MeshStandardMaterial[],
      THREE.MeshStandardMaterial[],
      THREE.MeshStandardMaterial[],
      THREE.MeshStandardMaterial[],
    ] = [[], [], [], []];
    const ampAccentLedMaterials: THREE.MeshStandardMaterial[] = [];
    const singleBeatLedMaterials: THREE.MeshStandardMaterial[] = [];
    let animatedLightRig: AnimatedLightRig | undefined;

    // Ground contact shadow flush at bottom
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.4, d * 1.4), this.matContactShadow);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.014;
    shadowPlane.userData.noShadow = true;
    root.add(shadowPlane);

    switch (catalogId) {
      case 'sub_dx_horn':
        this.buildDXFoldedHorn(root, w, h, d, cones);
        break;
      case 'sub_wartech_nexon':
        this.buildWartechNexon(root, w, h, d, cones);
        break;
      case 'sub_ch_gip':
        this.buildCHAudioGip(root, w, h, d, cones);
        break;
      case 'sub_meow_custom':
        this.buildMeowCustom(root, w, h, d, cones);
        break;
      case 'sub_uacoustic_satuk':
        this.buildUAcousticSatuk(root, w, h, d, cones);
        break;
      case 'sub_bandpass_compact':
        this.buildBandpassCompact(root, w, h, d, cones);
        break;
      case 'sub_ekachai_cinema_18':
        this.buildEkachaiCinema18(root, w, h, d, cones);
        break;
      case 'sub_ekachai_deep_21':
        this.buildEkachaiDeep21(root, w, h, d, cones);
        break;
      case 'sub_stom_zombie_21':
        this.buildStomZombie21(root, w, h, d, cones);
        break;
      case 'sub_green_chrome_21':
        this.buildGreenChromeSub21(root, w, h, d, cones);
        break;
      case 'sub_phitoon_inter_21':
        this.buildPhitoonInter21(root, w, h, d, cones);
        break;
      case 'sub_addnoey_impact_dual_12':
        this.buildAddNoeyImpactDual12(root, w, h, d, cones);
        break;
      case 'sub_addnoey_fad_dual_12':
        this.buildAddNoeyFadDual12(root, w, h, d, cones);
        break;
      case 'mid_nexon_turbo_horn':
        this.buildNexonTurboHorn(root, w, h, d, cones);
        break;
      case 'mid_sa_h514md_horn':
        this.buildSaH514MdHorn(root, w, h, d, cones);
        break;
      case 'mid_sa_double_round_horn':
        this.buildSaDoubleRoundHorn(root, w, h, d, cones);
        break;
      case 'mid_tamumi_8inch':
        this.buildTamumi8Inch(root, w, h, d, cones);
        break;
      case 'mid_line_array':
        this.buildLineArray(root, w, h, d, cones);
        break;
      case 'mid_pa_box':
        this.buildMidPABox(root, w, h, d, cones);
        break;
      case 'mid_horn_stack':
        this.buildMidHornStack(root, w, h, d, cones);
        break;
      case 'mid_addnoey_midlow_12':
        this.buildAddNoeyMidlow12(root, w, h, d, cones);
        break;
      case 'mid_addnoey_martin_8':
        this.buildAddNoeyMartin8(root, w, h, d, cones);
        break;
      case 'high_bullet_bar':
        this.buildBulletTweeterBar(root, w, h, d, cones);
        break;
      case 'high_horn_flare':
        this.buildCompressionHorn(root, w, h, d, cones);
        break;
      case 'full_victory_max_onnut30':
        animatedLightRig = this.buildVictoryMaxOnnutFullRange(root, instanceId, w, h, d, cones);
        break;
      case 'amp_wartech_1500':
        this.buildWartechAmp(
          root,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          singleBeatLedMaterials,
          ampLeftLedMaterials,
          ampRightLedMaterials,
        );
        break;
      case 'amp_wartech_8000rms':
        this.buildWartech8000Rms(
          root,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          singleBeatLedMaterials,
          ampLeftLedMaterials,
          ampRightLedMaterials,
        );
        break;
      case 'amp_wartech_5000rms':
        this.buildWartech5000Rms(
          root,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          singleBeatLedMaterials,
          ampLeftLedMaterials,
          ampRightLedMaterials,
        );
        break;
      case 'amp_wartech_3600rms':
        this.buildWartech3600Rms(
          root,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          singleBeatLedMaterials,
          ampLeftLedMaterials,
          ampRightLedMaterials,
        );
        break;
      case 'amp_dv_88d_3500w':
        this.buildDv88d3500W(
          root,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          singleBeatLedMaterials,
          ampLeftLedMaterials,
          ampRightLedMaterials,
        );
        break;
      case 'amp_praditcharoen_fet1000a':
        this.buildPraditcharoenFet1000a(
          root,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          ampLeftLedMaterials,
          ampRightLedMaterials,
        );
        break;
      case 'amp_praditcharoen_turbo5500':
        this.buildPraditcharoenTurbo5500(
          root,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          ampLeftLedMaterials,
          ampRightLedMaterials,
        );
        break;
      case 'amp_chatri_sound_h':
        this.buildChatriSoundHorizontal(
          root,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          singleBeatLedMaterials,
          ampLeftLedMaterials,
          ampRightLedMaterials,
        );
        break;
      case 'amp_chatri_sound_v':
        this.buildChatriSoundVertical(
          root,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          singleBeatLedMaterials,
          ampLeftLedMaterials,
          ampRightLedMaterials,
        );
        break;
      case 'amp_qsound_6500w':
        this.buildQSound6500W(
          root,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          singleBeatLedMaterials,
          ampLeftLedMaterials,
          ampRightLedMaterials,
        );
        break;
      case 'amp_taramps_hv160000':
        animatedLightRig = this.buildTarampsHv160000(
          root,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          singleBeatLedMaterials,
        );
        break;
      case 'amp_proeuro_i2000b':
        animatedLightRig = this.buildProeuroI2000b(
          root,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          singleBeatLedMaterials,
          ampLeftLedMaterials,
          ampRightLedMaterials,
        );
        break;
      case 'amp_team_audio_4ch':
        animatedLightRig = this.buildTeamAudio4Ch(
          root,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          singleBeatLedMaterials,
          ampLeftLedMaterials,
          ampRightLedMaterials,
          ampFourChannelLedMaterials,
        );
        break;
      case 'amp_wartech_cyber_td':
      case 'amp_aek_ab1800':
      case 'amp_proeuro_ma3000':
      case 'amp_tdk_td26':
      case 'amp_royal_k3600':
      case 'amp_nps_pa2000':
      case 'amp_wartech_3600vz':
      case 'amp_tafn_q10004':
      case 'amp_heritage_ha6500':
      case 'amp_heritage_ha3600':
      case 'amp_heritage_85k_pro':
        this.buildCustomProAmp(
          root,
          catalogId,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          singleBeatLedMaterials,
          ampLeftLedMaterials,
          ampRightLedMaterials,
        );
        break;
      case 'amp_rack_4u':
        this.buildAmpRack4U(
          root,
          w,
          h,
          d,
          ledMaterials,
          ampAccentLedMaterials,
          singleBeatLedMaterials,
          ampLeftLedMaterials,
          ampRightLedMaterials,
        );
        break;
      case 'other_soundvision_su990d':
        this.buildWirelessMicRack(root, catalogId, w, h, d, ledMaterials, false);
        break;
      case 'other_microtech_mt777s':
        this.buildWirelessMicRack(root, catalogId, w, h, d, ledMaterials, true);
        break;
      case 'other_heritage_h2020':
        this.buildHeritagePreAmp(root, catalogId, w, h, d, ledMaterials);
        break;
      case 'other_suttirax_precross':
        animatedLightRig = this.buildSuttiraxPreCross(root, instanceId, w, h, d);
        break;
      case 'deco_led_par_stage':
        animatedLightRig = this.buildLedParStage(root, instanceId, w, h, d);
        break;
      case 'deco_moving_beam':
        animatedLightRig = this.buildMovingBeam(root, instanceId, w, h, d);
        break;
      case 'deco_outdoor_cinema_screen':
        animatedLightRig = this.buildOutdoorCinemaScreen(root, instanceId, w, h, d);
        break;
      case 'deco_thai_flag':
        animatedLightRig = this.buildThaiFlagPole(root, instanceId, w, h, d);
        break;
      case 'deco_folding_x_table':
        this.buildFoldingXTable(root, w, h, d);
        break;
      case 'deco_truss_stage_stairs':
        this.buildTrussStageWithStairs(root, w, h, d);
        break;
      case 'deco_folding_x_stage':
        this.buildFoldingXStage(root, w, h, d);
        break;
      case 'deco_vu_tick_tower':
        this.buildVuTickTower(root, w, h, d, ledMaterials);
        break;
      case 'deco_single_tick_bar':
        animatedLightRig = this.buildSingleTickBar(root, instanceId, w, h, d, singleBeatLedMaterials);
        break;
      case 'deco_praditcharoen_pm2009':
        animatedLightRig = this.buildPraditcharoenPm2009(root, instanceId, w, h, d);
        break;
      case 'deco_aeksound_fir26':
        animatedLightRig = this.buildAekSoundFir26(root, instanceId, w, h, d);
        break;
      case 'deco_aek_pla225':
        this.buildAekPla225(root, w, h, d, ampAccentLedMaterials);
        break;
      case 'deco_white_crowd_barrier':
        this.buildWhiteCrowdBarrier(root, w, h, d);
        break;
      case 'deco_led_marquee_sign':
        animatedLightRig = this.buildLedMarqueeSign(root, instanceId, w, h, d);
        break;
      case 'deco_nexon_wartech_neon_sign':
        animatedLightRig = this.buildNexonWartechNeonSign(root, instanceId, w, h, d);
        break;
      case 'deco_aek_sound_3d_sign':
        animatedLightRig = this.buildAekSound3dSign(root, instanceId, w, h, d);
        break;
      case 'deco_neon_sign_chanchai_wartech':
      case 'deco_neon_sign_film_fourth':
      case 'deco_neon_sign_wairun_furniture':
        animatedLightRig = this.buildThaiNeonTrussSign(root, catalogId, instanceId, w, h, d);
        break;
      case 'deco_butterfly_rainbow_led':
        animatedLightRig = this.buildButterflyRainbowLed(root, instanceId, w, h, d);
        break;
      case 'deco_horizontal_rainbow_led':
        animatedLightRig = this.buildHorizontalRainbowLed(root, instanceId, w, h, d);
        break;
      case 'deco_rainbow_starburst_bar':
        animatedLightRig = this.buildRainbowStarburstBar(root, instanceId, w, h, d);
        break;
      case 'deco_rainbow_equalizer_wall':
        animatedLightRig = this.buildRainbowEqualizerWall(root, instanceId, w, h, d);
        break;
      case 'deco_rainbow_laser_scanner':
        animatedLightRig = this.buildRainbowLaserScanner(root, instanceId, w, h, d);
        break;
      case 'deco_ugy25ks_generator':
        animatedLightRig = this.buildUgy25ksGenerator(root, instanceId, w, h, d);
        break;
      case 'block_steel_truss':
        this.buildBlockSteelTruss(root, w, h, d);
        break;
      case 'block_diamond_plate_deck':
        this.buildBlockDiamondPlateDeck(root, w, h, d);
        break;
      case 'block_stage_riser':
        this.buildBlockStageRiser(root, w, h, d);
        break;
      case 'block_acrylic_neon_frame':
        this.buildBlockAcrylicNeonFrame(root, w, h, d, ledMaterials);
        break;
      case 'block_scaffolding':
        this.buildBlockScaffolding(root, w, h, d);
        break;
      default:
        if (isAnimatedSpeakerDriverCatalogId(catalogId)) {
          animatedLightRig = this.buildRahamDriverDecoration(root, catalogId, instanceId, w, h, d, cones);
        } else if (catalogId.startsWith('block_')) {
          this.buildBlockSteelTruss(root, w, h, d);
        } else {
          this.buildDXFoldedHorn(root, w, h, d, cones);
        }
        break;
    }

    // Add rear Speakon/DMX terminal jack plate on audio cabinets & amps (not tables, flags, movie screens, signs, generators, drivers, rainbow lights, or structural blocks)
    if (
      catalogId !== 'deco_thai_flag' &&
      catalogId !== 'deco_outdoor_cinema_screen' &&
      catalogId !== 'deco_folding_x_table' &&
      catalogId !== 'deco_truss_stage_stairs' &&
      catalogId !== 'deco_folding_x_stage' &&
      catalogId !== 'deco_led_marquee_sign' &&
      catalogId !== 'deco_nexon_wartech_neon_sign' &&
      catalogId !== 'deco_aek_sound_3d_sign' &&
      catalogId !== 'deco_neon_sign_chanchai_wartech' &&
      catalogId !== 'deco_neon_sign_film_fourth' &&
      catalogId !== 'deco_neon_sign_wairun_furniture' &&
      catalogId !== 'deco_butterfly_rainbow_led' &&
      catalogId !== 'deco_horizontal_rainbow_led' &&
      catalogId !== 'deco_rainbow_starburst_bar' &&
      catalogId !== 'deco_rainbow_equalizer_wall' &&
      catalogId !== 'deco_rainbow_laser_scanner' &&
      catalogId !== 'deco_ugy25ks_generator' &&
      catalogId !== 'amp_wartech_3600rms' &&
      catalogId !== 'amp_proeuro_i2000b' &&
      catalogId !== 'amp_team_audio_4ch' &&
      !isAnimatedSpeakerDriverCatalogId(catalogId) &&
      !catalogId.startsWith('block_')
    ) {
      const jackPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.02), this.matBrushedMetal);
      jackPlate.position.set(0, Math.min(0.24, h * 0.45), -d * 0.5 - 0.008);
      root.add(jackPlate);
      const speakonRing = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.025, 12), this.matSpeakonBlue);
      speakonRing.rotation.x = Math.PI / 2;
      speakonRing.position.set(0, Math.min(0.24, h * 0.45), -d * 0.5 - 0.016);
      root.add(speakonRing);
    }

    // Enable shadow casting/receiving on solid meshes (skip translucent volumetric beam cones & halos!)
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && obj !== shadowPlane) {
        const allowShadow = !obj.userData?.noShadow;
        obj.castShadow = allowShadow;
        obj.receiveShadow = allowShadow;
        obj.userData.speakerId = instanceId;
      }
    });

    // Wireframe selection highlight box (hidden until selected)
    const edgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.08, h + 0.08, d + 0.08));
    const selMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.95 });
    const selectionBox = new THREE.LineSegments(edgesGeo, selMat);
    selectionBox.position.y = h * 0.5;
    selectionBox.visible = false;
    root.add(selectionBox);

    return {
      group: root,
      cones,
      ledMaterials,
      ampLeftLedMaterials: ampLeftLedMaterials.length > 0 ? ampLeftLedMaterials : undefined,
      ampRightLedMaterials: ampRightLedMaterials.length > 0 ? ampRightLedMaterials : undefined,
      ampFourChannelLedMaterials: ampFourChannelLedMaterials.some((col) => col.length > 0)
        ? ampFourChannelLedMaterials
        : undefined,
      ampAccentLedMaterials: ampAccentLedMaterials.length > 0 ? ampAccentLedMaterials : undefined,
      singleBeatLedMaterials: singleBeatLedMaterials.length > 0 ? singleBeatLedMaterials : undefined,
      selectionBox,
      cableAnchorLocal: new THREE.Vector3(0, Math.min(0.24, h * 0.45), -d * 0.5 - 0.03),
      category,
      animatedLightRig,
    };
  }

  public updateCinemaScreenImage(rig: SpeakerVisualRig, imageUrl?: string): void {
    const lr = rig.animatedLightRig;
    if (!lr || lr.type !== 'outdoor_cinema' || !lr.cinemaMesh || !lr.defaultScreenMat) return;
    const normalizedUrl = imageUrl && imageUrl.trim() ? imageUrl.trim() : undefined;
    if (lr.appliedCustomImageUrl === normalizedUrl) return;
    lr.appliedCustomImageUrl = normalizedUrl;

    if (!normalizedUrl) {
      lr.cinemaMesh.material = lr.defaultScreenMat;
      lr.screenMat = lr.defaultScreenMat;
      if (lr.customScreenTexture) {
        lr.customScreenTexture.dispose();
        lr.customScreenTexture = undefined;
      }
      if (lr.customScreenMat) {
        lr.customScreenMat.dispose();
        lr.customScreenMat = undefined;
      }
      return;
    }

    if (typeof Image === 'undefined') return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (lr.appliedCustomImageUrl !== normalizedUrl || !lr.cinemaMesh) return;
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      if (lr.customScreenTexture) {
        lr.customScreenTexture.dispose();
      }
      lr.customScreenTexture = tex;
      if (!lr.customScreenMat) {
        lr.customScreenMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: tex,
          emissive: 0xffffff,
          emissiveMap: tex,
          emissiveIntensity: 1.05,
          roughness: 0.36,
          metalness: 0.02,
          side: THREE.DoubleSide,
        });
      } else {
        lr.customScreenMat.map = tex;
        lr.customScreenMat.emissiveMap = tex;
        lr.customScreenMat.needsUpdate = true;
      }
      lr.cinemaMesh.material = lr.customScreenMat;
      lr.screenMat = lr.customScreenMat;
    };
    img.src = normalizedUrl;
  }

  public updateLedSignConfig(rig: SpeakerVisualRig, signText?: string, signMode?: LedSignMode): void {
    const lr = rig.animatedLightRig;
    if (!lr || lr.type !== 'led_marquee_sign') return;
    const nextText = sanitizeLedSignText(signText);
    const nextMode = sanitizeLedSignMode(signMode);
    if (lr.ledSignText === nextText && lr.ledSignMode === nextMode) return;
    lr.ledSignText = nextText;
    lr.ledSignMode = nextMode;
    lr.ledSignLastDrawTime = undefined;
    this.redrawLedMarqueeTexture(lr, 0);
  }

  public redrawLedMarqueeTexture(lr: AnimatedLightRig, animTime: number): void {
    if (lr.type !== 'led_marquee_sign' || !lr.ledSignCanvas || !lr.ledSignTexture) return;
    const ctx = lr.ledSignCanvas.getContext('2d');
    if (!ctx) return;

    const W = lr.ledSignCanvas.width;
    const H = lr.ledSignCanvas.height;
    const text = lr.ledSignText || DEFAULT_LED_SIGN_TEXT;
    const mode = lr.ledSignMode || DEFAULT_LED_SIGN_MODE;

    // 1. Deep matte LED module backing
    ctx.fillStyle = '#040608';
    ctx.fillRect(0, 0, W, H);

    // 2. Perimeter blinking / rainbow RGB LED border dots
    const borderPalette = ['#ff1744', '#ffea00', '#00e676', '#00e5ff', '#d500f9', '#ff6d00'];
    const blinkEnabled = mode === 'border_blink' || mode === 'rainbow_blink';
    const scrollEnabled = mode === 'rainbow_scroll' || mode === 'rainbow_blink';

    const topCols = 52;
    const sideRows = 10;
    const padX = 16;
    const padY = 14;
    const stepX = (W - padX * 2) / (topCols - 1);
    const stepY = (H - padY * 2) / (sideRows + 1);
    const blinkPhase = Math.floor(animTime * 6.5);
    const chaseShift = Math.floor(animTime * 9.0);

    const drawBorderDot = (x: number, y: number, idx: number) => {
      const col = borderPalette[(idx + chaseShift) % borderPalette.length];
      let active = true;
      if (blinkEnabled) {
        const strobeHalf = blinkPhase % 2 === 0;
        const altDot = idx % 2 === 0;
        const pulseWave = Math.sin(animTime * 8.5 + idx * 0.65) > -0.25;
        active = (strobeHalf ? altDot : !altDot) || pulseWave;
      }
      if (active) {
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = blinkEnabled ? 12 : 6;
        ctx.beginPath();
        ctx.arc(x, y, blinkEnabled ? 5.2 : 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#181c24';
        ctx.beginPath();
        ctx.arc(x, y, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    let dotIdx = 0;
    for (let i = 0; i < topCols; i++) {
      drawBorderDot(padX + i * stepX, padY, dotIdx++);
    }
    for (let r = 1; r <= sideRows; r++) {
      drawBorderDot(W - padX, padY + r * stepY, dotIdx++);
    }
    for (let i = topCols - 1; i >= 0; i--) {
      drawBorderDot(padX + i * stepX, H - padY, dotIdx++);
    }
    for (let r = sideRows; r >= 1; r--) {
      drawBorderDot(padX, padY + r * stepY, dotIdx++);
    }

    // 3. Center LED text display clipped neatly inside the RGB border
    const innerLeft = 32;
    const innerTop = 28;
    const innerW = W - 64;
    const innerH = H - 56;

    ctx.save();
    ctx.beginPath();
    ctx.rect(innerLeft, innerTop, innerW, innerH);
    ctx.clip();

    ctx.font = '900 124px "Noto Sans Thai", "Prompt", "Kanit", "Sarabun", sans-serif';
    ctx.textBaseline = 'middle';
    const measuredW = Math.max(80, ctx.measureText(text).width);

    // Rainbow gradient across text display (or bright multi-color gradient when in pure border_blink)
    const hueOffset = scrollEnabled ? (animTime * 75) % 360 : 0;
    const grad = ctx.createLinearGradient(innerLeft, 0, innerLeft + innerW, 0);
    if (scrollEnabled) {
      const stops = 7;
      for (let i = 0; i <= stops; i++) {
        const hue = (hueOffset + (i / stops) * 320) % 360;
        grad.addColorStop(i / stops, `hsl(${hue}, 100%, 58%)`);
      }
    } else {
      grad.addColorStop(0, '#00ff88');
      grad.addColorStop(0.5, '#ffe600');
      grad.addColorStop(1, '#00e5ff');
    }

    ctx.fillStyle = grad;
    ctx.shadowColor = scrollEnabled ? `hsl(${(hueOffset + 120) % 360}, 100%, 55%)` : '#22c55e';
    ctx.shadowBlur = 16;

    if (scrollEnabled) {
      const gap = 140;
      const cycleW = measuredW + gap;
      const offset = (animTime * 165) % cycleW;
      let drawX = innerLeft + innerW * 0.12 - offset;
      while (drawX < innerLeft + innerW + 20) {
        ctx.fillText(text, drawX, H * 0.52);
        drawX += cycleW;
      }
    } else {
      // Centered crisp LED text while border dots blink rapidly
      const fitScale = measuredW > innerW - 24 ? (innerW - 24) / measuredW : 1;
      ctx.save();
      ctx.translate(W * 0.5, H * 0.52);
      ctx.scale(fitScale, 1);
      ctx.textAlign = 'center';
      ctx.fillText(text, 0, 0);
      ctx.restore();
    }

    ctx.shadowBlur = 0;
    ctx.restore();

    // 4. Crisp P10 LED Dot-Matrix Pitch Grid Mask (turns letters into authentic LED bulbs)
    ctx.fillStyle = 'rgba(2, 4, 8, 0.44)';
    const pitch = 7;
    for (let gx = 0; gx < W; gx += pitch) {
      ctx.fillRect(gx, 0, 2, H);
    }
    for (let gy = 0; gy < H; gy += pitch) {
      ctx.fillRect(0, gy, W, 2);
    }

    lr.ledSignTexture.needsUpdate = true;
    lr.ledSignLastDrawTime = animTime;
  }

  public disposeSpeakerVisualRig(rig: SpeakerVisualRig): void {
    const lr = rig.animatedLightRig;
    if (!lr) return;
    lr.appliedCustomImageUrl = undefined;
    if (lr.customScreenTexture) {
      lr.customScreenTexture.dispose();
      lr.customScreenTexture = undefined;
    }
    if (lr.customScreenMat) {
      lr.customScreenMat.dispose();
      lr.customScreenMat = undefined;
    }
    if (lr.ledSignTexture) {
      lr.ledSignTexture.dispose();
      lr.ledSignTexture = undefined;
    }
    if (lr.ledSignMat) {
      lr.ledSignMat.dispose();
      lr.ledSignMat = undefined;
    }
  }

  private addSideHandles(root: THREE.Group, w: number, h: number, d: number): void {
    const handleGeo = new THREE.BoxGeometry(0.03, 0.22, 0.14);
    const barGeo = new THREE.BoxGeometry(0.035, 0.03, 0.14);
    for (const side of [-1, 1]) {
      for (const zOff of [-d * 0.26, d * 0.26]) {
        const recess = new THREE.Mesh(handleGeo, this.matDarkInterior);
        recess.position.set(side * (w * 0.5 - 0.005), h * 0.26, zOff);
        root.add(recess);
        const grip = new THREE.Mesh(barGeo, this.matBrushedMetal);
        grip.position.set(side * (w * 0.5 + 0.004), h * 0.26, zOff);
        root.add(grip);
      }
    }
  }

  private addSculptedHornThroat(
    parent: THREE.Group,
    throatW: number,
    throatH: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    hasGoldPlug = true,
  ): THREE.Group {
    const horn = new THREE.Group();
    horn.position.set(x, y, z);

    const backing = new THREE.Mesh(new THREE.BoxGeometry(throatW, throatH, depth), this.matDarkInterior);
    horn.add(backing);

    for (const sy of [-1, 1]) {
      const flareTopBot = new THREE.Mesh(
        new THREE.BoxGeometry(throatW * 0.96, 0.024, depth * 0.85),
        this.matBlackDuratex,
      );
      flareTopBot.position.set(0, sy * (throatH * 0.42), depth * 0.12);
      flareTopBot.rotation.x = sy * 0.22;
      horn.add(flareTopBot);
    }

    if (hasGoldPlug) {
      const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.065, 0.08, 16), this.matGoldAccent);
      plug.rotation.x = Math.PI / 2;
      plug.position.set(0, 0, depth * 0.26);
      horn.add(plug);
    }

    parent.add(horn);
    return horn;
  }

  private addMachinedBulletHorn(parent: THREE.Group, radius: number, x: number, y: number, z: number): THREE.Group {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);

    // Smooth LatheGeometry exponential bullet waveguide flange (NO TorusGeometry ring!)
    const profile: THREE.Vector2[] = [
      new THREE.Vector2(radius * 0.24, -0.012),
      new THREE.Vector2(radius * 0.42, 0.004),
      new THREE.Vector2(radius * 0.85, 0.018),
      new THREE.Vector2(radius, 0.022),
      new THREE.Vector2(radius, 0.008),
      new THREE.Vector2(radius * 0.72, -0.004),
    ];
    const flange = new THREE.Mesh(new THREE.LatheGeometry(profile, 24), this.matChrome);
    flange.rotation.x = Math.PI / 2;
    grp.add(flange);

    const throatRing = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.34, radius * 0.24, 0.022, 18),
      this.matDarkInterior,
    );
    throatRing.rotation.x = Math.PI / 2;
    throatRing.position.z = 0.012;
    grp.add(throatRing);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.24, radius * 0.52, 16), this.matGoldAccent);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.032;
    grp.add(tip);

    parent.add(grp);
    return grp;
  }

  // 1. DX-18 Folded Horn (Matches Screenshot_2026-05-15_151716 — ZERO speaker ring!)
  private buildDXFoldedHorn(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const t = 0.045;
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(t, h, d), this.matBlackDuratex);
    leftWall.position.set(-w / 2 + t / 2, h / 2, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(t, h, d), this.matBlackDuratex);
    rightWall.position.set(w / 2 - t / 2, h / 2, 0);
    const topWall = new THREE.Mesh(new THREE.BoxGeometry(w, t, d), this.matBlackDuratex);
    topWall.position.set(0, h - t / 2, 0);
    const botWall = new THREE.Mesh(new THREE.BoxGeometry(w, t, d), this.matBlackDuratex);
    botWall.position.set(0, t / 2, 0);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(w - t * 2, h - t * 2, t), this.matBlackDuratex);
    backWall.position.set(0, h / 2, -d / 2 + t / 2);
    root.add(leftWall, rightWall, topWall, botWall, backWall);

    // Front recessed edge framing trim
    const innerTopLip = new THREE.Mesh(new THREE.BoxGeometry(w - t * 2, 0.035, 0.04), this.matBlackDuratex);
    innerTopLip.position.set(0, h - t - 0.018, d * 0.44);
    root.add(innerTopLip);

    // Curved inner folded horn scoop drum
    const curveGeo = new THREE.CylinderGeometry(
      h * 0.34,
      h * 0.34,
      w - t * 2.1,
      24,
      1,
      false,
      -Math.PI * 0.16,
      Math.PI * 0.88,
    );
    const curveMesh = new THREE.Mesh(curveGeo, this.matBlackDuratex);
    curveMesh.rotation.z = Math.PI / 2;
    curveMesh.position.set(0, h * 0.56, d * 0.04);
    root.add(curveMesh);

    // Bottom-left rectangular acoustic baffle block + 2 floor bracing rails (matching Screenshot_2026-05-15_151716)
    const leftBlock = new THREE.Mesh(new THREE.BoxGeometry(w * 0.14, h * 0.28, d * 0.34), this.matBlackDuratex);
    leftBlock.position.set(-w * 0.28, h * 0.16, d * 0.25);
    root.add(leftBlock);

    for (const rx of [-w * 0.18, w * 0.22]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, d * 0.42), this.matBlackDuratex);
      rail.position.set(rx, t + 0.022, d * 0.24);
      root.add(rail);
    }

    // Center vertical DX divider fin with authentic see-through DX stencil cutout
    const finH = h * 0.72;
    const finD = d * 0.46;
    const dividerLeft = new THREE.Mesh(new THREE.PlaneGeometry(finD, finH), this.matDXCutoutFin);
    dividerLeft.rotation.y = Math.PI / 2;
    dividerLeft.position.set(-0.016, h * 0.38, d * 0.23);
    const dividerRight = new THREE.Mesh(new THREE.PlaneGeometry(finD, finH), this.matDXCutoutFin);
    dividerRight.rotation.y = -Math.PI / 2;
    dividerRight.position.set(0.016, h * 0.38, d * 0.23);
    const dividerSpine = new THREE.Mesh(new THREE.BoxGeometry(0.032, finH, 0.05), this.matBlackDuratex);
    dividerSpine.position.set(0, h * 0.38, d * 0.44);
    root.add(dividerLeft, dividerRight, dividerSpine);

    // Top twin bass-reflex slot divider
    const topVentDiv = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.28), this.matBlackDuratex);
    topVentDiv.position.set(0, h - 0.1, d * 0.34);
    root.add(topVentDiv);

    // Subtle internal acoustic drum motion anchor (solid, NO torus ring!)
    cones.push(curveMesh);
    this.addSideHandles(root, w, h, d);
  }

  // 2. Wartech Nexon 18" (Matches image-3 — riveted hex grille + internal horizontal shelf ribs, NO woofer ring!)
  private buildWartechNexon(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * 0.94), this.matBlackDuratex);
    body.position.set(0, h / 2, -d * 0.03);
    root.add(body);

    // Left front solid Duratex baffle wall
    const leftBaffle = new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, h * 0.9, 0.04), this.matBlackDuratex);
    leftBaffle.position.set(-w * 0.24, h * 0.5, d * 0.445);
    root.add(leftBaffle);

    // Right half deep recessed acoustic horn chamber with 4 internal horizontal shelf ribs (NO torus ring!)
    const recess = new THREE.Mesh(new THREE.BoxGeometry(w * 0.44, h * 0.86, 0.22), this.matDarkInterior);
    recess.position.set(w * 0.22, h * 0.5, d * 0.38);
    root.add(recess);

    const hornStack = new THREE.Group();
    for (let s = 0; s < 4; s++) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(w * 0.4, 0.03, 0.18), this.matBlackDuratex);
      shelf.position.set(w * 0.22, h * 0.18 + s * (h * 0.2), d * 0.42);
      shelf.rotation.x = 0.12;
      hornStack.add(shelf);
    }
    root.add(hornStack);
    cones.push(hornStack);

    // Riveted perforated hex steel grille covering right half
    const grille = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.44, h * 0.86), this.matHexGrille);
    grille.position.set(w * 0.22, h * 0.5, d * 0.476);
    root.add(grille);

    const screwGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.012, 8);
    screwGeo.rotateX(Math.PI / 2);
    for (const sy of [h * 0.11, h * 0.37, h * 0.63, h * 0.89]) {
      for (const sx of [w * 0.02, w * 0.42]) {
        const rivet = new THREE.Mesh(screwGeo, this.matChrome);
        rivet.position.set(sx, sy, d * 0.48);
        root.add(rivet);
      }
    }

    // Left face badges: WARTECH & SPEAKER BY NEXON
    const wBadge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.39, h * 0.11, 0.016), this.matWartechBadge);
    wBadge.position.set(-w * 0.24, h * 0.68, d * 0.468);
    root.add(wBadge);

    const nBadge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.19, h * 0.078, 0.016), this.matNexonBadge);
    nBadge.position.set(-w * 0.24, h * 0.54, d * 0.468);
    root.add(nBadge);

    // 3 Top stacking runner rails
    for (const zOff of [-d * 0.28, 0, d * 0.28]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.032, 0.058), this.matBlackDuratex);
      rail.position.set(0, h + 0.015, zOff);
      root.add(rail);
    }

    this.addSideHandles(root, w, h, d);
  }

  // 3. CH Audio GIP 21" Blue/Black (Matches image-4 — deep vertical horn cavity + curved deflectors, NO torus ring!)
  private buildCHAudioGip(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.matBlackDuratex);
    frame.position.set(0, h / 2, 0);
    root.add(frame);

    const blueFront = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, h * 0.9, 0.025), this.matCHBlue);
    blueFront.position.set(0, h / 2, d * 0.495);
    root.add(blueFront);

    const blueSides = new THREE.Mesh(new THREE.BoxGeometry(w + 0.012, h * 0.88, d * 0.88), this.matCHBlue);
    blueSides.position.set(0, h / 2, 0);
    root.add(blueSides);

    // Right deep black horn cavity + twin curved internal throat deflectors (no woofer ring!)
    const cavityFrame = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, h * 0.78, 0.04), this.matBlackDuratex);
    cavityFrame.position.set(w * 0.24, h * 0.5, d * 0.5);
    root.add(cavityFrame);

    const cavityDark = new THREE.Mesh(new THREE.BoxGeometry(w * 0.28, h * 0.7, 0.06), this.matDarkInterior);
    cavityDark.position.set(w * 0.24, h * 0.5, d * 0.502);
    root.add(cavityDark);

    const throatGroup = new THREE.Group();
    const vSpine = new THREE.Mesh(new THREE.BoxGeometry(0.032, h * 0.68, 0.07), this.matBlackDuratex);
    vSpine.position.set(w * 0.24, h * 0.5, d * 0.51);
    throatGroup.add(vSpine);

    for (const sx of [-0.075, 0.075]) {
      const scoop = new THREE.Mesh(
        new THREE.CylinderGeometry(h * 0.14, h * 0.14, 0.04, 14, 1, false, -0.5, 1.4),
        this.matBrushedMetal,
      );
      scoop.position.set(w * 0.24 + sx, h * 0.5, d * 0.512);
      throatGroup.add(scoop);
    }
    root.add(throatGroup);
    cones.push(throatGroup);

    const chPlaque = new THREE.Mesh(new THREE.BoxGeometry(w * 0.29, h * 0.1, 0.02), this.matCHBadge);
    chPlaque.position.set(-w * 0.22, h * 0.72, d * 0.515);
    root.add(chPlaque);

    const gipPlane = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.34, h * 0.16), this.matGipDecal);
    gipPlane.position.set(-w * 0.22, h * 0.18, d * 0.516);
    root.add(gipPlane);

    this.addSideHandles(root, w, h, d);
  }

  // 4. Meow Custom Engraved 18" (Matches Screenshot_2026-05-15_151613 — ZERO speaker ring!)
  private buildMeowCustom(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.matBlackDuratex);
    body.position.set(0, h / 2, 0);
    root.add(body);

    const meowPanel = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.94, h * 0.94), this.matMeowFront);
    meowPanel.position.set(0, h / 2, d * 0.505);
    root.add(meowPanel);

    // Subtle recessed top acoustic slot seam
    const port = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.04, 0.04), this.matDarkInterior);
    port.position.set(0, h * 0.81, d * 0.495);
    root.add(port);

    cones.push(meowPanel);
    this.addSideHandles(root, w, h, d);
  }

  // 5. U-Acoustic Satuk 18" (Matches image-2 — angled internal horn reflectors behind 4-quadrant hex grille, NO ring!)
  private buildUAcousticSatuk(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.matBlackDuratex);
    body.position.set(0, h / 2, 0);
    root.add(body);

    const sideL = new THREE.Mesh(new THREE.PlaneGeometry(d * 0.92, h * 0.92), this.matUAcSide);
    sideL.rotation.y = -Math.PI / 2;
    sideL.position.set(-w * 0.504, h * 0.5, 0);
    root.add(sideL);

    const sideR = new THREE.Mesh(new THREE.PlaneGeometry(d * 0.92, h * 0.92), this.matUAcSide);
    sideR.rotation.y = Math.PI / 2;
    sideR.position.set(w * 0.504, h * 0.5, 0);
    root.add(sideR);

    // Deep dark acoustic bay with angled diagonal horn reflector baffles (NO torus ring!)
    const frontBay = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, h * 0.88, 0.09), this.matDarkInterior);
    frontBay.position.set(0, h * 0.5, d * 0.46);
    root.add(frontBay);

    const innerHorn = new THREE.Group();
    const diagTop = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.04, 0.16), this.matBlackDuratex);
    diagTop.position.set(0, h * 0.68, d * 0.475);
    diagTop.rotation.x = 0.52;
    const diagBot = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.04, 0.16), this.matBlackDuratex);
    diagBot.position.set(0, h * 0.24, d * 0.475);
    diagBot.rotation.x = -0.32;
    const rightStiffener = new THREE.Mesh(new THREE.BoxGeometry(0.055, h * 0.36, 0.12), this.matBrushedMetal);
    rightStiffener.position.set(w * 0.24, h * 0.22, d * 0.48);
    innerHorn.add(diagTop, diagBot, rightStiffener);
    root.add(innerHorn);
    cones.push(innerHorn);

    const grille = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.88, h * 0.88), this.matHexGrille);
    grille.position.set(0, h * 0.5, d * 0.508);
    root.add(grille);

    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, h * 0.88, 0.022), this.matBlackDuratex);
    vBar.position.set(0, h * 0.5, d * 0.505);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.032, 0.022), this.matBlackDuratex);
    hBar.position.set(0, h * 0.4, d * 0.505);
    root.add(vBar, hBar);

    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.022), this.matUAcBadge);
    badge.position.set(0, h * 0.4, d * 0.52);
    root.add(badge);

    this.addSideHandles(root, w, h, d);
  }

  // 6. Bandpass Compact Dual-Port 15" (Matches image-1 — dual flared bandpass chambers behind mesh, NO ring!)
  private buildBandpassCompact(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.matBlackDuratex);
    body.position.set(0, h / 2, 0);
    root.add(body);

    // Front recessed acoustic bay & beveled perimeter frame
    const bay = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, h * 0.78, 0.08), this.matDarkInterior);
    bay.position.set(0, h * 0.46, d * 0.465);
    root.add(bay);

    const leftPortDark = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, h * 0.56, 0.055), this.matDarkInterior);
    leftPortDark.position.set(-w * 0.24, h * 0.46, d * 0.485);
    const angledLipL = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 0.035, 0.12), this.matBrushedMetal);
    angledLipL.position.set(-w * 0.24, h * 0.26, d * 0.49);
    angledLipL.rotation.x = -0.35;
    const leftPortGrille = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.36, h * 0.56), this.matHexGrille);
    leftPortGrille.position.set(-w * 0.24, h * 0.46, d * 0.514);
    root.add(leftPortDark, angledLipL, leftPortGrille);

    const rightPortDark = new THREE.Mesh(new THREE.BoxGeometry(w * 0.32, h * 0.62, 0.065), this.matDarkInterior);
    rightPortDark.position.set(w * 0.24, h * 0.46, d * 0.485);
    const curvedPortVane = new THREE.Mesh(
      new THREE.CylinderGeometry(h * 0.17, h * 0.17, w * 0.26, 14, 1, false, 0, Math.PI),
      this.matBrushedMetal,
    );
    curvedPortVane.rotation.z = Math.PI / 2;
    curvedPortVane.position.set(w * 0.24, h * 0.46, d * 0.49);

    const rightPortGrille = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.32, h * 0.62), this.matHexGrille);
    rightPortGrille.position.set(w * 0.24, h * 0.46, d * 0.516);
    root.add(rightPortDark, curvedPortVane, rightPortGrille);
    cones.push(curvedPortVane);

    // Center brushed vertical stiffener & gold badge
    const centerBar = new THREE.Mesh(new THREE.BoxGeometry(0.048, h * 0.78, 0.03), this.matBrushedMetal);
    centerBar.position.set(0, h * 0.46, d * 0.506);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.018), this.matGoldAccent);
    badge.position.set(0, h * 0.88, d * 0.506);
    root.add(centerBar, badge);

    // 4 recessed top stacking dimples
    for (const sx of [-w * 0.38, w * 0.38]) {
      for (const sz of [-d * 0.34, d * 0.34]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.015, 12), this.matDarkInterior);
        cup.position.set(sx, h + 0.002, sz);
        root.add(cup);
      }
    }

    this.addSideHandles(root, w, h, d);
  }

  // 7. Nexon Turbo Mid Horn — Curved LatheGeometry Fiberglass Horn + Rear Housing (IMG_0964 / IMG_0965, ZERO TorusGeometry!)
  private buildNexonTurboHorn(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const bar = 0.036;
    // Welded square black tubular steel cage
    for (const zPos of [-d * 0.45, d * 0.45]) {
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(w, bar, bar), this.matBlackDuratex);
      topBar.position.set(0, h - bar / 2, zPos);
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(w, bar, bar), this.matBlackDuratex);
      botBar.position.set(0, bar / 2, zPos);
      const leftBar = new THREE.Mesh(new THREE.BoxGeometry(bar, h, bar), this.matBlackDuratex);
      leftBar.position.set(-w / 2 + bar / 2, h / 2, zPos);
      const rightBar = new THREE.Mesh(new THREE.BoxGeometry(bar, h, bar), this.matBlackDuratex);
      rightBar.position.set(w / 2 - bar / 2, h / 2, zPos);
      root.add(topBar, botBar, leftBar, rightBar);
    }
    for (const sx of [-w / 2 + bar / 2, w / 2 - bar / 2]) {
      for (const sy of [bar / 2, h - bar / 2]) {
        const depthBar = new THREE.Mesh(new THREE.BoxGeometry(bar, bar, d * 0.92), this.matBlackDuratex);
        depthBar.position.set(sx, sy, 0);
        root.add(depthBar);
      }
    }

    // Smooth curved LatheGeometry exponential horn flare with integrated rolled rim (NO TorusGeometry!)
    const hornPts: THREE.Vector2[] = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const rad = w * (0.165 + 0.285 * Math.pow(t, 1.55));
      const zY = -d * 0.16 + t * (d * 0.6);
      hornPts.push(new THREE.Vector2(rad, zY));
    }
    // Integrated smoothly rolled outer fiberglass lip
    hornPts.push(new THREE.Vector2(w * 0.462, d * 0.445));
    hornPts.push(new THREE.Vector2(w * 0.455, d * 0.415));
    hornPts.push(new THREE.Vector2(w * 0.41, d * 0.34));

    const hornBell = new THREE.Mesh(new THREE.LatheGeometry(hornPts, 32), this.matGlossWhite);
    hornBell.rotation.x = Math.PI / 2;
    hornBell.position.set(0, h / 2, 0);
    root.add(hornBell);

    // Deep dark acoustic throat sleeve & brushed inner collar for crisp 3D depth from front view
    const throatShadow = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.22, w * 0.165, 0.09, 24, 1, true),
      this.matDarkInterior,
    );
    throatShadow.rotation.x = Math.PI / 2;
    throatShadow.position.set(0, h / 2, d * 0.015);
    root.add(throatShadow);

    const innerCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.185, w * 0.17, 0.04, 24, 1, true),
      this.matChrome,
    );
    innerCollar.rotation.x = Math.PI / 2;
    innerCollar.position.set(0, h / 2, d * 0.04);
    root.add(innerCollar);

    // Center white shoulder & black TURBO MID. NEXON phase plug cap
    const plugBody = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.145, w * 0.16, 0.13, 24), this.matGlossWhite);
    plugBody.rotation.x = Math.PI / 2;
    plugBody.position.set(0, h / 2, d * 0.11);
    root.add(plugBody);

    const capLogo = new THREE.Mesh(new THREE.CircleGeometry(w * 0.135, 24), this.matNexonTurboCap);
    capLogo.position.set(0, h / 2, d * 0.178);
    root.add(capLogo);
    cones.push(plugBody);

    // Rear rounded white fiberglass housing with recessed circular pocket, 4-arm star knob, spec label & 2 Speakon sockets (IMG_0965)
    const rearHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.36, w * 0.29, d * 0.26, 28),
      this.matGlossWhite,
    );
    rearHousing.rotation.x = Math.PI / 2;
    rearHousing.position.set(0, h / 2, -d * 0.26);
    root.add(rearHousing);

    const rearPocket = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.105, w * 0.085, 0.04, 20),
      this.matDarkInterior,
    );
    rearPocket.rotation.x = Math.PI / 2;
    rearPocket.position.set(0, h / 2, -d * 0.382);
    root.add(rearPocket);

    // 4-star clamping lock knob in rear center
    const knobHub = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.045, 12), this.matDarkInterior);
    knobHub.rotation.x = Math.PI / 2;
    knobHub.position.set(0, h / 2, -d * 0.402);
    root.add(knobHub);
    for (let a = 0; a < 2; a++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.036), this.matDarkInterior);
      arm.position.set(0, h / 2, -d * 0.405);
      arm.rotation.z = a === 0 ? 0.65 : -0.92;
      root.add(arm);
    }

    // Rear white QC PASS barcode spec sticker above knob
    const specSticker = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.22, h * 0.11), this.matNexonRearSpec);
    specSticker.rotation.y = Math.PI;
    specSticker.position.set(0, h * 0.69, -d * 0.394);
    root.add(specSticker);

    // Twin recessed black square Speakon sockets below knob
    for (const sx of [-0.048, 0.048]) {
      const sock = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.062, 0.022), this.matDarkInterior);
      sock.position.set(sx, h * 0.28, -d * 0.392);
      root.add(sock);
    }
  }

  // 7b. SA Standard Audio H-514 MD — 21" Horn + Black Cage + Left Terminal Box + Protruding Phase Plug (IMG_0871)
  private buildSaH514MdHorn(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const bar = 0.038;
    // Matte-black welded tubular steel square cage (front, rear, 4 depth rails, plus mid-depth vertical side struts)
    for (const zPos of [-d * 0.45, d * 0.45]) {
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(w, bar, bar), this.matBlackDuratex);
      topBar.position.set(0, h - bar / 2, zPos);
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(w, bar, bar), this.matBlackDuratex);
      botBar.position.set(0, bar / 2, zPos);
      const leftBar = new THREE.Mesh(new THREE.BoxGeometry(bar, h, bar), this.matBlackDuratex);
      leftBar.position.set(-w / 2 + bar / 2, h / 2, zPos);
      const rightBar = new THREE.Mesh(new THREE.BoxGeometry(bar, h, bar), this.matBlackDuratex);
      rightBar.position.set(w / 2 - bar / 2, h / 2, zPos);
      root.add(topBar, botBar, leftBar, rightBar);
    }
    for (const sx of [-w / 2 + bar / 2, w / 2 - bar / 2]) {
      for (const sy of [bar / 2, h - bar / 2]) {
        const depthBar = new THREE.Mesh(new THREE.BoxGeometry(bar, bar, d * 0.92), this.matBlackDuratex);
        depthBar.position.set(sx, sy, 0);
        root.add(depthBar);
      }
      // Mid-depth vertical side frame struts visible on SA H-514 MD cage
      const midStrut = new THREE.Mesh(new THREE.BoxGeometry(bar * 0.85, h - bar * 1.4, bar * 0.85), this.matBlackDuratex);
      midStrut.position.set(sx, h / 2, -d * 0.14);
      root.add(midStrut);
    }

    // Left-side terminal junction plate with twin binding posts & input socket (matching IMG_0871)
    const termPlate = new THREE.Mesh(new THREE.BoxGeometry(0.032, h * 0.24, d * 0.24), this.matDarkInterior);
    termPlate.position.set(-w / 2 + bar * 0.55, h * 0.5, 0.02);
    root.add(termPlate);
    const termSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 12), this.matChrome);
    termSocket.rotation.z = Math.PI / 2;
    termSocket.position.set(-w / 2 + 0.01, h * 0.47, 0.03);
    root.add(termSocket);
    for (const tz of [-0.026, 0.026]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.009, 0.018, 8),
        tz < 0 ? this.matTamumiRed : this.matBrushedMetal,
      );
      post.rotation.z = Math.PI / 2;
      post.position.set(-w / 2 + 0.01, h * 0.56, 0.02 + tz);
      root.add(post);
    }

    // Large 21" glossy off-white exponential horn bell (LatheGeometry, NO TorusGeometry)
    const hornPts: THREE.Vector2[] = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const rad = w * (0.145 + 0.315 * Math.pow(t, 1.45));
      const zY = -d * 0.18 + t * (d * 0.63);
      hornPts.push(new THREE.Vector2(rad, zY));
    }
    hornPts.push(new THREE.Vector2(w * 0.468, d * 0.452));
    hornPts.push(new THREE.Vector2(w * 0.46, d * 0.422));
    hornPts.push(new THREE.Vector2(w * 0.415, d * 0.345));

    const hornBell = new THREE.Mesh(new THREE.LatheGeometry(hornPts, 34), this.matGlossWhite);
    hornBell.rotation.x = Math.PI / 2;
    hornBell.position.set(0, h / 2, 0);
    root.add(hornBell);

    // Red/white SA graphic decal inside the upper horn flare (matching IMG_0871)
    const saDecal = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.28, w * 0.14), this.matSaHornDecal);
    saDecal.position.set(0, h * 0.725, d * 0.34);
    saDecal.rotation.x = 0.25;
    root.add(saDecal);

    // Deep dark acoustic throat recess
    const throatRecess = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.215, w * 0.155, 0.1, 24, 1, true),
      this.matDarkInterior,
    );
    throatRecess.rotation.x = Math.PI / 2;
    throatRecess.position.set(0, h / 2, 0);
    root.add(throatRecess);

    // Protruding matte-black center compression driver phase plug (longer sleek black cylinder with SA H-514 MD cap)
    const plugGroup = new THREE.Group();
    plugGroup.position.set(0, h / 2, d * 0.12);
    const plugBase = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.135, w * 0.175, 0.08, 24),
      this.matDarkInterior,
    );
    plugBase.rotation.x = Math.PI / 2;
    plugBase.position.z = -0.05;
    const plugBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.12, w * 0.138, 0.21, 24),
      this.matBlackDuratex,
    );
    plugBarrel.rotation.x = Math.PI / 2;
    plugBarrel.position.z = 0.075;
    const capFace = new THREE.Mesh(new THREE.CircleGeometry(w * 0.114, 24), this.matSaDriverCap);
    capFace.position.z = 0.183;
    plugGroup.add(plugBase, plugBarrel, capFace);
    root.add(plugGroup);
    cones.push(plugGroup);

    // Rear 2.5" screw-thread neck & matte-black compression driver pot
    const neckCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.15, w * 0.165, 0.08, 20),
      this.matBrushedMetal,
    );
    neckCollar.rotation.x = Math.PI / 2;
    neckCollar.position.set(0, h / 2, -d * 0.21);
    root.add(neckCollar);

    const driverPot = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.21, w * 0.195, d * 0.19, 24),
      this.matBlackDuratex,
    );
    driverPot.rotation.x = Math.PI / 2;
    driverPot.position.set(0, h / 2, -d * 0.33);
    root.add(driverPot);
  }

  // 8. TAMUMI 8" Mid-Low Dual with Sculpted Red Wing Baffles & Bullet Horns (image-6 — ZERO TorusGeometry rings!)
  private buildTamumi8Inch(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * 0.88), this.matBlackDuratex);
    body.position.set(0, h / 2, -d * 0.05);
    root.add(body);

    // Recessed dark speaker bay behind sculpted red wing cutouts
    const darkBay = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.86, 0.04), this.matDarkInterior);
    darkBay.position.set(0, h / 2, d * 0.38);
    root.add(darkBay);

    // Sculpted red wing shape with circular aperture cut via ExtrudeGeometry (ZERO circular torus rim!)
    const wingW = w * 0.37;
    const wingH = h * 0.86;
    const wingShape = new THREE.Shape();
    const hw = wingW * 0.5;
    const hh = wingH * 0.5;
    wingShape.moveTo(-hw * 0.72, -hh);
    wingShape.lineTo(hw * 0.72, -hh);
    wingShape.lineTo(hw, -hh * 0.62);
    wingShape.lineTo(hw, hh * 0.62);
    wingShape.lineTo(hw * 0.72, hh);
    wingShape.lineTo(-hw * 0.72, hh);
    wingShape.lineTo(-hw, hh * 0.62);
    wingShape.lineTo(-hw, -hh * 0.62);
    wingShape.closePath();

    const holePath = new THREE.Path();
    holePath.absarc(0, 0, wingH * 0.39, 0, Math.PI * 2, true);
    wingShape.holes.push(holePath);

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 24,
    });

    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(side * (w * 0.285), h / 2, d * 0.405);
      wing.rotation.y = side * -0.14;

      const redWing = new THREE.Mesh(wingGeo, this.matTamumiRed);
      wing.add(redWing);

      // Woven cone recessed behind red frame cutout (ZERO torus rim!)
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(wingH * 0.385, 0.065, 24, 1, true),
        this.matTamumiCone,
      );
      cone.rotation.x = -Math.PI / 2;
      cone.position.z = -0.01;
      wing.add(cone);

      const dustCap = new THREE.Mesh(
        new THREE.SphereGeometry(wingH * 0.135, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        this.matConeSurround,
      );
      dustCap.rotation.x = Math.PI / 2;
      dustCap.position.z = -0.015;
      wing.add(dustCap);

      cones.push(cone);
      root.add(wing);
    }

    // Center dark panel strip + 2 machined-aluminum LatheGeometry bullet horn tweeters
    const centerStrip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.19, h * 0.86, 0.044), this.matBlackDuratex);
    centerStrip.position.set(0, h / 2, d * 0.415);
    root.add(centerStrip);

    for (const sy of [h * 0.31, h * 0.69]) {
      const tweeter = this.addMachinedBulletHorn(root, 0.062, 0, sy, d * 0.438);
      cones.push(tweeter);
    }
  }

  // 9. Line Array Dual 12" Mid Cabinet (Perforated hex grille + central sculpted waveguide — ZERO torus!)
  private buildLineArray(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.matBlackDuratex);
    body.position.set(0, h / 2, 0);
    root.add(body);

    const bay = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, h * 0.84, 0.06), this.matDarkInterior);
    bay.position.set(0, h / 2, d * 0.475);
    root.add(bay);

    const waveguide = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16, h * 0.76, 0.055), this.matGoldAccent);
    waveguide.position.set(0, h * 0.5, d * 0.485);
    root.add(waveguide);

    // Side internal angled phase-plug fins visible through hex grille
    for (const sx of [-w * 0.28, w * 0.28]) {
      const phaseFin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.24, h * 0.56, 0.04), this.matBrushedMetal);
      phaseFin.position.set(sx, h * 0.5, d * 0.48);
      root.add(phaseFin);
    }

    const grille = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, h * 0.84), this.matHexGrille);
    grille.position.set(0, h / 2, d * 0.508);
    root.add(grille);
    cones.push(waveguide);

    // Steel side rigging fly-brackets
    for (const side of [-1, 1]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.035, h * 0.92, d * 0.7), this.matBrushedMetal);
      bracket.position.set(side * (w * 0.515), h * 0.5, 0);
      root.add(bracket);
    }
  }

  // 10. Thai PA Mid-High 15" (Sculpted sectoral horn upper + perforated hex grille lower — ZERO torus!)
  private buildMidPABox(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.matBlackDuratex);
    body.position.set(0, h / 2, 0);
    root.add(body);

    const horn = this.addSculptedHornThroat(root, w * 0.78, h * 0.24, 0.09, 0, h * 0.76, d * 0.47, true);
    const hornLip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.022, 0.03), this.matChrome);
    hornLip.position.set(0, h * 0.64, d * 0.505);
    root.add(hornLip);

    const lowerBay = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, h * 0.56, 0.05), this.matDarkInterior);
    lowerBay.position.set(0, h * 0.32, d * 0.48);
    root.add(lowerBay);

    const phaseBlade = new THREE.Mesh(new THREE.BoxGeometry(w * 0.1, h * 0.44, 0.04), this.matBrushedMetal);
    phaseBlade.position.set(0, h * 0.32, d * 0.488);
    root.add(phaseBlade);

    const grille = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.88, h * 0.56), this.matHexGrille);
    grille.position.set(0, h * 0.32, d * 0.508);
    root.add(grille);

    cones.push(horn);
    this.addSideHandles(root, w, h, d);
  }

  // 11. Mid-Low Punch Horn 12" (Sculpted acoustic flare wings + bullet phase plug — ZERO torus!)
  private buildMidHornStack(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * 0.88), this.matBlackDuratex);
    body.position.set(0, h / 2, -d * 0.05);
    root.add(body);

    // Sculpted flared horn cheeks left & right + top/bottom bevel lips
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.055, h * 0.9, 0.18), this.matBrushedMetal);
      cheek.position.set(side * (w * 0.42), h * 0.5, d * 0.41);
      cheek.rotation.y = side * -0.34;
      root.add(cheek);
    }
    for (const vert of [-1, 1]) {
      const lip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.04, 0.16), this.matBrushedMetal);
      lip.position.set(0, h * 0.5 + vert * (h * 0.41), d * 0.41);
      lip.rotation.x = vert * 0.28;
      root.add(lip);
    }

    const throat = this.addSculptedHornThroat(root, w * 0.78, h * 0.72, 0.18, 0, h * 0.5, d * 0.41, false);

    // Vertical acoustic phase divider + central gold bullet plug
    const vDiv = new THREE.Mesh(new THREE.BoxGeometry(0.036, h * 0.66, 0.14), this.matDarkInterior);
    vDiv.position.set(0, h * 0.5, d * 0.44);
    root.add(vDiv);

    const phasePlug = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.2, 18), this.matGoldAccent);
    phasePlug.rotation.x = Math.PI / 2;
    phasePlug.position.set(0, 0, 0.055);
    throat.add(phasePlug);

    cones.push(phasePlug);
    this.addSideHandles(root, w, h, d);
  }

  // 12. Bullet Super-Tweeter 4x Bar (LatheGeometry bullet waveguides — ZERO torus!)
  private buildBulletTweeterBar(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.matBlackDuratex);
    chassis.position.set(0, h / 2, 0);
    root.add(chassis);

    const faceplate = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, h * 0.82, 0.02), this.matBrushedMetal);
    faceplate.position.set(0, h / 2, d * 0.5);
    root.add(faceplate);

    for (let i = 0; i < 4; i++) {
      const tx = -w * 0.34 + i * (w * 0.226);
      const bullet = this.addMachinedBulletHorn(root, 0.068, tx, h * 0.5, d * 0.512);
      cones.push(bullet);
    }
  }

  // 13. Sectoral Compression Horn Driver (Flared trapezoidal mouth + gold throat)
  private buildCompressionHorn(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const base = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.05, d * 0.7), this.matBrushedMetal);
    base.position.set(0, 0.025, -d * 0.1);
    root.add(base);

    const magnet = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 18), this.matChrome);
    magnet.rotation.x = Math.PI / 2;
    magnet.position.set(0, h * 0.52, -d * 0.28);
    root.add(magnet);

    const flare = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.78, d * 0.55), this.matBlackDuratex);
    flare.position.set(0, h * 0.56, d * 0.14);
    root.add(flare);

    const innerMouth = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, h * 0.62, 0.08), this.matDarkInterior);
    innerMouth.position.set(0, h * 0.56, d * 0.39);
    root.add(innerMouth);

    const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.06, 14), this.matGoldAccent);
    throat.rotation.x = Math.PI / 2;
    throat.position.set(0, h * 0.56, d * 0.38);
    root.add(throat);
    cones.push(throat);
  }

  // 14. WARTECH POWERAMP TRANSISTOR BIPOLAR 1500 (Matches Screenshot_2026-05-06_004240 — 3D vertical heatsink fins!)
  private buildWartechAmp(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    singleBeatLedMaterials: THREE.MeshStandardMaterial[],
    ampLeftLedMaterials: THREE.MeshStandardMaterial[],
    ampRightLedMaterials: THREE.MeshStandardMaterial[],
  ): void {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.84, d), this.matBrushedMetal);
    chassis.position.set(0, h * 0.52, 0);
    root.add(chassis);

    for (const fx of [-w * 0.38, w * 0.38]) {
      for (const fz of [-d * 0.38, d * 0.38]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.025, 10), this.matDarkInterior);
        foot.position.set(fx, 0.012, fz);
        root.add(foot);
      }
    }

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.055, h * 0.88, 0.018), this.matBrushedMetal);
      ear.position.set(side * (w * 0.48), h * 0.52, d * 0.49);
      root.add(ear);
    }

    const face = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.84, 0.02), this.matAmpFace);
    face.position.set(0, h * 0.52, d * 0.5);
    root.add(face);

    // 3D Vertical Heatsink Cooling Fins left & right
    const finGeo = new THREE.BoxGeometry(0.008, h * 0.72, 0.022);
    for (const side of [-1, 1]) {
      for (let f = 0; f < 9; f++) {
        const fin = new THREE.Mesh(finGeo, this.matBrushedMetal);
        fin.position.set(side * (w * 0.275 + f * 0.019), h * 0.46, d * 0.514);
        root.add(fin);
      }
    }

    // Dual Master Left & Right knurled rotary knobs
    for (const kx of [-w * 0.045, w * 0.13]) {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.034, 18), this.matDarkInterior);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(kx, h * 0.45, d * 0.52);
      root.add(knob);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 14), this.matChrome);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(kx, h * 0.45, d * 0.538);
      root.add(cap);
    }

    // Square illuminated power switch left + mini IN/OUT toggle right
    const pwrBezel = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.082, 0.016), this.matDarkInterior);
    pwrBezel.position.set(-w * 0.21, h * 0.48, d * 0.512);
    const pwrLedMat = new THREE.MeshStandardMaterial({
      color: 0xff1e4d,
      emissive: 0xff003c,
      emissiveIntensity: 1.8,
      roughness: 0.2,
      toneMapped: false,
    });
    pwrLedMat.userData.baseHex = 0xff1e4d;
    ampAccentLedMaterials.push(pwrLedMat);
    const pwrSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.064, 0.022), pwrLedMat);
    pwrSwitch.position.set(-w * 0.21, h * 0.48, d * 0.518);
    pwrSwitch.rotation.x = -0.18;
    root.add(pwrBezel, pwrSwitch);

    const inOutBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.022, 10), this.matChrome);
    inOutBtn.rotation.x = Math.PI / 2;
    inOutBtn.position.set(w * 0.21, h * 0.34, d * 0.516);
    root.add(inOutBtn);

    // Classic Green -> Yellow -> Red 8-tick VU level columns ("ไฟนับขีด" independent L/R channels)
    const ledColors = getClassicVuLedPalette(8);
    for (let i = 0; i < ledColors.length; i++) {
      const leftMat = new THREE.MeshStandardMaterial({
        color: i === 0 ? ledColors[i] : 0x090d14,
        emissive: i === 0 ? ledColors[i] : 0x020408,
        emissiveIntensity: i === 0 ? 1.85 : 0,
        roughness: 0.16,
        toneMapped: false,
      });
      leftMat.userData.baseHex = ledColors[i];
      const rightMat = leftMat.clone();
      rightMat.userData.baseHex = ledColors[i];
      ampLeftLedMaterials.push(leftMat);
      ampRightLedMaterials.push(rightMat);
      ledMaterials.push(leftMat, rightMat);

      const cols = [w * 0.022, w * 0.062];
      cols.forEach((lx, colIdx) => {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.012, 0.02), colIdx === 0 ? leftMat : rightMat);
        led.position.set(lx, h * 0.21 + i * 0.021, d * 0.518);
        root.add(led);
      });
    }

    // Single solo drum/bass pulse bar ("ไฟขีดเดียวเดี่ยว")
    const soloBarMat = new THREE.MeshStandardMaterial({
      color: 0x090d14,
      emissive: 0x020408,
      emissiveIntensity: 0,
      roughness: 0.14,
      toneMapped: false,
    });
    soloBarMat.userData.baseHex = 0x00e5ff;
    singleBeatLedMaterials.push(soloBarMat);
    const soloBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, 0.013, 0.018), soloBarMat);
    soloBar.position.set(w * 0.042, h * 0.72, d * 0.517);
    root.add(soloBar);
  }

  // Helper: stepped trapezoid Heritage audio rack handle
  private addHeritageSteppedHandle(root: THREE.Group, x: number, h: number, zFront: number): void {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, h * 0.58, 12), this.matDarkInterior);
    post.position.set(x, h * 0.52, zFront + 0.042);
    root.add(post);

    for (const yCap of [h * 0.21, h * 0.83]) {
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.052, h * 0.14, 0.056), this.matBrushedMetal);
      block.position.set(x, yCap, zFront + 0.028);
      root.add(block);
    }
  }

  // 15. Custom Pro Power Amp Builder (Photo-accurate 3D handles, breakers, buttons, knobs & vivid kick-synced LEDs)
  private buildCustomProAmp(
    root: THREE.Group,
    catalogId: string,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    singleBeatLedMaterials: THREE.MeshStandardMaterial[],
    ampLeftLedMaterials: THREE.MeshStandardMaterial[],
    ampRightLedMaterials: THREE.MeshStandardMaterial[],
  ): void {
    const isSilverChassis = catalogId === 'amp_royal_k3600' || catalogId === 'amp_wartech_3600vz';
    const isHeritage = catalogId.startsWith('amp_heritage_');
    const isFourCh =
      catalogId === 'amp_tafn_q10004' ||
      catalogId === 'amp_heritage_ha6500' ||
      catalogId === 'amp_heritage_ha3600';
    const hasHeavyHandles =
      catalogId === 'amp_proeuro_ma3000' ||
      catalogId === 'amp_tdk_td26' ||
      catalogId === 'amp_royal_k3600' ||
      catalogId === 'amp_tafn_q10004' ||
      catalogId === 'amp_wartech_cyber_td' ||
      catalogId === 'amp_nps_pa2000';

    const chassisMat = isSilverChassis ? this.matChrome : this.matBrushedMetal;
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.86, d), chassisMat);
    chassis.position.set(0, h * 0.52, 0);
    root.add(chassis);

    for (const fx of [-w * 0.38, w * 0.38]) {
      for (const fz of [-d * 0.36, d * 0.36]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.024, 10), this.matDarkInterior);
        foot.position.set(fx, 0.012, fz);
        root.add(foot);
      }
    }

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.05, h * 0.88, 0.018), chassisMat);
      ear.position.set(side * (w * 0.48), h * 0.52, d * 0.49);
      root.add(ear);
    }

    // Vivid accent LED glow color matched to each amp family
    const accentHex =
      catalogId === 'amp_proeuro_ma3000' || catalogId === 'amp_wartech_cyber_td'
        ? 0x00e5ff
        : catalogId === 'amp_royal_k3600' || catalogId === 'amp_nps_pa2000'
          ? 0xff1e4d
          : catalogId === 'amp_tdk_td26' || catalogId === 'amp_tafn_q10004'
            ? 0xff9d00
            : isHeritage
              ? 0x00ffa6
              : 0x22ff55;

    const accentMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.1,
      roughness: 0.16,
      toneMapped: false,
    });
    accentMat.userData.baseHex = accentHex;
    ampAccentLedMaterials.push(accentMat);

    if (isHeritage) {
      for (const side of [-1, 1]) {
        this.addHeritageSteppedHandle(root, side * (w * 0.42), h, d * 0.5);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.008, h * 0.52, 0.009), accentMat);
        strip.position.set(side * (w * 0.42), h * 0.52, d * 0.5 + 0.056);
        root.add(strip);
      }
    } else if (hasHeavyHandles) {
      const handleMat = catalogId === 'amp_royal_k3600' ? this.matChrome : this.matDarkInterior;
      for (const side of [-1, 1]) {
        const hx = side * (w * 0.425);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.028, h * 0.72, 0.026), handleMat);
        bar.position.set(hx, h * 0.52, d * 0.545);
        const topArm = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.026, 0.05), handleMat);
        topArm.position.set(hx, h * 0.84, d * 0.52);
        const botArm = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.026, 0.05), handleMat);
        botArm.position.set(hx, h * 0.2, d * 0.52);
        const handleNeon = new THREE.Mesh(new THREE.BoxGeometry(0.009, h * 0.62, 0.009), accentMat);
        handleNeon.position.set(hx, h * 0.52, d * 0.56);
        root.add(bar, topArm, botArm, handleNeon);
      }
    } else {
      // Side bezel beat-indicator light bars for AB1800 & 3600VZ
      for (const side of [-1, 1]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.012, h * 0.56, 0.012), accentMat);
        strip.position.set(side * (w * 0.425), h * 0.52, d * 0.516);
        root.add(strip);
      }
    }

    const faceMat = this.matAmpFaces.get(catalogId) ?? this.matAmpFace;
    const face = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.86, 0.018), faceMat);
    face.position.set(0, h * 0.52, d * 0.5);
    root.add(face);

    // Model-specific 3D hardware: breakers, MUTE buttons, rockers
    if (catalogId === 'amp_aek_ab1800') {
      const breaker = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.11, 0.026), this.matGlossWhite);
      breaker.position.set(-w * 0.37, h * 0.5, d * 0.518);
      root.add(breaker);
    } else if (catalogId === 'amp_nps_pa2000') {
      const rockerMat = new THREE.MeshStandardMaterial({
        color: 0xff1e38,
        emissive: 0xff0022,
        emissiveIntensity: 1.4,
        toneMapped: false,
      });
      rockerMat.userData.baseHex = 0xff1e38;
      ampAccentLedMaterials.push(rockerMat);
      const redRocker = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.068, 0.022), rockerMat);
      redRocker.position.set(-w * 0.36, h * 0.44, d * 0.516);
      root.add(redRocker);
    } else if (catalogId === 'amp_heritage_85k_pro') {
      const muteMat = new THREE.MeshStandardMaterial({
        color: 0xff1e38,
        emissive: 0xff0022,
        emissiveIntensity: 1.3,
        toneMapped: false,
      });
      muteMat.userData.baseHex = 0xff1e38;
      ampAccentLedMaterials.push(muteMat);
      const muteBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.024, 12), muteMat);
      muteBtn.rotation.x = Math.PI / 2;
      muteBtn.position.set(-w * 0.14, h * 0.31, d * 0.516);
      root.add(muteBtn);

      const pwrRocker = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.048, 0.022), this.matDarkInterior);
      pwrRocker.position.set(w * 0.27, h * 0.31, d * 0.516);
      root.add(pwrRocker);
    } else if (catalogId === 'amp_royal_k3600') {
      const pwrRocker = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.042, 0.022), this.matDarkInterior);
      pwrRocker.position.set(w * 0.29, h * 0.72, d * 0.516);
      root.add(pwrRocker);
    }

    // 3D rotary knobs (layout matched to photo)
    const knobXs =
      catalogId === 'amp_heritage_85k_pro'
        ? [-w * 0.3, -w * 0.21]
        : isFourCh
          ? isHeritage
            ? [-w * 0.33, -w * 0.26, -w * 0.19, -w * 0.12]
            : [-w * 0.15, -w * 0.05, w * 0.05, w * 0.15]
          : catalogId === 'amp_aek_ab1800'
            ? [w * 0.18, w * 0.32]
            : catalogId === 'amp_nps_pa2000'
              ? [-w * 0.18, -w * 0.05]
              : catalogId === 'amp_royal_k3600'
                ? [-w * 0.12, w * 0.1]
                : [-w * 0.06, w * 0.06];

    const knobY =
      isHeritage || catalogId === 'amp_tafn_q10004'
        ? h * 0.3
        : catalogId === 'amp_royal_k3600'
          ? h * 0.72
          : catalogId === 'amp_aek_ab1800'
            ? h * 0.5
            : h * 0.36;

    for (const kx of knobXs) {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.028, 16), this.matDarkInterior);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(kx, knobY, d * 0.52);
      root.add(knob);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.017, 0.017, 0.008, 12),
        catalogId === 'amp_heritage_ha3600' ? this.matSpeakonBlue : this.matChrome,
      );
      cap.rotation.x = Math.PI / 2;
      cap.position.set(kx, knobY, d * 0.535);
      root.add(cap);
    }

    // Vivid saturated LED VU meter bars tailored to each amp's layout (linked to beat & kick detector!)
    const ledCols =
      catalogId === 'amp_heritage_ha6500' || catalogId === 'amp_heritage_ha3600'
        ? [-0.055, -0.02, 0.02, 0.055]
        : catalogId === 'amp_nps_pa2000'
          ? [w * 0.14, w * 0.22, w * 0.3]
          : catalogId === 'amp_aek_ab1800'
            ? [w * 0.23, w * 0.27]
            : [-0.03, 0.03];

    // Classic Green -> Yellow -> Red 8-segment LED VU meter bars across every custom pro amp
    const ledColors = getClassicVuLedPalette(8);

    const leftColSplit = Math.ceil(ledCols.length / 2);
    for (let i = 0; i < ledColors.length; i++) {
      const leftMat = new THREE.MeshStandardMaterial({
        color: i === 0 ? ledColors[i] : 0x090d14,
        emissive: i === 0 ? ledColors[i] : 0x020408,
        emissiveIntensity: i === 0 ? 1.85 : 0,
        roughness: 0.16,
        toneMapped: false,
      });
      leftMat.userData.baseHex = ledColors[i];
      const rightMat = leftMat.clone();
      rightMat.userData.baseHex = ledColors[i];
      ampLeftLedMaterials.push(leftMat);
      ampRightLedMaterials.push(rightMat);
      ledMaterials.push(leftMat, rightMat);

      ledCols.forEach((lx, colIdx) => {
        const xShift =
          catalogId === 'amp_royal_k3600'
            ? (colIdx === 0 ? 1 : -1) * i * 0.004
            : catalogId === 'amp_nps_pa2000'
              ? i * 0.007
              : 0;
        const yBase = catalogId === 'amp_royal_k3600' ? h * 0.56 : h * 0.28;
        const yStep = catalogId === 'amp_royal_k3600' ? h * 0.048 : h * 0.068;
        const led = new THREE.Mesh(
          new THREE.BoxGeometry(0.03, 0.011, 0.02),
          colIdx < leftColSplit ? leftMat : rightMat,
        );
        led.position.set(lx + xShift, yBase + i * yStep, d * 0.518);
        root.add(led);
      });
    }

    // Single solo drum/bass pulse bar ("ไฟขีดเดียวเดี่ยว") centered on amp faceplate
    const soloBarMat = new THREE.MeshStandardMaterial({
      color: 0x090d14,
      emissive: 0x020408,
      emissiveIntensity: 0,
      roughness: 0.14,
      toneMapped: false,
    });
    soloBarMat.userData.baseHex = accentHex;
    singleBeatLedMaterials.push(soloBarMat);
    const soloBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.18, 0.012, 0.018), soloBarMat);
    soloBar.position.set(0, h * 0.84, d * 0.517);
    root.add(soloBar);
  }

  // 16. Touring Amp Rack 4U
  private buildAmpRack4U(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    singleBeatLedMaterials: THREE.MeshStandardMaterial[],
    ampLeftLedMaterials: THREE.MeshStandardMaterial[],
    ampRightLedMaterials: THREE.MeshStandardMaterial[],
  ): void {
    const outerCase = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.matBlackDuratex);
    outerCase.position.set(0, h / 2, 0);
    root.add(outerCase);

    for (const sx of [-w / 2, w / 2]) {
      const vTrim = new THREE.Mesh(new THREE.BoxGeometry(0.032, h + 0.01, 0.032), this.matChrome);
      vTrim.position.set(sx, h / 2, d / 2);
      root.add(vTrim);
    }
    for (const sy of [0.02, h - 0.02]) {
      const hTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, 0.032, 0.032), this.matChrome);
      hTrim.position.set(0, sy, d / 2);
      root.add(hTrim);
    }

    const railNeonMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x00bfff,
      emissiveIntensity: 1.1,
      roughness: 0.15,
      toneMapped: false,
    });
    railNeonMat.userData.baseHex = 0x00e5ff;
    ampAccentLedMaterials.push(railNeonMat);
    for (const sx of [-w * 0.44, w * 0.44]) {
      const sideBar = new THREE.Mesh(new THREE.BoxGeometry(0.014, h * 0.82, 0.014), railNeonMat);
      sideBar.position.set(sx, h * 0.5, d * 0.512);
      root.add(sideBar);
    }

    for (let row = 0; row < 2; row++) {
      const ampFace = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.21, 0.02), this.matAmpFace);
      ampFace.position.set(0, 0.16 + row * 0.23, d * 0.5);
      root.add(ampFace);
    }

    const xover = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.12, 0.02), this.matBrushedMetal);
    xover.position.set(0, h - 0.11, d * 0.5);
    root.add(xover);

    const ledColors = getClassicVuLedPalette(8);
    for (let i = 0; i < ledColors.length; i++) {
      const leftMat = new THREE.MeshStandardMaterial({
        color: i === 0 ? ledColors[i] : 0x090d14,
        emissive: i === 0 ? ledColors[i] : 0x020408,
        emissiveIntensity: i === 0 ? 1.85 : 0,
        roughness: 0.16,
        toneMapped: false,
      });
      leftMat.userData.baseHex = ledColors[i];
      const rightMat = leftMat.clone();
      rightMat.userData.baseHex = ledColors[i];
      ampLeftLedMaterials.push(leftMat);
      ampRightLedMaterials.push(rightMat);
      ledMaterials.push(leftMat, rightMat);
      // Lower amp unit -> Left channel, Upper amp unit -> Right channel, Crossover -> Left
      const rowConfigs: Array<[number, THREE.MeshStandardMaterial]> = [
        [h - 0.11, leftMat],
        [0.16, leftMat],
        [0.39, rightMat],
      ];
      for (const [yRow, rowMat] of rowConfigs) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.022, 0.02), rowMat);
        led.position.set(-0.21 + i * 0.06, yRow, d * 0.518);
        root.add(led);
      }
    }

    // Single solo drum/bass pulse bar ("ไฟขีดเดียวเดี่ยว") across crossover bezel
    const soloRackMat = new THREE.MeshStandardMaterial({
      color: 0x090d14,
      emissive: 0x020408,
      emissiveIntensity: 0,
      roughness: 0.14,
      toneMapped: false,
    });
    soloRackMat.userData.baseHex = 0x00e5ff;
    singleBeatLedMaterials.push(soloRackMat);
    const soloRackBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.015, 0.02), soloRackMat);
    soloRackBar.position.set(0, h - 0.175, d * 0.518);
    root.add(soloRackBar);
  }

  // 17. Wireless UHF Mic Rack Case (Soundvision SU-990D & Micro Tech MT-777S with 4 tall antennas + drawer handle/lock!)
  private buildWirelessMicRack(
    root: THREE.Group,
    catalogId: string,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    hasDrawerLock: boolean,
  ): void {
    const outerCase = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.matBlackDuratex);
    outerCase.position.set(0, h / 2, 0);
    root.add(outerCase);

    for (const sx of [-w / 2, w / 2]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.032, h + 0.01, 0.032), this.matChrome);
      rail.position.set(sx, h / 2, d / 2);
      root.add(rail);
    }
    for (const sy of [0.02, h - 0.02]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, 0.032, 0.032), this.matChrome);
      rail.position.set(0, sy, d / 2);
      root.add(rail);
    }

    // Recessed spring-loaded side carry handles on case sides
    for (const side of [-1, 1]) {
      const sidePlate = new THREE.Mesh(new THREE.BoxGeometry(0.02, h * 0.36, d * 0.34), this.matChrome);
      sidePlate.position.set(side * (w * 0.506), h * 0.5, 0);
      root.add(sidePlate);
    }

    const faceMat = this.matAmpFaces.get(catalogId) ?? this.matAmpFace;
    const face = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, h * 0.88, 0.02), faceMat);
    face.position.set(0, h / 2, d * 0.5);
    root.add(face);

    // 4 Tall UHF Whip Antennas rising cleanly
    const antXs = [-w * 0.38, -w * 0.2, w * 0.2, w * 0.38];
    const antLen = 0.48;
    antXs.forEach((ax, idx) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.04, 10), this.matChrome);
      base.position.set(ax, h + 0.015, d * 0.36);
      root.add(base);

      const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.012, antLen, 8), this.matDarkInterior);
      whip.position.set(ax, h + antLen * 0.5 + 0.02, d * 0.36);
      if (hasDrawerLock) {
        whip.rotation.z = idx < 2 ? 0.18 : -0.18;
      }
      root.add(whip);
    });

    if (hasDrawerLock) {
      // Aluminum pull bar + silver key lock cylinder on MT-777S lower drawer
      const pullHandle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.032), this.matChrome);
      pullHandle.position.set(0, h * 0.24, d * 0.525);
      const lockCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.022, 12), this.matChrome);
      lockCyl.rotation.x = Math.PI / 2;
      lockCyl.position.set(0, h * 0.36, d * 0.52);
      root.add(pullHandle, lockCyl);
    }

    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: i < 2 ? 1.6 : 0.4,
        roughness: 0.2,
        toneMapped: false,
      });
      ledMaterials.push(mat);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.014, 0.016), mat);
      bar.position.set(-0.14 + i * 0.095, h * 0.72, d * 0.516);
      root.add(bar);
    }
  }

  // 18. Heritage H2020 Control Amplifier Pre-Mixer (Matches image-5 — 20 knobs, 6 mic jacks, stepped handles!)
  private buildHeritagePreAmp(
    root: THREE.Group,
    catalogId: string,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
  ): void {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.88, d), this.matBrushedMetal);
    chassis.position.set(0, h * 0.52, 0);
    root.add(chassis);

    for (const side of [-1, 1]) {
      this.addHeritageSteppedHandle(root, side * (w * 0.42), h, d * 0.5);
    }

    const faceMat = this.matAmpFaces.get(catalogId) ?? this.matAmpFace;
    const face = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.88, 0.02), faceMat);
    face.position.set(0, h * 0.52, d * 0.5);
    root.add(face);

    const skirtGeo = new THREE.CylinderGeometry(0.017, 0.0185, 0.01, 12);
    skirtGeo.rotateX(Math.PI / 2);
    const knobGeo = new THREE.CylinderGeometry(0.012, 0.014, 0.02, 12);
    knobGeo.rotateX(Math.PI / 2);
    const capGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.006, 10);
    capGeo.rotateX(Math.PI / 2);

    const addPreKnob = (kx: number, ky: number) => {
      const s = new THREE.Mesh(skirtGeo, this.matGoldAccent);
      s.position.set(kx, ky, d * 0.513);
      const k = new THREE.Mesh(knobGeo, this.matDarkInterior);
      k.position.set(kx, ky, d * 0.522);
      const c = new THREE.Mesh(capGeo, this.matChrome);
      c.position.set(kx, ky, d * 0.533);
      root.add(s, k, c);
    };

    // 3x3 Left MIC 1-6 + BASS/MIDDLE/TREBLE grid + HORN/MASTER MIC
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        addPreKnob(-w * 0.34 + col * 0.068, h * 0.78 - row * 0.056);
      }
    }
    addPreKnob(-w * 0.11, h * 0.65);
    addPreKnob(-w * 0.11, h * 0.48);

    // Bottom 4 frequency crossover knobs (SUB / MID / HORN / HIGH)
    for (let i = 0; i < 4; i++) {
      addPreKnob(-w * 0.11 + i * 0.064, h * 0.24);
    }

    // 3 top-right CD1 / CD2 / MONITOR knobs + small frequency trim knobs
    for (let col = 0; col < 3; col++) {
      addPreKnob(w * 0.14 + col * 0.072, h * 0.78);
    }

    // 6 silver 1/4" TRS Mic Jacks bottom-left
    const jackGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.014, 10);
    jackGeo.rotateX(Math.PI / 2);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const jack = new THREE.Mesh(jackGeo, this.matChrome);
        jack.position.set(-w * 0.34 + col * 0.068, h * 0.3 - row * 0.055, d * 0.514);
        root.add(jack);
      }
    }

    // 5 center tactile buttons (MIC L MUTE(red) R MONO)
    for (let b = 0; b < 5; b++) {
      const btn = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.018, 0.016),
        b === 2 ? this.matTamumiRed : this.matGlossWhite,
      );
      btn.position.set(-0.044 + b * 0.022, h * 0.38, d * 0.515);
      root.add(btn);
    }

    // Tall center LEFT DISPLAY RIGHT dual LED meter
    const colors = [0x22c55e, 0x22c55e, 0x22c55e, 0xfacc15, 0xef4444];
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: colors[i],
        emissive: colors[i],
        emissiveIntensity: i === 0 ? 1.5 : 0.18,
        roughness: 0.2,
        toneMapped: false,
      });
      ledMaterials.push(mat);
      for (const lx of [-0.018, 0.018]) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.014, 0.016), mat);
        led.position.set(lx, h * 0.48 + i * (h * 0.075), d * 0.517);
        root.add(led);
      }
    }
  }

  private hashInstancePhase(instanceId: string): number {
    let hash = 0;
    for (let i = 0; i < instanceId.length; i++) {
      hash = (hash * 31 + instanceId.charCodeAt(i)) | 0;
    }
    return ((Math.abs(hash) % 100) / 100) * Math.PI * 2;
  }

  // Helper: Smooth wind-driven vertex shader for Thai National Flag cloth (pinned cleanly at x = 0 pole edge!)
  private createWavingThaiFlagMesh(flagW: number, flagH: number, waveUniform: { value: number }): THREE.Mesh {
    const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 24, 12);
    flagGeo.translate(flagW * 0.5, 0, 0);

    const flagMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.tex.thaiFlag,
      roughness: 0.62,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    flagMat.customProgramCacheKey = () => 'thai_flag_cloth_wave_v1';
    flagMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWaveTime = waveUniform;
      shader.vertexShader =
        `uniform float uWaveTime;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float pin = smoothstep(0.02, 0.96, uv.x);
          float w1 = sin(uv.x * 7.5 - uWaveTime * 4.4 + uv.y * 1.4);
          float w2 = cos(uv.x * 13.0 - uWaveTime * 6.8);
          transformed.z += (w1 * 0.11 + w2 * 0.035) * pin;
          transformed.y += sin(uv.x * 5.0 - uWaveTime * 3.1) * 0.035 * pin;`,
        );
    };
    const mesh = new THREE.Mesh(flagGeo, flagMat);
    return mesh;
  }

  // Helper: 4-chord galvanized truss beam segment
  private addBoxTrussSpan(
    root: THREE.Group,
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    section = 0.22,
  ): void {
    const p1 = new THREE.Vector3(x1, y1, z1);
    const p2 = new THREE.Vector3(x2, y2, z2);
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 0.05) return;

    const grp = new THREE.Group();
    grp.position.copy(p1).lerp(p2, 0.5);
    grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());

    const half = section * 0.5;
    const chordGeo = new THREE.CylinderGeometry(0.018, 0.018, len, 6);
    for (const cx of [-half, half]) {
      for (const cz of [-half, half]) {
        const chord = new THREE.Mesh(chordGeo, this.matGalvTruss);
        chord.position.set(cx, 0, cz);
        grp.add(chord);
      }
    }

    const step = 0.45;
    const numRungs = Math.max(2, Math.floor(len / step));
    const rungGeo = new THREE.BoxGeometry(section, 0.016, 0.016);
    const sideRungGeo = new THREE.BoxGeometry(0.016, 0.016, section);
    for (let i = 0; i <= numRungs; i++) {
      const ry = -len * 0.5 + (i / numRungs) * len;
      const rFront = new THREE.Mesh(rungGeo, this.matGalvTruss);
      rFront.position.set(0, ry, half);
      const rBack = new THREE.Mesh(rungGeo, this.matGalvTruss);
      rBack.position.set(0, ry, -half);
      const rLeft = new THREE.Mesh(sideRungGeo, this.matGalvTruss);
      rLeft.position.set(-half, ry, 0);
      const rRight = new THREE.Mesh(sideRungGeo, this.matGalvTruss);
      rRight.position.set(half, ry, 0);
      grp.add(rFront, rBack, rLeft, rRight);
    }

    root.add(grp);
  }

  // 19. Outdoor Movie Screen + Waving Thai Flag (จอหนังกลางแปลงพร้อมธงชาติไทยสะบัด)
  private buildOutdoorCinemaScreen(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);
    const waveShaderUniform = { value: 0 };
    const screenShaderUniform = { value: 0 };

    const towerX = w * 0.46; // +-2.48m
    const trussH = 3.55;

    // Galvanized steel base footplates & heavy outrigger skids
    for (const sx of [-towerX, towerX]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 1.55), this.matBrushedMetal);
      foot.position.set(sx, 0.025, 0);
      root.add(foot);
      // Left & right vertical box truss columns
      this.addBoxTrussSpan(root, sx, 0.05, 0, sx, trussH, 0, 0.22);

      // Rear angled stabilizer steel struts + ground stakes
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.35, 8), this.matGalvTruss);
      brace.position.set(sx, 1.05, -0.58);
      brace.rotation.x = 0.46;
      root.add(brace);

      // Taut diagonal front & back tension guy-ropes to ground stakes
      for (const zDir of [-1, 1]) {
        const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.26, 6), this.matGoldAccent);
        stake.position.set(sx * 1.06, 0.1, zDir * 0.82);
        stake.rotation.x = zDir * 0.25;
        root.add(stake);

        const ropeP1 = new THREE.Vector3(sx, trussH * 0.85, 0);
        const ropeP2 = new THREE.Vector3(sx * 1.06, 0.18, zDir * 0.82);
        const ropeDir = new THREE.Vector3().subVectors(ropeP2, ropeP1);
        const rope = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.008, ropeDir.length(), 6),
          this.matChrome,
        );
        rope.position.copy(ropeP1).lerp(ropeP2, 0.5);
        rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ropeDir.normalize());
        root.add(rope);
      }
    }

    // Horizontal upper & lower truss spans framing the projection screen
    this.addBoxTrussSpan(root, -towerX, trussH - 0.14, 0, towerX, trussH - 0.14, 0, 0.2);
    this.addBoxTrussSpan(root, -towerX, 0.62, 0, towerX, 0.62, 0, 0.18);

    // Ornate Red/Gold Marquee Header Banner + 14 warm chase bulbs
    const marquee = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.42, 0.14), this.matMarqueeBanner);
    marquee.position.set(0, trussH + 0.14, 0.06);
    root.add(marquee);

    const marqueeBulbMats: THREE.MeshStandardMaterial[] = [0, 1, 2].map(
      () =>
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xf59e0b,
          emissiveIntensity: 2.2,
          roughness: 0.2,
        }),
    );
    const bulbGeo = new THREE.SphereGeometry(0.032, 8, 6);
    for (let i = 0; i < 14; i++) {
      const bx = -w * 0.4 + (i / 13) * (w * 0.8);
      const bulb = new THREE.Mesh(bulbGeo, marqueeBulbMats[i % 3]);
      bulb.position.set(bx, trussH + 0.36, 0.12);
      root.add(bulb);
    }

    // Tensioned dark vinyl backing + glowing 16:9 projected cinema frame (animated via shader shimmer)
    const screenW = w * 0.82;
    const screenH = 2.48;
    const screenY = 1.96;

    const screenBack = new THREE.Mesh(new THREE.BoxGeometry(screenW + 0.08, screenH + 0.08, 0.04), this.matDarkInterior);
    screenBack.position.set(0, screenY, 0.04);
    root.add(screenBack);

    const screenMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.tex.cinemaScreenFrame,
      emissive: 0xffffff,
      emissiveMap: this.tex.cinemaScreenFrame,
      emissiveIntensity: 1.12,
      roughness: 0.42,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    screenMat.customProgramCacheKey = () => 'cinema_screen_projection_v1';
    screenMat.onBeforeCompile = (shader) => {
      shader.uniforms.uCinemaTime = screenShaderUniform;
      shader.fragmentShader =
        `uniform float uCinemaTime;\n` +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          float scan = 0.94 + 0.06 * sin(vMapUv.y * 42.0 - uCinemaTime * 8.0);
          float pulse = 0.95 + 0.05 * sin(uCinemaTime * 2.6 + vMapUv.x * 3.14);
          totalEmissiveRadiance *= scan * pulse;`,
        );
    };

    const cinemaMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMat);
    cinemaMesh.position.set(0, screenY, 0.066);
    root.add(cinemaMesh);

    // Tall mounted Flagpole(s) with Gold Finials & Waving Thai National Flags (ธงชาติไทยสะบัด)
    for (const side of [-1, 1]) {
      const poleX = side * (towerX + 0.04);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.55, 10), this.matChrome);
      pole.position.set(poleX, trussH + 0.72, 0);
      root.add(pole);

      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), this.matGoldAccent);
      finial.position.set(poleX, trussH + 1.51, 0);
      root.add(finial);
    }

    const mainFlag = this.createWavingThaiFlagMesh(1.18, 0.78, waveShaderUniform);
    mainFlag.position.set(towerX + 0.05, trussH + 1.06, 0);
    mainFlag.rotation.y = -0.15;
    root.add(mainFlag);

    const leftFlag = this.createWavingThaiFlagMesh(0.92, 0.62, waveShaderUniform);
    leftFlag.position.set(-towerX - 0.03, trussH + 1.12, 0);
    leftFlag.rotation.y = Math.PI + 0.15;
    root.add(leftFlag);

    let pointLight: THREE.PointLight | undefined;
    if (!isGhost) {
      pointLight = new THREE.PointLight(0xfde68a, 2.4, 16, 1.4);
      pointLight.position.set(0, screenY + 0.4, 1.6);
      root.add(pointLight);
    }

    return {
      type: 'outdoor_cinema',
      pointLight,
      lensMats: [],
      waveShaderUniform,
      screenShaderUniform,
      screenMat,
      cinemaMesh,
      defaultScreenMat: screenMat,
      marqueeBulbMats,
      phaseOffset,
    };
  }

  // 20. Standalone Waving Thai National Flag Pole (เสาธงชาติไทยสะบัดพลิ้ว)
  private buildThaiFlagPole(
    root: THREE.Group,
    instanceId: string,
    _w: number,
    h: number,
    _d: number,
  ): AnimatedLightRig {
    const phaseOffset = this.hashInstancePhase(instanceId);
    const waveShaderUniform = { value: 0 };

    const plinthMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.78 });
    const baseStep1 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.76), plinthMat);
    baseStep1.position.y = 0.08;
    const baseStep2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 0.52), plinthMat);
    baseStep2.position.y = 0.28;
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.08, 16), this.matChrome);
    flange.position.y = 0.44;
    root.add(baseStep1, baseStep2, flange);

    const poleLen = Math.max(3.2, h - 0.58);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.044, poleLen, 14), this.matChrome);
    pole.position.y = 0.44 + poleLen * 0.5;
    root.add(pole);

    const goldRing = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.06, 14), this.matGoldAccent);
    goldRing.position.y = 0.44 + poleLen;
    const goldSphere = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 10), this.matGoldAccent);
    goldSphere.position.y = 0.5 + poleLen;
    const goldSpire = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.16, 12), this.matGoldAccent);
    goldSpire.position.y = 0.62 + poleLen;
    root.add(goldRing, goldSphere, goldSpire);

    // Smoothly waving 1.35m x 0.90m Thai National Flag pinned to top of pole
    const flag = this.createWavingThaiFlagMesh(1.35, 0.9, waveShaderUniform);
    flag.position.set(0.03, 0.44 + poleLen - 0.5, 0);
    root.add(flag);

    return {
      type: 'thai_flag',
      lensMats: [],
      waveShaderUniform,
      phaseOffset,
    };
  }

  // 21. A-URANUS LED Stage Par RDM (ไฟเวที LED เปลี่ยนสีสว่างพร้อมขาตั้งคู่)
  private buildLedParStage(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);

    const blackMetal = new THREE.MeshStandardMaterial({
      color: 0x161920,
      roughness: 0.42,
      metalness: 0.68,
    });

    const baseBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.022, 0.055), blackMetal);
    baseBar.position.set(0, 0.014, 0.02);
    root.add(baseBar);

    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.26, 0.052), blackMetal);
      arm.position.set(side * (w * 0.42), 0.145, 0.0);
      arm.rotation.z = side * 0.09;
      root.add(arm);

      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.032, 12), this.matDarkInterior);
      knob.rotation.z = Math.PI / 2;
      knob.position.set(side * (w * 0.455), 0.255, 0.0);
      root.add(knob);
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.265, 0.0);
    headPivot.rotation.x = -0.24;
    root.add(headPivot);

    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.195, 0.14, 12), blackMetal);
    housing.rotation.x = Math.PI / 2;
    headPivot.add(housing);

    const bezelCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.184, 0.184, 0.024, 24, 1, true),
      blackMetal,
    );
    bezelCollar.rotation.x = Math.PI / 2;
    bezelCollar.position.set(0, 0, 0.072);
    headPivot.add(bezelCollar);

    const facePlate = new THREE.Mesh(new THREE.CircleGeometry(0.165, 24), this.matDarkInterior);
    facePlate.position.set(0, 0, 0.068);
    headPivot.add(facePlate);

    const lensMats: THREE.MeshStandardMaterial[] = [0xef4444, 0x22c55e, 0x3b82f6].map(
      (hex) =>
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 3.4,
          roughness: 0.15,
          metalness: 0.1,
        }),
    );

    const ledGeo = new THREE.SphereGeometry(0.022, 10, 8);
    const ledPositions: Array<[number, number, number]> = [[0, 0, 0]];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ledPositions.push([Math.cos(a) * 0.062, Math.sin(a) * 0.062, (i % 2) + 1]);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ledPositions.push([Math.cos(a) * 0.122, Math.sin(a) * 0.122, i % 3]);
    }
    for (const [lx, ly, ch] of ledPositions) {
      const lens = new THREE.Mesh(ledGeo, lensMats[ch]);
      lens.scale.set(1, 1, 0.55);
      lens.position.set(lx, ly, 0.074);
      headPivot.add(lens);
    }

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: isGhost ? 0.06 : 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const washConeGeo = new THREE.CylinderGeometry(0.14, 0.58, 2.3, 20, 1, true);
    washConeGeo.translate(0, -1.15, 0);
    washConeGeo.rotateX(-Math.PI / 2);
    const washCone = new THREE.Mesh(washConeGeo, beamMat);
    washCone.position.set(0, 0, 0.08);
    washCone.userData.noShadow = true;
    washCone.raycast = () => {};
    headPivot.add(washCone);

    const washHaloMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: isGhost ? 0.04 : 0.13,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const washHalo = new THREE.Mesh(new THREE.CircleGeometry(0.62, 22), washHaloMat);
    washHalo.rotation.x = -Math.PI / 2;
    washHalo.position.set(0, 0.025, d * 0.5 + 0.55);
    washHalo.userData.noShadow = true;
    washHalo.raycast = () => {};
    root.add(washHalo);

    let pointLight: THREE.PointLight | undefined;
    if (!isGhost) {
      pointLight = new THREE.PointLight(0x38bdf8, 2.8, 13, 1.5);
      pointLight.position.set(0, h * 0.65, 0.45);
      root.add(pointLight);
    }

    return {
      type: 'par_led',
      beamMat,
      washHaloMat,
      pointLight,
      lensMats,
      phaseOffset,
    };
  }

  // 22. Mini Moving Head Beam Light (ไฟบีม Moving Head หมุนไปมา ไฟเปลี่ยนสีวนไปเรื่อยๆ)
  private buildMovingBeam(
    root: THREE.Group,
    instanceId: string,
    _w: number,
    _h: number,
    _d: number,
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);

    const matteBlack = new THREE.MeshStandardMaterial({
      color: 0x15181f,
      roughness: 0.48,
      metalness: 0.42,
    });

    for (const fx of [-0.12, 0.12]) {
      for (const fz of [-0.11, 0.11]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.018, 10), this.matDarkInterior);
        foot.position.set(fx, 0.009, fz);
        root.add(foot);
      }
    }

    const baseLower = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.28), matteBlack);
    baseLower.position.set(0, 0.072, 0);
    root.add(baseLower);

    const baseTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.24), matteBlack);
    baseTop.position.set(0, 0.145, 0);
    root.add(baseTop);

    const lcdBezel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.044, 0.012), this.matDarkInterior);
    lcdBezel.position.set(0, 0.088, 0.141);
    root.add(lcdBezel);

    const lcdScreenMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });
    const lcdScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.028), lcdScreenMat);
    lcdScreen.position.set(0, 0.088, 0.148);
    root.add(lcdScreen);

    for (let b = 0; b < 4; b++) {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.01, 8), this.matChrome);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(-0.036 + b * 0.024, 0.048, 0.144);
      root.add(btn);
    }

    const panPivot = new THREE.Group();
    panPivot.position.set(0, 0.165, 0);
    root.add(panPivot);

    const turntable = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.03, 18), matteBlack);
    turntable.position.y = 0.015;
    panPivot.add(turntable);

    const yokeSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.045, 0.12), matteBlack);
    yokeSaddle.position.y = 0.042;
    panPivot.add(yokeSaddle);

    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.26, 0.11), matteBlack);
      arm.position.set(side * 0.125, 0.18, 0);
      panPivot.add(arm);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.054, 14), matteBlack);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(side * 0.125, 0.29, 0);
      panPivot.add(cap);
    }

    const tiltPivot = new THREE.Group();
    tiltPivot.position.set(0, 0.29, 0);
    panPivot.add(tiltPivot);

    const headBody = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.108, 0.24, 10), matteBlack);
    headBody.rotation.x = Math.PI / 2;
    tiltPivot.add(headBody);

    const rearCap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.096, 0.045, 10), this.matDarkInterior);
    rearCap.rotation.x = Math.PI / 2;
    rearCap.position.set(0, 0, -0.13);
    tiltPivot.add(rearCap);

    const frontLensCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.095, 0.025, 20, 1, true),
      this.matDarkInterior,
    );
    frontLensCollar.rotation.x = Math.PI / 2;
    frontLensCollar.position.set(0, 0, 0.118);
    tiltPivot.add(frontLensCollar);

    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 3.8,
      roughness: 0.12,
      metalness: 0.15,
    });
    const lensDome = new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 12), lensMat);
    lensDome.scale.set(1, 1, 0.48);
    lensDome.position.set(0, 0, 0.112);
    tiltPivot.add(lensDome);

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: isGhost ? 0.06 : 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const outerBeamGeo = new THREE.CylinderGeometry(0.055, 0.42, 7.2, 18, 1, true);
    outerBeamGeo.translate(0, -3.6, 0);
    outerBeamGeo.rotateX(-Math.PI / 2);
    const outerBeam = new THREE.Mesh(outerBeamGeo, beamMat);
    outerBeam.position.set(0, 0, 0.12);
    outerBeam.userData.noShadow = true;
    outerBeam.raycast = () => {};
    tiltPivot.add(outerBeam);

    const innerBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: isGhost ? 0.04 : 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const innerBeamGeo = new THREE.CylinderGeometry(0.025, 0.16, 7.2, 12, 1, true);
    innerBeamGeo.translate(0, -3.6, 0);
    innerBeamGeo.rotateX(-Math.PI / 2);
    const innerBeam = new THREE.Mesh(innerBeamGeo, innerBeamMat);
    innerBeam.position.set(0, 0, 0.12);
    innerBeam.userData.noShadow = true;
    innerBeam.raycast = () => {};
    tiltPivot.add(innerBeam);

    let pointLight: THREE.PointLight | undefined;
    if (!isGhost) {
      pointLight = new THREE.PointLight(0xf59e0b, 2.2, 11, 1.5);
      pointLight.position.set(0, 0, 0.35);
      tiltPivot.add(pointLight);
    }

    return {
      type: 'moving_beam',
      panPivot,
      tiltPivot,
      beamMat,
      innerBeamMat,
      pointLight,
      lensMats: [lensMat],
      phaseOffset,
    };
  }

  // 23. WARTECH 8000RMS 3U Pro Power Amp (Glowing cyan-blue handle rails + vivid 12-stage beat VU meters)
  private buildWartech8000Rms(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    singleBeatLedMaterials: THREE.MeshStandardMaterial[],
    ampLeftLedMaterials: THREE.MeshStandardMaterial[],
    ampRightLedMaterials: THREE.MeshStandardMaterial[],
  ): void {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.88, d), this.matDarkInterior);
    chassis.position.set(0, h * 0.52, 0);
    root.add(chassis);

    for (const fx of [-w * 0.38, w * 0.38]) {
      for (const fz of [-d * 0.38, d * 0.38]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.024, 10), this.matDarkInterior);
        foot.position.set(fx, 0.012, fz);
        root.add(foot);
      }
    }

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.048, h * 0.9, 0.018), this.matBrushedMetal);
      ear.position.set(side * (w * 0.48), h * 0.52, d * 0.49);
      root.add(ear);
      for (const sy of [h * 0.16, h * 0.88]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.014, 8), this.matChrome);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(side * (w * 0.482), sy, d * 0.502);
        root.add(bolt);
      }
    }

    const faceMat = this.matAmpFaces.get('amp_wartech_8000rms') ?? this.matAmpFace;
    const face = new THREE.Mesh(new THREE.BoxGeometry(w * 0.91, h * 0.88, 0.018), faceMat);
    face.position.set(0, h * 0.52, d * 0.5);
    root.add(face);

    // Beat-reactive electric cyan-blue handle LED rails & center mode window
    const blueHandleLedMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x00b8ff,
      emissiveIntensity: 2.2,
      roughness: 0.12,
      toneMapped: false,
    });
    blueHandleLedMat.userData.baseHex = 0x00e5ff;
    ampAccentLedMaterials.push(blueHandleLedMat);
    for (const side of [-1, 1]) {
      const hx = side * (w * 0.422);
      const handleBody = new THREE.Mesh(new THREE.BoxGeometry(0.036, h * 0.78, 0.036), this.matBrushedMetal);
      handleBody.position.set(hx, h * 0.52, d * 0.532);
      const topElbow = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.034, 0.056), this.matDarkInterior);
      topElbow.position.set(hx, h * 0.9, d * 0.52);
      const botElbow = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.034, 0.056), this.matDarkInterior);
      botElbow.position.set(hx, h * 0.14, d * 0.52);
      const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.012, h * 0.72, 0.014), blueHandleLedMat);
      blueBar.position.set(hx, h * 0.52, d * 0.553);
      root.add(handleBody, topElbow, botElbow, blueBar);
    }

    const pwrSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.044, 0.018), this.matDarkInterior);
    pwrSwitch.position.set(-w * 0.352, h * 0.48, d * 0.514);
    root.add(pwrSwitch);

    for (const sy of [h * 0.125, h * 0.915]) {
      const louverBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.012, 0.014), this.matBrushedMetal);
      louverBar.position.set(0, sy, d * 0.511);
      root.add(louverBar);
    }

    for (const kx of [-w * 0.095, w * 0.095]) {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.028, 18), this.matDarkInterior);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(kx, h * 0.36, d * 0.522);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 14), this.matBrushedMetal);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(kx, h * 0.36, d * 0.537);
      root.add(knob, cap);
    }

    const centerBlue = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, 0.014), blueHandleLedMat);
    centerBlue.position.set(0, h * 0.52, d * 0.514);
    root.add(centerBlue);

    // Twin 12-segment classic Green -> Yellow -> Red VU LED ladders (7 green -> 3 yellow -> 2 red)
    const vuColors = getClassicVuLedPalette(12);
    for (let i = 0; i < 12; i++) {
      const leftMat = new THREE.MeshStandardMaterial({
        color: i === 0 ? vuColors[i] : 0x090d14,
        emissive: i === 0 ? vuColors[i] : 0x020408,
        emissiveIntensity: i === 0 ? 1.85 : 0,
        roughness: 0.16,
        toneMapped: false,
      });
      leftMat.userData.baseHex = vuColors[i];
      const rightMat = leftMat.clone();
      rightMat.userData.baseHex = vuColors[i];
      ampLeftLedMaterials.push(leftMat);
      ampRightLedMaterials.push(rightMat);
      ledMaterials.push(leftMat, rightMat);
      [-0.038, 0.038].forEach((lx, colIdx) => {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.0125, 0.022), colIdx === 0 ? leftMat : rightMat);
        led.position.set(lx, h * 0.25 + i * (h * 0.047), d * 0.519);
        root.add(led);
      });
    }

    // Single solo drum/bass pulse bar ("ไฟขีดเดียวเดี่ยว") across upper-center faceplate
    const soloBar8000 = new THREE.MeshStandardMaterial({
      color: 0x090d14,
      emissive: 0x020408,
      emissiveIntensity: 0,
      roughness: 0.14,
      toneMapped: false,
    });
    soloBar8000.userData.baseHex = 0x00e5ff;
    singleBeatLedMaterials.push(soloBar8000);
    const soloMesh8000 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.28, 0.014, 0.018), soloBar8000);
    soloMesh8000.position.set(0, h * 0.86, d * 0.518);
    root.add(soloMesh8000);
  }

  // 24. WARTECH 5000RMS 3U Charcoal Amp (Beat-reactive red handle pinstripes + vivid 10-stage meters)
  private buildWartech5000Rms(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    singleBeatLedMaterials: THREE.MeshStandardMaterial[],
    ampLeftLedMaterials: THREE.MeshStandardMaterial[],
    ampRightLedMaterials: THREE.MeshStandardMaterial[],
  ): void {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.88, d), this.matBrushedMetal);
    chassis.position.set(0, h * 0.52, 0);
    root.add(chassis);

    for (const fx of [-w * 0.38, w * 0.38]) {
      for (const fz of [-d * 0.38, d * 0.38]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.022, 10), this.matDarkInterior);
        foot.position.set(fx, 0.011, fz);
        root.add(foot);
      }
    }

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.052, h * 0.9, 0.018), this.matBrushedMetal);
      ear.position.set(side * (w * 0.48), h * 0.52, d * 0.49);
      root.add(ear);
      for (const sy of [h * 0.2, h * 0.84]) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, 0.022), this.matDarkInterior);
        slot.position.set(side * (w * 0.485), sy, d * 0.492);
        root.add(slot);
      }
    }

    const faceMat = this.matAmpFaces.get('amp_wartech_5000rms') ?? this.matAmpFace;
    const face = new THREE.Mesh(new THREE.BoxGeometry(w * 0.91, h * 0.88, 0.018), faceMat);
    face.position.set(0, h * 0.52, d * 0.5);
    root.add(face);

    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xff1e38,
      emissive: 0xff0022,
      emissiveIntensity: 1.5,
      roughness: 0.16,
      toneMapped: false,
    });
    stripeMat.userData.baseHex = 0xff1e38;
    ampAccentLedMaterials.push(stripeMat);
    for (const side of [-1, 1]) {
      const hx = side * (w * 0.418);
      const handleBody = new THREE.Mesh(new THREE.BoxGeometry(0.036, h * 0.78, 0.036), this.matBrushedMetal);
      handleBody.position.set(hx, h * 0.52, d * 0.532);
      const topElbow = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.055), this.matDarkInterior);
      topElbow.position.set(hx, h * 0.89, d * 0.52);
      const botElbow = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.055), this.matDarkInterior);
      botElbow.position.set(hx, h * 0.15, d * 0.52);
      const pinstripe = new THREE.Mesh(new THREE.BoxGeometry(0.01, h * 0.72, 0.012), stripeMat);
      pinstripe.position.set(hx, h * 0.52, d * 0.552);
      root.add(handleBody, topElbow, botElbow, pinstripe);
    }

    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.052, 0.02), this.matDarkInterior);
    rocker.position.set(-w * 0.35, h * 0.48, d * 0.515);
    rocker.rotation.x = -0.15;
    root.add(rocker);

    for (const kx of [-w * 0.088, w * 0.088]) {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.029, 0.028, 18), this.matDarkInterior);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(kx, h * 0.36, d * 0.522);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.008, 14), this.matChrome);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(kx, h * 0.36, d * 0.537);
      root.add(knob, cap);
    }

    const cyanMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x00bfff,
      emissiveIntensity: 2.0,
      toneMapped: false,
    });
    cyanMat.userData.baseHex = 0x00e5ff;
    const amberMat = new THREE.MeshStandardMaterial({
      color: 0xff8800,
      emissive: 0xff6600,
      emissiveIntensity: 1.8,
      toneMapped: false,
    });
    amberMat.userData.baseHex = 0xff8800;
    ampAccentLedMaterials.push(cyanMat, amberMat);
    const cyanWindow = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.014), cyanMat);
    cyanWindow.position.set(0, h * 0.58, d * 0.514);
    const amberPill = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.014, 0.014), amberMat);
    amberPill.position.set(0, h * 0.42, d * 0.514);
    root.add(cyanWindow, amberPill);

    // Twin 10-segment classic Green -> Yellow -> Red VU LED meters
    const vuColors = getClassicVuLedPalette(10);
    for (let i = 0; i < 10; i++) {
      const leftMat = new THREE.MeshStandardMaterial({
        color: i === 0 ? vuColors[i] : 0x090d14,
        emissive: i === 0 ? vuColors[i] : 0x020408,
        emissiveIntensity: i === 0 ? 1.85 : 0,
        roughness: 0.16,
        toneMapped: false,
      });
      leftMat.userData.baseHex = vuColors[i];
      const rightMat = leftMat.clone();
      rightMat.userData.baseHex = vuColors[i];
      ampLeftLedMaterials.push(leftMat);
      ampRightLedMaterials.push(rightMat);
      ledMaterials.push(leftMat, rightMat);
      [-0.032, 0.032].forEach((lx, colIdx) => {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.02), colIdx === 0 ? leftMat : rightMat);
        led.position.set(lx, h * 0.27 + i * (h * 0.052), d * 0.518);
        root.add(led);
      });
    }

    // Single solo drum/bass pulse bar ("ไฟขีดเดียวเดี่ยว") across top bezel
    const soloBar5000 = new THREE.MeshStandardMaterial({
      color: 0x090d14,
      emissive: 0x020408,
      emissiveIntensity: 0,
      roughness: 0.14,
      toneMapped: false,
    });
    soloBar5000.userData.baseHex = 0xff2244;
    singleBeatLedMaterials.push(soloBar5000);
    const soloMesh5000 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.26, 0.014, 0.018), soloBar5000);
    soloMesh5000.position.set(0, h * 0.86, d * 0.518);
    root.add(soloMesh5000);
  }

  // 24B. WARTECH BIPOLAR 3600 RMS by K.ENGINEER (Deep rack chassis, 3D louvers, heatsinks, rear fans & I/O, Green/Red beat-reactive VU + PROTEC LEDs)
  private buildWartech3600Rms(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    singleBeatLedMaterials: THREE.MeshStandardMaterial[],
    ampLeftLedMaterials: THREE.MeshStandardMaterial[],
    ampRightLedMaterials: THREE.MeshStandardMaterial[],
  ): void {
    // 1. Bottom 4 rubberized rack isolation feet with chrome trim rings grounded flush at y = 0
    for (const fx of [-w * 0.38, w * 0.38]) {
      for (const fz of [-d * 0.36, d * 0.34]) {
        const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.018, 12), this.matDarkInterior);
        footPad.position.set(fx, 0.009, fz);
        const footRing = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.005, 12), this.matChrome);
        footRing.position.set(fx, 0.0025, fz);
        root.add(footPad, footRing);
      }
    }

    // 2. Main deep satin-anodized steel rack chassis + recessed vented top lid + corner hex cover screws
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, h * 0.86, d * 0.96), this.matDarkInterior);
    chassis.position.set(0, h * 0.51, -d * 0.015);
    root.add(chassis);

    const topLid = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.012, d * 0.88), this.matBrushedMetal);
    topLid.position.set(0, h * 0.942, -d * 0.015);
    root.add(topLid);

    // Top toroidal transformer vent rows & corner lid screws (elevated flush above topLid surface h*0.942 + 0.006)
    const lidVentGeo = new THREE.BoxGeometry(w * 0.24, 0.005, 0.014);
    for (const vx of [-w * 0.22, w * 0.22]) {
      for (let vz = -d * 0.28; vz <= d * 0.26; vz += 0.036) {
        const vent = new THREE.Mesh(lidVentGeo, this.matDarkInterior);
        vent.position.set(vx, h * 0.942 + 0.007, vz);
        root.add(vent);
      }
    }
    const lidScrewGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.006, 6);
    for (const sx of [-w * 0.39, w * 0.39]) {
      for (const sz of [-d * 0.42, d * 0.38]) {
        const screw = new THREE.Mesh(lidScrewGeo, this.matChrome);
        screw.position.set(sx, h * 0.942 + 0.0085, sz);
        root.add(screw);
      }
    }

    // 3. Exposed 3D extruded aluminum side heatsink fin arrays along left & right flanks
    const finGeo = new THREE.BoxGeometry(0.028, h * 0.72, 0.010);
    for (const side of [-1, 1]) {
      const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.014, h * 0.76, d * 0.74), this.matDarkInterior);
      basePlate.position.set(side * (w * 0.445), h * 0.51, -d * 0.02);
      root.add(basePlate);
      for (let fz = -d * 0.35; fz <= d * 0.31; fz += 0.034) {
        const fin = new THREE.Mesh(finGeo, this.matBrushedMetal);
        fin.position.set(side * (w * 0.46), h * 0.51, fz);
        root.add(fin);
      }
    }

    // 4. Heavy 19" Rackmount Ears & 4 Machined Silver Flange Mounting Bolts
    const earZ = d * 0.478;
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.048, h * 0.91, 0.018), this.matDarkInterior);
      ear.position.set(side * (w * 0.476), h * 0.52, earZ);
      root.add(ear);
      for (const sy of [h * 0.17, h * 0.87]) {
        const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 12), this.matChrome);
        washer.rotation.x = Math.PI / 2;
        washer.position.set(side * (w * 0.478), sy, earZ + 0.011);
        const hexBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 6), this.matChrome);
        hexBolt.rotation.x = Math.PI / 2;
        hexBolt.position.set(side * (w * 0.478), sy, earZ + 0.015);
        root.add(washer, hexBolt);
      }
    }

    // 5. High-Detail Anodized Front Faceplate (amp_wartech_3600rms CanvasTexture)
    const faceW = w * 0.90;
    const faceH = h * 0.90;
    const faceY = h * 0.52;
    const faceZ = earZ + 0.004;
    const faceMat = this.matAmpFaces.get('amp_wartech_3600rms') ?? this.matAmpFace;
    const face = new THREE.Mesh(new THREE.BoxGeometry(faceW, faceH, 0.018), faceMat);
    face.position.set(0, faceY, faceZ);
    root.add(face);

    const texToX = (tx: number) => (tx / 1024 - 0.5) * faceW;
    const texToY = (ty: number) => faceY + (0.5 - ty / 280) * faceH;

    // 6. Physical 3D Top & Bottom Louvered Cooling Trim Bars & Vertical Fin Ribs
    const ribGeo = new THREE.BoxGeometry(0.0045, faceH * 0.078, 0.008);
    for (const ty of [25, 255]) {
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(faceW * 0.86, 0.005, 0.012), this.matBrushedMetal);
      topRail.position.set(0, texToY(ty - 14), faceZ + 0.012);
      const botRail = new THREE.Mesh(new THREE.BoxGeometry(faceW * 0.86, 0.005, 0.012), this.matBrushedMetal);
      botRail.position.set(0, texToY(ty + 14), faceZ + 0.012);
      root.add(topRail, botRail);
      for (let tx = 86; tx <= 938; tx += 22) {
        const rib = new THREE.Mesh(ribGeo, this.matBrushedMetal);
        rib.position.set(texToX(tx), texToY(ty), faceZ + 0.011);
        root.add(rib);
      }
    }

    // 7. Chunky Vertical Flat-Front Beveled Grab Handles (matching photo left/right handles)
    for (const side of [-1, 1]) {
      const hx = side * (w * 0.415);
      const gripBar = new THREE.Mesh(new THREE.BoxGeometry(0.028, h * 0.78, 0.022), this.matBrushedMetal);
      gripBar.position.set(hx, faceY, faceZ + 0.036);
      const topStandoff = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.030, 0.044), this.matDarkInterior);
      topStandoff.position.set(hx, h * 0.88, faceZ + 0.022);
      const botStandoff = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.030, 0.044), this.matDarkInterior);
      botStandoff.position.set(hx, h * 0.16, faceZ + 0.022);
      const innerStrip = new THREE.Mesh(new THREE.BoxGeometry(0.010, h * 0.72, 0.006), this.matDarkInterior);
      innerStrip.position.set(hx - side * 0.012, faceY, faceZ + 0.036);
      root.add(gripBar, topStandoff, botStandoff, innerStrip);
    }

    // 8. Left Recessed POWER Rocker Switch with Illuminated RED Indicator Window
    const pwrX = texToX(111);
    const pwrY = texToY(140);
    const pwrBezel = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.068, 0.012), this.matDarkInterior);
    pwrBezel.position.set(pwrX, pwrY, faceZ + 0.011);
    const pwrRocker = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.048, 0.016), this.matDarkInterior);
    pwrRocker.position.set(pwrX, pwrY, faceZ + 0.016);
    pwrRocker.rotation.x = -0.18;
    root.add(pwrBezel, pwrRocker);

    const pwrRedMat = new THREE.MeshStandardMaterial({
      color: 0xff1122,
      emissive: 0xff1122,
      emissiveIntensity: 2.2,
      roughness: 0.14,
      toneMapped: false,
    });
    pwrRedMat.userData.baseHex = 0xff1122;
    ampAccentLedMaterials.push(pwrRedMat);
    const pwrLens = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.018, 0.006), pwrRedMat);
    pwrLens.position.set(pwrX, pwrY + 0.003, faceZ + 0.0265);
    pwrLens.rotation.x = -0.18;
    root.add(pwrLens);

    // 9. Center Dual 11-Row Twin-Dot Vertical VU Ladders (Perimeter bezel frame revealing painted dB/+8..-20/LEFT/RIGHT scale)
    const vuCenterX = texToX(518);
    const vuCenterY = texToY(140);
    const vuW = (168 / 1024) * faceW;
    const vuH = (176 / 280) * faceH;
    const vuTopBar = new THREE.Mesh(new THREE.BoxGeometry(vuW + 0.006, 0.004, 0.006), this.matBrushedMetal);
    vuTopBar.position.set(vuCenterX, vuCenterY + vuH * 0.5, faceZ + 0.010);
    const vuBotBar = new THREE.Mesh(new THREE.BoxGeometry(vuW + 0.006, 0.004, 0.006), this.matBrushedMetal);
    vuBotBar.position.set(vuCenterX, vuCenterY - vuH * 0.5, faceZ + 0.010);
    const vuLeftBar = new THREE.Mesh(new THREE.BoxGeometry(0.004, vuH, 0.006), this.matBrushedMetal);
    vuLeftBar.position.set(vuCenterX - vuW * 0.5, vuCenterY, faceZ + 0.010);
    const vuRightBar = new THREE.Mesh(new THREE.BoxGeometry(0.004, vuH, 0.006), this.matBrushedMetal);
    vuRightBar.position.set(vuCenterX + vuW * 0.5, vuCenterY, faceZ + 0.010);
    root.add(vuTopBar, vuBotBar, vuLeftBar, vuRightBar);

    const segCount = 11;
    const vuPalette = getChatriVuLedPalette(segCount); // Strictly Green (0..7) + Red (8..10)
    const dotGeo = new THREE.CylinderGeometry(0.0036, 0.0036, 0.009, 10);
    dotGeo.rotateX(Math.PI / 2);
    for (let ch = 0; ch < 2; ch++) {
      const centerTexX = ch === 0 ? 484 : 552;
      for (let i = 0; i < segCount; i++) {
        // i=0 is bottom (-20 dB), i=10 is top (+8 dB)
        const r = segCount - 1 - i;
        const ty = 76 + r * 14.5 - 3;
        const baseHex = vuPalette[i];
        const initiallyLit = i <= 3; // Bottom 4 rows lit green on shop display rack (like photo)
        const mat = new THREE.MeshStandardMaterial({
          color: initiallyLit ? baseHex : 0x090d14,
          emissive: initiallyLit ? baseHex : 0x020408,
          emissiveIntensity: initiallyLit ? 2.0 : 0,
          roughness: 0.14,
          toneMapped: false,
        });
        mat.userData.baseHex = baseHex;
        if (ch === 0) ampLeftLedMaterials.push(mat);
        else ampRightLedMaterials.push(mat);
        ledMaterials.push(mat);

        // Twin side-by-side paired LED dots per channel per row matching photo
        for (const colOff of [-7.5, 7.5]) {
          const led = new THREE.Mesh(dotGeo, mat);
          led.position.set(texToX(centerTexX + colOff), texToY(ty), faceZ + 0.0115);
          root.add(led);
        }
      }
    }

    // 10. Right PROTEC L & PROTEC R Dual-LED Pairs (Left dot = RED beat/peak pulse, Right dot = GREEN beat-glow)
    const protecGeo = new THREE.CylinderGeometry(0.0044, 0.0044, 0.010, 10);
    protecGeo.rotateX(Math.PI / 2);
    for (const [redTx, greenTx] of [
      [676, 704],
      [830, 858],
    ]) {
      const redBeatMat = new THREE.MeshStandardMaterial({
        color: 0x090d14,
        emissive: 0x020408,
        emissiveIntensity: 0,
        roughness: 0.14,
        toneMapped: false,
      });
      redBeatMat.userData.baseHex = CLASSIC_VU_RED_HEX;
      singleBeatLedMaterials.push(redBeatMat);
      const redLed = new THREE.Mesh(protecGeo, redBeatMat);
      redLed.position.set(texToX(redTx), texToY(92), faceZ + 0.0115);

      const greenReadyMat = new THREE.MeshStandardMaterial({
        color: CLASSIC_VU_GREEN_HEX,
        emissive: CLASSIC_VU_GREEN_HEX,
        emissiveIntensity: 2.1,
        roughness: 0.14,
        toneMapped: false,
      });
      greenReadyMat.userData.baseHex = CLASSIC_VU_GREEN_HEX;
      ampAccentLedMaterials.push(greenReadyMat);
      const greenLed = new THREE.Mesh(protecGeo, greenReadyMat);
      greenLed.position.set(texToX(greenTx), texToY(92), faceZ + 0.0115);

      root.add(redLed, greenLed);
    }

    // 11. LEFT / RIGHT Stepped Attenuator Rotary Knobs + Center MASTER ON/OFF Push Switch
    const knobSkirtGeo = new THREE.CylinderGeometry(0.023, 0.026, 0.010, 20);
    knobSkirtGeo.rotateX(Math.PI / 2);
    const knobBodyGeo = new THREE.CylinderGeometry(0.019, 0.022, 0.022, 20);
    knobBodyGeo.rotateX(Math.PI / 2);
    const knobCapGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.006, 16);
    knobCapGeo.rotateX(Math.PI / 2);
    const pointerRidgeGeo = new THREE.BoxGeometry(0.004, 0.024, 0.012);

    [
      { tx: 690, angle: 0.42 },
      { tx: 844, angle: 0.48 },
    ].forEach(({ tx, angle }) => {
      const kx = texToX(tx);
      const ky = texToY(180);
      const skirt = new THREE.Mesh(knobSkirtGeo, this.matDarkInterior);
      skirt.position.set(kx, ky, faceZ + 0.013);
      const body = new THREE.Mesh(knobBodyGeo, this.matDarkInterior);
      body.position.set(kx, ky, faceZ + 0.024);
      const cap = new THREE.Mesh(knobCapGeo, this.matBrushedMetal);
      cap.position.set(kx, ky, faceZ + 0.036);
      const pointer = new THREE.Mesh(pointerRidgeGeo, this.matChrome);
      pointer.position.set(kx, ky, faceZ + 0.036);
      pointer.rotation.z = angle;
      root.add(skirt, body, cap, pointer);
    });

    // MASTER push switch between LEFT & RIGHT knobs
    const masterCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.008, 12), this.matChrome);
    masterCollar.rotation.x = Math.PI / 2;
    masterCollar.position.set(texToX(767), texToY(180), faceZ + 0.012);
    const masterBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 12), this.matDarkInterior);
    masterBtn.rotation.x = Math.PI / 2;
    masterBtn.position.set(texToX(767), texToY(180), faceZ + 0.017);
    root.add(masterCollar, masterBtn);

    // 12. Detailed Rear Panel Engineering: Dual 80mm Exhaust Fans + XLR / Speakon NL4 / Binding Posts / IEC AC
    const rearZ = -d * 0.495;
    const fanBladeGeo = new THREE.BoxGeometry(0.018, 0.048, 0.004);
    for (const fx of [-w * 0.27, w * 0.27]) {
      const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.014, 18), this.matDarkInterior);
      shroud.rotation.x = Math.PI / 2;
      shroud.position.set(fx, h * 0.52, rearZ);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 12), this.matBrushedMetal);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(fx, h * 0.52, rearZ - 0.002);
      root.add(shroud, hub);

      for (let b = 0; b < 7; b++) {
        const ang = (b / 7) * Math.PI * 2;
        const blade = new THREE.Mesh(fanBladeGeo, this.matDarkInterior);
        blade.position.set(fx + Math.cos(ang) * 0.036, h * 0.52 + Math.sin(ang) * 0.036, rearZ - 0.003);
        blade.rotation.z = ang + 0.45;
        root.add(blade);
      }

      for (const ringR of [0.034, 0.052, 0.066]) {
        const guard = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.0022, 6, 18), this.matChrome);
        guard.position.set(fx, h * 0.52, rearZ - 0.008);
        root.add(guard);
      }
      for (const strutRot of [0, Math.PI / 2]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.003, 0.003), this.matChrome);
        strut.position.set(fx, h * 0.52, rearZ - 0.008);
        strut.rotation.z = strutRot;
        root.add(strut);
      }
    }

    // Center rear I/O terminal bay with crisp silkscreen CanvasTexture + XLR / Speakon NL4 / Binding Posts / IEC AC / Breaker
    const rearMat = this.matAmpFaces.get('amp_wartech_3600rms_rear') ?? this.matBrushedMetal;
    const rearPlateW = w * 0.36;
    const rearPlateH = h * 0.72;
    const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(rearPlateW, rearPlateH, 0.012), rearMat);
    rearPlate.position.set(0, h * 0.50, rearZ);
    root.add(rearPlate);

    // Dual XLR inputs (with 3 pin contacts) & Speakon NL4 output sockets (with inner chrome locking rings)
    const pinGeo = new THREE.CylinderGeometry(0.0022, 0.0022, 0.006, 6);
    pinGeo.rotateX(Math.PI / 2);
    for (const sx of [-0.09, 0.09]) {
      const xlrHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.016, 14), this.matDarkInterior);
      xlrHousing.rotation.x = Math.PI / 2;
      xlrHousing.position.set(sx, h * 0.63, rearZ - 0.009);
      const xlrRing = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.002, 6, 14), this.matChrome);
      xlrRing.position.set(sx, h * 0.63, rearZ - 0.017);
      const xlrLatch = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.008, 0.014), this.matChrome);
      xlrLatch.position.set(sx, h * 0.658, rearZ - 0.009);
      root.add(xlrHousing, xlrRing, xlrLatch);
      for (const [pxOff, pyOff] of [
        [-0.005, 0.003],
        [0.005, 0.003],
        [0, -0.005],
      ]) {
        const pin = new THREE.Mesh(pinGeo, this.matChrome);
        pin.position.set(sx + pxOff, h * 0.63 + pyOff, rearZ - 0.016);
        root.add(pin);
      }

      const speakonRing = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.018, 14), this.matSpeakonBlue);
      speakonRing.rotation.x = Math.PI / 2;
      speakonRing.position.set(sx, h * 0.34, rearZ - 0.010);
      const speakonCore = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.004, 12), this.matDarkInterior);
      speakonCore.rotation.x = Math.PI / 2;
      speakonCore.position.set(sx, h * 0.34, rearZ - 0.019);
      root.add(speakonRing, speakonCore);
    }

    // Center binding posts (red + black pairs with brass core tips) & IEC AC socket + red breaker reset
    const redPostMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.2 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 });
    const postGeo = new THREE.CylinderGeometry(0.010, 0.010, 0.024, 10);
    postGeo.rotateX(Math.PI / 2);
    const postTipGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.006, 8);
    postTipGeo.rotateX(Math.PI / 2);
    for (const [bx, isRed] of [
      [-0.038, true],
      [-0.014, false],
      [0.014, false],
      [0.038, true],
    ] as const) {
      const post = new THREE.Mesh(postGeo, isRed ? redPostMat : this.matDarkInterior);
      post.position.set(bx, h * 0.49, rearZ - 0.014);
      const tip = new THREE.Mesh(postTipGeo, brassMat);
      tip.position.set(bx, h * 0.49, rearZ - 0.026);
      root.add(post, tip);
    }
    const iecInlet = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.032, 0.016), this.matDarkInterior);
    iecInlet.position.set(0, h * 0.25, rearZ - 0.008);
    root.add(iecInlet);
    for (const [px, py] of [
      [-0.011, -0.004],
      [0.011, -0.004],
      [0, 0.006],
    ]) {
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.008, 0.008), brassMat);
      prong.position.set(px, h * 0.25 + py, rearZ - 0.015);
      root.add(prong);
    }
    const breakerBtn = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.014), redPostMat);
    breakerBtn.position.set(0.048, h * 0.25, rearZ - 0.010);
    root.add(breakerBtn);
  }

  // 24C. PROEUROTECH I-2000B Class TD Power Amp (Open slatted grilles revealing Toroidal Transformer + Heatsink, 4 corner screws, Green/Yellow/Red VU + spinning rear fans)
  private buildProeuroI2000b(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    singleBeatLedMaterials: THREE.MeshStandardMaterial[],
    ampLeftLedMaterials: THREE.MeshStandardMaterial[],
    ampRightLedMaterials: THREE.MeshStandardMaterial[],
  ): AnimatedLightRig {
    // 1. Bottom 4 rubberized rack isolation feet with chrome trim collars at y = 0
    for (const fx of [-w * 0.38, w * 0.38]) {
      for (const fz of [-d * 0.36, d * 0.34]) {
        const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.016, 12), this.matDarkInterior);
        footPad.position.set(fx, 0.008, fz);
        const footRing = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.005, 12), this.matChrome);
        footRing.position.set(fx, 0.0025, fz);
        root.add(footPad, footRing);
      }
    }

    // 2. Open-front 2U Chassis Frame (bottom deck, vented side walls, rear bulkhead, vented top cover)
    const botDeck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.012, d * 0.94), this.matDarkInterior);
    botDeck.position.set(0, 0.020, -d * 0.01);
    const rearWall = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, h * 0.84, 0.014), this.matDarkInterior);
    rearWall.position.set(0, h * 0.50, -d * 0.475);
    const topDeck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.012, d * 0.94), this.matBrushedMetal);
    topDeck.position.set(0, h * 0.915, -d * 0.01);
    root.add(botDeck, rearWall, topDeck);

    for (const side of [-1, 1]) {
      const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.012, h * 0.84, d * 0.94), this.matDarkInterior);
      sidePanel.position.set(side * (w * 0.435), h * 0.50, -d * 0.01);
      root.add(sidePanel);
      for (let vz = -d * 0.34; vz <= d * 0.30; vz += 0.038) {
        const sideLouver = new THREE.Mesh(new THREE.BoxGeometry(0.006, h * 0.54, 0.012), this.matBrushedMetal);
        sideLouver.position.set(side * (w * 0.443), h * 0.50, vz);
        root.add(sideLouver);
      }
    }

    // Top cover cooling louver strips & 6 chrome hex lid bolts
    const topVentGeo = new THREE.BoxGeometry(w * 0.25, 0.005, 0.013);
    for (const vx of [-w * 0.22, w * 0.22]) {
      for (let vz = -d * 0.26; vz <= d * 0.26; vz += 0.034) {
        const vent = new THREE.Mesh(topVentGeo, this.matDarkInterior);
        vent.position.set(vx, h * 0.915 + 0.007, vz);
        root.add(vent);
      }
    }
    const topBoltGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.006, 6);
    for (const bx of [-w * 0.39, 0, w * 0.39]) {
      for (const bz of [-d * 0.40, d * 0.36]) {
        const bolt = new THREE.Mesh(topBoltGeo, this.matChrome);
        bolt.position.set(bx, h * 0.915 + 0.0085, bz);
        root.add(bolt);
      }
    }

    // 3. Internal Engineering Details Visible Through Front Grilles (Copper Toroidal Transformer, Capacitors, Aluminum Heatsink)
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0f3b26, roughness: 0.55, metalness: 0.1 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.28, metalness: 0.82 });
    const capBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.35, metalness: 0.2 });
    const redWireMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
    const blackWireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 });

    const mainPcb = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.008, d * 0.82), pcbMat);
    mainPcb.position.set(0, 0.032, -d * 0.02);
    root.add(mainPcb);

    // Left Bay: Massive Copper Toroidal Transformer visible directly behind left intake grille!
    const toroidX = -w * 0.24;
    const toroidZ = d * 0.21;
    const toroidCoil = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.036, 14, 24), copperMat);
    toroidCoil.rotation.x = Math.PI / 2;
    toroidCoil.position.set(toroidX, h * 0.36, toroidZ);
    const toroidCore = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.072, 16), this.matDarkInterior);
    toroidCore.position.set(toroidX, h * 0.36, toroidZ);
    const toroidClamp = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.010, 14), this.matChrome);
    toroidClamp.position.set(toroidX, h * 0.53, toroidZ);
    root.add(toroidCoil, toroidCore, toroidClamp);

    // Red/Black transformer power harness leads
    for (const [wx, isRed] of [
      [-w * 0.16, true],
      [-w * 0.18, false],
      [w * 0.16, true],
      [w * 0.18, false],
    ] as const) {
      const wireCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(wx, h * 0.22, d * 0.28),
        new THREE.Vector3(wx * 0.85, h * 0.38, d * 0.16),
        new THREE.Vector3(wx * 0.65, h * 0.18, d * 0.04),
      ]);
      const wire = new THREE.Mesh(
        new THREE.TubeGeometry(wireCurve, 10, 0.0055, 6, false),
        isRed ? redWireMat : blackWireMat,
      );
      root.add(wire);
    }

    // Center-Rear Filter Capacitor Bank (8 tall cylindrical electrolytic capacitors)
    const capGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.095, 12);
    const capTopGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.004, 12);
    for (let cx = -0.105; cx <= 0.105; cx += 0.07) {
      for (const cz of [-0.08, -0.01]) {
        const cap = new THREE.Mesh(capGeo, capBodyMat);
        cap.position.set(cx, 0.084, cz);
        const capTop = new THREE.Mesh(capTopGeo, this.matChrome);
        capTop.position.set(cx, 0.133, cz);
        root.add(cap, capTop);
      }
    }

    // Right Bay: Multi-Fin Class TD Aluminum Heatsink Tunnel visible behind right intake grille
    const hsFinGeo = new THREE.BoxGeometry(0.009, h * 0.62, d * 0.56);
    const hsBase = new THREE.Mesh(new THREE.BoxGeometry(w * 0.24, 0.014, d * 0.58), copperMat);
    hsBase.position.set(w * 0.25, 0.042, d * 0.05);
    root.add(hsBase);
    for (let hx = w * 0.14; hx <= w * 0.36; hx += 0.022) {
      const fin = new THREE.Mesh(hsFinGeo, this.matBrushedMetal);
      fin.position.set(hx, h * 0.43, d * 0.05);
      root.add(fin);
    }

    // 4. Solid Front Sub-Frame Cheeks Behind Handles + 19" Dual-Slotted Rackmount Ears + Bolts
    const earZ = d * 0.472;
    const frontTopBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.90, 0.018, 0.016), this.matDarkInterior);
    frontTopBar.position.set(0, h * 0.905, earZ);
    const frontBotBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.90, 0.018, 0.016), this.matDarkInterior);
    frontBotBar.position.set(0, h * 0.085, earZ);
    root.add(frontTopBar, frontBotBar);

    for (const side of [-1, 1]) {
      // Closed matte-black cheek sealing the space behind the grab handle to the side chassis wall
      const frontCheek = new THREE.Mesh(new THREE.BoxGeometry(w * 0.105, h * 0.88, 0.018), this.matDarkInterior);
      frontCheek.position.set(side * (w * 0.415), h * 0.495, earZ);
      root.add(frontCheek);

      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.048, h * 0.90, 0.016), this.matDarkInterior);
      ear.position.set(side * (w * 0.476), h * 0.49, earZ);
      root.add(ear);
      for (const sy of [h * 0.24, h * 0.74]) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.016, 0.008), this.matBrushedMetal);
        slot.position.set(side * (w * 0.480), sy, earZ + 0.007);
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.010, 6), this.matChrome);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(side * (w * 0.464), sy, earZ + 0.010);
        root.add(slot, bolt);
      }
    }

    // 5. Sculpted Curved Matte-Black Grab Handles Flanking Both Grilles
    for (const side of [-1, 1]) {
      const hx = side * (w * 0.412);
      const gripBar = new THREE.Mesh(new THREE.BoxGeometry(0.034, h * 0.74, 0.024), this.matDarkInterior);
      gripBar.position.set(hx, h * 0.49, earZ + 0.036);
      const trimLine = new THREE.Mesh(new THREE.BoxGeometry(0.008, h * 0.68, 0.006), this.matBrushedMetal);
      trimLine.position.set(hx + side * 0.014, h * 0.49, earZ + 0.047);
      const topArm = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.028, 0.044), this.matDarkInterior);
      topArm.position.set(hx, h * 0.84, earZ + 0.022);
      const botArm = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.028, 0.044), this.matDarkInterior);
      botArm.position.set(hx, h * 0.14, earZ + 0.022);
      root.add(gripBar, trimLine, topArm, botArm);
    }

    // 6. Left & Right Open Vertical Slatted Front Grilles + Horizontal Badge Bridges
    const grilleZ = earZ + 0.006;
    const slatGeo = new THREE.BoxGeometry(0.0065, h * 0.78, 0.014);
    for (const side of [-1, 1]) {
      const gxMin = side < 0 ? -w * 0.375 : w * 0.135;
      const gxMax = side < 0 ? -w * 0.135 : w * 0.375;
      const midX = (gxMin + gxMax) * 0.5;
      const spanW = gxMax - gxMin;

      const topFrame = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.014, 0.016), this.matDarkInterior);
      topFrame.position.set(midX, h * 0.89, grilleZ);
      const botFrame = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.014, 0.016), this.matDarkInterior);
      botFrame.position.set(midX, h * 0.09, grilleZ);
      root.add(topFrame, botFrame);

      for (let sx = gxMin + 0.008; sx <= gxMax - 0.008; sx += 0.016) {
        // Leave space on lower-right of left grille for recessed POWER I/O rocker
        if (side < 0 && sx > -w * 0.195 && sx < -w * 0.140) {
          const upperSlat = new THREE.Mesh(new THREE.BoxGeometry(0.0065, h * 0.36, 0.014), this.matDarkInterior);
          upperSlat.position.set(sx, h * 0.70, grilleZ);
          root.add(upperSlat);
          continue;
        }
        const slat = new THREE.Mesh(slatGeo, this.matDarkInterior);
        slat.position.set(sx, h * 0.49, grilleZ);
        root.add(slat);
      }

      // Horizontal center badge bridge bar (PROEURO TECH left, i-2000B right)
      const badgeMat =
        this.matAmpFaces.get(side < 0 ? 'amp_proeuro_i2000b_left_badge' : 'amp_proeuro_i2000b_right_badge') ??
        this.matDarkInterior;
      const badgeW = side < 0 ? spanW * 0.86 : spanW * 0.72;
      const badgePlate = new THREE.Mesh(new THREE.BoxGeometry(badgeW, 0.044, 0.010), badgeMat);
      badgePlate.position.set(midX, h * 0.49, grilleZ + 0.007);
      root.add(badgePlate);
    }

    // Recessed I / O Power Rocker Switch in lower-right of left grille + crisp white I/O markings & slim green LED
    const pwrX = -w * 0.168;
    const pwrY = h * 0.25;
    const pwrBezel = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.066, 0.016), this.matBrushedMetal);
    pwrBezel.position.set(pwrX, pwrY, grilleZ + 0.006);
    const pwrRocker = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.050, 0.014), this.matDarkInterior);
    pwrRocker.position.set(pwrX, pwrY, grilleZ + 0.012);
    pwrRocker.rotation.x = -0.14;
    const pwrWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const pwrIMark = new THREE.Mesh(new THREE.BoxGeometry(0.0024, 0.008, 0.003), pwrWhiteMat);
    pwrIMark.position.set(pwrX, pwrY + 0.012, grilleZ + 0.019);
    const pwrOMark = new THREE.Mesh(new THREE.TorusGeometry(0.0042, 0.0012, 6, 12), pwrWhiteMat);
    pwrOMark.position.set(pwrX, pwrY - 0.011, grilleZ + 0.018);
    const pwrGreenMat = new THREE.MeshStandardMaterial({
      color: CLASSIC_VU_GREEN_HEX,
      emissive: CLASSIC_VU_GREEN_HEX,
      emissiveIntensity: 2.0,
      roughness: 0.16,
      toneMapped: false,
    });
    pwrGreenMat.userData.baseHex = CLASSIC_VU_GREEN_HEX;
    ampAccentLedMaterials.push(pwrGreenMat);
    const pwrDot = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.0032, 0.004), pwrGreenMat);
    pwrDot.position.set(pwrX, pwrY + 0.020, grilleZ + 0.019);
    root.add(pwrBezel, pwrRocker, pwrIMark, pwrOMark, pwrDot);

    // 7. Center Brushed Control Panel (4 Silver Corner Screws + CH 1 / CH 2 Knobs + MCU Window)
    const centerW = w * 0.27;
    const centerH = h * 0.88;
    const centerY = h * 0.49;
    const centerZ = earZ + 0.008;
    const centerMat = this.matAmpFaces.get('amp_proeuro_i2000b') ?? this.matAmpFace;
    const centerFace = new THREE.Mesh(new THREE.BoxGeometry(centerW, centerH, 0.016), centerMat);
    centerFace.position.set(0, centerY, centerZ);
    root.add(centerFace);

    // 4 Machined Silver Corner Hex/Phillips Screws matching gh_fcfb5088.jpg
    const cornerScrewGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 8);
    cornerScrewGeo.rotateX(Math.PI / 2);
    for (const sx of [-centerW * 0.445, centerW * 0.445]) {
      for (const sy of [centerY - centerH * 0.44, centerY + centerH * 0.44]) {
        const screw = new THREE.Mesh(cornerScrewGeo, this.matChrome);
        screw.position.set(sx, sy, centerZ + 0.009);
        root.add(screw);
      }
    }

    const texToX = (tx: number) => (tx / 512 - 0.5) * centerW;
    const texToY = (ty: number) => centerY + (0.5 - ty / 320) * centerH;

    // Recessed MCU OLED/LED Display Perimeter Frame Rails (revealing calibrated dB/SIG/ACT/CLIP legends)
    const winW = (296 / 512) * centerW;
    const winH = (128 / 320) * centerH;
    const winY = texToY(86);
    const winTop = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.006, 0.004, 0.008), this.matBrushedMetal);
    winTop.position.set(0, winY + winH * 0.5, centerZ + 0.009);
    const winBot = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.006, 0.004, 0.008), this.matBrushedMetal);
    winBot.position.set(0, winY - winH * 0.5, centerZ + 0.009);
    const winLeft = new THREE.Mesh(new THREE.BoxGeometry(0.004, winH, 0.008), this.matBrushedMetal);
    winLeft.position.set(-winW * 0.5, winY, centerZ + 0.009);
    const winRight = new THREE.Mesh(new THREE.BoxGeometry(0.004, winH, 0.008), this.matBrushedMetal);
    winRight.position.set(winW * 0.5, winY, centerZ + 0.009);
    root.add(winTop, winBot, winLeft, winRight);

    // 8. Strictly GREEN, YELLOW, and RED Beat-Reactive LEDs Inside MCU Display Window
    // Dual 8-row Green (0..4) -> Yellow (5..6) -> Red (7) VU Bars with Peak Hold
    const segCount = 8;
    const vuPalette = getClassicVuLedPalette(segCount); // Green, Yellow, Red ONLY
    const barGeo = new THREE.BoxGeometry(0.018, 0.0052, 0.006);
    for (let ch = 0; ch < 2; ch++) {
      const barTx = ch === 0 ? 174 : 338;
      for (let i = 0; i < segCount; i++) {
        const rowTexY = 49 + (segCount - 1 - i) * 10.6 - 2;
        const baseHex = vuPalette[i];
        const initiallyLit = i <= 2;
        const mat = new THREE.MeshStandardMaterial({
          color: initiallyLit ? baseHex : 0x090d14,
          emissive: initiallyLit ? baseHex : 0x020408,
          emissiveIntensity: initiallyLit ? 2.1 : 0,
          roughness: 0.14,
          toneMapped: false,
        });
        mat.userData.baseHex = baseHex;
        if (ch === 0) ampLeftLedMaterials.push(mat);
        else ampRightLedMaterials.push(mat);
        ledMaterials.push(mat);

        const seg = new THREE.Mesh(barGeo, mat);
        seg.position.set(texToX(barTx), texToY(rowTexY), centerZ + 0.010);
        root.add(seg);
      }
    }

    // Bottom of MCU Window: SIG (Green), ACT (Yellow) pulse with music + CLIP (Red) beat-hit flash
    const statusDotGeo = new THREE.CylinderGeometry(0.0036, 0.0036, 0.006, 10);
    statusDotGeo.rotateX(Math.PI / 2);
    for (const [tx, hex, isClipBeat] of [
      [136, CLASSIC_VU_GREEN_HEX, false],
      [376, CLASSIC_VU_GREEN_HEX, false],
      [176, CLASSIC_VU_YELLOW_HEX, false],
      [336, CLASSIC_VU_YELLOW_HEX, false],
      [216, CLASSIC_VU_RED_HEX, true],
      [296, CLASSIC_VU_RED_HEX, true],
    ] as const) {
      const mat = new THREE.MeshStandardMaterial({
        color: isClipBeat ? 0x090d14 : hex,
        emissive: isClipBeat ? 0x020408 : hex,
        emissiveIntensity: isClipBeat ? 0 : 1.9,
        roughness: 0.14,
        toneMapped: false,
      });
      mat.userData.baseHex = hex;
      if (isClipBeat) singleBeatLedMaterials.push(mat);
      else ampAccentLedMaterials.push(mat);

      const dot = new THREE.Mesh(statusDotGeo, mat);
      dot.position.set(texToX(tx), texToY(133), centerZ + 0.010);
      root.add(dot);
    }

    // 9. CH 1 & CH 2 Stepped Rotary Gain Knobs with Silver Brushed Face Caps
    const knobBaseGeo = new THREE.CylinderGeometry(0.016, 0.018, 0.018, 20);
    knobBaseGeo.rotateX(Math.PI / 2);
    const knobCapGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.005, 18);
    knobCapGeo.rotateX(Math.PI / 2);
    const pointerGeo = new THREE.BoxGeometry(0.0028, 0.015, 0.008);
    for (const [tx, angle] of [
      [114, 0.45],
      [398, 0.52],
    ] as const) {
      const kx = texToX(tx);
      const ky = texToY(220);
      const body = new THREE.Mesh(knobBaseGeo, this.matDarkInterior);
      body.position.set(kx, ky, centerZ + 0.017);
      const cap = new THREE.Mesh(knobCapGeo, this.matBrushedMetal);
      cap.position.set(kx, ky, centerZ + 0.027);
      const ptr = new THREE.Mesh(pointerGeo, this.matChrome);
      ptr.position.set(kx, ky, centerZ + 0.027);
      ptr.rotation.z = angle;
      root.add(body, cap, ptr);
    }

    // 10. Detailed Rear Panel: Dual Spinning 80mm Fans + Silkscreen I/O Bay + XLR/Speakon/Binding Posts/IEC
    const rearZ = -d * 0.486;
    const ampFanBlades: THREE.Object3D[] = [];
    const fanBladeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.38, metalness: 0.45 });
    const fanWellMat = new THREE.MeshStandardMaterial({ color: 0x05070b, roughness: 0.85, metalness: 0.1 });
    const fanBladeGeo = new THREE.BoxGeometry(0.018, 0.044, 0.004);
    for (const fx of [-w * 0.27, w * 0.27]) {
      const fanHousing = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.142, 0.008), this.matDarkInterior);
      fanHousing.position.set(fx, h * 0.49, rearZ + 0.002);
      const fanWell = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.008, 18), fanWellMat);
      fanWell.rotation.x = Math.PI / 2;
      fanWell.position.set(fx, h * 0.49, rearZ);
      root.add(fanHousing, fanWell);

      for (const sx of [-0.058, 0.058]) {
        for (const sy of [-0.058, 0.058]) {
          const fScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.006, 8), this.matChrome);
          fScrew.rotation.x = Math.PI / 2;
          fScrew.position.set(fx + sx, h * 0.49 + sy, rearZ - 0.004);
          root.add(fScrew);
        }
      }

      const fanRotor = new THREE.Group();
      fanRotor.position.set(fx, h * 0.49, rearZ - 0.005);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.012, 14), this.matBrushedMetal);
      hub.rotation.x = Math.PI / 2;
      const hubDot = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 10), this.matChrome);
      hubDot.rotation.x = Math.PI / 2;
      hubDot.position.set(0.008, 0, -0.006);
      fanRotor.add(hub, hubDot);
      for (let b = 0; b < 7; b++) {
        const ang = (b / 7) * Math.PI * 2;
        const blade = new THREE.Mesh(fanBladeGeo, fanBladeMat);
        blade.position.set(Math.cos(ang) * 0.035, Math.sin(ang) * 0.035, 0);
        blade.rotation.z = ang + 0.48;
        blade.rotation.y = 0.22;
        fanRotor.add(blade);
      }
      root.add(fanRotor);
      ampFanBlades.push(fanRotor);

      for (const ringR of [0.032, 0.049, 0.062]) {
        const guard = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.0022, 6, 18), this.matChrome);
        guard.position.set(fx, h * 0.49, rearZ - 0.013);
        root.add(guard);
      }
      for (const strutRot of [0, Math.PI / 2]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.124, 0.003, 0.003), this.matChrome);
        strut.position.set(fx, h * 0.49, rearZ - 0.013);
        strut.rotation.z = strutRot;
        root.add(strut);
      }
    }

    const rearMat = this.matAmpFaces.get('amp_proeuro_i2000b_rear') ?? this.matBrushedMetal;
    const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, h * 0.76, 0.012), rearMat);
    rearPlate.position.set(0, h * 0.49, rearZ);
    root.add(rearPlate);

    const pinGeo = new THREE.CylinderGeometry(0.0022, 0.0022, 0.006, 6);
    pinGeo.rotateX(Math.PI / 2);
    for (const sx of [-0.088, 0.088]) {
      const xlrHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.016, 14), this.matDarkInterior);
      xlrHousing.rotation.x = Math.PI / 2;
      xlrHousing.position.set(sx, h * 0.61, rearZ - 0.009);
      const xlrRing = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.002, 6, 14), this.matChrome);
      xlrRing.position.set(sx, h * 0.61, rearZ - 0.017);
      const xlrLatch = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.007, 0.014), this.matChrome);
      xlrLatch.position.set(sx, h * 0.638, rearZ - 0.009);
      root.add(xlrHousing, xlrRing, xlrLatch);
      for (const [pxOff, pyOff] of [
        [-0.005, 0.003],
        [0.005, 0.003],
        [0, -0.005],
      ]) {
        const pin = new THREE.Mesh(pinGeo, this.matChrome);
        pin.position.set(sx + pxOff, h * 0.61 + pyOff, rearZ - 0.016);
        root.add(pin);
      }

      const speakonRing = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.018, 14), this.matSpeakonBlue);
      speakonRing.rotation.x = Math.PI / 2;
      speakonRing.position.set(sx, h * 0.33, rearZ - 0.010);
      const speakonCore = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.004, 12), this.matDarkInterior);
      speakonCore.rotation.x = Math.PI / 2;
      speakonCore.position.set(sx, h * 0.33, rearZ - 0.019);
      root.add(speakonRing, speakonCore);
    }

    const redPostMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.2 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 });
    const postGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.022, 10);
    postGeo.rotateX(Math.PI / 2);
    const postTipGeo = new THREE.CylinderGeometry(0.0038, 0.0038, 0.006, 8);
    postTipGeo.rotateX(Math.PI / 2);
    for (const [bx, isRed] of [
      [-0.036, true],
      [-0.013, false],
      [0.013, false],
      [0.036, true],
    ] as const) {
      const post = new THREE.Mesh(postGeo, isRed ? redPostMat : this.matDarkInterior);
      post.position.set(bx, h * 0.45, rearZ - 0.013);
      const tip = new THREE.Mesh(postTipGeo, brassMat);
      tip.position.set(bx, h * 0.45, rearZ - 0.025);
      root.add(post, tip);
    }

    const modeSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.012, 0.012), this.matChrome);
    modeSwitch.position.set(0, h * 0.61, rearZ - 0.008);
    const iecInlet = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 0.016), this.matDarkInterior);
    iecInlet.position.set(-0.012, h * 0.27, rearZ - 0.008);
    for (const [px, py] of [
      [-0.011, -0.004],
      [0.011, -0.004],
      [0, 0.006],
    ]) {
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.008, 0.008), brassMat);
      prong.position.set(-0.012 + px, h * 0.27 + py, rearZ - 0.015);
      root.add(prong);
    }
    const breakerBtn = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.014), redPostMat);
    breakerBtn.position.set(0.044, h * 0.27, rearZ - 0.010);
    root.add(modeSwitch, iecInlet, breakerBtn);

    return {
      type: 'amp_fan_spin',
      lensMats: [],
      phaseOffset: 0,
      ampFanBlades,
    };
  }

  // 24b. TEAM AUDIO PRO 4-CH Class TD (Dual honeycomb fan grilles + left cyan bar + 4x14 VU ladders + 8 blue LEDs + 4 knobs)
  private buildTeamAudio4Ch(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    singleBeatLedMaterials: THREE.MeshStandardMaterial[],
    ampLeftLedMaterials: THREE.MeshStandardMaterial[],
    ampRightLedMaterials: THREE.MeshStandardMaterial[],
    ampFourChannelLedMaterials: [
      THREE.MeshStandardMaterial[],
      THREE.MeshStandardMaterial[],
      THREE.MeshStandardMaterial[],
      THREE.MeshStandardMaterial[],
    ],
  ): AnimatedLightRig {
    // 1. Grounded 4 rubber isolation feet + chrome trim collars at y = 0
    for (const fx of [-w * 0.39, w * 0.39]) {
      for (const fz of [-d * 0.36, d * 0.34]) {
        const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.016, 12), this.matDarkInterior);
        footPad.position.set(fx, 0.008, fz);
        const footRing = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.005, 12), this.matChrome);
        footRing.position.set(fx, 0.0025, fz);
        root.add(footPad, footRing);
      }
    }

    // 2. Heavy 3U/4U Touring Chassis Frame (matte black top/sides + cooling louvers + lid screws)
    const botDeck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.90, 0.014, d * 0.94), this.matDarkInterior);
    botDeck.position.set(0, 0.021, -d * 0.01);
    const rearWall = new THREE.Mesh(new THREE.BoxGeometry(w * 0.90, h * 0.87, 0.014), this.matDarkInterior);
    rearWall.position.set(0, h * 0.495, -d * 0.475);
    const topDeck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.90, 0.014, d * 0.94), this.matBlackDuratex);
    topDeck.position.set(0, h * 0.925, -d * 0.01);
    root.add(botDeck, rearWall, topDeck);

    for (const side of [-1, 1]) {
      const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.014, h * 0.87, d * 0.94), this.matBlackDuratex);
      sidePanel.position.set(side * (w * 0.443), h * 0.495, -d * 0.01);
      root.add(sidePanel);
      for (let vz = -d * 0.34; vz <= d * 0.30; vz += 0.042) {
        const sideLouver = new THREE.Mesh(new THREE.BoxGeometry(0.006, h * 0.56, 0.014), this.matBrushedMetal);
        sideLouver.position.set(side * (w * 0.452), h * 0.50, vz);
        root.add(sideLouver);
      }
    }

    const topVentGeo = new THREE.BoxGeometry(w * 0.25, 0.005, 0.014);
    for (const vx of [-w * 0.24, w * 0.24]) {
      for (let vz = -d * 0.28; vz <= d * 0.28; vz += 0.036) {
        const vent = new THREE.Mesh(topVentGeo, this.matDarkInterior);
        vent.position.set(vx, h * 0.933, vz);
        root.add(vent);
      }
    }
    const topBoltGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.006, 6);
    for (const bx of [-w * 0.40, 0, w * 0.40]) {
      for (const bz of [-d * 0.40, d * 0.36]) {
        const bolt = new THREE.Mesh(topBoltGeo, this.matChrome);
        bolt.position.set(bx, h * 0.934, bz);
        root.add(bolt);
      }
    }

    // 3. Internal Architecture Visible Behind Bold Honeycomb Grilles (Twin Front Fans, Twin Copper Toroids, 8 Caps, Heatsinks)
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0c3423, roughness: 0.55, metalness: 0.1 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.26, metalness: 0.84 });
    const capBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.35, metalness: 0.22 });
    const fanBladeMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.48 });
    const fanWellMat = new THREE.MeshStandardMaterial({ color: 0x05070b, roughness: 0.88, metalness: 0.1 });
    const fanBladeGeo = new THREE.BoxGeometry(0.022, 0.056, 0.004);
    const ampFanBlades: THREE.Object3D[] = [];

    const mainPcb = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.008, d * 0.82), pcbMat);
    mainPcb.position.set(0, 0.033, -d * 0.02);
    root.add(mainPcb);

    // Front-bay circular intake fan shrouds & turbines directly visible behind left & right honeycomb grilles (IMG_0941)
    const earZ = d * 0.472;
    for (const fx of [-w * 0.305, w * 0.305]) {
      const fanShroudRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.014, 10, 22), this.matDarkInterior);
      fanShroudRing.position.set(fx, h * 0.495, earZ - 0.052);
      const fanCavity = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.012, 20), fanWellMat);
      fanCavity.rotation.x = Math.PI / 2;
      fanCavity.position.set(fx, h * 0.495, earZ - 0.068);
      root.add(fanShroudRing, fanCavity);

      const frontRotor = new THREE.Group();
      frontRotor.position.set(fx, h * 0.495, earZ - 0.054);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 14), this.matBrushedMetal);
      hub.rotation.x = Math.PI / 2;
      frontRotor.add(hub);
      for (let b = 0; b < 7; b++) {
        const ang = (b / 7) * Math.PI * 2;
        const blade = new THREE.Mesh(fanBladeGeo, fanBladeMat);
        blade.position.set(Math.cos(ang) * 0.048, Math.sin(ang) * 0.048, 0);
        blade.rotation.z = ang + 0.46;
        blade.rotation.y = 0.24;
        frontRotor.add(blade);
      }
      root.add(frontRotor);
      ampFanBlades.push(frontRotor);

      // Twin copper toroidal power transformers directly behind front fan bays
      const toroid = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.034, 12, 22), copperMat);
      toroid.rotation.x = Math.PI / 2;
      toroid.position.set(fx, h * 0.36, d * 0.08);
      const toroidCore = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.050, 0.070, 14), this.matDarkInterior);
      toroidCore.position.set(fx, h * 0.36, d * 0.08);
      root.add(toroid, toroidCore);
    }

    // Center-rear 8 electrolytic capacitors + aluminum Class TD heatsinks
    const capGeo = new THREE.CylinderGeometry(0.021, 0.021, 0.11, 12);
    const capTopGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.004, 12);
    for (let cx = -0.105; cx <= 0.105; cx += 0.07) {
      for (const cz of [-0.10, -0.02]) {
        const cap = new THREE.Mesh(capGeo, capBodyMat);
        cap.position.set(cx, 0.092, cz);
        const capTop = new THREE.Mesh(capTopGeo, this.matChrome);
        capTop.position.set(cx, 0.148, cz);
        root.add(cap, capTop);
      }
    }
    const hsFinGeo = new THREE.BoxGeometry(0.009, h * 0.64, d * 0.36);
    for (const side of [-1, 1]) {
      for (let off = -0.05; off <= 0.05; off += 0.025) {
        const fin = new THREE.Mesh(hsFinGeo, this.matBrushedMetal);
        fin.position.set(side * (w * 0.24) + off, h * 0.45, -d * 0.18);
        root.add(fin);
      }
    }

    // 4. 19" Slotted Rackmount Ears + Top/Bottom Structural Frame + Outer Bolts
    const frontTopBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.020, 0.018), this.matDarkInterior);
    frontTopBar.position.set(0, h * 0.915, earZ);
    const frontBotBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.020, 0.018), this.matDarkInterior);
    frontBotBar.position.set(0, h * 0.085, earZ);
    root.add(frontTopBar, frontBotBar);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.044, h * 0.90, 0.018), this.matDarkInterior);
      ear.position.set(side * (w * 0.476), h * 0.50, earZ);
      root.add(ear);
      for (const sy of [h * 0.24, h * 0.76]) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.016, 0.008), this.matBrushedMetal);
        slot.position.set(side * (w * 0.480), sy, earZ + 0.008);
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.010, 6), this.matChrome);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(side * (w * 0.464), sy, earZ + 0.011);
        root.add(slot, bolt);
      }
    }

    // 5. Left & Right Bold Honeycomb Perforated Steel Intake Wings (IMG_0941 / IMG_0942)
    const grilleZ = earZ + 0.008;
    const centerW = w * 0.355;
    const wingW = w * 0.285;
    const wingH = h * 0.82;
    for (const side of [-1, 1]) {
      const wx = side * (centerW * 0.5 + wingW * 0.5 + 0.004);
      const honeycombWing = new THREE.Mesh(new THREE.PlaneGeometry(wingW, wingH), this.matTeamAudioHexGrille);
      honeycombWing.position.set(wx, h * 0.50, grilleZ);
      root.add(honeycombWing);

      // Subtle vertical perimeter bezel around each honeycomb bay
      const outerStile = new THREE.Mesh(new THREE.BoxGeometry(0.012, wingH + 0.016, 0.016), this.matDarkInterior);
      outerStile.position.set(wx + side * (wingW * 0.5 + 0.004), h * 0.50, earZ + 0.004);
      const innerDivider = new THREE.Mesh(new THREE.BoxGeometry(0.012, wingH + 0.024, 0.018), this.matBrushedMetal);
      innerDivider.position.set(side * (centerW * 0.5 + 0.004), h * 0.50, earZ + 0.006);
      root.add(outerStile, innerDivider);
    }

    // 6. Center Control Bay (Silkscreen Faceplate + Left Cyan Light Bar + 4x14 VU Ladders + Smoked Lens + 8 Blue LEDs + Power + 4 Knobs)
    const centerH = h * 0.89;
    const centerY = h * 0.50;
    const centerZ = earZ + 0.008;
    const centerMat = this.matAmpFaces.get('amp_team_audio_4ch') ?? this.matAmpFace;
    const centerFace = new THREE.Mesh(new THREE.BoxGeometry(centerW, centerH, 0.016), centerMat);
    centerFace.position.set(0, centerY, centerZ);
    root.add(centerFace);

    const texToX = (tx: number) => (tx / 512 - 0.5) * centerW;
    const texToY = (ty: number) => centerY + (0.5 - ty / 320) * centerH;

    // 4 Corner screws on center control bay
    const screwGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.006, 8);
    screwGeo.rotateX(Math.PI / 2);
    for (const sx of [-centerW * 0.46, centerW * 0.46]) {
      for (const sy of [centerY - centerH * 0.45, centerY + centerH * 0.45]) {
        const screw = new THREE.Mesh(screwGeo, this.matChrome);
        screw.position.set(sx, sy, centerZ + 0.009);
        root.add(screw);
      }
    }

    // Bright vertical cyan/ice-blue light bar on far-left edge of center bay (IMG_0941 / IMG_0942)
    const cyanHex = 0x22d3ee;
    const cyanBarMat = new THREE.MeshStandardMaterial({
      color: cyanHex,
      emissive: cyanHex,
      emissiveIntensity: 2.3,
      roughness: 0.14,
      toneMapped: false,
    });
    cyanBarMat.userData.baseHex = cyanHex;
    ampAccentLedMaterials.push(cyanBarMat);
    const cyanBar = new THREE.Mesh(new THREE.BoxGeometry(0.007, centerH * 0.92, 0.008), cyanBarMat);
    cyanBar.position.set(texToX(22), centerY, centerZ + 0.010);
    root.add(cyanBar);

    // Four Vertical 14-Segment Beat-Reactive LED VU Columns (CH 1, CH 2, CH 3, CH 4)
    const segCount = TEAM_AUDIO_4CH_SEGMENTS;
    const vuPalette = getTeamAudioVuLedPalette(segCount);
    const chTexXs = [128, 192, 340, 404];
    const barGeo = new THREE.BoxGeometry(0.015, 0.0058, 0.006);
    const meterGlassMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.08,
      metalness: 0.2,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });

    for (let ch = 0; ch < 4; ch++) {
      const chTx = chTexXs[ch];
      for (let i = 0; i < segCount; i++) {
        // Bottom-to-top ordering so index 0 is bottom (-20dB/SIG) and index 13 is top (CLIP)
        const rowTexY = 39 + (segCount - 1 - i) * 11.2;
        const baseHex = vuPalette[i];
        const initiallyLit = i <= 4;
        const mat = new THREE.MeshStandardMaterial({
          color: initiallyLit ? baseHex : 0x090d14,
          emissive: initiallyLit ? baseHex : 0x020408,
          emissiveIntensity: initiallyLit ? 2.2 : 0,
          roughness: 0.14,
          toneMapped: false,
        });
        mat.userData.baseHex = baseHex;
        ampFourChannelLedMaterials[ch].push(mat);
        if (ch === 0) ampLeftLedMaterials.push(mat);
        if (ch === 3) ampRightLedMaterials.push(mat);
        ledMaterials.push(mat);

        const seg = new THREE.Mesh(barGeo, mat);
        seg.position.set(texToX(chTx), texToY(rowTexY), centerZ + 0.010);
        root.add(seg);
      }

      // Smoked acrylic lens cover over each VU column (depthWrite: false)
      const lens = new THREE.Mesh(
        new THREE.PlaneGeometry((36 / 512) * centerW, (172 / 320) * centerH),
        meterGlassMat,
      );
      lens.position.set(texToX(chTx), texToY(115), centerZ + 0.0145);
      lens.userData.noShadow = true;
      root.add(lens);
    }

    // Center-Lower 2x4 Cobalt Blue Status Indicator Matrix (8 bright blue LEDs matching IMG_0941 / IMG_0942)
    const blueLedGeo = new THREE.BoxGeometry(0.0085, 0.0062, 0.006);
    const blueCols = [235, 255, 277, 297];
    const blueRows = [160, 178]; // row 0 = ACT/SIG top, row 1 = PWR/CH active bottom
    for (let r = 0; r < blueRows.length; r++) {
      for (let c = 0; c < blueCols.length; c++) {
        const blueHex = r === 0 ? 0x3b82f6 : 0x2563eb;
        const mat = new THREE.MeshStandardMaterial({
          color: blueHex,
          emissive: blueHex,
          emissiveIntensity: r === 1 ? 2.4 : 1.9,
          roughness: 0.12,
          toneMapped: false,
        });
        mat.userData.baseHex = blueHex;
        ampAccentLedMaterials.push(mat);
        if (r === 0) singleBeatLedMaterials.push(mat);
        const led = new THREE.Mesh(blueLedGeo, mat);
        led.position.set(texToX(blueCols[c]), texToY(blueRows[r]), centerZ + 0.0105);
        root.add(led);
      }
    }

    // Bottom-Center Recessed Power Rocker Switch
    const swX = texToX(266);
    const swY = texToY(247);
    const swBezel = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.044, 0.010), this.matBrushedMetal);
    swBezel.position.set(swX, swY, centerZ + 0.009);
    const swRocker = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.036, 0.012), this.matDarkInterior);
    swRocker.position.set(swX, swY, centerZ + 0.013);
    swRocker.rotation.x = -0.15;
    const swGlowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.8,
      roughness: 0.16,
      toneMapped: false,
    });
    swGlowMat.userData.baseHex = 0x38bdf8;
    ampAccentLedMaterials.push(swGlowMat);
    const swDot = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.003, 0.004), swGlowMat);
    swDot.position.set(swX, swY + 0.012, centerZ + 0.019);
    root.add(swBezel, swRocker, swDot);

    // 4 Bottom Fluted Gain Attenuator Knobs (CH 1..CH 4 aligned beneath the 4 VU columns)
    const knobBaseGeo = new THREE.CylinderGeometry(0.0135, 0.0155, 0.018, 18);
    knobBaseGeo.rotateX(Math.PI / 2);
    const knobCapGeo = new THREE.CylinderGeometry(0.010, 0.010, 0.005, 16);
    knobCapGeo.rotateX(Math.PI / 2);
    const pointerGeo = new THREE.BoxGeometry(0.0024, 0.012, 0.007);
    const knobAngles = [0.35, 0.42, 0.48, 0.56];
    for (let k = 0; k < chTexXs.length; k++) {
      const kx = texToX(chTexXs[k]);
      const ky = texToY(260);
      const body = new THREE.Mesh(knobBaseGeo, this.matDarkInterior);
      body.position.set(kx, ky, centerZ + 0.017);
      const cap = new THREE.Mesh(knobCapGeo, this.matBrushedMetal);
      cap.position.set(kx, ky, centerZ + 0.027);
      const ptr = new THREE.Mesh(pointerGeo, this.matChrome);
      ptr.position.set(kx, ky, centerZ + 0.027);
      ptr.rotation.z = knobAngles[k];
      root.add(body, cap, ptr);
    }

    // 7. Detailed 4-Channel Rear Panel (2 Rear Exhaust Fans + 4x XLR + 4x Speakon NL4 + Binding Posts + IEC + 32A Breaker)
    const rearZ = -d * 0.486;
    for (const fx of [-w * 0.28, w * 0.28]) {
      const fanHousing = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.148, 0.008), this.matDarkInterior);
      fanHousing.position.set(fx, h * 0.495, rearZ + 0.002);
      const fanWell = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.008, 18), fanWellMat);
      fanWell.rotation.x = Math.PI / 2;
      fanWell.position.set(fx, h * 0.495, rearZ);
      root.add(fanHousing, fanWell);

      const rearRotor = new THREE.Group();
      rearRotor.position.set(fx, h * 0.495, rearZ - 0.005);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.012, 14), this.matBrushedMetal);
      hub.rotation.x = Math.PI / 2;
      rearRotor.add(hub);
      for (let b = 0; b < 7; b++) {
        const ang = (b / 7) * Math.PI * 2;
        const blade = new THREE.Mesh(fanBladeGeo, fanBladeMat);
        blade.position.set(Math.cos(ang) * 0.036, Math.sin(ang) * 0.036, 0);
        blade.rotation.z = ang + 0.48;
        blade.rotation.y = 0.22;
        rearRotor.add(blade);
      }
      root.add(rearRotor);
      ampFanBlades.push(rearRotor);

      for (const ringR of [0.032, 0.049, 0.064]) {
        const guard = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.0022, 6, 18), this.matChrome);
        guard.position.set(fx, h * 0.495, rearZ - 0.013);
        root.add(guard);
      }
    }

    const rearMat = this.matAmpFaces.get('amp_team_audio_4ch_rear') ?? this.matBrushedMetal;
    const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(w * 0.37, h * 0.78, 0.012), rearMat);
    rearPlate.position.set(0, h * 0.495, rearZ);
    root.add(rearPlate);

    const redPostMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.2 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 });
    for (const sx of [-0.115, -0.045, 0.045, 0.115]) {
      const xlrHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 12), this.matDarkInterior);
      xlrHousing.rotation.x = Math.PI / 2;
      xlrHousing.position.set(sx, h * 0.65, rearZ - 0.009);
      const xlrRing = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.002, 6, 12), this.matChrome);
      xlrRing.position.set(sx, h * 0.65, rearZ - 0.017);
      const speakonRing = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.018, 12), this.matSpeakonBlue);
      speakonRing.rotation.x = Math.PI / 2;
      speakonRing.position.set(sx, h * 0.37, rearZ - 0.010);
      root.add(xlrHousing, xlrRing, speakonRing);
    }
    const iecInlet = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 0.016), this.matDarkInterior);
    iecInlet.position.set(-0.026, h * 0.22, rearZ - 0.008);
    const breakerBtn = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.015, 0.014), redPostMat);
    breakerBtn.position.set(0.048, h * 0.22, rearZ - 0.010);
    const gndPost = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.016, 8), brassMat);
    gndPost.rotation.x = Math.PI / 2;
    gndPost.position.set(0, h * 0.51, rearZ - 0.012);
    root.add(iecInlet, breakerBtn, gndPost);

    return {
      type: 'amp_fan_spin',
      lensMats: [],
      phaseOffset: 0,
      ampFanBlades,
    };
  }

  // 25. DV-88D 3500watts Class-D Monoblock (Ribbed heatsink + silver flanged ends + vivid neon beat LEDs)
  private buildDv88d3500W(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    singleBeatLedMaterials: THREE.MeshStandardMaterial[],
    ampLeftLedMaterials: THREE.MeshStandardMaterial[],
    ampRightLedMaterials: THREE.MeshStandardMaterial[],
  ): void {
    const core = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.72, d * 0.92), this.matDarkInterior);
    core.position.set(0, h * 0.38, 0);
    root.add(core);

    const finGeo = new THREE.BoxGeometry(w * 0.915, h * 0.24, 0.012);
    for (const halfSign of [-1, 1]) {
      for (let f = 0; f < 7; f++) {
        const fin = new THREE.Mesh(finGeo, this.matBrushedMetal);
        const zOff = halfSign * (0.068 + f * 0.021);
        fin.position.set(0, h * 0.82, zOff);
        root.add(fin);
      }
    }

    const centerSpineMat = this.matAmpFaces.get('amp_dv_88d_3500w') ?? this.matBrushedMetal;
    const centerSpine = new THREE.Mesh(new THREE.BoxGeometry(w * 0.918, h * 0.26, d * 0.25), centerSpineMat);
    centerSpine.position.set(0, h * 0.83, 0);
    root.add(centerSpine);

    for (const side of [-1, 1]) {
      const endPlate = new THREE.Mesh(new THREE.BoxGeometry(0.02, h * 0.86, d * 0.94), this.matChrome);
      endPlate.position.set(side * (w * 0.468), h * 0.45, 0);
      root.add(endPlate);

      const mountFlange = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.018, d * 0.96), this.matChrome);
      mountFlange.position.set(side * (w * 0.486), 0.01, 0);
      root.add(mountFlange);

      for (const sz of [-d * 0.34, d * 0.34]) {
        const screwSlot = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.022, 10), this.matDarkInterior);
        screwSlot.position.set(side * (w * 0.495), 0.012, sz);
        root.add(screwSlot);
      }

      for (let t = 0; t < 4; t++) {
        const term = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.036, 12), this.matChrome);
        term.rotation.z = Math.PI / 2;
        term.position.set(side * (w * 0.488), h * 0.42, -d * 0.24 + t * (d * 0.16));
        root.add(term);
      }
    }

    // Beat-reactive front neon trim bar + vivid 6-segment LED array bezel
    const edgeGlowMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x00bfff,
      emissiveIntensity: 1.4,
      roughness: 0.15,
      toneMapped: false,
    });
    edgeGlowMat.userData.baseHex = 0x00e5ff;
    ampAccentLedMaterials.push(edgeGlowMat);
    const frontNeonBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.01, 0.012), edgeGlowMat);
    frontNeonBar.position.set(0, h * 0.62, d * 0.464);
    root.add(frontNeonBar);

    const ledBezel = new THREE.Mesh(new THREE.BoxGeometry(w * 0.38, 0.036, 0.022), this.matDarkInterior);
    ledBezel.position.set(0, h * 0.38, d * 0.466);
    root.add(ledBezel);

    const dvColors = getClassicVuLedPalette(6);
    for (let i = 0; i < dvColors.length; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: i === 0 ? dvColors[i] : 0x090d14,
        emissive: i === 0 ? dvColors[i] : 0x020408,
        emissiveIntensity: i === 0 ? 1.85 : 0,
        roughness: 0.15,
        toneMapped: false,
      });
      mat.userData.baseHex = dvColors[i];
      ledMaterials.push(mat);
      if (i < 3) {
        ampLeftLedMaterials.push(mat);
      } else {
        ampRightLedMaterials.push(mat);
      }
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.02, 0.02), mat);
      led.position.set(-0.105 + i * 0.042, h * 0.38, d * 0.48);
      root.add(led);
    }

    // Single solo drum/bass pulse bar ("ไฟขีดเดียวเดี่ยว") below heatsink spine
    const soloDvMat = new THREE.MeshStandardMaterial({
      color: 0x090d14,
      emissive: 0x020408,
      emissiveIntensity: 0,
      roughness: 0.14,
      toneMapped: false,
    });
    soloDvMat.userData.baseHex = 0x00e5ff;
    singleBeatLedMaterials.push(soloDvMat);
    const soloDvBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.44, 0.013, 0.016), soloDvMat);
    soloDvBar.position.set(0, h * 0.18, d * 0.48);
    root.add(soloDvBar);
  }

  // 25B. Praditcharoen FET-1000A Gold Series Power MOSFET Amp (matches Screenshot_20261128_205039_Google_86d3192e.png)
  private buildPraditcharoenFet1000a(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    ampLeftLedMaterials: THREE.MeshStandardMaterial[],
    ampRightLedMaterials: THREE.MeshStandardMaterial[],
  ): void {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.88, d), this.matBlackDuratex);
    chassis.position.set(0, h * 0.52, 0);
    root.add(chassis);

    for (const fx of [-w * 0.38, w * 0.38]) {
      for (const fz of [-d * 0.38, d * 0.38]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.02, 10), this.matDarkInterior);
        foot.position.set(fx, 0.01, fz);
        root.add(foot);
      }
    }

    // Black outer rack ears + mounting bolts
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.056, h * 0.92, 0.022), this.matDarkInterior);
      ear.position.set(side * (w * 0.478), h * 0.52, d * 0.492);
      root.add(ear);
      for (const sy of [h * 0.2, h * 0.82]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 8), this.matChrome);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(side * (w * 0.482), sy, d * 0.504);
        root.add(bolt);
      }
    }

    // Upper gold MOSFET faceplate
    const faceW = w * 0.82;
    const faceH = h * 0.58;
    const faceY = h * 0.63;
    const faceZ = d * 0.502;
    const faceMat = this.matAmpFaces.get('amp_praditcharoen_fet1000a') ?? this.matGoldAccent;
    const face = new THREE.Mesh(new THREE.BoxGeometry(faceW, faceH, 0.018), faceMat);
    face.position.set(0, faceY, faceZ);
    root.add(face);

    // Lower gold trim strip with black louver bays + centered "FET - 1000 A" nameplate
    const lowerStrip = new THREE.Mesh(new THREE.BoxGeometry(faceW, h * 0.16, 0.016), this.matGoldAccent);
    lowerStrip.position.set(0, h * 0.21, faceZ);
    root.add(lowerStrip);

    for (const lx of [-faceW * 0.31, faceW * 0.31]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(faceW * 0.26, h * 0.085, 0.01), this.matDarkInterior);
      vent.position.set(lx, h * 0.21, faceZ + 0.007);
      root.add(vent);
    }

    const plateCanvas = document.createElement('canvas');
    plateCanvas.width = 256;
    plateCanvas.height = 64;
    const pCtx = plateCanvas.getContext('2d');
    if (pCtx) {
      pCtx.fillStyle = '#0f1116';
      pCtx.fillRect(0, 0, 256, 64);
      pCtx.fillStyle = '#e2e8f0';
      pCtx.font = '800 30px "Chakra Petch", sans-serif';
      pCtx.textAlign = 'center';
      pCtx.textBaseline = 'middle';
      pCtx.fillText('FET - 1000 A', 128, 33);
    }
    const plateTex = new THREE.CanvasTexture(plateCanvas);
    plateTex.colorSpace = THREE.SRGBColorSpace;
    const badgeMesh = new THREE.Mesh(
      new THREE.BoxGeometry(faceW * 0.3, h * 0.11, 0.012),
      new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.45, metalness: 0.2 }),
    );
    badgeMesh.position.set(0, h * 0.21, faceZ + 0.008);
    root.add(badgeMesh);

    // Twin black heavy-duty forward-projecting rack handles
    for (const side of [-1, 1]) {
      const hx = side * (w * 0.422);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.036, h * 0.84, 0.034), this.matDarkInterior);
      grip.position.set(hx, h * 0.52, d * 0.538);
      const topArm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.062), this.matDarkInterior);
      topArm.position.set(hx, h * 0.91, d * 0.52);
      const botArm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.062), this.matDarkInterior);
      botArm.position.set(hx, h * 0.13, d * 0.52);
      root.add(grip, topArm, botArm);
    }

    // Left orange POWER rocker switch (aligned with POWER-ON frame at x_tex ~ 81/1024)
    const pwrOrangeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.9,
      roughness: 0.28,
      toneMapped: false,
    });
    const pwrRocker = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.042, 0.018), pwrOrangeMat);
    pwrRocker.position.set((-0.421) * faceW, faceY - faceH * 0.14, faceZ + 0.012);
    pwrRocker.rotation.x = -0.18;
    root.add(pwrRocker);

    // SIGNAL (red) & PROTECTION (green) LEDs
    const sigLedMat = new THREE.MeshStandardMaterial({
      color: 0xff2233,
      emissive: 0xff1122,
      emissiveIntensity: 1.5,
      toneMapped: false,
    });
    sigLedMat.userData.baseHex = 0xff2233;
    const protLedMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 1.4,
      toneMapped: false,
    });
    protLedMat.userData.baseHex = 0x22c55e;
    ampAccentLedMaterials.push(sigLedMat, protLedMat);
    const sigLed = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 10, 8), sigLedMat);
    sigLed.position.set((-0.362) * faceW, faceY - faceH * 0.05, faceZ + 0.011);
    const protLed = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 10, 8), protLedMat);
    protLed.position.set((-0.362) * faceW, faceY - faceH * 0.16, faceZ + 0.011);
    root.add(sigLed, protLed);

    // Large center MASTER VOL. rotary knob (aligned with dialX = 0.49*w, dialY = 0.56*h)
    const knobX = -0.01 * faceW;
    const knobY = faceY - 0.06 * faceH;
    const knobBody = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.03, 22), this.matDarkInterior);
    knobBody.rotation.x = Math.PI / 2;
    knobBody.position.set(knobX, knobY, faceZ + 0.02);
    const knobCap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 18), this.matBrushedMetal);
    knobCap.rotation.x = Math.PI / 2;
    knobCap.position.set(knobX, knobY, faceZ + 0.036);
    const knobPointer = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.018, 0.006), this.matGlossWhite);
    knobPointer.position.set(knobX - 0.008, knobY - 0.01, faceZ + 0.04);
    knobPointer.rotation.z = 0.65;
    root.add(knobBody, knobCap, knobPointer);

    // Right dark meter window: twin 12-segment classic Green -> Yellow -> Red VU LED columns
    const vuColors = getClassicVuLedPalette(12);
    const winCenterX = 0.294 * faceW;
    const colOffset = 0.062 * faceW;
    const startLedY = faceY - faceH * 0.27;
    const stepLedY = (faceH * 0.54) / 11;
    for (let i = 0; i < 12; i++) {
      const leftMat = new THREE.MeshStandardMaterial({
        color: i === 0 ? vuColors[i] : 0x090d14,
        emissive: i === 0 ? vuColors[i] : 0x020408,
        emissiveIntensity: i === 0 ? 1.8 : 0,
        roughness: 0.16,
        toneMapped: false,
      });
      leftMat.userData.baseHex = vuColors[i];
      const rightMat = leftMat.clone();
      rightMat.userData.baseHex = vuColors[i];
      ampLeftLedMaterials.push(leftMat);
      ampRightLedMaterials.push(rightMat);
      ledMaterials.push(leftMat, rightMat);

      for (let col = 0; col < 2; col++) {
        const lx = winCenterX + (col === 0 ? -colOffset : colOffset);
        const led = new THREE.Mesh(
          new THREE.BoxGeometry(0.026, 0.0085, 0.014),
          col === 0 ? leftMat : rightMat,
        );
        led.position.set(lx, startLedY + i * stepLedY, faceZ + 0.012);
        root.add(led);
      }
    }
  }

  // 25C. Praditcharoen TURBO 5500 Brushed Silver 4U Amp (Single-Dot "ไฟขีดเดียว" Peak Indicator + Twin Chrome Grab Handles + 4-Tier Lower Louvers)
  private buildPraditcharoenTurbo5500(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    ampLeftLedMaterials: THREE.MeshStandardMaterial[],
    ampRightLedMaterials: THREE.MeshStandardMaterial[],
  ): void {
    // 1. Matte black 4U rear cabinet chassis & 4 rubberized feet with chrome rings
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.90, h * 0.90, d * 0.94), this.matBlackDuratex);
    chassis.position.set(0, h * 0.51, -d * 0.02);
    root.add(chassis);

    for (const fx of [-w * 0.37, w * 0.37]) {
      for (const fz of [-d * 0.36, d * 0.32]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.018, 12), this.matDarkInterior);
        foot.position.set(fx, 0.009, fz);
        const footTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.004, 12), this.matChrome);
        footTrim.position.set(fx, 0.002, fz);
        root.add(foot, footTrim);
      }
    }

    // Top-cover ventilation louver slots & silver screws
    for (const vx of [-w * 0.24, w * 0.24]) {
      for (let vz = -d * 0.26; vz <= d * 0.26; vz += 0.042) {
        const topSlot = new THREE.Mesh(new THREE.BoxGeometry(w * 0.26, 0.005, 0.014), this.matDarkInterior);
        topSlot.position.set(vx, h * 0.962, vz);
        root.add(topSlot);
      }
    }

    // 2. Full-width brushed silver aluminum faceplate
    const faceW = w * 0.96;
    const faceH = h * 0.90;
    const faceY = h * 0.51;
    const faceZ = d * 0.485;
    const faceMat = this.matAmpFaces.get('amp_praditcharoen_turbo5500') ?? this.matAluminumTrim;
    const faceplate = new THREE.Mesh(new THREE.BoxGeometry(faceW, faceH, 0.020), faceMat);
    faceplate.position.set(0, faceY, faceZ);
    root.add(faceplate);

    // Silver-chrome machined edge frame & rack bolts
    for (const side of [-1, 1]) {
      for (const sy of [h * 0.16, h * 0.86]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 6), this.matChrome);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(side * (faceW * 0.465), sy, faceZ + 0.012);
        root.add(bolt);
      }
    }

    // 3. Twin heavy tubular chrome grab handles on Left & Right
    for (const side of [-1, 1]) {
      const hx = side * (faceW * 0.435);
      const topAnchor = new THREE.Vector3(hx, h * 0.83, faceZ + 0.008);
      const botAnchor = new THREE.Vector3(hx, h * 0.19, faceZ + 0.008);
      const topFront = new THREE.Vector3(hx, h * 0.83, faceZ + 0.056);
      const botFront = new THREE.Vector3(hx, h * 0.19, faceZ + 0.056);
      this.addChromeTubeBetween(root, topAnchor, topFront, 0.011);
      this.addChromeTubeBetween(root, botAnchor, botFront, 0.011);
      this.addChromeTubeBetween(root, botFront, topFront, 0.011);
      for (const cornerY of [h * 0.83, h * 0.19]) {
        const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 10, 10), this.matChrome);
        elbow.position.set(hx, cornerY, faceZ + 0.056);
        root.add(elbow);
      }
    }

    // 4. Lower 4-tier recessed cooling ventilation louver grille (horizontal silver blades)
    const ventW = faceW * 0.76;
    const ventH = faceH * 0.29;
    const ventY = faceY - faceH * 0.29;
    const ventCavity = new THREE.Mesh(new THREE.BoxGeometry(ventW, ventH, 0.014), this.matDarkInterior);
    ventCavity.position.set(0, ventY, faceZ + 0.006);
    root.add(ventCavity);

    for (let row = 0; row < 4; row++) {
      const bladeY = ventY - ventH * 0.34 + row * (ventH * 0.225);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(ventW * 0.98, 0.008, 0.016), this.matAluminumTrim);
      blade.position.set(0, bladeY, faceZ + 0.013);
      blade.rotation.x = 0.22;
      root.add(blade);
    }

    // 5. Left & Right CH 1 / CH 2 heavy rotary gain knobs (mapped cleanly to texture rings at 268/1024 and 756/1024)
    const knobY = faceY + faceH * 0.11;
    const ch1X = (268 / 1024 - 0.5) * faceW;
    const ch2X = (756 / 1024 - 0.5) * faceW;
    for (const kx of [ch1X, ch2X]) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.008, 22), this.matDarkInterior);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(kx, knobY, faceZ + 0.011);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.026, 20), this.matBlackDuratex);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(kx, knobY, faceZ + 0.024);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.006, 20), this.matChrome);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(kx, knobY, faceZ + 0.039);
      const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.016, 0.006), new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.3 }));
      pointer.position.set(kx + 0.006, knobY + 0.007, faceZ + 0.043);
      pointer.rotation.z = -0.52;
      root.add(collar, barrel, cap, pointer);
    }

    // 6. Far-left illuminated Red POWER rocker switch + right ACTIVE / CLIP accent LEDs
    const pwrX = (125 / 1024 - 0.5) * faceW;
    const pwrMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 1.25,
      roughness: 0.24,
      toneMapped: false,
    });
    const pwrRocker = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.040, 0.016), pwrMat);
    pwrRocker.position.set(pwrX, faceY + faceH * 0.09, faceZ + 0.012);
    pwrRocker.rotation.x = -0.18;
    root.add(pwrRocker);

    const activeLedMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 1.4,
      toneMapped: false,
    });
    activeLedMat.userData.baseHex = 0x22c55e;
    const clipJewelMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.45,
      toneMapped: false,
    });
    clipJewelMat.userData.baseHex = 0xef4444;
    ampAccentLedMaterials.push(activeLedMat, clipJewelMat);

    const statusX = (899 / 1024 - 0.5) * faceW;
    const actDot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), activeLedMat);
    actDot.position.set(statusX, faceY + faceH * 0.19, faceZ + 0.012);
    const clipDot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), clipJewelMat);
    clipDot.position.set(statusX, faceY + faceH * 0.09, faceZ + 0.012);
    root.add(actDot, clipDot);

    // 7. Central Dual-Column 10-Segment Single-Dot ("ไฟขีดเดียว") Peak Level LED Meters
    const meterWindowFrame = new THREE.Mesh(
      new THREE.BoxGeometry(faceW * 0.165, faceH * 0.52, 0.012),
      this.matDarkInterior,
    );
    meterWindowFrame.position.set(0, faceY + faceH * 0.16, faceZ + 0.008);
    root.add(meterWindowFrame);

    const vuColors = getClassicVuLedPalette(10);
    const colOffset = faceW * 0.042;
    const startLedY = faceY - faceH * 0.04;
    const stepLedY = (faceH * 0.37) / 9;
    for (let i = 0; i < 10; i++) {
      const leftMat = new THREE.MeshStandardMaterial({
        color: i === 0 ? vuColors[i] : 0x090d14,
        emissive: i === 0 ? vuColors[i] : 0x020408,
        emissiveIntensity: i === 0 ? 2.1 : 0,
        roughness: 0.14,
        toneMapped: false,
      });
      leftMat.userData.baseHex = vuColors[i];
      const rightMat = leftMat.clone();
      rightMat.userData.baseHex = vuColors[i];
      ampLeftLedMaterials.push(leftMat);
      ampRightLedMaterials.push(rightMat);
      ledMaterials.push(leftMat, rightMat);

      for (let col = 0; col < 2; col++) {
        const lx = col === 0 ? -colOffset : colOffset;
        const barLed = new THREE.Mesh(
          new THREE.BoxGeometry(0.022, 0.0075, 0.014),
          col === 0 ? leftMat : rightMat,
        );
        barLed.position.set(lx, startLedY + i * stepLedY, faceZ + 0.013);
        root.add(barLed);
      }
    }

    // 8. Rear cooling fan grilles & binding posts
    const rearZ = -d * 0.49;
    for (const fx of [-w * 0.25, w * 0.25]) {
      const fanHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.016, 18), this.matBrushedMetal);
      fanHousing.rotation.x = Math.PI / 2;
      fanHousing.position.set(fx, h * 0.51, rearZ);
      const fanCore = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 12), this.matDarkInterior);
      fanCore.rotation.x = Math.PI / 2;
      fanCore.position.set(fx, h * 0.51, rearZ - 0.003);
      root.add(fanHousing, fanCore);
    }
  }

  // 25B. Chatri Sound Horizontal Pro Amp (Screenshot_20261129_205838_Google — diagonal strip, louvers, CR badge, bright green/red Peak Hold VU)
  private buildChatriSoundHorizontal(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    singleBeatLedMaterials: THREE.MeshStandardMaterial[],
    ampLeftLedMaterials: THREE.MeshStandardMaterial[],
    ampRightLedMaterials: THREE.MeshStandardMaterial[],
  ): void {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.9, d), this.matDarkInterior);
    chassis.position.set(0, h * 0.51, 0);
    root.add(chassis);

    for (const fx of [-w * 0.38, w * 0.38]) {
      for (const fz of [-d * 0.38, d * 0.38]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.018, 10), this.matDarkInterior);
        foot.position.set(fx, 0.009, fz);
        root.add(foot);
      }
    }

    // Brushed aluminum silver rack ears on left & right
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.05, h * 0.92, 0.02), this.matChrome);
      ear.position.set(side * (w * 0.476), h * 0.51, d * 0.492);
      root.add(ear);
      for (const sy of [h * 0.22, h * 0.8]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 8), this.matBrushedMetal);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(side * (w * 0.478), sy, d * 0.503);
        root.add(bolt);
      }
    }

    // Textured front faceplate
    const faceW = w * 0.9;
    const faceH = h * 0.88;
    const faceY = h * 0.51;
    const faceZ = d * 0.5;
    const faceMat = this.matAmpFaces.get('amp_chatri_sound_h') ?? this.matBrushedMetal;
    const face = new THREE.Mesh(new THREE.BoxGeometry(faceW, faceH, 0.018), faceMat);
    face.position.set(0, faceY, faceZ);
    root.add(face);

    const diagCoord = (u: number): [number, number] => {
      const tx = (36 + u * 948) / 1024;
      const ty = (248 - u * 204) / 280;
      return [(tx - 0.5) * faceW, faceY + (0.5 - ty) * faceH];
    };

    // Power rocker switch + bright blue/cyan ON LED
    const [swX, swY] = diagCoord(0.24);
    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.018), this.matDarkInterior);
    rocker.position.set(swX, swY, faceZ + 0.012);
    rocker.rotation.z = 0.212;
    rocker.rotation.x = -0.15;
    root.add(rocker);

    const [pwrLedX, pwrLedY] = diagCoord(0.285);
    const pwrLedMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x00b4ff,
      emissiveIntensity: 2.2,
      roughness: 0.14,
      toneMapped: false,
    });
    pwrLedMat.userData.baseHex = 0x00b4ff;
    ampAccentLedMaterials.push(pwrLedMat);
    const pwrLed = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.014, 10), pwrLedMat);
    pwrLed.rotation.x = Math.PI / 2;
    pwrLed.position.set(pwrLedX, pwrLedY, faceZ + 0.012);
    root.add(pwrLed);

    // Twin Master Gain rotary knobs along diagonal
    for (const uKnob of [0.365, 0.455]) {
      const [kx, ky] = diagCoord(uKnob);
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.022, 16), this.matDarkInterior);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(kx, ky, faceZ + 0.016);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 12), this.matChrome);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(kx, ky, faceZ + 0.027);
      root.add(knob, cap);
    }

    // Dual 10-LED bright Green -> Red Peak Hold VU ladders sequentially along diagonal
    const vuColors = getChatriVuLedPalette(10);
    const ledGeo = new THREE.CylinderGeometry(0.0052, 0.0052, 0.014, 10);
    for (let ch = 0; ch < 2; ch++) {
      const uStart = ch === 0 ? 0.525 : 0.678;
      const uEnd = ch === 0 ? 0.648 : 0.801;
      for (let i = 0; i < vuColors.length; i++) {
        const u = uStart + (i / (vuColors.length - 1)) * (uEnd - uStart);
        const [lx, ly] = diagCoord(u);
        const mat = new THREE.MeshStandardMaterial({
          color: i === 0 ? vuColors[i] : 0x090d14,
          emissive: i === 0 ? vuColors[i] : 0x020408,
          emissiveIntensity: i === 0 ? 1.95 : 0,
          roughness: 0.14,
          toneMapped: false,
        });
        mat.userData.baseHex = vuColors[i];
        if (ch === 0) ampLeftLedMaterials.push(mat);
        else ampRightLedMaterials.push(mat);
        ledMaterials.push(mat);

        const led = new THREE.Mesh(ledGeo, mat);
        led.rotation.x = Math.PI / 2;
        led.position.set(lx, ly, faceZ + 0.013);
        root.add(led);
      }
    }

    // Beat pulse indicator LED near CR monogram
    const [sX, sY] = diagCoord(0.84);
    const beatMat = new THREE.MeshStandardMaterial({
      color: 0x090d14,
      emissive: 0x020408,
      emissiveIntensity: 0,
      roughness: 0.14,
      toneMapped: false,
    });
    beatMat.userData.baseHex = 0x00ff66;
    singleBeatLedMaterials.push(beatMat);
    const beatLed = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.014, 10), beatMat);
    beatLed.rotation.x = Math.PI / 2;
    beatLed.position.set(sX, sY, faceZ + 0.013);
    root.add(beatLed);
  }

  // 25C. Chatri Sound Vertical Tower Pro Amp (Screenshot_20261129_205821_Google — upright tower, bright blue power LED, green/red Peak Hold VU)
  private buildChatriSoundVertical(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    singleBeatLedMaterials: THREE.MeshStandardMaterial[],
    ampLeftLedMaterials: THREE.MeshStandardMaterial[],
    ampRightLedMaterials: THREE.MeshStandardMaterial[],
  ): void {
    // Bottom steel rack mount base rail matching Screenshot_20261129_205821_Google
    const baseFoot = new THREE.Mesh(new THREE.BoxGeometry(w * 1.08, 0.045, d * 1.02), this.matBrushedMetal);
    baseFoot.position.set(0, 0.0225, 0);
    root.add(baseFoot);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.92, d), this.matDarkInterior);
    chassis.position.set(0, h * 0.51, 0);
    root.add(chassis);

    // Top & bottom brushed aluminum rack mounting ears (since mounted vertically)
    for (const yPos of [0.056, h - 0.024]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.044, 0.022), this.matChrome);
      ear.position.set(0, yPos, d * 0.492);
      root.add(ear);
    }

    // White side badge sticker ("ชาตรี ซาวด์") on left side wall matching photo
    const sticker = new THREE.Mesh(new THREE.PlaneGeometry(d * 0.24, h * 0.14), this.matChatriSideSticker);
    sticker.position.set(-w * 0.464, h * 0.72, d * 0.24);
    sticker.rotation.y = -Math.PI / 2;
    root.add(sticker);

    // Tall vertical front faceplate
    const faceW = w * 0.88;
    const faceH = h * 0.88;
    const faceY = h * 0.51;
    const faceZ = d * 0.5;
    const faceMat = this.matAmpFaces.get('amp_chatri_sound_v') ?? this.matBrushedMetal;
    const face = new THREE.Mesh(new THREE.BoxGeometry(faceW, faceH, 0.018), faceMat);
    face.position.set(0, faceY, faceZ);
    root.add(face);

    const diagVCoord = (u: number): [number, number] => {
      const tx = (33 + u * 214) / 280;
      const ty = (976 - u * 936) / 1024;
      return [(tx - 0.5) * faceW, faceY + (0.5 - ty) * faceH];
    };

    // Lower rocker switch + iconic vivid bright blue power LED
    const [swX, swY] = diagVCoord(0.22);
    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.042, 0.02), this.matDarkInterior);
    rocker.position.set(swX, swY, faceZ + 0.013);
    rocker.rotation.z = -0.22;
    rocker.rotation.x = -0.15;
    root.add(rocker);

    const [bX, bY] = diagVCoord(0.285);
    const blueLedMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0099ff,
      emissiveIntensity: 3.2,
      roughness: 0.12,
      toneMapped: false,
    });
    blueLedMat.userData.baseHex = 0x0099ff;
    ampAccentLedMaterials.push(blueLedMat);
    const blueLed = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 12), blueLedMat);
    blueLed.rotation.x = Math.PI / 2;
    blueLed.position.set(bX, bY, faceZ + 0.014);
    root.add(blueLed);

    // Dual Master rotary knobs stacked along diagonal
    for (const uKnob of [0.39, 0.49]) {
      const [kx, ky] = diagVCoord(uKnob);
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.026, 16), this.matDarkInterior);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(kx, ky, faceZ + 0.018);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.006, 12), this.matChrome);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(kx, ky, faceZ + 0.031);
      root.add(knob, cap);
    }

    // Two sequential 10-LED bright Green -> Red Peak Hold columns ascending vertically
    const vuColors = getChatriVuLedPalette(10);
    const ledGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.015, 10);
    for (let ch = 0; ch < 2; ch++) {
      const uStart = ch === 0 ? 0.56 : 0.725;
      const uEnd = ch === 0 ? 0.695 : 0.86;
      for (let i = 0; i < vuColors.length; i++) {
        const u = uStart + (i / (vuColors.length - 1)) * (uEnd - uStart);
        const [lx, ly] = diagVCoord(u);
        const mat = new THREE.MeshStandardMaterial({
          color: i === 0 ? vuColors[i] : 0x090d14,
          emissive: i === 0 ? vuColors[i] : 0x020408,
          emissiveIntensity: i === 0 ? 2.05 : 0,
          roughness: 0.14,
          toneMapped: false,
        });
        mat.userData.baseHex = vuColors[i];
        if (ch === 0) ampLeftLedMaterials.push(mat);
        else ampRightLedMaterials.push(mat);
        ledMaterials.push(mat);

        const led = new THREE.Mesh(ledGeo, mat);
        led.rotation.x = Math.PI / 2;
        led.position.set(lx, ly, faceZ + 0.014);
        root.add(led);
      }
    }

    // Top beat pulse dot near CR logo
    const [sX, sY] = diagVCoord(0.89);
    const beatMat = new THREE.MeshStandardMaterial({
      color: 0x090d14,
      emissive: 0x020408,
      emissiveIntensity: 0,
      roughness: 0.14,
      toneMapped: false,
    });
    beatMat.userData.baseHex = 0x00ff66;
    singleBeatLedMaterials.push(beatMat);
    const beatLed = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.014, 10), beatMat);
    beatLed.rotation.x = Math.PI / 2;
    beatLed.position.set(sX, sY, faceZ + 0.014);
    root.add(beatLed);
  }

  // Helper: orient chrome tubular frame strut cleanly between two 3D points
  private addChromeTubeBetween(
    parent: THREE.Group,
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    radius = 0.014,
  ): void {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 0.02) return;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 10), this.matChrome);
    mesh.position.copy(p1).lerp(p2, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parent.add(mesh);
  }

  // 26. Folding X-Truss Sound Table (Matches images__27__bb9dee9a.jpeg — Black carpeted deck + chrome X-frame + 6 rubber feet)
  private buildFoldingXTable(root: THREE.Group, w: number, h: number, d: number): void {
    // Rectangular black carpeted/Duratex DJ & amp table deck
    const topDeck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.044, d), this.matBlackDuratex);
    topDeck.position.set(0, h - 0.022, 0);
    root.add(topDeck);

    // Slim recessed dark steel under-apron rim
    const apron = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.026, d * 0.94), this.matDarkInterior);
    apron.position.set(0, h - 0.056, 0);
    root.add(apron);

    const topY = h - 0.058;
    const botY = 0.036;
    const xs = [-w * 0.455, 0, w * 0.455];
    const zs = [-d * 0.435, d * 0.435];

    // 6 chunky black rubber floor foot pads + 6 vertical chrome posts
    for (const x of xs) {
      for (const z of zs) {
        const footPad = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.046, 0.056), this.matDarkInterior);
        footPad.position.set(x, 0.023, z);
        root.add(footPad);
        this.addChromeTubeBetween(
          root,
          new THREE.Vector3(x, botY, z),
          new THREE.Vector3(x, topY, z),
          0.015,
        );
      }
    }

    // Front & back twin-bay X-crossing chrome scissor tubes with pivot hubs
    for (const z of zs) {
      for (let b = 0; b < 2; b++) {
        const xL = xs[b];
        const xR = xs[b + 1];
        this.addChromeTubeBetween(
          root,
          new THREE.Vector3(xL, botY, z),
          new THREE.Vector3(xR, topY, z),
          0.012,
        );
        this.addChromeTubeBetween(
          root,
          new THREE.Vector3(xL, topY, z),
          new THREE.Vector3(xR, botY, z),
          0.012,
        );
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.028, 10), this.matChrome);
        hub.rotation.x = Math.PI / 2;
        hub.position.set((xL + xR) * 0.5, (botY + topY) * 0.5, z);
        root.add(hub);
      }
    }

    // Left, center, and right depth X-crossing chrome scissor tubes
    for (const x of xs) {
      this.addChromeTubeBetween(
        root,
        new THREE.Vector3(x, botY, zs[0]),
        new THREE.Vector3(x, topY, zs[1]),
        0.012,
      );
      this.addChromeTubeBetween(
        root,
        new THREE.Vector3(x, topY, zs[0]),
        new THREE.Vector3(x, botY, zs[1]),
        0.012,
      );
      const sideHub = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.028, 10), this.matChrome);
      sideHub.rotation.z = Math.PI / 2;
      sideHub.position.set(x, (botY + topY) * 0.5, 0);
      root.add(sideHub);
    }
  }

  // Helper: orient aluminum/chrome tubular frame strut cleanly between two 3D points
  private addMetalTubeBetween(
    parent: THREE.Group,
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    radius: number,
    mat: THREE.Material,
  ): void {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 0.02) return;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 10), mat);
    mesh.position.copy(p1).lerp(p2, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parent.add(mesh);
  }

  // 26A-1. Modular Aluminum Truss Stage Platform with 4-Step Front Stairs (Matches ___________1__2f848d70.webp)
  private buildTrussStageWithStairs(root: THREE.Group, w: number, h: number, d: number): void {
    const deckThick = 0.044;
    const rimH = 0.072;
    const rimThick = 0.046;

    // 1. Modular 4x2 anti-slip black deck panels (top surface strictly at y = h for speaker stacking)
    const deckMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w - rimThick * 1.4, deckThick, d - rimThick * 1.4),
      this.matStageModularDeck,
    );
    deckMesh.position.set(0, h - deckThick * 0.5, 0);
    root.add(deckMesh);

    // 2. Brushed silver aluminum perimeter truss frame around the deck
    const rimY = h - rimH * 0.5 - 0.002;
    const fbRailGeo = new THREE.BoxGeometry(w, rimH, rimThick);
    for (const sz of [-1, 1]) {
      const fbRail = new THREE.Mesh(fbRailGeo, this.matAluminumTrim);
      fbRail.position.set(0, rimY, sz * (d * 0.5 - rimThick * 0.5));
      root.add(fbRail);
    }
    const lrRailGeo = new THREE.BoxGeometry(rimThick, rimH, Math.max(0.1, d - rimThick * 2));
    for (const sx of [-1, 1]) {
      const lrRail = new THREE.Mesh(lrRailGeo, this.matAluminumTrim);
      lrRail.position.set(sx * (w * 0.5 - rimThick * 0.5), rimY, 0);
      root.add(lrRail);
    }

    // Corner aluminum clamp brackets on perimeter rim
    const cornerGeo = new THREE.BoxGeometry(0.085, rimH + 0.012, 0.085);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const corner = new THREE.Mesh(cornerGeo, this.matChrome);
        corner.position.set(sx * (w * 0.5 - 0.032), rimY, sz * (d * 0.5 - 0.032));
        root.add(corner);
      }
    }

    // 3. 5x3 grid of vertical brushed aluminum legs + round leveling feet + couplers
    const xs = [-0.478 * w, -0.24 * w, 0, 0.24 * w, 0.478 * w];
    const zs = [-0.47 * d, 0, 0.47 * d];
    const topStrutY = h - rimH - 0.015;
    const botStrutY = 0.115;
    const legSpanH = Math.max(0.12, h - rimH - 0.04);

    for (const lx of xs) {
      for (const lz of zs) {
        // Round leveling foot disc flush at y = 0
        const footDisc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.056, 0.064, 0.022, 14),
          this.matChrome,
        );
        footDisc.position.set(lx, 0.011, lz);
        root.add(footDisc);

        // Threaded leveling spindle
        const spindle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 0.075, 8),
          this.matBrushedMetal,
        );
        spindle.position.set(lx, 0.052, lz);
        root.add(spindle);

        // Lower aluminum collar sleeve
        const sleeve = new THREE.Mesh(
          new THREE.CylinderGeometry(0.030, 0.030, 0.055, 10),
          this.matAluminumTrim,
        );
        sleeve.position.set(lx, botStrutY, lz);
        root.add(sleeve);

        // Main vertical leg tube
        const legTube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, legSpanH, 10),
          this.matAluminumTrim,
        );
        legTube.position.set(lx, 0.06 + legSpanH * 0.5, lz);
        root.add(legTube);
      }
    }

    // 4. Horizontal truss chords & X-brace diagonal struts along front, back, center & sides
    for (const lz of zs) {
      for (let b = 0; b < xs.length - 1; b++) {
        const x0 = xs[b];
        const x1 = xs[b + 1];
        this.addMetalTubeBetween(
          root,
          new THREE.Vector3(x0, botStrutY, lz),
          new THREE.Vector3(x1, botStrutY, lz),
          0.013,
          this.matAluminumTrim,
        );
        this.addMetalTubeBetween(
          root,
          new THREE.Vector3(x0, topStrutY, lz),
          new THREE.Vector3(x1, topStrutY, lz),
          0.013,
          this.matAluminumTrim,
        );
        this.addMetalTubeBetween(
          root,
          new THREE.Vector3(x0, botStrutY, lz),
          new THREE.Vector3(x1, topStrutY, lz),
          0.011,
          this.matAluminumTrim,
        );
        this.addMetalTubeBetween(
          root,
          new THREE.Vector3(x0, topStrutY, lz),
          new THREE.Vector3(x1, botStrutY, lz),
          0.011,
          this.matAluminumTrim,
        );
      }
    }
    for (const lx of xs) {
      for (let b = 0; b < zs.length - 1; b++) {
        const z0 = zs[b];
        const z1 = zs[b + 1];
        this.addMetalTubeBetween(
          root,
          new THREE.Vector3(lx, botStrutY, z0),
          new THREE.Vector3(lx, botStrutY, z1),
          0.013,
          this.matAluminumTrim,
        );
        this.addMetalTubeBetween(
          root,
          new THREE.Vector3(lx, topStrutY, z0),
          new THREE.Vector3(lx, topStrutY, z1),
          0.013,
          this.matAluminumTrim,
        );
        this.addMetalTubeBetween(
          root,
          new THREE.Vector3(lx, botStrutY, z0),
          new THREE.Vector3(lx, topStrutY, z1),
          0.011,
          this.matAluminumTrim,
        );
        this.addMetalTubeBetween(
          root,
          new THREE.Vector3(lx, topStrutY, z0),
          new THREE.Vector3(lx, botStrutY, z1),
          0.011,
          this.matAluminumTrim,
        );
      }
    }

    // 5. Front 4-Step Aluminum Staircase with Black Anti-Slip Treads (+Z face)
    const stairW = Math.min(1.48, w * 0.38);
    const stairStartZ = d * 0.49;
    const stairRun = 1.02;
    const stairEndZ = stairStartZ + stairRun;

    // Twin sloped aluminum side stringers + lower parallel channel rails
    const topAnchor = new THREE.Vector3(0, h - 0.032, stairStartZ);
    const botAnchor = new THREE.Vector3(0, 0.025, stairEndZ + 0.06);
    const stringerDir = new THREE.Vector3().subVectors(botAnchor, topAnchor);
    const stringerLen = stringerDir.length();
    const stringerPitch = Math.atan2(topAnchor.y - botAnchor.y, botAnchor.z - topAnchor.z);

    for (const sx of [-1, 1]) {
      const strX = sx * (stairW * 0.5);
      const stringer = new THREE.Mesh(
        new THREE.BoxGeometry(0.038, 0.072, stringerLen),
        this.matAluminumTrim,
      );
      stringer.position.set(strX, (topAnchor.y + botAnchor.y) * 0.5, (topAnchor.z + botAnchor.z) * 0.5);
      stringer.rotation.x = stringerPitch;
      root.add(stringer);

      const lowerStringer = new THREE.Mesh(
        new THREE.BoxGeometry(0.026, 0.034, stringerLen * 0.96),
        this.matChrome,
      );
      lowerStringer.position.set(
        strX,
        (topAnchor.y + botAnchor.y) * 0.5 - 0.056,
        (topAnchor.z + botAnchor.z) * 0.5 - 0.01,
      );
      lowerStringer.rotation.x = stringerPitch;
      root.add(lowerStringer);

      // Ground rubber-shoe tip at bottom of stair stringer
      const footShoe = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.026, 0.065), this.matDarkInterior);
      footShoe.position.set(strX, 0.013, stairEndZ + 0.055);
      root.add(footShoe);
    }

    // 4 horizontal stair treads with bright silver aluminum tray frames & black anti-slip caps
    const treadDepth = 0.275;
    for (let step = 0; step < 4; step++) {
      const t = (step + 1) / 4; // 0.25, 0.50, 0.75, 1.0 (flush up to stage edge)
      const stepTopY = Math.min(h - 0.01, t * (h - 0.025));
      const stepCenterZ = stairEndZ - 0.06 - step * (stairRun * 0.27);

      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(stairW - 0.024, 0.032, treadDepth + 0.016),
        this.matAluminumTrim,
      );
      tray.position.set(0, stepTopY - 0.022, stepCenterZ);
      root.add(tray);

      const antiSlipCap = new THREE.Mesh(
        new THREE.BoxGeometry(stairW - 0.056, 0.020, treadDepth - 0.016),
        this.matBlackDuratex,
      );
      antiSlipCap.position.set(0, stepTopY - 0.008, stepCenterZ);
      root.add(antiSlipCap);
    }
  }

  // 26A-2. Portable Folding X-Brace Stage Platform / Riser (Matches images__30__a09c7f80.jpeg)
  private buildFoldingXStage(root: THREE.Group, w: number, h: number, d: number): void {
    // 1. Sleek matte black deck top & subtle recessed dark under-apron
    const deckThick = 0.042;
    const topDeck = new THREE.Mesh(new THREE.BoxGeometry(w, deckThick, d), this.matBlackDuratex);
    topDeck.position.set(0, h - deckThick * 0.5, 0);
    root.add(topDeck);

    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.985, 0.024, d * 0.98),
      this.matDarkInterior,
    );
    apron.position.set(0, h - deckThick - 0.012, 0);
    root.add(apron);

    const topY = h - deckThick - 0.018;
    const botY = 0.028;
    const xs = [-w * 0.468, 0, w * 0.468];
    const zs = [-d * 0.452, d * 0.452];

    // 2. 6 slender silver aluminum vertical legs with compact foot pads & upper brackets
    for (const lx of xs) {
      for (const lz of zs) {
        const foot = new THREE.Mesh(
          new THREE.BoxGeometry(0.052, 0.034, 0.052),
          this.matAluminumTrim,
        );
        foot.position.set(lx, 0.017, lz);
        root.add(foot);

        const rubberTip = new THREE.Mesh(
          new THREE.BoxGeometry(0.056, 0.008, 0.056),
          this.matDarkInterior,
        );
        rubberTip.position.set(lx, 0.004, lz);
        root.add(rubberTip);

        this.addMetalTubeBetween(
          root,
          new THREE.Vector3(lx, botY, lz),
          new THREE.Vector3(lx, topY, lz),
          0.013,
          this.matAluminumTrim,
        );

        const topCollar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, 0.036, 10),
          this.matDarkInterior,
        );
        topCollar.position.set(lx, topY - 0.012, lz);
        root.add(topCollar);
      }
    }

    // 3. Airy collapsible crisscross X-brace aluminum struts along front, back & all 3 depth planes
    for (const lz of zs) {
      for (let b = 0; b < 2; b++) {
        const xL = xs[b];
        const xR = xs[b + 1];
        this.addMetalTubeBetween(
          root,
          new THREE.Vector3(xL, botY, lz),
          new THREE.Vector3(xR, topY, lz),
          0.0095,
          this.matChrome,
        );
        this.addMetalTubeBetween(
          root,
          new THREE.Vector3(xL, topY, lz),
          new THREE.Vector3(xR, botY, lz),
          0.0095,
          this.matChrome,
        );
        const hub = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 0.024, 10),
          this.matBrushedMetal,
        );
        hub.rotation.x = Math.PI / 2;
        hub.position.set((xL + xR) * 0.5, (botY + topY) * 0.5, lz);
        root.add(hub);
      }
    }

    for (const lx of xs) {
      this.addMetalTubeBetween(
        root,
        new THREE.Vector3(lx, botY, zs[0]),
        new THREE.Vector3(lx, topY, zs[1]),
        0.0095,
        this.matChrome,
      );
      this.addMetalTubeBetween(
        root,
        new THREE.Vector3(lx, topY, zs[0]),
        new THREE.Vector3(lx, botY, zs[1]),
        0.0095,
        this.matChrome,
      );
      const sideHub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.024, 10),
        this.matBrushedMetal,
      );
      sideHub.rotation.z = Math.PI / 2;
      sideHub.position.set(lx, (botY + topY) * 0.5, 0);
      root.add(sideHub);
    }
  }

  // 26B. 12-Tick Drum & Bass LED Tower ("ไฟนับขีด 12 ขีด" — strictly kick/bass driven, zero vocals)
  private buildVuTickTower(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
  ): void {
    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(w, 0.048, d), this.matDarkInterior);
    basePlate.position.set(0, 0.024, 0);
    root.add(basePlate);

    for (const fx of [-w * 0.38, w * 0.38]) {
      for (const fz of [-d * 0.36, d * 0.36]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.018, 10), this.matChrome);
        foot.position.set(fx, 0.009, fz);
        root.add(foot);
      }
    }

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.08, 16), this.matBrushedMetal);
    collar.position.set(0, 0.085, 0);
    root.add(collar);

    // Tall anodized aluminum LED tick housing
    const column = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, h - 0.14, d * 0.5), this.matBrushedMetal);
    column.position.set(0, 0.12 + (h - 0.14) * 0.5, 0);
    root.add(column);

    const recess = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, h - 0.22, 0.03), this.matDarkInterior);
    recess.position.set(0, 0.12 + (h - 0.14) * 0.5, d * 0.245);
    root.add(recess);

    // Chrome top endcap & side bezel rails
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.04, d * 0.54), this.matChrome);
    topCap.position.set(0, h - 0.02, 0);
    root.add(topCap);

    // 12 bold horizontal LED tick bars (7 neon green -> 3 electric gold -> 2 hot red)
    const tickColors = [
      0x00ff66, 0x00ff66, 0x00ff66, 0x00ff66, 0x22ff44, 0x44ff22, 0x88ff00,
      0xffd500, 0xffaa00, 0xff7700,
      0xff1133, 0xff0033,
    ];
    const startY = 0.22;
    const stepY = (h - 0.34) / 11;
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: i === 0 ? tickColors[i] : 0x090d14,
        emissive: i === 0 ? tickColors[i] : 0x020408,
        emissiveIntensity: i === 0 ? 1.85 : 0,
        roughness: 0.14,
        toneMapped: false,
      });
      mat.userData.baseHex = tickColors[i];
      ledMaterials.push(mat);

      const tickMesh = new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, 0.052, 0.03), mat);
      tickMesh.position.set(0, startY + i * stepY, d * 0.265);
      root.add(tickMesh);
    }
  }

  // 26C. Single Solo Beat Bar LED ("ไฟขีดเดียวเดี่ยว" — flashes 1 solo bar strictly on drum/bass hits)
  private buildSingleTickBar(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
    singleBeatLedMaterials: THREE.MeshStandardMaterial[],
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);

    // Twin floor support brackets + crossbar
    for (const sx of [-w * 0.42, w * 0.42]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.024, d * 0.92), this.matDarkInterior);
      foot.position.set(sx, 0.012, 0);
      const upright = new THREE.Mesh(new THREE.BoxGeometry(0.036, h * 0.56, 0.048), this.matBrushedMetal);
      upright.position.set(sx, h * 0.3, 0);
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.045, 10), this.matChrome);
      knob.rotation.z = Math.PI / 2;
      knob.position.set(sx + (sx < 0 ? -0.022 : 0.022), h * 0.54, 0);
      root.add(foot, upright, knob);
    }

    // Dark anodized aluminum neon channel bar
    const housing = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, h * 0.44, d * 0.54), this.matBrushedMetal);
    housing.position.set(0, h * 0.58, 0);
    root.add(housing);

    const reflector = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, h * 0.3, 0.025), this.matDarkInterior);
    reflector.position.set(0, h * 0.58, d * 0.26);
    root.add(reflector);

    // Single standalone bright neon LED strip across the bar face
    const singleMat = new THREE.MeshStandardMaterial({
      color: 0x090d14,
      emissive: 0x020408,
      emissiveIntensity: 0,
      roughness: 0.12,
      toneMapped: false,
    });
    singleMat.userData.baseHex = 0x00e5ff;
    singleBeatLedMaterials.push(singleMat);

    const neonBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, h * 0.2, 0.032), singleMat);
    neonBar.position.set(0, h * 0.58, d * 0.285);
    root.add(neonBar);

    let pointLight: THREE.PointLight | undefined;
    if (!isGhost) {
      pointLight = new THREE.PointLight(0x00e5ff, 0, 7.5, 1.8);
      pointLight.position.set(0, h * 0.58, d * 0.48);
      root.add(pointLight);
    }

    return {
      type: 'single_beat_bar',
      pointLight,
      lensMats: [],
      phaseOffset,
    };
  }

  // 26D. Praditcharoen P.M.2009 4G Slide Control Pre-Amp (matches Screenshot_20261128_205154_Google_66aeecc2.png)
  // Uses strictly SINGLE-DOT Peak Hold ("ไฟขีดเดียว") across 4 dual-column 10-LED ladders (LO / ML / MH / HI)
  private buildPraditcharoenPm2009(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
  ): AnimatedLightRig {
    const phaseOffset = this.hashInstancePhase(instanceId);

    // Outer black 3U rack cabinet + rubber feet
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, h * 0.9, d * 0.94), this.matBlackDuratex);
    chassis.position.set(0, h * 0.52, -0.01);
    root.add(chassis);

    for (const fx of [-w * 0.4, w * 0.4]) {
      for (const fz of [-d * 0.36, d * 0.36]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.02, 10), this.matDarkInterior);
        foot.position.set(fx, 0.01, fz);
        root.add(foot);
      }
    }

    // Twin chrome U-handles on BOTH left and right black rack ears
    const earZ = d * 0.47;
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.095, h * 0.9, 0.022), this.matDarkInterior);
      ear.position.set(side * (w * 0.445), h * 0.52, earZ);
      root.add(ear);
      for (const sy of [h * 0.14, h * 0.9]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 8), this.matChrome);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(side * (w * 0.476), sy, earZ + 0.012);
        root.add(bolt);
      }
      for (const hOff of [-0.016, 0.018]) {
        const hx = side * (w * 0.425 + hOff);
        const topP = new THREE.Vector3(hx, h * 0.83, earZ + 0.048);
        const botP = new THREE.Vector3(hx, h * 0.21, earZ + 0.048);
        this.addChromeTubeBetween(root, botP, topP, 0.0085);
        this.addChromeTubeBetween(root, new THREE.Vector3(hx, h * 0.83, earZ + 0.005), topP, 0.0085);
        this.addChromeTubeBetween(root, new THREE.Vector3(hx, h * 0.21, earZ + 0.005), botP, 0.0085);
      }
    }

    // Silver aluminum faceplate
    const faceW = w * 0.77;
    const faceH = h * 0.85;
    const faceY = h * 0.52;
    const faceZ = earZ + 0.004;
    const faceMat = this.matAmpFaces.get('deco_praditcharoen_pm2009') ?? this.matBrushedMetal;
    const face = new THREE.Mesh(new THREE.BoxGeometry(faceW, faceH, 0.018), faceMat);
    face.position.set(0, faceY, faceZ);
    root.add(face);

    const texToFaceX = (tx: number) => (tx / 1024 - 0.5) * faceW;
    const texToFaceY = (ty: number) => faceY + (0.5 - ty / 340) * faceH;

    // 6x5 rotary EQ/Gain potentiometers with color-coded caps matching photo
    const potSkirtGeo = new THREE.CylinderGeometry(0.013, 0.015, 0.012, 12);
    potSkirtGeo.rotateX(Math.PI / 2);
    const potCapGeo = new THREE.CylinderGeometry(0.0095, 0.0105, 0.01, 12);
    potCapGeo.rotateX(Math.PI / 2);

    const matCapRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const matCapYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    const matCapBlue = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 });
    const matCapGrey = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4 });
    const matCapBlack = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });

    for (let c = 0; c < 6; c++) {
      const kx = texToFaceX(66 + c * 74);
      for (let r = 0; r < 5; r++) {
        const ky = texToFaceY(44 + r * 54);
        const skirt = new THREE.Mesh(potSkirtGeo, this.matBrushedMetal);
        skirt.position.set(kx, ky, faceZ + 0.014);
        let capMat = matCapRed;
        if (c === 5) {
          capMat =
            r === 0
              ? matCapYellow
              : r === 1
                ? matCapRed
                : r === 2
                  ? matCapBlack
                  : r === 3
                    ? matCapGrey
                    : matCapBlue;
        }
        const cap = new THREE.Mesh(potCapGeo, capMat);
        cap.position.set(kx, ky, faceZ + 0.022);
        root.add(skirt, cap);
      }
    }

    // Bottom 4 TRS input jacks + 2 grey CD/MD switches
    const jackGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.012, 10);
    jackGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const jack = new THREE.Mesh(jackGeo, this.matDarkInterior);
      jack.position.set(texToFaceX(66 + i * 74), texToFaceY(304), faceZ + 0.012);
      root.add(jack);
    }
    for (const sx of [420, 474]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.012, 0.014), matCapGrey);
      sw.position.set(texToFaceX(sx), texToFaceY(304), faceZ + 0.012);
      root.add(sw);
    }

    // 4 Dual-Column 10-LED Peak Hold Ladders (LO, ML, MH, HI) + Dual Color-Coded Faders
    const faderCapMats = [matCapBlue, this.matGlossWhite, matCapGrey, matCapRed];
    const pm2009BandColumns: THREE.MeshStandardMaterial[][][] = [];
    for (let b = 0; b < 4; b++) {
      const bandTexX = 546 + b * 86;
      const colMatsPair: THREE.MeshStandardMaterial[][] = [[], []];

      for (let col = 0; col < 2; col++) {
        const lx = texToFaceX(bandTexX + (col === 0 ? -21 : 21));
        for (let idx = 0; idx < 10; idx++) {
          const s = 9 - idx; // 0 = bottom ON (green), 9 = top +12 (red)
          const ly = texToFaceY(56 + s * 11.5);
          const baseHex = idx >= 7 ? 0xff1122 : idx >= 5 ? 0xffe000 : 0x00ff44;
          const ledMat = new THREE.MeshStandardMaterial({
            color: 0x090d14,
            emissive: 0x020408,
            emissiveIntensity: 0,
            roughness: 0.14,
            toneMapped: false,
          });
          ledMat.userData.baseHex = baseHex;
          colMatsPair[col].push(ledMat);

          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0046, 8, 6), ledMat);
          dot.position.set(lx, ly, faceZ + 0.011);
          root.add(dot);
        }
      }
      pm2009BandColumns.push(colMatsPair);

      // Dual vertical fader slider caps (at ~75% track position, matching photo)
      for (const railOff of [-16, 16]) {
        const fx = texToFaceX(bandTexX + railOff);
        const fy = texToFaceY(282);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.018), faderCapMats[b]);
        cap.position.set(fx, fy, faceZ + 0.016);
        root.add(cap);
      }
    }

    // Far-right 4 PROGRAM buttons + Red POWER button
    for (let p = 0; p < 4; p++) {
      const pBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.014, 10), matCapGrey);
      pBtn.rotation.x = Math.PI / 2;
      pBtn.position.set(texToFaceX(936), texToFaceY(178 + p * 24), faceZ + 0.013);
      root.add(pBtn);
    }
    const powerBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.016, 12), matCapRed);
    powerBtn.rotation.x = Math.PI / 2;
    powerBtn.position.set(texToFaceX(936), texToFaceY(298), faceZ + 0.014);
    root.add(powerBtn);

    return {
      type: 'pm2009_peak_hold',
      lensMats: [],
      pm2009BandColumns,
      phaseOffset,
    };
  }

  /**
   * Prop-only detailed 3D model of the TRUNK 875 / VICTORY yellow-basket subwoofer driver
   * matching the attached product photo (NO TorusGeometry used).
   */
  public createTrunk875DriverProp(mode: 'front' | 'rear_upright' = 'rear_upright'): THREE.Group {
    const holder = new THREE.Group();
    const driver = new THREE.Group();

    const matYellowCast = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.28,
      metalness: 0.35,
    });
    const matFerrite = new THREE.MeshStandardMaterial({
      color: 0x16191f,
      roughness: 0.62,
      metalness: 0.22,
    });
    const matSurround = new THREE.MeshStandardMaterial({
      color: 0x121418,
      roughness: 0.45,
      metalness: 0.06,
      side: THREE.DoubleSide,
    });

    // Procedural woven carbon cone + gold VICTORY center badge texture
    const badgeCanvas = document.createElement('canvas');
    badgeCanvas.width = 256;
    badgeCanvas.height = 256;
    const bCtx = badgeCanvas.getContext('2d')!;
    bCtx.fillStyle = '#111419';
    bCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8) {
      for (let x = 0; x < 256; x += 8) {
        bCtx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#1f242d' : '#14171e';
        bCtx.fillRect(x, y, 4, 4);
      }
    }
    bCtx.strokeStyle = '#facc15';
    bCtx.lineWidth = 10;
    bCtx.beginPath();
    bCtx.arc(128, 128, 86, 0, Math.PI * 2);
    bCtx.stroke();
    bCtx.fillStyle = '#0f172a';
    bCtx.beginPath();
    bCtx.arc(128, 128, 76, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.fillStyle = '#facc15';
    bCtx.font = 'bold 34px "Kanit", sans-serif';
    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    bCtx.fillText('VICTORY', 128, 128);
    const badgeTex = new THREE.CanvasTexture(badgeCanvas);
    badgeTex.colorSpace = THREE.SRGBColorSpace;
    const matVictoryCap = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: badgeTex,
      roughness: 0.34,
      metalness: 0.25,
    });

    // Top magnet plate "TRUNK 875" texture
    const magCanvas = document.createElement('canvas');
    magCanvas.width = 256;
    magCanvas.height = 256;
    const mCtx = magCanvas.getContext('2d')!;
    mCtx.fillStyle = '#15181e';
    mCtx.fillRect(0, 0, 256, 256);
    mCtx.strokeStyle = '#334155';
    mCtx.lineWidth = 6;
    mCtx.beginPath();
    mCtx.arc(128, 128, 108, 0, Math.PI * 2);
    mCtx.stroke();
    mCtx.fillStyle = '#e5a93c';
    mCtx.font = 'bold 26px "Kanit", sans-serif';
    mCtx.textAlign = 'center';
    mCtx.fillText('TRUNK 875', 128, 206);
    const magTex = new THREE.CanvasTexture(magCanvas);
    magTex.colorSpace = THREE.SRGBColorSpace;
    const matMagTop = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: magTex,
      roughness: 0.36,
      metalness: 0.5,
    });

    // 1. Bolted outer mounting flange (bottom base when magnet-up, front bezel when cone-out)
    const flange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.225, 0.225, 0.024, 24),
      this.matBrushedMetal,
    );
    flange.position.y = 0.012;
    driver.add(flange);

    const innerLip = new THREE.Mesh(
      new THREE.RingGeometry(0.186, 0.224, 24),
      matFerrite,
    );
    innerLip.rotation.x = Math.PI / 2;
    innerLip.position.y = -0.001;
    driver.add(innerLip);

    // 8 chrome mounting bolts around flange perimeter
    const boltGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.03, 6);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const bolt = new THREE.Mesh(boltGeo, this.matChrome);
      bolt.position.set(Math.cos(ang) * 0.207, 0.012, Math.sin(ang) * 0.207);
      driver.add(bolt);
    }

    // 2. Tall contoured half-roll foam surround via LatheGeometry (strictly ZERO TorusGeometry)
    const surroundPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      const r = 0.152 + u * 0.044;
      const y = -0.002 - Math.sin(u * Math.PI) * 0.026;
      surroundPts.push(new THREE.Vector2(r, y));
    }
    const surroundGeo = new THREE.LatheGeometry(surroundPts, 24);
    const surroundMesh = new THREE.Mesh(surroundGeo, matSurround);
    driver.add(surroundMesh);

    // 3. Recessed woven carbon cone + VICTORY dustcap
    const coneWall = new THREE.Mesh(
      new THREE.CylinderGeometry(0.154, 0.072, 0.068, 24, 1, true),
      this.matConePaper,
    );
    coneWall.position.y = 0.032;
    driver.add(coneWall);

    const dustCap = new THREE.Mesh(new THREE.CircleGeometry(0.088, 20), matVictoryCap);
    dustCap.rotation.x = Math.PI / 2;
    dustCap.position.y = 0.056;
    driver.add(dustCap);

    // 4. Cast yellow 8-spoke aluminum basket + spider neck
    const basketLowerRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.202, 0.214, 0.02, 24, 1, true),
      matYellowCast,
    );
    basketLowerRing.position.y = 0.034;
    driver.add(basketLowerRing);

    const basketUpperRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.142, 0.156, 0.024, 24),
      matYellowCast,
    );
    basketUpperRing.position.y = 0.132;
    driver.add(basketUpperRing);

    const spokeGeo = new THREE.BoxGeometry(0.032, 0.106, 0.024);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const spoke = new THREE.Mesh(spokeGeo, matYellowCast);
      spoke.position.set(Math.cos(ang) * 0.168, 0.082, Math.sin(ang) * 0.168);
      spoke.rotation.y = -ang;
      spoke.rotation.z = 0.34;
      driver.add(spoke);
    }

    // Twin chrome push terminals on basket collar
    const termGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.034, 8);
    for (const s of [-1, 1]) {
      const term = new THREE.Mesh(termGeo, this.matChrome);
      term.position.set(s * 0.152, 0.138, 0);
      driver.add(term);
    }

    // 5. Massive Double-Stacked Black Ferrite Magnet Motor + Vented TRUNK 875 Top Plate
    const motorMagnet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.162, 0.164, 0.096, 24),
      matFerrite,
    );
    motorMagnet.position.y = 0.19;
    driver.add(motorMagnet);

    const motorTopPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.152, 0.16, 0.014, 24),
      matMagTop,
    );
    motorTopPlate.position.y = 0.244;
    driver.add(motorTopPlate);

    const poleVent = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.016, 14),
      this.matDarkInterior,
    );
    poleVent.position.y = 0.245;
    driver.add(poleVent);

    if (mode === 'front') {
      // Tilted backward slightly on a low display cradle so the carbon cone & VICTORY badge face the viewer
      const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.18), this.matDarkInterior);
      cradle.position.set(0, 0.0175, 0);
      holder.add(cradle);

      driver.rotation.x = -Math.PI * 0.56;
      driver.position.set(0, 0.228, 0.04);
      holder.add(driver);
    } else {
      holder.add(driver);
    }

    return holder;
  }

  // 27. Modular Steel Truss Block (โครงเหล็กทรัสต์ชุบซิงค์ ยืด X/Y/Z ได้อิสระ)
  private buildBlockSteelTruss(root: THREE.Group, w: number, h: number, d: number): void {
    const hw = w * 0.5 - 0.032;
    const hd = d * 0.5 - 0.032;
    const minY = 0.032;
    const maxY = h - 0.032;
    const rMain = 0.028;
    const rBrace = 0.014;

    const addStrut = (p1: THREE.Vector3, p2: THREE.Vector3, radius: number, mat: THREE.Material) => {
      const dir = new THREE.Vector3().subVectors(p2, p1);
      const len = dir.length();
      if (len < 0.02) return;
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);
      mesh.position.copy(p1).lerp(p2, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      root.add(mesh);
    };

    const corners: THREE.Vector3[] = [];
    for (const sy of [minY, maxY]) {
      for (const sx of [-hw, hw]) {
        for (const sz of [-hd, hd]) {
          const p = new THREE.Vector3(sx, sy, sz);
          corners.push(p);
          const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.085), this.matChrome);
          gusset.position.copy(p);
          root.add(gusset);
        }
      }
    }

    // 4 vertical chords
    for (const sx of [-hw, hw]) {
      for (const sz of [-hd, hd]) {
        addStrut(new THREE.Vector3(sx, minY, sz), new THREE.Vector3(sx, maxY, sz), rMain, this.matGalvTruss);
      }
    }
    // Top & bottom X/Z chords + diagonal X-braces
    for (const sy of [minY, maxY]) {
      addStrut(new THREE.Vector3(-hw, sy, -hd), new THREE.Vector3(hw, sy, -hd), rMain, this.matGalvTruss);
      addStrut(new THREE.Vector3(-hw, sy, hd), new THREE.Vector3(hw, sy, hd), rMain, this.matGalvTruss);
      addStrut(new THREE.Vector3(-hw, sy, -hd), new THREE.Vector3(-hw, sy, hd), rMain, this.matGalvTruss);
      addStrut(new THREE.Vector3(hw, sy, -hd), new THREE.Vector3(hw, sy, hd), rMain, this.matGalvTruss);
      addStrut(new THREE.Vector3(-hw, sy, -hd), new THREE.Vector3(hw, sy, hd), rBrace, this.matChrome);
    }
    // 4 side diagonal X-braces
    addStrut(new THREE.Vector3(-hw, minY, hd), new THREE.Vector3(hw, maxY, hd), rBrace, this.matChrome);
    addStrut(new THREE.Vector3(hw, minY, hd), new THREE.Vector3(-hw, maxY, hd), rBrace, this.matChrome);
    addStrut(new THREE.Vector3(-hw, minY, -hd), new THREE.Vector3(hw, maxY, -hd), rBrace, this.matChrome);
    addStrut(new THREE.Vector3(hw, minY, -hd), new THREE.Vector3(-hw, maxY, -hd), rBrace, this.matChrome);
    addStrut(new THREE.Vector3(-hw, minY, -hd), new THREE.Vector3(-hw, maxY, hd), rBrace, this.matChrome);
    addStrut(new THREE.Vector3(hw, minY, -hd), new THREE.Vector3(hw, maxY, hd), rBrace, this.matChrome);
  }

  // 27B. Thai Construction Steel Scaffolding Frame (นั่งร้านเหล็กมาตรฐาน — l_1443633326_cd5f6169.png)
  private buildBlockScaffolding(root: THREE.Group, w: number, h: number, d: number): void {
    const hw = w * 0.5 - 0.032;
    const hd = d * 0.5 - 0.032;
    const minY = 0.025;
    const maxY = h - 0.04;
    const rLeg = 0.025;
    const rLadder = 0.015;
    const rCross = 0.013;

    const addTube = (p1: THREE.Vector3, p2: THREE.Vector3, radius: number, mat: THREE.Material) => {
      const dir = new THREE.Vector3().subVectors(p2, p1);
      const len = dir.length();
      if (len < 0.02) return;
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 10), mat);
      mesh.position.copy(p1).lerp(p2, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      root.add(mesh);
    };

    // Left & Right navy-blue end H-frames + galvanized steel top stacking spigots ("เดือยต่อชั้น")
    for (const sx of [-hw, hw]) {
      for (const sz of [-hd, hd]) {
        // Vertical corner leg
        addTube(new THREE.Vector3(sx, 0, sz), new THREE.Vector3(sx, maxY, sz), rLeg, this.matScaffoldNavy);
        // Base pad foot
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.08), this.matDarkInterior);
        pad.position.set(sx, 0.01, sz);
        root.add(pad);
        // Silver steel top spigot pin protruding slightly upward
        const spigot = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.11, 10), this.matChrome);
        spigot.position.set(sx, h - 0.015, sz);
        root.add(spigot);
      }

      // Top & sub-top horizontal cross-frame rails on each end
      addTube(new THREE.Vector3(sx, maxY, -hd), new THREE.Vector3(sx, maxY, hd), rLeg, this.matScaffoldNavy);
      addTube(
        new THREE.Vector3(sx, maxY - h * 0.11, -hd),
        new THREE.Vector3(sx, maxY - h * 0.11, hd),
        rLadder,
        this.matScaffoldNavy,
      );

      // Distinctive U-loop side climbing ladders on both legs of the end frame (matching l_1443633326.png)
      const ladderBotY = h * 0.24;
      for (const sideZ of [-1, 1]) {
        const zOuter = sideZ * hd;
        const zInner = sideZ * (hd * 0.52);
        addTube(
          new THREE.Vector3(sx, ladderBotY, zInner),
          new THREE.Vector3(sx, maxY, zInner),
          rLadder,
          this.matScaffoldNavy,
        );
        addTube(
          new THREE.Vector3(sx, ladderBotY, zOuter),
          new THREE.Vector3(sx, ladderBotY, zInner),
          rLadder,
          this.matScaffoldNavy,
        );
        for (const frac of [0.39, 0.56, 0.73]) {
          const ry = h * frac;
          addTube(
            new THREE.Vector3(sx, ry, zOuter),
            new THREE.Vector3(sx, ry, zInner),
            rLadder * 0.85,
            this.matScaffoldNavy,
          );
        }
      }
    }

    // Front & Back galvanized silver X cross-braces ("กากบาท") with center pivot pins
    for (const sz of [-hd, hd]) {
      const zOff = sz > 0 ? sz + 0.012 : sz - 0.012;
      addTube(
        new THREE.Vector3(-hw, minY + h * 0.06, zOff),
        new THREE.Vector3(hw, maxY - h * 0.06, zOff),
        rCross,
        this.matGalvTruss,
      );
      addTube(
        new THREE.Vector3(hw, minY + h * 0.06, zOff),
        new THREE.Vector3(-hw, maxY - h * 0.06, zOff),
        rCross,
        this.matGalvTruss,
      );
      const pivotBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.036, 10), this.matChrome);
      pivotBolt.rotation.x = Math.PI / 2;
      pivotBolt.position.set(0, h * 0.5, zOff);
      root.add(pivotBolt);
    }

    // Top horizontal ledger rails & deck crossbars (allows clean speaker placement on top)
    for (const sz of [-hd, hd]) {
      addTube(new THREE.Vector3(-hw, maxY, sz), new THREE.Vector3(hw, maxY, sz), rLeg * 0.9, this.matScaffoldNavy);
    }
    for (const tx of [-hw * 0.38, hw * 0.38]) {
      addTube(new THREE.Vector3(tx, maxY, -hd), new THREE.Vector3(tx, maxY, hd), rLadder, this.matScaffoldNavy);
    }
  }

  // 28. Aluminum Diamond Plate Deck Block (แผ่นพื้นตีนเป็ดอลูมิเนียมกันลื่น)
  private buildBlockDiamondPlateDeck(root: THREE.Group, w: number, h: number, d: number): void {
    const baseRim = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.72, d), this.matBrushedMetal);
    baseRim.position.set(0, h * 0.36, 0);
    root.add(baseRim);

    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, h * 0.28, d * 0.98), this.matChrome);
    topPlate.position.set(0, h * 0.86, 0);
    root.add(topPlate);

    // Corner bumper brackets + raised tread ribs
    const cornerGeo = new THREE.BoxGeometry(0.12, h, 0.12);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const corner = new THREE.Mesh(cornerGeo, this.matGoldAccent);
        corner.position.set(sx * (w * 0.5 - 0.055), h * 0.5, sz * (d * 0.5 - 0.055));
        root.add(corner);
      }
    }
    const treadGeo = new THREE.BoxGeometry(w * 0.82, 0.014, 0.045);
    for (let i = -2; i <= 2; i++) {
      const tread = new THREE.Mesh(treadGeo, this.matGalvTruss);
      tread.position.set(0, h + 0.004, i * (d * 0.16));
      root.add(tread);
    }
  }

  // 29. Heavy Speaker Riser Block (แท่นรองตู้ลำโพงพ่นระเบิดขอบอลูมิเนียม)
  private buildBlockStageRiser(root: THREE.Group, w: number, h: number, d: number): void {
    const core = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, h * 0.9, d * 0.96), this.matBlackDuratex);
    core.position.set(0, h * 0.45, 0);
    root.add(core);

    const topDeck = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.1, d), this.matBrushedMetal);
    topDeck.position.set(0, h * 0.95, 0);
    root.add(topDeck);

    // Chrome aluminum edge extrusions + recessed side handles
    const railGeo = new THREE.BoxGeometry(w + 0.015, 0.045, 0.045);
    for (const sz of [-1, 1]) {
      for (const py of [0.028, h - 0.025]) {
        const rail = new THREE.Mesh(railGeo, this.matChrome);
        rail.position.set(0, py, sz * (d * 0.485));
        root.add(rail);
      }
    }
    const sideRailGeo = new THREE.BoxGeometry(0.045, 0.045, d + 0.015);
    for (const sx of [-1, 1]) {
      for (const py of [0.028, h - 0.025]) {
        const rail = new THREE.Mesh(sideRailGeo, this.matChrome);
        rail.position.set(sx * (w * 0.485), py, 0);
        root.add(rail);
      }
    }
    // Amber caution stripe across front edge
    const badge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.46, 0.06, 0.02), this.matGoldAccent);
    badge.position.set(0, h * 0.5, d * 0.485);
    root.add(badge);
  }

  // 30. Acrylic Neon Light Frame Block (กรอบป้ายไฟอะคริลิกนีออนแต่งรถแห่)
  private buildBlockAcrylicNeonFrame(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
  ): void {
    const backPlate = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * 0.55), this.matDarkInterior);
    backPlate.position.set(0, h * 0.5, 0);
    root.add(backPlate);

    const neonCols = [0xec4899, 0x00f5d4, 0xfacc15];
    neonCols.forEach((col, idx) => {
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.85,
        roughness: 0.16,
        toneMapped: false,
      });
      ledMaterials.push(mat);
      const shrink = 1 - idx * 0.18;
      const barTop = new THREE.Mesh(new THREE.BoxGeometry(w * shrink, 0.045, d * 0.35), mat);
      barTop.position.set(0, h * (0.5 + 0.44 * shrink), d * 0.25);
      const barBot = new THREE.Mesh(new THREE.BoxGeometry(w * shrink, 0.045, d * 0.35), mat);
      barBot.position.set(0, h * (0.5 - 0.44 * shrink), d * 0.25);
      const barL = new THREE.Mesh(new THREE.BoxGeometry(0.045, h * 0.88 * shrink, d * 0.35), mat);
      barL.position.set(-w * 0.48 * shrink, h * 0.5, d * 0.25);
      const barR = new THREE.Mesh(new THREE.BoxGeometry(0.045, h * 0.88 * shrink, d * 0.35), mat);
      barR.position.set(w * 0.48 * shrink, h * 0.5, d * 0.25);
      root.add(barTop, barBot, barL, barR);
    });

    const acrylicCore = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.55, h * 0.45, d * 0.28),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.72,
        roughness: 0.12,
      }),
    );
    acrylicCore.position.set(0, h * 0.5, d * 0.2);
    root.add(acrylicCore);
  }

  // 31. RGB LED Scrolling Marquee Sign (ป้ายตัวอักษรไฟวิ่ง LED สีรุ้งขอบกระพริบ)
  private buildLedMarqueeSign(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);
    const footH = 0.04;
    const bodyH = h - footH;
    const bodyCenterY = footH + bodyH * 0.5;

    // 1. Rubber support feet so cabinet sits cleanly on floor/table/stage
    for (const sx of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, footH, d * 0.92), this.matBlackDuratex);
      foot.position.set(sx * (w * 0.43), footH * 0.5, 0);
      root.add(foot);
    }

    // 2. Main matte black aluminum cabinet box + ribbed side end-caps (matches IMG_0833.jpeg)
    const blackAlum = new THREE.MeshStandardMaterial({
      color: 0x161920,
      roughness: 0.4,
      metalness: 0.65,
    });
    const cabinetBack = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, d * 0.78), blackAlum);
    cabinetBack.position.set(0, bodyCenterY, -d * 0.08);
    root.add(cabinetBack);

    const frameT = 0.048;
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(w, frameT, d * 0.96), blackAlum);
    topRail.position.set(0, footH + bodyH - frameT * 0.5, 0);
    root.add(topRail);

    // Signature bright silver/aluminum bottom bezel trim (IMG_0833.jpeg)
    const silverBottomRail = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.04, 0.062, d * 0.98),
      this.matChrome,
    );
    silverBottomRail.position.set(0, footH + 0.031, 0.005);
    root.add(silverBottomRail);

    // Side extruded aluminum end-caps
    for (const sx of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(frameT * 1.15, bodyH + 0.01, d * 1.02), blackAlum);
      cap.position.set(sx * (w * 0.5 - frameT * 0.55), bodyCenterY, 0);
      root.add(cap);
    }

    // 3. Dynamic Dot-Matrix LED CanvasTexture on the front display face
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;

    const ledSignMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: isGhost ? 0.85 : 1.65,
      roughness: 0.25,
      metalness: 0.05,
      toneMapped: false,
    });

    const faceW = w - frameT * 2.2;
    const faceH = bodyH - frameT - 0.064;
    const faceMesh = new THREE.Mesh(new THREE.PlaneGeometry(faceW, faceH), ledSignMat);
    faceMesh.position.set(0, footH + 0.062 + faceH * 0.5, d * 0.34);
    faceMesh.userData.noShadow = true;
    root.add(faceMesh);

    // Rear power box + ventilation louvers
    const rearPowerBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.04), this.matDarkInterior);
    rearPowerBox.position.set(-w * 0.28, bodyCenterY, -d * 0.48);
    root.add(rearPowerBox);

    let pointLight: THREE.PointLight | undefined;
    if (!isGhost) {
      pointLight = new THREE.PointLight(0x22c55e, 1.45, 5.5, 2.0);
      pointLight.position.set(0, bodyCenterY, d * 0.9);
      root.add(pointLight);
    }

    const rig: AnimatedLightRig = {
      type: 'led_marquee_sign',
      pointLight,
      lensMats: [],
      ledSignCanvas: canvas,
      ledSignTexture: tex,
      ledSignMat,
      ledSignText: DEFAULT_LED_SIGN_TEXT,
      ledSignMode: DEFAULT_LED_SIGN_MODE,
      phaseOffset,
    };
    this.redrawLedMarqueeTexture(rig, 0);
    return rig;
  }

  // 32. Animated Standalone RAHAM Speaker Drivers (35 models: 12"/15"/18"/21" woofers + Kingkong tweeter)
  private buildRahamDriverDecoration(
    root: THREE.Group,
    catalogId: string,
    instanceId: string,
    w: number,
    h: number,
    d: number,
    cones: THREE.Object3D[],
  ): AnimatedLightRig {
    const spec = RAHAM_DRIVER_SPECS[catalogId] ?? RAHAM_DRIVER_SPECS.deco_driver_18_roar_280;
    const phaseOffset = this.hashInstancePhase(instanceId);
    const R = Math.min(w, h) * 0.47;
    const accentCss = `#${spec.stickerAccentHex.toString(16).padStart(6, '0')}`;

    // Low-profile steel display cradle stand at y = 0 so the driver sits solidly upright & tilted slightly upward
    const cradleMat = this.matBlackDuratex;
    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(R * 1.38, 0.024, d * 0.88), cradleMat);
    basePlate.position.set(0, 0.012, 0);
    root.add(basePlate);
    for (const sx of [-1, 1]) {
      const chock = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.072, d * 0.72), this.matBrushedMetal);
      chock.position.set(sx * R * 0.52, 0.048, 0);
      root.add(chock);
    }
    const rearBrace = new THREE.Mesh(new THREE.BoxGeometry(R * 0.46, R * 0.42, 0.032), this.matBrushedMetal);
    rearBrace.position.set(0, R * 0.24, -d * 0.22);
    rearBrace.rotation.x = 0.24;
    root.add(rearBrace);

    // Showcase driver assembly oriented along +Z (cone toward +Z, magnet motor toward -Z), tilted gently upward
    const showcase = new THREE.Group();
    showcase.position.set(0, h * 0.53, 0.02);
    showcase.rotation.x = -0.18;
    root.add(showcase);

    const basketMat = new THREE.MeshStandardMaterial({
      color: spec.basketColorHex,
      roughness: 0.34,
      metalness: 0.48,
    });
    const ferriteMat = new THREE.MeshStandardMaterial({
      color: 0x161920,
      roughness: 0.58,
      metalness: 0.24,
    });
    const surroundMat = new THREE.MeshStandardMaterial({
      color: 0x111318,
      roughness: 0.44,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });

    // Open annular bolted mounting flange facing +Z (leaves central 0..0.81R cone aperture completely open)
    const flangeDepth = 0.024;
    const flangePts = [
      new THREE.Vector2(R * 0.81, -flangeDepth * 0.5),
      new THREE.Vector2(R, -flangeDepth * 0.5),
      new THREE.Vector2(R, flangeDepth * 0.5),
      new THREE.Vector2(R * 0.81, flangeDepth * 0.5),
      new THREE.Vector2(R * 0.81, -flangeDepth * 0.5),
    ];
    const flangeGeo = new THREE.LatheGeometry(flangePts, 28);
    flangeGeo.rotateX(Math.PI / 2);
    const outerFlange = new THREE.Mesh(flangeGeo, basketMat);
    outerFlange.position.z = R * 0.08;
    showcase.add(outerFlange);

    const darkBezelRing = new THREE.Mesh(
      new THREE.RingGeometry(R * 0.81, R * 0.96, 28),
      ferriteMat,
    );
    darkBezelRing.position.z = R * 0.08 + flangeDepth * 0.5 + 0.002;
    showcase.add(darkBezelRing);

    const boltGeo = new THREE.CylinderGeometry(R * 0.032, R * 0.032, flangeDepth + 0.008, 6);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const bolt = new THREE.Mesh(boltGeo, this.matChrome);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(Math.cos(ang) * R * 0.91, Math.sin(ang) * R * 0.91, R * 0.08 + 0.003);
      showcase.add(bolt);
    }

    // Procedural cone texture (woven carbon vs ribbed heavy paper) + center RAHAM dustcap badge
    const coneCanvas = document.createElement('canvas');
    coneCanvas.width = 256;
    coneCanvas.height = 256;
    const cCtx = coneCanvas.getContext('2d')!;
    cCtx.fillStyle = spec.carbonCone ? '#181c24' : '#1b1e25';
    cCtx.fillRect(0, 0, 256, 256);
    if (spec.carbonCone) {
      for (let y = 0; y < 256; y += 8) {
        for (let x = 0; x < 256; x += 8) {
          cCtx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#272c38' : '#14171d';
          cCtx.fillRect(x, y, 4, 4);
        }
      }
    } else {
      cCtx.strokeStyle = '#262b36';
      cCtx.lineWidth = 3;
      for (let r = 24; r < 124; r += 10) {
        cCtx.beginPath();
        cCtx.arc(128, 128, r, 0, Math.PI * 2);
        cCtx.stroke();
      }
    }
    const coneTex = new THREE.CanvasTexture(coneCanvas);
    coneTex.colorSpace = THREE.SRGBColorSpace;
    const coneMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: coneTex,
      roughness: spec.carbonCone ? 0.36 : 0.72,
      metalness: spec.carbonCone ? 0.25 : 0.1,
      side: THREE.DoubleSide,
    });

    // Dustcap / Back magnet spec decal texture
    const badgeCanvas = document.createElement('canvas');
    badgeCanvas.width = 256;
    badgeCanvas.height = 256;
    const bCtx = badgeCanvas.getContext('2d')!;
    bCtx.fillStyle = '#0f131a';
    bCtx.fillRect(0, 0, 256, 256);
    bCtx.strokeStyle = accentCss;
    bCtx.lineWidth = 10;
    bCtx.beginPath();
    bCtx.arc(128, 128, 108, 0, Math.PI * 2);
    bCtx.stroke();
    bCtx.fillStyle = '#ef4444';
    bCtx.font = '900 42px "Kanit", sans-serif';
    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    bCtx.fillText('RAHAM', 128, 102);
    bCtx.fillStyle = '#f8fafc';
    bCtx.font = 'bold 22px "Kanit", sans-serif';
    bCtx.fillText(spec.modelLabel, 128, 146);
    bCtx.fillStyle = accentCss;
    bCtx.font = 'bold 16px "Kanit", sans-serif';
    bCtx.fillText(spec.specLabel, 128, 182);
    const badgeTex = new THREE.CanvasTexture(badgeCanvas);
    badgeTex.colorSpace = THREE.SRGBColorSpace;
    const badgeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: badgeTex,
      roughness: 0.3,
      metalness: 0.35,
    });

    // Animated inner cone group (moves along +Z on sub/mid/high audio energy)
    const coneGroup = new THREE.Group();
    coneGroup.position.set(0, 0, R * 0.08 + flangeDepth * 0.45);
    showcase.add(coneGroup);
    cones.push(coneGroup);

    if (spec.driverType === 'tweeter') {
      // Machined aluminum radial horn mouth + shiny chrome bullet phase plug
      const hornPts: THREE.Vector2[] = [
        new THREE.Vector2(R * 0.22, -R * 0.24),
        new THREE.Vector2(R * 0.42, -R * 0.14),
        new THREE.Vector2(R * 0.72, -R * 0.03),
        new THREE.Vector2(R * 0.84, 0.008),
      ];
      const hornGeo = new THREE.LatheGeometry(hornPts, 24);
      hornGeo.rotateX(Math.PI / 2);
      const hornMesh = new THREE.Mesh(hornGeo, this.matChrome);
      coneGroup.add(hornMesh);

      const bullet = new THREE.Mesh(
        new THREE.SphereGeometry(R * 0.24, 18, 14),
        this.matChrome,
      );
      bullet.scale.set(1, 1, 1.65);
      bullet.position.z = -R * 0.04;
      coneGroup.add(bullet);
    } else {
      // Half-roll contoured foam surround (LatheGeometry, zero TorusGeometry)
      const surroundPts: THREE.Vector2[] = [];
      for (let i = 0; i <= 8; i++) {
        const u = i / 8;
        const r = R * (0.68 + u * 0.16);
        const y = Math.sin(u * Math.PI) * R * 0.085;
        surroundPts.push(new THREE.Vector2(r, y));
      }
      const surroundGeo = new THREE.LatheGeometry(surroundPts, 28);
      surroundGeo.rotateX(Math.PI / 2);
      const surroundMesh = new THREE.Mesh(surroundGeo, surroundMat);
      coneGroup.add(surroundMesh);

      // Conical recessed woofer diaphragm
      const coneDepth = R * 0.36;
      const coneWall = new THREE.Mesh(
        new THREE.CylinderGeometry(R * 0.69, R * 0.28, coneDepth, 28, 1, true),
        coneMat,
      );
      coneWall.rotation.x = Math.PI / 2;
      coneWall.position.z = -coneDepth * 0.5;
      coneGroup.add(coneWall);

      // Center dustcap dome + sharp front RAHAM badge decal
      const dustCap = new THREE.Mesh(new THREE.SphereGeometry(R * 0.31, 20, 14), ferriteMat);
      dustCap.scale.set(1, 1, 0.34);
      dustCap.position.z = -coneDepth * 0.72;
      coneGroup.add(dustCap);

      const frontBadge = new THREE.Mesh(new THREE.CircleGeometry(R * 0.25, 24), badgeMat);
      frontBadge.position.z = -coneDepth * 0.72 + R * 0.31 * 0.34 + 0.003;
      coneGroup.add(frontBadge);

      // Inner corrugated spider collar visible behind basket spokes
      const spiderCollar = new THREE.Mesh(
        new THREE.RingGeometry(R * 0.24, R * 0.48, 20),
        this.matGoldAccent,
      );
      spiderCollar.position.z = -coneDepth - 0.02;
      coneGroup.add(spiderCollar);
    }

    // Cast 8-spoke aluminum basket + spider shoulder connecting flange to motor magnet
    const spiderPlateauZ = -R * 0.44;
    const spiderPlateau = new THREE.Mesh(
      new THREE.CylinderGeometry(R * 0.42, R * 0.50, 0.028, 24),
      basketMat,
    );
    spiderPlateau.rotation.x = Math.PI / 2;
    spiderPlateau.position.z = spiderPlateauZ;
    showcase.add(spiderPlateau);

    const spokeLen = Math.hypot(R * 0.44, R * 0.48);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      if (spec.slottedSpokes) {
        for (const sideOff of [-R * 0.036, R * 0.036]) {
          const rib = new THREE.Mesh(
            new THREE.BoxGeometry(R * 0.032, R * 0.055, spokeLen),
            basketMat,
          );
          const midR = R * 0.64;
          rib.position.set(
            Math.cos(ang) * midR - Math.sin(ang) * sideOff,
            Math.sin(ang) * midR + Math.cos(ang) * sideOff,
            spiderPlateauZ * 0.44,
          );
          rib.lookAt(
            Math.cos(ang) * R * 0.38 - Math.sin(ang) * sideOff,
            Math.sin(ang) * R * 0.38 + Math.cos(ang) * sideOff,
            spiderPlateauZ,
          );
          showcase.add(rib);
        }
      } else {
        const spoke = new THREE.Mesh(
          new THREE.BoxGeometry(R * 0.11, R * 0.065, spokeLen),
          basketMat,
        );
        const midR = R * 0.64;
        spoke.position.set(Math.cos(ang) * midR, Math.sin(ang) * midR, spiderPlateauZ * 0.44);
        spoke.lookAt(Math.cos(ang) * R * 0.38, Math.sin(ang) * R * 0.38, spiderPlateauZ);
        showcase.add(spoke);
      }
    }

    // Twin spring push terminals on side of basket plateau
    for (const s of [-1, 1]) {
      const term = new THREE.Mesh(
        new THREE.CylinderGeometry(R * 0.042, R * 0.042, R * 0.11, 10),
        s > 0 ? this.matTamumiRed : this.matChrome,
      );
      term.position.set(R * 0.45, s * R * 0.11, spiderPlateauZ + 0.02);
      term.rotation.z = Math.PI / 2;
      showcase.add(term);
    }

    // Rear Motor Assembly (Neodymium ventilated billet cup OR 1/2/3 stacked ferrite rings)
    const magR = R * 0.56 * spec.magnetScale;
    let backZ = spiderPlateauZ - 0.015;
    if (spec.neodymium) {
      const neoCup = new THREE.Mesh(
        new THREE.CylinderGeometry(magR * 0.92, magR, R * 0.32, 24),
        this.matChrome,
      );
      neoCup.rotation.x = Math.PI / 2;
      neoCup.position.z = backZ - R * 0.16;
      showcase.add(neoCup);
      backZ -= R * 0.32;
    } else {
      const frontPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(magR * 0.96, magR * 0.98, R * 0.055, 24),
        this.matChrome,
      );
      frontPlate.rotation.x = Math.PI / 2;
      frontPlate.position.z = backZ - R * 0.028;
      showcase.add(frontPlate);
      backZ -= R * 0.055;

      const singleThick = R * (spec.magnetLayers === 1 ? 0.17 : 0.125);
      for (let layer = 0; layer < spec.magnetLayers; layer++) {
        const mag = new THREE.Mesh(
          new THREE.CylinderGeometry(magR, magR, singleThick, 24),
          ferriteMat,
        );
        mag.rotation.x = Math.PI / 2;
        mag.position.z = backZ - singleThick * 0.5;
        showcase.add(mag);
        backZ -= singleThick;

        if (layer < spec.magnetLayers - 1) {
          const spacer = new THREE.Mesh(
            new THREE.CylinderGeometry(magR * 0.98, magR * 0.98, R * 0.022, 24),
            this.matChrome,
          );
          spacer.rotation.x = Math.PI / 2;
          spacer.position.z = backZ - R * 0.011;
          showcase.add(spacer);
          backZ -= R * 0.022;
        }
      }
    }

    const backPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(magR * 0.92, magR * 0.98, R * 0.05, 24),
      this.matChrome,
    );
    backPlate.rotation.x = Math.PI / 2;
    backPlate.position.z = backZ - R * 0.025;
    showcase.add(backPlate);

    const rearSticker = new THREE.Mesh(new THREE.CircleGeometry(magR * 0.78, 20), badgeMat);
    rearSticker.rotation.y = Math.PI;
    rearSticker.position.z = backZ - R * 0.052;
    showcase.add(rearSticker);

    const poleVent = new THREE.Mesh(
      new THREE.CylinderGeometry(magR * 0.2, magR * 0.2, R * 0.06, 14),
      this.matDarkInterior,
    );
    poleVent.rotation.x = Math.PI / 2;
    poleVent.position.z = backZ - R * 0.03;
    showcase.add(poleVent);

    return {
      type: 'raham_driver',
      lensMats: [],
      driverConeGroup: coneGroup,
      driverShowcaseGroup: showcase,
      driverType: spec.driverType,
      driverInches: spec.inches,
      phaseOffset,
    };
  }

  private createShadowboxLedPanelBase(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    socketOffsetX: number,
  ): { centerY: number; faceZ: number } {
    const footH = 0.03;
    for (const sx of [-w * 0.36, w * 0.36]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, footH, d * 1.15), this.matDarkInterior);
      foot.position.set(sx, footH * 0.5, 0);
      root.add(foot);
    }

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x161920,
      roughness: 0.52,
      metalness: 0.36,
    });
    const backMat = new THREE.MeshStandardMaterial({
      color: 0x07090d,
      roughness: 0.85,
      metalness: 0.08,
    });
    const bodyH = h - footH;
    const centerY = footH + bodyH * 0.5;
    const rimT = 0.042;

    const backBoard = new THREE.Mesh(new THREE.BoxGeometry(w - rimT, bodyH - rimT, d * 0.58), backMat);
    backBoard.position.set(0, centerY, -d * 0.14);
    root.add(backBoard);

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(w, rimT, d), frameMat);
    topRail.position.set(0, footH + bodyH - rimT * 0.5, 0);
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(w, rimT, d), frameMat);
    botRail.position.set(0, footH + rimT * 0.5, 0);
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(rimT, bodyH, d), frameMat);
    leftRail.position.set(-w * 0.5 + rimT * 0.5, centerY, 0);
    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(rimT, bodyH, d), frameMat);
    rightRail.position.set(w * 0.5 - rimT * 0.5, centerY, 0);
    root.add(topRail, botRail, leftRail, rightRail);

    // Twin chrome power sockets & white/silver wires matching the real photos
    const wireMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
    for (const sx of [-0.032, 0.032]) {
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.026, 10), this.matChrome);
      sock.rotation.x = Math.PI / 2;
      sock.position.set(socketOffsetX + sx, footH + rimT + 0.045, d * 0.18);
      root.add(sock);

      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.11, 6), wireMat);
      wire.position.set(socketOffsetX + sx * 1.15, footH + 0.025, d * 0.24);
      wire.rotation.x = 0.38;
      root.add(wire);
    }

    return { centerY, faceZ: d * 0.165 };
  }

  private createInstancedLedPoints(
    root: THREE.Group,
    centerY: number,
    faceZ: number,
    points: Array<{
      x: number;
      y: number;
      nx: number;
      ny: number;
      isBorder?: boolean;
      col?: number;
      row?: number;
    }>,
    nodeRadius: number,
    stretchX = 1,
    stretchY = 1,
  ): {
    mesh: THREE.InstancedMesh;
    meta: NonNullable<AnimatedLightRig['rainbowLedMeta']>;
  } {
    const geo = new THREE.SphereGeometry(nodeRadius, 8, 6);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, points.length);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(points.length * 3), 3);
    mesh.userData.noShadow = true;

    const dummy = new THREE.Object3D();
    const initColor = new THREE.Color(0xffffff);
    const meta: NonNullable<AnimatedLightRig['rainbowLedMeta']> = [];

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      dummy.position.set(p.x, centerY + p.y, faceZ);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(stretchX, stretchY, 0.7);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, initColor);

      meta.push({
        nx: p.nx,
        ny: p.ny,
        dist: Math.hypot(p.nx, p.ny),
        angle: Math.atan2(p.ny, p.nx),
        isBorder: p.isBorder,
        col: p.col,
        row: p.row,
      });
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    root.add(mesh);
    return { mesh, meta };
  }

  // 33. Butterfly Rainbow LED Light ("ไฟผีเสื้อตามจังหวะสีรุ้ง") matching TikTok screenshot
  private buildButterflyRainbowLed(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);
    const { centerY, faceZ } = this.createShadowboxLedPanelBase(root, w, h, d, 0);

    const pts: Array<{ x: number; y: number; nx: number; ny: number; isBorder?: boolean }> = [];
    const sx = (w - 0.14) * 0.5;
    const sy = (h - 0.14) * 0.5;

    // Outer scalloped bat/butterfly wing silhouette path (normalized -1..1)
    const outlineWaypoints: Array<[number, number]> = [
      [0.0, 0.36],
      [-0.14, 0.38],
      [-0.22, 0.54],
      [-0.36, 0.42],
      [-0.56, 0.62],
      [-0.76, 0.84],
      [-0.84, 0.54],
      [-0.95, 0.18],
      [-0.94, -0.22],
      [-0.74, -0.78],
      [-0.52, -0.58],
      [-0.34, -0.68],
      [-0.16, -0.54],
      [0.0, -0.72],
      [0.16, -0.54],
      [0.34, -0.68],
      [0.52, -0.58],
      [0.74, -0.78],
      [0.94, -0.22],
      [0.95, 0.18],
      [0.84, 0.54],
      [0.76, 0.84],
      [0.56, 0.62],
      [0.36, 0.42],
      [0.22, 0.54],
      [0.14, 0.38],
    ];
    for (let i = 0; i < outlineWaypoints.length; i++) {
      const a = outlineWaypoints[i];
      const b = outlineWaypoints[(i + 1) % outlineWaypoints.length];
      for (let sub = 0; sub < 2; sub++) {
        const u = sub / 2;
        const nx = a[0] + (b[0] - a[0]) * u;
        const ny = a[1] + (b[1] - a[1]) * u;
        pts.push({ x: nx * sx, y: ny * sy, nx, ny, isBorder: true });
      }
    }

    // 6 Radiating interior rainbow fan rays (3 left, 3 right) matching the photo
    for (const side of [-1, 1]) {
      for (const deg of [-24, 0, 24]) {
        const rad = THREE.MathUtils.degToRad(deg);
        for (let k = 0; k < 7; k++) {
          const r = 0.08 + k * 0.118;
          const nx = side * Math.cos(rad) * r;
          const ny = Math.sin(rad) * r;
          pts.push({ x: nx * sx, y: ny * sy, nx, ny, isBorder: false });
        }
      }
    }

    const { mesh, meta } = this.createInstancedLedPoints(root, centerY, faceZ, pts, 0.0155);
    let pointLight: THREE.PointLight | undefined;
    if (!isGhost) {
      pointLight = new THREE.PointLight(0xff3ea5, 1.8, 7.5, 1.8);
      pointLight.position.set(0, centerY, d * 0.9);
      root.add(pointLight);
    }

    return {
      type: 'butterfly_rainbow',
      pointLight,
      lensMats: [],
      rainbowLedMesh: mesh,
      rainbowLedMeta: meta,
      phaseOffset,
    };
  }

  // 34. Horizontal Rainbow Fan LED Panel ("ไฟแนวนอนตามจังหวะสีรุ้ง") matching wide TikTok photo
  private buildHorizontalRainbowLed(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);
    const { centerY, faceZ } = this.createShadowboxLedPanelBase(root, w, h, d, -w * 0.39);

    const pts: Array<{ x: number; y: number; nx: number; ny: number; isBorder?: boolean }> = [];
    const halfW = (w - 0.16) * 0.5;
    const halfH = (h - 0.14) * 0.5;

    // Concentric center LED rings
    for (const ring of [
      { r: 0.11, count: 18, border: true },
      { r: 0.205, count: 26, border: false },
    ]) {
      for (let i = 0; i < ring.count; i++) {
        const ang = (i / ring.count) * Math.PI * 2;
        const x = Math.cos(ang) * ring.r;
        const y = Math.sin(ang) * ring.r;
        pts.push({ x, y, nx: x / halfW, ny: y / halfH, isBorder: ring.border });
      }
    }

    // 5 Left + 5 Right radiating fan spokes spanning the wide horizontal frame
    for (const side of [-1, 1]) {
      for (const deg of [-32, -16, 0, 16, 32]) {
        const rad = THREE.MathUtils.degToRad(deg);
        for (let k = 0; k < 9; k++) {
          const r = 0.25 + k * ((halfW - 0.26) / 8);
          const x = side * Math.cos(rad) * r;
          const y = Math.sin(rad) * Math.min(r * 0.62, halfH * 0.92);
          pts.push({ x, y, nx: x / halfW, ny: y / halfH, isBorder: false });
        }
      }
    }

    const { mesh, meta } = this.createInstancedLedPoints(root, centerY, faceZ, pts, 0.0145);
    let pointLight: THREE.PointLight | undefined;
    if (!isGhost) {
      pointLight = new THREE.PointLight(0x38bdf8, 2.0, 9.0, 1.8);
      pointLight.position.set(0, centerY, d * 0.9);
      root.add(pointLight);
    }

    return {
      type: 'horizontal_rainbow',
      pointLight,
      lensMats: [],
      rainbowLedMesh: mesh,
      rainbowLedMeta: meta,
      phaseOffset,
    };
  }

  // 35. Triple Starburst Rainbow LED Stage Bar ("ไฟดาวกระจายสายรุ้ง 3 หัว")
  private buildRainbowStarburstBar(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);

    for (const sx of [-w * 0.36, w * 0.36]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, d * 1.1), this.matDarkInterior);
      foot.position.set(sx, 0.015, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, h * 0.42, 8), this.matBrushedMetal);
      leg.position.set(sx, h * 0.22, 0);
      root.add(foot, leg);
    }

    const bar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.08, d * 0.55), this.matBrushedMetal);
    bar.position.set(0, h * 0.44, 0);
    root.add(bar);

    const podY = h * 0.64;
    const pts: Array<{ x: number; y: number; nx: number; ny: number; isBorder?: boolean }> = [];
    for (const cx of [-w * 0.33, 0, w * 0.33]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, d * 0.65, 20), this.matDarkInterior);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(cx, podY, 0);
      root.add(pod);

      pts.push({ x: cx, y: 0, nx: cx / (w * 0.5), ny: 0, isBorder: true });
      for (const ring of [
        { r: 0.075, n: 8, b: false },
        { r: 0.145, n: 16, b: true },
      ]) {
        for (let i = 0; i < ring.n; i++) {
          const ang = (i / ring.n) * Math.PI * 2;
          const ox = cx + Math.cos(ang) * ring.r;
          const oy = Math.sin(ang) * ring.r;
          pts.push({ x: ox, y: oy, nx: ox / (w * 0.5), ny: oy / 0.16, isBorder: ring.b });
        }
      }
    }

    const { mesh, meta } = this.createInstancedLedPoints(root, podY, d * 0.34, pts, 0.015);
    let pointLight: THREE.PointLight | undefined;
    if (!isGhost) {
      pointLight = new THREE.PointLight(0xa855f7, 2.0, 9.0, 1.7);
      pointLight.position.set(0, podY, 0.45);
      root.add(pointLight);
    }

    return {
      type: 'starburst_rainbow',
      pointLight,
      lensMats: [],
      rainbowLedMesh: mesh,
      rainbowLedMeta: meta,
      phaseOffset,
    };
  }

  // 36. Rainbow Equalizer Spectrum Matrix Wall ("แผงไฟอีควอไลเซอร์สีรุ้ง")
  private buildRainbowEqualizerWall(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);
    const { centerY, faceZ } = this.createShadowboxLedPanelBase(root, w, h, d, -w * 0.36);

    const cols = 16;
    const rows = 10;
    const usableW = w - 0.16;
    const usableH = h - 0.18;
    const pts: Array<{
      x: number;
      y: number;
      nx: number;
      ny: number;
      col: number;
      row: number;
    }> = [];

    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const nx = (c / (cols - 1)) * 2 - 1;
        const ny = (r / (rows - 1)) * 2 - 1;
        pts.push({
          x: nx * (usableW * 0.48),
          y: ny * (usableH * 0.48),
          nx,
          ny,
          col: c,
          row: r,
        });
      }
    }

    const { mesh, meta } = this.createInstancedLedPoints(root, centerY, faceZ, pts, 0.022, 1.45, 0.72);
    let pointLight: THREE.PointLight | undefined;
    if (!isGhost) {
      pointLight = new THREE.PointLight(0x22c55e, 2.1, 8.5, 1.7);
      pointLight.position.set(0, centerY, 0.55);
      root.add(pointLight);
    }

    return {
      type: 'equalizer_rainbow',
      pointLight,
      lensMats: [],
      rainbowLedMesh: mesh,
      rainbowLedMeta: meta,
      phaseOffset,
    };
  }

  // 37. Quad Rainbow Laser Scanner Truss Bar ("บาร์ไฟสแกนเนอร์สายรุ้ง 4 หัว")
  private buildRainbowLaserScanner(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);

    for (const sx of [-w * 0.42, w * 0.42]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.032, d * 0.95), this.matDarkInterior);
      foot.position.set(sx, 0.016, 0);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, h * 0.62, 10), this.matChrome);
      post.position.set(sx, h * 0.32, 0);
      root.add(foot, post);
    }

    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.07, 0.09), this.matBrushedMetal);
    crossBar.position.set(0, h * 0.62, 0);
    root.add(crossBar);

    const scannerHeads: THREE.Object3D[] = [];
    const scannerBeams: THREE.MeshBasicMaterial[] = [];
    const lensMats: THREE.MeshStandardMaterial[] = [];
    const beamGeo = new THREE.CylinderGeometry(0.035, 0.24, 2.4, 14, 1, true);
    beamGeo.translate(0, -1.2, 0);
    beamGeo.rotateX(-Math.PI / 2);

    for (let i = 0; i < 4; i++) {
      const cx = -w * 0.34 + i * (w * 0.68 / 3);
      const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.08), this.matDarkInterior);
      yoke.position.set(cx, h * 0.72, 0);
      root.add(yoke);

      const headPivot = new THREE.Group();
      headPivot.position.set(cx, h * 0.78, 0.02);
      root.add(headPivot);

      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.18, 12), this.matBlackDuratex);
      pod.rotation.x = Math.PI / 2;
      headPivot.add(pod);

      const lensMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x38bdf8,
        emissiveIntensity: 3.0,
        roughness: 0.1,
        toneMapped: false,
      });
      lensMats.push(lensMat);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.056, 14), lensMat);
      lens.position.z = 0.092;
      headPivot.add(lens);

      const beamMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: isGhost ? 0.03 : 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      scannerBeams.push(beamMat);
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.z = 0.095;
      beam.userData.noShadow = true;
      beam.raycast = () => {};
      headPivot.add(beam);

      scannerHeads.push(headPivot);
    }

    let pointLight: THREE.PointLight | undefined;
    if (!isGhost) {
      pointLight = new THREE.PointLight(0xf43f5e, 2.2, 10, 1.6);
      pointLight.position.set(0, h * 0.75, 0.65);
      root.add(pointLight);
    }

    return {
      type: 'scanner_rainbow',
      pointLight,
      lensMats,
      scannerHeads,
      scannerBeams,
      phaseOffset,
    };
  }

  /**
   * Updates all 5 rainbow beat-reactive LED lights with zero per-frame allocations.
   */
  public updateRainbowLightRig(
    lr: AnimatedLightRig,
    elapsedSec: number,
    meter: AudioMeterSnapshot,
    scratchColor: THREE.Color,
  ): void {
    if (lr.type === 'victory_rainbow_rings') {
      const beatEnergy = Math.max(meter.sub ?? 0, meter.kick ?? 0, (meter.peak ?? 0) * 0.85);
      if (lr.rainbowLedMesh && lr.rainbowLedMeta) {
        const mesh = lr.rainbowLedMesh;
        const meta = lr.rainbowLedMeta;
        for (let i = 0; i < meta.length; i++) {
          const m = meta[i];
          const hsl = computeVictoryRainbowRingColorHsl(
            m.ringIndex ?? 0,
            m.angle,
            elapsedSec,
            lr.phaseOffset,
            beatEnergy,
          );
          scratchColor.setHSL(hsl.h, hsl.s, hsl.l);
          mesh.setColorAt(i, scratchColor);
        }
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
      if (lr.pointLight) {
        const lightHue = ((elapsedSec * 0.22 + lr.phaseOffset * 0.1) % 1 + 1) % 1;
        scratchColor.setHSL(lightHue, 1.0, 0.56);
        lr.pointLight.color.copy(scratchColor);
        lr.pointLight.intensity = 1.15 + beatEnergy * 1.1;
      }
      return;
    }

    const mode = lr.type as
      | 'butterfly_rainbow'
      | 'horizontal_rainbow'
      | 'starburst_rainbow'
      | 'equalizer_rainbow'
      | 'scanner_rainbow';
    const state = computeRainbowLedState(mode, elapsedSec, lr.phaseOffset, meter);

    if (lr.rainbowLedMesh && lr.rainbowLedMeta) {
      const mesh = lr.rainbowLedMesh;
      const meta = lr.rainbowLedMeta;
      for (let i = 0; i < meta.length; i++) {
        const m = meta[i];
        if (lr.type === 'butterfly_rainbow') {
          if (m.isBorder) {
            const borderHue = ((0.92 + Math.sin(state.chasePhase * 0.8 + m.angle * 2) * 0.04) % 1 + 1) % 1;
            const l = Math.min(0.84, 0.50 + state.beatBoost * 0.30);
            scratchColor.setHSL(borderHue, 1.0, l);
          } else {
            const radialHue = ((0.14 + m.dist * 0.58 - state.chasePhase * 0.14) % 1 + 1) % 1;
            const pulse = 0.5 + 0.5 * Math.sin(state.chasePhase * 1.4 - m.dist * 5.2);
            const l = Math.min(0.88, 0.42 + pulse * 0.25 + state.beatBoost * 0.24);
            scratchColor.setHSL(radialHue, 1.0, l);
          }
        } else if (lr.type === 'horizontal_rainbow') {
          const ringWave = 0.5 + 0.5 * Math.sin(state.chasePhase * 1.5 - m.dist * 6.5);
          const hue = ((state.baseHue + m.dist * 0.68 + Math.abs(m.nx) * 0.22) % 1 + 1) % 1;
          const l = Math.min(0.88, 0.38 + ringWave * 0.24 + state.beatBoost * 0.28);
          scratchColor.setHSL(hue, 1.0, l);
        } else if (lr.type === 'starburst_rainbow') {
          const hue = ((state.baseHue + m.angle / (Math.PI * 2) + m.dist * 0.35) % 1 + 1) % 1;
          const twinkle = 0.5 + 0.5 * Math.sin(state.chasePhase * 1.7 + m.angle * 3);
          const l = Math.min(0.9, 0.42 + twinkle * 0.24 + state.beatBoost * 0.26);
          scratchColor.setHSL(hue, 1.0, l);
        } else if (lr.type === 'equalizer_rainbow') {
          const col = m.col ?? 0;
          const row = m.row ?? 0;
          const bandEnergy =
            col < 5
              ? state.bandSub * 1.05 + state.beatBoost * 0.25
              : col < 11
                ? state.bandMid * 0.95 + state.beatBoost * 0.15
                : state.bandHigh * 0.95 + state.bandMid * 0.2;
          const idleLevel = 0.28 + 0.22 * Math.sin(state.chasePhase * 0.9 + col * 0.55);
          const activeRows = Math.max(1.5, Math.min(10, (idleLevel + bandEnergy * 0.95) * 10));
          const hue = ((0.76 - (row / 9) * 0.72 + state.baseHue * 0.18) % 1 + 1) % 1;
          if (row < activeRows) {
            const l = Math.min(0.86, 0.46 + state.beatBoost * 0.28);
            scratchColor.setHSL(hue, 1.0, l);
          } else {
            scratchColor.setRGB(0.03, 0.04, 0.06);
          }
        }
        mesh.setColorAt(i, scratchColor);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    if (lr.type === 'scanner_rainbow' && lr.scannerHeads && lr.scannerBeams) {
      for (let i = 0; i < lr.scannerHeads.length; i++) {
        const head = lr.scannerHeads[i];
        const beamMat = lr.scannerBeams[i];
        const lensMat = lr.lensMats[i];
        const hue = ((state.baseHue + i * 0.22) % 1 + 1) % 1;
        scratchColor.setHSL(hue, 1.0, 0.58);
        if (lensMat) {
          lensMat.color.copy(scratchColor);
          lensMat.emissive.copy(scratchColor);
          lensMat.emissiveIntensity = 2.6 + state.beatBoost * 2.0;
        }
        if (beamMat) {
          beamMat.color.copy(scratchColor);
          beamMat.opacity = 0.13 + state.beatBoost * 0.14;
        }
        head.rotation.y = Math.sin(elapsedSec * 1.85 + i * 0.9 + lr.phaseOffset) * 0.56;
        head.rotation.x = Math.cos(elapsedSec * 1.35 + i * 1.1) * 0.22;
      }
    }

    if (lr.pointLight) {
      scratchColor.setHSL(state.baseHue, 1.0, 0.54);
      lr.pointLight.color.copy(scratchColor);
      lr.pointLight.intensity = 0.85 + state.beatBoost * 1.15;
    }
  }

  // 37b. Victory Max Onnut 30 Full Range Cabinet (matching TikTok photo + VICTORY Gorilla dustcaps + continuous rainbow rings)
  private buildVictoryMaxOnnutFullRange(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
    cones: THREE.Object3D[],
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);
    const footH = 0.022;
    const bodyH = h - footH;
    const centerY = footH + bodyH * 0.5;

    // 1. Four low matte rubber feet
    for (const sx of [-w * 0.42, w * 0.42]) {
      for (const sz of [-d * 0.34, d * 0.34]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, footH, 10), this.matDarkInterior);
        foot.position.set(sx, footH * 0.5, sz);
        root.add(foot);
      }
    }

    // 2. Outer matte black leather/duratex rounded cabinet shell
    const roundedRectShape = (rw: number, rh: number, r: number) => {
      const s = new THREE.Shape();
      const hw = rw * 0.5;
      const hh = rh * 0.5;
      s.moveTo(-hw + r, -hh);
      s.lineTo(hw - r, -hh);
      s.quadraticCurveTo(hw, -hh, hw, -hh + r);
      s.lineTo(hw, hh - r);
      s.quadraticCurveTo(hw, hh, hw - r, hh);
      s.lineTo(-hw + r, hh);
      s.quadraticCurveTo(-hw, hh, -hw, hh - r);
      s.lineTo(-hw, -hh + r);
      s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
      return s;
    };

    const shellGeo = new THREE.ExtrudeGeometry(roundedRectShape(w, bodyH, 0.045), {
      depth: d - 0.035,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 8,
    });
    shellGeo.center();
    const shell = new THREE.Mesh(shellGeo, this.matBlackDuratex);
    shell.position.set(0, centerY, -0.01);
    root.add(shell);

    // Deep recessed black baffle behind drivers
    const frontZ = d * 0.5 - 0.012;
    const baffle = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, bodyH * 0.86, 0.04), this.matDarkInterior);
    baffle.position.set(0, centerY, frontZ - 0.048);
    root.add(baffle);

    // Rear Speakon jack plate + recessed side handles
    const jackPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.016), this.matBrushedMetal);
    jackPlate.position.set(0, centerY, -d * 0.5 + 0.004);
    const speakon = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.022, 10), this.matSpeakonBlue);
    speakon.rotation.x = Math.PI / 2;
    speakon.position.set(0, centerY, -d * 0.5 - 0.004);
    root.add(jackPlate, speakon);

    // 3. Sculpted White/Silver Textured Front Bezel with 4 exact driver cutouts
    const bezelW = w * 0.945;
    const bezelH = bodyH * 0.89;
    const bezelShape = new THREE.Shape();
    const bw = bezelW * 0.5;
    const bh = bezelH * 0.5;
    const ch = 0.055; // chamfered corners like photo
    bezelShape.moveTo(-bw + ch, -bh);
    bezelShape.lineTo(bw - ch, -bh);
    bezelShape.lineTo(bw, -bh + ch);
    bezelShape.lineTo(bw, bh - ch);
    bezelShape.lineTo(bw - ch, bh);
    bezelShape.lineTo(-bw + ch, bh);
    bezelShape.lineTo(-bw, bh - ch);
    bezelShape.lineTo(-bw, -bh + ch);
    bezelShape.closePath();

    const wooferX = w * 0.295; // +/- 0.407m
    const wooferR = bodyH * 0.365; // ~0.167m radius (big woofers filling height)
    const tweetX = w * 0.083; // +/- 0.114m
    const tweetR = bodyH * 0.215; // ~0.098m octagonal radius

    // Left & Right woofer circular holes in bezel
    for (const sx of [-wooferX, wooferX]) {
      const hole = new THREE.Path();
      hole.absarc(sx, 0, wooferR, 0, Math.PI * 2, true);
      bezelShape.holes.push(hole);
    }

    // Helper for 8-sided chamfered octagon path (center tweeters)
    const makeOctagonPoints = (cx: number, cy: number, r: number): Array<[number, number]> => {
      const k = r * 0.52;
      return [
        [cx - k, cy + r],
        [cx + k, cy + r],
        [cx + r, cy + k],
        [cx + r, cy - k],
        [cx + k, cy - r],
        [cx - k, cy - r],
        [cx - r, cy - k],
        [cx - r, cy + k],
      ];
    };

    for (const tx of [-tweetX, tweetX]) {
      const pts = makeOctagonPoints(tx, 0, tweetR);
      const octHole = new THREE.Path();
      octHole.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        octHole.lineTo(pts[i][0], pts[i][1]);
      }
      octHole.closePath();
      bezelShape.holes.push(octHole);
    }

    const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
      curveSegments: 24,
    });
    const bezelMesh = new THREE.Mesh(bezelGeo, this.matVictoryWhiteBezel);
    bezelMesh.position.set(0, centerY, frontZ - 0.022);
    root.add(bezelMesh);

    // 4. Top "Max Onnut 30" Plaque & Bottom "VICTORY" Plaque recessed in center bezel
    const plaqueW = w * 0.255;
    const plaqueH = bodyH * 0.165;
    const topPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(plaqueW, plaqueH, 0.012),
      this.matVictoryMaxOnnutPlaque,
    );
    topPlaque.position.set(0, centerY + bezelH * 0.375, frontZ + 0.016);
    root.add(topPlaque);

    const bottomPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(plaqueW * 1.12, plaqueH * 1.05, 0.012),
      this.matVictoryBottomPlaque,
    );
    bottomPlaque.position.set(0, centerY - bezelH * 0.375, frontZ + 0.016);
    root.add(bottomPlaque);

    // 5. Left & Right Large Woofer Drivers with VICTORY Gorilla Dustcap Logos
    for (const sx of [-wooferX, wooferX]) {
      const driverGroup = new THREE.Group();
      driverGroup.position.set(sx, centerY, frontZ - 0.018);

      // Rubber surround ring
      const surround = new THREE.Mesh(
        new THREE.TorusGeometry(wooferR * 0.86, 0.018, 10, 28),
        this.matConeSurround,
      );
      surround.position.z = 0.01;
      driverGroup.add(surround);

      // Ribbed dark paper woofer cone
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(wooferR * 0.84, 0.068, 28, 1, true),
        this.matConePaper,
      );
      cone.rotation.x = -Math.PI / 2;
      cone.position.z = -0.014;
      driverGroup.add(cone);

      // Center dustcap dome + gold bezel ring
      const capRim = new THREE.Mesh(
        new THREE.TorusGeometry(wooferR * 0.435, 0.006, 8, 28),
        this.matGoldAccent,
      );
      capRim.position.z = 0.019;
      driverGroup.add(capRim);

      // Circular front dustcap face displaying the uploaded VICTORY Gorilla logo
      const logoDisc = new THREE.Mesh(
        new THREE.CircleGeometry(wooferR * 0.425, 28),
        this.matVictoryGorillaDustcap,
      );
      logoDisc.position.z = 0.022;
      driverGroup.add(logoDisc);

      root.add(driverGroup);
      cones.push(driverGroup);
    }

    // 6. Center-Left & Center-Right Octagonal Bullet Tweeters
    for (const tx of [-tweetX, tweetX]) {
      const twGroup = new THREE.Group();
      twGroup.position.set(tx, centerY, frontZ - 0.022);

      const twRing = new THREE.Mesh(
        new THREE.TorusGeometry(tweetR * 0.72, 0.011, 8, 20),
        this.matConeSurround,
      );
      twRing.position.z = 0.008;
      twGroup.add(twRing);

      const twCone = new THREE.Mesh(
        new THREE.ConeGeometry(tweetR * 0.72, 0.044, 20, 1, true),
        this.matConePaper,
      );
      twCone.rotation.x = -Math.PI / 2;
      twCone.position.z = -0.008;
      twGroup.add(twCone);

      const phasePlug = new THREE.Mesh(
        new THREE.SphereGeometry(tweetR * 0.24, 14, 10),
        this.matBrushedMetal,
      );
      phasePlug.scale.set(1, 1, 0.85);
      phasePlug.position.z = 0.01;
      twGroup.add(phasePlug);

      root.add(twGroup);
      cones.push(twGroup);
    }

    // 7. Perforated Black Hexagonal Honeycomb Grille covering all 4 drivers (subtle open weave so Gorilla logo pops)
    const victoryGrilleMat = this.matHexGrille.clone();
    victoryGrilleMat.transparent = true;
    victoryGrilleMat.opacity = 0.34;
    victoryGrilleMat.depthWrite = false;
    const grillePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(bezelW * 0.94, bezelH * 0.82),
      victoryGrilleMat,
    );
    grillePlane.position.set(0, centerY, frontZ + 0.007);
    grillePlane.userData.noShadow = true;
    root.add(grillePlane);

    // 8. Continuous Animated Rainbow LED Rings around BOTH outer woofers AND BOTH center octagonal tweeters
    const ledPoints: Array<{ x: number; y: number; angle: number; ringIndex: number }> = [];

    // Outer Woofer Rings (rings 0 & 1)
    const wooferRingSegs = 48;
    const wooferRingR = wooferR * 0.965;
    [-wooferX, wooferX].forEach((cx, rIdx) => {
      for (let i = 0; i < wooferRingSegs; i++) {
        const ang = (i / wooferRingSegs) * Math.PI * 2;
        ledPoints.push({
          x: cx + Math.cos(ang) * wooferRingR,
          y: Math.sin(ang) * wooferRingR,
          angle: ang,
          ringIndex: rIdx,
        });
      }
    });

    // Center Octagonal Tweeter Rings (rings 2 & 3)
    const octSubPerEdge = 4;
    [-tweetX, tweetX].forEach((cx, tIdx) => {
      const verts = makeOctagonPoints(cx, 0, tweetR * 0.955);
      for (let e = 0; e < verts.length; e++) {
        const a = verts[e];
        const b = verts[(e + 1) % verts.length];
        for (let s = 0; s < octSubPerEdge; s++) {
          const u = s / octSubPerEdge;
          const px = a[0] + (b[0] - a[0]) * u;
          const py = a[1] + (b[1] - a[1]) * u;
          ledPoints.push({
            x: px,
            y: py,
            angle: Math.atan2(py, px - cx),
            ringIndex: 2 + tIdx,
          });
        }
      }
    });

    const ledGeo = new THREE.SphereGeometry(0.0115, 7, 6);
    const ledMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
    });
    const ledMesh = new THREE.InstancedMesh(ledGeo, ledMat, ledPoints.length);
    ledMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(ledPoints.length * 3), 3);
    ledMesh.userData.noShadow = true;

    const dummy = new THREE.Object3D();
    const initColor = new THREE.Color();
    const meta: NonNullable<AnimatedLightRig['rainbowLedMeta']> = [];
    for (let i = 0; i < ledPoints.length; i++) {
      const p = ledPoints[i];
      dummy.position.set(p.x, centerY + p.y, frontZ + 0.015);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.05, 1.05, 0.72);
      dummy.updateMatrix();
      ledMesh.setMatrixAt(i, dummy.matrix);
      const hsl = computeVictoryRainbowRingColorHsl(p.ringIndex, p.angle, 0, phaseOffset, 0.2);
      initColor.setHSL(hsl.h, hsl.s, hsl.l);
      ledMesh.setColorAt(i, initColor);
      meta.push({
        nx: p.x / (w * 0.5),
        ny: p.y / (bodyH * 0.5),
        dist: Math.hypot(p.x, p.y),
        angle: p.angle,
        ringIndex: p.ringIndex,
      });
    }
    ledMesh.instanceMatrix.needsUpdate = true;
    ledMesh.instanceColor.needsUpdate = true;
    root.add(ledMesh);

    let pointLight: THREE.PointLight | undefined;
    if (!isGhost) {
      pointLight = new THREE.PointLight(0x22d3ee, 1.3, 6.2, 1.8);
      pointLight.position.set(0, centerY, frontZ + 0.35);
      root.add(pointLight);
    }

    return {
      type: 'victory_rainbow_rings',
      pointLight,
      lensMats: [],
      rainbowLedMesh: ledMesh,
      rainbowLedMeta: meta,
      phaseOffset,
    };
  }

  // 38. UGY25KS Silent Diesel Generator ("เครื่องปั่นไฟ UGY25KS") matching IMG_0870.webp
  private buildUgy25ksGenerator(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);

    const chassis = new THREE.Group();
    root.add(chassis);

    // 1. Heavy Dark Charcoal Steel Skid Base with forklift pocket rails
    const skidH = h * 0.15;
    const skidBase = new THREE.Mesh(
      new THREE.BoxGeometry(w * 1.01, skidH, d * 1.01),
      this.matGeneratorCharcoal,
    );
    skidBase.position.set(0, skidH * 0.5, 0);
    chassis.add(skidBase);

    for (const fx of [-w * 0.22, w * 0.22]) {
      const forkPocket = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.16, skidH * 0.52, d * 1.025),
        this.matDarkInterior,
      );
      forkPocket.position.set(fx, skidH * 0.45, 0);
      chassis.add(forkPocket);
    }

    // 2. Main Acoustic Enclosure Shell (Dark charcoal frame + turquoise teal side doors & fascia)
    const bodyH = h - skidH - 0.04;
    const bodyCenterY = skidH + bodyH * 0.5;
    const coreBox = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.98, bodyH, d * 0.96),
      this.matGeneratorCharcoal,
    );
    coreBox.position.set(0, bodyCenterY, 0);
    chassis.add(coreBox);

    // Teal weatherproof top canopy lid
    const roofCap = new THREE.Mesh(
      new THREE.BoxGeometry(w * 1.005, 0.055, d * 0.995),
      this.matTealGeneratorCanopy,
    );
    roofCap.position.set(0, h - 0.0275, 0);
    chassis.add(roofCap);

    // Front (+Z) & Back (-Z): upper teal UGY25KS fascia + twin recessed teal service doors + hinges + paddle latches + louver vents
    const fasciaH = bodyH * 0.22;
    const fasciaY = skidH + bodyH - fasciaH * 0.5 - 0.01;
    const doorH = bodyH * 0.72;
    const doorW = w * 0.29;
    const doorY = skidH + doorH * 0.5 + 0.015;

    for (const sideSign of [1, -1]) {
      const faceZ = sideSign * (d * 0.485);
      // UGY25KS SILENT GENERATOR + UNIV fascia banner
      const fascia = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.64, fasciaH),
        this.matGenSideFascia,
      );
      fascia.position.set(w * 0.08, fasciaY, faceZ + sideSign * 0.004);
      if (sideSign < 0) fascia.rotation.y = Math.PI;
      chassis.add(fascia);

      // Twin teal canopy service doors
      for (const dx of [-w * 0.06, w * 0.26]) {
        const door = new THREE.Mesh(
          new THREE.BoxGeometry(doorW, doorH, 0.024),
          this.matTealGeneratorCanopy,
        );
        door.position.set(dx, doorY, faceZ);
        chassis.add(door);

        // Recessed black paddle latch
        const latch = new THREE.Mesh(
          new THREE.BoxGeometry(0.082, 0.09, 0.03),
          this.matDarkInterior,
        );
        latch.position.set(dx + doorW * 0.28, doorY - 0.02, faceZ + sideSign * 0.006);
        chassis.add(latch);

        // Silver stainless hinge knuckles along door left seam
        for (const hy of [-doorH * 0.34, doorH * 0.34]) {
          const hinge = new THREE.Mesh(
            new THREE.BoxGeometry(0.026, 0.068, 0.034),
            this.matChrome,
          );
          hinge.position.set(dx - doorW * 0.48, doorY + hy, faceZ + sideSign * 0.006);
          chassis.add(hinge);
        }

        // Louvered intake vents on lower half of each door
        for (let lv = 0; lv < 4; lv++) {
          const slat = new THREE.Mesh(
            new THREE.BoxGeometry(doorW * 0.52, 0.014, 0.028),
            this.matDarkInterior,
          );
          slat.position.set(dx - doorW * 0.1, doorY - doorH * 0.28 + lv * 0.028, faceZ + sideSign * 0.004);
          chassis.add(slat);
        }
      }
    }

    // 3. Left End (-X): Control Panel Bay (upper teal recessed door + DeepSea LCD module + lower intake louvers)
    const leftX = -w * 0.495;
    const ctrlDoor = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, bodyH * 0.52, d * 0.68),
      this.matTealGeneratorCanopy,
    );
    ctrlDoor.position.set(leftX, skidH + bodyH * 0.68, 0);
    chassis.add(ctrlDoor);

    const ctrlBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, bodyH * 0.34, d * 0.42),
      this.matDarkInterior,
    );
    ctrlBezel.position.set(leftX - 0.008, skidH + bodyH * 0.69, 0.02);
    chassis.add(ctrlBezel);

    const ctrlScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(d * 0.38, bodyH * 0.29),
      this.matGenControlPanel,
    );
    ctrlScreen.rotation.y = -Math.PI / 2;
    ctrlScreen.position.set(leftX - 0.028, skidH + bodyH * 0.69, 0.02);
    chassis.add(ctrlScreen);

    for (const hz of [-d * 0.2, d * 0.2]) {
      const endVent = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, bodyH * 0.2, d * 0.16),
        this.matDarkInterior,
      );
      endVent.position.set(leftX - 0.004, skidH + bodyH * 0.18, hz);
      chassis.add(endVent);
    }

    // 4. Right End (+X): Exhaust / Radiator Side Louver Bay & Yellow Hazard Strip
    const rightX = w * 0.495;
    const rightDoor = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, bodyH * 0.42, d * 0.48),
      this.matDarkInterior,
    );
    rightDoor.position.set(rightX, skidH + bodyH * 0.58, 0);
    chassis.add(rightDoor);

    // 5. Roof Exhaust Muffler Stack ("ท่อควันดำ") + Center Lifting Hook + Fuel Cap
    const pipeX = w * 0.16;
    const pipeZ = -d * 0.08;
    const pipeBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.082, 0.06, 16),
      this.matDarkInterior,
    );
    pipeBase.position.set(pipeX, h + 0.02, pipeZ);
    const pipeStack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.048, 0.16, 16),
      this.matBlackDuratex,
    );
    pipeStack.position.set(pipeX, h + 0.11, pipeZ);
    const rainCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.056, 0.014, 16),
      this.matBrushedMetal,
    );
    rainCap.position.set(pipeX - 0.012, h + 0.195, pipeZ);
    rainCap.rotation.z = 0.24;
    chassis.add(pipeBase, pipeStack, rainCap);

    const liftEye = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.07, 0.03),
      this.matBrushedMetal,
    );
    liftEye.position.set(-w * 0.05, h + 0.035, 0);
    chassis.add(liftEye);

    // 6. Pre-allocated Black Diesel Exhaust Smoke Particle Pool anchored above the exhaust pipe
    const smokeGroup = new THREE.Group();
    smokeGroup.position.set(pipeX, h + 0.2, pipeZ);
    root.add(smokeGroup);

    const smokeParticles: NonNullable<AnimatedLightRig['exhaustSmokeParticles']> = [];
    if (!isGhost) {
      const puffGeo = new THREE.IcosahedronGeometry(0.21, 1);
      for (let i = 0; i < 26; i++) {
        const puffMat = new THREE.MeshBasicMaterial({
          color: 0x0b0d12,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const puffMesh = new THREE.Mesh(puffGeo, puffMat);
        puffMesh.visible = false;
        puffMesh.frustumCulled = false;
        puffMesh.userData.noShadow = true;
        puffMesh.raycast = () => {};
        smokeGroup.add(puffMesh);
        smokeParticles.push({
          mesh: puffMesh,
          mat: puffMat,
          active: false,
          age: 0,
          maxAge: 1.75,
          vx: 0,
          vy: 1.15,
          vz: 0,
          baseScale: 0.9,
          darkness: 0.75,
        });
      }
    }

    return {
      type: 'ugy25ks_generator',
      lensMats: [],
      generatorChassisGroup: chassis,
      exhaustSmokeGroup: smokeGroup,
      exhaustSmokeParticles: smokeParticles,
      smokeEmitAcc: 0,
      phaseOffset,
    };
  }

  /**
   * Updates UGY25KS Generator engine chassis micro-vibration & bass-driven black diesel exhaust smoke
   * with zero per-frame object allocations and substepped real-time plume advection.
   */
  public updateGeneratorExhaustSmoke(
    lr: AnimatedLightRig,
    dt: number,
    smoke: {
      intensity: number;
      spawnRatePerSec: number;
      darkness: number;
      puffScale: number;
      speedMultiplier: number;
    },
    elapsedSec: number,
  ): void {
    if (lr.generatorChassisGroup) {
      const vibAmp = 0.0018 + smoke.intensity * 0.0045;
      lr.generatorChassisGroup.position.y = Math.sin(elapsedSec * 44 + lr.phaseOffset) * vibAmp;
      lr.generatorChassisGroup.rotation.z = Math.cos(elapsedSec * 36 + lr.phaseOffset) * (vibAmp * 0.45);
    }

    const pool = lr.exhaustSmokeParticles;
    if (!pool || pool.length === 0) return;

    const spawnPuff = (initialAge: number, seedOffset: number) => {
      let slot = pool.find((p) => !p.active);
      if (!slot) {
        slot = pool.reduce((a, b) => (b.age > a.age ? b : a), pool[0]);
      }
      const jitterSeed = (elapsedSec * 19.3 + lr.phaseOffset + seedOffset * 2.17) % 6.283;
      slot.active = true;
      slot.age = initialAge;
      slot.maxAge = 1.45 + smoke.intensity * 0.95;
      slot.vx = Math.cos(jitterSeed) * (0.16 + smoke.intensity * 0.26);
      slot.vz = Math.sin(jitterSeed * 1.37) * (0.16 + smoke.intensity * 0.26);
      slot.vy = (1.1 + Math.abs(Math.sin(jitterSeed)) * 0.48) * smoke.speedMultiplier;
      slot.baseScale = smoke.puffScale;
      slot.darkness = smoke.darkness;
      const lifeT = Math.min(0.95, slot.age / slot.maxAge);
      const sootShade = Math.max(0.02, Math.min(0.4, 0.35 - slot.darkness * 0.33));
      slot.mat.color.setRGB(sootShade, sootShade, sootShade + 0.01);
      const fadeIn = Math.min(1, lifeT * 10);
      const fadeEnv = fadeIn * Math.pow(1 - lifeT, 1.1);
      slot.mat.opacity = Math.max(0.28, Math.min(0.92, fadeEnv * (0.38 + slot.darkness * 0.54)));
      slot.mesh.position.set(
        slot.vx * (0.08 + initialAge * 0.7),
        0.08 + slot.vy * initialAge * 0.9,
        slot.vz * (0.08 + initialAge * 0.7),
      );
      slot.mesh.scale.setScalar((0.68 + lifeT * 2.2) * slot.baseScale);
      slot.mesh.visible = true;
    };

    const safeDt = Math.max(0.001, Math.min(0.35, dt));
    const substeps = Math.max(1, Math.min(6, Math.ceil(safeDt / 0.045)));
    const stepDt = safeDt / substeps;

    for (let s = 0; s < substeps; s++) {
      if (smoke.spawnRatePerSec > 0.05) {
        const hasActive = pool.some((p) => p.active);
        if (!hasActive && smoke.intensity >= 0.2) {
          spawnPuff(0.52, 1.1);
          spawnPuff(0.28, 2.3);
          spawnPuff(0.08, 3.7);
          lr.smokeEmitAcc = 0.25;
        } else {
          const prevAcc = lr.smokeEmitAcc ?? 0;
          const seedAcc = prevAcc === 0 && smoke.intensity >= 0.2 ? 0.92 : prevAcc;
          lr.smokeEmitAcc = seedAcc + stepDt * smoke.spawnRatePerSec;
          while (lr.smokeEmitAcc >= 1) {
            lr.smokeEmitAcc -= 1;
            spawnPuff(0.06, s + lr.smokeEmitAcc);
          }
        }
      } else {
        lr.smokeEmitAcc = 0;
      }

      const fadeSpeedMult = smoke.intensity <= 0.01 ? (smoke.darkness <= 0.21 ? 6.5 : 2.6) : 1;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.age += stepDt * fadeSpeedMult;
        if (p.age >= p.maxAge) {
          p.active = false;
          p.mesh.visible = false;
          p.mat.opacity = 0;
          continue;
        }
        const lifeT = p.age / p.maxAge;
        p.mesh.position.x += (p.vx + Math.sin(elapsedSec * 2.2 + i) * 0.09) * stepDt;
        p.mesh.position.y += p.vy * (1 - lifeT * 0.28) * stepDt;
        p.mesh.position.z += (p.vz + Math.cos(elapsedSec * 1.9 + i) * 0.09) * stepDt;
        const expand = (0.68 + lifeT * 2.2) * p.baseScale;
        p.mesh.scale.setScalar(expand);
        p.mesh.rotation.y += stepDt * 1.1;

        // Dense charcoal-black soot when bass is heavy; soft light gray wisp when bass is mild
        const sootShade = Math.max(0.02, Math.min(0.4, 0.35 - p.darkness * 0.33));
        p.mat.color.setRGB(sootShade, sootShade, sootShade + 0.01);
        const fadeIn = Math.min(1, lifeT * 10);
        const fadeEnv = fadeIn * Math.pow(1 - lifeT, 1.1);
        p.mat.opacity = Math.max(0, Math.min(0.92, fadeEnv * (0.38 + p.darkness * 0.54)));
      }
    }
  }

  // === NEW USER-REQUESTED MODELS (5 Subwoofers, 1 Double SA Horn, Q SOUND 6500W Amp, 2 AEK Rack Decorations) ===

  // Sub 1: Ekachai Cinema Vertical Sub 18" (FB_IMG_1793796030280 — upright black cabinet, twin left vertical ports + internal louvers)
  private buildEkachaiCinema18(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const wall = 0.042;
    const portW = w * 0.34;
    const portCenterX = -w * 0.5 + wall + portW * 0.5;
    const rightBaffleW = w - portW - wall;

    // Rear solid body & right enclosed bass chamber
    const rearBox = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * 0.52), this.matBlackDuratex);
    rearBox.position.set(0, h / 2, -d * 0.24);
    root.add(rearBox);

    const rightBox = new THREE.Mesh(new THREE.BoxGeometry(rightBaffleW, h, d * 0.48), this.matBlackDuratex);
    rightBox.position.set(w * 0.5 - rightBaffleW * 0.5, h / 2, d * 0.26);
    root.add(rightBox);

    // Outer left side wall, top cap, bottom base, and horizontal center divider bar framing the two vertical ports
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wall, h, d * 0.48), this.matBlackDuratex);
    leftWall.position.set(-w * 0.5 + wall * 0.5, h / 2, d * 0.26);
    root.add(leftWall);

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(portW + wall, wall, d * 0.48), this.matBlackDuratex);
    topCap.position.set(portCenterX - wall * 0.5, h - wall * 0.5, d * 0.26);
    root.add(topCap);

    const botCap = new THREE.Mesh(new THREE.BoxGeometry(portW + wall, wall, d * 0.48), this.matBlackDuratex);
    botCap.position.set(portCenterX - wall * 0.5, wall * 0.5, d * 0.26);
    root.add(botCap);

    // Horizontal mid-bridge separating top and bottom vertical port openings
    const midBridge = new THREE.Mesh(new THREE.BoxGeometry(portW + 0.01, wall * 1.15, 0.09), this.matBlackDuratex);
    midBridge.position.set(portCenterX, h * 0.46, d * 0.455);
    root.add(midBridge);

    // Dark recessed interior port cavity + 6 stepped horizontal acoustic ribs along left inner wall
    const backCav = new THREE.Mesh(new THREE.BoxGeometry(portW * 0.96, h - wall * 2, 0.04), this.matDarkInterior);
    backCav.position.set(portCenterX, h / 2, d * 0.025);
    root.add(backCav);

    const ribGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const ry = wall + 0.09 + i * ((h - wall * 2 - 0.18) / 5);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.028, d * 0.34), this.matBlackDuratex);
      rib.position.set(-w * 0.5 + wall + 0.028, ry, d * 0.24);
      ribGroup.add(rib);

      const backShelf = new THREE.Mesh(new THREE.BoxGeometry(portW * 0.52, 0.024, 0.06), this.matBlackDuratex);
      backShelf.position.set(portCenterX + portW * 0.18, ry, d * 0.07);
      ribGroup.add(backShelf);
    }
    root.add(ribGroup);
    cones.push(ribGroup);

    // Subtle stencil label near bottom-left front
    const stencil = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.52, h * 0.085), this.matEkachaiStencil);
    stencil.position.set(-w * 0.14, h * 0.07, d * 0.503);
    root.add(stencil);

    this.addSideHandles(root, w, h, d);
  }

  // Sub 2: Ekachai Deep-Chamber Cinema Sub 21" (FB_IMG_1793796036998 — deep twin-driver angled baffle visible inside left port bay)
  private buildEkachaiDeep21(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const wall = 0.048;
    const portW = w * 0.42;
    const portCenterX = -w * 0.5 + wall + portW * 0.5;
    const rightBaffleW = w - portW - wall;

    // Extra-deep rear & right acoustic enclosure
    const rearBox = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * 0.42), this.matBlackDuratex);
    rearBox.position.set(0, h / 2, -d * 0.29);
    root.add(rearBox);

    const rightBox = new THREE.Mesh(new THREE.BoxGeometry(rightBaffleW, h, d * 0.58), this.matBlackDuratex);
    rightBox.position.set(w * 0.5 - rightBaffleW * 0.5, h / 2, d * 0.21);
    root.add(rightBox);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wall, h, d * 0.58), this.matBlackDuratex);
    leftWall.position.set(-w * 0.5 + wall * 0.5, h / 2, d * 0.21);
    root.add(leftWall);

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(portW + wall, wall, d * 0.58), this.matBlackDuratex);
    topCap.position.set(portCenterX - wall * 0.5, h - wall * 0.5, d * 0.21);
    root.add(topCap);

    const botCap = new THREE.Mesh(new THREE.BoxGeometry(portW + wall, wall, d * 0.58), this.matBlackDuratex);
    botCap.position.set(portCenterX - wall * 0.5, wall * 0.5, d * 0.21);
    root.add(botCap);

    // Front horizontal cross-brace dividing upper & lower port bays
    const midBridge = new THREE.Mesh(new THREE.BoxGeometry(portW + 0.01, wall * 1.2, 0.09), this.matBlackDuratex);
    midBridge.position.set(portCenterX, h * 0.36, d * 0.455);
    root.add(midBridge);

    // Stepped wooden louver ladder along left inner wall (exact detail from FB_IMG_1793796036998)
    for (let i = 0; i < 7; i++) {
      const ly = wall + 0.08 + i * ((h - wall * 2 - 0.16) / 6);
      const stepLouver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.026, d * 0.44), this.matBlackDuratex);
      stepLouver.position.set(-w * 0.5 + wall + 0.055, ly, d * 0.16);
      root.add(stepLouver);
    }

    // Internal angled dual-21" woofer baffle chamber facing the left port with recessed dark-copper cone cavities & horizontal brace beams
    const innerChamber = new THREE.Group();
    const copperConeMat = new THREE.MeshStandardMaterial({
      color: 0x3b2416,
      roughness: 0.72,
      metalness: 0.12,
    });
    const innerDividerWall = new THREE.Mesh(new THREE.BoxGeometry(0.036, h - wall * 2, d * 0.48), this.matBlackDuratex);
    innerDividerWall.position.set(portCenterX + portW * 0.46, h / 2, d * 0.19);
    innerChamber.add(innerDividerWall);

    for (const cy of [h * 0.27, h * 0.71]) {
      const driverCone = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.11, 0.06, 20), copperConeMat);
      driverCone.rotation.z = Math.PI / 2;
      driverCone.position.set(portCenterX + portW * 0.41, cy, d * 0.18);
      innerChamber.add(driverCone);

      const braceBar = new THREE.Mesh(new THREE.BoxGeometry(portW * 0.45, 0.042, 0.052), this.matBlackDuratex);
      braceBar.position.set(portCenterX + portW * 0.24, cy - 0.04, d * 0.28);
      innerChamber.add(braceBar);
    }
    const midShelf = new THREE.Mesh(new THREE.BoxGeometry(portW * 0.56, 0.038, d * 0.42), this.matBlackDuratex);
    midShelf.position.set(portCenterX + portW * 0.2, h * 0.48, d * 0.19);
    innerChamber.add(midShelf);
    root.add(innerChamber);
    cones.push(innerChamber);

    // Top rear stacking alignment runner rails
    for (const sx of [-w * 0.34, w * 0.34]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.024, d * 0.86), this.matBlackDuratex);
      rail.position.set(sx, h + 0.012, 0);
      root.add(rail);
    }

    this.addSideHandles(root, w, h, d);
  }

  // Sub 3: STOM ZOMBIE 21" (FB_IMG_1793755223751 — horizontal black Formica + steel edges, left/right honeycomb grilles, STOM / (21) / ZOMBIE center baffle)
  private buildStomZombie21(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    // Main rugged Formica-black enclosure
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * 0.94), this.matBlackDuratex);
    body.position.set(0, h / 2, -d * 0.03);
    root.add(body);

    // 1.2mm dark steel perimeter edge frame around front face (matching product callout)
    const edgeT = 0.028;
    const topEdge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.012, edgeT, 0.05), this.matBrushedMetal);
    topEdge.position.set(0, h - edgeT * 0.5, d * 0.46);
    const botEdge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.012, edgeT, 0.05), this.matBrushedMetal);
    botEdge.position.set(0, edgeT * 0.5, d * 0.46);
    root.add(topEdge, botEdge);
    for (const sx of [-w * 0.5, w * 0.5]) {
      const sideEdge = new THREE.Mesh(new THREE.BoxGeometry(edgeT, h, 0.05), this.matBrushedMetal);
      sideEdge.position.set(sx, h / 2, d * 0.46);
      root.add(sideEdge);
    }

    // Center solid textured baffle (44% width) with STOM SOUND SYSTEM / (21) / ZOMBIE embossed texture
    const centerW = w * 0.44;
    const centerBaffle = new THREE.Mesh(new THREE.BoxGeometry(centerW, h - edgeT * 1.8, 0.045), this.matBlackDuratex);
    centerBaffle.position.set(0, h / 2, d * 0.448);
    root.add(centerBaffle);

    const centerFace = new THREE.Mesh(new THREE.PlaneGeometry(centerW * 0.98, h - edgeT * 2.1), this.matStomZombieCenter);
    centerFace.position.set(0, h / 2, d * 0.474);
    root.add(centerFace);
    cones.push(centerBaffle);

    // Left & Right perforated honeycomb bass-horn port bays with 3 internal horizontal dividers
    const bayW = (w - centerW - edgeT * 2) * 0.49;
    for (const side of [-1, 1]) {
      const bx = side * (centerW * 0.5 + bayW * 0.5 + 0.008);
      const cav = new THREE.Mesh(new THREE.BoxGeometry(bayW, h - edgeT * 2, 0.14), this.matDarkInterior);
      cav.position.set(bx, h / 2, d * 0.39);
      root.add(cav);

      // Horizontal structural ribs inside each port bay (visible through honeycomb mesh in photo)
      for (const fracY of [0.22, 0.5, 0.78]) {
        const div = new THREE.Mesh(new THREE.BoxGeometry(bayW, 0.024, 0.12), this.matBlackDuratex);
        div.position.set(bx, h * fracY, d * 0.42);
        root.add(div);
      }

      // Honeycomb steel grille covering each side bay
      const grille = new THREE.Mesh(new THREE.PlaneGeometry(bayW, h - edgeT * 2.1), this.matHexGrille);
      grille.position.set(bx, h / 2, d * 0.474);
      root.add(grille);

      // Vertical inner steel frame divider strip next to center panel
      const innerRail = new THREE.Mesh(new THREE.BoxGeometry(0.022, h - edgeT * 1.8, 0.042), this.matBrushedMetal);
      innerRail.position.set(side * (centerW * 0.5 + 0.006), h / 2, d * 0.464);
      root.add(innerRail);
    }

    this.addSideHandles(root, w, h, d);
  }

  // Sub 4: Emerald Green Chrome-Bar Turbo Sub 21" (FB_IMG_1793755364303 — bright green sides, silver aluminum edging, curved horizontal stainless bars, angled finned bottom port)
  private buildGreenChromeSub21(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    // Core matte black cabinet
    const body = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, h * 0.98, d * 0.94), this.matBlackDuratex);
    body.position.set(0, h / 2, -d * 0.03);
    root.add(body);

    // Signature glossy vibrant lime-green side panels (matching FB_IMG_1793755364303)
    for (const side of [-1, 1]) {
      const greenPanel = new THREE.Mesh(new THREE.BoxGeometry(0.026, h * 0.95, d * 0.94), this.matGreenTurboGloss);
      greenPanel.position.set(side * (w * 0.5 - 0.008), h / 2, -d * 0.02);
      root.add(greenPanel);
    }

    // Bright silver aluminum L-trim framing front perimeter & side corners
    const trim = 0.026;
    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.016, trim, 0.044), this.matAluminumTrim);
    topTrim.position.set(0, h - trim * 0.5, d * 0.465);
    const botTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.016, trim, 0.044), this.matAluminumTrim);
    botTrim.position.set(0, trim * 0.5, d * 0.465);
    root.add(topTrim, botTrim);
    for (const side of [-1, 1]) {
      const vertFrontTrim = new THREE.Mesh(new THREE.BoxGeometry(trim, h, 0.044), this.matAluminumTrim);
      vertFrontTrim.position.set(side * (w * 0.5), h / 2, d * 0.465);
      const topSideTrim = new THREE.Mesh(new THREE.BoxGeometry(trim, trim, d), this.matAluminumTrim);
      topSideTrim.position.set(side * (w * 0.5), h - trim * 0.5, 0);
      const botSideTrim = new THREE.Mesh(new THREE.BoxGeometry(trim, trim, d), this.matAluminumTrim);
      botSideTrim.position.set(side * (w * 0.5), trim * 0.5, 0);
      root.add(vertFrontTrim, topSideTrim, botSideTrim);
    }

    // Horizontal silver separator bar dividing upper speaker chamber (68%) and lower finned bass port (32%)
    const splitY = h * 0.30;
    const splitBar = new THREE.Mesh(new THREE.BoxGeometry(w - trim, 0.026, 0.05), this.matAluminumTrim);
    splitBar.position.set(0, splitY, d * 0.462);
    root.add(splitBar);

    // Upper dark acoustic foam chamber + subtle center vertical divider + 6 gleaming curved stainless horizontal guard rods
    const upperH = h - splitY - trim * 1.5;
    const upperY = splitY + upperH * 0.5 + 0.01;
    const upperBack = new THREE.Mesh(new THREE.BoxGeometry(w - trim * 2, upperH, 0.14), this.matDarkInterior);
    upperBack.position.set(0, upperY, d * 0.39);
    root.add(upperBack);

    const centerDivider = new THREE.Mesh(new THREE.BoxGeometry(0.032, upperH, 0.07), this.matBlackDuratex);
    centerDivider.position.set(0, upperY, d * 0.435);
    root.add(centerDivider);

    // Small white/silver square badge at bottom of center divider
    const miniBadge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.016), this.matAluminumTrim);
    miniBadge.position.set(0, splitY + 0.052, d * 0.478);
    root.add(miniBadge);

    // 6 Stainless steel horizontal rods with signature inward center V-bend (matching photo)
    const rodGroup = new THREE.Group();
    const rodRadius = 0.0095;
    const halfSpan = w * 0.5 - trim * 1.1;
    for (let r = 0; r < 6; r++) {
      const ry = splitY + 0.06 + (r / 5) * (upperH - 0.11);
      const pts = [
        new THREE.Vector3(-halfSpan, ry, d * 0.472),
        new THREE.Vector3(-w * 0.09, ry, d * 0.472),
        new THREE.Vector3(-w * 0.025, ry, d * 0.442),
        new THREE.Vector3(w * 0.025, ry, d * 0.442),
        new THREE.Vector3(w * 0.09, ry, d * 0.472),
        new THREE.Vector3(halfSpan, ry, d * 0.472),
      ];
      for (let seg = 0; seg < pts.length - 1; seg++) {
        this.addChromeTubeBetween(rodGroup, pts[seg], pts[seg + 1], rodRadius);
      }
    }
    root.add(rodGroup);
    cones.push(rodGroup);

    // Lower angled finned bass reflex port slot (7 slanted silver-edged acoustic fins leaning cleanly like photo)
    const portH = splitY - trim * 1.4;
    const portY = trim + portH * 0.5;
    const lowerBack = new THREE.Mesh(new THREE.BoxGeometry(w - trim * 2, portH, 0.18), this.matDarkInterior);
    lowerBack.position.set(0, portY, d * 0.37);
    root.add(lowerBack);

    const finCount = 7;
    for (let f = 0; f < finCount; f++) {
      const fx = -w * 0.38 + (f / (finCount - 1)) * (w * 0.76);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.024, portH * 1.06, 0.14), this.matBlackDuratex);
      fin.position.set(fx, portY, d * 0.40);
      fin.rotation.z = 0.30;
      root.add(fin);

      // Bright silver front nose edge on each slanted louver fin
      const finEdge = new THREE.Mesh(new THREE.BoxGeometry(0.022, portH * 1.04, 0.016), this.matAluminumTrim);
      finEdge.position.set(fx, portY, d * 0.468);
      finEdge.rotation.z = 0.30;
      root.add(finEdge);
    }

    this.addSideHandles(root, w, h, d);
  }

  // Sub 5: PHITOON INTER 21" (FB_IMG_1793842970718 — coarse textured black horizontal cabinet, 3 stacked open ports left & right, beveled PHITOON INTER center plate)
  private buildPhitoonInter21(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const wall = 0.036;
    const centerW = w * 0.50;
    const sidePortW = (w - centerW - wall * 4) * 0.5;

    // Solid rear half + solid center enclosure
    const rearBox = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * 0.52), this.matBlackDuratex);
    rearBox.position.set(0, h / 2, -d * 0.24);
    root.add(rearBox);

    const centerBox = new THREE.Mesh(new THREE.BoxGeometry(centerW, h, d * 0.48), this.matBlackDuratex);
    centerBox.position.set(0, h / 2, d * 0.26);
    root.add(centerBox);

    // Top, bottom, and left/right outer walls framing the open 3-tier port bays
    const topWall = new THREE.Mesh(new THREE.BoxGeometry(w, wall, d * 0.48), this.matBlackDuratex);
    topWall.position.set(0, h - wall * 0.5, d * 0.26);
    const botWall = new THREE.Mesh(new THREE.BoxGeometry(w, wall, d * 0.48), this.matBlackDuratex);
    botWall.position.set(0, wall * 0.5, d * 0.26);
    root.add(topWall, botWall);

    for (const side of [-1, 1]) {
      const outerWall = new THREE.Mesh(new THREE.BoxGeometry(wall, h, d * 0.48), this.matBlackDuratex);
      outerWall.position.set(side * (w * 0.5 - wall * 0.5), h / 2, d * 0.26);
      root.add(outerWall);

      const innerWall = new THREE.Mesh(new THREE.BoxGeometry(wall * 0.85, h, d * 0.48), this.matBlackDuratex);
      innerWall.position.set(side * (centerW * 0.5 + wall * 0.42), h / 2, d * 0.26);
      root.add(innerWall);

      const bayX = side * (centerW * 0.5 + wall * 0.85 + sidePortW * 0.5);
      // Deep black interior backing for the 3 stacked open ports
      const backCav = new THREE.Mesh(new THREE.BoxGeometry(sidePortW, h - wall * 2, 0.04), this.matDarkInterior);
      backCav.position.set(bayX, h / 2, d * 0.03);
      root.add(backCav);

      // 2 horizontal divider shelves creating 3 crisp open rectangular port tiers on each side
      for (const tierFrac of [0.34, 0.67]) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(sidePortW + 0.01, 0.026, d * 0.46), this.matBlackDuratex);
        shelf.position.set(bayX, h * tierFrac, d * 0.26);
        root.add(shelf);
      }
    }

    // Raised textured center logo plate reading "PHITOON INTER"
    const plate = new THREE.Mesh(new THREE.BoxGeometry(centerW * 0.96, h * 0.36, 0.022), this.matBlackDuratex);
    plate.position.set(0, h * 0.5, d * 0.498);
    root.add(plate);

    const logoFace = new THREE.Mesh(new THREE.PlaneGeometry(centerW * 0.94, h * 0.34), this.matPhitoonCenter);
    logoFace.position.set(0, h * 0.5, d * 0.511);
    root.add(logoFace);
    cones.push(plate);

    // Subtle perimeter hex-bolt accents around front border
    const boltGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6);
    boltGeo.rotateX(Math.PI / 2);
    for (const bx of [-w * 0.46, -w * 0.2, 0, w * 0.2, w * 0.46]) {
      for (const by of [wall * 0.5, h - wall * 0.5]) {
        const bolt = new THREE.Mesh(boltGeo, this.matBrushedMetal);
        bolt.position.set(bx, by, d * 0.502);
        root.add(bolt);
      }
    }

    this.addSideHandles(root, w, h, d);
  }

  // Horn 1: SA Double Round White Horn in Black Steel Cage Frame (Screenshot_2026-11-14-07-09-59-97)
  private buildSaDoubleRoundHorn(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const bar = 0.036;
    const halfH = h * 0.5;

    // Outer welded matte-black square steel tubular cage framing BOTH stacked horns
    for (const zPos of [-d * 0.45, d * 0.45]) {
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(w, bar, bar), this.matBlackDuratex);
      topBar.position.set(0, h - bar * 0.5, zPos);
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(w, bar * 1.15, bar), this.matBlackDuratex);
      midBar.position.set(0, halfH, zPos);
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(w, bar, bar), this.matBlackDuratex);
      botBar.position.set(0, bar * 0.5, zPos);
      const leftBar = new THREE.Mesh(new THREE.BoxGeometry(bar, h, bar), this.matBlackDuratex);
      leftBar.position.set(-w * 0.5 + bar * 0.5, h * 0.5, zPos);
      const rightBar = new THREE.Mesh(new THREE.BoxGeometry(bar, h, bar), this.matBlackDuratex);
      rightBar.position.set(w * 0.5 - bar * 0.5, h * 0.5, zPos);
      root.add(topBar, midBar, botBar, leftBar, rightBar);
    }

    // Horizontal depth rails at bottom, center separator, and top
    for (const sx of [-w * 0.5 + bar * 0.5, w * 0.5 - bar * 0.5]) {
      for (const sy of [bar * 0.5, halfH, h - bar * 0.5]) {
        const depthBar = new THREE.Mesh(new THREE.BoxGeometry(bar, bar, d * 0.92), this.matBlackDuratex);
        depthBar.position.set(sx, sy, 0);
        root.add(depthBar);
      }
      // Mid-depth vertical support bars matching cage photo
      const midVert = new THREE.Mesh(new THREE.BoxGeometry(bar * 0.85, h - bar, bar * 0.85), this.matBlackDuratex);
      midVert.position.set(sx, h * 0.5, -d * 0.08);
      root.add(midVert);
    }

    // Internal horizontal cross-slats behind the center separator (visible between upper & lower white bells in photo)
    for (const tz of [-d * 0.24, 0, d * 0.22]) {
      const crossRail = new THREE.Mesh(new THREE.BoxGeometry(w - bar * 2, bar * 0.72, bar * 0.72), this.matBlackDuratex);
      crossRail.position.set(0, halfH, tz);
      root.add(crossRail);
    }

    // Build shared exponential round horn flare profile (LatheGeometry, NO TorusGeometry)
    const bellR = Math.min(w, halfH) * 0.465;
    const hornPts: THREE.Vector2[] = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const rad = bellR * (0.30 + 0.70 * Math.pow(t, 1.48));
      const zY = -d * 0.17 + t * (d * 0.62);
      hornPts.push(new THREE.Vector2(rad, zY));
    }
    hornPts.push(new THREE.Vector2(bellR * 1.02, d * 0.45));
    hornPts.push(new THREE.Vector2(bellR * 0.99, d * 0.41));
    hornPts.push(new THREE.Vector2(bellR * 0.89, d * 0.33));
    const hornGeo = new THREE.LatheGeometry(hornPts, 34);
    hornGeo.rotateX(Math.PI / 2);

    // Subtle dark rubber rim trim around outer mouth edge
    const rimGeo = new THREE.CylinderGeometry(bellR * 1.03, bellR * 1.02, 0.022, 34, 1, true);
    rimGeo.rotateX(Math.PI / 2);

    // Two vertically stacked white glossy SA round horns (upper & lower bay)
    const bayCentersY = [halfH * 0.5, halfH + halfH * 0.5];
    for (const cy of bayCentersY) {
      const bell = new THREE.Mesh(hornGeo, this.matGlossWhite);
      bell.position.set(0, cy, 0);
      root.add(bell);

      const rim = new THREE.Mesh(rimGeo, this.matDarkInterior);
      rim.position.set(0, cy, d * 0.44);
      root.add(rim);

      // Red SA rectangular logo decal inside top rim of each white horn flare
      const saDecal = new THREE.Mesh(new THREE.PlaneGeometry(bellR * 0.62, bellR * 0.32), this.matSaHornDecal);
      saDecal.position.set(0, cy + bellR * 0.62, d * 0.34);
      saDecal.rotation.x = 0.28;
      root.add(saDecal);

      // Deep matte-black circular compression driver throat aperture
      const throat = new THREE.Mesh(
        new THREE.CylinderGeometry(bellR * 0.36, bellR * 0.25, 0.14, 24, 1, true),
        this.matDarkInterior,
      );
      throat.rotation.x = Math.PI / 2;
      throat.position.set(0, cy, d * 0.01);
      root.add(throat);

      const throatCap = new THREE.Mesh(new THREE.CircleGeometry(bellR * 0.26, 20), this.matDarkInterior);
      throatCap.position.set(0, cy, -d * 0.055);
      root.add(throatCap);

      // Rear heavy compression driver magnet housing
      const driverMag = new THREE.Mesh(new THREE.CylinderGeometry(bellR * 0.34, bellR * 0.34, d * 0.26, 22), this.matBrushedMetal);
      driverMag.rotation.x = Math.PI / 2;
      driverMag.position.set(0, cy, -d * 0.27);
      root.add(driverMag);
      cones.push(throatCap);
    }
  }

  // Power Amp: Q SOUND HIGH CURRENT 6500W MARATHON (Screenshot_20261201_120026_Google — Single-Dot Peak Level Indicator "ไฟขีดเดี่ยว")
  private buildQSound6500W(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    singleBeatLedMaterials: THREE.MeshStandardMaterial[],
    ampLeftLedMaterials: THREE.MeshStandardMaterial[],
    ampRightLedMaterials: THREE.MeshStandardMaterial[],
  ): void {
    // Heavy 4U matte black chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.90, h * 0.90, d * 0.94), this.matDarkInterior);
    chassis.position.set(0, h * 0.49, -d * 0.02);
    root.add(chassis);

    // Rubber feet
    for (const fx of [-w * 0.38, w * 0.38]) {
      for (const fz of [-d * 0.36, d * 0.36]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.018, 10), this.matConeSurround);
        foot.position.set(fx, 0.009, fz);
        root.add(foot);
      }
    }

    // Wide matte black rack ears with 4 mounting slots
    const earZ = d * 0.468;
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.056, h * 0.94, 0.024), this.matDarkInterior);
      ear.position.set(side * (w * 0.472), h * 0.49, earZ);
      root.add(ear);
      for (const sy of [h * 0.18, h * 0.80]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 8), this.matChrome);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(side * (w * 0.474), sy, earZ + 0.012);
        root.add(bolt);
      }

      // Signature chunky vertical cylindrical front grab handles with angled square standoffs (matching Q SOUND photo!)
      const hx = side * (w * 0.395);
      const handleCol = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, h * 0.72, 16), this.matBrushedMetal);
      handleCol.position.set(hx, h * 0.49, earZ + 0.056);
      root.add(handleCol);

      for (const sy of [h * 0.14, h * 0.84]) {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.044, 0.072), this.matDarkInterior);
        bracket.position.set(hx, sy, earZ + 0.036);
        root.add(bracket);
      }
    }

    // Front textured faceplate (Q SOUND HIGH CURRENT / 6500W MARATHON)
    const faceW = w * 0.88;
    const faceH = h * 0.90;
    const faceY = h * 0.49;
    const faceZ = earZ + 0.005;
    const faceMat = this.matAmpFaces.get('amp_qsound_6500w') ?? this.matBrushedMetal;
    const face = new THREE.Mesh(new THREE.BoxGeometry(faceW, faceH, 0.02), faceMat);
    face.position.set(0, faceY, faceZ);
    root.add(face);

    const texToX = (tx: number) => (tx / 1024 - 0.5) * faceW;
    const texToY = (ty: number) => faceY + (0.5 - ty / 340) * faceH;

    // Glowing fiery red-orange center warrior crest accent light (lights warmly when powered!)
    const emblemGlowMat = new THREE.MeshStandardMaterial({
      color: 0xff4500,
      emissive: 0xff3b00,
      emissiveIntensity: 1.9,
      roughness: 0.25,
      transparent: true,
      opacity: 0.48,
      toneMapped: false,
    });
    emblemGlowMat.userData.baseHex = 0xff4500;
    ampAccentLedMaterials.push(emblemGlowMat);
    const emblemHalo = new THREE.Mesh(new THREE.CircleGeometry(faceH * 0.145, 20), emblemGlowMat);
    emblemHalo.position.set(texToX(512), texToY(92), faceZ + 0.0115);
    root.add(emblemHalo);

    // Center red-accented POWER rocker switch
    const pwrRocker = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.042, 0.018), this.matDarkInterior);
    pwrRocker.position.set(texToX(512), texToY(274), faceZ + 0.014);
    pwrRocker.rotation.x = -0.14;
    root.add(pwrRocker);

    const pwrGlowMat = new THREE.MeshStandardMaterial({
      color: 0xff1e27,
      emissive: 0xff1e27,
      emissiveIntensity: 1.8,
      roughness: 0.2,
      toneMapped: false,
    });
    pwrGlowMat.userData.baseHex = 0xff1e27;
    ampAccentLedMaterials.push(pwrGlowMat);
    const pwrBar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.008, 0.006), pwrGlowMat);
    pwrBar.position.set(texToX(512), texToY(286), faceZ + 0.024);
    root.add(pwrBar);

    // CHA & CHB 3D rotary knobs
    const knobGeo = new THREE.CylinderGeometry(0.019, 0.021, 0.024, 18);
    knobGeo.rotateX(Math.PI / 2);
    for (const kx of [434, 590]) {
      const knob = new THREE.Mesh(knobGeo, this.matDarkInterior);
      knob.position.set(texToX(kx), texToY(276), faceZ + 0.018);
      const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.013, 0.006), this.matChrome);
      pointer.position.set(texToX(kx), texToY(266), faceZ + 0.03);
      root.add(knob, pointer);
    }

    // SIG.A & SIG.B tiny signal LEDs
    for (const sx of [503, 521]) {
      const sigMat = new THREE.MeshStandardMaterial({
        color: 0x090d14,
        emissive: 0x020408,
        emissiveIntensity: 0,
        roughness: 0.14,
        toneMapped: false,
      });
      sigMat.userData.baseHex = 0xff2233;
      singleBeatLedMaterials.push(sigMat);
      const sigDot = new THREE.Mesh(new THREE.SphereGeometry(0.0036, 8, 6), sigMat);
      sigDot.position.set(texToX(sx), texToY(224), faceZ + 0.012);
      root.add(sigDot);
    }

    // Dual 16-row Vertical Paired-LED Single-Dot Peak Level Indicator Ladders ("ไฟขีดเดี่ยว Peak Level Indicator")
    // Each row has twin side-by-side rectangular LED segments sharing 1 material so a crisp single horizontal tick bounces cleanly!
    const segCount = 16;
    const qPalette = getQSoundVuLedPalette(segCount);
    const tickGeo = new THREE.BoxGeometry(0.0072, 0.0046, 0.008);
    for (let ch = 0; ch < 2; ch++) {
      const centerTexX = ch === 0 ? 416 : 608;
      for (let i = 0; i < segCount; i++) {
        const ty = 224 - i * 12.6;
        const baseHex = qPalette[i];
        const mat = new THREE.MeshStandardMaterial({
          color: 0x090d14,
          emissive: 0x020408,
          emissiveIntensity: 0,
          roughness: 0.14,
          toneMapped: false,
        });
        mat.userData.baseHex = baseHex;
        if (ch === 0) ampLeftLedMaterials.push(mat);
        else ampRightLedMaterials.push(mat);
        ledMaterials.push(mat);

        // Twin paired LED dots per row matching the double-column vertical LED meters in the Q SOUND photo
        for (const colOff of [-7, 7]) {
          const tick = new THREE.Mesh(tickGeo, mat);
          tick.position.set(texToX(centerTexX + colOff), texToY(ty), faceZ + 0.0125);
          root.add(tick);
        }
      }
    }
  }

  // 24D. TARAMPS HV 160.000 Class D High-Voltage Monoblock (160,000W RMS — extruded silver heatsink fins, red-black top band, spinning dual white cooling fans, heavy-duty SPEAKER +/- terminals, HV/ON/CLIPPING/PROTECTION LEDs)
  private buildTarampsHv160000(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ledMaterials: THREE.MeshStandardMaterial[],
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
    singleBeatLedMaterials: THREE.MeshStandardMaterial[],
  ): AnimatedLightRig {
    // Distinct PBR material palette for crisp anodized-aluminum vs molded-black ABS contrast
    const silverAlumMat = new THREE.MeshStandardMaterial({
      color: 0xe6eaf0,
      roughness: 0.28,
      metalness: 0.78,
    });
    const finHighlightMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.22,
      metalness: 0.85,
    });
    const blackCastMat = new THREE.MeshStandardMaterial({
      color: 0x15181d,
      roughness: 0.72,
      metalness: 0.14,
    });
    const blackRecessMat = new THREE.MeshStandardMaterial({
      color: 0x07080a,
      roughness: 0.88,
      metalness: 0.08,
    });
    const redTrimMat = new THREE.MeshStandardMaterial({
      color: 0xef1620,
      roughness: 0.36,
      metalness: 0.28,
    });
    const rubberFootMat = new THREE.MeshStandardMaterial({
      color: 0x0d0f12,
      roughness: 0.92,
      metalness: 0.02,
    });
    const stainlessMat = new THREE.MeshStandardMaterial({
      color: 0xdbe2ea,
      roughness: 0.2,
      metalness: 0.92,
    });
    const whiteBladeMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.42,
      metalness: 0.08,
    });
    const goldRcaMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.24,
      metalness: 0.9,
    });

    const footH = 0.014;
    const capThickness = w * 0.095;
    const bodyW = w - capThickness * 2;
    const bodyD = d * 0.92;
    const bodyH = h - footH - 0.012;
    const bodyCenterY = footH + bodyH * 0.5;
    const topY = footH + bodyH;

    // 1. Four vulcanized rubber feet resting flush at y = 0 + steel bottom tray
    const footGeo = new THREE.CylinderGeometry(0.032, 0.036, footH, 14);
    for (const fx of [-w * 0.42, w * 0.42]) {
      for (const fz of [-d * 0.34, d * 0.34]) {
        const foot = new THREE.Mesh(footGeo, rubberFootMat);
        foot.position.set(fx, footH * 0.5, fz);
        foot.castShadow = true;
        foot.receiveShadow = true;
        root.add(foot);
      }
    }
    const baseTray = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.012, 0.016, bodyD * 0.94), blackCastMat);
    baseTray.position.set(0, footH + 0.008, 0);
    baseTray.castShadow = true;
    baseTray.receiveShadow = true;
    root.add(baseTray);

    // 2. Main extruded brushed-silver anodized aluminum heatsink chassis
    const bodyCore = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyD), silverAlumMat);
    bodyCore.position.set(0, bodyCenterY, 0);
    bodyCore.castShadow = true;
    bodyCore.receiveShadow = true;
    root.add(bodyCore);

    // Real 3D horizontal cooling fins along front (+Z) & rear (-Z) heatsink walls
    const sideFinCount = 8;
    const sideFinGeo = new THREE.BoxGeometry(bodyW - 0.004, 0.0085, 0.016);
    const sideFins = new THREE.InstancedMesh(sideFinGeo, finHighlightMat, sideFinCount * 2);
    const tmpMatrix = new THREE.Matrix4();
    let fi = 0;
    for (const zSide of [-1, 1]) {
      for (let i = 0; i < sideFinCount; i++) {
        const t = sideFinCount > 1 ? i / (sideFinCount - 1) : 0.5;
        const fy = footH + 0.02 + t * (bodyH - 0.032);
        tmpMatrix.makeTranslation(0, fy, zSide * (bodyD * 0.5 + 0.006));
        sideFins.setMatrixAt(fi++, tmpMatrix);
      }
    }
    sideFins.instanceMatrix.needsUpdate = true;
    sideFins.castShadow = true;
    root.add(sideFins);

    // Recessed subtle red-black accent strip running along the front (+Z) bevel edge
    const frontAccentBlack = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.006, 0.034, 0.008), blackRecessMat);
    frontAccentBlack.position.set(0, bodyCenterY, bodyD * 0.5 + 0.012);
    root.add(frontAccentBlack);
    for (const ryOff of [-0.017, 0.017]) {
      const frontRedLine = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.006, 0.0038, 0.009), redTrimMat);
      frontRedLine.position.set(0, bodyCenterY + ryOff, bodyD * 0.5 + 0.0125);
      root.add(frontRedLine);
    }

    // 3. Top brushed aluminum faceplate with iconic Taramps HV 160.000 decal texture
    const topTexMap = this.matAmpFaces.get('amp_taramps_hv160000_top')?.map ?? null;
    const topPlateMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: topTexMap,
      roughness: 0.32,
      metalness: 0.52,
    });
    const topPlate = new THREE.Mesh(new THREE.PlaneGeometry(bodyW, bodyD), topPlateMat);
    topPlate.rotation.x = -Math.PI / 2;
    topPlate.position.set(0, topY + 0.0015, 0);
    topPlate.receiveShadow = true;
    root.add(topPlate);

    // Real 3D low-relief extruded top aluminum cooling ribs flanking the center graphic band
    const topRibCount = 7;
    const topRibGeo = new THREE.BoxGeometry(bodyW - 0.004, 0.005, 0.0085);
    const topRibs = new THREE.InstancedMesh(topRibGeo, finHighlightMat, topRibCount * 2);
    let ri = 0;
    for (const zSign of [-1, 1]) {
      for (let i = 0; i < topRibCount; i++) {
        const zFrac = 0.2 + (i / (topRibCount - 1)) * 0.275;
        tmpMatrix.makeTranslation(0, topY + 0.0025, zSign * (bodyD * zFrac));
        topRibs.setMatrixAt(ri++, tmpMatrix);
      }
    }
    topRibs.instanceMatrix.needsUpdate = true;
    root.add(topRibs);

    // Raised bright-red anodized pinstripe borders edging the black center decal band
    const stripeEdgeZ = bodyD * (0.5 - 277 / 768);
    const redRailGeo = new THREE.BoxGeometry(bodyW, 0.0045, 0.0055);
    for (const zSign of [-1, 1]) {
      const redRail = new THREE.Mesh(redRailGeo, redTrimMat);
      redRail.position.set(0, topY + 0.0028, zSign * stripeEdgeZ);
      root.add(redRail);
    }

    // 4 Real 3D Status LEDs over silkscreen coordinates on the top decal (1536×768)
    const texToX = (tx: number) => (tx / 1536 - 0.5) * bodyW;
    const texToZ = (ty: number) => (ty / 768 - 0.5) * bodyD;
    const ledSpecs: Array<{ tx: number; baseHex: number; beat?: boolean; steady?: boolean }> = [
      { tx: 1278, baseHex: 0x22c55e, steady: true }, // HV (green)
      { tx: 1308, baseHex: 0x3b82f6, steady: true }, // ON (blue)
      { tx: 1338, baseHex: 0xfacc15, beat: true },   // CLIPPING (amber/yellow peak reactive)
      { tx: 1368, baseHex: 0xef4444 },               // PROTECTION (red standby dim)
    ];
    const ledGeo = new THREE.SphereGeometry(0.0044, 10, 8);
    for (const spec of ledSpecs) {
      const lMat = new THREE.MeshStandardMaterial({
        color: spec.steady ? spec.baseHex : 0x16191f,
        emissive: spec.steady ? spec.baseHex : 0x22080a,
        emissiveIntensity: spec.steady ? 1.8 : 0.15,
        roughness: 0.14,
        metalness: 0.08,
        toneMapped: false,
      });
      lMat.userData.baseHex = spec.baseHex;
      if (spec.steady) ampAccentLedMaterials.push(lMat);
      if (spec.beat) singleBeatLedMaterials.push(lMat);
      ledMaterials.push(lMat);
      const dot = new THREE.Mesh(ledGeo, lMat);
      dot.position.set(texToX(spec.tx), topY + 0.0032, texToZ(396));
      root.add(dot);
    }

    // 4. Sculpted Matte-Black Cast End-Caps (Left & Right) with corner mounting ears & hex socket bolts
    const capH = bodyH + 0.022;
    const capD = d * 0.99;
    const capY = footH + capH * 0.5 - 0.004;
    const leftCapX = -bodyW * 0.5 - capThickness * 0.5;
    const rightCapX = bodyW * 0.5 + capThickness * 0.5;

    const hexScrewGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.012, 6);
    hexScrewGeo.rotateZ(Math.PI / 2);

    const buildCapBody = (cx: number, sideSign: -1 | 1, texKey: string) => {
      const mainCap = new THREE.Mesh(new THREE.BoxGeometry(capThickness, capH, capD), blackCastMat);
      mainCap.position.set(cx, capY, 0);
      mainCap.castShadow = true;
      mainCap.receiveShadow = true;
      root.add(mainCap);

      // Rounded top/bottom lip molding overhanging the heatsink seam
      const seamLip = new THREE.Mesh(new THREE.BoxGeometry(0.022, capH + 0.006, capD + 0.008), blackCastMat);
      seamLip.position.set(cx - sideSign * (capThickness * 0.46), capY, 0);
      root.add(seamLip);

      // Outer textured silkscreen faceplate
      const outerFaceX = cx + sideSign * (capThickness * 0.5 + 0.0012);
      const capFaceMat = this.matAmpFaces.get(texKey);
      const decalMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: capFaceMat?.map ?? null,
        roughness: 0.65,
        metalness: 0.16,
      });
      const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(capD * 0.96, capH * 0.92), decalMat);
      // Orient plane facing outward along -X or +X with readable top edge pointing +Y
      facePlane.rotation.y = sideSign < 0 ? -Math.PI / 2 : Math.PI / 2;
      facePlane.position.set(outerFaceX, capY, 0);
      root.add(facePlane);

      // Sculpted mounting flange ears with countersunk oval bolt pockets at front & rear edges
      for (const ez of [-capD * 0.45, capD * 0.45]) {
        const earBase = new THREE.Mesh(new THREE.BoxGeometry(capThickness * 0.86, capH * 0.24, 0.044), blackCastMat);
        earBase.position.set(cx + sideSign * 0.006, footH + capH * 0.12, ez * 1.03);
        earBase.castShadow = true;
        root.add(earBase);

        const pocket = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.032, 12), blackRecessMat);
        pocket.position.set(cx + sideSign * 0.016, footH + 0.022, ez * 1.03);
        root.add(pocket);

        // Corner hex cap screw holding end-cap to heatsink
        const screw = new THREE.Mesh(hexScrewGeo, stainlessMat);
        screw.position.set(outerFaceX + sideSign * 0.004, topY - 0.014, ez * 0.92);
        root.add(screw);
      }

      // Elongated slotted cooling vents along the bottom outer edge of the cast cap
      const slotGeo = new THREE.BoxGeometry(0.01, 0.016, 0.048);
      for (let r = 0; r < 2; r++) {
        for (const vz of [-0.11, -0.055, 0, 0.055, 0.11]) {
          const slot = new THREE.Mesh(slotGeo, blackRecessMat);
          slot.position.set(outerFaceX + sideSign * 0.0015, footH + 0.024 + r * 0.022, vz);
          root.add(slot);
        }
      }
    };

    buildCapBody(leftCapX, -1, 'amp_taramps_hv160000_left_cap');
    buildCapBody(rightCapX, 1, 'amp_taramps_hv160000_right_cap');

    // 5. Left End-Cap: DUAL SPINNING 5-BLADE WHITE COOLING FANS + FINGER GUARD GRILLES
    const ampFanBlades: THREE.Object3D[] = [];
    const leftOuterX = leftCapX - capThickness * 0.5 - 0.002;
    const fanBladeGeo = new THREE.BoxGeometry(0.016, 0.034, 0.004);
    const fanWellGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.012, 20);
    fanWellGeo.rotateZ(Math.PI / 2);

    for (const fz of [-0.182, 0.182]) {
      const fanY = capY + 0.006;

      // Dark circular fan shroud cavity
      const well = new THREE.Mesh(fanWellGeo, blackRecessMat);
      well.position.set(leftOuterX + 0.002, fanY, fz);
      root.add(well);

      // Fan mount rotated so rotor's local +Z points outward along -X (matches amp_fan_spin rotation.z!)
      const fanMount = new THREE.Group();
      fanMount.position.set(leftOuterX - 0.004, fanY, fz);
      fanMount.rotation.y = -Math.PI / 2;

      const rotor = new THREE.Group();
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.008, 14), whiteBladeMat);
      hub.rotation.x = Math.PI / 2;
      rotor.add(hub);

      for (let b = 0; b < 5; b++) {
        const ang = (b / 5) * Math.PI * 2;
        const bladePivot = new THREE.Group();
        bladePivot.rotation.z = ang;
        const blade = new THREE.Mesh(fanBladeGeo, whiteBladeMat);
        blade.position.set(0.004, 0.032, 0);
        blade.rotation.y = 0.42;
        bladePivot.add(blade);
        rotor.add(bladePivot);
      }
      fanMount.add(rotor);
      root.add(fanMount);
      ampFanBlades.push(rotor);

      // Protective matte-black circular grille rings & radial crossbars directly in front of spinning blades
      for (const ringR of [0.058, 0.042, 0.025]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.0028, 6, 22), blackCastMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(leftOuterX - 0.01, fanY, fz);
        root.add(ring);
      }
      for (let s = 0; s < 4; s++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.114, 0.0038), blackCastMat);
        rib.rotation.x = (s / 4) * Math.PI;
        rib.position.set(leftOuterX - 0.01, fanY, fz);
        root.add(rib);
      }
      // 4 corner fan grille screws
      for (const sy of [-0.048, 0.048]) {
        for (const sz of [-0.048, 0.048]) {
          const fs = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.008, 6), stainlessMat);
          fs.rotation.z = Math.PI / 2;
          fs.position.set(leftOuterX - 0.008, fanY + sy, fz + sz);
          root.add(fs);
        }
      }
    }

    // 6. Left End-Cap: Heavy-Duty 3-Socket Black Terminal Block (SPEAKER +, center dual-bolt clamp, SPEAKER -)
    const termHousing = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.092, 0.214), blackCastMat);
    termHousing.position.set(leftOuterX - 0.018, capY + 0.012, 0);
    termHousing.castShadow = true;
    root.add(termHousing);

    for (const tz of [-0.068, 0, 0.068]) {
      // Deep chamfered cable socket bore
      const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.032, 16), blackRecessMat);
      bore.rotation.z = Math.PI / 2;
      bore.position.set(leftOuterX - 0.032, capY + 0.012, tz);
      root.add(bore);

      // Stainless inner clamp barrel collar
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0032, 6, 16), blackCastMat);
      collar.rotation.y = Math.PI / 2;
      collar.position.set(leftOuterX - 0.043, capY + 0.012, tz);
      root.add(collar);

      if (tz === 0) {
        // Center bridge block carries twin stainless Allen bolts facing front
        for (const bo of [-0.016, 0.016]) {
          const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0072, 0.014, 6), stainlessMat);
          bolt.rotation.x = Math.PI / 2;
          bolt.position.set(leftOuterX - 0.024, capY + 0.012, tz + bo);
          root.add(bolt);
        }
      } else {
        // Outer SPEAKER (+) / (-) blocks carry vertical Allen clamping bolt from above
        const setScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.0082, 0.0082, 0.014, 6), stainlessMat);
        setScrew.position.set(leftOuterX - 0.022, capY + 0.056, tz);
        root.add(setScrew);
      }
    }

    // 7. Right End-Cap: HV Power Supply Blocks (- GND, REM, + POS), RCA Input Jacks & Control Knobs
    const rightOuterX = rightCapX + capThickness * 0.5 + 0.002;
    const hvBlock = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.088, 0.21), blackCastMat);
    hvBlock.position.set(rightOuterX + 0.015, capY - 0.008, 0.13);
    hvBlock.castShadow = true;
    root.add(hvBlock);
    for (const [tz, ringColor] of [
      [0.068, 0x334155],
      [0.13, 0xeab308],
      [0.192, 0xef1620],
    ] as const) {
      const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.028, 14), blackRecessMat);
      bore.rotation.z = Math.PI / 2;
      bore.position.set(rightOuterX + 0.028, capY - 0.008, tz);
      root.add(bore);

      const accent = new THREE.Mesh(
        new THREE.TorusGeometry(0.02, 0.003, 6, 14),
        new THREE.MeshStandardMaterial({ color: ringColor, roughness: 0.4, metalness: 0.35 }),
      );
      accent.rotation.y = Math.PI / 2;
      accent.position.set(rightOuterX + 0.038, capY - 0.008, tz);
      root.add(accent);

      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 6), stainlessMat);
      bolt.position.set(rightOuterX + 0.018, capY + 0.038, tz);
      root.add(bolt);
    }

    // Dual Gold-Plated RCA Input Jacks (Red & White sleeves)
    for (const [rz, ringHex] of [
      [-0.195, 0xef4444],
      [-0.145, 0xf8fafc],
    ] as const) {
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.013, 0.013, 0.022, 12),
        new THREE.MeshStandardMaterial({ color: ringHex, roughness: 0.35, metalness: 0.25 }),
      );
      sleeve.rotation.z = Math.PI / 2;
      sleeve.position.set(rightOuterX + 0.012, capY + 0.005, rz);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.028, 10), goldRcaMat);
      pin.rotation.z = Math.PI / 2;
      pin.position.set(rightOuterX + 0.016, capY + 0.005, rz);
      root.add(sleeve, pin);
    }

    // 4 Knurled Rotary Control Trim Knobs (LEVEL, HPF, LPF, BASS BOOST)
    const knobGeo = new THREE.CylinderGeometry(0.012, 0.013, 0.018, 14);
    knobGeo.rotateZ(Math.PI / 2);
    for (const kz of [-0.088, -0.048, -0.008, 0.028]) {
      const knob = new THREE.Mesh(knobGeo, blackCastMat);
      knob.position.set(rightOuterX + 0.012, capY + 0.005, kz);
      const ptr = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.009, 0.0028), stainlessMat);
      ptr.position.set(rightOuterX + 0.021, capY + 0.011, kz);
      root.add(knob, ptr);
    }

    return {
      type: 'amp_fan_spin',
      lensMats: [],
      phaseOffset: 0,
      ampFanBlades,
    };
  }

  // Decoration 1: AEKSOUND FIR26 Digital Loudspeaker Management Processor (FB_IMG_1794202793104 — live glowing LCD + music-reactive INPUT A/B & OUTPUT 1-6 LEDs!)
  private buildAekSoundFir26(root: THREE.Group, instanceId: string, w: number, h: number, d: number): AnimatedLightRig {
    let hash = 0;
    for (let i = 0; i < instanceId.length; i++) hash = (hash * 31 + instanceId.charCodeAt(i)) | 0;
    const phaseOffset = (Math.abs(hash) % 360) * (Math.PI / 180);

    // Sleek 1U brushed charcoal rack chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.90, h * 0.88, d * 0.94), this.matDarkInterior);
    chassis.position.set(0, h * 0.48, -d * 0.02);
    root.add(chassis);

    // Top brushed cover plate
    const topCover = new THREE.Mesh(new THREE.BoxGeometry(w * 0.89, 0.012, d * 0.90), this.matBrushedMetal);
    topCover.position.set(0, h * 0.92, -d * 0.02);
    root.add(topCover);

    // Left & right rack mounting ears with bolts
    const earZ = d * 0.468;
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.052, h * 0.94, 0.018), this.matBrushedMetal);
      ear.position.set(side * (w * 0.474), h * 0.48, earZ);
      root.add(ear);
      for (const sy of [h * 0.24, h * 0.72]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 8), this.matChrome);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(side * (w * 0.476), sy, earZ + 0.01);
        root.add(bolt);
      }
    }

    // Front DSP faceplate
    const faceW = w * 0.89;
    const faceH = h * 0.92;
    const faceY = h * 0.48;
    const faceZ = earZ + 0.005;
    const faceMat = this.matAmpFaces.get('deco_aeksound_fir26') ?? this.matBrushedMetal;
    const face = new THREE.Mesh(new THREE.BoxGeometry(faceW, faceH, 0.016), faceMat);
    face.position.set(0, faceY, faceZ);
    root.add(face);

    const texToX = (tx: number) => (tx / 1024 - 0.5) * faceW;
    const texToY = (ty: number) => faceY + (0.5 - ty / 180) * faceH;

    // Luminous blue-white backlit LCD screen (glows gently & subtly pulses with DSP activity!)
    const fir26LcdMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.35,
      roughness: 0.18,
      metalness: 0.1,
      toneMapped: false,
    });
    const lcdScreen = new THREE.Mesh(new THREE.BoxGeometry(faceW * 0.195, faceH * 0.46, 0.008), fir26LcdMat);
    lcdScreen.position.set(texToX(229), texToY(90), faceZ + 0.009);
    root.add(lcdScreen);

    // 3x3 tactile illuminated silver/cyan DSP function buttons
    const fir26ButtonMats: THREE.MeshStandardMaterial[] = [];
    const btnGeo = new THREE.BoxGeometry(0.016, 0.010, 0.010);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const bx = 362 + c * 36;
        const by = 48 + r * 42;
        const bMat = new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          emissive: r === 1 && c === 0 ? 0x38bdf8 : 0x1e293b,
          emissiveIntensity: r === 1 && c === 0 ? 1.4 : 0.35,
          roughness: 0.28,
          toneMapped: false,
        });
        bMat.userData.baseHex = r === 1 && c === 0 ? 0x38bdf8 : r === 0 && c === 1 ? 0x22c55e : 0x93c5fd;
        fir26ButtonMats.push(bMat);
        const btn = new THREE.Mesh(btnGeo, bMat);
        btn.position.set(texToX(bx), texToY(by), faceZ + 0.010);
        root.add(btn);
      }
    }

    // 3D metallic PARAMETER rotary encoder dial
    const encoderRim = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.027, 0.018, 22), this.matChrome);
    encoderRim.rotation.x = Math.PI / 2;
    encoderRim.position.set(texToX(494), texToY(92), faceZ + 0.015);
    const encoderCap = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.021, 0.012, 20), this.matDarkInterior);
    encoderCap.rotation.x = Math.PI / 2;
    encoderCap.position.set(texToX(494), texToY(92), faceZ + 0.022);
    root.add(encoderRim, encoderCap);

    // Music-reactive 6-segment vertical LED bars: 2 INPUT columns (A/B) + 6 OUTPUT columns (1..6)
    const ledGeo = new THREE.BoxGeometry(0.0085, 0.0068, 0.008);
    const segColors = [0x00ff44, 0x00ff44, 0x00ff44, 0x00ff44, 0xffe000, 0xff1122];

    const buildMeterCol = (tx: number): THREE.MeshStandardMaterial[] => {
      const colMats: THREE.MeshStandardMaterial[] = [];
      for (let i = 0; i < 6; i++) {
        const ty = 122 - i * 14;
        const baseHex = segColors[i];
        const mat = new THREE.MeshStandardMaterial({
          color: 0x090d14,
          emissive: 0x020408,
          emissiveIntensity: 0,
          roughness: 0.14,
          toneMapped: false,
        });
        mat.userData.baseHex = baseHex;
        colMats.push(mat);

        const seg = new THREE.Mesh(ledGeo, mat);
        seg.position.set(texToX(tx), texToY(ty), faceZ + 0.0105);
        root.add(seg);
      }
      // Small glowing EDIT (top) & MUTE (bottom) micro-buttons for each channel
      const editBtn = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.007, 0.008), this.matChrome);
      editBtn.position.set(texToX(tx), texToY(36), faceZ + 0.009);
      const muteBtn = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.007, 0.008), this.matChrome);
      muteBtn.position.set(texToX(tx), texToY(144), faceZ + 0.009);
      root.add(editBtn, muteBtn);
      return colMats;
    };

    const fir26InputCols: THREE.MeshStandardMaterial[][] = [buildMeterCol(582), buildMeterCol(614)];
    const fir26OutputCols: THREE.MeshStandardMaterial[][] = [];
    for (let o = 0; o < 6; o++) {
      fir26OutputCols.push(buildMeterCol(678 + o * 34));
    }

    // Authentic rear panel: 6 XLR Output jacks (1-6) + 2 XLR Input jacks (A/B) + AC IEC inlet + RS232
    const rearZ = -d * 0.49;
    const xlrGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.012, 12);
    xlrGeo.rotateX(Math.PI / 2);
    for (let o = 0; o < 6; o++) {
      const xlr = new THREE.Mesh(xlrGeo, this.matBrushedMetal);
      xlr.position.set(-w * 0.12 + o * 0.056, h * 0.48, rearZ);
      root.add(xlr);
    }
    for (let i = 0; i < 2; i++) {
      const xlrIn = new THREE.Mesh(xlrGeo, this.matBrushedMetal);
      xlrIn.position.set(w * 0.28 + i * 0.056, h * 0.48, rearZ);
      root.add(xlrIn);
    }
    const iecInlet = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.036, 0.014), this.matConeSurround);
    iecInlet.position.set(-w * 0.36, h * 0.48, rearZ);
    root.add(iecInlet);

    return {
      type: 'fir26_dsp_meters',
      lensMats: [],
      fir26InputCols,
      fir26OutputCols,
      fir26LcdMat,
      fir26ButtonMats,
      phaseOffset,
    };
  }

  // Suttirax Sound 4-Way Pre-Crossover ("ปรีครอส ระบบเสียงสุดที่รักซาวด์")
  // Matches Screenshot_20261219_213452_Facebook_9a8d6d6e.png:
  // Top SR logo sticker, magenta POWER LED + rocker, 4 colored toggle switches (blue/yellow/red/white),
  // 12 knurled rotary knobs, and 4x16 horizontal green-to-red single-dot chasing VU LED meters.
  private buildSuttiraxPreCross(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
  ): AnimatedLightRig {
    let hash = 0;
    for (let i = 0; i < instanceId.length; i++) hash = (hash * 31 + instanceId.charCodeAt(i)) | 0;
    const phaseOffset = (Math.abs(hash) % 360) * (Math.PI / 180);

    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x0c0f14,
      roughness: 0.48,
      metalness: 0.62,
    });

    // Main matte black steel rack body
    const body = new THREE.Mesh(new THREE.BoxGeometry(w * 0.90, h * 0.88, d * 0.94), chassisMat);
    body.position.set(0, h * 0.50, -d * 0.02);
    root.add(body);

    // 4 rubber isolation feet so it sits flush on tables / amp racks
    const footGeo = new THREE.CylinderGeometry(0.018, 0.02, 0.016, 12);
    for (const fx of [-w * 0.39, w * 0.39]) {
      for (const fz of [-d * 0.38, d * 0.34]) {
        const foot = new THREE.Mesh(footGeo, this.matConeSurround);
        foot.position.set(fx, 0.008, fz);
        root.add(foot);
      }
    }

    // Prominent top lid sticker: SR ระบบเสียง สุดที่รัก / suttirax sound / Tel:083-0879509
    const topMat = this.matAmpFaces.get('other_suttirax_precross_top') ?? chassisMat;
    const topPlate = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.88, d * 0.88), topMat);
    topPlate.rotation.x = -Math.PI / 2;
    topPlate.position.set(0, h * 0.941, -d * 0.02);
    root.add(topPlate);

    // Heavy-duty black rack mounting ears with oval slot bolts
    const earZ = d * 0.465;
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.052, h * 0.94, 0.016), chassisMat);
      ear.position.set(side * (w * 0.474), h * 0.50, earZ);
      root.add(ear);
      for (const sy of [h * 0.25, h * 0.75]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.012, 6), this.matChrome);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(side * (w * 0.476), sy, earZ + 0.011);
        root.add(bolt);
      }
    }

    // Textured front faceplate
    const faceW = w * 0.89;
    const faceH = h * 0.92;
    const faceY = h * 0.50;
    const faceZ = earZ + 0.004;
    const faceMat = this.matAmpFaces.get('other_suttirax_precross') ?? chassisMat;
    const face = new THREE.Mesh(new THREE.BoxGeometry(faceW, faceH, 0.016), faceMat);
    face.position.set(0, faceY, faceZ);
    root.add(face);

    const texToX = (tx: number) => (tx / 1024 - 0.5) * faceW;
    const texToY = (ty: number) => faceY + (0.5 - ty / 240) * faceH;

    // Far-left POWER rocker switch (I / O)
    const pwrBezel = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.056, 0.012), this.matDarkInterior);
    pwrBezel.position.set(texToX(48), texToY(152), faceZ + 0.011);
    const pwrRocker = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.044, 0.016), this.matConeSurround);
    pwrRocker.position.set(texToX(48), texToY(152), faceZ + 0.014);
    pwrRocker.rotation.x = -0.18;
    root.add(pwrBezel, pwrRocker);

    // Signature glowing magenta/pink POWER LED above the rocker switch
    const suttiraxPowerLedMat = new THREE.MeshStandardMaterial({
      color: 0xff62c0,
      emissive: 0xf43f9e,
      emissiveIntensity: 2.6,
      roughness: 0.16,
      toneMapped: false,
    });
    const pwrLed = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 10, 8), suttiraxPowerLedMat);
    pwrLed.position.set(texToX(48), texToY(72), faceZ + 0.012);
    root.add(pwrLed);

    // 4 Crossover Bands: colored rubber toggle boot + 3 knurled rotary knobs + 16 green->red horizontal VU LEDs
    const bandConfigs = [
      { xStart: 136, toggleHex: 0x2563eb, knobAngles: [-0.45, 0.25, 0.65] }, // Blue (LOW)
      { xStart: 356, toggleHex: 0xeab308, knobAngles: [0.15, -0.35, 0.50] }, // Yellow (MID)
      { xStart: 576, toggleHex: 0xdc2626, knobAngles: [-0.2, 0.45, 0.30] },  // Red (HORN)
      { xStart: 796, toggleHex: 0xe5e7eb, knobAngles: [0.35, -0.15, 0.55] }, // White (HIGH)
    ];

    const segCount = 16;
    const vuPalette = getChatriVuLedPalette(segCount); // Green -> vivid Red peak LEDs
    const ledGeo = new THREE.BoxGeometry(0.0066, 0.0066, 0.009);
    const knobBarrelGeo = new THREE.CylinderGeometry(0.0145, 0.0165, 0.022, 18);
    knobBarrelGeo.rotateX(Math.PI / 2);
    const knobSkirtGeo = new THREE.CylinderGeometry(0.0185, 0.0195, 0.005, 18);
    knobSkirtGeo.rotateX(Math.PI / 2);
    const nutGeo = new THREE.CylinderGeometry(0.0075, 0.0075, 0.008, 6);
    nutGeo.rotateX(Math.PI / 2);
    const toggleBootGeo = new THREE.CylinderGeometry(0.0038, 0.0055, 0.024, 10);
    toggleBootGeo.rotateX(Math.PI / 2 - 0.36);

    const suttiraxBandRows: THREE.MeshStandardMaterial[][] = [];

    for (let b = 0; b < bandConfigs.length; b++) {
      const cfg = bandConfigs[b];
      const txToggle = cfg.xStart + 14;

      // Colored rubber-booted toggle switch on chrome hex bushing nut
      const nut = new THREE.Mesh(nutGeo, this.matChrome);
      nut.position.set(texToX(txToggle), texToY(152), faceZ + 0.010);
      const bootMat = new THREE.MeshStandardMaterial({
        color: cfg.toggleHex,
        roughness: 0.42,
        metalness: 0.08,
      });
      const boot = new THREE.Mesh(toggleBootGeo, bootMat);
      boot.position.set(texToX(txToggle), texToY(154), faceZ + 0.022);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0038, 8, 6), bootMat);
      tip.position.set(texToX(txToggle), texToY(158) + 0.004, faceZ + 0.032);
      root.add(nut, boot, tip);

      // 3 machined rotary knobs with chamfered chrome skirt & white indicator line
      for (let k = 0; k < 3; k++) {
        const kx = texToX(cfg.xStart + 58 + k * 60);
        const ky = texToY(152);
        const skirt = new THREE.Mesh(knobSkirtGeo, this.matChrome);
        skirt.position.set(kx, ky, faceZ + 0.010);
        const barrel = new THREE.Mesh(knobBarrelGeo, this.matDarkInterior);
        barrel.position.set(kx, ky, faceZ + 0.020);
        const ptrGroup = new THREE.Group();
        ptrGroup.position.set(kx, ky, faceZ + 0.031);
        ptrGroup.rotation.z = cfg.knobAngles[k];
        const ptr = new THREE.Mesh(new THREE.BoxGeometry(0.0026, 0.011, 0.004), this.matChrome);
        ptr.position.set(0, 0.006, 0);
        ptrGroup.add(ptr);
        root.add(skirt, barrel, ptrGroup);
      }

      // 16-LED horizontal Green -> Red single-dot chasing VU strip
      const rowMats: THREE.MeshStandardMaterial[] = [];
      for (let i = 0; i < segCount; i++) {
        const lx = texToX(cfg.xStart + 28 + i * 10.6);
        const ly = texToY(86);
        const baseHex = vuPalette[i];
        const mat = new THREE.MeshStandardMaterial({
          color: 0x090d14,
          emissive: 0x020408,
          emissiveIntensity: 0,
          roughness: 0.14,
          toneMapped: false,
        });
        mat.userData.baseHex = baseHex;
        rowMats.push(mat);

        const dot = new THREE.Mesh(ledGeo, mat);
        dot.position.set(lx, ly, faceZ + 0.0105);
        root.add(dot);
      }
      suttiraxBandRows.push(rowMats);
    }

    // Rear panel hardware: IEC AC inlet, L/R XLR balanced inputs, 4 XLR crossover outputs (LOW/MID/HORN/HIGH)
    const rearZ = -d * 0.49;
    const xlrGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.012, 12);
    xlrGeo.rotateX(Math.PI / 2);
    for (let o = 0; o < 4; o++) {
      const xlrOut = new THREE.Mesh(xlrGeo, this.matBrushedMetal);
      xlrOut.position.set(-w * 0.14 + o * 0.075, h * 0.48, rearZ);
      root.add(xlrOut);
    }
    for (let i = 0; i < 2; i++) {
      const xlrIn = new THREE.Mesh(xlrGeo, this.matBrushedMetal);
      xlrIn.position.set(w * 0.24 + i * 0.062, h * 0.48, rearZ);
      root.add(xlrIn);
    }
    const iecInlet = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.036, 0.014), this.matConeSurround);
    iecInlet.position.set(-w * 0.36, h * 0.48, rearZ);
    root.add(iecInlet);

    return {
      type: 'suttirax_vu_meters',
      lensMats: [],
      suttiraxBandRows,
      suttiraxPowerLedMat,
      phaseOffset,
    };
  }

  // White powder-coated tubular steel crowd control / traffic barrier (Mojo style, no wheels)
  // Matches image0_1a0b28f2.jpg: continuous rounded top arch frame, bottom rail, 7 inner vertical bars,
  // curved U/L arched feet with diagonal brace struts, and left/right interlocking hooks & loops.
  private buildWhiteCrowdBarrier(root: THREE.Group, w: number, h: number, d: number): void {
    const whiteSteelMat = new THREE.MeshStandardMaterial({
      color: 0xf4f6f9,
      roughness: 0.34,
      metalness: 0.26,
    });
    const weldCollarMat = new THREE.MeshStandardMaterial({
      color: 0xe6eaf0,
      roughness: 0.42,
      metalness: 0.30,
    });
    const rubberCapMat = new THREE.MeshStandardMaterial({
      color: 0x262a31,
      roughness: 0.85,
      metalness: 0.05,
    });

    const outerR = 0.021; // ~42mm OD outer steel frame
    const innerR = 0.0125; // ~25mm OD inner vertical bars
    const halfW = w * 0.475; // leaves side room for interlocking hooks/loops inside footprint
    const topY = h - outerR;
    const bottomRailY = h * 0.26;
    const bendR = Math.min(0.14, h * 0.16);
    const legClearanceY = 0.095; // start of lower curved foot bend above ground

    // 1. Continuous outer tubular frame with smooth rounded top corners (CurvePath -> TubeGeometry)
    const framePath = new THREE.CurvePath<THREE.Vector3>();
    // Left vertical post up to bend start
    framePath.add(
      new THREE.LineCurve3(
        new THREE.Vector3(-halfW, legClearanceY, 0),
        new THREE.Vector3(-halfW, topY - bendR, 0),
      ),
    );
    // Top-left 90-degree smooth corner bend
    framePath.add(
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-halfW, topY - bendR, 0),
        new THREE.Vector3(-halfW, topY, 0),
        new THREE.Vector3(-halfW + bendR, topY, 0),
      ),
    );
    // Straight top horizontal rail
    framePath.add(
      new THREE.LineCurve3(
        new THREE.Vector3(-halfW + bendR, topY, 0),
        new THREE.Vector3(halfW - bendR, topY, 0),
      ),
    );
    // Top-right 90-degree smooth corner bend
    framePath.add(
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(halfW - bendR, topY, 0),
        new THREE.Vector3(halfW, topY, 0),
        new THREE.Vector3(halfW, topY - bendR, 0),
      ),
    );
    // Right vertical post down to foot bend start
    framePath.add(
      new THREE.LineCurve3(
        new THREE.Vector3(halfW, topY - bendR, 0),
        new THREE.Vector3(halfW, legClearanceY, 0),
      ),
    );

    const frameGeo = new THREE.TubeGeometry(framePath, 44, outerR, 12, false);
    const frameMesh = new THREE.Mesh(frameGeo, whiteSteelMat);
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;
    root.add(frameMesh);

    // 2. Bottom horizontal rail welded cleanly between left and right vertical posts
    const botRailLen = halfW * 2;
    const botRailGeo = new THREE.CylinderGeometry(outerR * 0.92, outerR * 0.92, botRailLen, 12);
    botRailGeo.rotateZ(Math.PI / 2);
    const botRail = new THREE.Mesh(botRailGeo, whiteSteelMat);
    botRail.position.set(0, bottomRailY, 0);
    botRail.castShadow = true;
    botRail.receiveShadow = true;
    root.add(botRail);

    // 3. Seven evenly spaced interior vertical bars (matching the exact photo count = 8 bays)
    const innerBarCount = 7;
    const barSpanH = topY - bottomRailY;
    const barGeo = new THREE.CylinderGeometry(innerR, innerR, barSpanH, 10);
    const collarGeo = new THREE.CylinderGeometry(innerR * 1.32, innerR * 1.32, 0.016, 10);
    for (let i = 1; i <= innerBarCount; i++) {
      const t = i / (innerBarCount + 1);
      const bx = -halfW + t * (halfW * 2);
      const bar = new THREE.Mesh(barGeo, whiteSteelMat);
      bar.position.set(bx, bottomRailY + barSpanH * 0.5, 0);
      bar.castShadow = true;
      bar.receiveShadow = true;
      root.add(bar);

      // Subtle welded collar rings at top & bottom joints
      const topCollar = new THREE.Mesh(collarGeo, weldCollarMat);
      topCollar.position.set(bx, topY - outerR * 0.9, 0);
      const botCollar = new THREE.Mesh(collarGeo, weldCollarMat);
      botCollar.position.set(bx, bottomRailY + outerR * 0.9, 0);
      root.add(topCollar, botCollar);
    }

    // 4. Curved U/L arched spread feet on both ends with diagonal brace struts (resting flat at y = 0)
    const footSpreadZ = d * 0.44;
    const footTubeR = outerR * 0.92;
    const capGeo = new THREE.CylinderGeometry(footTubeR * 1.04, footTubeR * 1.04, 0.014, 12);
    for (const side of [-1, 1]) {
      const px = side * halfW;
      // Arched front & rear legs curving downward cleanly to ground (y = 0)
      for (const zDir of [-1, 1]) {
        const footCurve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(px, legClearanceY + 0.015, 0),
          new THREE.Vector3(px, legClearanceY + 0.005, zDir * footSpreadZ * 0.82),
          new THREE.Vector3(px, 0.007, zDir * footSpreadZ),
        );
        const legGeo = new THREE.TubeGeometry(footCurve, 12, footTubeR, 10, false);
        const legMesh = new THREE.Mesh(legGeo, whiteSteelMat);
        legMesh.castShadow = true;
        legMesh.receiveShadow = true;
        root.add(legMesh);

        // Diagonal angled gusset brace welded from vertical post to leg arch
        const strutCurve = new THREE.LineCurve3(
          new THREE.Vector3(px, bottomRailY - 0.02, 0),
          new THREE.Vector3(px, legClearanceY + 0.01, zDir * footSpreadZ * 0.56),
        );
        const strutGeo = new THREE.TubeGeometry(strutCurve, 2, innerR * 0.95, 8, false);
        const strut = new THREE.Mesh(strutGeo, whiteSteelMat);
        strut.castShadow = true;
        root.add(strut);

        // Ground-contact foot cap sitting flush at y = 0
        const cap = new THREE.Mesh(capGeo, rubberCapMat);
        cap.position.set(px, 0.007, zDir * footSpreadZ);
        root.add(cap);
      }

      // Base post weld sleeve right above foot split
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(outerR * 1.24, outerR * 1.24, 0.036, 12),
        weldCollarMat,
      );
      sleeve.position.set(px, legClearanceY + 0.02, 0);
      root.add(sleeve);
    }

    // 5. Interlocking side couplers: 2 downward L-hooks on LEFT post, 2 receiver loops on RIGHT post
    const hookHeights = [h * 0.36, h * 0.74];
    const loopGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.042, 10, 1, true);
    const loopWallMat = new THREE.MeshStandardMaterial({
      color: 0xf4f6f9,
      roughness: 0.34,
      metalness: 0.28,
      side: THREE.DoubleSide,
    });
    for (const hy of hookHeights) {
      // Left post: L-shaped downward hook pin
      const hookCurve = new THREE.CurvePath<THREE.Vector3>();
      hookCurve.add(
        new THREE.LineCurve3(
          new THREE.Vector3(-halfW - outerR * 0.7, hy, 0),
          new THREE.Vector3(-halfW - outerR - 0.032, hy, 0),
        ),
      );
      hookCurve.add(
        new THREE.LineCurve3(
          new THREE.Vector3(-halfW - outerR - 0.032, hy, 0),
          new THREE.Vector3(-halfW - outerR - 0.032, hy - 0.056, 0),
        ),
      );
      const hookGeo = new THREE.TubeGeometry(hookCurve, 8, 0.0065, 8, false);
      const hookMesh = new THREE.Mesh(hookGeo, whiteSteelMat);
      hookMesh.castShadow = true;
      root.add(hookMesh);

      // Right post: cylindrical receiver loop bracket to accept adjacent barricade's hook
      const loopBracket = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.042, 0.018),
        weldCollarMat,
      );
      loopBracket.position.set(halfW + outerR * 0.9, hy - 0.016, 0);
      const loopHole = new THREE.Mesh(loopGeo, loopWallMat);
      loopHole.position.set(halfW + outerR + 0.022, hy - 0.016, 0);
      root.add(loopBracket, loopHole);
    }
  }

  // Decoration 2: AEK Sound PLA 225 Rack Power Plug (rn_image_picker_lib_temp_f31f5384 — red-framed AEK front, blue/white main breaker, 8 rear CH1-CH8 outlets)
  private buildAekPla225(
    root: THREE.Group,
    w: number,
    h: number,
    d: number,
    ampAccentLedMaterials: THREE.MeshStandardMaterial[],
  ): void {
    // 1U matte black steel chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w * 0.90, h * 0.88, d * 0.92), this.matDarkInterior);
    chassis.position.set(0, h * 0.48, -d * 0.02);
    root.add(chassis);

    // Top cover with iconic white/black AEK SOUND & LIGHT banner matching photo
    const topMat = this.matAmpFaces.get('deco_aek_pla225_top') ?? this.matDarkInterior;
    const topBanner = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.86, d * 0.78), topMat);
    topBanner.rotation.x = -Math.PI / 2;
    topBanner.position.set(0, h * 0.925, -d * 0.02);
    root.add(topBanner);

    // Rack mounting ears
    const earZ = d * 0.455;
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.052, h * 0.94, 0.018), this.matDarkInterior);
      ear.position.set(side * (w * 0.474), h * 0.48, earZ);
      root.add(ear);
      for (const sy of [h * 0.24, h * 0.72]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 8), this.matChrome);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(side * (w * 0.476), sy, earZ + 0.01);
        root.add(bolt);
      }
    }

    // Front textured faceplate (PLA 225 + giant AEK yellow-red logo + red frame)
    const faceW = w * 0.89;
    const faceH = h * 0.92;
    const faceY = h * 0.48;
    const faceZ = earZ + 0.005;
    const faceMat = this.matAmpFaces.get('deco_aek_pla225') ?? this.matDarkInterior;
    const face = new THREE.Mesh(new THREE.BoxGeometry(faceW, faceH, 0.016), faceMat);
    face.position.set(0, faceY, faceZ);
    root.add(face);

    const texToX = (tx: number) => (tx / 1024 - 0.5) * faceW;
    const texToY = (ty: number) => faceY + (0.5 - ty / 180) * faceH;

    // Front-left 3-pin universal AC convenience outlet socket
    const frontOutlet = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.052, 0.012), this.matConeSurround);
    frontOutlet.position.set(texToX(66), texToY(82), faceZ + 0.01);
    root.add(frontOutlet);

    // Right-side 3D White & Sky-Blue 2-Pole MAIN BREAKER switch (matching photo!)
    const breakerBody = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.082, 0.022), this.matGlossWhite);
    breakerBody.position.set(texToX(902), texToY(90), faceZ + 0.014);
    root.add(breakerBody);

    const breakerToggle = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.072, 0.026), this.matSpeakonBlue);
    breakerToggle.position.set(texToX(876), texToY(90), faceZ + 0.024);
    breakerToggle.rotation.y = -0.18;
    root.add(breakerToggle);

    // Subtle green power-active pilot indicator LED beside MAIN BREAKER
    const pilotMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 2.0,
      roughness: 0.15,
      toneMapped: false,
    });
    pilotMat.userData.baseHex = 0x22c55e;
    ampAccentLedMaterials.push(pilotMat);
    const pilotLed = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), pilotMat);
    pilotLed.position.set(texToX(828), texToY(90), faceZ + 0.011);
    root.add(pilotLed);

    // Rear panel: 8 physical recessed 3-pin AC power outlets (CH1..CH8) + heavy AC power cord gland on left
    const rearZ = -d * 0.485;
    const cordGland = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.045, 12), this.matConeSurround);
    cordGland.rotation.x = Math.PI / 2;
    cordGland.position.set(-w * 0.39, h * 0.48, rearZ - 0.018);
    root.add(cordGland);

    const outletGeo = new THREE.BoxGeometry(0.056, 0.056, 0.016);
    const slotGeo = new THREE.BoxGeometry(0.006, 0.016, 0.008);
    for (let ch = 0; ch < 8; ch++) {
      const ox = -w * 0.27 + ch * (w * 0.095);
      const outlet = new THREE.Mesh(outletGeo, this.matConeSurround);
      outlet.position.set(ox, h * 0.48, rearZ);
      root.add(outlet);
      for (const sx of [-0.012, 0.012]) {
        const slot = new THREE.Mesh(slotGeo, this.matDarkInterior);
        slot.position.set(ox + sx, h * 0.50, rearZ - 0.008);
        root.add(slot);
      }
    }
  }

  // =========================================================================
  // Model เซ็ตแอดเนย (4 Separate Cabinets from image_c7347828.png)
  // =========================================================================

  // Helper: Magnet-outward 12" cast-basket driver assembly for Add Noey Impact & Fad subs
  private buildAddNoeyMagnetOutDriver(radius: number, motorForwardSign: 1 | -1): THREE.Group {
    const drv = new THREE.Group();
    const coneGroup = new THREE.Group();

    // Recessed ribbed paper cone behind basket (animated along Z)
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.94, radius * 0.44, 24, 1, true),
      this.matConePaper,
    );
    cone.rotation.x = motorForwardSign * (-Math.PI / 2);
    cone.position.z = -motorForwardSign * (radius * 0.24);
    coneGroup.add(cone);

    const surround = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.84, radius * 0.96, 24),
      this.matConeSurround,
    );
    if (motorForwardSign < 0) surround.rotation.y = Math.PI;
    surround.position.z = -motorForwardSign * (radius * 0.42);
    coneGroup.add(surround);

    // 10 Curved aluminum cast-basket spider ribs sweeping from mounting ring to magnet motor
    for (let s = 0; s < 10; s++) {
      const ang = (s / 10) * Math.PI * 2;
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 0.075, radius * 0.56, radius * 0.06),
        this.matCastBasket,
      );
      const midR = radius * 0.62;
      spoke.position.set(
        Math.cos(ang) * midR,
        Math.sin(ang) * midR,
        -motorForwardSign * (radius * 0.14),
      );
      spoke.rotation.z = ang + Math.PI / 2 + 0.14;
      spoke.rotation.x = motorForwardSign * -0.45 * Math.sin(ang);
      coneGroup.add(spoke);
    }

    // Outer cast mounting ring
    const outerRing = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.98, radius * 0.98, 0.024, 24, 1, true),
      this.matCastBasket,
    );
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.z = -motorForwardSign * (radius * 0.4);
    coneGroup.add(outerRing);

    // Double-stacked ferrite magnet motor facing outward
    const magR = radius * 0.48;
    const ferrite1 = new THREE.Mesh(
      new THREE.CylinderGeometry(magR, magR, radius * 0.16, 24),
      this.matFerriteMagnet,
    );
    ferrite1.rotation.x = Math.PI / 2;
    ferrite1.position.z = motorForwardSign * (radius * 0.02);
    coneGroup.add(ferrite1);

    const spacerPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(magR * 0.96, magR * 0.96, radius * 0.04, 24),
      this.matAluminumTrim,
    );
    spacerPlate.rotation.x = Math.PI / 2;
    spacerPlate.position.z = motorForwardSign * (radius * 0.12);
    coneGroup.add(spacerPlate);

    const ferrite2 = new THREE.Mesh(
      new THREE.CylinderGeometry(magR * 0.94, magR * 0.94, radius * 0.13, 24),
      this.matFerriteMagnet,
    );
    ferrite2.rotation.x = Math.PI / 2;
    ferrite2.position.z = motorForwardSign * (radius * 0.205);
    coneGroup.add(ferrite2);

    // T-yoke chrome rear pole plate + Full SYSTEM gold crest decal + center cooling vent
    const backPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(magR * 0.9, magR * 0.9, 0.018, 24),
      this.matAddNoeyFullSystemBadge,
    );
    backPlate.rotation.x = motorForwardSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    backPlate.position.z = motorForwardSign * (radius * 0.275);
    coneGroup.add(backPlate);

    const poleVent = new THREE.Mesh(
      new THREE.CylinderGeometry(magR * 0.2, magR * 0.2, 0.024, 14),
      this.matDarkInterior,
    );
    poleVent.rotation.x = Math.PI / 2;
    poleVent.position.z = motorForwardSign * (radius * 0.282);
    coneGroup.add(poleVent);

    drv.add(coneGroup);
    return drv;
  }

  // 1. Add Noey Dual 12" Impact Sub (ตู้กระแทกคู่ 12" · image_c7347828.png bottom center)
  private buildAddNoeyImpactDual12(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const wall = 0.036;
    const centerPortW = w * 0.22;
    const bayW = (w - centerPortW - wall * 4) * 0.5;

    // Rear sealed chamber & top/bottom horizontal slabs
    const rearBox = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * 0.44), this.matAddNoeySlate);
    rearBox.position.set(0, h / 2, -d * 0.28);
    root.add(rearBox);

    const topBoard = new THREE.Mesh(new THREE.BoxGeometry(w, wall, d * 0.56), this.matAddNoeySlate);
    topBoard.position.set(0, h - wall * 0.5, d * 0.22);
    const botBoard = new THREE.Mesh(new THREE.BoxGeometry(w, wall, d * 0.56), this.matAddNoeySlate);
    botBoard.position.set(0, wall * 0.5, d * 0.22);
    root.add(topBoard, botBoard);

    // Outer side walls + inner port divider walls
    for (const side of [-1, 1]) {
      const outerWall = new THREE.Mesh(new THREE.BoxGeometry(wall, h, d * 0.56), this.matAddNoeySlate);
      outerWall.position.set(side * (w * 0.5 - wall * 0.5), h / 2, d * 0.22);
      root.add(outerWall);

      const innerWall = new THREE.Mesh(new THREE.BoxGeometry(wall * 0.9, h, d * 0.56), this.matAddNoeySlate);
      innerWall.position.set(side * (centerPortW * 0.5 + wall * 0.45), h / 2, d * 0.22);
      root.add(innerWall);
    }

    // Center vertical dual-slot chamber with notched inner vane (visible in zoom_center_sub_bright)
    const portBack = new THREE.Mesh(new THREE.BoxGeometry(centerPortW, h - wall * 2, 0.04), this.matDarkInterior);
    portBack.position.set(0, h / 2, -d * 0.04);
    root.add(portBack);

    const centerVane = new THREE.Mesh(new THREE.BoxGeometry(0.028, h - wall * 2, d * 0.44), this.matAddNoeySlate);
    centerVane.position.set(0, h / 2, d * 0.22);
    root.add(centerVane);

    // Left & Right front speaker bays with perimeter silver hex bolts + magnet-outward 12" woofers
    const boltGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.014, 6);
    boltGeo.rotateX(Math.PI / 2);

    for (const side of [-1, 1]) {
      const bayCenterX = side * (centerPortW * 0.5 + wall * 0.9 + bayW * 0.5);

      // Angled internal V-baffle mounting panel inside each bay
      const bayBacking = new THREE.Mesh(new THREE.BoxGeometry(bayW, h - wall * 2, 0.036), this.matDarkInterior);
      bayBacking.position.set(bayCenterX, h / 2, d * 0.02);
      root.add(bayBacking);

      // Magnet-outward 12" cast-frame driver facing +Z
      const drv = this.buildAddNoeyMagnetOutDriver(Math.min(bayW, h - wall * 2) * 0.44, 1);
      drv.position.set(bayCenterX, h * 0.5, d * 0.27);
      root.add(drv);
      cones.push(drv);

      // Crisp perimeter silver hex screws along top, bottom, and side border frames
      const xLeft = bayCenterX - bayW * 0.5 - wall * 0.35;
      const xRight = bayCenterX + bayW * 0.5 + wall * 0.35;
      for (let i = 0; i < 5; i++) {
        const bx = xLeft + (i / 4) * (xRight - xLeft);
        for (const by of [wall * 0.5, h - wall * 0.5]) {
          const bolt = new THREE.Mesh(boltGeo, this.matAluminumTrim);
          bolt.position.set(bx, by, d * 0.502);
          root.add(bolt);
        }
      }
      for (let j = 1; j <= 3; j++) {
        const by = wall + (j / 4) * (h - wall * 2);
        for (const bx of [xLeft, xRight]) {
          const bolt = new THREE.Mesh(boltGeo, this.matAluminumTrim);
          bolt.position.set(bx, by, d * 0.502);
          root.add(bolt);
        }
      }
    }

    this.addSideHandles(root, w, h, d);
  }

  // 2. Add Noey Dual 12" Fad Bandpass Sub (ตู้ฟาด 12" · image_c7347828.png bottom left)
  private buildAddNoeyFadDual12(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const wall = 0.036;

    // Rear & side acoustic chambers
    const rearBox = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * 0.68), this.matAddNoeySlate);
    rearBox.position.set(0, h / 2, -d * 0.16);
    root.add(rearBox);

    const topStrip = new THREE.Mesh(new THREE.BoxGeometry(w, wall, d * 0.32), this.matAddNoeySlate);
    topStrip.position.set(0, h - wall * 0.5, d * 0.34);
    const botStrip = new THREE.Mesh(new THREE.BoxGeometry(w, wall, d * 0.32), this.matAddNoeySlate);
    botStrip.position.set(0, wall * 0.5, d * 0.34);
    root.add(topStrip, botStrip);

    for (const side of [-1, 1]) {
      const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(wall, h, d * 0.32), this.matAddNoeySlate);
      sidePanel.position.set(side * (w * 0.5 - wall * 0.5), h / 2, d * 0.34);
      root.add(sidePanel);
    }

    // Extruded front baffle with iconic central rounded-corner rectangular horn mouth
    const fw = w;
    const fh = h;
    const frontShape = new THREE.Shape();
    frontShape.moveTo(-fw * 0.5, -fh * 0.5);
    frontShape.lineTo(fw * 0.5, -fh * 0.5);
    frontShape.lineTo(fw * 0.5, fh * 0.5);
    frontShape.lineTo(-fw * 0.5, fh * 0.5);
    frontShape.closePath();

    const winW = w * 0.26;
    const winH = h * 0.72;
    const rCorner = 0.045;
    const winHole = new THREE.Path();
    winHole.moveTo(-winW * 0.5 + rCorner, -winH * 0.5);
    winHole.lineTo(winW * 0.5 - rCorner, -winH * 0.5);
    winHole.absarc(winW * 0.5 - rCorner, -winH * 0.5 + rCorner, rCorner, -Math.PI / 2, 0, false);
    winHole.lineTo(winW * 0.5, winH * 0.5 - rCorner);
    winHole.absarc(winW * 0.5 - rCorner, winH * 0.5 - rCorner, rCorner, 0, Math.PI / 2, false);
    winHole.lineTo(-winW * 0.5 + rCorner, winH * 0.5);
    winHole.absarc(-winW * 0.5 + rCorner, winH * 0.5 - rCorner, rCorner, Math.PI / 2, Math.PI, false);
    winHole.lineTo(-winW * 0.5, -winH * 0.5 + rCorner);
    winHole.absarc(-winW * 0.5 + rCorner, -winH * 0.5 + rCorner, rCorner, Math.PI, Math.PI * 1.5, false);
    frontShape.holes.push(winHole);

    const frontBaffle = new THREE.Mesh(
      new THREE.ExtrudeGeometry(frontShape, {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.006,
        bevelSegments: 2,
      }),
      this.matAddNoeySlate,
    );
    frontBaffle.position.set(0, h / 2, d * 0.464);
    root.add(frontBaffle);

    // Dark center throat chamber + vertical splitter vane
    const centerBack = new THREE.Mesh(new THREE.BoxGeometry(winW * 1.3, winH, 0.04), this.matDarkInterior);
    centerBack.position.set(0, h / 2, d * 0.16);
    root.add(centerBack);

    const centerDivider = new THREE.Mesh(new THREE.BoxGeometry(0.024, winH * 0.98, d * 0.28), this.matAddNoeySlate);
    centerDivider.position.set(0, h / 2, d * 0.31);
    root.add(centerDivider);

    // Dual opposing 12" drivers inside left & right inner walls facing inward into the central horn mouth
    for (const side of [-1, 1]) {
      const innerDrv = this.buildAddNoeyMagnetOutDriver(h * 0.36, 1);
      innerDrv.rotation.y = side * (-Math.PI / 2);
      innerDrv.position.set(side * (winW * 0.48), h * 0.5, d * 0.32);
      root.add(innerDrv);
      cones.push(innerDrv);
    }

    this.addSideHandles(root, w, h, d);
  }

  // 3. Add Noey Midlow 12" Ported Cabinet (ตู้ Midlow 12" · image_c7347828.png Row 1)
  private buildAddNoeyMidlow12(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const wall = 0.026;
    const portH = h * 0.21;
    const upperH = h - portH;

    // Rear solid body + top/side outer walls
    const rearBody = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * 0.84), this.matAddNoeySlate);
    rearBody.position.set(0, h / 2, -d * 0.08);
    root.add(rearBody);

    // Recessed speaker baffle in upper 78% + lower rectangular bass-reflex port opening
    const upperCenterY = portH + upperH * 0.5;
    const portCenterY = portH * 0.5 + wall * 0.35;

    const topLip = new THREE.Mesh(new THREE.BoxGeometry(w, wall, d * 0.16), this.matAddNoeySlate);
    topLip.position.set(0, h - wall * 0.5, d * 0.42);
    const midBridge = new THREE.Mesh(new THREE.BoxGeometry(w, wall * 0.9, d * 0.16), this.matAddNoeySlate);
    midBridge.position.set(0, portH + wall * 0.35, d * 0.42);
    const botLip = new THREE.Mesh(new THREE.BoxGeometry(w, wall * 0.8, d * 0.16), this.matAddNoeySlate);
    botLip.position.set(0, wall * 0.4, d * 0.42);
    root.add(topLip, midBridge, botLip);

    for (const side of [-1, 1]) {
      const sideLip = new THREE.Mesh(new THREE.BoxGeometry(wall, h, d * 0.16), this.matAddNoeySlate);
      sideLip.position.set(side * (w * 0.5 - wall * 0.5), h / 2, d * 0.42);
      root.add(sideLip);
    }

    // Dark recessed rectangular slot port cavity at bottom
    const portHole = new THREE.Mesh(
      new THREE.BoxGeometry(w - wall * 2.1, portH - wall * 0.7, 0.06),
      this.matDarkInterior,
    );
    portHole.position.set(0, portCenterY, d * 0.36);
    root.add(portHole);

    // 12" Midlow speaker driver in upper bay with gold Full SYSTEM dustcap
    const wooferBay = new THREE.Mesh(new THREE.BoxGeometry(w - wall * 2, upperH - wall * 1.4, 0.03), this.matDarkInterior);
    wooferBay.position.set(0, upperCenterY, d * 0.35);
    root.add(wooferBay);

    const drvR = Math.min(w - wall * 2.2, upperH - wall * 1.6) * 0.46;
    const coneGroup = new THREE.Group();
    coneGroup.position.set(0, upperCenterY, d * 0.37);

    const surround = new THREE.Mesh(new THREE.RingGeometry(drvR * 0.84, drvR * 0.98, 28), this.matConeSurround);
    surround.position.z = 0.025;
    coneGroup.add(surround);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(drvR * 0.88, 0.07, 28, 1, true), this.matConePaper);
    cone.rotation.x = -Math.PI / 2;
    cone.position.z = 0.005;
    coneGroup.add(cone);

    const dustcap = new THREE.Mesh(
      new THREE.CylinderGeometry(drvR * 0.28, drvR * 0.3, 0.018, 20),
      this.matAddNoeyFullSystemBadge,
    );
    dustcap.rotation.x = Math.PI / 2;
    dustcap.position.z = 0.014;
    coneGroup.add(dustcap);

    root.add(coneGroup);
    cones.push(coneGroup);
  }

  // 4. Add Noey Martin 8" Mid-High Cabinet (ตู้ Martin 8" · image_c7347828.png Middle 2 Rows)
  private buildAddNoeyMartin8(root: THREE.Group, w: number, h: number, d: number, cones: THREE.Object3D[]): void {
    const wall = 0.024;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * 0.88), this.matAddNoeySlate);
    body.position.set(0, h / 2, -d * 0.06);
    root.add(body);

    // Front recessed dark bay behind Martin chamfered corner-port baffle
    const bayBack = new THREE.Mesh(new THREE.BoxGeometry(w - wall * 2, h - wall * 2, 0.04), this.matDarkInterior);
    bayBack.position.set(0, h / 2, d * 0.38);
    root.add(bayBack);

    // Outer perimeter rim around front face
    const topRim = new THREE.Mesh(new THREE.BoxGeometry(w, wall, d * 0.12), this.matAddNoeySlate);
    topRim.position.set(0, h - wall * 0.5, d * 0.44);
    const botRim = new THREE.Mesh(new THREE.BoxGeometry(w, wall, d * 0.12), this.matAddNoeySlate);
    botRim.position.set(0, wall * 0.5, d * 0.44);
    root.add(topRim, botRim);
    for (const side of [-1, 1]) {
      const sideRim = new THREE.Mesh(new THREE.BoxGeometry(wall, h, d * 0.12), this.matAddNoeySlate);
      sideRim.position.set(side * (w * 0.5 - wall * 0.5), h / 2, d * 0.44);
      root.add(sideRim);
    }

    // Signature Martin 4 diagonal corner chamfer ribs creating triangular corner bass ports
    const innerSpan = Math.min(w, h) - wall * 2;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const diag = new THREE.Mesh(
          new THREE.BoxGeometry(innerSpan * 0.34, 0.018, d * 0.11),
          this.matAddNoeySlate,
        );
        diag.position.set(sx * innerSpan * 0.37, h * 0.5 + sy * innerSpan * 0.37, d * 0.435);
        diag.rotation.z = sx * sy * (Math.PI / 4);
        root.add(diag);
      }
    }

    // 8" Mid-High Woofer + Full SYSTEM gold crest dustcap
    const drvR = innerSpan * 0.43;
    const coneGroup = new THREE.Group();
    coneGroup.position.set(0, h * 0.5, d * 0.39);

    const surround = new THREE.Mesh(new THREE.RingGeometry(drvR * 0.82, drvR * 0.98, 24), this.matConeSurround);
    surround.position.z = 0.022;
    coneGroup.add(surround);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(drvR * 0.86, 0.06, 24, 1, true), this.matConePaper);
    cone.rotation.x = -Math.PI / 2;
    cone.position.z = 0.004;
    coneGroup.add(cone);

    const dustcap = new THREE.Mesh(
      new THREE.CylinderGeometry(drvR * 0.3, drvR * 0.32, 0.016, 18),
      this.matAddNoeyFullSystemBadge,
    );
    dustcap.rotation.x = Math.PI / 2;
    dustcap.position.z = 0.014;
    coneGroup.add(dustcap);

    root.add(coneGroup);
    cones.push(coneGroup);
  }

  // 5. Sculpted 3D Neon Sign: NEXON WARTECH (image_286c7f53.png)
  private buildNexonWartechNeonSign(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);

    // Normalized design coordinate box: x in [-1.40..+1.40] (span 2.80), y in [0..1.32]
    const sx = w / 2.8;
    const sy = h / 1.32;
    const casingDepth = Math.max(0.055, d * 0.48);
    const faceDepth = Math.max(0.018, d * 0.12);

    const casingMat = new THREE.MeshStandardMaterial({
      color: 0x161922,
      roughness: 0.45,
      metalness: 0.65,
    });
    const neonWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xeef6ff,
      emissiveIntensity: isGhost ? 0.9 : 2.15,
      roughness: 0.16,
      metalness: 0.05,
      toneMapped: false,
    });
    const neonRedMat = new THREE.MeshStandardMaterial({
      color: 0xff2222,
      emissive: 0xff0d0d,
      emissiveIntensity: isGhost ? 0.95 : 2.35,
      roughness: 0.18,
      metalness: 0.08,
      toneMapped: false,
    });
    const neonAmberMat = new THREE.MeshStandardMaterial({
      color: 0xffd22b,
      emissive: 0xff8c00,
      emissiveIntensity: isGhost ? 0.9 : 2.2,
      roughness: 0.18,
      metalness: 0.08,
      toneMapped: false,
    });

    const signGroup = new THREE.Group();
    signGroup.scale.set(sx, sy, 1);

    const addChannelShape = (shape: THREE.Shape, frontMat: THREE.MeshStandardMaterial, zShift = 0) => {
      const bodyGeo = new THREE.ExtrudeGeometry(shape, {
        depth: casingDepth,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.007,
        bevelSegments: 2,
      });
      const bodyMesh = new THREE.Mesh(bodyGeo, casingMat);
      bodyMesh.position.z = -casingDepth * 0.5 + zShift;
      signGroup.add(bodyMesh);

      const faceGeo = new THREE.ExtrudeGeometry(shape, {
        depth: faceDepth,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.002,
        bevelSegments: 1,
      });
      const faceMesh = new THREE.Mesh(faceGeo, frontMat);
      faceMesh.position.z = casingDepth * 0.5 + 0.002 + zShift;
      faceMesh.userData.noShadow = true;
      signGroup.add(faceMesh);
    };

    const polyShape = (pts: Array<[number, number]>, holes: Array<Array<[number, number]>> = []): THREE.Shape => {
      const s = new THREE.Shape();
      s.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
      s.closePath();
      for (const hPts of holes) {
        const hp = new THREE.Path();
        hp.moveTo(hPts[0][0], hPts[0][1]);
        for (let i = 1; i < hPts.length; i++) hp.lineTo(hPts[i][0], hPts[i][1]);
        hp.closePath();
        s.holes.push(hp);
      }
      return s;
    };

    // Subtle slim dark steel base support feet at y = 0 so sign stands solidly
    for (const fx of [-0.95, 0.95]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.036, Math.max(0.18, d * 0.9)), casingMat);
      foot.position.set(fx, 0.018, 0);
      signGroup.add(foot);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.1, 0.055), casingMat);
      strut.position.set(fx, 0.06, -casingDepth * 0.25);
      signGroup.add(strut);
    }

    // 1. Giant Signature Red X with Upper & Lower Sweeping Racing Wing Bars (NEXON)
    // Ribbon A (\): Left top wing -> diagonal down-right -> Right bottom wing
    addChannelShape(
      polyShape([
        [-1.36, 1.24],
        [-0.08, 1.18],
        [0.14, 0.72],
        [1.34, 0.60],
        [1.34, 0.52],
        [0.04, 0.62],
        [-0.18, 1.07],
        [-1.36, 1.17],
      ]),
      neonRedMat,
      0.012,
    );
    // Ribbon B (/): Left bottom wing -> diagonal up-right -> Right top wing
    addChannelShape(
      polyShape([
        [-1.36, 0.72],
        [-0.16, 0.62],
        [0.06, 1.16],
        [1.34, 1.10],
        [1.34, 1.02],
        [0.16, 1.05],
        [-0.06, 0.52],
        [-1.36, 0.64],
      ]),
      neonRedMat,
      0.012,
    );

    // 2. White Channel Letters "N" "E" (left) and "O" "N" (right)
    const mkWhiteN = (cx: number, cy: number) => {
      // N built cleanly as sleek angular polygon
      addChannelShape(
        polyShape([
          [cx - 0.18, cy - 0.16],
          [cx - 0.09, cy - 0.16],
          [cx - 0.07, cy + 0.05],
          [cx + 0.05, cy - 0.16],
          [cx + 0.16, cy - 0.16],
          [cx + 0.20, cy + 0.16],
          [cx + 0.11, cy + 0.16],
          [cx + 0.09, cy - 0.04],
          [cx - 0.03, cy + 0.16],
          [cx - 0.14, cy + 0.16],
        ]),
        neonWhiteMat,
        0.004,
      );
    };

    // Left N & E
    mkWhiteN(-1.12, 0.93);
    addChannelShape(
      polyShape([
        [-0.84, 0.77],
        [-0.46, 0.77],
        [-0.45, 0.85],
        [-0.73, 0.85],
        [-0.72, 0.90],
        [-0.48, 0.90],
        [-0.47, 0.97],
        [-0.71, 0.97],
        [-0.70, 1.02],
        [-0.43, 1.02],
        [-0.42, 1.09],
        [-0.80, 1.09],
      ]),
      neonWhiteMat,
      0.004,
    );

    // Right O & N
    addChannelShape(
      polyShape(
        [
          [0.34, 0.75],
          [0.74, 0.73],
          [0.80, 0.84],
          [0.78, 0.98],
          [0.68, 1.05],
          [0.36, 1.06],
          [0.29, 0.96],
          [0.30, 0.82],
        ],
        [
          [
            [0.42, 0.82],
            [0.41, 0.97],
            [0.64, 0.96],
            [0.66, 0.81],
          ],
        ],
      ),
      neonWhiteMat,
      0.004,
    );
    mkWhiteN(1.06, 0.88);

    // 3. Bottom Golden-Amber Channel Letters "W A R T E C H" (y: 0.08 .. 0.44)
    const addAmberBox = (pts: Array<[number, number]>, holes: Array<Array<[number, number]>> = []) =>
      addChannelShape(polyShape(pts, holes), neonAmberMat, 0);

    // W
    addAmberBox([
      [-1.33, 0.46],
      [-1.24, 0.46],
      [-1.17, 0.25],
      [-1.11, 0.42],
      [-1.04, 0.42],
      [-0.99, 0.25],
      [-0.91, 0.46],
      [-0.82, 0.46],
      [-0.94, 0.14],
      [-1.02, 0.14],
      [-1.07, 0.30],
      [-1.13, 0.14],
      [-1.21, 0.14],
    ]);
    // A (CCW outer, CW inner triangle cutout)
    addAmberBox(
      [
        [-0.80, 0.14],
        [-0.71, 0.14],
        [-0.67, 0.22],
        [-0.54, 0.22],
        [-0.50, 0.14],
        [-0.41, 0.14],
        [-0.53, 0.46],
        [-0.68, 0.46],
      ],
      [
        [
          [-0.64, 0.28],
          [-0.605, 0.39],
          [-0.57, 0.28],
        ],
      ],
    );
    // R (CCW outer, CW inner D-hole cutout)
    addAmberBox(
      [
        [-0.38, 0.14],
        [-0.29, 0.14],
        [-0.29, 0.25],
        [-0.24, 0.25],
        [-0.14, 0.14],
        [-0.03, 0.14],
        [-0.14, 0.26],
        [-0.07, 0.28],
        [-0.04, 0.38],
        [-0.08, 0.46],
        [-0.38, 0.46],
      ],
      [
        [
          [-0.29, 0.32],
          [-0.29, 0.40],
          [-0.13, 0.40],
          [-0.13, 0.32],
        ],
      ],
    );
    // T
    addAmberBox([
      [0.00, 0.38],
      [0.00, 0.46],
      [0.36, 0.46],
      [0.36, 0.38],
      [0.23, 0.38],
      [0.23, 0.14],
      [0.13, 0.14],
      [0.13, 0.38],
    ]);
    // E
    addAmberBox([
      [0.40, 0.14],
      [0.40, 0.46],
      [0.72, 0.46],
      [0.72, 0.39],
      [0.49, 0.39],
      [0.49, 0.33],
      [0.68, 0.33],
      [0.68, 0.27],
      [0.49, 0.27],
      [0.49, 0.21],
      [0.72, 0.21],
      [0.72, 0.14],
    ]);
    // C
    addAmberBox([
      [0.76, 0.16],
      [0.76, 0.44],
      [0.82, 0.46],
      [1.06, 0.46],
      [1.06, 0.38],
      [0.85, 0.38],
      [0.85, 0.22],
      [1.06, 0.22],
      [1.06, 0.14],
      [0.82, 0.14],
    ]);
    // H
    addAmberBox([
      [1.10, 0.14],
      [1.10, 0.46],
      [1.19, 0.46],
      [1.19, 0.34],
      [1.27, 0.34],
      [1.27, 0.46],
      [1.36, 0.46],
      [1.36, 0.14],
      [1.27, 0.14],
      [1.27, 0.26],
      [1.19, 0.26],
      [1.19, 0.14],
    ]);

    root.add(signGroup);

    let pointLight: THREE.PointLight | undefined;
    if (!isGhost) {
      pointLight = new THREE.PointLight(0xff4d1a, 1.6, 7.0, 1.85);
      pointLight.position.set(0, h * 0.55, d * 1.4);
      root.add(pointLight);
    }

    return {
      type: 'nexon_wartech_neon',
      pointLight,
      lensMats: [neonWhiteMat, neonRedMat, neonAmberMat],
      neonWhiteMat,
      neonRedMat,
      neonAmberMat,
      phaseOffset,
    };
  }

  private buildAekSound3dSign(
    root: THREE.Group,
    instanceId: string,
    w: number,
    h: number,
    d: number,
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);

    // Design space: x in [-1.60 .. +1.60] (span 3.20), y in [0 .. 1.85]
    const sx = w / 3.2;
    const sy = h / 1.85;
    const boardDepth = Math.max(0.06, d * 0.34);
    const letterDepth = Math.max(0.055, d * 0.3);
    const faceDepth = Math.max(0.018, d * 0.1);

    const casingMat = new THREE.MeshStandardMaterial({
      color: 0x111319,
      roughness: 0.42,
      metalness: 0.72,
    });
    const glossyOvalMat = new THREE.MeshPhysicalMaterial({
      color: 0x050608,
      roughness: 0.16,
      metalness: 0.18,
      clearcoat: 0.92,
      clearcoatRoughness: 0.09,
    });
    const chromeTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd4dae3,
      roughness: 0.18,
      metalness: 0.9,
    });
    const aekYellowMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: isGhost ? 0.95 : 2.35,
      roughness: 0.15,
      metalness: 0.05,
      toneMapped: false,
    });
    const aekOrangeMat = new THREE.MeshStandardMaterial({
      color: 0xfdba74,
      emissive: 0xf97316,
      emissiveIntensity: isGhost ? 0.95 : 2.35,
      roughness: 0.15,
      metalness: 0.05,
      toneMapped: false,
    });
    const aekRedMat = new THREE.MeshStandardMaterial({
      color: 0xf87171,
      emissive: 0xef4444,
      emissiveIntensity: isGhost ? 0.95 : 2.45,
      roughness: 0.15,
      metalness: 0.05,
      toneMapped: false,
    });
    const aekHaloMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: isGhost ? 0.55 : 1.45,
      roughness: 0.25,
      metalness: 0.1,
      toneMapped: false,
    });

    const signGroup = new THREE.Group();
    signGroup.scale.set(sx, sy, 1);

    const polyShape = (pts: Array<[number, number]>, holes: Array<Array<[number, number]>> = []): THREE.Shape => {
      const s = new THREE.Shape();
      s.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
      s.closePath();
      for (const hPts of holes) {
        const hp = new THREE.Path();
        hp.moveTo(hPts[0][0], hPts[0][1]);
        for (let i = 1; i < hPts.length; i++) hp.lineTo(hPts[i][0], hPts[i][1]);
        hp.closePath();
        s.holes.push(hp);
      }
      return s;
    };

    // 1. Grounded twin steel stage pedestals & upright rear truss brackets flush at y = 0
    for (const fx of [-0.92, 0.92]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.038, Math.max(0.24, d * 1.1)), casingMat);
      foot.position.set(fx, 0.019, 0);
      signGroup.add(foot);

      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, Math.max(0.14, d * 0.65)), chromeTrimMat);
      collar.position.set(fx, 0.05, -boardDepth * 0.4);
      signGroup.add(collar);

      const post = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.58, 0.068), casingMat);
      post.position.set(fx, 0.31, -boardDepth * 0.55);
      signGroup.add(post);

      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.04), chromeTrimMat);
      brace.position.set(fx, 0.18, -boardDepth * 0.2);
      brace.rotation.x = -0.52;
      signGroup.add(brace);
    }
    const rearCrossBar = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.052, 0.052), chromeTrimMat);
    rearCrossBar.position.set(0, 0.62, -boardDepth * 0.56);
    signGroup.add(rearCrossBar);

    // 2. Signature Glossy Black Oval Backing Board + Chrome Outer Rim + Rear Ambient Halo
    const ovalCx = 0.04;
    const ovalCy = 0.9;
    const ovalRx = 1.46;
    const ovalRy = 0.55;

    const ovalShape = new THREE.Shape();
    ovalShape.absellipse(ovalCx, ovalCy, ovalRx, ovalRy, 0, Math.PI * 2, false, 0);

    const ovalBoardGeo = new THREE.ExtrudeGeometry(ovalShape, {
      depth: boardDepth,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 3,
      curveSegments: 48,
    });
    const ovalBoard = new THREE.Mesh(ovalBoardGeo, glossyOvalMat);
    ovalBoard.position.z = -boardDepth * 0.5;
    signGroup.add(ovalBoard);

    // Brushed metallic outer bezel ring framing the glossy black oval
    const rimOuterShape = new THREE.Shape();
    rimOuterShape.absellipse(ovalCx, ovalCy, ovalRx + 0.022, ovalRy + 0.022, 0, Math.PI * 2, false, 0);
    const rimHole = new THREE.Path();
    rimHole.absellipse(ovalCx, ovalCy, ovalRx - 0.008, ovalRy - 0.008, 0, Math.PI * 2, true, 0);
    rimOuterShape.holes.push(rimHole);

    const rimGeo = new THREE.ExtrudeGeometry(rimOuterShape, {
      depth: boardDepth + 0.016,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 48,
    });
    const rimMesh = new THREE.Mesh(rimGeo, chromeTrimMat);
    rimMesh.position.z = -boardDepth * 0.5 - 0.008;
    signGroup.add(rimMesh);

    // Subtle glowing amber/gold perimeter halo behind the board edge
    const haloOuter = new THREE.Shape();
    haloOuter.absellipse(ovalCx, ovalCy, ovalRx + 0.036, ovalRy + 0.036, 0, Math.PI * 2, false, 0);
    const haloHole = new THREE.Path();
    haloHole.absellipse(ovalCx, ovalCy, ovalRx + 0.004, ovalRy + 0.004, 0, Math.PI * 2, true, 0);
    haloOuter.holes.push(haloHole);
    const haloMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(haloOuter, { depth: 0.014, bevelEnabled: false, curveSegments: 48 }),
      aekHaloMat,
    );
    haloMesh.position.z = -boardDepth * 0.5 - 0.016;
    haloMesh.userData.noShadow = true;
    signGroup.add(haloMesh);

    // 3. Left-side 3D Yellow Orbital Ring + Twin Vivid Orange Flame Ribbons (from images (32).jpeg)
    const addSculptedRibbonTube = (
      pts: Array<[number, number, number]>,
      radii: number[],
      neonMat: THREE.MeshStandardMaterial,
    ) => {
      const curvePts = pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const curve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.45);
      const tubularSegments = 48;
      const radialSegments = 10;
      const tubeGeo = new THREE.TubeGeometry(curve, tubularSegments, 0.038, radialSegments, false);

      // Taper & sculpt radius along ribbon length for sleek aerodynamic flame curves
      const posAttr = tubeGeo.attributes.position as THREE.BufferAttribute;
      const tmp = new THREE.Vector3();
      const center = new THREE.Vector3();
      for (let i = 0; i <= tubularSegments; i++) {
        const t = i / tubularSegments;
        curve.getPointAt(t, center);
        const segFloat = t * (radii.length - 1);
        const idx0 = Math.floor(segFloat);
        const idx1 = Math.min(radii.length - 1, idx0 + 1);
        const localT = segFloat - idx0;
        const scaleFactor = (radii[idx0] * (1 - localT) + radii[idx1] * localT) / 0.038;

        for (let j = 0; j <= radialSegments; j++) {
          const vertIdx = i * (radialSegments + 1) + j;
          tmp.fromBufferAttribute(posAttr, vertIdx);
          tmp.sub(center);
          tmp.x *= scaleFactor;
          tmp.y *= scaleFactor;
          tmp.z *= 0.65 * scaleFactor;
          tmp.add(center);
          posAttr.setXYZ(vertIdx, tmp.x, tmp.y, tmp.z);
        }
      }
      tubeGeo.computeVertexNormals();

      const mesh = new THREE.Mesh(tubeGeo, neonMat);
      mesh.userData.noShadow = true;
      signGroup.add(mesh);

      // Subtle dark rear shadow strip behind the glowing ribbon
      const backingGeo = tubeGeo.clone();
      const backingMesh = new THREE.Mesh(backingGeo, casingMat);
      backingMesh.position.z = -0.024;
      signGroup.add(backingMesh);
    };

    const ribbonFrontZ = boardDepth * 0.5 + 0.022;
    const ribbonBackZ = boardDepth * 0.5 - 0.008;

    // Outer Yellow Orbital Arc wrapping high top-left behind A & sweeping around bottom-left
    addSculptedRibbonTube(
      [
        [-0.36, 1.48, ribbonBackZ],
        [-0.78, 1.7, ribbonBackZ + 0.006],
        [-1.18, 1.76, ribbonFrontZ - 0.004],
        [-1.32, 1.56, ribbonFrontZ],
        [-1.14, 1.24, ribbonFrontZ + 0.006],
        [-0.74, 0.92, ribbonFrontZ + 0.008],
        [-0.3, 0.72, ribbonFrontZ + 0.006],
        [0.08, 0.69, ribbonFrontZ],
        [0.14, 0.84, ribbonBackZ + 0.006],
      ],
      [0.028, 0.042, 0.052, 0.05, 0.046, 0.045, 0.044, 0.04, 0.024],
      aekYellowMat,
    );

    // Outer Orange Flame Swoosh sweeping from 9 o'clock down along bottom-left under A
    addSculptedRibbonTube(
      [
        [-1.31, 1.46, ribbonFrontZ + 0.004],
        [-1.4, 1.15, ribbonFrontZ + 0.006],
        [-1.36, 0.86, ribbonFrontZ + 0.008],
        [-1.08, 0.7, ribbonFrontZ + 0.008],
        [-0.64, 0.67, ribbonFrontZ + 0.006],
        [-0.25, 0.69, ribbonFrontZ + 0.003],
      ],
      [0.018, 0.036, 0.048, 0.046, 0.038, 0.018],
      aekOrangeMat,
    );

    // Inner Orange Flame Curl branching across lower-left inside the black oval
    addSculptedRibbonTube(
      [
        [-1.3, 1.14, ribbonFrontZ + 0.008],
        [-1.16, 0.96, ribbonFrontZ + 0.01],
        [-0.92, 0.81, ribbonFrontZ + 0.01],
        [-0.58, 0.74, ribbonFrontZ + 0.008],
      ],
      [0.022, 0.036, 0.034, 0.02],
      aekOrangeMat,
    );

    // 4. Giant 3D Metallic Chrome-Bordered Channel Letters "A E K"
    const letterZStart = boardDepth * 0.5 + 0.02;
    const addFramedChannelLetter = (
      shape: THREE.Shape,
      faceMat: THREE.MeshStandardMaterial,
      zShift = 0,
    ) => {
      // Dark side metal housing
      const casingGeo = new THREE.ExtrudeGeometry(shape, {
        depth: letterDepth,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.006,
        bevelSegments: 2,
      });
      const casingMesh = new THREE.Mesh(casingGeo, casingMat);
      casingMesh.position.z = letterZStart + zShift;
      signGroup.add(casingMesh);

      // Raised silver/chrome metallic bezel frame around letter edges & holes
      const chromeBezelGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.016,
        bevelSegments: 2,
      });
      const chromeBezelMesh = new THREE.Mesh(chromeBezelGeo, chromeTrimMat);
      chromeBezelMesh.position.z = letterZStart + letterDepth - 0.004 + zShift;
      signGroup.add(chromeBezelMesh);

      // Glowing acrylic face slightly inset & proud of the bezel plane (zero Z-fighting)
      const faceGeo = new THREE.ExtrudeGeometry(shape, {
        depth: faceDepth,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.0015,
        bevelSegments: 1,
      });
      const faceMesh = new THREE.Mesh(faceGeo, faceMat);
      faceMesh.position.z = letterZStart + letterDepth + 0.014 + zShift;
      faceMesh.userData.noShadow = true;
      signGroup.add(faceMesh);
    };

    // Slanted bold "A" (Yellow) — slanted left leg, vertical right column, triangular cutout
    addFramedChannelLetter(
      polyShape(
        [
          [-1.24, 0.83],
          [-0.92, 0.83],
          [-0.8, 0.96],
          [-0.45, 0.96],
          [-0.45, 0.83],
          [-0.24, 0.83],
          [-0.24, 1.49],
          [-0.46, 1.49],
        ],
        [
          [
            [-0.66, 1.11],
            [-0.45, 1.32],
            [-0.45, 1.11],
          ],
        ],
      ),
      aekYellowMat,
      0.012,
    );

    // Bold block "E" (Vivid Orange)
    addFramedChannelLetter(
      polyShape([
        [-0.14, 0.83],
        [0.54, 0.83],
        [0.54, 1.01],
        [0.1, 1.01],
        [0.1, 1.07],
        [0.52, 1.07],
        [0.52, 1.24],
        [0.1, 1.24],
        [0.1, 1.3],
        [0.54, 1.3],
        [0.54, 1.49],
        [-0.14, 1.49],
      ]),
      aekOrangeMat,
      0.006,
    );

    // Bold angular "K" (Fiery Red)
    addFramedChannelLetter(
      polyShape([
        [0.59, 0.83],
        [0.82, 0.83],
        [0.82, 1.06],
        [1.11, 0.83],
        [1.41, 0.83],
        [1.04, 1.16],
        [1.42, 1.49],
        [1.12, 1.49],
        [0.82, 1.22],
        [0.82, 1.49],
        [0.59, 1.49],
      ]),
      aekRedMat,
      0.009,
    );

    // 5. Crisp High-DPI Glowing "Sound & Light" Subtitle Plaque below E K
    const subCanvas = document.createElement('canvas');
    subCanvas.width = 1024;
    subCanvas.height = 192;
    const ctx = subCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, subCanvas.width, subCanvas.height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 116px "Impact", "Arial Black", "Noto Sans", sans-serif';
      ctx.shadowColor = 'rgba(250, 204, 21, 0.92)';
      ctx.shadowBlur = 20;
      ctx.fillStyle = '#fde047';
      ctx.fillText('Sound & Light', subCanvas.width / 2, subCanvas.height / 2 + 4);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fef08a';
      ctx.fillText('Sound & Light', subCanvas.width / 2, subCanvas.height / 2 + 4);
    }
    const subTex = new THREE.CanvasTexture(subCanvas);
    subTex.colorSpace = THREE.SRGBColorSpace;
    subTex.anisotropy = 4;
    const aekSubMat = new THREE.MeshStandardMaterial({
      map: subTex,
      emissiveMap: subTex,
      color: 0xffffff,
      emissive: 0xfacc15,
      emissiveIntensity: isGhost ? 0.95 : 2.1,
      transparent: true,
      alphaTest: 0.08,
      roughness: 0.2,
      metalness: 0.05,
      toneMapped: false,
    });
    const subMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.21), aekSubMat);
    subMesh.position.set(0.73, 0.67, boardDepth * 0.5 + 0.022);
    subMesh.userData.noShadow = true;
    signGroup.add(subMesh);

    // Subtle metallic rear nameplate badge on back of oval housing
    const rearBadge = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.015), chromeTrimMat);
    rearBadge.position.set(0.04, 0.9, -boardDepth * 0.5 - 0.024);
    signGroup.add(rearBadge);

    root.add(signGroup);

    let pointLight: THREE.PointLight | undefined;
    if (!isGhost) {
      pointLight = new THREE.PointLight(0xfbbf24, 1.7, 7.8, 1.8);
      pointLight.position.set(0, h * 0.52, d * 1.45);
      root.add(pointLight);
    }

    return {
      type: 'aek_sound_3d_neon',
      pointLight,
      lensMats: [aekYellowMat, aekOrangeMat, aekRedMat, aekSubMat, aekHaloMat],
      aekYellowMat,
      aekOrangeMat,
      aekRedMat,
      aekSubMat,
      aekHaloMat,
      phaseOffset,
    };
  }

  // 6. Luminous Thai Neon Text Truss Signs (ชาญชัย วอร์เทค / ★ ฟิล์ม & โฟร์ท ★ / วัยรุ่น เฟอร์นิเจอร์)
  private buildThaiNeonTrussSign(
    root: THREE.Group,
    catalogId:
      | 'deco_neon_sign_chanchai_wartech'
      | 'deco_neon_sign_film_fourth'
      | 'deco_neon_sign_wairun_furniture',
    instanceId: string,
    w: number,
    h: number,
    d: number,
  ): AnimatedLightRig {
    const isGhost = instanceId === 'ghost_preview' || instanceId.startsWith('ghost_slot_');
    const phaseOffset = this.hashInstancePhase(instanceId);

    // Theme glow colors matching the 3 attached TikTok concert photographs
    const theme =
      catalogId === 'deco_neon_sign_chanchai_wartech'
        ? {
            pointHex: 0x22ff55,
            haloHex: 0x00ff66,
            stripLeftHex: 0x22ff55,
            stripRightHex: 0x22ff55,
          }
        : catalogId === 'deco_neon_sign_film_fourth'
          ? {
              pointHex: 0xd946ef,
              haloHex: 0xe879f9,
              stripLeftHex: 0xff66e0,
              stripRightHex: 0xff66e0,
            }
          : {
              pointHex: 0xff4da6,
              haloHex: 0x34d399,
              stripLeftHex: 0xff3b8d,
              stripRightHex: 0x10ff88,
            };

    const alumMat = new THREE.MeshStandardMaterial({
      color: 0xd4dae3,
      roughness: 0.28,
      metalness: 0.84,
    });
    const footMat = new THREE.MeshStandardMaterial({
      color: 0x15181e,
      roughness: 0.72,
      metalness: 0.35,
    });
    const darkMeshMat = new THREE.MeshStandardMaterial({
      color: 0x07090d,
      roughness: 0.9,
      metalness: 0.1,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });

    const trussD = Math.min(0.14, Math.max(0.09, d * 0.48));
    const chordR = 0.014;
    const beamH = 0.11;
    const topBeamY = h - beamH * 0.5 - 0.01;
    const botBeamY = beamH * 0.5 + 0.025;
    const midH = topBeamY - botBeamY;

    // 1. Compact dark steel mounting base feet resting flush at y = 0
    const footDepth = Math.max(0.28, d);
    const footGeo = new THREE.BoxGeometry(0.18, 0.028, footDepth);
    for (const fx of [-w * 0.44, w * 0.44]) {
      const foot = new THREE.Mesh(footGeo, footMat);
      foot.position.set(fx, 0.014, 0);
      foot.castShadow = true;
      foot.receiveShadow = true;
      root.add(foot);
    }

    // 2. Top & bottom horizontal aluminum box-truss beams (4 chords each)
    const hChordGeo = new THREE.CylinderGeometry(chordR, chordR, w, 10);
    hChordGeo.rotateZ(Math.PI / 2);
    for (const beamY of [topBeamY, botBeamY]) {
      for (const yOff of [-beamH * 0.42, beamH * 0.42]) {
        for (const zOff of [-trussD * 0.42, trussD * 0.42]) {
          const chord = new THREE.Mesh(hChordGeo, alumMat);
          chord.position.set(0, beamY + yOff, zOff);
          chord.castShadow = true;
          root.add(chord);
        }
      }
    }

    // 3. Left & right vertical aluminum end columns
    const vPostGeo = new THREE.CylinderGeometry(chordR * 0.95, chordR * 0.95, midH + beamH, 10);
    for (const xSide of [-1, 1]) {
      const px = xSide * (w * 0.5 - chordR * 1.4);
      for (const zOff of [-trussD * 0.42, trussD * 0.42]) {
        const post = new THREE.Mesh(vPostGeo, alumMat);
        post.position.set(px, (topBeamY + botBeamY) * 0.5, zOff);
        post.castShadow = true;
        root.add(post);
      }
    }

    // 4. Instanced diagonal zig-zag lacing struts across top & bottom truss beams (authentic stage truss detail)
    const segCount = Math.max(8, Math.round(w / 0.28));
    const segW = w / segCount;
    const diagLen = Math.hypot(segW, beamH * 0.84);
    const diagGeo = new THREE.CylinderGeometry(0.0062, 0.0062, diagLen, 6);
    const diagInst = new THREE.InstancedMesh(diagGeo, alumMat, segCount * 4);
    const dummy = new THREE.Object3D();
    let di = 0;
    for (const beamY of [topBeamY, botBeamY]) {
      for (const zOff of [-trussD * 0.42, trussD * 0.42]) {
        for (let i = 0; i < segCount; i++) {
          const cx = -w * 0.5 + (i + 0.5) * segW;
          const slopeSign = i % 2 === 0 ? 1 : -1;
          dummy.position.set(cx, beamY, zOff);
          dummy.rotation.set(0, 0, slopeSign * Math.atan2(segW, beamH * 0.84));
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          diagInst.setMatrixAt(di++, dummy.matrix);
        }
      }
    }
    diagInst.instanceMatrix.needsUpdate = true;
    root.add(diagInst);

    // Subtle vertical inner cross-braces behind lettering for authentic concert truss look
    const innerBraceGeo = new THREE.CylinderGeometry(0.007, 0.007, midH, 6);
    for (let i = 1; i <= 3; i++) {
      const bx = -w * 0.5 + (i / 4) * w;
      const brace = new THREE.Mesh(innerBraceGeo, alumMat);
      brace.position.set(bx, (topBeamY + botBeamY) * 0.5, 0);
      root.add(brace);
    }

    // 5. Recessed dark mesh backing panel so bright neon text pops sharply even in bright daylight
    const backMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.94, midH * 0.86),
      darkMeshMat,
    );
    backMesh.position.set(0, (topBeamY + botBeamY) * 0.5, -0.004);
    const backMeshRear = backMesh.clone();
    backMeshRear.rotation.y = Math.PI;
    backMeshRear.position.z = 0.004;
    root.add(backMesh, backMeshRear);

    // 6. Front & Rear High-DPI Transparent Glowing Neon Text Planes + Additive Halo Bloom Layers
    const signTex = this.matAmpFaces.get(catalogId)?.map ?? null;
    const neonFaceMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: signTex,
      emissive: 0xffffff,
      emissiveMap: signTex,
      emissiveIntensity: isGhost ? 0.9 : 2.35,
      transparent: true,
      alphaTest: 0.02,
      roughness: 0.14,
      metalness: 0.05,
      toneMapped: false,
    });
    const haloMat = new THREE.MeshStandardMaterial({
      color: theme.haloHex,
      map: signTex,
      emissive: theme.haloHex,
      emissiveMap: signTex,
      emissiveIntensity: isGhost ? 0.45 : 1.45,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      roughness: 0.2,
      metalness: 0,
      toneMapped: false,
    });

    const panelW = w * 0.97;
    const panelH = Math.max(0.68, h * 0.92);
    const panelY = (topBeamY + botBeamY) * 0.5;
    const faceGeo = new THREE.PlaneGeometry(panelW, panelH);

    const frontFace = new THREE.Mesh(faceGeo, neonFaceMat);
    frontFace.position.set(0, panelY, trussD * 0.5 + 0.018);
    frontFace.userData.noShadow = true;

    const rearFace = new THREE.Mesh(faceGeo, neonFaceMat);
    rearFace.rotation.y = Math.PI;
    rearFace.position.set(0, panelY, -(trussD * 0.5 + 0.018));
    rearFace.userData.noShadow = true;

    const frontHalo = new THREE.Mesh(faceGeo, haloMat);
    frontHalo.position.set(0, panelY, trussD * 0.5 + 0.008);
    frontHalo.scale.set(1.015, 1.035, 1);
    frontHalo.userData.noShadow = true;

    const rearHalo = new THREE.Mesh(faceGeo, haloMat);
    rearHalo.rotation.y = Math.PI;
    rearHalo.position.set(0, panelY, -(trussD * 0.5 + 0.008));
    rearHalo.scale.set(1.015, 1.035, 1);
    rearHalo.userData.noShadow = true;

    root.add(frontHalo, rearHalo, frontFace, rearFace);

    // 7. Bottom LED Uplight Wash Bars matching stage uplighting seen in the TikTok photos
    const washLeftMat = new THREE.MeshStandardMaterial({
      color: theme.stripLeftHex,
      emissive: theme.stripLeftHex,
      emissiveIntensity: isGhost ? 0.6 : 2.1,
      roughness: 0.2,
      toneMapped: false,
    });
    const washRightMat = new THREE.MeshStandardMaterial({
      color: theme.stripRightHex,
      emissive: theme.stripRightHex,
      emissiveIntensity: isGhost ? 0.6 : 2.1,
      roughness: 0.2,
      toneMapped: false,
    });

    if (catalogId === 'deco_neon_sign_film_fourth') {
      // 4 bright white-magenta rectangular uplight blocks along bottom chord matching photo!
      const blockGeo = new THREE.BoxGeometry(0.28, 0.095, trussD * 1.15);
      for (const bx of [-w * 0.3, -w * 0.12, w * 0.12, w * 0.3]) {
        const blk = new THREE.Mesh(blockGeo, washLeftMat);
        blk.position.set(bx, botBeamY + 0.02, 0);
        blk.userData.noShadow = true;
        root.add(blk);
      }
    } else if (catalogId === 'deco_neon_sign_wairun_furniture') {
      // Split hot-pink (left "วัยรุ่น") and neon emerald-green (right "เฟอร์นิเจอร์") wash bars
      const barGeo = new THREE.BoxGeometry(w * 0.34, 0.042, trussD * 0.9);
      const leftBar = new THREE.Mesh(barGeo, washLeftMat);
      leftBar.position.set(-w * 0.26, botBeamY - 0.004, 0);
      leftBar.userData.noShadow = true;
      const rightBar = new THREE.Mesh(w > 0 ? new THREE.BoxGeometry(w * 0.52, 0.042, trussD * 0.9) : barGeo, washRightMat);
      rightBar.position.set(w * 0.18, botBeamY - 0.004, 0);
      rightBar.userData.noShadow = true;
      root.add(leftBar, rightBar);
    } else {
      // Crisp neon-green LED accent strip hugging inner bottom truss chord
      const greenStrip = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.92, 0.024, trussD * 0.55),
        washLeftMat,
      );
      greenStrip.position.set(0, botBeamY + beamH * 0.44, 0);
      greenStrip.userData.noShadow = true;
      root.add(greenStrip);
    }

    // 8. Real Stage PointLight Casting Colored Neon Glow onto Nearby Trusses & Speakers
    let pointLight: THREE.PointLight | undefined;
    if (!isGhost) {
      pointLight = new THREE.PointLight(theme.pointHex, 1.75, 8.2, 1.75);
      pointLight.position.set(0, panelY, trussD * 1.4 + 0.45);
      root.add(pointLight);
    }

    // Reuse existing beat-reactive 'aek_sound_3d_neon' lighting loop cleanly
    return {
      type: 'aek_sound_3d_neon',
      pointLight,
      lensMats: [neonFaceMat, haloMat, washLeftMat, washRightMat],
      aekYellowMat: neonFaceMat,
      aekOrangeMat: washLeftMat,
      aekSubMat: washRightMat,
      aekHaloMat: haloMat,
      phaseOffset,
    };
  }
}
