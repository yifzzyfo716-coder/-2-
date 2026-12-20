import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import {
  type CullCategory,
  type DistanceCullDistances,
  evaluateDistanceCullVisibility,
} from './distanceCulling';
import {
  AUDIO_SHOP_LAYOUT,
  BEACH_ICE_RINK_LAYOUT,
  BOONTERM_LAYOUT,
  CANAL2_BRIDGE_LAYOUT,
  CANAL2_RIVER_LAYOUT,
  CANAL_BRIDGE_LAYOUT,
  CANAL_RIVER_LAYOUT,
  COMMERCIAL_DISTRICT_LAYOUT,
  MADE_TO_ORDER_RESTAURANT_LAYOUT,
  PUBLIC_PARK_LAYOUT,
  PA_SPEAKER_TOWER_LAYOUT,
  RICE_FIELD_BRIDGE_LAYOUT,
  RICE_FIELD_ZONE_LAYOUT,
  ROAD_TUNNEL_LAYOUT,
  ROADSIDE_CAMPAIGN_BANNER_LAYOUT,
  RURAL_VILLAGE_LAYOUT,
  VEHICLE_BUILD_ZONE,
  VEHICLE_WAREHOUSE_FOOTPRINT,
  VEHICLE_WAREHOUSE_LAYOUT,
  VILLAGE_BATHING_JAR_SPOTS,
  VILLAGE_WINTER_NPC_SPECS,
  WAREHOUSE_BUILD_ZONE,
  WAREHOUSE_CENTER_BANNER_LAYOUT,
  WAT_NA_KHOK_LAYOUT,
  WAT_REAR_RIVER_LAYOUT,
  type VillageJarSpeakerInput,
  beachRoadCenterX,
  bridge2DeckHeightAt,
  bridgeDeckHeightAt,
  canal2CenterZ,
  canalCenterZ,
  computeCrumpledRoadsideBannerOffset,
  computeIceSkaterPose,
  computeJetSkiOrbitPose,
  computeSnowSweeperRoadPose,
  computeSunMoonCyclePose,
  computeTerrainMeshY,
  computeVillageJarLidVibration,
  computeVillageWinterActivityPose,
  computeVinylBannerVertexOffset,
  computeWarehouseNeonState,
  generateRiceClumpPositions,
  getChristmasHolidayState,
  getRoadsideFourTubeLightCoords,
  getWatRoadsidePoleCoords,
  getWatWallPalmLightCoords,
  groundHeightAt,
  isPointInCommercialDistrict,
  isPointInRestaurantDistrict,
  isPointInRiceFieldWorkZone,
  isPointInRuralVillageZone,
  isPointInsidePublicPark,
  isPointInsideVehicleWarehouse,
  isPointInsideWatNaKhokCompound,
  isPointNearAnyRoadCorridor,
  isPointOnCanal2Bridge,
  isPointOnCanalBridge,
  isPointOnRiceFieldBridge,
  rearRiverCenterX,
  riceFieldBridgeDeckHeightAt,
  watRoadCenterX,
} from './catalog';
import {
  createAudioShopSellerNpc,
  createDetailedJetSkiRider,
  createSevenElevenStaffNpc,
  createVillageWinterNpc,
  updateJetSkiRiderRig,
  updateJetSkiRiderSkatingPose,
  updateSellerNpcAnimation,
  updateSevenElevenStaffAnimation,
  updateVillageWinterNpcAnimation,
  type CharacterRig,
  type JetSkiRiderRig,
  type VillageWinterNpcRig,
} from './characterModel';
import { SpeakerModelFactory } from './speakerModels';
import type { ProceduralTexturePack } from './textures';
import type { ActiveWeather, AudioMeterSnapshot, WeatherMode } from './types';
import { buildVehicleVisualRig } from './vehicleModels';

export interface RiceFieldWorldHandles {
  update: (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    inZone: boolean,
  ) => {
    nearestClumpId: number | null;
    nearRipeClump: boolean;
    ripeCount: number;
    totalClumps: number;
  };
  harvestClump: (clumpId: number) => boolean;
  getClumpPosition: (clumpId: number) => { x: number; z: number } | null;
}

export interface WorldHandles {
  sky: Sky;
  sunLight: THREE.DirectionalLight;
  rimFillLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  sunHaloSprite: THREE.Sprite;
  sunSecondaryFlare: THREE.Sprite;
  sunDirection: THREE.Vector3;
  grassInstanced: THREE.InstancedMesh;
  grassMaxCount: number;
  rainPoints: THREE.Points;
  oceanMesh: THREE.Mesh;
  canalWaterMesh: THREE.Mesh;
  canal2WaterMesh: THREE.Mesh;
  parkLogoMesh: THREE.Mesh;
  parkLogoMesh2: THREE.Mesh;
  warehouseLights: THREE.PointLight[];
  sellerNpc: CharacterRig;
  sevenCashierNpc: CharacterRig;
  sevenStockNpc: CharacterRig;
  shopRadioLedMats: THREE.MeshStandardMaterial[];
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  riceField: RiceFieldWorldHandles;
  setSevenElevenDoorTarget: (openTarget: number) => void;
  updateShadowFocus: (focusX: number, focusZ: number) => void;
  updateWarehouseNeon: (
    meter: AudioMeterSnapshot,
    elapsed: number,
    isMusicPlaying: boolean,
  ) => { primaryHex: string; secondaryHex: string; intensity: number };
  updatePaBroadcastVisuals: (isBroadcasting: boolean, elapsed: number) => void;
  updateVillageJarLids: (params: {
    speakers: readonly VillageJarSpeakerInput[];
    isPlaying: boolean;
    sub: number;
    kick?: number;
    drum?: number;
    kickHit?: boolean;
    bassPunchBoost?: number;
    bassBoostActive?: boolean;
    elapsedSec: number;
  }) => number;
  updateWeatherVisuals: (
    weather: ActiveWeather,
    sunGlareEnabled: boolean,
    elapsed: number,
    camera: THREE.Camera,
    gameTimeMinutes?: number,
    weatherMode?: WeatherMode,
    holidayOverrideParam?: string | null,
  ) => void;
  getSnowSweeperPosition: () => { x: number; z: number; speed: number; active: boolean };
  setGrassDensity: (density: number) => void;
  setWorldStreamProgress: (progress01: number) => void;
  setJetSkiTimeOffset: (offsetSec: number) => void;
  updateEnvironmentCulling: (
    playerX: number,
    playerZ: number,
    camX: number,
    camZ: number,
    distances: DistanceCullDistances,
  ) => number;
}

export function buildWorld(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  isSoftwareGl: boolean,
  isMobileDevice = false,
): WorldHandles {
  const colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];

  // 7 progressive world-streaming layer groups for high-angle aerial reveal after server connect
  const streamWaveGroups: THREE.Group[] = Array.from({ length: 7 }, () => new THREE.Group());
  for (const wg of streamWaveGroups) {
    scene.add(wg);
  }
  const waveTargetScene = (waveIdx: number): THREE.Scene =>
    streamWaveGroups[waveIdx] as unknown as THREE.Scene;

  interface EnvironmentCullEntry {
    group: THREE.Group;
    category: CullCategory;
    x: number;
    z: number;
    radius: number;
  }
  const cullEntries: EnvironmentCullEntry[] = [];
  const registerCullGroup = (
    group: THREE.Group,
    category: CullCategory,
    x: number,
    z: number,
    radius: number,
  ): THREE.Group => {
    cullEntries.push({ group, category, x, z, radius });
    return group;
  };
  const cullTarget = (
    waveIdx: number,
    category: CullCategory,
    x: number,
    z: number,
    radius: number,
  ): THREE.Scene => {
    const grp = new THREE.Group();
    streamWaveGroups[waveIdx].add(grp);
    registerCullGroup(grp, category, x, z, radius);
    return grp as unknown as THREE.Scene;
  };

  // === 1. ATMOSPHERIC SKY & LIGHTING ===
  const sky = new Sky();
  sky.scale.setScalar(2600);
  scene.add(sky);

  // Sun placed low in front-right/front-left horizon (-Z) so blinding sun glare shines through pine trees!
  const sunDirection = new THREE.Vector3(0.42, 0.21, -0.88).normalize();

  const sunLight = new THREE.DirectionalLight(0xfff1d6, 3.35);
  sunLight.position.copy(sunDirection).multiplyScalar(140);
  sunLight.castShadow = !isSoftwareGl;
  const shadowSize = isSoftwareGl ? 512 : isMobileDevice ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 340;
  const sd = 62;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.018;
  sunLight.shadow.radius = isMobileDevice ? 1.8 : 2.4;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Cool sky-bounce & rim fill light (non-shadow-casting) for crisp 3D depth on shaded surfaces
  const rimFillLight = new THREE.DirectionalLight(0xbfe0ff, 0.46);
  rimFillLight.position.copy(sunDirection).multiplyScalar(-95);
  rimFillLight.position.y = 42;
  rimFillLight.castShadow = false;
  scene.add(rimFillLight);
  scene.add(rimFillLight.target);

  const hemiLight = new THREE.HemisphereLight(0xb4d8fa, 0x635d42, 1.08);
  scene.add(hemiLight);

  scene.fog = new THREE.FogExp2(0xe6ebe7, 0.00145);

  // Night Sky Starfield + Moon Disc (visible only during weather === 'night')
  const nightSkyGroup = new THREE.Group();
  nightSkyGroup.visible = false;
  const starCount = isSoftwareGl ? 320 : 850;
  const starPos = new Float32Array(starCount * 3);
  const starCols = new Float32Array(starCount * 3);
  const tmpStarCol = new THREE.Color();
  for (let i = 0; i < starCount; i++) {
    const u = ((i * 7919) % 1000) / 1000;
    const v = ((i * 6271 + 313) % 1000) / 1000;
    const theta = u * Math.PI * 2;
    const phi = Math.acos(0.12 + v * 0.86);
    const rad = 1120;
    starPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = rad * Math.cos(phi);
    starPos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
    const tint = (i % 5 === 0) ? 0xbae6fd : (i % 7 === 0) ? 0xfef3c7 : 0xf8fafc;
    tmpStarCol.setHex(tint);
    starCols[i * 3] = tmpStarCol.r;
    starCols[i * 3 + 1] = tmpStarCol.g;
    starCols[i * 3 + 2] = tmpStarCol.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCols, 3));
  const starMat = new THREE.PointsMaterial({
    size: isSoftwareGl ? 3.2 : 2.6,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    fog: false,
  });
  nightSkyGroup.add(new THREE.Points(starGeo, starMat));

  const moonDir = new THREE.Vector3(-0.35, 0.45, -0.82).normalize();
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(20, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xeaf4ff, fog: false }),
  );
  moonMesh.position.copy(moonDir).multiplyScalar(820);
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.sunHalo,
      color: 0x9ec5ff,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.45,
      fog: false,
    }),
  );
  moonHalo.scale.set(140, 140, 1);
  moonHalo.position.copy(moonMesh.position);
  nightSkyGroup.add(moonMesh, moonHalo);
  scene.add(nightSkyGroup);

  // Realistic blinding sun glare halo + secondary lens flare sprite
  const sunHaloMat = new THREE.SpriteMaterial({
    map: tex.sunHalo,
    color: 0xfff7df,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    opacity: 0.98,
  });
  const sunHaloSprite = new THREE.Sprite(sunHaloMat);
  sunHaloSprite.scale.set(220, 220, 1);
  sunHaloSprite.position.copy(sunDirection).multiplyScalar(620);
  scene.add(sunHaloSprite);

  const sunFlareMat = new THREE.SpriteMaterial({
    map: tex.sunHalo,
    color: 0xffd796,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    opacity: 0.42,
  });
  const sunSecondaryFlare = new THREE.Sprite(sunFlareMat);
  sunSecondaryFlare.scale.set(65, 65, 1);
  scene.add(sunSecondaryFlare);

  // === 2. SCULPTED EXPANDED TERRAIN (Park Spawn -> Enlarged Warehouse -> Canal & Bridge -> Far Wat Khok Nao -> Beach) ===
  const terrainSize = 980;
  const segs = isSoftwareGl ? 128 : 168;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cGrass = new THREE.Color(0x7d8f4d);
  const cSand = new THREE.Color(0xdcc799);
  const cDirt = new THREE.Color(0x9a8f7a);
  const cRiverMud = new THREE.Color(0x5b5d47);
  const cParkLawn = new THREE.Color(0x699442);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, computeTerrainMeshY(x, z));

    const riverDist = Math.abs(z - canalCenterZ(x));
    const river2Dist = Math.abs(z - canal2CenterZ(x));
    const riceStreamDist =
      z >= RICE_FIELD_BRIDGE_LAYOUT.streamMinZ && z <= RICE_FIELD_BRIDGE_LAYOUT.streamMaxZ
        ? Math.abs(x - RICE_FIELD_BRIDGE_LAYOUT.streamCenterX)
        : 999;
    const rearRiverDist =
      z >= WAT_REAR_RIVER_LAYOUT.riverMinZ && z <= WAT_REAR_RIVER_LAYOUT.riverMaxZ
        ? Math.abs(x - rearRiverCenterX(z))
        : 999;
    if (riverDist < CANAL_RIVER_LAYOUT.halfWidth + 5) {
      const bankMix = Math.min(1, Math.max(0, (CANAL_RIVER_LAYOUT.halfWidth + 5 - riverDist) / 7));
      tmpColor.copy(cGrass).lerp(cRiverMud, bankMix);
    } else if (river2Dist < CANAL2_RIVER_LAYOUT.halfWidth + 4.5) {
      const bankMix2 = Math.min(1, Math.max(0, (CANAL2_RIVER_LAYOUT.halfWidth + 4.5 - river2Dist) / 6));
      tmpColor.copy(cGrass).lerp(cRiverMud, bankMix2);
    } else if (riceStreamDist < RICE_FIELD_BRIDGE_LAYOUT.streamHalfWidth + 4.5) {
      const bankMixRice = Math.min(
        1,
        Math.max(0, (RICE_FIELD_BRIDGE_LAYOUT.streamHalfWidth + 4.5 - riceStreamDist) / 6),
      );
      tmpColor.copy(cGrass).lerp(cRiverMud, bankMixRice);
    } else if (rearRiverDist < WAT_REAR_RIVER_LAYOUT.riverHalfWidth + 4.5) {
      const bankMixRear = Math.min(
        1,
        Math.max(0, (WAT_REAR_RIVER_LAYOUT.riverHalfWidth + 4.5 - rearRiverDist) / 6),
      );
      tmpColor.copy(cGrass).lerp(cRiverMud, bankMixRear);
    } else if (isPointInsidePublicPark(x, z)) {
      tmpColor.copy(cParkLawn);
    } else if (z > 188) {
      const beachMix = Math.min(1, Math.max(0, (z - 188) / 36));
      tmpColor.copy(cGrass).lerp(cSand, beachMix);
    } else if (Math.hypot(x, z + 2) < 30) {
      tmpColor.copy(cDirt).lerp(cGrass, 0.35);
    } else {
      tmpColor.copy(cGrass);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  const winterColors = new Float32Array(posAttr.count * 3);
  const cWinterSnow = new THREE.Color(0xf4f9ff);
  const cWinterShore = new THREE.Color(0xdbeafe);
  const cWinterBank = new THREE.Color(0xcbd5e1);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    if (z > 194) {
      const mix = Math.min(1, Math.max(0, (z - 194) / 36));
      tmpColor.copy(cWinterSnow).lerp(cWinterShore, mix);
    } else if (Math.abs(z - canalCenterZ(x)) < 20 || Math.abs(z - canal2CenterZ(x)) < 16) {
      tmpColor.copy(cWinterSnow).lerp(cWinterBank, 0.55);
    } else {
      tmpColor.copy(cWinterSnow);
    }
    winterColors[i * 3] = tmpColor.r;
    winterColors[i * 3 + 1] = tmpColor.g;
    winterColors[i * 3 + 2] = tmpColor.b;
  }
  const summerColorAttr = new THREE.BufferAttribute(colors, 3);
  const winterColorAttr = new THREE.BufferAttribute(winterColors, 3);
  terrainGeo.setAttribute('color', summerColorAttr);
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    map: tex.groundGrass,
    bumpMap: tex.groundGrassBump,
    bumpScale: 0.08,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  streamWaveGroups[0].add(terrainMesh);

  // Expanded flat concrete speaker-building plaza right in front of the 46m-wide warehouse
  const yardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.warehouseConcrete,
    roughness: 0.88,
    metalness: 0.05,
  });
  const yardSlab = new THREE.Mesh(new THREE.BoxGeometry(58, 0.18, 29.4), yardMat);
  yardSlab.position.set(0, -0.05, 4.8);
  yardSlab.receiveShadow = true;
  streamWaveGroups[0].add(yardSlab);

  // Rural curved asphalt road + continuous galvanized steel W-beam guardrails (เหล็กราวกั้น) + curve chevrons & guide posts
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.asphaltRoad,
    roughness: 0.85,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const guardrailSteelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.34,
    metalness: 0.78,
    side: THREE.DoubleSide,
  });
  const guardrailPostMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.55,
    metalness: 0.65,
  });
  const reflectorAmberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const guidePostWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 });
  const guidePostBlackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const chevronBoardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.curveChevronSign,
    roughness: 0.4,
  });

  const buildRuralRoadWithGuardrails = (
    points: THREE.Vector3[],
    width: number,
    yOffset: number,
    guardrailRanges: Array<{ startT: number; endT: number; sides: Array<-1 | 1> }>,
    chevronTs: Array<{ t: number; side: -1 | 1 }>,
    skipBridgeGuardrails = false,
  ) => {
    const curve = new THREE.CatmullRomCurve3(points);
    const samples = Math.max(isSoftwareGl ? 58 : 84, points.length * (isSoftwareGl ? 4 : 6));
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const pt = curve.getPoint(t);
      const tan = curve.getTangent(t);
      const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize().multiplyScalar(width * 0.5);

      let hL: number;
      let hR: number;
      if (
        skipBridgeGuardrails &&
        pt.z <= CANAL_BRIDGE_LAYOUT.rampSouthZ + 4 &&
        pt.z >= CANAL_BRIDGE_LAYOUT.rampNorthZ - 4
      ) {
        // Strictly lock road centerline and cross-slope to Canal Bridge 1 axis (x = -116)
        pt.x = CANAL_BRIDGE_LAYOUT.centerX;
        side.set(width * 0.5, 0, 0);
        const bridgeY =
          pt.z <= CANAL_BRIDGE_LAYOUT.rampSouthZ && pt.z >= CANAL_BRIDGE_LAYOUT.rampNorthZ
            ? bridgeDeckHeightAt(pt.z)
            : 0;
        hL = bridgeY;
        hR = bridgeY;
      } else if (
        skipBridgeGuardrails &&
        pt.z <= CANAL2_BRIDGE_LAYOUT.rampSouthZ + 4 &&
        pt.z >= CANAL2_BRIDGE_LAYOUT.rampNorthZ - 4
      ) {
        // Strictly lock road centerline and cross-slope to Canal Bridge 2 axis (x = -132)
        pt.x = CANAL2_BRIDGE_LAYOUT.centerX;
        side.set(width * 0.5, 0, 0);
        const bridge2Y =
          pt.z <= CANAL2_BRIDGE_LAYOUT.rampSouthZ && pt.z >= CANAL2_BRIDGE_LAYOUT.rampNorthZ
            ? bridge2DeckHeightAt(pt.z)
            : 0;
        hL = bridge2Y;
        hR = bridge2Y;
      } else if (
        Math.abs(pt.z - RICE_FIELD_BRIDGE_LAYOUT.centerZ) < 6 &&
        pt.x <= RICE_FIELD_BRIDGE_LAYOUT.rampEastX + 4 &&
        pt.x >= RICE_FIELD_BRIDGE_LAYOUT.rampWestX - 4
      ) {
        // Strictly lock West Overpass Bridge road deck elevation and cross-slope along z = 15
        pt.z = RICE_FIELD_BRIDGE_LAYOUT.centerZ;
        side.set(0, 0, -width * 0.5);
        const westBridgeY =
          pt.x <= RICE_FIELD_BRIDGE_LAYOUT.rampEastX && pt.x >= RICE_FIELD_BRIDGE_LAYOUT.rampWestX
            ? riceFieldBridgeDeckHeightAt(pt.x)
            : 0;
        hL = westBridgeY;
        hR = westBridgeY;
      } else {
        hL = groundHeightAt(pt.x - side.x, pt.z - side.z);
        hR = groundHeightAt(pt.x + side.x, pt.z + side.z);
      }
      const lift = Math.max(yOffset, 0.11);

      const pL = new THREE.Vector3(pt.x - side.x, hL + lift, pt.z - side.z);
      const pR = new THREE.Vector3(pt.x + side.x, hR + lift, pt.z + side.z);

      positions.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
      uvs.push(0, t * 28, 1, t * 28);

      if (i < samples) {
        const base = i * 2;
        // Counter-clockwise top-facing (+Y) normals
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, asphaltMat);
    mesh.receiveShadow = true;
    streamWaveGroups[1].add(mesh);

    // Collect instanced transforms for posts, amber reflectors, and Thai roadside guide posts
    const railGroup = new THREE.Group();
    const postTransforms: Array<{ x: number; y: number; z: number; rotY: number }> = [];
    const reflTransforms: Array<{ x: number; y: number; z: number }> = [];
    const guideTransforms: Array<{ x: number; y: number; z: number }> = [];

    for (const range of guardrailRanges) {
      const segCount = Math.max(12, Math.round((range.endT - range.startT) * (isSoftwareGl ? 56 : 84)));
      for (const sideSign of range.sides) {
        let railCenterPts: THREE.Vector3[] = [];
        const flushRailStrip = () => {
          if (railCenterPts.length < 2) {
            railCenterPts = [];
            return;
          }
          for (const railHeightOff of [0.1, -0.1]) {
            const ribbonPos: number[] = [];
            const ribbonIdx: number[] = [];
            const halfH = 0.088;
            for (let i = 0; i < railCenterPts.length; i++) {
              const p = railCenterPts[i];
              ribbonPos.push(
                p.x, p.y + railHeightOff + halfH, p.z,
                p.x, p.y + railHeightOff - halfH, p.z,
              );
              if (i < railCenterPts.length - 1) {
                const b = i * 2;
                ribbonIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
              }
            }
            const rGeo = new THREE.BufferGeometry();
            rGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribbonPos, 3));
            rGeo.setIndex(ribbonIdx);
            rGeo.computeVertexNormals();
            const rMesh = new THREE.Mesh(rGeo, guardrailSteelMat);
            rMesh.castShadow = !isSoftwareGl;
            rMesh.receiveShadow = true;
            railGroup.add(rMesh);
          }
          railCenterPts = [];
        };

        for (let s = 0; s <= segCount; s++) {
          const t = range.startT + (s / segCount) * (range.endT - range.startT);
          const pt = curve.getPoint(t);
          const onWestBridgeOrRiceEntry =
            Math.abs(pt.z - RICE_FIELD_BRIDGE_LAYOUT.centerZ) <= 5.5 &&
            (isPointOnRiceFieldBridge(pt.x, pt.z) ||
              (pt.x <= RICE_FIELD_BRIDGE_LAYOUT.rampEastX + 3.5 &&
                pt.x >= RICE_FIELD_BRIDGE_LAYOUT.rampWestX - 3.5) ||
              (sideSign === 1 &&
                pt.x <= RICE_FIELD_ZONE_LAYOUT.maxX + 4 &&
                pt.x >= RICE_FIELD_ZONE_LAYOUT.minX - 4) ||
              (sideSign === 1 &&
                pt.x <= VEHICLE_WAREHOUSE_FOOTPRINT.maxX + 6 &&
                pt.x >= VEHICLE_WAREHOUSE_FOOTPRINT.minX - 6));
          if (
            onWestBridgeOrRiceEntry ||
            (skipBridgeGuardrails &&
              (isPointOnCanalBridge(pt.x, pt.z) ||
                isPointOnCanal2Bridge(pt.x, pt.z) ||
                (pt.z <= CANAL_BRIDGE_LAYOUT.rampSouthZ + 1.2 && pt.z >= CANAL_BRIDGE_LAYOUT.rampNorthZ - 1.2) ||
                (pt.z <= CANAL2_BRIDGE_LAYOUT.rampSouthZ + 1.2 && pt.z >= CANAL2_BRIDGE_LAYOUT.rampNorthZ - 1.2) ||
                (sideSign === -1 && Math.abs(pt.z - WAT_NA_KHOK_LAYOUT.entranceZ) <= 10.5) ||
                Math.abs(pt.z - ROAD_TUNNEL_LAYOUT.centerZ) <= 6.5 ||
                pt.z >= ROAD_TUNNEL_LAYOUT.yardCrossZ - 6.5))
          ) {
            flushRailStrip();
            continue;
          }
          const tan = curve.getTangent(t);
          const sideVec = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
          const gx = pt.x + sideVec.x * sideSign * (width * 0.5 + 0.58);
          const gz = pt.z + sideVec.z * sideSign * (width * 0.5 + 0.58);
          const gy = groundHeightAt(gx, gz);
          railCenterPts.push(new THREE.Vector3(gx, gy + 0.68, gz));

          if (s % 2 === 0) {
            postTransforms.push({ x: gx, y: gy + 0.44, z: gz, rotY: Math.atan2(tan.x, tan.z) });
            if (s % 4 === 0) {
              reflTransforms.push({ x: gx, y: gy + 0.88, z: gz });
            }
          }
        }
        flushRailStrip();
      }
    }

    // Instanced guardrail steel posts
    const dummy = new THREE.Object3D();
    if (postTransforms.length > 0) {
      const postInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.92, 0.11), guardrailPostMat, postTransforms.length);
      postInst.castShadow = !isSoftwareGl;
      postTransforms.forEach((tr, idx) => {
        dummy.position.set(tr.x, tr.y, tr.z);
        dummy.rotation.set(0, tr.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        postInst.setMatrixAt(idx, dummy.matrix);
      });
      postInst.instanceMatrix.needsUpdate = true;
      railGroup.add(postInst);
    }

    // Instanced amber guardrail reflectors
    if (reflTransforms.length > 0) {
      const reflInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.1, 0.06), reflectorAmberMat, reflTransforms.length);
      reflTransforms.forEach((tr, idx) => {
        dummy.position.set(tr.x, tr.y, tr.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        reflInst.setMatrixAt(idx, dummy.matrix);
      });
      reflInst.instanceMatrix.needsUpdate = true;
      railGroup.add(reflInst);
    }

    // Thai black-and-white roadside guide posts (หลักนำทางชนบท) via InstancedMesh
    for (let i = 4; i < samples - 3; i += 6) {
      const t = i / samples;
      const pt = curve.getPoint(t);
      if (
        (Math.abs(pt.z - RICE_FIELD_BRIDGE_LAYOUT.centerZ) <= 5.5 &&
          pt.x <= RICE_FIELD_BRIDGE_LAYOUT.rampEastX + 4.5 &&
          pt.x >= RICE_FIELD_BRIDGE_LAYOUT.rampWestX - 4.5) ||
        (skipBridgeGuardrails &&
          (isPointOnCanalBridge(pt.x, pt.z) ||
            isPointOnCanal2Bridge(pt.x, pt.z) ||
            (pt.z <= CANAL_BRIDGE_LAYOUT.rampSouthZ + 2.5 && pt.z >= CANAL_BRIDGE_LAYOUT.rampNorthZ - 2.5) ||
            (pt.z <= CANAL2_BRIDGE_LAYOUT.rampSouthZ + 2.5 && pt.z >= CANAL2_BRIDGE_LAYOUT.rampNorthZ - 2.5)))
      ) {
        continue;
      }
      const tan = curve.getTangent(t);
      const sideVec = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      for (const sideSign of [-1, 1] as const) {
        if (
          (Math.abs(pt.z - RICE_FIELD_BRIDGE_LAYOUT.centerZ) <= 5.5 &&
            sideSign === 1 &&
            pt.x <= RICE_FIELD_ZONE_LAYOUT.maxX + 4 &&
            pt.x >= RICE_FIELD_ZONE_LAYOUT.minX - 4) ||
          (skipBridgeGuardrails &&
            ((sideSign === -1 && Math.abs(pt.z - WAT_NA_KHOK_LAYOUT.entranceZ) <= 10.5) ||
              Math.abs(pt.z - ROAD_TUNNEL_LAYOUT.centerZ) <= 6.5 ||
              pt.z >= ROAD_TUNNEL_LAYOUT.yardCrossZ - 6.5))
        ) {
          continue;
        }
        const gx = pt.x + sideVec.x * sideSign * (width * 0.5 + 1.35);
        const gz = pt.z + sideVec.z * sideSign * (width * 0.5 + 1.35);
        const gy = groundHeightAt(gx, gz);
        guideTransforms.push({ x: gx, y: gy, z: gz });
      }
    }
    if (guideTransforms.length > 0) {
      const whiteInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.55, 0.16), guidePostWhiteMat, guideTransforms.length);
      const blackInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.28, 0.16), guidePostBlackMat, guideTransforms.length);
      guideTransforms.forEach((tr, idx) => {
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.position.set(tr.x, tr.y + 0.275, tr.z);
        dummy.updateMatrix();
        whiteInst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(tr.x, tr.y + 0.69, tr.z);
        dummy.updateMatrix();
        blackInst.setMatrixAt(idx, dummy.matrix);
      });
      whiteInst.instanceMatrix.needsUpdate = true;
      blackInst.instanceMatrix.needsUpdate = true;
      railGroup.add(whiteInst, blackInst);
    }

    // Yellow-black curve chevron warning signs on scenic rural curves
    const chevronPoleGeo = new THREE.CylinderGeometry(0.045, 0.045, 2.2, 8);
    const chevronBoardGeo = new THREE.BoxGeometry(0.82, 0.82, 0.08);
    for (const ch of chevronTs) {
      const pt = curve.getPoint(ch.t);
      const tan = curve.getTangent(ch.t);
      const sideVec = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      const sx = pt.x + sideVec.x * ch.side * (width * 0.5 + 1.45);
      const sz = pt.z + sideVec.z * ch.side * (width * 0.5 + 1.45);
      const sy = groundHeightAt(sx, sz);

      const post = new THREE.Mesh(chevronPoleGeo, guardrailPostMat);
      post.position.set(sx, sy + 1.1, sz);
      const board = new THREE.Mesh(chevronBoardGeo, chevronBoardMat);
      board.position.set(sx, sy + 2.05, sz);
      board.rotation.y = Math.atan2(-tan.x, -tan.z);
      railGroup.add(post, board);
    }

    streamWaveGroups[1].add(railGroup);
  };

  // 1) Long scenic curved rural asphalt road across Canal Bridge 1 & Canal Bridge 2 -> Huge Far Wat Khok Nao (z: -395) -> North Map Edge (z: -468)
  const watRoadZList = [
    15, 6, -8, -26, -44, -62, -80, -95, -112, -130, -148, -156, -164, -172, -176, -180, -184, -188, -196, -205, -214, -222, -226, -230, -234, -238, -246, -254, -262, -270, -278, -284, -290, -296, -302, -308, -314, -320, -326, -342, -360, -378, -395, -418, -444, -468,
  ];
  const watRoadPts = watRoadZList.map((z) => new THREE.Vector3(watRoadCenterX(z), 0, z));
  buildRuralRoadWithGuardrails(
    watRoadPts,
    6.8,
    0.065,
    [
      { startT: 0.04, endT: 0.20, sides: [-1, 1] }, // Keep tunnel junction at z = -95 open on East (+1)
      { startT: 0.25, endT: 0.80, sides: [-1, 1] },
      { startT: 0.80, endT: 0.87, sides: [1] }, // Open West (-1) side for Wat Na Khok Gate entrance driveway at z = -395
      { startT: 0.87, endT: 0.985, sides: [-1, 1] },
    ],
    [
      { t: 0.14, side: 1 },
      { t: 0.56, side: 1 },
    ],
    true,
  );

  // 2) Long scenic curved rural asphalt road + steel guardrails leading far South to the Beach (ชายหาด)
  const beachRoadPts: THREE.Vector3[] = [];
  for (let z = 15; z <= 216; z += 18) {
    beachRoadPts.push(new THREE.Vector3(beachRoadCenterX(z), 0, z));
  }
  buildRuralRoadWithGuardrails(
    beachRoadPts,
    6.2,
    0.062,
    [{ startT: 0.06, endT: 0.78, sides: [-1, 1] }],
    [
      { t: 0.22, side: -1 },
      { t: 0.56, side: 1 },
      { t: 0.74, side: -1 },
    ],
  );

  // 3) Rural connector road heading East from Warehouse yard (12, 16) to Public Park West gate (66, 42)
  buildRuralRoadWithGuardrails(
    [
      new THREE.Vector3(12, 0, 16),
      new THREE.Vector3(30, 0, 24.7),
      new THREE.Vector3(48, 0, 33.3),
      new THREE.Vector3(66, 0, 42),
    ],
    5.4,
    0.06,
    [{ startT: 0.12, endT: 0.88, sides: [-1, 1] }],
    [],
  );

  // 4) Yard South Cross-Avenue -> West Overpass Bridge (x: -124..-192) -> Golden Rice Field Work Zone -> West Map Edge
  buildRuralRoadWithGuardrails(
    [
      new THREE.Vector3(14, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
      new THREE.Vector3(-12, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
      new THREE.Vector3(-34, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
      new THREE.Vector3(-88, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
      new THREE.Vector3(-118, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
      new THREE.Vector3(-124, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
      new THREE.Vector3(-132, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
      new THREE.Vector3(-140, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
      new THREE.Vector3(-158, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
      new THREE.Vector3(-176, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
      new THREE.Vector3(-184, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
      new THREE.Vector3(-192, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
      new THREE.Vector3(-232, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
      new THREE.Vector3(-280, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
      new THREE.Vector3(-428, 0, ROAD_TUNNEL_LAYOUT.yardCrossZ),
    ],
    6.0,
    0.063,
    [{ startT: 0.16, endT: 0.98, sides: [-1, 1] }],
    [],
  );

  // 5) Public Park East Extension Road out to the East Map Edge (x: 150 -> 428, z = 42), leaving North guardrail open along the Commercial Plaza & Audio Shop parking lot (x = 181..322)
  buildRuralRoadWithGuardrails(
    [
      new THREE.Vector3(150, 0, 42),
      new THREE.Vector3(210, 0, 42),
      new THREE.Vector3(310, 0, 42),
      new THREE.Vector3(428, 0, 42),
    ],
    5.8,
    0.06,
    [
      { startT: 0.02, endT: 0.095, sides: [-1] },
      { startT: 0.635, endT: 0.97, sides: [-1] },
      { startT: 0.03, endT: 0.145, sides: [1] },
      { startT: 0.32, endT: 0.97, sides: [1] },
    ],
    [],
  );

  // 6) Public Park North Spine (z = 0) -> North-West Road Tunnel Bypass (z = -95, 56.8m behind warehouse!) -> Wat Road & West/East Borders
  buildRuralRoadWithGuardrails(
    [
      new THREE.Vector3(108, 0, 0),
      new THREE.Vector3(108, 0, -32),
      new THREE.Vector3(108, 0, -64),
      new THREE.Vector3(108, 0, ROAD_TUNNEL_LAYOUT.centerZ),
      new THREE.Vector3(64, 0, ROAD_TUNNEL_LAYOUT.centerZ),
      new THREE.Vector3(0, 0, ROAD_TUNNEL_LAYOUT.centerZ),
      new THREE.Vector3(watRoadCenterX(ROAD_TUNNEL_LAYOUT.centerZ), 0, ROAD_TUNNEL_LAYOUT.centerZ),
      new THREE.Vector3(-240, 0, ROAD_TUNNEL_LAYOUT.centerZ),
      new THREE.Vector3(-428, 0, ROAD_TUNNEL_LAYOUT.centerZ),
    ],
    6.2,
    0.063,
    [
      { startT: 0.04, endT: 0.44, sides: [-1, 1] },
      { startT: 0.62, endT: 0.98, sides: [-1, 1] },
    ],
    [],
  );
  // East Map Border continuation from (108, -95) -> (428, -95)
  buildRuralRoadWithGuardrails(
    [
      new THREE.Vector3(108, 0, ROAD_TUNNEL_LAYOUT.centerZ),
      new THREE.Vector3(240, 0, ROAD_TUNNEL_LAYOUT.centerZ),
      new THREE.Vector3(428, 0, ROAD_TUNNEL_LAYOUT.centerZ),
    ],
    5.8,
    0.061,
    [{ startT: 0.06, endT: 0.97, sides: [-1, 1] }],
    [],
  );

  // 7) Public Park South Connector (z = 84) -> Beach Coastal East-West Highway (z = 182, x: -428 -> +428)
  buildRuralRoadWithGuardrails(
    [
      new THREE.Vector3(108, 0, 84),
      new THREE.Vector3(108, 0, 128),
      new THREE.Vector3(108, 0, ROAD_TUNNEL_LAYOUT.coastalHighwayZ),
    ],
    5.8,
    0.06,
    [{ startT: 0.06, endT: 0.92, sides: [-1, 1] }],
    [],
  );
  buildRuralRoadWithGuardrails(
    [
      new THREE.Vector3(-428, 0, ROAD_TUNNEL_LAYOUT.coastalHighwayZ),
      new THREE.Vector3(-220, 0, ROAD_TUNNEL_LAYOUT.coastalHighwayZ),
      new THREE.Vector3(beachRoadCenterX(ROAD_TUNNEL_LAYOUT.coastalHighwayZ), 0, ROAD_TUNNEL_LAYOUT.coastalHighwayZ),
      new THREE.Vector3(108, 0, ROAD_TUNNEL_LAYOUT.coastalHighwayZ),
      new THREE.Vector3(260, 0, ROAD_TUNNEL_LAYOUT.coastalHighwayZ),
      new THREE.Vector3(428, 0, ROAD_TUNNEL_LAYOUT.coastalHighwayZ),
    ],
    6.2,
    0.062,
    [{ startT: 0.02, endT: 0.98, sides: [-1, 1] }],
    [],
  );

  // Build lit Concrete Road Tunnel Underpass along the z = -95 bypass road (strictly outside warehouse!)
  const tunnelGroup = cullTarget(1, 'landmark', 0, ROAD_TUNNEL_LAYOUT.centerZ, 38);
  buildRoadTunnel(tunnelGroup, tex, colliders);

  // === 3. ENLARGED OPEN-BAY SPEAKER WAREHOUSE + VEHICLE BUILD WAREHOUSE ===
  const warehouseLights: THREE.PointLight[] = [];
  const warehouseNeonMats: THREE.MeshStandardMaterial[] = [];
  const speakerWarehouseGroup = cullTarget(2, 'landmark', 0, -24, 34);
  const buildZoneVisuals = buildSpeakerWarehouse(
    speakerWarehouseGroup,
    tex,
    colliders,
    warehouseLights,
    warehouseNeonMats,
  );
  const vehicleWarehouseGroup = cullTarget(
    2,
    'landmark',
    VEHICLE_WAREHOUSE_LAYOUT.centerX,
    VEHICLE_WAREHOUSE_LAYOUT.centerZ,
    28,
  );
  const vehicleZoneVisuals = buildVehicleWarehouse(vehicleWarehouseGroup, tex, colliders);

  // === 4. SCENIC CANALS & WALKABLE CONCRETE-STEEL ARCH BRIDGES (สะพาน 1 และ สะพาน 2 วัดโคกนาว) ===
  const canal1NormalTex = tex.waterNormal.clone();
  canal1NormalTex.repeat.set(46, 4);
  canal1NormalTex.needsUpdate = true;
  const canal2NormalTex = tex.waterNormal.clone();
  canal2NormalTex.repeat.set(46, 3.5);
  canal2NormalTex.needsUpdate = true;
  const canal1DetailGroup = cullTarget(
    1,
    'landmark',
    CANAL_BRIDGE_LAYOUT.centerX,
    (CANAL_BRIDGE_LAYOUT.rampSouthZ + CANAL_BRIDGE_LAYOUT.rampNorthZ) * 0.5,
    58,
  );
  const { canalWaterMesh } = buildCanalAndBridge(
    waveTargetScene(1),
    tex,
    colliders,
    canal1NormalTex,
    canal1DetailGroup,
  );
  const canal2DetailGroup = cullTarget(
    1,
    'landmark',
    CANAL2_BRIDGE_LAYOUT.centerX,
    (CANAL2_BRIDGE_LAYOUT.rampSouthZ + CANAL2_BRIDGE_LAYOUT.rampNorthZ) * 0.5,
    52,
  );
  const { canal2WaterMesh } = buildCanal2AndBridge(
    waveTargetScene(1),
    tex,
    colliders,
    canal2NormalTex,
    canal2DetailGroup,
  );

  // === 4B. WEST OVERPASS BRIDGE PAST VEHICLE WAREHOUSE & GOLDEN RICE PADDY PART-TIME WORK ZONE ===
  const riceStreamNormalTex = tex.waterNormal.clone();
  riceStreamNormalTex.repeat.set(3.5, 22);
  riceStreamNormalTex.needsUpdate = true;
  const riceBridgeGroup = cullTarget(
    1,
    'landmark',
    RICE_FIELD_BRIDGE_LAYOUT.streamCenterX,
    5,
    78,
  );
  const { riceStreamWaterMesh } = buildRiceFieldBridgeAndStream(
    riceBridgeGroup,
    tex,
    colliders,
    riceStreamNormalTex,
    isSoftwareGl,
  );
  const riceFieldGroup = cullTarget(
    2,
    'landmark',
    RICE_FIELD_ZONE_LAYOUT.centerX,
    RICE_FIELD_ZONE_LAYOUT.centerZ,
    52,
  );
  const riceFieldHandles = buildRiceFieldWorkZone(
    riceFieldGroup,
    tex,
    colliders,
    isSoftwareGl,
  );

  // === 5. GRAND EXPANDED PUBLIC PARK (สวนสาธารณะขนาดใหญ่) + TWIN ENDLESS SPINNING LOGO MONUMENTS ===
  const parkCullGroup = cullTarget(
    2,
    'landmark',
    PUBLIC_PARK_LAYOUT.centerX,
    PUBLIC_PARK_LAYOUT.centerZ,
    PUBLIC_PARK_LAYOUT.radius + 8,
  );
  const {
    logoMesh: parkLogoMesh,
    logoMesh2: parkLogoMesh2,
    updateParkEffects,
    setSnowMode: setParkSnowMode,
  } = buildPublicPark(parkCullGroup, tex, colliders);

  // === 6. HUGE RELOCATED WAT KHOK NAO (วัดโคกนาวขนาดใหญ่) + BEHIND-TEMPLE NATURAL CANAL & ROADSIDE LIGHTS ===
  const watFlagWaveUniform = { value: 0 };
  const watComplexGroup = cullTarget(
    4,
    'landmark',
    WAT_NA_KHOK_LAYOUT.complexX + 14,
    WAT_NA_KHOK_LAYOUT.complexZ,
    88,
  );
  const watRoadPolesGroup = cullTarget(4, 'landmark', -135, -260, 165);
  buildWatKhokNao(watComplexGroup, tex, colliders, watFlagWaveUniform, watRoadPolesGroup);
  const rearRiverCullGroup = cullTarget(
    4,
    'landmark',
    WAT_REAR_RIVER_LAYOUT.riverCenterXBase,
    (WAT_REAR_RIVER_LAYOUT.riverMinZ + WAT_REAR_RIVER_LAYOUT.riverMaxZ) * 0.5,
    96,
  );
  const rearRiverHandles = buildWatRearRiverWater(rearRiverCullGroup, tex, isSoftwareGl);
  const festivalLightCullGroup = cullTarget(4, 'landmark', -135, -295, 175);
  const festivalLightHandles = buildRoadsideFestivalLights(
    festivalLightCullGroup,
    colliders,
    isSoftwareGl,
  );

  // === 6C. RURAL VILLAGE NEAR WAT KHOK NAO + LATTICE PA SPEAKER TOWER (หอกระจายข่าว) + ANIMATED CHICKENS ===
  const villageCullGroup = cullTarget(
    5,
    'landmark',
    RURAL_VILLAGE_LAYOUT.centerX,
    RURAL_VILLAGE_LAYOUT.centerZ,
    58,
  );
  const villageHandles = buildRuralVillageAndPaTower(villageCullGroup, tex, colliders, isSoftwareGl);

  // === 6D. CRUMPLED ROADSIDE CAMPAIGN BANNER ("4 ห้าม 3 ต้อง" · องค์ปกครองอำเภอ นาโคก) ===
  const roadsideBannerCullGroup = cullTarget(
    3,
    'landmark',
    ROADSIDE_CAMPAIGN_BANNER_LAYOUT.x,
    ROADSIDE_CAMPAIGN_BANNER_LAYOUT.z,
    14,
  );
  const roadsideBannerHandles = buildRoadsideCampaignBanner(
    roadsideBannerCullGroup,
    colliders,
    isSoftwareGl,
  );

  // === 6B. DISTANT AUDIO EQUIPMENT SHOP (ร้านขายเครื่องเสียง) & SURROUNDING COMMERCIAL DISTRICT (เซเว่น, อาคารพาณิชย์, ลานจอดรถ, ต้นไม้) ===
  const audioShopCullGroup = cullTarget(
    3,
    'landmark',
    AUDIO_SHOP_LAYOUT.centerX,
    AUDIO_SHOP_LAYOUT.centerZ,
    26,
  );
  const { sellerNpc, shopRadioLedMats, vinylBannerGroup } = buildAudioEquipmentShop(
    audioShopCullGroup,
    tex,
    colliders,
  );
  const commercialCullGroup = cullTarget(3, 'landmark', 249, 21, 76);
  const {
    sevenDoorLeft,
    sevenDoorRight,
    sevenSensorLedMat,
    sevenCashierNpc,
    sevenStockNpc,
  } = buildCommercialDistrictEnvironment(commercialCullGroup, tex, colliders);
  const restaurantCullGroup = cullTarget(
    3,
    'landmark',
    MADE_TO_ORDER_RESTAURANT_LAYOUT.centerX,
    MADE_TO_ORDER_RESTAURANT_LAYOUT.centerZ,
    26,
  );
  const restaurantHandles = buildMadeToOrderRestaurant(
    restaurantCullGroup,
    tex,
    colliders,
    isSoftwareGl,
  );
  let sevenDoorTarget = 0;
  let sevenDoorCurrent = 0;
  const setSevenElevenDoorTarget = (openTarget: number) => {
    sevenDoorTarget = Math.max(0, Math.min(1, openTarget));
  };

  // === 5. FAR DISTANT BEACH & ANIMATED SHIMMERING OCEAN ===
  const oceanGeo = new THREE.PlaneGeometry(1900, 440, 48, 24);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanNormalTex = tex.waterNormal.clone();
  oceanNormalTex.repeat.set(64, 20);
  oceanNormalTex.needsUpdate = true;
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x166d8d,
    normalMap: oceanNormalTex,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.08,
    metalness: 0.68,
    envMapIntensity: 1.25,
    transparent: true,
    opacity: 0.93,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(240, -0.82, 435);
  oceanMesh.receiveShadow = true;
  streamWaveGroups[0].add(oceanMesh);

  // Coastal palm trees & patrolling offshore Jet Skis / Winter Sea-Ice Skating Rink
  const beachPalmsHandles = buildBeachPalms(waveTargetScene(5), registerCullGroup);
  const offshoreJetSkiCullGroup = cullTarget(5, 'landmark', 0, 272, 130);
  const offshoreJetSkiHandles = buildOffshoreJetSkis(offshoreJetSkiCullGroup, tex, isSoftwareGl);

  // === 6. TALL PINE FOREST & MOSSY BOULDERS (Matching SPOILER_Screenshots) ===
  const pineForestHandles = buildPineForestAndRocks(
    waveTargetScene(6),
    tex,
    colliders,
    registerCullGroup,
  );

  // === 7. LUSH MULTI-BLADE INSTANCED GRASS TUFTS (SPATIALLY CHUNKED FOR DISTANCE CULLING) ===
  const grassMaxCount = isSoftwareGl ? 2200 : 4800;
  // Build a 3-crossed-blade lush grass tuft BufferGeometry (much richer than single cones!)
  const tuftVerts: number[] = [];
  const tuftNorms: number[] = [];
  const bladeAngles = [0, Math.PI / 3, (Math.PI * 2) / 3];
  for (const ang of bladeAngles) {
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const w = 0.22;
    const h = 0.62;
    const tilt = 0.08;
    // Triangle blade leaning slightly outward
    tuftVerts.push(
      -w * ca, 0, -w * sa,
      w * ca, 0, w * sa,
      tilt * sa, h, -tilt * ca,
    );
    tuftNorms.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
  }
  const grassGeo = new THREE.BufferGeometry();
  grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(tuftVerts, 3));
  grassGeo.setAttribute('normal', new THREE.Float32BufferAttribute(tuftNorms, 3));
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  interface GrassSample {
    x: number;
    y: number;
    z: number;
    rotY: number;
    sx: number;
    sy: number;
    sz: number;
    h: number;
    s: number;
    l: number;
  }
  const GRASS_CELL_SIZE = 80;
  const grassCellBuckets = new Map<string, GrassSample[]>();
  const dummy = new THREE.Object3D();
  const grassColor = new THREE.Color();
  let placedGrass = 0;
  let attempts = 0;

  while (placedGrass < grassMaxCount && attempts < grassMaxCount * 5) {
    attempts++;
    const angle = Math.random() * Math.PI * 2;
    const rad = 16 + Math.random() * 210;
    const gx = Math.cos(angle) * rad;
    const gz = Math.sin(angle) * rad - 40;

    if (Math.abs(gx) < 28 && gz > -42 && gz < 18) continue;
    if (
      gx >= VEHICLE_WAREHOUSE_FOOTPRINT.minX - 5 &&
      gx <= VEHICLE_WAREHOUSE_FOOTPRINT.maxX + 5 &&
      gz >= VEHICLE_WAREHOUSE_FOOTPRINT.minZ - 5 &&
      gz <= VEHICLE_WAREHOUSE_FOOTPRINT.maxZ + 12
    ) {
      continue;
    }
    if (isPointInsideVehicleWarehouse(gx, gz)) continue;
    if (isPointInRiceFieldWorkZone(gx, gz, 6)) continue;
    if (isPointOnRiceFieldBridge(gx, gz)) continue;
    if (
      Math.abs(gx - RICE_FIELD_BRIDGE_LAYOUT.streamCenterX) <
        RICE_FIELD_BRIDGE_LAYOUT.streamHalfWidth + 4 &&
      gz >= RICE_FIELD_BRIDGE_LAYOUT.streamMinZ - 4 &&
      gz <= RICE_FIELD_BRIDGE_LAYOUT.streamMaxZ + 4
    ) {
      continue;
    }
    if (gz > 176) continue;
    if (Math.abs(gz - canalCenterZ(gx)) < 21) continue;
    if (Math.abs(gz - canal2CenterZ(gx)) < 17) continue;
    if (isPointInsidePublicPark(gx, gz)) continue;
    if (isPointInsideWatNaKhokCompound(gx, gz)) continue;
    if (isPointInRuralVillageZone(gx, gz, 5)) continue;
    if (
      gx <= -314 &&
      gz >= WAT_REAR_RIVER_LAYOUT.riverMinZ &&
      gz <= WAT_REAR_RIVER_LAYOUT.riverMaxZ
    ) {
      continue;
    }
    if (gx >= WAT_NA_KHOK_LAYOUT.minX - 6 && gx <= watRoadCenterX(WAT_NA_KHOK_LAYOUT.entranceZ) + 8 && Math.abs(gz - WAT_NA_KHOK_LAYOUT.entranceZ) < 16) continue;
    if (isPointInCommercialDistrict(gx, gz, 6) || isPointInRestaurantDistrict(gx, gz, 5) || (gx >= 180 && gx <= 324 && gz >= 2 && gz <= 48)) continue;
    if (isPointNearAnyRoadCorridor(gx, gz, 7.6)) continue;

    const gy = groundHeightAt(gx, gz);
    const sc = 0.75 + Math.random() * 0.85;
    const sample: GrassSample = {
      x: gx,
      y: gy - 0.04,
      z: gz,
      rotY: Math.random() * Math.PI * 2,
      sx: sc,
      sy: sc * (0.75 + Math.random() * 0.55),
      sz: sc,
      h: 0.2 + (Math.random() - 0.5) * 0.04,
      s: 0.44 + Math.random() * 0.14,
      l: 0.28 + Math.random() * 0.12,
    };
    const cellKey = `${Math.floor(gx / GRASS_CELL_SIZE)},${Math.floor(gz / GRASS_CELL_SIZE)}`;
    let bucket = grassCellBuckets.get(cellKey);
    if (!bucket) {
      bucket = [];
      grassCellBuckets.set(cellKey, bucket);
    }
    bucket.push(sample);
    placedGrass++;
  }

  const grassChunks: Array<{ mesh: THREE.InstancedMesh; total: number }> = [];
  for (const samples of grassCellBuckets.values()) {
    const chunkMesh = new THREE.InstancedMesh(grassGeo, grassMat, samples.length);
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < samples.length; i++) {
      const smp = samples[i];
      if (smp.x < minX) minX = smp.x;
      if (smp.x > maxX) maxX = smp.x;
      if (smp.z < minZ) minZ = smp.z;
      if (smp.z > maxZ) maxZ = smp.z;
      dummy.position.set(smp.x, smp.y, smp.z);
      dummy.rotation.set(0, smp.rotY, 0);
      dummy.scale.set(smp.sx, smp.sy, smp.sz);
      dummy.updateMatrix();
      chunkMesh.setMatrixAt(i, dummy.matrix);
      grassColor.setHSL(smp.h, smp.s, smp.l);
      chunkMesh.setColorAt(i, grassColor);
    }
    chunkMesh.count = samples.length;
    chunkMesh.instanceMatrix.needsUpdate = true;
    if (chunkMesh.instanceColor) chunkMesh.instanceColor.needsUpdate = true;
    chunkMesh.computeBoundingSphere();

    const midX = (minX + maxX) * 0.5;
    const midZ = (minZ + maxZ) * 0.5;
    const radius = Math.max(14, Math.hypot((maxX - minX) * 0.5, (maxZ - minZ) * 0.5) + 4);
    const chunkGroup = new THREE.Group();
    chunkGroup.add(chunkMesh);
    streamWaveGroups[6].add(chunkGroup);
    registerCullGroup(chunkGroup, 'grass', midX, midZ, radius);
    grassChunks.push({ mesh: chunkMesh, total: samples.length });
  }
  const grassInstanced = grassChunks[0]?.mesh ?? new THREE.InstancedMesh(grassGeo, grassMat, 1);

  // === 8. REAL-TIME RAIN PARTICLE SYSTEM ===
  const rainCount = isSoftwareGl ? 600 : 1800;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 90;
    rainPos[i * 3 + 1] = Math.random() * 34;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0xcbd5e1,
    size: 0.22,
    transparent: true,
    opacity: 0.65,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.visible = false;
  scene.add(rainPoints);

  // === 8B. CHRISTMAS / DECEMBER FALLING 3D SNOWFLAKES & AUTONOMOUS SNOW SWEEPER TRUCK ("ขน 4582") ===
  const snowCount = isSoftwareGl ? 750 : 1850;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 96;
    snowPos[i * 3 + 1] = Math.random() * 34;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 96;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    color: 0xf8fafc,
    size: 0.28,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.visible = false;
  scene.add(snowPoints);

  const snowSweeperRig = buildVehicleVisualRig('isuzu_snow_sweeper_truck', tex);
  let lastSnowSweeperPose = computeSnowSweeperRoadPose(0);
  snowSweeperRig.root.position.set(lastSnowSweeperPose.x, lastSnowSweeperPose.y, lastSnowSweeperPose.z);
  snowSweeperRig.root.rotation.y = lastSnowSweeperPose.rotY;
  snowSweeperRig.root.visible = false;
  scene.add(snowSweeperRig.root);
  let lastHolidaySnowApplied: boolean | null = null;

  // Scratch vectors for zero-GC weather update
  const _camDir = new THREE.Vector3();
  const _sunPosWorld = new THREE.Vector3();
  const _fogTarget = new THREE.Color();
  const _lightDir = new THREE.Vector3();
  const _neonPrimary = new THREE.Color();
  const _neonSecondary = new THREE.Color();
  const _waterTint = new THREE.Color();
  let prevVisualElapsed = 0;
  let currentWeatherLampScale = 1.0;

  const updateShadowFocus = (focusX: number, focusZ: number) => {
    const snapX = Math.round(focusX / 4) * 4;
    const snapZ = Math.round(focusZ / 4) * 4;
    sunLight.target.position.set(snapX, 0, snapZ);
    sunLight.target.updateMatrixWorld();
    sunLight.position.set(
      snapX + _lightDir.x * 140,
      Math.max(24, _lightDir.y * 140),
      snapZ + _lightDir.z * 140,
    );
  };

  const updateWarehouseNeon = (
    meter: AudioMeterSnapshot,
    elapsed: number,
    isMusicPlaying: boolean,
  ) => {
    const st = computeWarehouseNeonState(meter, elapsed, isMusicPlaying);
    _neonPrimary.setHSL(st.primaryHue, 1.0, 0.54);
    _neonSecondary.setHSL(st.secondaryHue, 1.0, 0.54);
    const tubeBoost = st.stripEmissiveIntensity * (0.95 + (currentWeatherLampScale > 1.4 ? 0.35 : 0));

    for (let i = 0; i < warehouseNeonMats.length; i++) {
      const col = i % 2 === 0 ? _neonPrimary : _neonSecondary;
      warehouseNeonMats[i].color.copy(col);
      warehouseNeonMats[i].emissive.copy(col);
      warehouseNeonMats[i].emissiveIntensity = tubeBoost;
    }
    for (let i = 0; i < warehouseLights.length; i++) {
      const col = i % 2 === 0 ? _neonPrimary : _neonSecondary;
      warehouseLights[i].color.copy(col);
      warehouseLights[i].intensity = st.pointLightIntensity * (currentWeatherLampScale > 1.4 ? 1.38 : 1.0);
    }
    return {
      primaryHex: `#${_neonPrimary.getHexString()}`,
      secondaryHex: `#${_neonSecondary.getHexString()}`,
      intensity: st.stripEmissiveIntensity,
    };
  };

  let jetSkiTimeOffset = 0;

  const updateWeatherVisuals = (
    weather: ActiveWeather,
    sunGlareEnabled: boolean,
    elapsed: number,
    camera: THREE.Camera,
    gameTimeMinutes?: number,
    weatherMode: WeatherMode = 'auto',
    holidayOverrideParam?: string | null,
  ) => {
    const dt = Math.max(0.001, Math.min(0.1, elapsed - prevVisualElapsed || 0.016));
    prevVisualElapsed = elapsed;
    const holiday = getChristmasHolidayState(new Date(), holidayOverrideParam);
    const uniforms = sky.material.uniforms;
    const resolvedMinutes =
      typeof gameTimeMinutes === 'number' && Number.isFinite(gameTimeMinutes)
        ? gameTimeMinutes
        : weather === 'night'
          ? 23 * 60 + 30
          : weather === 'sunset'
            ? 17 * 60 + 50
            : 12 * 60;

    const cyclePose = computeSunMoonCyclePose(resolvedMinutes, weather, weatherMode);
    const elevation = cyclePose.sunElevationDeg;
    const azimuth = cyclePose.sunAzimuthDeg;
    const turbidity = cyclePose.turbidity;
    const rayleigh = cyclePose.rayleigh;
    const mieCoefficient = cyclePose.mieCoefficient;
    const mieDirectionalG = cyclePose.mieDirectionalG;
    const sunIntensity = cyclePose.sunIntensity;
    const hemiIntensity = cyclePose.hemiIntensity;
    const hemiSkyHex = cyclePose.hemiSkyHex;
    const hemiGroundHex = cyclePose.hemiGroundHex;
    const sunColorHex = cyclePose.sunColorHex;
    const fogHex = cyclePose.fogHex;
    const fogDensity = cyclePose.fogDensity;
    const glareStrength = cyclePose.glareFactor;
    const envIntensity = cyclePose.envIntensity;
    const waterColorHex = cyclePose.waterColorHex;
    currentWeatherLampScale = cyclePose.warehouseLampScale;

    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(azimuth);
    sunDirection.setFromSphericalCoords(1, phi, theta).normalize();

    uniforms['sunPosition'].value.copy(sunDirection);
    uniforms['turbidity'].value = turbidity;
    uniforms['rayleigh'].value = rayleigh;
    uniforms['mieCoefficient'].value = mieCoefficient;
    uniforms['mieDirectionalG'].value = mieDirectionalG;

    // During night, directional light casts soft overhead moonlight rather than pointing upward from below horizon
    if (cyclePose.isNight) {
      _lightDir.copy(moonDir);
    } else {
      _lightDir.copy(sunDirection);
    }
    sunLight.position.copy(sunLight.target.position).addScaledVector(_lightDir, 140);
    sunLight.intensity = sunIntensity;
    sunLight.color.setHex(sunColorHex);
    rimFillLight.target.position.copy(sunLight.target.position);
    rimFillLight.target.updateMatrixWorld();
    rimFillLight.position.set(
      sunLight.target.position.x - _lightDir.x * 95,
      Math.max(22, 48 - _lightDir.y * 12),
      sunLight.target.position.z - _lightDir.z * 95,
    );
    if (cyclePose.isNight) {
      rimFillLight.color.setHex(0x3b598a);
      rimFillLight.intensity = 0.16;
    } else if (weather === 'sunset') {
      rimFillLight.color.setHex(0xd99b9e);
      rimFillLight.intensity = 0.38;
    } else if (weather === 'overcast' || weather === 'rain') {
      rimFillLight.color.setHex(0x9bb4cc);
      rimFillLight.intensity = 0.34;
    } else {
      rimFillLight.color.setHex(0xbfe0ff);
      rimFillLight.intensity = 0.46;
    }
    hemiLight.color.setHex(hemiSkyHex);
    hemiLight.groundColor.setHex(hemiGroundHex);
    hemiLight.intensity = hemiIntensity;
    scene.environmentIntensity = envIntensity;
    nightSkyGroup.visible = cyclePose.isNight;

    _fogTarget.setHex(fogHex);
    (scene.fog as THREE.FogExp2).color.copy(_fogTarget);
    (scene.fog as THREE.FogExp2).density = fogDensity;

    // Dynamic blinding sun glare based on view-to-sun alignment
    _sunPosWorld.copy(sunDirection).multiplyScalar(620);
    sunHaloSprite.position.copy(_sunPosWorld);
    camera.getWorldDirection(_camDir);
    const lookDot = Math.max(0, _camDir.dot(sunDirection));
    const glareBoost = Math.pow(lookDot, 3.0);

    const showGlare = sunGlareEnabled && !cyclePose.isNight && glareStrength > 0.02;
    sunHaloSprite.visible = showGlare;
    sunSecondaryFlare.visible = showGlare && lookDot > 0.35;

    if (showGlare) {
      const haloScale = 180 + glareBoost * 185;
      sunHaloSprite.scale.set(haloScale, haloScale, 1);
      (sunHaloSprite.material as THREE.SpriteMaterial).opacity = Math.min(1, (0.55 + glareBoost * 0.45) * glareStrength);

      // Place secondary screen-axis flare slightly in front of camera along sun vector
      sunSecondaryFlare.position.copy(camera.position).addScaledVector(sunDirection, 38);
      const flareScale = 18 + glareBoost * 42;
      sunSecondaryFlare.scale.set(flareScale, flareScale, 1);
      (sunSecondaryFlare.material as THREE.SpriteMaterial).opacity = glareBoost * 0.42 * glareStrength;
    }

    // Animate rain particles when raining
    rainPoints.visible = weather === 'rain';
    if (weather === 'rain') {
      const arr = (rainPoints.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= 0.72;
        if (arr[i + 1] < 0) {
          arr[i + 1] = 28 + Math.random() * 6;
          arr[i] = camera.position.x + (Math.random() - 0.5) * 75;
          arr[i + 2] = camera.position.z + (Math.random() - 0.5) * 75;
        }
      }
      rainPoints.geometry.attributes.position.needsUpdate = true;
    }

    // Realistic normal-mapped flowing water ripples & weather reflection tint
    _waterTint.setHex(waterColorHex);
    (oceanMesh.material as THREE.MeshStandardMaterial).color.copy(_waterTint);
    (canalWaterMesh.material as THREE.MeshStandardMaterial).color.copy(_waterTint);
    (canal2WaterMesh.material as THREE.MeshStandardMaterial).color.copy(_waterTint);
    (riceStreamWaterMesh.material as THREE.MeshStandardMaterial).color.copy(_waterTint);
    oceanNormalTex.offset.set((elapsed * 0.018) % 1, (elapsed * 0.012) % 1);
    canal1NormalTex.offset.set((elapsed * 0.032) % 1, Math.sin(elapsed * 0.25) * 0.04);
    canal2NormalTex.offset.set((-elapsed * 0.028) % 1, Math.cos(elapsed * 0.22) * 0.04);
    riceStreamNormalTex.offset.set(Math.sin(elapsed * 0.28) * 0.03, (elapsed * 0.038) % 1);

    oceanMesh.position.y = -0.78 + Math.sin(elapsed * 1.1) * 0.06;
    canalWaterMesh.position.y = CANAL_RIVER_LAYOUT.waterSurfaceY + Math.sin(elapsed * 1.35 + 1.1) * 0.045;
    canal2WaterMesh.position.y = CANAL2_RIVER_LAYOUT.waterSurfaceY + Math.sin(elapsed * 1.4 + 2.2) * 0.04;
    riceStreamWaterMesh.position.y = RICE_FIELD_BRIDGE_LAYOUT.streamWaterY + Math.sin(elapsed * 1.55 + 0.6) * 0.035;
    if (parkCullGroup.visible) {
      parkLogoMesh.rotation.y = elapsed * 0.85;
      parkLogoMesh2.rotation.y = -elapsed * 0.85;
      updateParkEffects(elapsed);
    }
    if (watComplexGroup.visible) {
      watFlagWaveUniform.value = elapsed;
    }

    // Snow terrain & foliage seasonal snow toggle + falling snow particle storm
    if (lastHolidaySnowApplied !== holiday.snowActive) {
      lastHolidaySnowApplied = holiday.snowActive;
      terrainGeo.setAttribute('color', holiday.snowActive ? winterColorAttr : summerColorAttr);
      terrainMat.map = holiday.snowActive ? tex.snowGround : tex.groundGrass;
      terrainMat.color.setHex(holiday.snowActive ? 0xf8fbff : 0xffffff);
      terrainMat.needsUpdate = true;
      grassMat.color.setHex(holiday.snowActive ? 0xeaf4fc : 0xffffff);
      setParkSnowMode(holiday.snowActive);
      pineForestHandles.setSnowMode(holiday.snowActive);
      beachPalmsHandles.setSnowMode(holiday.snowActive);
    }

    snowPoints.visible = holiday.snowActive;
    if (holiday.snowActive) {
      const sArr = (snowPoints.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
      for (let i = 0; i < sArr.length; i += 3) {
        const idx = i / 3;
        sArr[i] += Math.sin(elapsed * 0.9 + idx * 0.37) * 0.025;
        sArr[i + 1] -= 0.08 + (idx % 5) * 0.014;
        sArr[i + 2] += Math.cos(elapsed * 0.75 + idx * 0.51) * 0.02;
        if (
          sArr[i + 1] < -0.5 ||
          Math.abs(sArr[i] - camera.position.x) > 54 ||
          Math.abs(sArr[i + 2] - camera.position.z) > 54
        ) {
          sArr[i] = camera.position.x + (Math.random() - 0.5) * 92;
          sArr[i + 1] = 22 + Math.random() * 14;
          sArr[i + 2] = camera.position.z + (Math.random() - 0.5) * 92;
        }
      }
      snowPoints.geometry.attributes.position.needsUpdate = true;
    }

    // Autonomous Municipal Snow-Sweeping Truck ("ขน 4582") road patrol + spinning brushes + beacons + snow spray
    snowSweeperRig.root.visible = holiday.isHolidayActive;
    if (holiday.isHolidayActive) {
      const swPose = computeSnowSweeperRoadPose(elapsed);
      lastSnowSweeperPose = swPose;
      snowSweeperRig.root.position.set(swPose.x, swPose.y, swPose.z);
      snowSweeperRig.root.rotation.y = swPose.rotY;
      snowSweeperRig.frontLeftSteerPivot.rotation.y = swPose.steerAngle;
      snowSweeperRig.frontRightSteerPivot.rotation.y = swPose.steerAngle;
      for (const wMesh of snowSweeperRig.wheelSpinMeshes) {
        wMesh.rotation.x = -swPose.wheelSpin;
      }
      if (snowSweeperRig.sweeperBrushes) {
        if (snowSweeperRig.sweeperBrushes[0]) {
          snowSweeperRig.sweeperBrushes[0].rotation.y = swPose.brushSpin;
        }
        if (snowSweeperRig.sweeperBrushes[1]) {
          snowSweeperRig.sweeperBrushes[1].rotation.y = -swPose.brushSpin;
        }
        if (snowSweeperRig.sweeperBrushes[2]) {
          snowSweeperRig.sweeperBrushes[2].rotation.x = -swPose.brushSpin * 0.9;
        }
      }
      if (snowSweeperRig.beaconMats) {
        for (let bi = 0; bi < snowSweeperRig.beaconMats.length; bi++) {
          const pulseB = 0.5 + 0.5 * Math.sin(swPose.beaconPhase + bi * 1.8);
          snowSweeperRig.beaconMats[bi].emissiveIntensity = 1.0 + pulseB * 2.2;
        }
      }
      if (snowSweeperRig.snowSprayPoints) {
        const spArr = (snowSweeperRig.snowSprayPoints.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
        for (let i = 0; i < spArr.length; i += 3) {
          spArr[i + 2] += dt * 4.4;
          spArr[i + 1] += Math.sin(elapsed * 8 + i) * 0.008;
          if (spArr[i + 2] > 2.25) {
            spArr[i] = (Math.random() - 0.5) * 1.85;
            spArr[i + 1] = 0.08 + Math.random() * 0.45;
            spArr[i + 2] = 0.4 + Math.random() * 0.45;
          }
        }
        snowSweeperRig.snowSprayPoints.geometry.attributes.position.needsUpdate = true;
      }
    }

    // Offshore beach Jet Skis OR Frozen Sea-Ice Skating Rink + 3 Ice-Skating Riders
    if (offshoreJetSkiCullGroup.visible) {
      offshoreJetSkiHandles.update(elapsed + jetSkiTimeOffset, dt, holiday.skatersActive);
    }

    // Subtle breathing glow on both Speaker & Vehicle warehouse translucent red build zones
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.8);
    if (speakerWarehouseGroup.visible) {
      buildZoneVisuals.wallMat.opacity = 0.19 + pulse * 0.08;
      buildZoneVisuals.floorMat.opacity = 0.30 + pulse * 0.10;
      buildZoneVisuals.borderMat.emissiveIntensity = 1.45 + pulse * 0.75;
    }
    if (vehicleWarehouseGroup.visible) {
      vehicleZoneVisuals.wallMat.opacity = 0.19 + pulse * 0.08;
      vehicleZoneVisuals.floorMat.opacity = 0.30 + pulse * 0.10;
      vehicleZoneVisuals.borderMat.emissiveIntensity = 1.45 + pulse * 0.75;
    }

    // Audio Equipment Shop seller NPC idle (crossed arms + left/right look scan), counter radio LED pulse & hanging vinyl banner sway
    if (audioShopCullGroup.visible) {
      updateSellerNpcAnimation(sellerNpc, elapsed, dt);
      for (let i = 0; i < shopRadioLedMats.length; i++) {
        const beatPulse = 0.5 + 0.5 * Math.sin(elapsed * 5.2 + i * 1.4);
        shopRadioLedMats[i].emissiveIntensity = 0.8 + beatPulse * 1.4;
      }
      vinylBannerGroup.rotation.x = Math.sin(elapsed * 1.35) * 0.024 + Math.sin(elapsed * 2.8) * 0.007;
    }

    // 7-Eleven automatic sliding glass doors & overhead infrared sensor LED + female cashier & male stock clerk animations
    if (commercialCullGroup.visible) {
      sevenDoorCurrent = THREE.MathUtils.damp(sevenDoorCurrent, sevenDoorTarget, 6.2, dt);
      const doorBaseX = 0.86;
      const doorSlideX = sevenDoorCurrent * 1.56;
      sevenDoorLeft.position.x = -doorBaseX - doorSlideX;
      sevenDoorRight.position.x = doorBaseX + doorSlideX;
      if (sevenDoorTarget > 0.5) {
        sevenSensorLedMat.color.setHex(0x22c55e);
        sevenSensorLedMat.emissive.setHex(0x16a34a);
        sevenSensorLedMat.emissiveIntensity = 2.2;
      } else {
        sevenSensorLedMat.color.setHex(0xef4444);
        sevenSensorLedMat.emissive.setHex(0xdc2626);
        sevenSensorLedMat.emissiveIntensity = 0.9;
      }

      updateSevenElevenStaffAnimation(
        sevenCashierNpc,
        'cashier_female',
        COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX,
        COMMERCIAL_DISTRICT_LAYOUT.sevenElevenFloorY,
        COMMERCIAL_DISTRICT_LAYOUT.sevenElevenZ,
        elapsed,
        dt,
      );
      updateSevenElevenStaffAnimation(
        sevenStockNpc,
        'stock_male',
        COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX,
        COMMERCIAL_DISTRICT_LAYOUT.sevenElevenFloorY,
        COMMERCIAL_DISTRICT_LAYOUT.sevenElevenZ,
        elapsed,
        dt,
      );
    }

    if (rearRiverCullGroup.visible) {
      rearRiverHandles.update(elapsed, waterColorHex);
    }
    if (festivalLightCullGroup.visible) {
      festivalLightHandles.update(elapsed, weather);
    }
    if (villageCullGroup.visible) {
      villageHandles.update(elapsed, dt, holiday.villageWinterActive, holiday.snowActive);
    }
    if (roadsideBannerCullGroup.visible) {
      roadsideBannerHandles.update(elapsed);
    }
    if (restaurantCullGroup.visible) {
      restaurantHandles.update(elapsed);
    }
  };

  const setGrassDensity = (density: number) => {
    const clamped = Math.max(0.2, Math.min(1, density));
    for (const chunk of grassChunks) {
      chunk.mesh.count = Math.max(1, Math.floor(chunk.total * clamped));
    }
  };

  const updateEnvironmentCulling = (
    playerX: number,
    playerZ: number,
    camX: number,
    camZ: number,
    distances: DistanceCullDistances,
  ): number => {
    let culledCount = 0;
    for (let i = 0; i < cullEntries.length; i++) {
      const entry = cullEntries[i];
      const maxDistance =
        entry.category === 'grass'
          ? distances.grass
          : entry.category === 'foliage'
            ? distances.foliage
            : entry.category === 'prop'
              ? distances.prop
              : distances.landmark;
      const nextVisible = evaluateDistanceCullVisibility({
        objX: entry.x,
        objZ: entry.z,
        radius: entry.radius,
        playerX,
        playerZ,
        camX,
        camZ,
        maxDistance,
        currentlyVisible: entry.group.visible,
      });
      entry.group.visible = nextVisible;
      if (!nextVisible) culledCount++;
    }
    return culledCount;
  };

  const setWorldStreamProgress = (progress01: number) => {
    const p = Math.max(0, Math.min(1, Number.isFinite(progress01) ? progress01 : 1));
    streamWaveGroups[0].visible = true;
    streamWaveGroups[0].position.y = 0;

    for (let w = 1; w < streamWaveGroups.length; w++) {
      const wg = streamWaveGroups[w];
      if (p >= 0.998) {
        wg.visible = true;
        wg.position.y = 0;
        continue;
      }
      const start = ((w - 1) / (streamWaveGroups.length - 1)) * 0.78;
      const span = 0.22;
      if (p <= start) {
        wg.visible = false;
        wg.position.y = -4.5;
      } else {
        const local = Math.min(1, (p - start) / span);
        const ease = 1 - Math.pow(1 - local, 3);
        wg.visible = true;
        wg.position.y = -(1 - ease) * 4.5;
      }
    }
  };

  setWorldStreamProgress(1);

  return {
    sky,
    sunLight,
    rimFillLight,
    hemiLight,
    sunHaloSprite,
    sunSecondaryFlare,
    sunDirection,
    grassInstanced,
    grassMaxCount: placedGrass,
    rainPoints,
    oceanMesh,
    canalWaterMesh,
    canal2WaterMesh,
    parkLogoMesh,
    parkLogoMesh2,
    warehouseLights,
    sellerNpc,
    sevenCashierNpc,
    sevenStockNpc,
    shopRadioLedMats,
    colliders,
    riceField: riceFieldHandles,
    setSevenElevenDoorTarget,
    updateShadowFocus,
    updateWarehouseNeon,
    updatePaBroadcastVisuals: villageHandles.updateBroadcastVisuals,
    updateVillageJarLids: villageHandles.updateJarLids,
    updateWeatherVisuals,
    getSnowSweeperPosition: () => ({
      x: lastSnowSweeperPose.x,
      z: lastSnowSweeperPose.z,
      speed: snowSweeperRig.root.visible ? lastSnowSweeperPose.speed : 0,
      active: snowSweeperRig.root.visible,
    }),
    setGrassDensity,
    setWorldStreamProgress,
    setJetSkiTimeOffset: (offsetSec: number) => {
      jetSkiTimeOffset = Number.isFinite(offsetSec) ? offsetSec : 0;
    },
    updateEnvironmentCulling,
  };
}

function buildSpeakerWarehouse(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  warehouseLights: THREE.PointLight[],
  warehouseNeonMats: THREE.MeshStandardMaterial[],
): {
  wallMat: THREE.MeshStandardMaterial;
  floorMat: THREE.MeshStandardMaterial;
  borderMat: THREE.MeshStandardMaterial;
} {
  const wh = new THREE.Group();
  // Enlarged 46m x 26m open-bay speaker warehouse centered at (0, 0, -24) facing +Z
  wh.position.set(0, 0, -24);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xcbd2da,
    map: tex.warehouseConcrete,
    roughness: 0.85,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x3b485b,
    roughness: 0.65,
    metalness: 0.35,
  });
  const blueRoofMat = new THREE.MeshStandardMaterial({
    color: 0x26589c,
    roughness: 0.42,
    metalness: 0.55,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.32,
    metalness: 0.82,
  });

  const W = 46;
  const D = 26;
  const H = 11.5;

  // Raised concrete workshop floor (top at exact floorY=0.35, skirt extends to -0.15 below terrain pocket)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W + 2.4, 0.50, D + 2.4), concreteMat);
  floor.position.set(0, 0.10, 0);
  floor.receiveShadow = true;
  wh.add(floor);

  // Back wall + Left & Right side walls (front +Z is wide open bay for speaker loading!)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.45), wallMat);
  backWall.position.set(0, H / 2, -D / 2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  wh.add(backWall);

  for (const side of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, H, D), wallMat);
    sideWall.position.set(side * (W / 2), H / 2, 0);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    wh.add(sideWall);

    // Silver safety balcony/porch railings
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, D + 1.6), steelMat);
    railTop.position.set(side * (W / 2 + 0.85), 1.35, 0);
    wh.add(railTop);
    for (let z = -D / 2; z <= D / 2; z += 3.2) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 8), steelMat);
      post.position.set(side * (W / 2 + 0.85), 0.68, z);
      wh.add(post);
    }
  }

  // Front steel support columns (leaving spacious 23m center drive-in entrance completely open)
  for (const x of [-W / 2, -W / 4, W / 4, W / 2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, H, 0.55), steelMat);
    col.position.set(x, H / 2, D / 2);
    col.castShadow = true;
    wh.add(col);
  }

  // Sloped blue corrugated gable roof (2 pitched planes)
  const roofSlopeLen = 15.2;
  for (const side of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 2.8, 0.24, roofSlopeLen), blueRoofMat);
    roof.position.set(0, H + 2.15, side * 6.8);
    roof.rotation.x = side * 0.31;
    roof.castShadow = true;
    roof.receiveShadow = true;
    wh.add(roof);
  }

  // Overhead warehouse sign banner ("โกดังสร้างลำโพง · เครื่องไฟวัยรุ่น 2")
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024;
  signCanvas.height = 160;
  const sCtx = signCanvas.getContext('2d')!;
  sCtx.fillStyle = '#0f172a';
  sCtx.fillRect(0, 0, 1024, 160);
  sCtx.strokeStyle = '#f59e0b';
  sCtx.lineWidth = 8;
  sCtx.strokeRect(6, 6, 1012, 148);
  sCtx.fillStyle = '#f8fafc';
  sCtx.font = '700 58px "Kanit", sans-serif';
  sCtx.textAlign = 'center';
  sCtx.textBaseline = 'middle';
  sCtx.fillText('โกดังสร้างลำโพง · เครื่องไฟวัยรุ่น 2', 512, 84);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(16, 2.2, 0.28),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35, metalness: 0.2 }),
  );
  signBoard.position.set(0, H - 1.1, D / 2 + 0.45);
  wh.add(signBoard);

  // Large Center Hanging Banner inside the speaker warehouse ("ป๊อป ❤️ โจอี้ · งานแต่งวันที่ 11")
  {
    const B = WAREHOUSE_CENTER_BANNER_LAYOUT;
    const centerBannerGrp = new THREE.Group();
    centerBannerGrp.position.set(B.x, B.y, B.z + 24);

    const bCanvas = document.createElement('canvas');
    bCanvas.width = 1024;
    bCanvas.height = 352;
    const bCtx = bCanvas.getContext('2d')!;
    const grad = bCtx.createLinearGradient(0, 0, 1024, 352);
    grad.addColorStop(0, '#fbcfe8');
    grad.addColorStop(0.5, '#fdf2f8');
    grad.addColorStop(1, '#f9a8d4');
    bCtx.fillStyle = grad;
    bCtx.fillRect(0, 0, 1024, 352);
    bCtx.strokeStyle = '#db2777';
    bCtx.lineWidth = 10;
    bCtx.strokeRect(10, 10, 1004, 332);
    bCtx.fillStyle = '#9d174d';
    bCtx.font = '800 92px "Kanit", sans-serif';
    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    bCtx.fillText('ป๊อป ❤️ โจอี้', 512, 145);
    bCtx.fillStyle = '#be185d';
    bCtx.font = '700 42px "Kanit", sans-serif';
    bCtx.fillText('เจ้าบ่าวป๊อปกับเจ้าสาวโจอี้ · งานแต่งวันที่ 11', 512, 245);

    const centerBannerTex = new THREE.CanvasTexture(bCanvas);
    centerBannerTex.colorSpace = THREE.SRGBColorSpace;
    centerBannerTex.needsUpdate = true;

    if (typeof Image !== 'undefined') {
      const bannerImg = new Image();
      bannerImg.crossOrigin = 'anonymous';
      bannerImg.onload = () => {
        bCtx.clearRect(0, 0, 1024, 352);
        bCtx.drawImage(bannerImg, 0, 0, 1024, 352);
        centerBannerTex.needsUpdate = true;
      };
      bannerImg.src = B.imagePath;
    }

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xe2b870,
      roughness: 0.34,
      metalness: 0.72,
    });
    const frameBoard = new THREE.Mesh(
      new THREE.BoxGeometry(B.width + 0.32, B.height + 0.32, 0.16),
      frameMat,
    );
    centerBannerGrp.add(frameBoard);

    const bannerFaceMat = new THREE.MeshStandardMaterial({
      map: centerBannerTex,
      color: 0xd8d8d8,
      emissiveMap: centerBannerTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.14,
      roughness: 0.75,
      metalness: 0.02,
    });
    const faceGeo = new THREE.PlaneGeometry(B.width, B.height);
    const frontFace = new THREE.Mesh(faceGeo, bannerFaceMat);
    frontFace.position.z = 0.088;
    centerBannerGrp.add(frontFace);

    const backFace = new THREE.Mesh(faceGeo, bannerFaceMat);
    backFace.position.z = -0.088;
    backFace.rotation.y = Math.PI;
    centerBannerGrp.add(backFace);

    // Overhead galvanized steel truss crossbar & dual suspension rods up to gable roof ridge
    const ridgeLocalY = 15.6 - B.y;
    const topEdgeY = B.height / 2 + 0.16;
    const rodLen = Math.max(0.8, ridgeLocalY - topEdgeY);
    const trussBar = new THREE.Mesh(new THREE.BoxGeometry(B.width + 1.2, 0.18, 0.22), steelMat);
    trussBar.position.set(0, ridgeLocalY, 0);
    centerBannerGrp.add(trussBar);

    const rodGeo = new THREE.CylinderGeometry(0.055, 0.055, rodLen, 8);
    for (const sx of [-B.width * 0.38, B.width * 0.38]) {
      const rod = new THREE.Mesh(rodGeo, steelMat);
      rod.position.set(sx, topEdgeY + rodLen / 2, 0);
      centerBannerGrp.add(rod);

      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.26), frameMat);
      clamp.position.set(sx, topEdgeY, 0);
      centerBannerGrp.add(clamp);
    }

    // Never block speaker placement raycasts inside the red warehouse build zone
    centerBannerGrp.traverse((obj) => {
      obj.raycast = () => {};
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = false;
      }
    });
    wh.add(centerBannerGrp);
  }

  // Beat-reactive vivid neon LED ceiling strip tubes + wall accent strips + 4 saturated bay PointLights
  const defaultNeonCols = [0x00f5d4, 0xff007f, 0xffb703, 0x38bdf8];
  const lxPositions = [-14, -5, 5, 14];
  for (let i = 0; i < lxPositions.length; i++) {
    const lx = lxPositions[i];
    const neonMat = new THREE.MeshStandardMaterial({
      color: defaultNeonCols[i],
      emissive: defaultNeonCols[i],
      emissiveIntensity: 2.2,
      roughness: 0.14,
      toneMapped: false,
    });
    warehouseNeonMats.push(neonMat);

    const tube = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 0.3), neonMat);
    tube.position.set(lx, H - 0.55, 2.0);
    wh.add(tube);

    const rearTube = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 0.3), neonMat);
    rearTube.position.set(lx, H - 0.55, -5.2);
    wh.add(rearTube);

    const pt = new THREE.PointLight(defaultNeonCols[i], 2.2, 44, 1.45);
    pt.position.set(lx, H - 1.5, -22);
    scene.add(pt);
    warehouseLights.push(pt);
  }
  // Vivid neon accent wall bars along back wall & columns
  for (let s = 0; s < 2; s++) {
    const sideNeonMat = new THREE.MeshStandardMaterial({
      color: s === 0 ? 0xff007f : 0x00f5d4,
      emissive: s === 0 ? 0xff007f : 0x00f5d4,
      emissiveIntensity: 2.2,
      roughness: 0.14,
      toneMapped: false,
    });
    warehouseNeonMats.push(sideNeonMat);
    const wallBar = new THREE.Mesh(new THREE.BoxGeometry(16, 0.18, 0.18), sideNeonMat);
    wallBar.position.set(s === 0 ? -11 : 11, 7.2, -D / 2 + 0.32);
    wh.add(wallBar);
  }

  // Interior wooden speaker-building workbench along far west edge
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x6b4b2f, roughness: 0.82 });
  const bench = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.95, 1.5), benchMat);
  bench.position.set(-18.5, 0.82, -10.8);
  bench.castShadow = true;
  wh.add(bench);

  // === TRANSLUCENT RED SPEAKER-BUILDING ZONE INSIDE WAREHOUSE (โซนสร้างลำโพงสีแดงโปร่งใส) ===
  const zoneGroup = new THREE.Group();
  const zW = WAREHOUSE_BUILD_ZONE.width;
  const zD = WAREHOUSE_BUILD_ZONE.depth;
  const zH = WAREHOUSE_BUILD_ZONE.height;
  // Local to wh (which sits at world z = -24), so local z = centerZ - (-24) = +0.2
  zoneGroup.position.set(
    WAREHOUSE_BUILD_ZONE.centerX,
    WAREHOUSE_BUILD_ZONE.floorY + 0.015,
    WAREHOUSE_BUILD_ZONE.centerZ + 24,
  );

  const zoneWallMat = new THREE.MeshStandardMaterial({
    color: 0xff2a3c,
    emissive: 0xdc2626,
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.1,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const zoneFloorMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.85,
    roughness: 0.3,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const zoneBorderMat = new THREE.MeshStandardMaterial({
    color: 0xff4d5e,
    emissive: 0xff1e32,
    emissiveIntensity: 1.85,
    roughness: 0.2,
    transparent: true,
    opacity: 0.92,
  });

  // Glowing translucent red floor pad
  const zoneFloor = new THREE.Mesh(new THREE.PlaneGeometry(zW, zD), zoneFloorMat);
  zoneFloor.rotation.x = -Math.PI / 2;
  zoneFloor.position.y = 0.015;
  zoneFloor.renderOrder = 2;
  zoneGroup.add(zoneFloor);

  // Translucent red holographic perimeter walls (4 vertical panes so ceiling stays open)
  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(zW, zH), zoneWallMat);
  frontWall.position.set(0, zH / 2, zD / 2);
  const rearWall = new THREE.Mesh(new THREE.PlaneGeometry(zW, zH), zoneWallMat);
  rearWall.position.set(0, zH / 2, -zD / 2);
  const leftZoneWall = new THREE.Mesh(new THREE.PlaneGeometry(zD, zH), zoneWallMat);
  leftZoneWall.rotation.y = Math.PI / 2;
  leftZoneWall.position.set(-zW / 2, zH / 2, 0);
  const rightZoneWall = new THREE.Mesh(new THREE.PlaneGeometry(zD, zH), zoneWallMat);
  rightZoneWall.rotation.y = Math.PI / 2;
  rightZoneWall.position.set(zW / 2, zH / 2, 0);
  zoneGroup.add(frontWall, rearWall, leftZoneWall, rightZoneWall);

  // Bright red neon perimeter strips (bottom & top edges)
  for (const stripY of [0.04, zH]) {
    const stripFront = new THREE.Mesh(new THREE.BoxGeometry(zW + 0.14, 0.07, 0.09), zoneBorderMat);
    stripFront.position.set(0, stripY, zD / 2);
    const stripBack = new THREE.Mesh(new THREE.BoxGeometry(zW + 0.14, 0.07, 0.09), zoneBorderMat);
    stripBack.position.set(0, stripY, -zD / 2);
    const stripLeft = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, zD), zoneBorderMat);
    stripLeft.position.set(-zW / 2, stripY, 0);
    const stripRight = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, zD), zoneBorderMat);
    stripRight.position.set(zW / 2, stripY, 0);
    zoneGroup.add(stripFront, stripBack, stripLeft, stripRight);
  }

  // 4 glowing red vertical corner pillars
  const pillarGeo = new THREE.BoxGeometry(0.16, zH, 0.16);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, zoneBorderMat);
      pillar.position.set(sx * (zW / 2), zH / 2, sz * (zD / 2));
      zoneGroup.add(pillar);
    }
  }

  // Crisp holographic overhead zone label ("โซนสร้างลำโพง · เดินเข้ามาเพื่อสร้าง")
  const zSignCanvas = document.createElement('canvas');
  zSignCanvas.width = 768;
  zSignCanvas.height = 144;
  const zsCtx = zSignCanvas.getContext('2d')!;
  zsCtx.fillStyle = 'rgba(127, 29, 29, 0.88)';
  zsCtx.fillRect(0, 0, 768, 144);
  zsCtx.strokeStyle = '#ff4d5e';
  zsCtx.lineWidth = 6;
  zsCtx.strokeRect(4, 4, 760, 136);
  zsCtx.fillStyle = '#ffffff';
  zsCtx.font = '700 44px "Kanit", sans-serif';
  zsCtx.textAlign = 'center';
  zsCtx.textBaseline = 'middle';
  zsCtx.fillText('โซนสร้างลำโพง', 384, 52);
  zsCtx.fillStyle = '#fecaca';
  zsCtx.font = '600 26px "Kanit", sans-serif';
  zsCtx.fillText('เดินเข้ามาในโซนสีแดงเพื่อเข้าสู่โหมดสร้างลำโพง', 384, 106);
  const zSignTex = new THREE.CanvasTexture(zSignCanvas);
  zSignTex.colorSpace = THREE.SRGBColorSpace;
  const zSignMat = new THREE.MeshBasicMaterial({
    map: zSignTex,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
  });
  const zSignBoard = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 1.65), zSignMat);
  zSignBoard.position.set(0, zH + 0.85, zD / 2);
  zoneGroup.add(zSignBoard);

  // Never let translucent holographic zone panes intercept pointer raycasts when placing/selecting speakers inside the warehouse
  zoneGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      (obj as THREE.Mesh).raycast = () => {};
    }
  });

  wh.add(zoneGroup);

  // Colliders for warehouse back & side walls (keeping open bay & 43.2m x 23.6m red build zone walkable!)
  colliders.push(
    { minX: -W / 2 - 0.6, maxX: W / 2 + 0.6, minZ: -24 - D / 2 - 0.6, maxZ: -24 - D / 2 + 0.6 },
    { minX: -W / 2 - 0.6, maxX: -W / 2 + 0.6, minZ: -24 - D / 2, maxZ: -24 + D / 2 },
    { minX: W / 2 - 0.6, maxX: W / 2 + 0.6, minZ: -24 - D / 2, maxZ: -24 + D / 2 },
  );

  scene.add(wh);
  return { wallMat: zoneWallMat, floorMat: zoneFloorMat, borderMat: zoneBorderMat };
}

function buildCanalAndBridge(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  normalTex: THREE.CanvasTexture,
  detailScene: THREE.Scene = scene,
): { canalWaterMesh: THREE.Mesh } {
  // 1) Winding scenic canal water ribbon following canalCenterZ(x)
  const waterSegX = 96;
  const waterWidthZ = 34;
  const waterGeo = new THREE.PlaneGeometry(960, waterWidthZ, waterSegX, 6);
  waterGeo.rotateX(-Math.PI / 2);
  const wPos = waterGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < wPos.count; i++) {
    const x = wPos.getX(i);
    const localZ = wPos.getZ(i);
    wPos.setZ(i, localZ + canalCenterZ(x));
  }
  waterGeo.computeVertexNormals();

  const canalWaterMat = new THREE.MeshStandardMaterial({
    color: 0x16788c,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.08,
    metalness: 0.68,
    envMapIntensity: 1.25,
    transparent: true,
    opacity: 0.92,
  });
  const canalWaterMesh = new THREE.Mesh(waterGeo, canalWaterMat);
  canalWaterMesh.position.y = CANAL_RIVER_LAYOUT.waterSurfaceY;
  canalWaterMesh.receiveShadow = true;
  scene.add(canalWaterMesh);

  // Riprap river stones lining the banks near the bridge
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.9, flatShading: true });
  const stoneGeo = new THREE.DodecahedronGeometry(0.95, 0);
  const stoneSpots: Array<[number, number, number]> = [];
  for (let x = -165; x <= -68; x += 6.5) {
    if (Math.abs(x - CANAL_BRIDGE_LAYOUT.centerX) < 6.2) continue;
    const cz = canalCenterZ(x);
    stoneSpots.push([x, cz + 14.5, 0.9 + ((Math.abs(x) * 7) % 5) * 0.12]);
    stoneSpots.push([x, cz - 14.5, 0.9 + ((Math.abs(x) * 5) % 4) * 0.14]);
  }
  const stoneInst = new THREE.InstancedMesh(stoneGeo, stoneMat, stoneSpots.length);
  const sDummy = new THREE.Object3D();
  stoneSpots.forEach(([sx, sz, sc], idx) => {
    sDummy.position.set(sx, groundHeightAt(sx, sz) + 0.1, sz);
    sDummy.rotation.set(idx * 0.4, idx * 0.9, 0);
    sDummy.scale.set(sc * 1.4, sc * 0.65, sc);
    sDummy.updateMatrix();
    stoneInst.setMatrixAt(idx, sDummy.matrix);
  });
  stoneInst.instanceMatrix.needsUpdate = true;
  detailScene.add(stoneInst);

  // 2) Walkable Concrete & Steel Arch Bridge (สะพานข้ามคลองวัดโคกนาว)
  const bridgeGroup = new THREE.Group();
  const bx = CANAL_BRIDGE_LAYOUT.centerX;
  const deckW = CANAL_BRIDGE_LAYOUT.deckWidth;
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    map: tex.warehouseConcrete,
    roughness: 0.8,
    metalness: 0.08,
  });
  const archSteelMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
    metalness: 0.65,
  });
  const railSteelMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.3,
    metalness: 0.8,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfef08a,
    emissiveIntensity: 2.0,
  });

  // Curved concrete bridge deck slab & curb profile following bridgeDeckHeightAt(z) just under the asphalt road
  const zSamples: number[] = [];
  for (let z = CANAL_BRIDGE_LAYOUT.rampSouthZ; z >= CANAL_BRIDGE_LAYOUT.rampNorthZ; z -= 2) {
    zSamples.push(z);
  }
  const deckPos: number[] = [];
  const deckIdx: number[] = [];
  const halfDeckW = deckW * 0.5;
  for (let i = 0; i < zSamples.length; i++) {
    const z = zSamples[i];
    const yTop = bridgeDeckHeightAt(z) - 0.02;
    deckPos.push(bx - halfDeckW, yTop, z, bx + halfDeckW, yTop, z);
    if (i < zSamples.length - 1) {
      const b = i * 2;
      deckIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(deckPos, 3));
  deckGeo.setIndex(deckIdx);
  deckGeo.computeVertexNormals();
  const deckMesh = new THREE.Mesh(deckGeo, concreteMat);
  deckMesh.receiveShadow = true;
  bridgeGroup.add(deckMesh);

  // Thick structural bridge girder box under main horizontal span
  const spanLen = CANAL_BRIDGE_LAYOUT.spanStartZ - CANAL_BRIDGE_LAYOUT.spanEndZ;
  const spanMidZ = (CANAL_BRIDGE_LAYOUT.spanStartZ + CANAL_BRIDGE_LAYOUT.spanEndZ) * 0.5;
  const girder = new THREE.Mesh(
    new THREE.BoxGeometry(deckW + 0.4, 0.95, spanLen + 1.5),
    concreteMat,
  );
  girder.position.set(bx, CANAL_BRIDGE_LAYOUT.deckY - 0.52, spanMidZ);
  girder.castShadow = true;
  girder.receiveShadow = true;
  bridgeGroup.add(girder);

  // Concrete abutments + solid approach ramp embankments + entry transition pillars
  for (const pz of [CANAL_BRIDGE_LAYOUT.spanStartZ, CANAL_BRIDGE_LAYOUT.spanEndZ]) {
    const abutment = new THREE.Mesh(new THREE.BoxGeometry(deckW + 1.6, 5.2, 2.6), concreteMat);
    abutment.position.set(bx, -0.1, pz);
    abutment.castShadow = true;
    bridgeGroup.add(abutment);
  }
  // Sloped concrete side-wall embankments strictly under the South & North approach ramps
  for (let i = 0; i < zSamples.length - 1; i++) {
    const z0 = zSamples[i];
    const z1 = zSamples[i + 1];
    const zMid = (z0 + z1) * 0.5;
    if (zMid <= CANAL_BRIDGE_LAYOUT.spanStartZ && zMid >= CANAL_BRIDGE_LAYOUT.spanEndZ) {
      continue;
    }
    const yTop = Math.min(bridgeDeckHeightAt(z0), bridgeDeckHeightAt(z1)) - 0.04;
    if (yTop > 0.06) {
      const h = yTop + 0.25;
      const skirt = new THREE.Mesh(
        new THREE.BoxGeometry(deckW + 0.24, h, Math.abs(z1 - z0) + 0.08),
        concreteMat,
      );
      skirt.position.set(bx, yTop - h * 0.5, zMid);
      skirt.receiveShadow = true;
      bridgeGroup.add(skirt);
    }
  }
  // Approach transition concrete aprons (strictly underneath the asphalt at yTop = 0.02) & corner gateway pillars at South (z = -172) and North (z = -238) ramp entrances
  for (const endZ of [CANAL_BRIDGE_LAYOUT.rampSouthZ, CANAL_BRIDGE_LAYOUT.rampNorthZ]) {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(deckW + 0.6, 0.14, 3.2), concreteMat);
    apron.position.set(bx, -0.05, endZ);
    apron.receiveShadow = true;
    bridgeGroup.add(apron);
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.35, 0.62), concreteMat);
      pillar.position.set(bx + side * (halfDeckW + 0.12), 0.65, endZ);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 0.72), archSteelMat);
      cap.position.set(bx + side * (halfDeckW + 0.12), 1.38, endZ);
      bridgeGroup.add(pillar, cap);
    }
  }
  for (const pierZ of [-196, -214]) {
    for (const side of [-1, 1]) {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.84, 6.2, 12), concreteMat);
      pier.position.set(bx + side * 3.1, -0.6, pierZ);
      pier.castShadow = true;
      bridgeGroup.add(pier);
    }
  }

  // Side concrete curbs + handrails along full bridge + ramps
  for (const side of [-1, 1]) {
    const railX = bx + side * (halfDeckW + 0.08);
    for (let i = 0; i < zSamples.length - 1; i++) {
      const z0 = zSamples[i];
      const z1 = zSamples[i + 1];
      const y0 = bridgeDeckHeightAt(z0);
      const y1 = bridgeDeckHeightAt(z1);
      const segLen = Math.hypot(z1 - z0, y1 - y0);
      const pitch = Math.atan2(y1 - y0, -(z1 - z0));

      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, segLen + 0.12), concreteMat);
      curb.position.set(railX, (y0 + y1) * 0.5 + 0.25, (z0 + z1) * 0.5);
      curb.rotation.x = pitch;
      bridgeGroup.add(curb);

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, segLen + 0.12), railSteelMat);
      topRail.position.set(railX, (y0 + y1) * 0.5 + 1.05, (z0 + z1) * 0.5);
      topRail.rotation.x = pitch;
      bridgeGroup.add(topRail);

      if (i % 2 === 0) {
        const bal = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.12), railSteelMat);
        bal.position.set(railX, y0 + 0.78, z0);
        bridgeGroup.add(bal);
      }
    }

    // Bowstring steel arch rib + vertical hanger cables across main span
    const archCurvePts: THREE.Vector3[] = [];
    for (let s = 0; s <= 18; s++) {
      const t = s / 18;
      const az = CANAL_BRIDGE_LAYOUT.spanStartZ - t * spanLen;
      const archH = Math.sin(t * Math.PI) * 4.8;
      archCurvePts.push(new THREE.Vector3(railX, CANAL_BRIDGE_LAYOUT.deckY + 0.3 + archH, az));
    }
    const archCurve = new THREE.CatmullRomCurve3(archCurvePts);
    const archMesh = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 22, 0.24, 8, false), archSteelMat);
    archMesh.castShadow = true;
    bridgeGroup.add(archMesh);

    for (let s = 2; s <= 16; s += 2) {
      const t = s / 18;
      const az = CANAL_BRIDGE_LAYOUT.spanStartZ - t * spanLen;
      const archH = Math.sin(t * Math.PI) * 4.8;
      if (archH > 0.4) {
        const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, archH, 6), railSteelMat);
        hanger.position.set(railX, CANAL_BRIDGE_LAYOUT.deckY + 0.3 + archH * 0.5, az);
        bridgeGroup.add(hanger);
      }
    }

    // Bridge side parapet colliders so player stays safely on the bridge
    colliders.push({
      minX: railX - 0.35,
      maxX: railX + 0.35,
      minZ: CANAL_BRIDGE_LAYOUT.rampNorthZ,
      maxZ: CANAL_BRIDGE_LAYOUT.rampSouthZ,
    });
  }

  // Bridge streetlamps & Thai bridge name sign
  for (const lz of [CANAL_BRIDGE_LAYOUT.spanStartZ + 1, CANAL_BRIDGE_LAYOUT.spanEndZ - 1]) {
    for (const side of [-1, 1]) {
      const lx = bx + side * (halfDeckW + 0.15);
      const ly = bridgeDeckHeightAt(lz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 8), railSteelMat);
      pole.position.set(lx, ly + 2.1, lz);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), lampGlowMat);
      globe.position.set(lx - side * 0.3, ly + 4.25, lz);
      bridgeGroup.add(pole, globe);
    }
  }

  const bSignCanvas = document.createElement('canvas');
  bSignCanvas.width = 640;
  bSignCanvas.height = 128;
  const bCtx = bSignCanvas.getContext('2d')!;
  bCtx.fillStyle = '#0f172a';
  bCtx.fillRect(0, 0, 640, 128);
  bCtx.strokeStyle = '#f59e0b';
  bCtx.lineWidth = 6;
  bCtx.strokeRect(4, 4, 632, 120);
  bCtx.fillStyle = '#fef3c7';
  bCtx.font = '700 42px "Kanit", sans-serif';
  bCtx.textAlign = 'center';
  bCtx.textBaseline = 'middle';
  bCtx.fillText('สะพานข้ามคลองวัดโคกนาว', 320, 64);
  const bSignTex = new THREE.CanvasTexture(bSignCanvas);
  bSignTex.colorSpace = THREE.SRGBColorSpace;
  const bSignBoard = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.15, 0.16),
    new THREE.MeshStandardMaterial({ map: bSignTex, roughness: 0.4 }),
  );
  bSignBoard.position.set(bx, CANAL_BRIDGE_LAYOUT.deckY + 5.65, spanMidZ);
  bridgeGroup.add(bSignBoard);

  // Overhead crossbeam supporting bridge plaque
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(deckW + 0.6, 0.32, 0.36), archSteelMat);
  crossBeam.position.set(bx, CANAL_BRIDGE_LAYOUT.deckY + 5.1, spanMidZ);
  bridgeGroup.add(crossBeam);

  detailScene.add(bridgeGroup);
  return { canalWaterMesh };
}

function buildRoadTunnel(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
): void {
  // Lit Concrete Road Tunnel Underpass along the z = -95 bypass road (strictly 56.8m NORTH outside the Speaker Warehouse!)
  const tunnel = new THREE.Group();
  const lenX = ROAD_TUNNEL_LAYOUT.endX - ROAD_TUNNEL_LAYOUT.startX;
  const midX = (ROAD_TUNNEL_LAYOUT.startX + ROAD_TUNNEL_LAYOUT.endX) * 0.5;
  const tz = ROAD_TUNNEL_LAYOUT.centerZ;
  const wZ = ROAD_TUNNEL_LAYOUT.width;
  const hY = ROAD_TUNNEL_LAYOUT.height;

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    map: tex.warehouseConcrete,
    roughness: 0.85,
  });
  const portalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x4d6b38, roughness: 0.92 });
  const stripMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.2,
  });

  // Side walls (North & South of the tunnel roadway)
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(lenX, hY, 0.85), wallMat);
    wall.position.set(midX, hY * 0.5, tz + side * (wZ * 0.5 + 0.42));
    wall.castShadow = true;
    wall.receiveShadow = true;
    tunnel.add(wall);

    colliders.push({
      minX: ROAD_TUNNEL_LAYOUT.startX,
      maxX: ROAD_TUNNEL_LAYOUT.endX,
      minZ: tz + side * (wZ * 0.5 + 0.42) - 0.55,
      maxZ: tz + side * (wZ * 0.5 + 0.42) + 0.55,
    });
  }

  // Reinforced concrete tunnel ceiling roof slab + landscaped grassy hill berm atop
  const roof = new THREE.Mesh(new THREE.BoxGeometry(lenX, 0.75, wZ + 1.8), wallMat);
  roof.position.set(midX, hY + 0.35, tz);
  roof.castShadow = true;
  roof.receiveShadow = true;
  tunnel.add(roof);

  const hillMound = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 13.5, lenX - 4, 14, 1, false, 0, Math.PI), hillMat);
  hillMound.rotation.z = Math.PI / 2;
  hillMound.rotation.x = Math.PI / 2;
  hillMound.scale.set(1, 0.42, 1.0);
  hillMound.position.set(midX, hY + 0.6, tz);
  hillMound.receiveShadow = true;
  tunnel.add(hillMound);

  // Portal arch frames + glowing highway direction sign at both East & West tunnel mouths
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 640;
  signCanvas.height = 128;
  const sCtx = signCanvas.getContext('2d')!;
  sCtx.fillStyle = '#065f46';
  sCtx.fillRect(0, 0, 640, 128);
  sCtx.strokeStyle = '#ffffff';
  sCtx.lineWidth = 6;
  sCtx.strokeRect(5, 5, 630, 118);
  sCtx.fillStyle = '#ffffff';
  sCtx.font = '700 36px "Kanit", sans-serif';
  sCtx.textAlign = 'center';
  sCtx.textBaseline = 'middle';
  sCtx.fillText('อุโมงค์เชื่อมต่อ · สวนสาธารณะ ⇄ วัดโคกนาว', 320, 64);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 });

  for (const endX of [ROAD_TUNNEL_LAYOUT.startX, ROAD_TUNNEL_LAYOUT.endX]) {
    const portalHeader = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.35, wZ + 2.4), portalMat);
    portalHeader.position.set(endX, hY + 0.55, tz);
    tunnel.add(portalHeader);

    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 6.2), signMat);
    signBoard.position.set(endX + (endX < 0 ? -0.75 : 0.75), hY + 0.55, tz);
    tunnel.add(signBoard);
  }

  // Interior overhead tunnel LED light strips
  for (let lx = ROAD_TUNNEL_LAYOUT.startX + 4; lx <= ROAD_TUNNEL_LAYOUT.endX - 4; lx += 7.5) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.45), stripMat);
    strip.position.set(lx, hY - 0.1, tz);
    tunnel.add(strip);
  }

  scene.add(tunnel);
}

function buildCanal2AndBridge(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  normalTex: THREE.CanvasTexture,
  detailScene: THREE.Scene = scene,
): { canal2WaterMesh: THREE.Mesh } {
  // Second scenic creek/canal & walkable bridge farther north at z = -302 leading to huge Wat Khok Nao
  const waterGeo = new THREE.PlaneGeometry(960, 26, 92, 5);
  waterGeo.rotateX(-Math.PI / 2);
  const wPos = waterGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < wPos.count; i++) {
    const x = wPos.getX(i);
    const localZ = wPos.getZ(i);
    wPos.setZ(i, localZ + canal2CenterZ(x));
  }
  waterGeo.computeVertexNormals();
  const canal2WaterMat = new THREE.MeshStandardMaterial({
    color: 0x0f7688,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.08,
    metalness: 0.68,
    envMapIntensity: 1.25,
    transparent: true,
    opacity: 0.92,
  });
  const canal2WaterMesh = new THREE.Mesh(waterGeo, canal2WaterMat);
  canal2WaterMesh.position.y = CANAL2_RIVER_LAYOUT.waterSurfaceY;
  canal2WaterMesh.receiveShadow = true;
  scene.add(canal2WaterMesh);

  const bridgeGroup = new THREE.Group();
  const bx = CANAL2_BRIDGE_LAYOUT.centerX;
  const deckW = CANAL2_BRIDGE_LAYOUT.deckWidth;
  const halfDeckW = deckW * 0.5;
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    map: tex.warehouseConcrete,
    roughness: 0.8,
    metalness: 0.08,
  });
  const railSteelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.8 });
  const goldArchMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.3, metalness: 0.72 });

  const zSamples: number[] = [];
  for (let z = CANAL2_BRIDGE_LAYOUT.rampSouthZ; z >= CANAL2_BRIDGE_LAYOUT.rampNorthZ; z -= 2) {
    zSamples.push(z);
  }
  const deckPos: number[] = [];
  const deckIdx: number[] = [];
  for (let i = 0; i < zSamples.length; i++) {
    const z = zSamples[i];
    const yTop = bridge2DeckHeightAt(z) - 0.02;
    deckPos.push(bx - halfDeckW, yTop, z, bx + halfDeckW, yTop, z);
    if (i < zSamples.length - 1) {
      const b = i * 2;
      deckIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(deckPos, 3));
  deckGeo.setIndex(deckIdx);
  deckGeo.computeVertexNormals();
  const deckMesh = new THREE.Mesh(deckGeo, concreteMat);
  deckMesh.receiveShadow = true;
  bridgeGroup.add(deckMesh);

  const spanLen = CANAL2_BRIDGE_LAYOUT.spanStartZ - CANAL2_BRIDGE_LAYOUT.spanEndZ;
  const spanMidZ = (CANAL2_BRIDGE_LAYOUT.spanStartZ + CANAL2_BRIDGE_LAYOUT.spanEndZ) * 0.5;
  const girder = new THREE.Mesh(new THREE.BoxGeometry(deckW + 0.4, 0.85, spanLen + 1.2), concreteMat);
  girder.position.set(bx, CANAL2_BRIDGE_LAYOUT.deckY - 0.46, spanMidZ);
  girder.castShadow = true;
  bridgeGroup.add(girder);

  for (const pz of [CANAL2_BRIDGE_LAYOUT.spanStartZ, CANAL2_BRIDGE_LAYOUT.spanEndZ]) {
    const abutment = new THREE.Mesh(new THREE.BoxGeometry(deckW + 1.4, 4.6, 2.2), concreteMat);
    abutment.position.set(bx, -0.1, pz);
    bridgeGroup.add(abutment);
  }

  for (const side of [-1, 1]) {
    const railX = bx + side * (halfDeckW + 0.08);
    for (let i = 0; i < zSamples.length - 1; i++) {
      const z0 = zSamples[i];
      const z1 = zSamples[i + 1];
      const y0 = bridge2DeckHeightAt(z0);
      const y1 = bridge2DeckHeightAt(z1);
      const segLen = Math.hypot(z1 - z0, y1 - y0);
      const pitch = Math.atan2(y1 - y0, -(z1 - z0));

      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.45, segLen + 0.12), concreteMat);
      curb.position.set(railX, (y0 + y1) * 0.5 + 0.22, (z0 + z1) * 0.5);
      curb.rotation.x = pitch;
      bridgeGroup.add(curb);

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, segLen + 0.12), goldArchMat);
      topRail.position.set(railX, (y0 + y1) * 0.5 + 0.95, (z0 + z1) * 0.5);
      topRail.rotation.x = pitch;
      bridgeGroup.add(topRail);
    }

    const archPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 14; s++) {
      const t = s / 14;
      const az = CANAL2_BRIDGE_LAYOUT.spanStartZ - t * spanLen;
      archPts.push(new THREE.Vector3(railX, CANAL2_BRIDGE_LAYOUT.deckY + 0.3 + Math.sin(t * Math.PI) * 3.8, az));
    }
    const archMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 16, 0.2, 8, false),
      goldArchMat,
    );
    bridgeGroup.add(archMesh);

    colliders.push({
      minX: railX - 0.35,
      maxX: railX + 0.35,
      minZ: CANAL2_BRIDGE_LAYOUT.rampNorthZ,
      maxZ: CANAL2_BRIDGE_LAYOUT.rampSouthZ,
    });
  }

  const b2Canvas = document.createElement('canvas');
  b2Canvas.width = 640;
  b2Canvas.height = 128;
  const b2Ctx = b2Canvas.getContext('2d')!;
  b2Ctx.fillStyle = '#0f172a';
  b2Ctx.fillRect(0, 0, 640, 128);
  b2Ctx.strokeStyle = '#f59e0b';
  b2Ctx.lineWidth = 6;
  b2Ctx.strokeRect(4, 4, 632, 120);
  b2Ctx.fillStyle = '#fef3c7';
  b2Ctx.font = '700 38px "Kanit", sans-serif';
  b2Ctx.textAlign = 'center';
  b2Ctx.textBaseline = 'middle';
  b2Ctx.fillText('สะพานคลอง 2 · ลานงานวัดโคกนาว', 320, 64);
  const b2Tex = new THREE.CanvasTexture(b2Canvas);
  b2Tex.colorSpace = THREE.SRGBColorSpace;
  const b2Sign = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 1.1, 0.16),
    new THREE.MeshStandardMaterial({ map: b2Tex, roughness: 0.4 }),
  );
  b2Sign.position.set(bx, CANAL2_BRIDGE_LAYOUT.deckY + 4.5, spanMidZ);
  const b2Cross = new THREE.Mesh(new THREE.BoxGeometry(deckW + 0.6, 0.26, 0.3), railSteelMat);
  b2Cross.position.set(bx, CANAL2_BRIDGE_LAYOUT.deckY + 4.05, spanMidZ);
  bridgeGroup.add(b2Sign, b2Cross);

  detailScene.add(bridgeGroup);
  return { canal2WaterMesh };
}

function createParkSparkleRingTexture(primaryHex: string, secondaryHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  const radial = ctx.createRadialGradient(256, 256, 20, 256, 256, 250);
  radial.addColorStop(0.0, primaryHex);
  radial.addColorStop(0.38, secondaryHex);
  radial.addColorStop(0.76, `${primaryHex}44`);
  radial.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = radial;
  ctx.beginPath();
  ctx.arc(256, 256, 250, 0, Math.PI * 2);
  ctx.fill();

  // Concentric neon rings + starburst rays for sparkling floor effect
  for (const r of [118, 178, 224]) {
    ctx.strokeStyle = primaryHex;
    ctx.lineWidth = r === 178 ? 6 : 3.5;
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    ctx.save();
    ctx.translate(256, 256);
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : primaryHex;
    ctx.globalAlpha = i % 2 === 0 ? 0.52 : 0.72;
    ctx.beginPath();
    ctx.moveTo(92, -3);
    ctx.lineTo(238, 0);
    ctx.lineTo(92, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function loadTransparentParkLogoTexture(url: string): THREE.CanvasTexture {
  const logoCanvas = document.createElement('canvas');
  logoCanvas.width = 512;
  logoCanvas.height = 512;
  const logoTex = new THREE.CanvasTexture(logoCanvas);
  logoTex.colorSpace = THREE.SRGBColorSpace;
  const logoImg = new Image();
  logoImg.crossOrigin = 'anonymous';
  logoImg.onload = () => {
    const lctx = logoCanvas.getContext('2d');
    if (!lctx) return;
    lctx.clearRect(0, 0, 512, 512);
    // Preserve aspect ratio centered inside 512x512
    const iw = logoImg.naturalWidth || 512;
    const ih = logoImg.naturalHeight || 512;
    const scale = Math.min(480 / iw, 480 / ih);
    const dw = Math.round(iw * scale);
    const dh = Math.round(ih * scale);
    lctx.drawImage(logoImg, (512 - dw) >> 1, (512 - dh) >> 1, dw, dh);

    const imgData = lctx.getImageData(0, 0, 512, 512);
    const d = imgData.data;
    // Only key out solid black corners if image lacks native transparency
    const isCornerSolidDark =
      d[3] > 235 && d[0] < 18 && d[1] < 18 && d[2] < 18 &&
      d[(511) * 4 + 3] > 235 && d[(511) * 4] < 18;
    if (isCornerSolidDark) {
      const w = 512;
      const h = 512;
      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;
      const isOuterDark = (idx: number) => {
        const p = idx * 4;
        return d[p + 3] > 200 && d[p] < 18 && d[p + 1] < 18 && d[p + 2] < 18;
      };
      for (let x = 0; x < w; x++) {
        for (const y of [0, h - 1]) {
          const idx = y * w + x;
          if (!visited[idx] && isOuterDark(idx)) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        }
      }
      for (let y = 1; y < h - 1; y++) {
        for (const x of [0, w - 1]) {
          const idx = y * w + x;
          if (!visited[idx] && isOuterDark(idx)) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        }
      }
      while (head < tail) {
        const cur = queue[head++];
        d[cur * 4 + 3] = 0;
        const cx = cur % w;
        const cy = (cur / w) | 0;
        const neighbors = [
          cx > 0 ? cur - 1 : -1,
          cx < w - 1 ? cur + 1 : -1,
          cy > 0 ? cur - w : -1,
          cy < h - 1 ? cur + w : -1,
        ];
        for (const n of neighbors) {
          if (n >= 0 && !visited[n] && isOuterDark(n)) {
            visited[n] = 1;
            queue[tail++] = n;
          }
        }
      }
      lctx.putImageData(imgData, 0, 0);
    }
    logoTex.needsUpdate = true;
  };
  logoImg.src = url;
  return logoTex;
}

function buildPublicPark(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
): {
  logoMesh: THREE.Mesh;
  logoMesh2: THREE.Mesh;
  updateParkEffects: (elapsed: number) => void;
  setSnowMode: (active: boolean) => void;
} {
  const park = new THREE.Group();
  const px = PUBLIC_PARK_LAYOUT.centerX;
  const pz = PUBLIC_PARK_LAYOUT.centerZ;
  park.position.set(px, 0, pz);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xd6d3cd,
    map: tex.warehouseConcrete,
    roughness: 0.8,
  });
  const tileBorderMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.65,
    metalness: 0.14,
  });
  const parkLawnMat = new THREE.MeshStandardMaterial({
    color: 0x2f7d3a,
    roughness: 0.92,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.4,
    metalness: 0.08,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.78,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.14,
    metalness: 0.52,
    transparent: true,
    opacity: 0.86,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a24, roughness: 0.75 });
  const roofGreenMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.58 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 });
  const flowerColors = [0xec4899, 0xfacc15, 0xf97316, 0x38bdf8, 0xef4444];

  // 1. Lush expanded 42m park ground, outer circular promenade ring, grand oval centerpiece plaza & 4 wide boulevards
  const parkLawn = new THREE.Mesh(new THREE.CylinderGeometry(42.2, 42.4, 0.06, 64), parkLawnMat);
  parkLawn.position.y = 0.01;
  parkLawn.receiveShadow = true;
  park.add(parkLawn);

  const outerRingWalk = new THREE.Mesh(new THREE.RingGeometry(34.5, 40.8, 64), stoneMat);
  outerRingWalk.rotation.x = -Math.PI / 2;
  outerRingWalk.position.y = 0.05;
  outerRingWalk.receiveShadow = true;
  park.add(outerRingWalk);

  const outerCurb = new THREE.Mesh(new THREE.RingGeometry(40.7, 41.3, 64), tileBorderMat);
  outerCurb.rotation.x = -Math.PI / 2;
  outerCurb.position.y = 0.055;
  park.add(outerCurb);

  // Grand oval central plaza framing BOTH rotating logo monuments + central fountain
  const grandPlaza = new THREE.Mesh(new THREE.CylinderGeometry(19.5, 20.0, 0.14, 56), stoneMat);
  grandPlaza.scale.set(1.24, 1, 0.86);
  grandPlaza.position.y = 0.06;
  grandPlaza.receiveShadow = true;
  park.add(grandPlaza);

  const plazaTrim = new THREE.Mesh(new THREE.RingGeometry(19.0, 19.65, 56), tileBorderMat);
  plazaTrim.rotation.x = -Math.PI / 2;
  plazaTrim.scale.set(1.24, 0.86, 1);
  plazaTrim.position.y = 0.135;
  park.add(plazaTrim);

  // 4 wide radiating boulevards (N/S/E/W) connecting cleanly to all perimeter roads
  for (const rot of [0, Math.PI / 2]) {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.12, 83.4), stoneMat);
    walk.position.y = 0.065;
    walk.rotation.y = rot;
    walk.receiveShadow = true;
    park.add(walk);
  }

  // 2. Central Ornamental Multi-Tier Fountain between the two monuments
  const fountainBasin = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.25, 0.1, 32), ironMat);
  fountainBasin.position.y = 0.15;
  const fountainRim = new THREE.Mesh(new THREE.TorusGeometry(3.26, 0.24, 12, 36), marbleMat);
  fountainRim.rotation.x = Math.PI / 2;
  fountainRim.position.y = 0.28;
  const fountainWater = new THREE.Mesh(new THREE.CylinderGeometry(3.08, 3.08, 0.12, 32), waterMat);
  fountainWater.position.y = 0.26;
  const fountainBowl1 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.45, 0.85, 20), marbleMat);
  fountainBowl1.position.y = 0.95;
  const fountainBowl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.25, 0.7, 18), marbleMat);
  fountainBowl2.position.y = 1.85;
  const fountainSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.75, 12), goldTrimMat);
  fountainSpout.position.y = 2.45;
  const fountainSprayMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fountainSpray = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.4, 18, 1, true), fountainSprayMat);
  fountainSpray.position.y = 2.25;
  fountainSpray.userData.noShadow = true;
  park.add(
    fountainBasin,
    fountainRim,
    fountainWater,
    fountainBowl1,
    fountainBowl2,
    fountainSpout,
    fountainSpray,
  );
  colliders.push({
    minX: px - 2.9,
    maxX: px + 2.9,
    minZ: pz - 2.9,
    maxZ: pz + 2.9,
  });

  // 3. Helper to build a monument pedestal + endless spinning logo + twinkling floor sparkles + rising particle halo
  const buildLogoMonument = (opts: {
    localX: number;
    localZ: number;
    textureUrl: string;
    primaryHex: number;
    secondaryHex: number;
    primaryCss: string;
    secondaryCss: string;
    pedestalTrimHex: number;
  }) => {
    const group = new THREE.Group();
    group.position.set(opts.localX, 0, opts.localZ);

    const accentMat = new THREE.MeshStandardMaterial({
      color: opts.pedestalTrimHex,
      emissive: opts.primaryHex,
      emissiveIntensity: 0.42,
      roughness: 0.28,
      metalness: 0.75,
    });
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.7, 0.56, 28), marbleMat);
    base1.position.y = 0.36;
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.95, 0.62, 28), accentMat);
    base2.position.y = 0.94;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.05, 16), ironMat);
    stem.position.y = 1.72;
    group.add(base1, base2, stem);

    const logoTex = loadTransparentParkLogoTexture(opts.textureUrl);
    const logoMat = new THREE.MeshStandardMaterial({
      map: logoTex,
      emissive: 0xffffff,
      emissiveMap: logoTex,
      emissiveIntensity: 0.36,
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
      roughness: 0.25,
      metalness: 0.12,
    });
    const logoMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.8), logoMat);
    logoMesh.position.set(0, 5.15, 0);
    group.add(logoMesh);

    const glowLight = new THREE.PointLight(opts.primaryHex, 2.5, 24, 1.4);
    glowLight.position.set(0, 3.2, 0);
    group.add(glowLight);

    // Twinkling floor disc directly underneath the spinning logo
    const floorRingTex = createParkSparkleRingTexture(opts.primaryCss, opts.secondaryCss);
    const floorRingMat = new THREE.MeshBasicMaterial({
      map: floorRingTex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const floorRing = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 12.4), floorRingMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.16;
    floorRing.userData.noShadow = true;
    group.add(floorRing);

    // 48 Instanced floor sparkle stars twinkling in and out around the pedestal ("วิ้งๆไปมา")
    const sparkleCount = 48;
    const sparkleGeo = new THREE.OctahedronGeometry(0.24, 0);
    const sparkleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const floorSparkles = new THREE.InstancedMesh(sparkleGeo, sparkleMat, sparkleCount);
    floorSparkles.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(sparkleCount * 3), 3);
    floorSparkles.userData.noShadow = true;
    const sparkleSeeds = Array.from({ length: sparkleCount }, (_, idx) => ({
      angle: (idx / sparkleCount) * Math.PI * 2 + (idx % 3) * 0.19,
      radius: 2.55 + ((idx * 17) % 100) / 24,
      speed: 0.35 + (idx % 5) * 0.11,
      twinkleSpeed: 3.4 + (idx % 7) * 0.85,
      phase: idx * 0.77,
      baseY: 0.22 + (idx % 4) * 0.06,
    }));
    group.add(floorSparkles);

    // 56 Floating shimmering sparkle dust particles orbiting & rising around the logo
    const particleCount = 56;
    const particlePos = new Float32Array(particleCount * 3);
    const particleSeeds = Array.from({ length: particleCount }, (_, idx) => {
      const ang = (idx / particleCount) * Math.PI * 2;
      const rad = 1.9 + (idx % 9) * 0.42;
      const y = 0.35 + ((idx * 13) % 52) * 0.13;
      particlePos[idx * 3] = Math.cos(ang) * rad;
      particlePos[idx * 3 + 1] = y;
      particlePos[idx * 3 + 2] = Math.sin(ang) * rad;
      return { ang, rad, baseY: y, phase: idx * 0.63 };
    });
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
    const particleMat = new THREE.PointsMaterial({
      color: opts.primaryHex,
      size: 0.36,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    particles.userData.noShadow = true;
    group.add(particles);

    park.add(group);
    colliders.push({
      minX: px + opts.localX - 2.35,
      maxX: px + opts.localX + 2.35,
      minZ: pz + opts.localZ - 2.35,
      maxZ: pz + opts.localZ + 2.35,
    });

    return {
      logoMesh,
      floorRing,
      floorRingMat,
      floorSparkles,
      sparkleSeeds,
      particles,
      particleSeeds,
      glowLight,
      primaryHex: opts.primaryHex,
      secondaryHex: opts.secondaryHex,
    };
  };

  // Logo #1: "วัยรุ่น เครื่องใน 2" with Pink Twinkling Floor Effects ("สีชมพูวิ้งๆไปมา")
  const monument1 = buildLogoMonument({
    localX: PUBLIC_PARK_LAYOUT.logoX - px,
    localZ: PUBLIC_PARK_LAYOUT.logoZ - pz,
    textureUrl: '/assets/aistudio/1000149548_27456ccc.png',
    primaryHex: 0xff3ea5,
    secondaryHex: 0xf472b6,
    primaryCss: '#ff3ea5',
    secondaryCss: '#f9a8d4',
    pedestalTrimHex: 0xec4899,
  });

  // Logo #2: "ลั่นทุ่ง SS2" with Red Twinkling Floor Effects ("สีแดงวิ้งๆไปมา")
  const monument2 = buildLogoMonument({
    localX: PUBLIC_PARK_LAYOUT.logo2X - px,
    localZ: PUBLIC_PARK_LAYOUT.logo2Z - pz,
    textureUrl: '/assets/aistudio/KuyRai_975ae69a.png',
    primaryHex: 0xef4444,
    secondaryHex: 0xf97316,
    primaryCss: '#ef4444',
    secondaryCss: '#fca5a5',
    pedestalTrimHex: 0xdc2626,
  });

  // 4. Four Grand Entrance Archways at N/S/E/W perimeter boulevards (wide 7.2m open clearance)
  const archDirs = [
    { x: 0, z: 40.6, rotY: 0 },
    { x: 0, z: -40.6, rotY: Math.PI },
    { x: 40.6, z: 0, rotY: Math.PI / 2 },
    { x: -40.6, z: 0, rotY: -Math.PI / 2 },
  ];
  for (const ad of archDirs) {
    const gate = new THREE.Group();
    gate.position.set(ad.x, 0, ad.z);
    gate.rotation.y = ad.rotY;
    for (const sx of [-4.2, 4.2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.85, 5.2, 0.85), marbleMat);
      col.position.set(sx, 2.6, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.35, 1.15), goldTrimMat);
      cap.position.set(sx, 5.35, 0);
      gate.add(col, cap);
      const wx = px + ad.x + sx * Math.cos(ad.rotY);
      const wz = pz + ad.z - sx * Math.sin(ad.rotY);
      colliders.push({ minX: wx - 0.5, maxX: wx + 0.5, minZ: wz - 0.5, maxZ: wz + 0.5 });
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.68, 0.9), marbleMat);
    beam.position.set(0, 5.8, 0);
    const goldArch = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.24, 1.0), goldTrimMat);
    goldArch.position.set(0, 6.22, 0);
    gate.add(beam, goldArch);
    park.add(gate);
  }

  // 5. Four Corner Shade Pavilions / Gazebos + Benches + Globe Streetlamps + Flowerbeds + Outer Shade Trees
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef3c7,
    emissiveIntensity: 1.9,
  });
  for (let i = 0; i < 4; i++) {
    const ang = Math.PI / 4 + i * (Math.PI / 2);

    // Ornate corner pavilion at r = 27.5m
    const gx = Math.cos(ang) * 27.5;
    const gz = Math.sin(ang) * 27.5;
    const gazebo = new THREE.Group();
    gazebo.position.set(gx, 0, gz);
    gazebo.rotation.y = -ang;
    const gBase = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.22, 8), stoneMat);
    gBase.position.y = 0.11;
    gazebo.add(gBase);
    for (const [cx, cz] of [
      [-2.1, -2.1],
      [2.1, -2.1],
      [-2.1, 2.1],
      [2.1, 2.1],
    ]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 8), woodMat);
      post.position.set(cx, 1.9, cz);
      gazebo.add(post);
    }
    const gRoof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.9, 8), roofGreenMat);
    gRoof.position.y = 4.65;
    gRoof.rotation.y = Math.PI / 8;
    const gLantern = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), lampBulbMat);
    gLantern.position.y = 3.55;
    gazebo.add(gRoof, gLantern);
    park.add(gazebo);
    colliders.push({
      minX: px + gx - 2.3,
      maxX: px + gx + 2.3,
      minZ: pz + gz - 2.3,
      maxZ: pz + gz + 2.3,
    });

    // Benches around the grand oval plaza
    const bx = Math.cos(ang) * 16.4;
    const bz = Math.sin(ang) * 14.2;
    const bench = new THREE.Group();
    bench.position.set(bx, 0.12, bz);
    bench.rotation.y = -ang + Math.PI / 2;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.68), woodMat);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.1), woodMat);
    back.position.set(0, 0.85, -0.26);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.6), ironMat);
    legL.position.set(-1.05, 0.24, 0);
    const legR = legL.clone();
    legR.position.x = 1.05;
    bench.add(seat, back, legL, legR);
    park.add(bench);

    // Double streetlamps per quadrant along outer ring & plaza
    for (const lampSpec of [
      { r: 19.2, aOff: 0.18 },
      { r: 35.8, aOff: -0.22 },
      { r: 35.8, aOff: 0.22 },
    ]) {
      const lx = Math.cos(ang + lampSpec.aOff) * lampSpec.r;
      const lz = Math.sin(ang + lampSpec.aOff) * lampSpec.r;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.3, 8), ironMat);
      pole.position.set(lx, 2.15, lz);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 12), lampBulbMat);
      globe.position.set(lx, 4.45, lz);
      park.add(pole, globe);
    }

    // Lush circular flowerbeds
    for (const fOff of [-0.26, 0.26]) {
      const fx = Math.cos(ang + fOff) * 13.8;
      const fz = Math.sin(ang + fOff) * 11.4;
      const planter = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.95, 0.44, 12), stoneMat);
      planter.position.set(fx, 0.26, fz);
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.84, 0),
        new THREE.MeshStandardMaterial({
          color: flowerColors[(i + (fOff > 0 ? 1 : 0)) % flowerColors.length],
          roughness: 0.7,
        }),
      );
      bush.position.set(fx, 0.72, fz);
      park.add(planter, bush);
    }
  }

  // 6. Leafy park shade trees around outer park ring (keep all 4 wide boulevards & spawn clear!)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4b2f, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b7a38, roughness: 0.8 });
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2 + 0.15;
    const rad = i % 2 === 0 ? 31.8 : 37.5;
    const tx = Math.cos(ang) * rad;
    const tz = Math.sin(ang) * rad;
    if (Math.hypot(px + tx - PUBLIC_PARK_LAYOUT.spawnX, pz + tz - PUBLIC_PARK_LAYOUT.spawnZ) < 8.0) continue;
    if (Math.abs(tx) < 5.6 || Math.abs(tz) < 5.6) continue;

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 4.8, 8), trunkMat);
    trunk.position.set(tx, 2.4, tz);
    trunk.castShadow = true;
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.45, 1), leafMat);
    crown.position.set(tx, 5.55, tz);
    crown.castShadow = true;
    park.add(trunk, crown);
    colliders.push({
      minX: px + tx - 0.58,
      maxX: px + tx + 0.58,
      minZ: pz + tz - 0.58,
      maxZ: pz + tz + 0.58,
    });
  }

  // 7. Welcoming Grand Public Park Sign positioned cleanly right of the south boulevard without blocking monuments
  const pSignCanvas = document.createElement('canvas');
  pSignCanvas.width = 768;
  pSignCanvas.height = 160;
  const psCtx = pSignCanvas.getContext('2d')!;
  psCtx.fillStyle = '#0f172a';
  psCtx.fillRect(0, 0, 768, 160);
  psCtx.strokeStyle = '#ec4899';
  psCtx.lineWidth = 6;
  psCtx.strokeRect(5, 5, 758, 150);
  psCtx.fillStyle = '#f9a8d4';
  psCtx.font = '700 34px "Kanit", sans-serif';
  psCtx.textAlign = 'center';
  psCtx.textBaseline = 'middle';
  psCtx.fillText('สวนสาธารณะ · วัยรุ่น เครื่องใน 2 & ลั่นทุ่ง SS2', 384, 54);
  psCtx.fillStyle = '#e2e8f0';
  psCtx.font = '600 22px "Kanit", sans-serif';
  psCtx.fillText('เดินตามถนนไปทางตะวันตกสู่โกดัง · สะพานคลอง · วัดโคกนาว', 384, 112);
  const pSignTex = new THREE.CanvasTexture(pSignCanvas);
  pSignTex.colorSpace = THREE.SRGBColorSpace;
  const pSignBoard = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.15, 0.16),
    new THREE.MeshStandardMaterial({ map: pSignTex, roughness: 0.4 }),
  );
  pSignBoard.position.set(10.6, 1.95, 22.8);
  pSignBoard.rotation.y = -0.38;
  for (const sx of [-1.95, 1.95]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.95, 8), ironMat);
    leg.position.set(10.6 + sx * Math.cos(-0.38), 0.975, 22.8 - sx * Math.sin(-0.38));
    park.add(leg);
  }
  park.add(pSignBoard);

  scene.add(park);

  // Zero-GC scratch objects for twinkling pink & red floor effects
  const _parkDummy = new THREE.Object3D();
  const _parkColorA = new THREE.Color();
  const _parkColorB = new THREE.Color();
  const _parkWhite = new THREE.Color(0xffffff);

  const updateMonumentSparkles = (
    m: typeof monument1,
    elapsed: number,
    dirSign: number,
  ) => {
    m.floorRing.rotation.z = elapsed * 0.72 * dirSign;
    m.floorRingMat.opacity = 0.72 + 0.24 * Math.sin(elapsed * 4.2 + dirSign);
    m.glowLight.intensity = 2.1 + 0.75 * Math.sin(elapsed * 5.0 + dirSign);

    _parkColorA.setHex(m.primaryHex);
    _parkColorB.setHex(m.secondaryHex);

    for (let i = 0; i < m.sparkleSeeds.length; i++) {
      const s = m.sparkleSeeds[i];
      const ang = s.angle + elapsed * s.speed * dirSign;
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(elapsed * s.twinkleSpeed + s.phase), 2.2);
      const scale = 0.15 + pulse * 1.35;
      _parkDummy.position.set(
        Math.cos(ang) * s.radius,
        s.baseY + Math.sin(elapsed * 2.6 + s.phase) * 0.1,
        Math.sin(ang) * s.radius,
      );
      _parkDummy.rotation.set(0, elapsed * 1.8 * dirSign + s.phase, 0);
      _parkDummy.scale.set(scale, scale * 0.45, scale);
      _parkDummy.updateMatrix();
      m.floorSparkles.setMatrixAt(i, _parkDummy.matrix);

      _parkColorB.copy(_parkColorA).lerp(_parkWhite, pulse * 0.65);
      m.floorSparkles.setColorAt(i, _parkColorB);
    }
    m.floorSparkles.instanceMatrix.needsUpdate = true;
    if (m.floorSparkles.instanceColor) m.floorSparkles.instanceColor.needsUpdate = true;

    const pAttr = m.particles.geometry.attributes.position as THREE.BufferAttribute;
    const arr = pAttr.array as Float32Array;
    for (let i = 0; i < m.particleSeeds.length; i++) {
      const ps = m.particleSeeds[i];
      const ang = ps.ang + elapsed * 0.45 * dirSign;
      const bob = ((elapsed * 0.7 + ps.phase) % 5.8) + 0.35;
      arr[i * 3] = Math.cos(ang) * ps.rad;
      arr[i * 3 + 1] = bob;
      arr[i * 3 + 2] = Math.sin(ang) * ps.rad;
    }
    pAttr.needsUpdate = true;
  };

  const updateParkEffects = (elapsed: number) => {
    fountainSpray.scale.set(
      0.95 + Math.sin(elapsed * 6.5) * 0.08,
      0.92 + Math.cos(elapsed * 5.2) * 0.12,
      0.95 + Math.sin(elapsed * 6.5) * 0.08,
    );
    updateMonumentSparkles(monument1, elapsed, 1);
    updateMonumentSparkles(monument2, elapsed, -1);
  };

  return {
    logoMesh: monument1.logoMesh,
    logoMesh2: monument2.logoMesh,
    updateParkEffects,
    setSnowMode: (active: boolean) => {
      parkLawnMat.map = active ? tex.snowGround : null;
      parkLawnMat.color.setHex(active ? 0xf1f7fc : 0x2f7d3a);
      parkLawnMat.needsUpdate = true;
      roofGreenMat.color.setHex(active ? 0xe0effc : 0x166534);
      leafMat.color.setHex(active ? 0xddebf7 : 0x3b7a38);
    },
  };
}

function buildWatKhokNao(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  watFlagWaveUniform: { value: number },
  poleScene: THREE.Scene = scene,
): void {
  const wat = new THREE.Group();
  // Roadside Ornate Wat Na Khok Gate (ซุ้มประตูวัดนาโคก) positioned strictly BESIDE the main road (ข้างถนน)
  // at (-124, -195) rotated +90 deg (+X) to face the main rural road (watRoadCenterX(-195) = -110.05)
  const archX = WAT_NA_KHOK_LAYOUT.gateX;
  const archZ = WAT_NA_KHOK_LAYOUT.gateZ;
  wat.position.set(archX, 0, archZ);
  wat.rotation.y = WAT_NA_KHOK_LAYOUT.gateRotY;

  const woodBrownMat = new THREE.MeshStandardMaterial({
    color: 0x693a14,
    roughness: 0.72,
    metalness: 0.14,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd99b26,
    roughness: 0.28,
    metalness: 0.78,
  });
  const brickBaseMat = new THREE.MeshStandardMaterial({
    color: 0x9b8655,
    roughness: 0.88,
  });
  const courtyardMat = new THREE.MeshStandardMaterial({
    color: 0xd6d3cd,
    map: tex.warehouseConcrete,
    roughness: 0.85,
  });

  // Paved Temple Entrance Driveway (ทางเข้าประตูวัดโคกนาวเชื่อมจากข้างถนนใหญ่ x=-132 เข้าสู่ลานวัด x=-166)
  const entranceDriveway = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.2, 40), courtyardMat);
  entranceDriveway.position.set(0, 0.1, 3);
  entranceDriveway.receiveShadow = true;
  wat.add(entranceDriveway);

  // Twin ornate temple gate pillars flanking the temple entrance driveway beside the main road
  for (const side of [-1, 1]) {
    const px = side * 5.1;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.3, 1.7), brickBaseMat);
    plinth.position.set(px, 0.65, 0);
    plinth.castShadow = true;
    wat.add(plinth);

    const pillarMain = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 7.6, 16), woodBrownMat);
    pillarMain.position.set(px, 4.9, 0);
    pillarMain.castShadow = true;
    wat.add(pillarMain);

    const pillarSub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 7.4, 14), woodBrownMat);
    pillarSub.position.set(px - side * 0.52, 4.8, 0.35);
    wat.add(pillarSub);

    // Since wat.rotation.y = Math.PI / 2, local (px, 0, 0) maps to world (archX, 0, archZ - px)
    const worldPillarZ = archZ - px;
    colliders.push({
      minX: archX - 0.9,
      maxX: archX + 0.9,
      minZ: worldPillarZ - 0.9,
      maxZ: worldPillarZ + 0.9,
    });
  }

  // Traditional multi-tiered Thai gable archway roof (ซุ้มประตูวัดนาโคก / วัดโคกนาว)
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.0, 2.2), woodBrownMat);
  lintel.position.set(0, 8.7, 0);
  lintel.castShadow = true;
  wat.add(lintel);

  const tier1 = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.1, 2.6), woodBrownMat);
  tier1.position.set(0, 9.65, 0);
  wat.add(tier1);

  const gable = new THREE.Mesh(new THREE.ConeGeometry(4.2, 3.2, 4), woodBrownMat);
  gable.rotation.y = Math.PI / 4;
  gable.scale.set(1.45, 1, 0.55);
  gable.position.set(0, 11.4, 0);
  gable.castShadow = true;
  wat.add(gable);

  // Golden Chofa roof finial spire
  const chofa = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.8, 8), goldMat);
  chofa.position.set(0, 13.4, 0);
  wat.add(chofa);

  // Hanging wooden sign ("วัดนาโคก · วัดโคกนาว")
  const archSignMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.watArchSign,
    roughness: 0.52,
  });
  const archSign = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.3, 0.22), archSignMat);
  archSign.position.set(0, 7.05, 0.2);
  archSign.castShadow = true;
  wat.add(archSign);

  // Roadside Red Sign ("วัดโคกนาว") with Thai & yellow flags right beside the main road shoulder
  const redSignGroup = new THREE.Group();
  redSignGroup.position.set(8.4, 0, 5.2);
  for (const sx of [-1.35, 1.35]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 3.4, 10), new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.7 }));
    post.position.set(sx, 1.7, 0);
    redSignGroup.add(post);
  }
  const redBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 1.35, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.watRedSign, roughness: 0.45 }),
  );
  redBoard.position.set(0, 1.9, 0);
  redSignGroup.add(redBoard);

  // Waving Thai National Flag & Temple Flag on top of red sign
  const flagStaffGeo = new THREE.CylinderGeometry(0.03, 0.036, 0.85, 8);
  const silverStaffMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.72, roughness: 0.25 });
  const goldFinialMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.82, roughness: 0.22 });
  for (const fx of [-1.35, 1.35]) {
    const staff = new THREE.Mesh(flagStaffGeo, silverStaffMat);
    staff.position.set(fx, 3.78, 0);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), goldFinialMat);
    finial.position.set(fx, 4.22, 0);
    redSignGroup.add(staff, finial);
  }

  const thaiFlagGeo = new THREE.PlaneGeometry(0.95, 0.62, 16, 10);
  thaiFlagGeo.translate(0.475, 0, 0);
  const thaiFlagMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.thaiFlag,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  thaiFlagMat.customProgramCacheKey = () => 'thai_flag_cloth_wave_v1';
  thaiFlagMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWaveTime = watFlagWaveUniform;
    shader.vertexShader =
      `uniform float uWaveTime;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float pinWeight = clamp(uv.x, 0.0, 1.0);
        float w1 = sin(uv.x * 7.5 - uWaveTime * 5.2 + uv.y * 1.4);
        float w2 = cos(uv.x * 13.0 - uWaveTime * 8.4) * 0.35;
        transformed.z += (w1 + w2) * 0.105 * pinWeight;
        transformed.y += sin(uv.x * 5.0 - uWaveTime * 4.4) * 0.025 * pinWeight;`,
      );
  };
  const thaiFlag = new THREE.Mesh(thaiFlagGeo, thaiFlagMat);
  thaiFlag.position.set(-1.35, 3.86, 0);

  const yellowFlagGeo = new THREE.PlaneGeometry(0.84, 0.56, 14, 8);
  yellowFlagGeo.translate(0.42, 0, 0);
  const yellowFlagMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  yellowFlagMat.customProgramCacheKey = () => 'thai_flag_cloth_wave_v1';
  yellowFlagMat.onBeforeCompile = thaiFlagMat.onBeforeCompile;
  const yellowFlag = new THREE.Mesh(yellowFlagGeo, yellowFlagMat);
  yellowFlag.position.set(1.35, 3.86, 0);

  redSignGroup.add(thaiFlag, yellowFlag);
  wat.add(redSignGroup);

  // Temple Festival Billboard flanking the other side of the roadside entrance gate
  const bbGroup = new THREE.Group();
  bbGroup.position.set(-9.2, 0, 5.2);
  for (const sx of [-2.1, 2.1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.8, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 }));
    leg.position.set(sx, 2.4, 0);
    bbGroup.add(leg);
  }
  const bbBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 3.1, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.watBillboard, roughness: 0.4 }),
  );
  bbBoard.position.set(0, 3.2, 0);
  bbGroup.add(bbBoard);
  wat.add(bbGroup);

  scene.add(wat);

  // Concrete roadside utility poles strictly on the outer road shoulder (+6.2m off centerline, NEVER on the road!)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 });
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1f2937 });
  const poleCoords = getWatRoadsidePoleCoords();
  const poleTops: THREE.Vector3[] = [];
  for (const [px, pz] of poleCoords) {
    const py = groundHeightAt(px, pz);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 9.5, 0.28), poleMat);
    pole.position.set(px, py + 4.75, pz);
    pole.castShadow = true;
    poleScene.add(pole);

    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.18, 0.18), poleMat);
    crossArm.position.set(px, py + 9.0, pz);
    poleScene.add(crossArm);
    poleTops.push(new THREE.Vector3(px, py + 9.0, pz));
  }
  // Wire segments only between poles on the same side of the canal bridge (skipping spanning directly across bridge)
  for (let i = 0; i < poleTops.length - 1; i++) {
    if (poleCoords[i][1] > -170 && poleCoords[i + 1][1] < -235) continue;
    for (const off of [-0.75, 0.75]) {
      const a = poleTops[i].clone().add(new THREE.Vector3(off, 0, 0));
      const b = poleTops[i + 1].clone().add(new THREE.Vector3(off, 0, 0));
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 1.05;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const wireGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(10));
      poleScene.add(new THREE.Line(wireGeo, wireMat));
    }
  }

  const templeComplex = new THREE.Group();
  const cx = WAT_NA_KHOK_LAYOUT.complexX;
  const cz = WAT_NA_KHOK_LAYOUT.complexZ;
  templeComplex.position.set(cx, 0, cz);
  // Rotate +90 deg (+X) so the wide 36m front perimeter opening & open Audio Demo Grounds face East toward ประตูวัดนาโคก and the main road!
  templeComplex.rotation.y = WAT_NA_KHOK_LAYOUT.complexRotY;

  const whiteWall = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.72 });
  const redRoof = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.42, metalness: 0.22 });
  const demoTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.25,
    roughness: 0.55,
  });

  // 1) Huge Stone Courtyard & Audio Demo Fairgrounds (124m x 116m — front half completely open for huge speaker rigs & lighting!)
  const wallW = 124;
  const wallD = 116;
  const courtyard = new THREE.Mesh(new THREE.BoxGeometry(wallW, 0.24, wallD), courtyardMat);
  courtyard.position.set(0, 0.12, 0);
  courtyard.receiveShadow = true;
  templeComplex.add(courtyard);

  // Subtle painted corner markings showing the huge wide-open Audio Demo Grounds (พื้นที่โล่งๆ งาน Demo เครื่องเสียง ~50m x 64m)
  for (const dx of [-28, 28]) {
    const lineX = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 46), demoTrimMat);
    lineX.position.set(dx, 0.25, 29);
    templeComplex.add(lineX);
  }
  for (const dz of [6, 52]) {
    const lineZ = new THREE.Mesh(new THREE.BoxGeometry(56.2, 0.02, 0.28), demoTrimMat);
    lineZ.position.set(0, 0.25, dz);
    templeComplex.add(lineZ);
  }

  // 2) Ornamental Temple Perimeter Wall (กำแพงแก้วรอบวัดใหญ่ 124m x 116m พร้อมทางเข้าหน้าวัดกว้าง 36m และกำแพงหลังวัดทึบเรียบร้อย)
  const backPerim = new THREE.Mesh(new THREE.BoxGeometry(wallW, 2.3, 0.6), whiteWall);
  backPerim.position.set(0, 1.15, -wallD / 2);

  // Solid collider for rear temple perimeter wall
  colliders.push({
    minX: cx - wallD / 2 - 0.4,
    maxX: cx - wallD / 2 + 0.4,
    minZ: cz - wallW / 2,
    maxZ: cz + wallW / 2,
  });

  const leftPerim = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.3, wallD), whiteWall);
  leftPerim.position.set(-wallW / 2, 1.15, 0);
  const rightPerim = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.3, wallD), whiteWall);
  rightPerim.position.set(wallW / 2, 1.15, 0);
  const frontLeftPerim = new THREE.Mesh(new THREE.BoxGeometry(44, 2.3, 0.6), whiteWall);
  frontLeftPerim.position.set(-40, 1.15, wallD / 2);
  const frontRightPerim = new THREE.Mesh(new THREE.BoxGeometry(44, 2.3, 0.6), whiteWall);
  frontRightPerim.position.set(40, 1.15, wallD / 2);
  templeComplex.add(
    backPerim,
    leftPerim,
    rightPerim,
    frontLeftPerim,
    frontRightPerim,
  );

  for (let px = -58; px <= 58; px += 11) {
    if (Math.abs(px) < 18) continue;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.25, 6), goldMat);
    cap.position.set(px, 2.9, wallD / 2);
    templeComplex.add(cap);
  }

  // 3) Grand Royal Ubosot set back in the Rear Courtyard (พระอุโบสถหลวงขนาดใหญ่)
  const ubosot = new THREE.Group();
  ubosot.position.set(0, 0.2, -32);

  const uBase1 = new THREE.Mesh(new THREE.BoxGeometry(24, 1.2, 34), whiteWall);
  uBase1.position.y = 0.6;
  const uBase2 = new THREE.Mesh(new THREE.BoxGeometry(21, 1.0, 31), goldMat);
  uBase2.position.y = 1.7;
  const uHall = new THREE.Mesh(new THREE.BoxGeometry(15.5, 8.6, 25), whiteWall);
  uHall.position.y = 6.5;
  uHall.castShadow = true;
  ubosot.add(uBase1, uBase2, uHall);

  const colGeo = new THREE.CylinderGeometry(0.38, 0.44, 8.6, 12);
  for (const sx of [-9.0, 9.0]) {
    for (let sz = -13; sz <= 13; sz += 5.2) {
      const col = new THREE.Mesh(colGeo, whiteWall);
      col.position.set(sx, 6.5, sz);
      col.castShadow = true;
      ubosot.add(col);
    }
  }

  const uRoof1 = new THREE.Mesh(new THREE.ConeGeometry(15.8, 5.4, 4), redRoof);
  uRoof1.rotation.y = Math.PI / 4;
  uRoof1.scale.set(0.96, 1, 1.48);
  uRoof1.position.y = 13.0;
  uRoof1.castShadow = true;

  const uRoof2 = new THREE.Mesh(new THREE.ConeGeometry(12.2, 4.8, 4), goldMat);
  uRoof2.rotation.y = Math.PI / 4;
  uRoof2.scale.set(0.9, 1, 1.42);
  uRoof2.position.y = 15.8;

  const uRoof3 = new THREE.Mesh(new THREE.ConeGeometry(8.6, 4.2, 4), redRoof);
  uRoof3.rotation.y = Math.PI / 4;
  uRoof3.scale.set(0.84, 1, 1.35);
  uRoof3.position.y = 18.2;

  const topChofa = new THREE.Mesh(new THREE.ConeGeometry(0.48, 3.0, 8), goldMat);
  topChofa.position.set(0, 21.1, 8.2);
  ubosot.add(uRoof1, uRoof2, uRoof3, topChofa);
  templeComplex.add(ubosot);

  // 4) Giant 36m Golden Phra Maha Chedi / Stupa (พระมหาเจดีย์ทองคำสูงเด่น)
  const chedi = new THREE.Group();
  chedi.position.set(-40, 0.2, -34);
  const cPlinth1 = new THREE.Mesh(new THREE.BoxGeometry(16, 1.8, 16), whiteWall);
  cPlinth1.position.y = 0.9;
  const cPlinth2 = new THREE.Mesh(new THREE.BoxGeometry(12, 1.8, 12), goldMat);
  cPlinth2.position.y = 2.7;
  const cBellLower = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.8, 8.2, 20), goldMat);
  cBellLower.position.y = 7.7;
  cBellLower.castShadow = true;
  const cBellDome = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 4.2, 6.8, 20), goldMat);
  cBellDome.position.y = 15.2;
  const cHarmika = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.7, 3.2), goldMat);
  cHarmika.position.y = 19.4;
  const cSpire = new THREE.Mesh(new THREE.ConeGeometry(1.7, 13.8, 16), goldMat);
  cSpire.position.y = 27.1;
  cSpire.castShadow = true;
  chedi.add(cPlinth1, cPlinth2, cBellLower, cBellDome, cHarmika, cSpire);
  templeComplex.add(chedi);

  // 5) Large Open-Air Thai Sala Pavilion beside the Audio Demo Plaza (ศาลาใหญ่เปิดโล่งข้างลานงาน demo เครื่องเสียง)
  const openSala = new THREE.Group();
  openSala.position.set(42, 0.2, 18);
  const osFloor = new THREE.Mesh(new THREE.BoxGeometry(18, 0.85, 28), whiteWall);
  osFloor.position.y = 0.425;
  osFloor.receiveShadow = true;
  openSala.add(osFloor);
  for (const sx of [-7.8, 7.8]) {
    for (let sz = -12; sz <= 12; sz += 6) {
      const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.6, 12), goldMat);
      pCol.position.set(sx, 3.65, sz);
      pCol.castShadow = true;
      openSala.add(pCol);
    }
  }
  const osRoof1 = new THREE.Mesh(new THREE.ConeGeometry(15.2, 4.4, 4), redRoof);
  osRoof1.rotation.y = Math.PI / 4;
  osRoof1.scale.set(0.88, 1, 1.52);
  osRoof1.position.y = 8.4;
  osRoof1.castShadow = true;
  const osRoof2 = new THREE.Mesh(new THREE.ConeGeometry(10.8, 3.8, 4), goldMat);
  osRoof2.rotation.y = Math.PI / 4;
  osRoof2.scale.set(0.82, 1, 1.44);
  osRoof2.position.y = 10.9;
  openSala.add(osRoof1, osRoof2);
  templeComplex.add(openSala);

  // 6) Rear Merit Sala Hall & Two-Story Golden Bell Tower
  const rearSala = new THREE.Group();
  rearSala.position.set(40, 0.2, -28);
  const sFloor = new THREE.Mesh(new THREE.BoxGeometry(15, 1.1, 24), whiteWall);
  sFloor.position.y = 0.55;
  const sHall = new THREE.Mesh(new THREE.BoxGeometry(12, 5.8, 20), whiteWall);
  sHall.position.y = 4.0;
  sHall.castShadow = true;
  const sRoof1 = new THREE.Mesh(new THREE.ConeGeometry(11.5, 4.4, 4), redRoof);
  sRoof1.rotation.y = Math.PI / 4;
  sRoof1.scale.set(0.92, 1, 1.48);
  sRoof1.position.y = 8.8;
  const sRoof2 = new THREE.Mesh(new THREE.ConeGeometry(8.2, 3.8, 4), goldMat);
  sRoof2.rotation.y = Math.PI / 4;
  sRoof2.scale.set(0.86, 1, 1.4);
  sRoof2.position.y = 11.1;
  rearSala.add(sFloor, sHall, sRoof1, sRoof2);
  templeComplex.add(rearSala);

  const bellTower = new THREE.Group();
  bellTower.position.set(-42, 0.2, -2);
  const btBase = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.6, 6.4), whiteWall);
  btBase.position.y = 2.3;
  const btUpper = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.4, 4.6), woodBrownMat);
  btUpper.position.y = 6.8;
  const btBell = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.9, 14), goldMat);
  btBell.position.y = 6.7;
  const btSpire = new THREE.Mesh(new THREE.ConeGeometry(4.0, 5.8, 4), goldMat);
  btSpire.rotation.y = Math.PI / 4;
  btSpire.position.y = 11.8;
  bellTower.add(btBase, btUpper, btBell, btSpire);
  templeComplex.add(bellTower);

  // 7) Demo Grounds Welcome Signpost flanking the West side of the Open Demo Plaza
  const demoBanner = new THREE.Mesh(
    new THREE.BoxGeometry(14, 3.8, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.watBillboard, roughness: 0.42 }),
  );
  demoBanner.position.set(-48, 2.1, -6);
  demoBanner.rotation.y = Math.PI / 5;
  templeComplex.add(demoBanner);

  // 8) Temple Festival Flag Poles lining ONLY the outer wall flanks (keeping central 56m x 46m Demo Grounds unobstructed!)
  const flagColors = [0xf59e0b, 0xef4444, 0x38bdf8, 0x22c55e, 0xeab308];
  for (let i = 0; i < 6; i++) {
    const fx = i < 3 ? -52 : 52;
    const fz = 12 + (i % 3) * 18;
    const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 7.5, 8), goldMat);
    fPole.position.set(fx, 3.75, fz);
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 3.6),
      new THREE.MeshStandardMaterial({
        color: flagColors[i % flagColors.length],
        emissive: flagColors[i % flagColors.length],
        emissiveIntensity: 0.35,
        side: THREE.DoubleSide,
      }),
    );
    banner.position.set(fx + (fx < 0 ? 0.5 : -0.5), 5.2, fz);
    templeComplex.add(fPole, banner);
  }

  scene.add(templeComplex);
}

function buildPineForestAndRocks(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  registerCullGroup?: (
    group: THREE.Group,
    category: CullCategory,
    x: number,
    z: number,
    radius: number,
  ) => THREE.Group,
): { setSnowMode: (active: boolean) => void } {
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.pineBark,
    roughness: 0.92,
  });
  const needleMat = new THREE.MeshStandardMaterial({
    color: 0x2f4b34,
    roughness: 0.85,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x636b73,
    roughness: 0.92,
    flatShading: true,
  });

  // Deterministic pseudo-random seed for consistent pine grove placement
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const pineSpots: Array<{ x: number; z: number; scale: number; yaw: number; hue: number; sat: number; light: number }> = [];
  for (let i = 0; i < 230; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 28 + rand() * 340;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist - 55;

    // Exclude enlarged warehouse plaza, Vehicle Build Warehouse, canals, Public Park, Huge Relocated Wat Na Khok, and all interconnected roads/tunnel
    if (Math.abs(x) < 29 && z > -44 && z < 20) continue;
    if (
      x >= VEHICLE_WAREHOUSE_FOOTPRINT.minX - 6 &&
      x <= VEHICLE_WAREHOUSE_FOOTPRINT.maxX + 6 &&
      z >= VEHICLE_WAREHOUSE_FOOTPRINT.minZ - 6 &&
      z <= VEHICLE_WAREHOUSE_FOOTPRINT.maxZ + 14
    ) {
      continue;
    }
    if (Math.abs(z - canalCenterZ(x)) < 22) continue;
    if (Math.abs(z - canal2CenterZ(x)) < 18) continue;
    if (isPointInsidePublicPark(x, z) || Math.hypot(x - PUBLIC_PARK_LAYOUT.centerX, z - PUBLIC_PARK_LAYOUT.centerZ) < PUBLIC_PARK_LAYOUT.radius + 6) continue;
    if (isPointInsideWatNaKhokCompound(x, z)) continue;
    if (isPointInRuralVillageZone(x, z, 8)) continue;
    if (isPointInRiceFieldWorkZone(x, z, 9)) continue;
    if (isPointOnRiceFieldBridge(x, z)) continue;
    if (
      Math.abs(x - RICE_FIELD_BRIDGE_LAYOUT.streamCenterX) <
        RICE_FIELD_BRIDGE_LAYOUT.streamHalfWidth + 6 &&
      z >= RICE_FIELD_BRIDGE_LAYOUT.streamMinZ - 6 &&
      z <= RICE_FIELD_BRIDGE_LAYOUT.streamMaxZ + 6
    ) {
      continue;
    }
    if (
      x <= -310 &&
      z >= WAT_REAR_RIVER_LAYOUT.riverMinZ - 8 &&
      z <= WAT_REAR_RIVER_LAYOUT.riverMaxZ + 8
    ) {
      continue;
    }
    if (x >= WAT_NA_KHOK_LAYOUT.minX - 8 && x <= watRoadCenterX(WAT_NA_KHOK_LAYOUT.entranceZ) + 8 && z >= WAT_NA_KHOK_LAYOUT.minZ - 6 && z <= WAT_NA_KHOK_LAYOUT.maxZ + 6) continue;
    if (isPointInCommercialDistrict(x, z, 8) || isPointInRestaurantDistrict(x, z, 7) || (x >= 178 && x <= 326 && z >= 0 && z <= 58)) continue;
    if (isPointNearAnyRoadCorridor(x, z, 11.5)) continue;
    if (z > 176) continue;

    pineSpots.push({
      x,
      z,
      scale: 0.85 + rand() * 0.7,
      yaw: rand() * Math.PI * 2,
      hue: 0.35 + (rand() - 0.5) * 0.04,
      sat: 0.28 + rand() * 0.14,
      light: 0.25 + rand() * 0.1,
    });
  }

  // Mossy boulders along the trail & vast meadow (strictly outside warehouse yard, park, canal, Wat, and roads!)
  const rockCoords: Array<{ x: number; z: number; sx: number; sy: number; sz: number; rx: number; ry: number; rz: number }> = [];
  for (let i = 0; i < 90 && rockCoords.length < 36; i++) {
    const rx = (rand() - 0.5) * 280;
    const rz = 22 + rand() * 145;
    if (Math.abs(rx) < 29 && rz < 24) continue;
    if (
      rx >= VEHICLE_WAREHOUSE_FOOTPRINT.minX - 6 &&
      rx <= VEHICLE_WAREHOUSE_FOOTPRINT.maxX + 6 &&
      rz >= VEHICLE_WAREHOUSE_FOOTPRINT.minZ - 6 &&
      rz <= VEHICLE_WAREHOUSE_FOOTPRINT.maxZ + 14
    ) {
      continue;
    }
    if (isPointInsidePublicPark(rx, rz) || Math.hypot(rx - PUBLIC_PARK_LAYOUT.centerX, rz - PUBLIC_PARK_LAYOUT.centerZ) < PUBLIC_PARK_LAYOUT.radius + 6) continue;
    if (Math.abs(rz - canalCenterZ(rx)) < 22) continue;
    if (Math.abs(rz - canal2CenterZ(rx)) < 18) continue;
    if (isPointInsideWatNaKhokCompound(rx, rz)) continue;
    if (isPointInRiceFieldWorkZone(rx, rz, 8)) continue;
    if (isPointOnRiceFieldBridge(rx, rz)) continue;
    if (
      Math.abs(rx - RICE_FIELD_BRIDGE_LAYOUT.streamCenterX) <
        RICE_FIELD_BRIDGE_LAYOUT.streamHalfWidth + 5 &&
      rz >= RICE_FIELD_BRIDGE_LAYOUT.streamMinZ - 4 &&
      rz <= RICE_FIELD_BRIDGE_LAYOUT.streamMaxZ + 4
    ) {
      continue;
    }
    if (isPointInCommercialDistrict(rx, rz, 6) || isPointInRestaurantDistrict(rx, rz, 6) || (rx >= 180 && rx <= 324 && rz >= 2 && rz <= 52)) continue;
    if (isPointNearAnyRoadCorridor(rx, rz, 10.5)) continue;
    rockCoords.push({
      x: rx,
      z: rz,
      sx: 0.8 + rand() * 1.6,
      sy: 0.45 + rand() * 0.75,
      sz: 0.8 + rand() * 1.5,
      rx: rand(),
      ry: rand(),
      rz: rand(),
    });
  }

  // Shared geometries across spatially chunked pine/rock instanced tiles
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 12.5, 8);
  trunkGeo.translate(0, 6.25, 0);
  const tier1Geo = new THREE.ConeGeometry(3.1, 4.6, 8);
  const tier2Geo = new THREE.ConeGeometry(2.5, 4.2, 8);
  const tier3Geo = new THREE.ConeGeometry(1.75, 3.8, 8);
  const rockGeo = new THREE.DodecahedronGeometry(1.1, 1);

  const FOLIAGE_CELL_SIZE = 100;
  interface FoliageCellBucket {
    pines: typeof pineSpots;
    rocks: typeof rockCoords;
  }
  const cellBuckets = new Map<string, FoliageCellBucket>();
  const getBucket = (wx: number, wz: number): FoliageCellBucket => {
    const key = `${Math.floor(wx / FOLIAGE_CELL_SIZE)},${Math.floor(wz / FOLIAGE_CELL_SIZE)}`;
    let b = cellBuckets.get(key);
    if (!b) {
      b = { pines: [], rocks: [] };
      cellBuckets.set(key, b);
    }
    return b;
  };
  for (const p of pineSpots) {
    colliders.push({ minX: p.x - 0.55, maxX: p.x + 0.55, minZ: p.z - 0.55, maxZ: p.z + 0.55 });
    getBucket(p.x, p.z).pines.push(p);
  }
  for (const r of rockCoords) {
    getBucket(r.x, r.z).rocks.push(r);
  }

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  for (const bucket of cellBuckets.values()) {
    const cellGroup = new THREE.Group();
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    if (bucket.pines.length > 0) {
      const n = bucket.pines.length;
      const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, n);
      trunkInst.castShadow = true;
      trunkInst.receiveShadow = true;
      const tier1Inst = new THREE.InstancedMesh(tier1Geo, needleMat, n);
      const tier2Inst = new THREE.InstancedMesh(tier2Geo, needleMat, n);
      const tier3Inst = new THREE.InstancedMesh(tier3Geo, needleMat, n);
      tier1Inst.castShadow = true;
      tier2Inst.castShadow = true;
      tier3Inst.castShadow = true;

      for (let i = 0; i < n; i++) {
        const p = bucket.pines[i];
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.z < minZ) minZ = p.z;
        if (p.z > maxZ) maxZ = p.z;
        const y = groundHeightAt(p.x, p.z);

        dummy.position.set(p.x, y - 0.1, p.z);
        dummy.rotation.set(0, p.yaw, 0);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(p.x, y + 6.8 * p.scale, p.z);
        dummy.updateMatrix();
        tier1Inst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(p.x, y + 9.4 * p.scale, p.z);
        dummy.updateMatrix();
        tier2Inst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(p.x, y + 11.7 * p.scale, p.z);
        dummy.updateMatrix();
        tier3Inst.setMatrixAt(i, dummy.matrix);

        tint.setHSL(p.hue, p.sat, p.light);
        tier1Inst.setColorAt(i, tint);
        tier2Inst.setColorAt(i, tint);
        tier3Inst.setColorAt(i, tint);
      }

      trunkInst.instanceMatrix.needsUpdate = true;
      tier1Inst.instanceMatrix.needsUpdate = true;
      tier2Inst.instanceMatrix.needsUpdate = true;
      tier3Inst.instanceMatrix.needsUpdate = true;
      if (tier1Inst.instanceColor) tier1Inst.instanceColor.needsUpdate = true;
      if (tier2Inst.instanceColor) tier2Inst.instanceColor.needsUpdate = true;
      if (tier3Inst.instanceColor) tier3Inst.instanceColor.needsUpdate = true;

      trunkInst.computeBoundingSphere();
      tier1Inst.computeBoundingSphere();
      tier2Inst.computeBoundingSphere();
      tier3Inst.computeBoundingSphere();
      cellGroup.add(trunkInst, tier1Inst, tier2Inst, tier3Inst);
    }

    if (bucket.rocks.length > 0) {
      const n = bucket.rocks.length;
      const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, n);
      rockInst.castShadow = true;
      rockInst.receiveShadow = true;
      for (let i = 0; i < n; i++) {
        const r = bucket.rocks[i];
        if (r.x < minX) minX = r.x;
        if (r.x > maxX) maxX = r.x;
        if (r.z < minZ) minZ = r.z;
        if (r.z > maxZ) maxZ = r.z;
        const ry = groundHeightAt(r.x, r.z);
        dummy.position.set(r.x, ry + 0.18, r.z);
        dummy.rotation.set(r.rx, r.ry, r.rz);
        dummy.scale.set(r.sx, r.sy, r.sz);
        dummy.updateMatrix();
        rockInst.setMatrixAt(i, dummy.matrix);
      }
      rockInst.instanceMatrix.needsUpdate = true;
      rockInst.computeBoundingSphere();
      cellGroup.add(rockInst);
    }

    scene.add(cellGroup);
    if (registerCullGroup && Number.isFinite(minX)) {
      const midX = (minX + maxX) * 0.5;
      const midZ = (minZ + maxZ) * 0.5;
      const radius = Math.max(18, Math.hypot((maxX - minX) * 0.5, (maxZ - minZ) * 0.5) + 8);
      registerCullGroup(cellGroup, 'foliage', midX, midZ, radius);
    }
  }

  return {
    setSnowMode: (active: boolean) => {
      needleMat.color.setHex(active ? 0xd0e2f0 : 0x2f4b34);
      rockMat.color.setHex(active ? 0xcad6e2 : 0x636b73);
    },
  };
}

function buildBeachPalms(
  scene: THREE.Scene,
  registerCullGroup?: (
    group: THREE.Group,
    category: CullCategory,
    x: number,
    z: number,
    radius: number,
  ) => THREE.Group,
): { setSnowMode: (active: boolean) => void } {
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f5438, roughness: 0.9 });
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x3b6e28, roughness: 0.78, side: THREE.DoubleSide });

  const palmPositions = [
    [-125, 214],
    [-98, 218],
    [-70, 212],
    [-42, 219],
    [-16, 215],
    [8, 220],
    [34, 214],
    [60, 218],
    [88, 213],
    [118, 219],
    [146, 215],
  ];

  const westPalmsGroup = new THREE.Group();
  const eastPalmsGroup = new THREE.Group();
  scene.add(westPalmsGroup, eastPalmsGroup);
  if (registerCullGroup) {
    registerCullGroup(westPalmsGroup, 'foliage', -70, 216, 66);
    registerCullGroup(eastPalmsGroup, 'foliage', 77, 216, 78);
  }

  for (const [px, pz] of palmPositions) {
    const py = groundHeightAt(px, pz);
    const palm = new THREE.Group();
    palm.position.set(px, py, pz);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 8.2, 8), trunkMat);
    trunk.position.y = 4.1;
    trunk.rotation.z = (px > 0 ? -1 : 1) * 0.14;
    palm.add(trunk);

    const crown = new THREE.Group();
    crown.position.set((px > 0 ? 1 : -1) * 0.55, 8.1, 0);
    for (let f = 0; f < 6; f++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.75, 3.6, 4), frondMat);
      frond.rotation.z = Math.PI * 0.42;
      frond.rotation.y = (f / 6) * Math.PI * 2;
      frond.position.set(Math.cos((f / 6) * Math.PI * 2) * 1.5, -0.35, Math.sin((f / 6) * Math.PI * 2) * 1.5);
      crown.add(frond);
    }
    palm.add(crown);
    (px < 0 ? westPalmsGroup : eastPalmsGroup).add(palm);
  }
  return {
    setSnowMode: (active: boolean) => {
      frondMat.color.setHex(active ? 0xc2d8eb : 0x3b6e28);
    },
  };
}

function buildAudioEquipmentShop(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
): {
  sellerNpc: CharacterRig;
  shopRadioLedMats: THREE.MeshStandardMaterial[];
  vinylBannerGroup: THREE.Group;
} {
  const { centerX, centerZ, width: W, depth: D, floorY, wallHeight: H } = AUDIO_SHOP_LAYOUT;
  const shop = new THREE.Group();
  shop.position.set(centerX, 0, centerZ);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xbec6d0,
    map: tex.warehouseConcrete,
    roughness: 0.84,
  });
  const floorTileMat = new THREE.MeshStandardMaterial({
    color: 0x1e2530,
    roughness: 0.34,
    metalness: 0.22,
  });
  const wallUpperMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.78,
  });
  const wallLowerMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.56,
    metalness: 0.28,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.38,
    metalness: 0.78,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.9,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const woodCounterMat = new THREE.MeshStandardMaterial({
    color: 0x8b5a2b,
    roughness: 0.62,
  });
  const counterTopMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.26,
    metalness: 0.35,
  });
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff3d1,
    emissiveIntensity: 2.1,
    toneMapped: false,
  });
  const accentAmberLedMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.6,
    toneMapped: false,
  });

  // 1. Exterior paved driveway apron linking smoothly to East Park Road (z = 42 -> shop entrance z = 29)
  const apron = new THREE.Mesh(new THREE.BoxGeometry(W + 4, 0.16, 15.5), concreteMat);
  apron.position.set(0, 0.01, D / 2 + 6.8);
  apron.receiveShadow = true;
  shop.add(apron);

  // Smooth concrete step ramp right at the 5m entrance doorway
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.24, 1.9), concreteMat);
  ramp.position.set(0, 0.12, D / 2 + 0.85);
  ramp.rotation.x = 0.12;
  ramp.receiveShadow = true;
  shop.add(ramp);

  // 2. Elevated showroom floor slab + sleek showroom slate tile surface
  const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, floorY, D + 1.2), concreteMat);
  baseSlab.position.set(0, floorY / 2, 0);
  baseSlab.receiveShadow = true;
  shop.add(baseSlab);

  const floorTiles = new THREE.Mesh(new THREE.BoxGeometry(W - 0.2, 0.03, D - 0.2), floorTileMat);
  floorTiles.position.set(0, floorY + 0.015, 0);
  floorTiles.receiveShadow = true;
  shop.add(floorTiles);

  // 3. Architectural Back Wall, Side Walls & Glass Storefront with Wide Open 5m Entrance (+Z)
  const buildTwoToneWall = (len: number, thickness: number, x: number, z: number, rotY: number) => {
    const grp = new THREE.Group();
    grp.position.set(x, floorY, z);
    grp.rotation.y = rotY;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(len, 1.35, thickness), wallLowerMat);
    lower.position.y = 0.675;
    lower.receiveShadow = true;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(len, H - 1.35, thickness), wallUpperMat);
    upper.position.y = 1.35 + (H - 1.35) / 2;
    upper.receiveShadow = true;
    grp.add(lower, upper);
    shop.add(grp);
  };

  buildTwoToneWall(W, 0.36, 0, -D / 2, 0); // North back wall
  buildTwoToneWall(D, 0.36, -W / 2, 0, Math.PI / 2); // West wall
  buildTwoToneWall(D, 0.36, W / 2, 0, Math.PI / 2); // East wall

  // Front storefront flanking left & right of 5m wide entrance opening (doorMinX..doorMaxX)
  const frontSideW = (W - 5.0) / 2; // 8.5m each wing
  for (const side of [-1, 1]) {
    const fx = side * (2.5 + frontSideW / 2);
    // Low knee wall + large clear display glass + steel top lintel
    const knee = new THREE.Mesh(new THREE.BoxGeometry(frontSideW, 0.95, 0.32), wallLowerMat);
    knee.position.set(fx, floorY + 0.475, D / 2);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(frontSideW - 0.35, 3.1), glassMat);
    glass.position.set(fx, floorY + 2.5, D / 2);
    const topLintel = new THREE.Mesh(new THREE.BoxGeometry(frontSideW, 1.35, 0.34), wallLowerMat);
    topLintel.position.set(fx, floorY + H - 0.675, D / 2);
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.1, 0.34), steelMat);
    mullion.position.set(fx, floorY + 2.5, D / 2);
    shop.add(knee, glass, topLintel, mullion);
  }

  // Doorframe pillars & header beam
  for (const dx of [-2.58, 2.58]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, H, 0.38), steelMat);
    post.position.set(dx, floorY + H / 2, D / 2);
    shop.add(post);
  }
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.35, 0.38), wallLowerMat);
  doorHeader.position.set(0, floorY + H - 0.675, D / 2);
  shop.add(doorHeader);

  // Roof slab + front awning overhang
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 1.4, 0.32, D + 1.4), steelMat);
  roof.position.set(0, floorY + H + 0.16, 0);
  roof.castShadow = true;
  shop.add(roof);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.22, 2.3), wallLowerMat);
  awning.position.set(0, floorY + 3.9, D / 2 + 1.15);
  shop.add(awning);

  // Steel support posts atop the front awning holding the centered hanging wrinkled vinyl banner ("ช่างโต้ง โมเครื่องเสียง")
  const bannerW = 6.9;
  const bannerH = 2.05;
  for (const px of [-bannerW / 2 - 0.14, bannerW / 2 + 0.14]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 2.25, 10), steelMat);
    strut.position.set(px, floorY + 3.9 + 1.12, D / 2 + 2.18);
    shop.add(strut);
  }

  // Hanging Wrinkled Vinyl Banner ("ช่างโต้ง โมเครื่องเสียง") suspended centered above the front awning (old text sign removed)
  const vinylBannerGroup = new THREE.Group();
  vinylBannerGroup.position.set(0, floorY + 6.08, D / 2 + 2.22);

  const bannerGeo = new THREE.PlaneGeometry(bannerW, bannerH, 28, 16);
  const bPos = bannerGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bPos.count; i++) {
    const px = bPos.getX(i);
    const py = bPos.getY(i);
    const u = (px + bannerW / 2) / bannerW;
    const v = (py + bannerH / 2) / bannerH;
    const off = computeVinylBannerVertexOffset(u, v);
    bPos.setXYZ(i, px + off.dx, py + off.dy, off.dz);
  }
  bPos.needsUpdate = true;
  bannerGeo.computeVertexNormals();

  const vinylTex = new THREE.TextureLoader().load(
    '/assets/aistudio/file_00000000c0448211a8ad022607d7b4e4_4f0d5014.png',
    (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.anisotropy = 4;
      loaded.needsUpdate = true;
    },
  );
  vinylTex.colorSpace = THREE.SRGBColorSpace;

  const vinylMat = new THREE.MeshStandardMaterial({
    map: vinylTex,
    roughness: 0.42,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const vinylMesh = new THREE.Mesh(bannerGeo, vinylMat);
  vinylMesh.position.set(0, -bannerH / 2 - 0.22, 0);
  vinylMesh.castShadow = true;
  vinylMesh.receiveShadow = true;
  vinylBannerGroup.add(vinylMesh);

  // Horizontal steel hanger bar, tie cords, brass grommets & weighted bottom PVC hem bar
  const hangerBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, bannerW + 0.45, 10), steelMat);
  hangerBar.rotation.z = Math.PI / 2;
  vinylBannerGroup.add(hangerBar);

  const grommetMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.28, metalness: 0.85 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  for (let g = 0; g < 6; g++) {
    const u = g / 5;
    const gx = (u - 0.5) * (bannerW - 0.36);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.28, 6), ropeMat);
    cord.position.set(gx, -0.13, 0.01);
    vinylBannerGroup.add(cord);

    const grommet = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.02, 12), grommetMat);
    grommet.rotation.x = Math.PI / 2;
    grommet.position.set(gx, -0.27, 0.015);
    vinylBannerGroup.add(grommet);
  }

  const bottomHemBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, bannerW + 0.16, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 }),
  );
  bottomHemBar.rotation.z = Math.PI / 2;
  bottomHemBar.position.set(0, -bannerH - 0.24, 0.02);
  vinylBannerGroup.add(bottomHemBar);
  shop.add(vinylBannerGroup);

  // Ceiling LED light battens + 1 clean unshadowed showroom point light
  for (const lx of [-6.5, 0, 6.5]) {
    for (const lz of [-3.5, 3.5]) {
      const batten = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 0.22), ledStripMat);
      batten.position.set(lx, floorY + H - 0.06, lz);
      shop.add(batten);
    }
  }
  const shopPointLight = new THREE.PointLight(0xfff5e4, 2.05, 30, 1.35);
  shopPointLight.position.set(0, floorY + H - 0.85, 1.2);
  shopPointLight.castShadow = false;
  shop.add(shopPointLight);

  // Wall-mounted interior shop banner behind counter ("ยินดีต้อนรับสู่ร้านขายเครื่องเสียง")
  const wallBannerCanvas = document.createElement('canvas');
  wallBannerCanvas.width = 896;
  wallBannerCanvas.height = 176;
  const wbCtx = wallBannerCanvas.getContext('2d')!;
  wbCtx.fillStyle = '#0f172a';
  wbCtx.fillRect(0, 0, 896, 176);
  wbCtx.strokeStyle = '#38bdf8';
  wbCtx.lineWidth = 6;
  wbCtx.strokeRect(6, 6, 884, 164);
  wbCtx.fillStyle = '#f8fafc';
  wbCtx.font = '700 37px "Kanit", sans-serif';
  wbCtx.textAlign = 'center';
  wbCtx.textBaseline = 'middle';
  wbCtx.fillText('SHOWROOM เครื่องเสียงกลางแจ้ง & รถยนต์', 448, 62);
  wbCtx.fillStyle = '#facc15';
  wbCtx.font = '600 26px "Kanit", sans-serif';
  wbCtx.fillText('ดอกลำโพง · ตู้ซับ · กลางแหลม · เพาเวอร์แอมป์', 448, 122);
  const wbTex = new THREE.CanvasTexture(wallBannerCanvas);
  wbTex.colorSpace = THREE.SRGBColorSpace;
  const wallBanner = new THREE.Mesh(
    new THREE.BoxGeometry(6.0, 1.25, 0.08),
    new THREE.MeshStandardMaterial({ map: wbTex, roughness: 0.72, metalness: 0.04 }),
  );
  wallBanner.position.set(0, floorY + 3.45, -D / 2 + 0.24);
  shop.add(wallBanner);

  // 4. Split Air Conditioner Unit (แอร์ติดผนัง) on Upper-Right Back Wall
  const acUnit = new THREE.Group();
  acUnit.position.set(5.4, floorY + 4.15, -D / 2 + 0.36);
  const acWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.38, metalness: 0.1 });
  const acRimMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.4 });
  const acBackFrame = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.52, 0.14), acRimMat);
  acBackFrame.position.set(0, 0, -0.09);
  acUnit.add(acBackFrame);
  const acBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.46, 0.34), acWhiteMat);
  acUnit.add(acBody);
  const acVentSlot = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.11, 0.06), counterTopMat);
  acVentSlot.position.set(0, -0.14, 0.155);
  acUnit.add(acVentSlot);
  const acLouver = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.06, 0.025), acRimMat);
  acLouver.position.set(0, -0.18, 0.19);
  acLouver.rotation.x = 0.55;
  acUnit.add(acLouver);
  const acStripe = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.032, 0.02), acRimMat);
  acStripe.position.set(0, 0.06, 0.172);
  acUnit.add(acStripe);
  const acLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.04, 0.02),
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.8,
      toneMapped: false,
    }),
  );
  acLed.position.set(0.78, 0.1, 0.175);
  acUnit.add(acLed);
  shop.add(acUnit);

  // 5. Front Showroom Counter (เคาน์เตอร์) + Counter Small Plant (ต้นไม้เล็ก) + Counter Radio (วิทยุ)
  const counterLocalZ = AUDIO_SHOP_LAYOUT.counterZ - centerZ;
  const counter = new THREE.Group();
  counter.position.set(0, floorY, counterLocalZ);

  const counterBody = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.84, 0.88), wallLowerMat);
  counterBody.position.y = 0.42;
  counterBody.receiveShadow = true;
  counter.add(counterBody);

  // Warm vertical oak decorative slats on counter front face (+Z)
  for (let sx = -2.25; sx <= 2.25; sx += 0.25) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.74, 0.04), woodCounterMat);
    slat.position.set(sx, 0.41, 0.45);
    counter.add(slat);
  }
  const counterTopSlab = new THREE.Mesh(new THREE.BoxGeometry(5.22, 0.07, 1.04), counterTopMat);
  counterTopSlab.position.y = 0.875;
  counter.add(counterTopSlab);

  const counterUnderLed = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.035, 0.04), accentAmberLedMat);
  counterUnderLed.position.set(0, 0.82, 0.51);
  counter.add(counterUnderLed);
  shop.add(counter);

  // Small Potted Plant (ต้นไม้เล็กบนเคาน์เตอร์)
  const plantGroup = new THREE.Group();
  plantGroup.position.set(1.55, floorY + 0.91, counterLocalZ + 0.06);
  const potMat = new THREE.MeshStandardMaterial({ color: 0xc26d43, roughness: 0.72 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2f853b,
    roughness: 0.52,
    side: THREE.DoubleSide,
  });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.22, 14), potMat);
  pot.position.y = 0.11;
  const potRim = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.155, 0.045, 14), potMat);
  potRim.position.y = 0.21;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.138, 0.02, 12), soilMat);
  soil.position.y = 0.215;
  plantGroup.add(pot, potRim, soil);

  for (let l = 0; l < 9; l++) {
    const ang = (l / 9) * Math.PI * 2;
    const tilt = 0.35 + (l % 3) * 0.22;
    const leafStem = new THREE.Group();
    leafStem.position.set(Math.cos(ang) * 0.02, 0.22, Math.sin(ang) * 0.02);
    leafStem.rotation.y = ang;
    leafStem.rotation.z = tilt;
    const blade = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), leafMat);
    blade.scale.set(0.55, 1.55, 0.18);
    blade.position.y = 0.11 + (l % 2) * 0.04;
    leafStem.add(blade);
    plantGroup.add(leafStem);
  }
  shop.add(plantGroup);

  // Counter Radio playing Café Lounge Bossa Nova (วิทยุบนเคาน์เตอร์)
  const radioGroup = new THREE.Group();
  radioGroup.position.set(
    AUDIO_SHOP_LAYOUT.radioX - centerX,
    floorY + 0.91,
    AUDIO_SHOP_LAYOUT.radioZ - centerZ,
  );
  const radioBodyMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.38, metalness: 0.55 });
  const radioGrillMat = new THREE.MeshStandardMaterial({ color: 0x0d1015, roughness: 0.75, metalness: 0.3 });
  const radioDialMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.25,
    toneMapped: false,
  });

  const radioBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.22), radioBodyMat);
  radioBody.position.y = 0.14;
  radioGroup.add(radioBody);

  // Dual speaker cones/grilles on front (+Z)
  for (const sx of [-0.19, 0.19]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.018, 18), chromeMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(sx, 0.14, 0.106);
    const meshDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.02, 18), radioGrillMat);
    meshDisk.rotation.x = Math.PI / 2;
    meshDisk.position.set(sx, 0.14, 0.108);
    radioGroup.add(ring, meshDisk);
  }
  // Center glowing amber frequency dial + 2 rotary knobs + chrome handle + telescopic antenna
  const dialWindow = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.065, 0.02), radioDialMat);
  dialWindow.position.set(0, 0.185, 0.106);
  radioGroup.add(dialWindow);

  for (const kx of [-0.048, 0.048]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.024, 12), chromeMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, 0.09, 0.116);
    radioGroup.add(knob);
  }
  // Top chrome handle posts + bar
  for (const hx of [-0.18, 0.18]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.06, 8), chromeMat);
    post.position.set(hx, 0.305, 0);
    radioGroup.add(post);
  }
  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.38, 10), chromeMat);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 0.335, 0);
  radioGroup.add(handleBar);

  // Extended whip antenna
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.007, 0.44, 8), chromeMat);
  antenna.position.set(-0.24, 0.47, -0.05);
  antenna.rotation.z = 0.24;
  radioGroup.add(antenna);

  const shopRadioLedMats: THREE.MeshStandardMaterial[] = [];
  const ledColors = [0x22c55e, 0x38bdf8, 0xfacc15];
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: ledColors[i],
      emissive: ledColors[i],
      emissiveIntensity: 1.5,
      toneMapped: false,
    });
    shopRadioLedMats.push(mat);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.016, 0.018), mat);
    led.position.set(-0.04 + i * 0.04, 0.135, 0.114);
    radioGroup.add(led);
  }
  shop.add(radioGroup);

  // 6. Seller NPC (คนขายตัวประกอบ) standing behind counter facing South (+Z)
  const sellerNpc = createAudioShopSellerNpc(tex);
  sellerNpc.root.position.set(
    AUDIO_SHOP_LAYOUT.sellerX,
    floorY,
    AUDIO_SHOP_LAYOUT.sellerZ,
  );
  sellerNpc.root.rotation.y = 0; // +Z faces the open shop entrance & approaching customer
  scene.add(sellerNpc.root);

  // 7. Showroom Display Racks (ชั้นวางของ) Stocked with Prop Models (ตัวประกอบ)
  const modelFactory = new SpeakerModelFactory(tex);
  const rackFrameMat = new THREE.MeshStandardMaterial({ color: 0x181e29, roughness: 0.45, metalness: 0.72 });
  const shelfBoardMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.2 });

  const prepStaticProp = (obj: THREE.Object3D, scale: number, x: number, y: number, z: number, rotY: number) => {
    obj.scale.setScalar(scale);
    obj.position.set(x, y, z);
    obj.rotation.y = rotY;
    obj.traverse((child) => {
      if ((child as THREE.LineSegments).isLineSegments) {
        child.visible = false;
      }
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        mesh.raycast = () => {};
        // Hide floor contact shadows inside elevated display racks so shelf surfaces stay crisp
        const mat = mesh.material as THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
        if (mat && mat.map === tex.contactShadow) {
          mesh.visible = false;
        }
      }
    });
    shop.add(obj);
  };

  const buildSteelRack = (
    rx: number,
    rz: number,
    lenX: number,
    lenZ: number,
    rotY: number,
    shelfYs: number[],
  ) => {
    const rack = new THREE.Group();
    rack.position.set(rx, floorY, rz);
    rack.rotation.y = rotY;
    const rackH = shelfYs[shelfYs.length - 1] + 0.55;
    const hx = lenX / 2 - 0.04;
    const hz = lenZ / 2 - 0.04;
    for (const px of [-hx, hx]) {
      for (const pz of [-hz, hz]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, rackH, 0.06), rackFrameMat);
        post.position.set(px, rackH / 2, pz);
        rack.add(post);
      }
    }
    for (const sy of shelfYs) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(lenX, 0.05, lenZ), shelfBoardMat);
      board.position.y = sy - 0.025;
      board.receiveShadow = true;
      rack.add(board);
    }
    shop.add(rack);
  };

  // West Wall Rack 1 (Subwoofer Drivers TRUNK 875 + Mid/High Speakers) at x = -9.2, z = -3.8
  const rackShelfYs = [0.46, 1.32, 2.18];
  buildSteelRack(-9.3, -3.6, 1.15, 5.2, 0, rackShelfYs);
  // Eye-level shelf (y = 1.32): 4 TRUNK 875 Victory yellow-basket carbon-cone drivers (front + rear upright!)
  const driverConfigs: Array<{ z: number; mode: 'front' | 'rear_upright' }> = [
    { z: -5.4, mode: 'front' },
    { z: -4.2, mode: 'rear_upright' },
    { z: -3.0, mode: 'front' },
    { z: -1.8, mode: 'rear_upright' },
  ];
  for (const dc of driverConfigs) {
    const drv = modelFactory.createTrunk875DriverProp(dc.mode);
    prepStaticProp(drv, 1.15, -9.2, floorY + 1.32, dc.z, Math.PI / 2);
  }
  // Bottom & Top shelves of West Rack 1: Mids & Tweeters
  const westMidTop = ['mid_tamumi_8inch', 'mid_nexon_turbo_horn', 'high_bullet_bar', 'mid_line_array'];
  westMidTop.forEach((id, idx) => {
    const rig = modelFactory.createSpeaker(id, `shop_wm_top_${idx}`);
    prepStaticProp(rig.group, 0.56, -9.25, floorY + 2.18, -5.2 + idx * 1.15, Math.PI / 2);
  });
  const westMidBot = ['mid_pa_box', 'mid_tamumi_8inch', 'mid_nexon_turbo_horn', 'high_bullet_bar'];
  westMidBot.forEach((id, idx) => {
    const rig = modelFactory.createSpeaker(id, `shop_wm_bot_${idx}`);
    prepStaticProp(rig.group, 0.58, -9.25, floorY + 0.46, -5.2 + idx * 1.15, Math.PI / 2);
  });

  // West Wall Rack 2 (Power Amplifiers Wall) at x = -9.3, z = 2.8
  buildSteelRack(-9.3, 2.8, 1.15, 5.4, 0, rackShelfYs);
  const westAmps = [
    'amp_wartech_8000rms',
    'amp_wartech_5000rms',
    'amp_wartech_cyber_td',
    'amp_wartech_3600vz',
    'amp_dv_88d_3500w',
    'amp_heritage_ha6500',
    'amp_heritage_ha3600',
    'amp_heritage_85k_pro',
    'amp_tdk_td26',
    'amp_aek_ab1800',
    'amp_proeuro_ma3000',
    'amp_wartech_1500',
  ];
  westAmps.forEach((id, idx) => {
    const tier = Math.floor(idx / 4);
    const col = idx % 4;
    const rig = modelFactory.createSpeaker(id, `shop_wamp_${idx}`);
    prepStaticProp(rig.group, 0.95, -9.25, floorY + rackShelfYs[tier], 0.85 + col * 1.3, Math.PI / 2);
  });

  // North Back Rack Left (x = -5.6, z = -7.6): Wireless Mics & Pro Amps facing +Z
  buildSteelRack(-5.6, -7.6, 4.4, 1.1, 0, rackShelfYs);
  const backLeftItems = [
    'amp_royal_k3600',
    'amp_nps_pa2000',
    'amp_tafn_q10004',
    'other_soundvision_su990d',
    'other_microtech_mt777s',
    'other_heritage_h2020',
  ];
  backLeftItems.forEach((id, idx) => {
    const tier = idx < 3 ? 1 : 2;
    const col = idx % 3;
    const rig = modelFactory.createSpeaker(id, `shop_bl_${idx}`);
    prepStaticProp(rig.group, 0.95, -7.0 + col * 1.4, floorY + rackShelfYs[tier], -7.55, 0);
  });
  const wartech3600ShopRig = modelFactory.createSpeaker('amp_wartech_3600rms', 'shop_bl_wartech3600rms');
  prepStaticProp(wartech3600ShopRig.group, 0.95, -7.0, floorY + rackShelfYs[0], -7.55, 0);
  const proeuroI2000bShopRig = modelFactory.createSpeaker('amp_proeuro_i2000b', 'shop_bl_proeuro_i2000b');
  prepStaticProp(proeuroI2000bShopRig.group, 0.95, -5.6, floorY + rackShelfYs[0], -7.55, 0);
  const teamAudio4ChShopRig = modelFactory.createSpeaker('amp_team_audio_4ch', 'shop_bl_team_audio_4ch');
  prepStaticProp(teamAudio4ChShopRig.group, 0.95, -4.2, floorY + rackShelfYs[0], -7.55, 0);

  // North Back Rack Right (x = 5.6, z = -7.6): Stage Lights + Additional TRUNK 875 Drivers facing +Z
  buildSteelRack(5.6, -7.6, 4.4, 1.1, 0, rackShelfYs);
  const backRightLights = ['deco_led_par_stage', 'deco_moving_beam', 'deco_led_par_stage'];
  backRightLights.forEach((id, idx) => {
    const rig = modelFactory.createSpeaker(id, `shop_br_light_${idx}`);
    prepStaticProp(rig.group, 0.72, 4.2 + idx * 1.4, floorY + 2.18, -7.55, 0);
  });
  for (let i = 0; i < 3; i++) {
    const drv = modelFactory.createTrunk875DriverProp(i % 2 === 0 ? 'front' : 'rear_upright');
    prepStaticProp(drv, 1.15, 4.2 + i * 1.4, floorY + 1.32, -7.55, 0);
  }

  // East Wall Showroom Risers (Subwoofer Cabinets & Folding X-Table) along x = 8.9 facing -X
  const eastRiser = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 12.6), rackFrameMat);
  eastRiser.position.set(9.1, floorY + 0.14, 0.2);
  shop.add(eastRiser);

  const eastSubs = [
    'sub_dx_horn',
    'sub_wartech_nexon',
    'sub_ch_gip',
    'sub_meow_custom',
    'sub_uacoustic_satuk',
    'sub_bandpass_compact',
  ];
  eastSubs.forEach((id, idx) => {
    const rig = modelFactory.createSpeaker(id, `shop_esub_${idx}`);
    prepStaticProp(rig.group, 0.82, 9.0, floorY + 0.28, -5.0 + idx * 2.05, -Math.PI / 2);
  });

  // Center-right display X-frame table showcasing TRUNK 875 driver pair + Wartech 8000RMS amp
  const xTableRig = modelFactory.createSpeaker('deco_folding_x_table', 'shop_x_table');
  prepStaticProp(xTableRig.group, 0.92, 5.2, floorY, 1.8, -Math.PI / 2);
  const tableTopY = floorY + 0.78 * 0.92;
  const tableDriverFront = modelFactory.createTrunk875DriverProp('front');
  prepStaticProp(tableDriverFront, 1.1, 5.2, tableTopY, 1.4, -Math.PI / 2);
  const tableDriverRear = modelFactory.createTrunk875DriverProp('rear_upright');
  prepStaticProp(tableDriverRear, 1.1, 5.2, tableTopY, 2.2, -Math.PI / 2);

  scene.add(shop);

  // 8. Shop Wall, Counter & Rack Colliders (keeping 5m front entrance & main aisle wide open!)
  const { minX, maxX, minZ, maxZ, doorMinX, doorMaxX } = AUDIO_SHOP_LAYOUT;
  colliders.push(
    { minX: minX - 0.3, maxX: minX + 0.3, minZ, maxZ }, // West wall
    { minX: maxX - 0.3, maxX: maxX + 0.3, minZ, maxZ }, // East wall
    { minX, maxX, minZ: minZ - 0.3, maxZ: minZ + 0.3 }, // North back wall
    { minX, maxX: doorMinX, minZ: maxZ - 0.3, maxZ: maxZ + 0.3 }, // Front-left storefront
    { minX: doorMaxX, maxX, minZ: maxZ - 0.3, maxZ: maxZ + 0.3 }, // Front-right storefront
    {
      minX: AUDIO_SHOP_LAYOUT.counterX - 2.65,
      maxX: AUDIO_SHOP_LAYOUT.counterX + 2.65,
      minZ: AUDIO_SHOP_LAYOUT.counterZ - 0.56,
      maxZ: AUDIO_SHOP_LAYOUT.counterZ + 0.56,
    }, // Showroom counter
    { minX: minX + 0.3, maxX: minX + 2.4, minZ: centerZ - 6.6, maxZ: centerZ + 6.0 }, // West racks
    { minX: maxX - 2.9, maxX: maxX - 0.3, minZ: centerZ - 6.4, maxZ: centerZ + 6.6 }, // East subwoofer riser
    { minX: minX + 2.4, maxX: maxX - 2.4, minZ: minZ + 0.3, maxZ: minZ + 2.1 }, // North back racks
    { minX: centerX + 4.4, maxX: centerX + 6.0, minZ: centerZ + 0.9, maxZ: centerZ + 2.7 }, // Folding X display table
  );

  return { sellerNpc, shopRadioLedMats, vinylBannerGroup };
}

/**
 * Builds the surrounding roadside commercial district flanking the Audio Equipment Shop:
 * - Shared Asphalt Parking Lot (ลานจอดรถ) with painted bays, wheel stops, floodlights, & parked cars
 * - 7-Eleven Convenience Store (เซเว่นอีเลฟเว่น) on the West side (x = 204, z = 19)
 * - 3-Unit 3-Story Commercial Shophouses (อาคารพาณิชย์ 3 ชั้น) on the East side (x = 288, z = 18)
 * - Shade Trees, Ornamental Palms, Planter Curbs, Utility Poles, Benches & Vending Props
 */
function buildCommercialDistrictEnvironment(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
): {
  sevenDoorLeft: THREE.Group;
  sevenDoorRight: THREE.Group;
  sevenSensorLedMat: THREE.MeshStandardMaterial;
  sevenCashierNpc: CharacterRig;
  sevenStockNpc: CharacterRig;
} {
  const {
    minX,
    maxX,
    sevenElevenX,
    sevenElevenZ,
    sevenElevenW,
    sevenElevenD,
    sevenElevenFloorY,
    sevenElevenDoorW,
    shophouseX,
    shophouseZ,
    shophouseW,
    shophouseD,
  } = COMMERCIAL_DISTRICT_LAYOUT;

  const district = new THREE.Group();

  const lotAsphaltCanvas = document.createElement('canvas');
  lotAsphaltCanvas.width = 256;
  lotAsphaltCanvas.height = 256;
  const lac = lotAsphaltCanvas.getContext('2d')!;
  lac.fillStyle = '#2d323b';
  lac.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) {
    const shade = 36 + Math.floor(Math.random() * 26);
    lac.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    lac.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const lotAsphaltTex = new THREE.CanvasTexture(lotAsphaltCanvas);
  lotAsphaltTex.colorSpace = THREE.SRGBColorSpace;
  lotAsphaltTex.wrapS = THREE.RepeatWrapping;
  lotAsphaltTex.wrapT = THREE.RepeatWrapping;
  lotAsphaltTex.repeat.set(20, 6);

  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    map: lotAsphaltTex,
    roughness: 0.88,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xc5ccd6,
    map: tex.warehouseConcrete,
    roughness: 0.84,
  });
  const lineWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
  const lineYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.72 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.25, metalness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // 1. Unified Asphalt Parking Lot Plaza (x = 180..318, z = 11..40, connecting to East Park Rd at z = 42)
  const lotW = maxX - minX; // 138m
  const lotD = 29;
  const lotAsphalt = new THREE.Mesh(new THREE.BoxGeometry(lotW, 0.04, lotD), asphaltMat);
  lotAsphalt.position.set((minX + maxX) / 2, 0.015, 25.5);
  lotAsphalt.receiveShadow = true;
  district.add(lotAsphalt);

  const curbWest = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, lotD), concreteMat);
  curbWest.position.set(minX + 0.22, 0.11, 25.5);
  const curbEast = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, lotD), concreteMat);
  curbEast.position.set(maxX - 0.22, 0.11, 25.5);
  district.add(curbWest, curbEast);

  // Painted parking stalls + yellow wheel stops spaced cleanly across wide gaps
  const buildParkingRow = (startX: number, count: number, bayW: number, bayZ: number) => {
    for (let i = 0; i <= count; i++) {
      const lx = startX + i * bayW;
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.015, 5.2), lineWhiteMat);
      line.position.set(lx, 0.042, bayZ);
      district.add(line);
    }
    for (let i = 0; i < count; i++) {
      const cx = startX + (i + 0.5) * bayW;
      const stop = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 0.18), lineYellowMat);
      stop.position.set(cx, 0.09, bayZ - 2.15);
      district.add(stop);
    }
  };
  buildParkingRow(188, 4, 3.2, 32.0); // 4 stalls West of 7-Eleven entrance (x = 188..200.8)
  buildParkingRow(216, 5, 3.2, 32.0); // 5 stalls in 21m plaza gap between 7-Eleven & Audio Shop (x = 216..232)
  buildParkingRow(261, 5, 3.2, 32.0); // 5 stalls in 21m plaza gap between Audio Shop & Shophouses (x = 261..277)
  buildParkingRow(282, 6, 3.2, 32.0); // 6 stalls in front of Shophouses (x = 282..301.2)

  // Crosswalk stripes centered directly in front of 7-Eleven automatic door (x = 205, z = 28.4)
  for (let s = 0; s < 5; s++) {
    const stripe7 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.016, 1.8), lineWhiteMat);
    stripe7.position.set(sevenElevenX - 1.7 + s * 0.85, 0.042, 28.6);
    district.add(stripe7);
  }

  // Blue "P" Parking Lot Signpost
  const pSignGroup = new THREE.Group();
  pSignGroup.position.set(234.0, 0, 38.2);
  const pPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.2, 10), silverMat);
  pPost.position.y = 1.6;
  pSignGroup.add(pPost);
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 128;
  pCanvas.height = 128;
  const pCtx = pCanvas.getContext('2d')!;
  pCtx.fillStyle = '#1d4ed8';
  pCtx.fillRect(0, 0, 128, 128);
  pCtx.strokeStyle = '#ffffff';
  pCtx.lineWidth = 8;
  pCtx.strokeRect(6, 6, 116, 116);
  pCtx.fillStyle = '#ffffff';
  pCtx.font = '800 72px "Kanit", sans-serif';
  pCtx.textAlign = 'center';
  pCtx.textBaseline = 'middle';
  pCtx.fillText('P', 64, 62);
  const pTex = new THREE.CanvasTexture(pCanvas);
  pTex.colorSpace = THREE.SRGBColorSpace;
  const pBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.85, 0.06),
    new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.35 }),
  );
  pBoard.position.y = 3.05;
  pSignGroup.add(pBoard);
  district.add(pSignGroup);

  // Tall Parking Lot LED Floodlight Poles (4 modern street lamps along z = 38.5)
  const lampHeadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff3c4,
    emissiveIntensity: 1.8,
    toneMapped: false,
  });
  for (const lx of [190, 224.5, 267.5, 306]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 7.6, 10), darkMetalMat);
    pole.position.set(lx, 3.8, 38.4);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.8), darkMetalMat);
    arm.position.set(lx, 7.55, 37.6);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.72), lampHeadMat);
    lamp.position.set(lx, 7.46, 36.9);
    district.add(pole, arm, lamp);
    colliders.push({ minX: lx - 0.25, maxX: lx + 0.25, minZ: 38.15, maxZ: 38.65 });
  }

  // 2. Parked Prop Vehicles in Parking Bays (Silver Thai Pickup, White Sedan, Blue Hatchback)
  const buildParkedCar = (
    cx: number,
    cz: number,
    bodyHex: number,
    isPickup: boolean,
    rotY = 0,
  ) => {
    const car = new THREE.Group();
    car.position.set(cx, 0.035, cz);
    car.rotation.y = rotY;
    const paintMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.28, metalness: 0.55 });
    const cabinGlassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.12, metalness: 0.65 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 });
    const headLightMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.75,
    });
    const tailLightMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.7,
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.58, 4.35), paintMat);
    chassis.position.y = 0.56;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    car.add(chassis);

    const cabLen = isPickup ? 1.85 : 2.35;
    const cabZ = isPickup ? -0.35 : -0.1;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, cabLen), paintMat);
    cab.position.set(0, 1.12, cabZ);
    car.add(cab);

    const glassBand = new THREE.Mesh(new THREE.BoxGeometry(1.69, 0.42, cabLen - 0.14), cabinGlassMat);
    glassBand.position.set(0, 1.12, cabZ);
    car.add(glassBand);

    if (isPickup) {
      const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.12, 1.45), darkMetalMat);
      bedFloor.position.set(0, 0.84, 1.38);
      car.add(bedFloor);
    }

    for (const wx of [-0.9, 0.9]) {
      for (const wz of [-1.32, 1.32]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16), tireMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.34, wz);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.26, 12), silverMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(wx, 0.34, wz);
        car.add(wheel, rim);
      }
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.06), headLightMat);
      hl.position.set(wx * 0.68, 0.64, -2.18);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), tailLightMat);
      tl.position.set(wx * 0.68, 0.64, 2.18);
      car.add(hl, tl);
    }

    district.add(car);
    colliders.push({ minX: cx - 1.05, maxX: cx + 1.05, minZ: cz - 2.25, maxZ: cz + 2.25 });
  };

  buildParkedCar(192.8, 32.0, 0x94a3b8, true, Math.PI); // Silver pickup West of 7-Eleven entrance
  buildParkedCar(224.0, 32.0, 0xf8fafc, false, 0); // White sedan in gap between 7-Eleven & Audio Shop
  buildParkedCar(269.0, 32.0, 0x2563eb, false, Math.PI); // Blue sedan in gap between Audio Shop & Shophouses

  // 3. WALKABLE 7-ELEVEN CONVENIENCE STORE (เซเว่นอีเลฟเว่น เข้าไปด้านในได้ + ประตูอัตโนมัติ + ตู้ไอติม + ชั้นวางของ + พนักงาน)
  const sevenGrp = new THREE.Group();
  sevenGrp.position.set(sevenElevenX, 0, sevenElevenZ);

  const floorY = sevenElevenFloorY; // 0.22
  const storeH = 4.7;
  const wallThick = 0.28;

  const sevenWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 });
  const sevenInteriorWallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.76 });
  const sevenApronMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  const sevenTileMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee9,
    map: tex.warehouseConcrete,
    roughness: 0.48,
    metalness: 0.06,
  });
  const sevenOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const sevenGreenMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    emissive: 0x15803d,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const sevenRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });

  // Exterior concrete apron + smooth sloped ramp at 3.6m automatic sliding door
  const sevenPad = new THREE.Mesh(
    new THREE.BoxGeometry(sevenElevenW + 2.4, floorY, sevenElevenD + 2.4),
    sevenApronMat,
  );
  sevenPad.position.set(0, floorY / 2, 0.5);
  sevenPad.receiveShadow = true;
  sevenGrp.add(sevenPad);

  const sevenRamp = new THREE.Mesh(new THREE.BoxGeometry(5.2, floorY, 1.9), sevenApronMat);
  sevenRamp.position.set(0, floorY / 2, sevenElevenD / 2 + 0.9);
  sevenRamp.rotation.x = 0.115;
  sevenRamp.receiveShadow = true;
  sevenGrp.add(sevenRamp);

  // Checkered bright interior floor tile slab
  const interiorTile = new THREE.Mesh(
    new THREE.BoxGeometry(sevenElevenW - 0.3, 0.03, sevenElevenD - 0.3),
    sevenTileMat,
  );
  interiorTile.position.set(0, floorY + 0.015, 0);
  interiorTile.receiveShadow = true;
  sevenGrp.add(interiorTile);

  // Solid North, West, East perimeter walls
  const backWall7 = new THREE.Mesh(new THREE.BoxGeometry(sevenElevenW, storeH, wallThick), sevenWallMat);
  backWall7.position.set(0, floorY + storeH / 2, -sevenElevenD / 2);
  backWall7.castShadow = true;
  backWall7.receiveShadow = true;
  sevenGrp.add(backWall7);

  for (const side of [-1, 1]) {
    const sideWall7 = new THREE.Mesh(new THREE.BoxGeometry(wallThick, storeH, sevenElevenD), sevenWallMat);
    sideWall7.position.set(side * (sevenElevenW / 2), floorY + storeH / 2, 0);
    sideWall7.castShadow = true;
    sideWall7.receiveShadow = true;
    sevenGrp.add(sideWall7);
  }

  // Front glass wings flanking open 3.6m center doorway (x = -1.8 .. +1.8)
  const wingW = (sevenElevenW - sevenElevenDoorW) / 2; // 7.2m each
  for (const side of [-1, 1]) {
    const wx = side * (sevenElevenDoorW / 2 + wingW / 2);
    const knee = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.72, wallThick), sevenWallMat);
    knee.position.set(wx, floorY + 0.36, sevenElevenD / 2);
    const windowGlass = new THREE.Mesh(new THREE.PlaneGeometry(wingW - 0.3, 2.75), glassMat);
    windowGlass.position.set(wx, floorY + 2.08, sevenElevenD / 2);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(wingW, 1.28, wallThick), sevenWallMat);
    lintel.position.set(wx, floorY + storeH - 0.64, sevenElevenD / 2);
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.75, 0.2), silverMat);
    mullion.position.set(wx, floorY + 2.08, sevenElevenD / 2);
    sevenGrp.add(knee, windowGlass, lintel, mullion);
  }

  // Doorway steel side jambs + top transom lintel + roof ceiling slab
  for (const dx of [-sevenElevenDoorW / 2 - 0.08, sevenElevenDoorW / 2 + 0.08]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, storeH, 0.34), silverMat);
    post.position.set(dx, floorY + storeH / 2, sevenElevenD / 2);
    sevenGrp.add(post);
  }
  const doorTransom = new THREE.Mesh(new THREE.BoxGeometry(sevenElevenDoorW + 0.3, 1.28, wallThick), sevenWallMat);
  doorTransom.position.set(0, floorY + storeH - 0.64, sevenElevenD / 2);
  sevenGrp.add(doorTransom);

  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(sevenElevenW + 0.6, 0.28, sevenElevenD + 0.6), sevenInteriorWallMat);
  roofSlab.position.set(0, floorY + storeH + 0.14, 0);
  roofSlab.castShadow = true;
  sevenGrp.add(roofSlab);

  // Iconic horizontal tri-color band wrapping exterior (Orange / Green / Red)
  const bandY = floorY + 4.05;
  const bandSpecs = [
    { dy: 0.36, h: 0.24, mat: sevenOrangeMat },
    { dy: 0.12, h: 0.22, mat: sevenGreenMat },
    { dy: -0.12, h: 0.24, mat: sevenRedMat },
  ];
  for (const b of bandSpecs) {
    const stripFront = new THREE.Mesh(new THREE.BoxGeometry(sevenElevenW + 0.28, b.h, 0.14), b.mat);
    stripFront.position.set(0, bandY + b.dy, sevenElevenD / 2 + 0.14);
    const stripBack = new THREE.Mesh(new THREE.BoxGeometry(sevenElevenW + 0.28, b.h, 0.14), b.mat);
    stripBack.position.set(0, bandY + b.dy, -sevenElevenD / 2 - 0.14);
    const stripLeft = new THREE.Mesh(new THREE.BoxGeometry(0.14, b.h, sevenElevenD + 0.28), b.mat);
    stripLeft.position.set(-sevenElevenW / 2 - 0.14, bandY + b.dy, 0);
    const stripRight = new THREE.Mesh(new THREE.BoxGeometry(0.14, b.h, sevenElevenD + 0.28), b.mat);
    stripRight.position.set(sevenElevenW / 2 + 0.14, bandY + b.dy, 0);
    sevenGrp.add(stripFront, stripBack, stripLeft, stripRight);
  }

  // Front overhang canopy + illuminated 7-ELEVEN Main Signboard + Overhead Infrared Sensor
  const sevenCanopy = new THREE.Mesh(new THREE.BoxGeometry(sevenElevenW + 0.8, 0.24, 1.9), darkMetalMat);
  sevenCanopy.position.set(0, floorY + 3.48, sevenElevenD / 2 + 0.92);
  sevenGrp.add(sevenCanopy);

  const sevenCanvas = document.createElement('canvas');
  sevenCanvas.width = 512;
  sevenCanvas.height = 160;
  const sc = sevenCanvas.getContext('2d')!;
  sc.fillStyle = '#ffffff';
  sc.fillRect(0, 0, 512, 160);
  sc.fillStyle = '#f97316';
  sc.fillRect(0, 0, 512, 18);
  sc.fillStyle = '#16a34a';
  sc.fillRect(0, 18, 512, 16);
  sc.fillStyle = '#dc2626';
  sc.fillRect(0, 142, 512, 18);
  sc.fillStyle = '#ea580c';
  sc.font = '900 92px "Kanit", sans-serif';
  sc.textAlign = 'center';
  sc.textBaseline = 'middle';
  sc.fillText('7', 112, 86);
  sc.fillStyle = '#15803d';
  sc.font = '900 54px "Kanit", sans-serif';
  sc.fillText('ELEVEn', 298, 76);
  sc.fillStyle = '#0f172a';
  sc.font = '700 22px "Kanit", sans-serif';
  sc.fillText('เปิดบริการ 24 ชั่วโมง · ALL CAFÉ', 298, 120);
  const sevenTex = new THREE.CanvasTexture(sevenCanvas);
  sevenTex.colorSpace = THREE.SRGBColorSpace;
  const sevenSignMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.32, 0.22),
    new THREE.MeshStandardMaterial({
      map: sevenTex,
      emissive: 0xffffff,
      emissiveMap: sevenTex,
      emissiveIntensity: 0.32,
      roughness: 0.45,
    }),
  );
  sevenSignMesh.position.set(0, floorY + 4.12, sevenElevenD / 2 + 0.22);
  sevenGrp.add(sevenSignMesh);

  // Motorized Sliding Automatic Glass Doors (left & right leaves sliding smoothly outward)
  const buildSlidingDoorLeaf = () => {
    const leaf = new THREE.Group();
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.74, 2.75, 0.05), glassMat);
    pane.position.y = floorY + 1.4;
    const topFrame = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.1, 0.08), silverMat);
    topFrame.position.y = floorY + 2.76;
    const botFrame = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 0.08), silverMat);
    botFrame.position.y = floorY + 0.08;
    const safetyStripe = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 0.055), sevenGreenMat);
    safetyStripe.position.y = floorY + 1.15;
    leaf.add(pane, topFrame, botFrame, safetyStripe);
    return leaf;
  };
  const sevenDoorLeft = buildSlidingDoorLeaf();
  sevenDoorLeft.position.set(-0.86, 0, sevenElevenD / 2 + 0.04);
  const sevenDoorRight = buildSlidingDoorLeaf();
  sevenDoorRight.position.set(0.86, 0, sevenElevenD / 2 + 0.04);
  sevenGrp.add(sevenDoorLeft, sevenDoorRight);

  // Overhead Motion Sensor Bar + Indicator LED above sliding doorway
  const sensorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.22), darkMetalMat);
  sensorHousing.position.set(0, floorY + 3.05, sevenElevenD / 2 + 0.22);
  const sevenSensorLedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.9,
    toneMapped: false,
  });
  const sensorLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), sevenSensorLedMat);
  sensorLed.position.set(0, floorY + 3.05, sevenElevenD / 2 + 0.34);
  sevenGrp.add(sensorHousing, sensorLed);

  const welcomeMat = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.02, 1.25), sevenGreenMat);
  welcomeMat.position.set(0, floorY + 0.015, sevenElevenD / 2 + 0.72);
  sevenGrp.add(welcomeMat);

  // Ceiling LED panels + 2 clean unshadowed interior PointLights
  const sevenLedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xf8fafc,
    emissiveIntensity: 2.2,
    toneMapped: false,
  });
  for (const lx of [-5.2, 0, 5.2]) {
    for (const lz of [-3.2, 2.2]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.55), sevenLedMat);
      panel.position.set(lx, floorY + storeH - 0.05, lz);
      sevenGrp.add(panel);
    }
  }
  const sevenLightWest = new THREE.PointLight(0xf8fafc, 1.15, 20, 1.45);
  sevenLightWest.position.set(-4.2, floorY + storeH - 0.7, 0);
  sevenLightWest.castShadow = false;
  const sevenLightEast = new THREE.PointLight(0xf8fafc, 1.15, 20, 1.45);
  sevenLightEast.position.set(3.8, floorY + storeH - 0.7, 0);
  sevenLightEast.castShadow = false;
  sevenGrp.add(sevenLightWest, sevenLightEast);

  // === 7-ELEVEN INTERIOR PROPS ===
  const counterBaseMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
  const counterTopMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.25 });
  const shelfSteelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.42 });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
  });

  // A) Checkout Counter (localX = -4.8, localZ = -2.6..+3.2) with Dual POS Touchscreens & Bun Warmer
  const checkoutCounter = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.96, 5.8), counterBaseMat);
  checkoutCounter.position.set(-4.8, floorY + 0.48, 0.3);
  const checkoutTop = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 5.9), counterTopMat);
  checkoutTop.position.set(-4.8, floorY + 1.0, 0.3);
  const counterStripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 5.82), sevenOrangeMat);
  counterStripe.position.set(-4.31, floorY + 0.82, 0.3);
  sevenGrp.add(checkoutCounter, checkoutTop, counterStripe);

  for (const rz of [1.2, -1.4]) {
    const posStand = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.36), darkMetalMat);
    posStand.position.set(-4.85, floorY + 1.1, rz);
    const posMonitor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.42), darkMetalMat);
    posMonitor.position.set(-4.85, floorY + 1.32, rz);
    const posFace = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.26), screenMat);
    posFace.rotation.y = -Math.PI / 2;
    posFace.position.set(-4.9, floorY + 1.32, rz);
    sevenGrp.add(posStand, posMonitor, posFace);
  }
  const bunWarmer = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.68), glassMat);
  bunWarmer.position.set(-4.8, floorY + 1.35, 2.55);
  const bunTray = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.56), sevenOrangeMat);
  bunTray.position.set(-4.8, floorY + 1.24, 2.55);
  sevenGrp.add(bunWarmer, bunTray);

  // Back Bar Counter along West Wall (All Café Espresso + Slurpee Dispenser behind cashier)
  const backBar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.94, 4.8), counterBaseMat);
  backBar.position.set(-8.35, floorY + 0.47, 0);
  const allCafeMachine = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.9), darkMetalMat);
  allCafeMachine.position.set(-8.35, floorY + 1.3, -1.1);
  const slurpeeMachine = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.85, 0.95), silverMat);
  slurpeeMachine.position.set(-8.35, floorY + 1.36, 1.15);
  const slurpeeLogo = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.8), sevenRedMat);
  slurpeeLogo.position.set(-8.06, floorY + 1.62, 1.15);
  sevenGrp.add(backBar, allCafeMachine, slurpeeMachine, slurpeeLogo);

  // B) 2 Ice Cream Chest Freezers (ตู้ไอติม) at front-right (x = +4.4 & +7.0, z = +4.9)
  const iceColors = [0xf472b6, 0xfef08a, 0x7dd3fc, 0x86efac, 0xfdba74];
  for (const fx of [4.4, 7.0]) {
    const freezer = new THREE.Group();
    freezer.position.set(fx, floorY, 4.9);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.88, 1.15), counterBaseMat);
    body.position.y = 0.44;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.2), sevenGreenMat);
    rim.position.y = 0.9;
    const lidGlass = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.04, 0.98), glassMat);
    lidGlass.position.y = 0.93;
    const frontSign = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 0.04), sevenOrangeMat);
    frontSign.position.set(0, 0.48, -0.59);
    freezer.add(body, rim, lidGlass, frontSign);

    // Colorful ice cream tubs & cones visible inside chest freezer under glass lid
    for (let t = 0; t < 5; t++) {
      const tub = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.18, 0.34),
        new THREE.MeshStandardMaterial({ color: iceColors[t], roughness: 0.42 }),
      );
      tub.position.set(-0.68 + t * 0.34, 0.78, -0.15 + (t % 2) * 0.32);
      freezer.add(tub);
    }
    sevenGrp.add(freezer);
  }

  // C) Central Product Display Shelf Gondolas (ชั้นวางของ) + East Wall Shelf stocked with goods
  const packPalette = [0xef4444, 0xf59e0b, 0x22c55e, 0x3b82f6, 0xa855f7, 0xf43f5e, 0x06b6d4];
  const buildProductGondola = (gx: number, gz: number, width: number, depth: number, doubleSided: boolean) => {
    const g = new THREE.Group();
    g.position.set(gx, floorY, gz);
    const spine = new THREE.Mesh(new THREE.BoxGeometry(doubleSided ? 0.14 : width * 0.9, 1.92, depth), shelfSteelMat);
    spine.position.y = 0.96;
    g.add(spine);

    const tiers = [0.32, 0.82, 1.32, 1.78];
    for (let ti = 0; ti < tiers.length; ti++) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, depth), shelfSteelMat);
      board.position.y = tiers[ti];
      g.add(board);

      const xOffsets = doubleSided ? [-width * 0.28, width * 0.28] : [0];
      for (const xo of xOffsets) {
        const itemsPerRow = Math.max(4, Math.floor(depth / 0.48));
        for (let k = 0; k < itemsPerRow; k++) {
          const iz = -depth / 2 + 0.32 + k * ((depth - 0.64) / Math.max(1, itemsPerRow - 1));
          const col = packPalette[(ti * 3 + k) % packPalette.length];
          const box = new THREE.Mesh(
            new THREE.BoxGeometry(0.24, 0.28 + ((k + ti) % 2) * 0.08, 0.32),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.48 }),
          );
          box.position.set(xo, tiers[ti] + 0.18, iz);
          g.add(box);
        }
      }
    }
    sevenGrp.add(g);
  };

  buildProductGondola(-0.6, -0.4, 1.05, 4.4, true); // Central Gondola A
  buildProductGondola(3.6, -0.4, 1.05, 4.4, true);  // Central Gondola B
  buildProductGondola(8.35, -0.6, 0.72, 5.4, false); // East Wall Shelf

  // D) North Wall Illuminated Beverage Cooler Vault (ตู้แช่เครื่องดื่ม)
  const coolerGrp = new THREE.Group();
  coolerGrp.position.set(2.0, floorY, -6.25);
  const coolerBox = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.65, 0.96), darkMetalMat);
  coolerBox.position.y = 1.325;
  const coolerInterior = new THREE.Mesh(
    new THREE.BoxGeometry(11.1, 2.15, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0xbae6fd, emissiveIntensity: 0.55 }),
  );
  coolerInterior.position.set(0, 1.32, 0.42);
  coolerGrp.add(coolerBox, coolerInterior);

  const drinkColors = [0x22c55e, 0x3b82f6, 0xf97316, 0xef4444, 0x06b6d4, 0xfacc15];
  for (let d = 0; d < 8; d++) {
    const doorX = -4.9 + d * 1.4;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 0.08), silverMat);
    mullion.position.set(doorX - 0.7, 1.32, 0.5);
    const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 2.12), glassMat);
    doorGlass.position.set(doorX, 1.32, 0.51);
    coolerGrp.add(mullion, doorGlass);

    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const rowY = [0.68, 1.22, 1.76][rIdx];
      const bxOffsets = [-0.32, 0, 0.32];
      for (let bIdx = 0; bIdx < bxOffsets.length; bIdx++) {
        const bx = bxOffsets[bIdx];
        const bottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 0.24, 8),
          new THREE.MeshStandardMaterial({
            color: drinkColors[(d + rIdx + bIdx) % drinkColors.length],
            roughness: 0.3,
          }),
        );
        bottle.position.set(doorX + bx, rowY, 0.46);
        coolerGrp.add(bottle);
      }
    }
  }
  sevenGrp.add(coolerGrp);

  // Exterior Sidewalk ATM Kiosk + Tri-color Trash Bins (shifted neatly away from door)
  const atmBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.95, 0.75),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 }),
  );
  atmBox.position.set(-7.2, floorY + 0.975, sevenElevenD / 2 + 0.55);
  const atmScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.42, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.9 }),
  );
  atmScreen.position.set(-7.2, floorY + 1.32, sevenElevenD / 2 + 0.94);
  sevenGrp.add(atmBox, atmScreen);

  // 3D Boonterm Top-Up Kiosk (ตู้บุญเติม) right beside the 7-Eleven sliding doors
  const boontermGrp = new THREE.Group();
  boontermGrp.position.set(BOONTERM_LAYOUT.localX, floorY, BOONTERM_LAYOUT.localZ);

  const btOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.30,
    metalness: 0.08,
  });
  const btSteelMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.42,
    metalness: 0.56,
  });
  const btRubberMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.90,
    metalness: 0.04,
  });
  const btDarkSlotMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.25,
    metalness: 0.25,
  });

  // 1. Orange Floor Plinth & Anti-Slip Rubber Standing Pad
  const btBasePlinth = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.07, 0.86), btOrangeMat);
  btBasePlinth.position.set(0, 0.035, 0.06);
  btBasePlinth.castShadow = true;
  btBasePlinth.receiveShadow = true;

  const btFootPad = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.024, 0.44), btRubberMat);
  btFootPad.position.set(0, 0.082, 0.22);
  btFootPad.receiveShadow = true;

  // 2. Slanted Orange Pedestal Column & Steel Rear Spine
  const btPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.50, 1.04, 0.24), btOrangeMat);
  btPedestal.position.set(0, 0.58, -0.14);
  btPedestal.rotation.x = -0.13;
  btPedestal.castShadow = true;

  const btRearSpine = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.04, 0.07), btSteelMat);
  btRearSpine.position.set(0, 0.58, -0.25);
  btRearSpine.rotation.x = -0.13;

  // 3. Lower Front Graphic Service Decal ("ฝาก/โอนเงิน · เติมวอลเล็ท · ซื้อโปรเสริม · QR")
  const btPosterCanvas = document.createElement('canvas');
  btPosterCanvas.width = 512;
  btPosterCanvas.height = 896;
  const bpc = btPosterCanvas.getContext('2d');
  if (bpc) {
    const grad = bpc.createLinearGradient(0, 0, 0, 896);
    grad.addColorStop(0, '#1e3a8a');
    grad.addColorStop(0.6, '#1d4ed8');
    grad.addColorStop(1, '#2563eb');
    bpc.fillStyle = grad;
    bpc.fillRect(0, 0, 512, 896);

    // Header: ฝาก/โอนเงิน
    bpc.fillStyle = '#ffffff';
    bpc.font = 'bold 48px "Noto Sans Thai", sans-serif';
    bpc.textAlign = 'center';
    bpc.fillText('ฝาก / โอนเงิน', 256, 74);

    // Bank badge tiles (2x4 grid)
    const bankColors = ['#16a34a', '#7e22ce', '#1d4ed8', '#0284c7', '#eab308', '#db2777', '#2563eb', '#15803d'];
    const bankNames = ['KBANK', 'SCB', 'BBL', 'KTB', 'BAY', 'GSB', 'ttb', 'BAAC'];
    for (let i = 0; i < 8; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const bx = 46 + col * 108;
      const by = 104 + row * 86;
      bpc.fillStyle = '#ffffff';
      bpc.fillRect(bx, by, 92, 72);
      bpc.fillStyle = bankColors[i];
      bpc.fillRect(bx + 8, by + 8, 76, 56);
      bpc.fillStyle = '#ffffff';
      bpc.font = 'bold 20px sans-serif';
      bpc.fillText(bankNames[i], bx + 46, by + 43);
    }

    // Wallet header
    bpc.fillStyle = '#fef08a';
    bpc.font = 'bold 42px "Noto Sans Thai", sans-serif';
    bpc.fillText('เติมวอลเล็ท', 256, 342);
    bpc.fillStyle = '#ffffff';
    bpc.font = 'bold 28px "Noto Sans Thai", sans-serif';
    bpc.fillText('เริ่มต้น 10 บาท', 256, 382);

    const walletColors = ['#f97316', '#ef4444', '#22c55e'];
    const walletLabels = ['TrueMoney', 'ShopeePay', 'LINE Pay'];
    for (let i = 0; i < 3; i++) {
      const wx = 58 + i * 136;
      bpc.fillStyle = '#ffffff';
      bpc.fillRect(wx, 404, 120, 74);
      bpc.fillStyle = walletColors[i];
      bpc.fillRect(wx + 8, 412, 104, 58);
      bpc.fillStyle = '#ffffff';
      bpc.font = 'bold 18px sans-serif';
      bpc.fillText(walletLabels[i], wx + 60, 448);
    }

    // Telco header
    bpc.fillStyle = '#ffffff';
    bpc.font = 'bold 36px "Noto Sans Thai", sans-serif';
    bpc.fillText('ซื้อโปร / แพ็กเสริม', 256, 540);
    const telcoColors = ['#84cc16', '#0ea5e9', '#dc2626'];
    const telcoLabels = ['AIS 5G', 'dtac 5G', 'True 5G'];
    for (let i = 0; i < 3; i++) {
      const tx = 58 + i * 136;
      bpc.fillStyle = '#ffffff';
      bpc.fillRect(tx, 564, 120, 74);
      bpc.fillStyle = telcoColors[i];
      bpc.fillRect(tx + 8, 572, 104, 58);
      bpc.fillStyle = '#ffffff';
      bpc.font = 'bold 20px sans-serif';
      bpc.fillText(telcoLabels[i], tx + 60, 608);
    }

    // Bottom QR Promo Card
    bpc.fillStyle = '#ffffff';
    bpc.fillRect(156, 682, 200, 178);
    bpc.fillStyle = '#0f172a';
    for (let qx = 0; qx < 7; qx++) {
      for (let qy = 0; qy < 7; qy++) {
        if ((qx + qy) % 2 === 0 || (qx < 2 && qy < 2) || (qx > 4 && qy < 2)) {
          bpc.fillRect(190 + qx * 19, 704 + qy * 19, 14, 14);
        }
      }
    }
    bpc.fillStyle = '#16a34a';
    bpc.font = 'bold 20px "Noto Sans Thai", sans-serif';
    bpc.fillText('สแกน Line OA', 256, 850);
  }
  const btPosterTex = new THREE.CanvasTexture(btPosterCanvas);
  btPosterTex.colorSpace = THREE.SRGBColorSpace;
  const btPosterMat = new THREE.MeshStandardMaterial({
    map: btPosterTex,
    roughness: 0.36,
    metalness: 0.05,
  });
  const btPosterPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.88), btPosterMat);
  btPosterPlane.position.set(0, 0.59, -0.015);
  btPosterPlane.rotation.x = -0.13;

  // 4. Upper Boonterm Interactive Head Housing + Steel Sides + Top Visor Hood
  const btHeadBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.34), btOrangeMat);
  btHeadBody.position.set(0, 1.38, -0.18);
  btHeadBody.castShadow = true;

  const btHeadSides = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.56, 0.28), btSteelMat);
  btHeadSides.position.set(0, 1.38, -0.22);

  const btTopHood = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.045, 0.11), btOrangeMat);
  btTopHood.position.set(0, 1.675, -0.01);
  btTopHood.rotation.x = 0.08;

  // 5. Recessed Interactive Touchscreen UI (multi-icon Boonterm menu + subtle glow)
  const btScreenCanvas = document.createElement('canvas');
  btScreenCanvas.width = 512;
  btScreenCanvas.height = 384;
  const bsc = btScreenCanvas.getContext('2d');
  if (bsc) {
    bsc.fillStyle = '#0f172a';
    bsc.fillRect(0, 0, 512, 384);
    bsc.fillStyle = '#f97316';
    bsc.fillRect(0, 0, 512, 58);
    bsc.fillStyle = '#ffffff';
    bsc.font = 'bold 30px "Noto Sans Thai", sans-serif';
    bsc.textAlign = 'center';
    bsc.fillText('บุญเติม · เลือกบริการ', 256, 40);

    const tileCols = ['#22c55e', '#3b82f6', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6'];
    const tileTxt = ['เติมเงิน', 'โอนเงิน', 'วอลเล็ท', 'จ่ายบิล', 'ซื้อเน็ต', 'ดูดวง/เกม'];
    for (let i = 0; i < 6; i++) {
      const c = i % 3;
      const r = Math.floor(i / 3);
      const tx = 28 + c * 158;
      const ty = 78 + r * 142;
      bsc.fillStyle = tileCols[i];
      bsc.fillRect(tx, ty, 140, 122);
      bsc.fillStyle = '#ffffff';
      bsc.font = 'bold 26px "Noto Sans Thai", sans-serif';
      bsc.fillText(tileTxt[i], tx + 70, ty + 74);
    }
  }
  const btScreenTex = new THREE.CanvasTexture(btScreenCanvas);
  btScreenTex.colorSpace = THREE.SRGBColorSpace;
  const btScreenMat = new THREE.MeshStandardMaterial({
    map: btScreenTex,
    emissive: 0xffffff,
    emissiveMap: btScreenTex,
    emissiveIntensity: 0.65,
    roughness: 0.18,
  });

  const btScreenBezel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.30, 0.04), btDarkSlotMat);
  btScreenBezel.position.set(0, 1.49, 0.0);
  btScreenBezel.rotation.x = -0.14;

  const btScreenFace = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.25), btScreenMat);
  btScreenFace.position.set(0, 1.493, 0.022);
  btScreenFace.rotation.x = -0.14;

  // 6. Recessed Cash/Coin Acceptor Pocket + Green Bill Feed LED + Chin "บุญเติม" Logo Badge
  const btCashPocket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.06), btDarkSlotMat);
  btCashPocket.position.set(0, 1.24, -0.02);

  const btBillLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.028, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x4ade80, emissiveIntensity: 1.4 }),
  );
  btBillLed.position.set(-0.07, 1.25, 0.015);

  const btCoinSlot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.02), btSteelMat);
  btCoinSlot.position.set(0.11, 1.24, 0.015);

  const btBrandCanvas = document.createElement('canvas');
  btBrandCanvas.width = 256;
  btBrandCanvas.height = 64;
  const bbc = btBrandCanvas.getContext('2d');
  if (bbc) {
    bbc.fillStyle = '#ea580c';
    bbc.fillRect(0, 0, 256, 64);
    bbc.fillStyle = '#ffffff';
    bbc.font = 'bold 36px "Noto Sans Thai", sans-serif';
    bbc.textAlign = 'center';
    bbc.fillText('บุญเติม', 128, 44);
  }
  const btBrandTex = new THREE.CanvasTexture(btBrandCanvas);
  btBrandTex.colorSpace = THREE.SRGBColorSpace;
  const btBrandPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.075),
    new THREE.MeshStandardMaterial({ map: btBrandTex, roughness: 0.35 }),
  );
  btBrandPlate.position.set(0, 1.12, -0.008);

  // Reference Photo Sticker Poster on adjacent 7-Eleven storefront glass ("จุดบริการตู้บุญเติม")
  const btRefTex = new THREE.TextureLoader().load('/assets/aistudio/IMG_0762_c690e7ca.jpeg');
  btRefTex.colorSpace = THREE.SRGBColorSpace;
  const btWindowGuideFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.66, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }),
  );
  btWindowGuideFrame.position.set(3.55, floorY + 1.55, sevenElevenD / 2 + 0.08);
  const btWindowGuidePhoto = new THREE.Mesh(
    new THREE.PlaneGeometry(0.40, 0.58),
    new THREE.MeshStandardMaterial({ map: btRefTex, roughness: 0.32 }),
  );
  btWindowGuidePhoto.position.set(3.55, floorY + 1.55, sevenElevenD / 2 + 0.095);
  sevenGrp.add(btWindowGuideFrame, btWindowGuidePhoto);

  boontermGrp.add(
    btBasePlinth,
    btFootPad,
    btPedestal,
    btRearSpine,
    btPosterPlane,
    btHeadBody,
    btHeadSides,
    btTopHood,
    btScreenBezel,
    btScreenFace,
    btCashPocket,
    btBillLed,
    btCoinSlot,
    btBrandPlate,
  );
  sevenGrp.add(boontermGrp);

  const binColors = [0x22c55e, 0xeab308, 0x3b82f6];
  binColors.forEach((col, bi) => {
    const bin = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.82, 0.48),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }),
    );
    bin.position.set(5.8 + bi * 0.62, floorY + 0.41, sevenElevenD / 2 + 0.52);
    sevenGrp.add(bin);
  });

  // Outdoor 7-Eleven Pylon Totem Sign beside West lot entrance
  const pylon = new THREE.Group();
  pylon.position.set(185.5, 0, 36.2);
  const pylonPole = new THREE.Mesh(new THREE.BoxGeometry(0.46, 6.2, 0.36), silverMat);
  pylonPole.position.y = 3.1;
  const pylonHead = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.45, 0.44),
    new THREE.MeshStandardMaterial({
      map: sevenTex,
      emissive: 0xffffff,
      emissiveMap: sevenTex,
      emissiveIntensity: 0.32,
      roughness: 0.4,
    }),
  );
  pylonHead.position.y = 6.2;
  pylon.add(pylonPole, pylonHead);
  district.add(pylon);
  colliders.push({ minX: 185.0, maxX: 186.0, minZ: 35.8, maxZ: 36.6 });

  district.add(sevenGrp);

  // Exact Walkable Wall & Fixture Colliders for 7-Eleven (keeping 3.6m center doorway & >= 3.0m aisles wide open!)
  const s7MinX = sevenElevenX - sevenElevenW / 2;
  const s7MaxX = sevenElevenX + sevenElevenW / 2;
  const s7MinZ = sevenElevenZ - sevenElevenD / 2;
  const s7MaxZ = sevenElevenZ + sevenElevenD / 2;
  colliders.push(
    { minX: s7MinX - 0.25, maxX: s7MinX + 0.25, minZ: s7MinZ, maxZ: s7MaxZ }, // West wall
    { minX: s7MaxX - 0.25, maxX: s7MaxX + 0.25, minZ: s7MinZ, maxZ: s7MaxZ }, // East wall
    { minX: s7MinX, maxX: s7MaxX, minZ: s7MinZ - 0.25, maxZ: s7MinZ + 0.25 }, // North back wall
    { minX: s7MinX, maxX: sevenElevenX - sevenElevenDoorW / 2, minZ: s7MaxZ - 0.25, maxZ: s7MaxZ + 0.25 }, // Front-left wall
    { minX: sevenElevenX + sevenElevenDoorW / 2, maxX: s7MaxX, minZ: s7MaxZ - 0.25, maxZ: s7MaxZ + 0.25 }, // Front-right wall
    { minX: sevenElevenX - 7.75, maxX: sevenElevenX - 6.65, minZ: s7MaxZ + 0.1, maxZ: s7MaxZ + 1.0 }, // Exterior ATM
    {
      minX: BOONTERM_LAYOUT.worldX - BOONTERM_LAYOUT.width / 2,
      maxX: BOONTERM_LAYOUT.worldX + BOONTERM_LAYOUT.width / 2,
      minZ: BOONTERM_LAYOUT.worldZ - BOONTERM_LAYOUT.depth / 2,
      maxZ: BOONTERM_LAYOUT.worldZ + BOONTERM_LAYOUT.depth / 2,
    }, // Exterior 3D Boonterm Top-Up Kiosk
    { minX: sevenElevenX + 5.5, maxX: sevenElevenX + 7.35, minZ: s7MaxZ + 0.2, maxZ: s7MaxZ + 0.85 }, // Exterior trash bins
    { minX: sevenElevenX - 5.35, maxX: sevenElevenX - 4.25, minZ: sevenElevenZ - 2.65, maxZ: sevenElevenZ + 3.25 }, // Checkout counter
    { minX: sevenElevenX - 8.8, maxX: sevenElevenX - 7.9, minZ: sevenElevenZ - 2.45, maxZ: sevenElevenZ + 2.45 }, // West All Café bar
    { minX: sevenElevenX - 1.15, maxX: sevenElevenX - 0.05, minZ: sevenElevenZ - 2.65, maxZ: sevenElevenZ + 1.85 }, // Gondola A
    { minX: sevenElevenX + 3.05, maxX: sevenElevenX + 4.15, minZ: sevenElevenZ - 2.65, maxZ: sevenElevenZ + 1.85 }, // Gondola B
    { minX: sevenElevenX + 7.9, maxX: sevenElevenX + 8.8, minZ: sevenElevenZ - 3.35, maxZ: sevenElevenZ + 2.15 }, // East wall shelf
    { minX: sevenElevenX + 3.25, maxX: sevenElevenX + 8.15, minZ: sevenElevenZ + 4.25, maxZ: sevenElevenZ + 5.55 }, // Ice cream freezers
    { minX: sevenElevenX - 3.85, maxX: sevenElevenX + 7.85, minZ: sevenElevenZ - 6.8, maxZ: sevenElevenZ - 5.7 }, // North beverage coolers
  );

  // Instantiate detailed Female Cashier & Male Stock Clerk inside 7-Eleven
  const sevenCashierNpc = createSevenElevenStaffNpc(tex, 'cashier_female');
  sevenCashierNpc.root.position.set(sevenElevenX - 6.4, floorY, sevenElevenZ + 1.2);
  sevenCashierNpc.root.rotation.y = Math.PI / 2;
  scene.add(sevenCashierNpc.root);

  const sevenStockNpc = createSevenElevenStaffNpc(tex, 'stock_male');
  sevenStockNpc.root.position.set(sevenElevenX + 2.0, floorY, sevenElevenZ + 3.2);
  sevenStockNpc.root.rotation.y = 0.45;
  scene.add(sevenStockNpc.root);

  // 4. 3-UNIT 3-STORY THAI COMMERCIAL SHOPHOUSES (อาคารพาณิชย์ 3 ชั้น 3 คูหา) at (290, 18) — 21m clear East of Audio Shop
  const shopRowGrp = new THREE.Group();
  shopRowGrp.position.set(shophouseX, 0, shophouseZ);

  const unitColors = [0xe7e2d8, 0xd8dee6, 0xe5d8ce];
  const accentColors = [0x0f766e, 0x1d4ed8, 0xb45309];
  const unitLabels = ['CAFÉ & BAKERY กาแฟสด', 'คลินิก & ร้านขายยา', 'ประดับยนต์ & อะไหล่ซิ่ง'];
  const unitW = shophouseW / 3; // 8m per unit
  const totalH = 11.1; // 3 stories

  const rowSidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(shophouseW + 1.8, 0.24, shophouseD + 2.8),
    concreteMat,
  );
  rowSidewalk.position.set(0, 0.12, 0.8);
  rowSidewalk.receiveShadow = true;
  shopRowGrp.add(rowSidewalk);

  for (let u = 0; u < 3; u++) {
    const ux = -shophouseW / 2 + (u + 0.5) * unitW;
    const facadeMat = new THREE.MeshStandardMaterial({ color: unitColors[u], roughness: 0.78 });
    const trimMat = new THREE.MeshStandardMaterial({ color: accentColors[u], roughness: 0.52 });

    const unitBody = new THREE.Mesh(new THREE.BoxGeometry(unitW - 0.12, totalH, shophouseD), facadeMat);
    unitBody.position.set(ux, 0.24 + totalH / 2, 0);
    unitBody.castShadow = true;
    unitBody.receiveShadow = true;
    shopRowGrp.add(unitBody);

    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.32, totalH + 0.5, 0.45), darkMetalMat);
    pilaster.position.set(ux - unitW / 2 + 0.16, 0.24 + (totalH + 0.5) / 2, shophouseD / 2 + 0.12);
    shopRowGrp.add(pilaster);

    const gfGlass = new THREE.Mesh(new THREE.PlaneGeometry(unitW - 1.2, 2.9), glassMat);
    gfGlass.position.set(ux, 0.24 + 1.55, shophouseD / 2 + 0.08);
    const gfAwning = new THREE.Mesh(new THREE.BoxGeometry(unitW - 0.4, 0.18, 1.6), trimMat);
    gfAwning.position.set(ux, 0.24 + 3.25, shophouseD / 2 + 0.75);
    gfAwning.rotation.x = 0.18;
    shopRowGrp.add(gfGlass, gfAwning);

    const uCanvas = document.createElement('canvas');
    uCanvas.width = 512;
    uCanvas.height = 96;
    const uCtx = uCanvas.getContext('2d')!;
    uCtx.fillStyle = '#0f172a';
    uCtx.fillRect(0, 0, 512, 96);
    uCtx.strokeStyle = '#' + accentColors[u].toString(16).padStart(6, '0');
    uCtx.lineWidth = 6;
    uCtx.strokeRect(4, 4, 504, 88);
    uCtx.fillStyle = '#f8fafc';
    uCtx.font = '700 32px "Kanit", sans-serif';
    uCtx.textAlign = 'center';
    uCtx.textBaseline = 'middle';
    uCtx.fillText(unitLabels[u], 256, 48);
    const uTex = new THREE.CanvasTexture(uCanvas);
    uTex.colorSpace = THREE.SRGBColorSpace;
    const uSign = new THREE.Mesh(
      new THREE.BoxGeometry(unitW - 1.0, 0.92, 0.14),
      new THREE.MeshStandardMaterial({ map: uTex, roughness: 0.45 }),
    );
    uSign.position.set(ux, 0.24 + 3.88, shophouseD / 2 + 0.14);
    shopRowGrp.add(uSign);

    for (const floorIdx of [1, 2]) {
      const fy = 0.24 + floorIdx * 3.55;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(unitW - 0.3, 0.18, 1.15), concreteMat);
      slab.position.set(ux, fy + 0.72, shophouseD / 2 + 0.55);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(unitW - 0.5, 0.85, 0.08), darkMetalMat);
      rail.position.set(ux, fy + 1.24, shophouseD / 2 + 1.08);
      const windowPane = new THREE.Mesh(
        new THREE.BoxGeometry(unitW - 2.0, 2.05, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.2, metalness: 0.45 }),
      );
      windowPane.position.set(ux - 0.3, fy + 1.85, shophouseD / 2 + 0.06);
      const acBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.62, 0.36),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }),
      );
      acBox.position.set(ux + unitW / 2 - 1.1, fy + 1.35, shophouseD / 2 + 0.22);
      shopRowGrp.add(slab, rail, windowPane, acBox);
    }

    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.35, 14), silverMat);
    tank.position.set(ux + 1.5, 0.24 + totalH + 0.68, -2.5);
    shopRowGrp.add(tank);
  }
  const endPilaster = new THREE.Mesh(new THREE.BoxGeometry(0.32, totalH + 0.5, 0.45), darkMetalMat);
  endPilaster.position.set(shophouseW / 2 - 0.16, 0.24 + (totalH + 0.5) / 2, shophouseD / 2 + 0.12);
  shopRowGrp.add(endPilaster);

  district.add(shopRowGrp);
  colliders.push({
    minX: shophouseX - shophouseW / 2 - 0.3,
    maxX: shophouseX + shophouseW / 2 + 0.3,
    minZ: shophouseZ - shophouseD / 2 - 0.3,
    maxZ: shophouseZ + shophouseD / 2 + 0.9,
  });

  // 5. SHADE TREES, ORNAMENTAL PALMS & PLANTER ISLANDS (ต้นไม้และกระบะต้นไม้รอบลานจอดรถและช่องห่าง 21 เมตร)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 0.88 });
  const canopyMat1 = new THREE.MeshStandardMaterial({ color: 0x2f6e32, roughness: 0.76 });
  const canopyMat2 = new THREE.MeshStandardMaterial({ color: 0x3d823b, roughness: 0.72 });
  const planterSoilMat = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.95 });

  const buildShadeTreeInPlanter = (tx: number, tz: number, scale = 1.0, hasPlanter = true) => {
    const grp = new THREE.Group();
    grp.position.set(tx, 0, tz);
    if (hasPlanter) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 2.2), concreteMat);
      box.position.y = 0.21;
      const soil = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.9), planterSoilMat);
      soil.position.y = 0.42;
      grp.add(box, soil);
      colliders.push({ minX: tx - 1.1, maxX: tx + 1.1, minZ: tz - 1.1, maxZ: tz + 1.1 });
    } else {
      colliders.push({ minX: tx - 0.45, maxX: tx + 0.45, minZ: tz - 0.45, maxZ: tz + 0.45 });
    }

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 3.2 * scale, 9), trunkMat);
    trunk.position.y = (hasPlanter ? 0.4 : 0) + 1.6 * scale;
    trunk.castShadow = true;
    grp.add(trunk);

    const crownY = (hasPlanter ? 0.4 : 0) + 3.4 * scale;
    const crownA = new THREE.Mesh(new THREE.DodecahedronGeometry(1.65 * scale, 1), canopyMat1);
    crownA.position.set(0, crownY, 0);
    crownA.scale.set(1.25, 0.85, 1.25);
    crownA.castShadow = true;
    const crownB = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25 * scale, 1), canopyMat2);
    crownB.position.set(0.45 * scale, crownY + 0.75 * scale, -0.25 * scale);
    crownB.scale.set(1.15, 0.85, 1.15);
    const crownC = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1 * scale, 1), canopyMat2);
    crownC.position.set(-0.55 * scale, crownY + 0.55 * scale, 0.35 * scale);
    grp.add(crownA, crownB, crownC);

    district.add(grp);
  };

  // Planter trees centered symmetrically inside the 21m separation plazas & flanking edges
  buildShadeTreeInPlanter(191.0, 24.5, 1.08, true);
  buildShadeTreeInPlanter(224.5, 22.0, 1.05, true);
  buildShadeTreeInPlanter(267.5, 22.0, 1.05, true);
  buildShadeTreeInPlanter(308.0, 24.5, 1.1, true);
  buildShadeTreeInPlanter(308.0, 36.2, 0.95, true);

  for (const rtx of [184, 246, 274, 302]) {
    buildShadeTreeInPlanter(rtx, 50.5, 1.18, false);
  }

  scene.add(district);
  return {
    sevenDoorLeft,
    sevenDoorRight,
    sevenSensorLedMat,
    sevenCashierNpc,
    sevenStockNpc,
  };
}

/**
 * Natural Behind-Wat-Na-Khok Riverside Canal Water Ribbon (flowing South to join Canal 2).
 */
function buildWatRearRiverWater(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  isSoftwareGl: boolean,
): {
  update: (elapsed: number, waterColorHex?: number) => void;
} {
  const L = WAT_REAR_RIVER_LAYOUT;
  const grp = new THREE.Group();

  const riverSegsZ = isSoftwareGl ? 36 : 64;
  const riverPos: number[] = [];
  const riverUvs: number[] = [];
  const riverIndices: number[] = [];
  for (let i = 0; i <= riverSegsZ; i++) {
    const t = i / riverSegsZ;
    const z = L.riverMinZ + (L.riverMaxZ - L.riverMinZ) * t;
    const cx = rearRiverCenterX(z);
    riverPos.push(cx - L.riverHalfWidth, 0, z);
    riverPos.push(cx + L.riverHalfWidth, 0, z);
    riverUvs.push(0, t * 14, 1, t * 14);
    if (i < riverSegsZ) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      riverIndices.push(a, b, c, b, d, c);
    }
  }
  const rearRiverGeo = new THREE.BufferGeometry();
  rearRiverGeo.setAttribute('position', new THREE.Float32BufferAttribute(riverPos, 3));
  rearRiverGeo.setAttribute('uv', new THREE.Float32BufferAttribute(riverUvs, 2));
  rearRiverGeo.setIndex(riverIndices);
  rearRiverGeo.computeVertexNormals();

  const rearRiverNormalTex = tex.waterNormal.clone();
  rearRiverNormalTex.repeat.set(2.5, 4);
  rearRiverNormalTex.needsUpdate = true;
  const rearRiverWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0e5c78,
    normalMap: rearRiverNormalTex,
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughness: 0.08,
    metalness: 0.65,
    envMapIntensity: 1.25,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const rearRiverWaterMesh = new THREE.Mesh(
    rearRiverGeo,
    rearRiverWaterMat,
  );
  rearRiverWaterMesh.position.y = L.riverWaterSurfaceY;
  rearRiverWaterMesh.receiveShadow = true;
  grp.add(rearRiverWaterMesh);

  scene.add(grp);

  return {
    update: (elapsed: number, waterColorHex?: number) => {
      rearRiverWaterMesh.position.y = L.riverWaterSurfaceY + Math.sin(elapsed * 1.3 + 0.6) * 0.038;
      rearRiverNormalTex.offset.set(Math.sin(elapsed * 0.18) * 0.04, (-elapsed * 0.025) % 1);
      if (waterColorHex !== undefined) {
        rearRiverWaterMat.color.setHex(waterColorHex);
      }
    },
  };
}

/**
 * Builds Roadside 3D 4-Tube LED Light Poles (IMG_0769: ไฟหลัก 4 หลอด — Yellow / Cyan / Magenta / Lime)
 * and Wat Na Khok Outer Wall Scenic LED Palm Light Towers (IMG_0770: ไฟปาล์มข้างถนนข้างกำแพงวัด).
 */
function buildRoadsideFestivalLights(
  scene: THREE.Scene,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  isSoftwareGl: boolean,
): { update: (elapsed: number, weather: ActiveWeather) => void } {
  const root = new THREE.Group();

  // --- A. 4-Tube LED Light Poles (IMG_0769: Yellow -> Cyan -> Pink/Magenta -> Green) ---
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.72, roughness: 0.42 });
  const tubeColors = [0xfacc15, 0x22d3ee, 0xec4899, 0x4ade80] as const;
  const tubeMats = tubeColors.map(
    (col) =>
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.65,
        roughness: 0.2,
      }),
  );

  const basePipeGeo = new THREE.CylinderGeometry(0.042, 0.055, 1.35, 8);
  const tubeSegGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.92, 10);
  const couplerGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.08, 10);
  const baseRingGeo = new THREE.TorusGeometry(0.18, 0.018, 6, 14);

  const fourTubeCoords = getRoadsideFourTubeLightCoords();
  for (let i = 0; i < fourTubeCoords.length; i++) {
    const [px, pz] = fourTubeCoords[i];
    const py = groundHeightAt(px, pz);
    const poleGrp = new THREE.Group();
    poleGrp.position.set(px, py, pz);

    const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.1, 10), darkMetalMat);
    footPad.position.y = 0.05;
    const wireLoop = new THREE.Mesh(baseRingGeo, darkMetalMat);
    wireLoop.rotation.x = Math.PI / 2;
    wireLoop.position.set(0.08, 0.04, 0.08);

    const riser = new THREE.Mesh(basePipeGeo, darkMetalMat);
    riser.position.y = 0.72;

    poleGrp.add(footPad, wireLoop, riser);

    for (let t = 0; t < 4; t++) {
      const segY = 1.42 + t * 1.0;
      const coupler = new THREE.Mesh(couplerGeo, darkMetalMat);
      coupler.position.y = segY - 0.04;
      const tube = new THREE.Mesh(tubeSegGeo, tubeMats[t]);
      tube.position.y = segY + 0.46;
      poleGrp.add(coupler, tube);
    }

    const topCap = new THREE.Mesh(couplerGeo, darkMetalMat);
    topCap.position.y = 5.38;
    poleGrp.add(topCap);

    root.add(poleGrp);
  }

  // --- B. Wat Na Khok Roadside LED Palm Light Towers (IMG_0770: โครงเหล็กนั่งร้าน + ก้านโค้ง + ดวงไฟปาล์มปลายชมพู) ---
  const galvSteelMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    metalness: 0.78,
    roughness: 0.28,
  });
  const warmLedMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfef08a,
    emissiveIntensity: 2.35,
    roughness: 0.15,
  });
  const pinkTipLedMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    emissive: 0xec4899,
    emissiveIntensity: 2.8,
    roughness: 0.15,
  });

  const palmCoords = getWatWallPalmLightCoords();
  const towerH = 7.2;
  const halfSpan = 0.72;
  const frondCount = isSoftwareGl ? 9 : 11;
  const nodesPerFrond = isSoftwareGl ? 6 : 8;
  const bulbGeo = new THREE.SphereGeometry(0.11, 7, 5);
  const tipBulbGeo = new THREE.SphereGeometry(0.14, 8, 6);

  // Build shared template frond curve geometries once for high performance
  const frondGeos: THREE.TubeGeometry[] = [];
  const frondBulbTemplates: Array<{ pos: THREE.Vector3; isTip: boolean }> = [];
  for (let f = 0; f < frondCount; f++) {
    const az = (f / frondCount) * Math.PI * 2;
    const isUpperTier = f % 2 === 0;
    const reach = isUpperTier ? 4.4 : 5.3;
    const peakY = isUpperTier ? 4.6 : 2.9;
    const endY = isUpperTier ? 3.5 : 0.45;
    const dirX = Math.cos(az);
    const dirZ = Math.sin(az);
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(dirX * reach * 0.42, peakY, dirZ * reach * 0.42),
      new THREE.Vector3(dirX * reach, endY, dirZ * reach),
    );
    frondGeos.push(new THREE.TubeGeometry(curve, isSoftwareGl ? 8 : 12, 0.042, 5, false));
    for (let n = 1; n <= nodesPerFrond; n++) {
      const pt = curve.getPoint(n / nodesPerFrond);
      frondBulbTemplates.push({ pos: pt, isTip: n === nodesPerFrond });
    }
  }

  for (const [wx, wz] of palmCoords) {
    const wy = groundHeightAt(wx, wz);
    const tower = new THREE.Group();
    tower.position.set(wx, wy, wz);

    // 4-post galvanized lattice scaffolding tower + horizontal ties + diagonal X-braces
    const postGeo = new THREE.CylinderGeometry(0.05, 0.055, towerH, 6);
    for (const sx of [-halfSpan, halfSpan]) {
      for (const sz of [-halfSpan, halfSpan]) {
        const post = new THREE.Mesh(postGeo, galvSteelMat);
        post.position.set(sx, towerH * 0.5, sz);
        post.castShadow = true;
        tower.add(post);
      }
    }

    const railGeo = new THREE.CylinderGeometry(0.026, 0.026, halfSpan * 2, 5);
    const braceLen = Math.hypot(halfSpan * 2, 1.8);
    const braceGeo = new THREE.CylinderGeometry(0.02, 0.02, braceLen, 4);
    const braceAng = Math.atan2(halfSpan * 2, 1.8);

    for (let tier = 0; tier < 4; tier++) {
      const yBottom = tier * 1.8;
      const yMid = yBottom + 0.9;
      const yTop = yBottom + 1.8;
      for (const side of [-halfSpan, halfSpan]) {
        // Horizontal bars
        const hx = new THREE.Mesh(railGeo, galvSteelMat);
        hx.rotation.z = Math.PI / 2;
        hx.position.set(0, yTop, side);
        const hz = new THREE.Mesh(railGeo, galvSteelMat);
        hz.rotation.x = Math.PI / 2;
        hz.position.set(side, yTop, 0);
        // Diagonal X-braces
        const dx1 = new THREE.Mesh(braceGeo, galvSteelMat);
        dx1.position.set(0, yMid, side);
        dx1.rotation.z = braceAng;
        const dx2 = new THREE.Mesh(braceGeo, galvSteelMat);
        dx2.position.set(0, yMid, side);
        dx2.rotation.z = -braceAng;
        const dz1 = new THREE.Mesh(braceGeo, galvSteelMat);
        dz1.position.set(side, yMid, 0);
        dz1.rotation.x = braceAng;
        tower.add(hx, hz, dx1, dx2, dz1);
      }
    }

    // Starburst Palm Light Crown at top of scaffolding tower
    const crown = new THREE.Group();
    crown.position.y = towerH + 0.1;
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), galvSteelMat);
    crown.add(hub);

    for (const fg of frondGeos) {
      crown.add(new THREE.Mesh(fg, galvSteelMat));
    }
    for (const bulbInfo of frondBulbTemplates) {
      const bulb = new THREE.Mesh(
        bulbInfo.isTip ? tipBulbGeo : bulbGeo,
        bulbInfo.isTip ? pinkTipLedMat : warmLedMat,
      );
      bulb.position.copy(bulbInfo.pos);
      crown.add(bulb);
    }

    tower.add(crown);
    root.add(tower);

    colliders.push({
      minX: wx - halfSpan - 0.18,
      maxX: wx + halfSpan + 0.18,
      minZ: wz - halfSpan - 0.18,
      maxZ: wz + halfSpan + 0.18,
    });
  }

  scene.add(root);

  return {
    update: (elapsed: number, weather: ActiveWeather) => {
      const nightBoost = weather === 'night' ? 1.55 : weather === 'sunset' ? 1.28 : 1.0;
      for (let t = 0; t < tubeMats.length; t++) {
        const wave = 0.86 + 0.24 * Math.sin(elapsed * 3.4 - t * 0.9);
        tubeMats[t].emissiveIntensity = 1.55 * wave * nightBoost;
      }
      const shimmer = 0.9 + 0.18 * Math.sin(elapsed * 4.2);
      warmLedMat.emissiveIntensity = 2.15 * shimmer * nightBoost;
      pinkTipLedMat.emissiveIntensity = (2.4 + 0.55 * Math.cos(elapsed * 5.0)) * nightBoost;
    },
  };
}

/**
 * Builds the Rural Thai Village (หมู่บ้านชนบทหน้าวัดโคกนาว) with stilt wooden houses,
 * animated chickens (เดิน, จิก, นอนฟักไข่), straw nests with eggs,
 * and the Red/White Steel Lattice PA Speaker Tower (หอกระจายข่าวตามสาย IMG_0771).
 */
function buildRuralVillageAndPaTower(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  isSoftwareGl: boolean,
): {
  update: (elapsed: number, dt: number, winterActive?: boolean, snowActive?: boolean) => void;
  updateBroadcastVisuals: (isBroadcasting: boolean, elapsed: number) => void;
  updateJarLids: (params: {
    speakers: readonly VillageJarSpeakerInput[];
    isPlaying: boolean;
    sub: number;
    kick?: number;
    drum?: number;
    kickHit?: boolean;
    bassPunchBoost?: number;
    bassBoostActive?: boolean;
    elapsedSec: number;
  }) => number;
} {
  const root = new THREE.Group();
  const T = PA_SPEAKER_TOWER_LAYOUT;

  // --- 1. Packed-earth rural village lanes linking Wat Khok Nao front road -> houses -> PA Speaker Tower ---
  const dirtMat = new THREE.MeshStandardMaterial({
    color: 0xa69274,
    map: tex.gravelRoad,
    roughness: 0.94,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const laneGeo = new THREE.PlaneGeometry(76, 5.2);
  laneGeo.rotateX(-Math.PI / 2);
  const mainLane = new THREE.Mesh(laneGeo, dirtMat);
  mainLane.position.set(-88, groundHeightAt(-88, -396) + 0.04, -396);
  mainLane.receiveShadow = true;
  root.add(mainLane);

  const spurGeo = new THREE.PlaneGeometry(4.4, 52);
  spurGeo.rotateX(-Math.PI / 2);
  const spurLane = new THREE.Mesh(spurGeo, dirtMat);
  spurLane.position.set(-92, groundHeightAt(-92, -392) + 0.04, -392);
  spurLane.receiveShadow = true;
  root.add(spurLane);

  // --- 2. Traditional Thai Rural Stilt & Porch Houses (บ้านไม้/บ้านปูนยกพื้นชนบท) ---
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.84 });
  const woodPlankMat = new THREE.MeshStandardMaterial({ color: 0x855834, roughness: 0.78 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf1ebd8, roughness: 0.85 });
  const zincRoofMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.48, metalness: 0.48 });
  const redRoofMat = new THREE.MeshStandardMaterial({ color: 0x99352b, roughness: 0.52, metalness: 0.3 });
  const porchBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.85,
    toneMapped: false,
  });
  const bambooFenceMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.78 });

  const villageHouses: Array<{
    x: number;
    z: number;
    rotY: number;
    w: number;
    d: number;
    stiltH: number;
    redRoof: boolean;
  }> = [
    { x: -104, z: -418, rotY: 0, w: 8.6, d: 6.4, stiltH: 1.65, redRoof: true },
    { x: -76, z: -420, rotY: -0.18, w: 7.8, d: 6.0, stiltH: 1.5, redRoof: false },
    { x: -106, z: -372, rotY: Math.PI * 0.92, w: 8.4, d: 6.2, stiltH: 1.7, redRoof: false },
    { x: -75, z: -372, rotY: Math.PI, w: 8.0, d: 5.8, stiltH: 1.45, redRoof: true },
  ];

  for (const hs of villageHouses) {
    const gy = groundHeightAt(hs.x, hs.z);
    const hg = new THREE.Group();
    hg.position.set(hs.x, gy, hs.z);
    hg.rotation.y = hs.rotY;

    // 6 concrete/timber stilt pillars
    const stiltGeo = new THREE.BoxGeometry(0.28, hs.stiltH + 0.3, 0.28);
    for (const sx of [-hs.w * 0.42, 0, hs.w * 0.42]) {
      for (const sz of [-hs.d * 0.4, hs.d * 0.4]) {
        const stilt = new THREE.Mesh(stiltGeo, woodDarkMat);
        stilt.position.set(sx, hs.stiltH * 0.5, sz);
        stilt.castShadow = true;
        hg.add(stilt);
      }
    }

    // Main elevated wooden deck + porch overhang
    const deck = new THREE.Mesh(new THREE.BoxGeometry(hs.w + 0.8, 0.2, hs.d + 2.2), woodPlankMat);
    deck.position.set(0, hs.stiltH, 0.65);
    deck.castShadow = true;
    deck.receiveShadow = true;
    hg.add(deck);

    // House walls
    const bodyH = 2.85;
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(hs.w - 0.3, bodyH, hs.d - 0.3),
      hs.redRoof ? woodPlankMat : plasterMat,
    );
    walls.position.set(0, hs.stiltH + bodyH * 0.5 + 0.1, -0.35);
    walls.castShadow = true;
    walls.receiveShadow = true;
    hg.add(walls);

    // Front wooden entrance door + shuttered windows
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.95, 0.1), woodDarkMat);
    door.position.set(-1.3, hs.stiltH + 1.08, hs.d * 0.5 - 0.48);
    hg.add(door);
    for (const wx of [1.15, 2.55]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.1), woodDarkMat);
      win.position.set(wx, hs.stiltH + 1.45, hs.d * 0.5 - 0.48);
      const warmWin = new THREE.Mesh(
        new THREE.PlaneGeometry(0.75, 0.7),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.75,
        }),
      );
      warmWin.position.set(wx, hs.stiltH + 1.45, hs.d * 0.5 - 0.42);
      hg.add(win, warmWin);
    }

    // Sloped pitched Thai corrugated roof + optional Winter Snow Roof Caps
    const rMat = hs.redRoof ? redRoofMat : zincRoofMat;
    const roofSlopeW = hs.w + 1.5;
    const roofSlopeD = hs.d * 0.68 + 1.2;
    const snowRoofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 });
    for (const side of [-1, 1]) {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(roofSlopeW, 0.14, roofSlopeD), rMat);
      roof.position.set(0, hs.stiltH + bodyH + 0.72, side * (hs.d * 0.3) + 0.15);
      roof.rotation.x = side * 0.34;
      roof.castShadow = true;
      roof.receiveShadow = true;
      hg.add(roof);

      const snowCap = new THREE.Mesh(
        new THREE.BoxGeometry(roofSlopeW + 0.08, 0.08, roofSlopeD + 0.06),
        snowRoofMat,
      );
      snowCap.position.set(0, hs.stiltH + bodyH + 0.81, side * (hs.d * 0.3) + 0.15);
      snowCap.rotation.x = side * 0.34;
      snowCap.name = 'village_roof_snow_cap';
      snowCap.visible = false;
      hg.add(snowCap);
    }

    // Front wooden stairs & warm hanging porch bulb
    for (let st = 0; st < 4; st++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.34), woodDarkMat);
      step.position.set(1.6, ((st + 1) / 4) * hs.stiltH, hs.d * 0.5 + 1.65 - st * 0.25);
      step.castShadow = true;
      hg.add(step);
    }
    const porchLight = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), porchBulbMat);
    porchLight.position.set(0, hs.stiltH + 2.55, hs.d * 0.5 + 0.8);
    hg.add(porchLight);

    root.add(hg);

    colliders.push({
      minX: hs.x - hs.w * 0.5,
      maxX: hs.x + hs.w * 0.5,
      minZ: hs.z - hs.d * 0.52,
      maxZ: hs.z + hs.d * 0.52,
    });
  }

  // --- 2B. TRADITIONAL THAI BATHING WATER JARS WITH FITTED LIDS (โอ่งอาบน้ำ & ฝาโอ่งสั่นตามเบส) ---
  const jarGlazeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.villageJarGlaze,
    roughness: 0.26,
    metalness: 0.08,
  });
  const jarRimMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    roughness: 0.48,
    metalness: 0.05,
  });
  const jarWaterMat = new THREE.MeshStandardMaterial({
    color: 0x164e63,
    roughness: 0.08,
    metalness: 0.55,
  });
  const zincLidMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.villageJarZincLid,
    roughness: 0.42,
    metalness: 0.72,
  });
  const lidHandleSteelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.36,
    metalness: 0.8,
  });
  const washSlabMat = new THREE.MeshStandardMaterial({
    color: 0xb6bec9,
    map: tex.warehouseConcrete,
    roughness: 0.88,
    metalness: 0.04,
  });
  const aluminumBowlMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.24,
    metalness: 0.86,
  });

  // Reusable LatheGeometry normalized profile (height 1.0, max radius 1.0) scaled per jar spot
  const jarProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.62, 0.0),
    new THREE.Vector2(0.72, 0.08),
    new THREE.Vector2(0.95, 0.32),
    new THREE.Vector2(1.0, 0.52),
    new THREE.Vector2(0.92, 0.74),
    new THREE.Vector2(0.72, 0.88),
    new THREE.Vector2(0.79, 0.96),
    new THREE.Vector2(0.76, 1.0),
    new THREE.Vector2(0.66, 0.99),
    new THREE.Vector2(0.64, 0.88),
  ];
  const bathingJarLatheGeo = new THREE.LatheGeometry(jarProfile, 18);

  interface VillageJarRig {
    spotIndex: number;
    x: number;
    z: number;
    baseLidY: number;
    lidPivot: THREE.Group;
  }
  const villageJars: VillageJarRig[] = [];

  VILLAGE_BATHING_JAR_SPOTS.forEach((spot, idx) => {
    const gy = groundHeightAt(spot.x, spot.z);

    if (spot.slabOrigin) {
      // Concrete outdoor bathing apron + slatted wooden footboard + aluminum water dipper (ขันตักน้ำ)
      const slabGrp = new THREE.Group();
      slabGrp.position.set(spot.x + 0.52, gy, spot.z - 0.12);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.07, 1.55), washSlabMat);
      slab.position.y = 0.035;
      slab.receiveShadow = true;
      slabGrp.add(slab);

      const duckboard = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.04, 0.62), woodPlankMat);
      duckboard.position.set(0.05, 0.09, 0.36);
      duckboard.receiveShadow = true;
      slabGrp.add(duckboard);

      const dipper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.085, 0.11, 12, 1, true),
        aluminumBowlMat,
      );
      dipper.position.set(0.72, 0.125, 0.38);
      const dipperBottom = new THREE.Mesh(new THREE.CircleGeometry(0.085, 12), aluminumBowlMat);
      dipperBottom.rotation.x = -Math.PI / 2;
      dipperBottom.position.set(0.72, 0.075, 0.38);
      slabGrp.add(dipper, dipperBottom);
      root.add(slabGrp);
    }

    const slabTopY = gy + 0.07;
    const jarGrp = new THREE.Group();
    jarGrp.position.set(spot.x, slabTopY, spot.z);

    const jarBody = new THREE.Mesh(bathingJarLatheGeo, jarGlazeMat);
    jarBody.scale.set(spot.radius, spot.height, spot.radius);
    jarBody.castShadow = true;
    jarBody.receiveShadow = true;
    jarGrp.add(jarBody);

    // Rolled terracotta lip collar at mouth
    const collarRim = new THREE.Mesh(
      new THREE.TorusGeometry(spot.radius * 0.72, spot.radius * 0.07, 8, 18),
      jarRimMat,
    );
    collarRim.rotation.x = Math.PI / 2;
    collarRim.position.y = spot.height * 0.98;
    jarGrp.add(collarRim);

    // Dark cool bathing water inside throat
    const waterDisc = new THREE.Mesh(
      new THREE.CircleGeometry(spot.radius * 0.63, 14),
      jarWaterMat,
    );
    waterDisc.rotation.x = -Math.PI / 2;
    waterDisc.position.y = spot.height * 0.87;
    jarGrp.add(waterDisc);

    // Fitted Lid (ฝาโอ่ง) resting cleanly on the jar collar
    const baseLidY = spot.height * 0.98 + spot.radius * 0.068;
    const lidPivot = new THREE.Group();
    lidPivot.name = `village_jar_lid_${spot.id}`;
    lidPivot.position.set(0, baseLidY, 0);

    const lidRadius = spot.radius * 0.82;
    if (spot.lidStyle === 'zinc') {
      // Ribbed galvanized sheet-metal lid with clean rolled steel rim + arched handle (zero Z-fighting)
      const lidDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(lidRadius * 0.99, lidRadius, 0.024, 24),
        zincLidMat,
      );
      lidDisc.position.y = 0.012;
      lidDisc.castShadow = true;

      const lidTrim = new THREE.Mesh(
        new THREE.TorusGeometry(lidRadius * 1.012, 0.012, 8, 24),
        lidHandleSteelMat,
      );
      lidTrim.rotation.x = Math.PI / 2;
      lidTrim.position.y = 0.008;

      const handleCross = new THREE.Mesh(
        new THREE.BoxGeometry(lidRadius * 0.42, 0.018, 0.036),
        woodDarkMat,
      );
      handleCross.position.y = 0.03;

      const handleArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.055, 0.011, 6, 10, Math.PI),
        lidHandleSteelMat,
      );
      handleArc.position.y = 0.038;
      lidPivot.add(lidDisc, lidTrim, handleCross, handleArc);
    } else {
      // Rustic wooden slat jar lid with twin cross battens & raised wood handle
      const lidDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(lidRadius, lidRadius, 0.026, 16),
        woodPlankMat,
      );
      lidDisc.position.y = 0.013;
      lidDisc.castShadow = true;

      const battenA = new THREE.Mesh(
        new THREE.BoxGeometry(lidRadius * 1.48, 0.02, 0.052),
        woodDarkMat,
      );
      battenA.position.set(0, 0.032, lidRadius * 0.34);

      const battenB = new THREE.Mesh(
        new THREE.BoxGeometry(lidRadius * 1.48, 0.02, 0.052),
        woodDarkMat,
      );
      battenB.position.set(0, 0.032, -lidRadius * 0.34);

      const knobBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.036, 0.042),
        woodDarkMat,
      );
      knobBar.position.y = 0.044;
      lidPivot.add(lidDisc, battenA, battenB, knobBar);
    }

    jarGrp.add(lidPivot);
    root.add(jarGrp);

    villageJars.push({
      spotIndex: idx,
      x: spot.x,
      z: spot.z,
      baseLidY,
      lidPivot,
    });
  });

  // Rustic bamboo fence posts around village outer yard perimeter
  const fenceLines: Array<[number, number, number, number]> = [
    [-116, -430, -68, -430],
    [-116, -430, -116, -358],
    [-116, -358, -68, -358],
  ];
  for (const [x1, z1, x2, z2] of fenceLines) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(2, Math.floor(len / 3.5));
    for (let s = 0; s <= steps; s++) {
      const fx = THREE.MathUtils.lerp(x1, x2, s / steps);
      const fz = THREE.MathUtils.lerp(z1, z2, s / steps);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.05, 6), bambooFenceMat);
      post.position.set(fx, groundHeightAt(fx, fz) + 0.5, fz);
      post.castShadow = true;
      root.add(post);
    }
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 6), bambooFenceMat);
    const midX = (x1 + x2) * 0.5;
    const midZ = (z1 + z2) * 0.5;
    rail.position.set(midX, groundHeightAt(midX, midZ) + 0.72, midZ);
    rail.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    rail.rotation.x = Math.PI / 2;
    root.add(rail);
  }

  // Shady village banana & tropical trees
  const treeSpots: Array<[number, number, number]> = [
    [-113, -406, 1.1],
    [-90, -424, 1.0],
    [-68, -412, 1.15],
    [-68, -384, 1.05],
    [-92, -364, 1.1],
  ];
  const vTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5b422a, roughness: 0.9 });
  const vLeafMat = new THREE.MeshStandardMaterial({ color: 0x3b7a2f, roughness: 0.78 });
  for (const [tx, tz, sc] of treeSpots) {
    const ty = groundHeightAt(tx, tz);
    const tr = new THREE.Group();
    tr.position.set(tx, ty, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.28 * sc, 3.6 * sc, 7), vTrunkMat);
    trunk.position.y = 1.8 * sc;
    trunk.castShadow = true;
    const crownA = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7 * sc, 1), vLeafMat);
    crownA.position.set(0, 4.1 * sc, 0);
    crownA.castShadow = true;
    const crownB = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25 * sc, 1), vLeafMat);
    crownB.position.set(0.8 * sc, 3.6 * sc, -0.5 * sc);
    crownB.castShadow = true;
    tr.add(trunk, crownA, crownB);
    root.add(tr);
  }

  // --- 3. LATTICE STEEL PA SPEAKER TOWER (หอกระจายข่าวตามสาย — IMG_0771.jpeg) ---
  const towerY = groundHeightAt(T.x, T.z);
  const paTower = new THREE.Group();
  paTower.position.set(T.x, towerY, T.z);

  const concreteBaseMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  const redSteelMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.62 });
  const whiteSteelMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.36, metalness: 0.68 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32, metalness: 0.55 });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.35 });
  const paBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.9,
    toneMapped: false,
  });

  // Concrete base pad + relay controller box
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.32, 1.9), concreteBaseMat);
  pad.position.y = 0.16;
  pad.receiveShadow = true;
  pad.castShadow = true;
  paTower.add(pad);

  const ctrlBox = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.36), whiteSteelMat);
  ctrlBox.position.set(0, 1.25, 0.42);
  ctrlBox.castShadow = true;
  const ctrlLed = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), paBeaconMat);
  ctrlLed.position.set(0.16, 1.44, 0.61);
  paTower.add(ctrlBox, ctrlLed);

  // Lower red-painted 4-post lattice section (y = 0.2 .. 6.2) & Upper white 4-post lattice section (y = 6.2 .. 12.0)
  const lowerH = 6.0;
  const upperH = 5.8;
  const baySpan = 0.68;
  const halfB = baySpan * 0.5;
  const postRadius = 0.042;
  for (const sx of [-halfB, halfB]) {
    for (const sz of [-halfB, halfB]) {
      const redPost = new THREE.Mesh(new THREE.CylinderGeometry(postRadius, postRadius * 1.1, lowerH, 6), redSteelMat);
      redPost.position.set(sx, 0.2 + lowerH * 0.5, sz);
      redPost.castShadow = true;
      const whitePost = new THREE.Mesh(new THREE.CylinderGeometry(postRadius, postRadius, upperH, 6), whiteSteelMat);
      whitePost.position.set(sx, 0.2 + lowerH + upperH * 0.5, sz);
      whitePost.castShadow = true;
      paTower.add(redPost, whitePost);
    }
  }

  // Horizontal rings & X-diagonal lattice bracing across 10 vertical tiers
  const bayH = 1.18;
  const diagLen = Math.hypot(baySpan, bayH);
  const diagAng = Math.atan2(baySpan, bayH);
  const girtGeo = new THREE.CylinderGeometry(0.02, 0.02, baySpan, 4);
  const diagGeo = new THREE.CylinderGeometry(0.016, 0.016, diagLen, 4);
  for (let tier = 0; tier < 10; tier++) {
    const yBottom = 0.2 + tier * bayH;
    const yMid = yBottom + bayH * 0.5;
    const yTop = yBottom + bayH;
    const mat = tier < 5 ? redSteelMat : whiteSteelMat;
    for (const side of [-halfB, halfB]) {
      const gx = new THREE.Mesh(girtGeo, mat);
      gx.rotation.z = Math.PI / 2;
      gx.position.set(0, yTop, side);
      const gz = new THREE.Mesh(girtGeo, mat);
      gz.rotation.x = Math.PI / 2;
      gz.position.set(side, yTop, 0);
      const d1 = new THREE.Mesh(diagGeo, mat);
      d1.position.set(0, yMid, side);
      d1.rotation.z = tier % 2 === 0 ? diagAng : -diagAng;
      const d2 = new THREE.Mesh(diagGeo, mat);
      d2.position.set(side, yMid, 0);
      d2.rotation.x = tier % 2 === 0 ? -diagAng : diagAng;
      paTower.add(gx, gz, d1, d2);
    }
  }

  // Top Speaker Cage & Hip Roof Cap (matching IMG_0771 top housing + 4 white horn speakers)
  const topCageY = 12.0;
  const cageSpan = 1.55;
  const cageFrame = new THREE.Mesh(new THREE.BoxGeometry(cageSpan, 0.12, cageSpan), whiteSteelMat);
  cageFrame.position.y = topCageY;
  paTower.add(cageFrame);
  for (const cx of [-cageSpan * 0.45, cageSpan * 0.45]) {
    for (const cz of [-cageSpan * 0.45, cageSpan * 0.45]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 5), whiteSteelMat);
      strut.position.set(cx, topCageY + 0.52, cz);
      paTower.add(strut);
    }
  }
  const hipRoof = new THREE.Mesh(new THREE.ConeGeometry(1.38, 0.68, 4), redRoofMat);
  hipRoof.rotation.y = Math.PI / 4;
  hipRoof.position.y = topCageY + 1.32;
  hipRoof.castShadow = true;
  paTower.add(hipRoof);

  // 4 outward-facing conical horn speakers around the top cage
  const hornDirs = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  for (const ang of hornDirs) {
    const hGrp = new THREE.Group();
    hGrp.position.set(Math.sin(ang) * 0.55, topCageY + 0.55, Math.cos(ang) * 0.55);
    hGrp.rotation.y = ang;
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 12, 1, true), hornMat);
    bell.rotation.x = -Math.PI / 2;
    bell.position.z = 0.14;
    const driver = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 8), redSteelMat);
    driver.rotation.x = Math.PI / 2;
    driver.position.z = -0.14;
    hGrp.add(bell, driver);
    paTower.add(hGrp);
  }

  // Top glowing broadcast status beacon
  const topBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), paBeaconMat);
  topBeacon.position.y = topCageY + 1.72;
  paTower.add(topBeacon);

  // 4 diagonal tensioned guy-wires anchored around the tower pad with eye-level warning ribbons
  const topTieY = 10.6;
  const guyAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.7 });
  for (const ang of guyAngles) {
    const ax = Math.cos(ang) * T.guyRadius;
    const az = Math.sin(ang) * T.guyRadius;
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.45, 6), redSteelMat);
    stake.position.set(ax, 0.22, az);
    paTower.add(stake);

    const startPt = new THREE.Vector3(Math.cos(ang) * halfB, topTieY, Math.sin(ang) * halfB);
    const endPt = new THREE.Vector3(ax, 0.25, az);
    const wLen = startPt.distanceTo(endPt);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, wLen, 4), wireMat);
    wire.position.copy(startPt).lerp(endPt, 0.5);
    wire.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      endPt.clone().sub(startPt).normalize(),
    );
    paTower.add(wire);

    const ribPos = startPt.clone().lerp(endPt, 0.85);
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.04), ribbonMat);
    ribbon.position.copy(ribPos);
    paTower.add(ribbon);
  }

  // PA tower information board near the concrete base
  const paSignCanvas = document.createElement('canvas');
  paSignCanvas.width = 512;
  paSignCanvas.height = 160;
  const pCtx = paSignCanvas.getContext('2d')!;
  pCtx.fillStyle = '#0f172a';
  pCtx.fillRect(0, 0, 512, 160);
  pCtx.strokeStyle = '#ef4444';
  pCtx.lineWidth = 8;
  pCtx.strokeRect(6, 6, 500, 148);
  pCtx.fillStyle = '#fde047';
  pCtx.font = '700 40px "Kanit", sans-serif';
  pCtx.textAlign = 'center';
  pCtx.fillText('หอกระจายข่าวประจำหมู่บ้าน', 256, 64);
  pCtx.fillStyle = '#e2e8f0';
  pCtx.font = '600 28px "Kanit", sans-serif';
  pCtx.fillText('เปิดเพลงชาติไทย 08:00 & 18:00 น.', 256, 118);
  const paSignTex = new THREE.CanvasTexture(paSignCanvas);
  paSignTex.colorSpace = THREE.SRGBColorSpace;
  const paSignMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.58, 0.08),
    new THREE.MeshStandardMaterial({ map: paSignTex, roughness: 0.4 }),
  );
  paSignMesh.position.set(0, 2.25, 0.56);
  paTower.add(paSignMesh);

  root.add(paTower);
  colliders.push({
    minX: T.x - 1.15,
    maxX: T.x + 1.15,
    minZ: T.z - 1.15,
    maxZ: T.z + 1.15,
  });

  // --- 4. ANIMATED VILLAGE CHICKENS (เดิน, จิกพื้น, นอนฟักไข่ในรัง) ---
  const strawMat = new THREE.MeshStandardMaterial({ color: 0xd4a34a, roughness: 0.92 });
  const eggMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });
  const combMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 });

  // Two woven straw nesting baskets near houses with eggs inside
  const nestPositions: Array<[number, number]> = [
    [-97.5, -408.5],
    [-81.5, -382.5],
  ];
  for (const [nx, nz] of nestPositions) {
    const ny = groundHeightAt(nx, nz);
    const nest = new THREE.Group();
    nest.position.set(nx, ny, nz);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.24, 12), strawMat);
    bowl.position.y = 0.12;
    bowl.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 6, 14), strawMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.23;
    nest.add(bowl, rim);
    for (let e = 0; e < 3; e++) {
      const ang = (e / 3) * Math.PI * 2;
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), eggMat);
      egg.scale.set(0.85, 1.2, 0.85);
      egg.position.set(Math.cos(ang) * 0.11, 0.21, Math.sin(ang) * 0.11);
      nest.add(egg);
    }
    root.add(nest);
  }

  interface ChickenActor {
    root: THREE.Group;
    bodyPivot: THREE.Group;
    headPivot: THREE.Group;
    leftLeg: THREE.Mesh;
    rightLeg: THREE.Mesh;
    homeX: number;
    homeZ: number;
    roamRadius: number;
    phase: number;
    modeBias: 'brood' | 'roam';
    heading: number;
  }

  const chickens: ChickenActor[] = [];
  const chickenSpecs: Array<{
    x: number;
    z: number;
    bodyCol: number;
    scale: number;
    rooster: boolean;
    modeBias: 'brood' | 'roam';
  }> = [
    { x: -97.5, z: -408.5, bodyCol: 0x92400e, scale: 1.0, rooster: false, modeBias: 'brood' },
    { x: -81.5, z: -382.5, bodyCol: 0xfef3c7, scale: 1.0, rooster: false, modeBias: 'brood' },
    { x: -91.0, z: -396.5, bodyCol: 0xb91c1c, scale: 1.15, rooster: true, modeBias: 'roam' },
    { x: -72.0, z: -389.0, bodyCol: 0x9a3412, scale: 1.12, rooster: true, modeBias: 'roam' },
    { x: -86.0, z: -390.0, bodyCol: 0xfef9c3, scale: 0.96, rooster: false, modeBias: 'roam' },
    { x: -83.5, z: -401.0, bodyCol: 0x78350f, scale: 0.98, rooster: false, modeBias: 'roam' },
    { x: -95.0, z: -385.0, bodyCol: 0xd97706, scale: 0.94, rooster: false, modeBias: 'roam' },
    { x: -78.0, z: -395.0, bodyCol: 0xfde68a, scale: 0.95, rooster: false, modeBias: 'roam' },
    { x: -88.0, z: -392.0, bodyCol: 0xfacc15, scale: 0.56, rooster: false, modeBias: 'roam' },
    { x: -89.2, z: -393.0, bodyCol: 0xfde047, scale: 0.54, rooster: false, modeBias: 'roam' },
    { x: -80.4, z: -384.0, bodyCol: 0xfacc15, scale: 0.55, rooster: false, modeBias: 'roam' },
  ];

  chickenSpecs.forEach((spec, idx) => {
    const cRoot = new THREE.Group();
    const cy = groundHeightAt(spec.x, spec.z);
    cRoot.position.set(spec.x, cy, spec.z);
    cRoot.scale.setScalar(spec.scale);

    const bMat = new THREE.MeshStandardMaterial({ color: spec.bodyCol, roughness: 0.72 });
    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.28;

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bMat);
    torso.scale.set(0.85, 0.92, 1.25);
    torso.castShadow = true;
    bodyPivot.add(torso);

    // Tail feathers
    const tailMat = spec.rooster
      ? new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.45, metalness: 0.25 })
      : bMat;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6), tailMat);
    tail.position.set(0, 0.14, -0.24);
    tail.rotation.x = -0.65;
    bodyPivot.add(tail);

    // Head + comb + beak
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.14, 0.2);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 7), bMat);
    head.position.set(0, 0.08, 0.04);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 5), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.07, 0.15);
    headPivot.add(head, beak);
    if (spec.scale > 0.7) {
      const comb = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.11), combMat);
      comb.position.set(0, 0.18, 0.05);
      headPivot.add(comb);
    }
    bodyPivot.add(headPivot);

    const legGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.22, 5);
    const leftLeg = new THREE.Mesh(legGeo, legMat);
    leftLeg.position.set(-0.07, 0.11, 0);
    const rightLeg = new THREE.Mesh(legGeo, legMat);
    rightLeg.position.set(0.07, 0.11, 0);

    cRoot.add(leftLeg, rightLeg, bodyPivot);
    root.add(cRoot);

    chickens.push({
      root: cRoot,
      bodyPivot,
      headPivot,
      leftLeg,
      rightLeg,
      homeX: spec.x,
      homeZ: spec.z,
      roamRadius: spec.modeBias === 'brood' ? 0 : 2.8 + (idx % 3) * 0.9,
      phase: idx * 1.15,
      modeBias: spec.modeBias,
      heading: idx * 0.8,
    });
  });

  // --- 5. VILLAGE WINTER FESTIVAL VILLAGERS (CHILDREN & ADULTS SWEEPING, SNOWBALL FIGHT, SLIDE, ENTER/EXIT HOUSES) ---
  const villageWinterGroup = new THREE.Group();
  villageWinterGroup.visible = false;
  const villageWinterActors: Array<{ rig: VillageWinterNpcRig; idx: number }> = [];
  VILLAGE_WINTER_NPC_SPECS.forEach((spec, idx) => {
    const npcRig = createVillageWinterNpc(spec);
    const dx = spec.friendX - spec.baseX;
    const dz = spec.friendZ - spec.baseZ;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    const pileX = spec.baseX + (dx / len) * 0.95;
    const pileZ = spec.baseZ + (dz / len) * 0.95;
    npcRig.pileSnow.position.set(pileX, groundHeightAt(pileX, pileZ), pileZ);
    villageWinterGroup.add(npcRig.root, npcRig.pileSnow, npcRig.flyingSnowball);
    villageWinterActors.push({ rig: npcRig, idx });
  });
  root.add(villageWinterGroup);

  if (isSoftwareGl) {
    // Keep shadow casting lightweight under software GL while keeping every chicken visible
    paTower.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = false;
    });
  }

  scene.add(root);

  let lastVillageSnow = false;

  return {
    update: (elapsed: number, dt: number, winterActive = false, snowActive = false) => {
      if (snowActive !== lastVillageSnow) {
        lastVillageSnow = snowActive;
        vLeafMat.color.setHex(snowActive ? 0xdbeafe : 0x3b7a2f);
        dirtMat.color.setHex(snowActive ? 0xeaf2f8 : 0xa69274);
        root.traverse((obj) => {
          if (obj.name === 'village_roof_snow_cap') {
            obj.visible = snowActive;
          }
        });
      }

      villageWinterGroup.visible = winterActive;
      if (winterActive) {
        for (const actor of villageWinterActors) {
          const pose = computeVillageWinterActivityPose(elapsed, actor.idx);
          updateVillageWinterNpcAnimation(actor.rig, pose);
        }
      }
      for (const ch of chickens) {
        if (ch.modeBias === 'brood') {
          // Sitting low over straw nest warming eggs (นอนฟักไข่)
          ch.bodyPivot.position.y = 0.21 + Math.sin(elapsed * 2.2 + ch.phase) * 0.012;
          ch.leftLeg.visible = false;
          ch.rightLeg.visible = false;
          ch.headPivot.rotation.x = 0.08 + Math.sin(elapsed * 1.4 + ch.phase) * 0.06;
          ch.headPivot.rotation.y = Math.sin(elapsed * 0.85 + ch.phase) * 0.42;
          continue;
        }

        // Cycle smoothly between walking around yard and stopping to peck ground (เดิน / จิก)
        const cycle = (elapsed * 0.22 + ch.phase) % 1;
        const isPecking = cycle > 0.62;
        if (!isPecking) {
          ch.heading += dt * (0.45 + 0.35 * Math.sin(elapsed * 0.7 + ch.phase));
          const targetX = ch.homeX + Math.sin(ch.heading) * ch.roamRadius;
          const targetZ = ch.homeZ + Math.cos(ch.heading * 0.82) * ch.roamRadius;
          const dx = targetX - ch.root.position.x;
          const dz = targetZ - ch.root.position.z;
          const step = Math.min(1, dt * 1.35);
          ch.root.position.x += dx * step;
          ch.root.position.z += dz * step;
          ch.root.position.y = groundHeightAt(ch.root.position.x, ch.root.position.z);
          if (Math.hypot(dx, dz) > 0.01) {
            ch.root.rotation.y = Math.atan2(dx, dz);
          }
          const stride = Math.sin(elapsed * 11 + ch.phase);
          ch.leftLeg.rotation.x = stride * 0.52;
          ch.rightLeg.rotation.x = -stride * 0.52;
          ch.bodyPivot.position.y = 0.28 + Math.abs(stride) * 0.025;
          ch.bodyPivot.rotation.x = 0.05;
          ch.headPivot.rotation.x = Math.sin(elapsed * 9 + ch.phase) * 0.14;
        } else {
          // Pecking ground (จิกอาหาร)
          ch.leftLeg.rotation.x = 0;
          ch.rightLeg.rotation.x = 0;
          const peckTap = Math.max(0, Math.sin((elapsed * 9.5 + ch.phase) * 1.6));
          ch.bodyPivot.position.y = 0.26;
          ch.bodyPivot.rotation.x = 0.25 + peckTap * 0.28;
          ch.headPivot.rotation.x = 0.48 + peckTap * 0.62;
        }
      }
    },
    updateBroadcastVisuals: (isBroadcasting: boolean, elapsed: number) => {
      if (isBroadcasting) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.8);
        paBeaconMat.color.setHex(0xef4444);
        paBeaconMat.emissive.setHex(0xff2a3c);
        paBeaconMat.emissiveIntensity = 1.8 + pulse * 2.4;
      } else {
        paBeaconMat.color.setHex(0x22c55e);
        paBeaconMat.emissive.setHex(0x16a34a);
        paBeaconMat.emissiveIntensity = 0.65;
      }
    },
    updateJarLids: (params: {
      speakers: readonly VillageJarSpeakerInput[];
      isPlaying: boolean;
      sub: number;
      kick?: number;
      drum?: number;
      kickHit?: boolean;
      bassPunchBoost?: number;
      bassBoostActive?: boolean;
      elapsedSec: number;
    }) => {
      let maxIntensity = 0;
      for (const jr of villageJars) {
        const pose = computeVillageJarLidVibration({
          jarX: jr.x,
          jarZ: jr.z,
          jarIndex: jr.spotIndex,
          speakers: params.speakers,
          isPlaying: params.isPlaying,
          sub: params.sub,
          kick: params.kick,
          drum: params.drum,
          kickHit: params.kickHit,
          bassPunchBoost: params.bassPunchBoost,
          bassBoostActive: params.bassBoostActive,
          elapsedSec: params.elapsedSec,
        });
        jr.lidPivot.position.y = jr.baseLidY + pose.offsetY;
        jr.lidPivot.rotation.set(pose.tiltX, pose.yawJitter, pose.tiltZ);
        if (pose.intensity > maxIntensity) maxIntensity = pose.intensity;
      }
      return maxIntensity;
    },
  };
}

function buildVehicleWarehouse(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
): {
  wallMat: THREE.MeshStandardMaterial;
  floorMat: THREE.MeshStandardMaterial;
  borderMat: THREE.MeshStandardMaterial;
} {
  const { centerX, centerZ, width: W, depth: D, height: H, floorY } = VEHICLE_WAREHOUSE_LAYOUT;
  const wh = new THREE.Group();
  wh.position.set(centerX, 0, centerZ);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    map: tex.warehouseConcrete,
    roughness: 0.85,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.62,
    metalness: 0.35,
  });
  const orangeRoofMat = new THREE.MeshStandardMaterial({
    color: 0xc2410c,
    roughness: 0.42,
    metalness: 0.45,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.32,
    metalness: 0.82,
  });
  const redLiftMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.38,
    metalness: 0.45,
  });

  // Raised workshop slab + front drive-out ramp apron connecting smoothly to South Yard road (z = 15)
  const vehFloorH = floorY + 0.18;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W + 2.4, vehFloorH, D + 2.4), concreteMat);
  floor.position.set(0, floorY - vehFloorH * 0.5, 0);
  floor.receiveShadow = true;
  wh.add(floor);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(W + 10, 0.18, 26), concreteMat);
  apron.position.set(0, -0.05, D * 0.5 + 13.5);
  apron.receiveShadow = true;
  wh.add(apron);

  // Back & side walls (open +Z drive-in bay)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.45), wallMat);
  backWall.position.set(0, H * 0.5, -D * 0.5);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  wh.add(backWall);

  for (const side of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, H, D), wallMat);
    sideWall.position.set(side * (W * 0.5), H * 0.5, 0);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    wh.add(sideWall);
  }

  for (const x of [-W * 0.5, -W * 0.28, W * 0.28, W * 0.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, H, 0.55), steelMat);
    col.position.set(x, H * 0.5, D * 0.5);
    col.castShadow = true;
    wh.add(col);
  }

  // Pitched orange-red industrial roof
  for (const side of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 2.8, 0.24, 15.2), orangeRoofMat);
    roof.position.set(0, H + 2.0, side * 6.8);
    roof.rotation.x = side * 0.28;
    roof.castShadow = true;
    wh.add(roof);
  }

  // Overhead warehouse sign ("โกดังสร้างรถยนต์ · เครื่องไฟวัยรุ่น 2")
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024;
  signCanvas.height = 160;
  const sCtx = signCanvas.getContext('2d')!;
  sCtx.fillStyle = '#0f172a';
  sCtx.fillRect(0, 0, 1024, 160);
  sCtx.strokeStyle = '#ef4444';
  sCtx.lineWidth = 8;
  sCtx.strokeRect(6, 6, 1012, 148);
  sCtx.fillStyle = '#f8fafc';
  sCtx.font = '700 54px "Kanit", sans-serif';
  sCtx.textAlign = 'center';
  sCtx.textBaseline = 'middle';
  sCtx.fillText('โกดังสร้างรถยนต์ · เครื่องไฟวัยรุ่น 2', 512, 84);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(16, 2.2, 0.28),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35, metalness: 0.2 }),
  );
  signBoard.position.set(0, H - 1.1, D * 0.5 + 0.45);
  wh.add(signBoard);

  // Decorative 2-post hydraulic lift & red mechanic tool chest on West bay side (outside central spawn pad)
  const liftX = -11.5;
  const liftZ = -4.5;
  for (const sx of [-1.7, 1.7]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 0.28), redLiftMat);
    post.position.set(liftX + sx, floorY + 1.9, liftZ);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 1.35), steelMat);
    arm.position.set(liftX + sx * 0.62, floorY + 0.35, liftZ);
    wh.add(post, arm);
  }
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.22, 0.24), redLiftMat);
  crossBeam.position.set(liftX, floorY + 3.85, liftZ);
  wh.add(crossBeam);

  const toolChest = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.15, 0.72), redLiftMat);
  toolChest.position.set(12.2, floorY + 0.575, -8.5);
  wh.add(toolChest);

  // Overhead bay floodlights + real interior bay PointLights for clear night illumination
  for (const lx of [-8, 8]) {
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.14, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 1.9 }),
    );
    lamp.position.set(lx, H - 0.55, 1.5);
    wh.add(lamp);
  }
  const bayLightCenter = new THREE.PointLight(0xfff1d6, 3.2, 46, 1.25);
  bayLightCenter.position.set(0, H - 1.2, 0.5);
  wh.add(bayLightCenter);

  // === TRANSLUCENT RED VEHICLE BUILD ZONE INSIDE WAREHOUSE ===
  const zoneGroup = new THREE.Group();
  const zW = VEHICLE_BUILD_ZONE.width;
  const zD = VEHICLE_BUILD_ZONE.depth;
  const zH = VEHICLE_BUILD_ZONE.height;
  zoneGroup.position.set(
    VEHICLE_BUILD_ZONE.centerX - centerX,
    VEHICLE_BUILD_ZONE.floorY + 0.015,
    VEHICLE_BUILD_ZONE.centerZ - centerZ,
  );

  const zoneWallMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xdc2626,
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.1,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const zoneFloorMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xc2410c,
    emissiveIntensity: 0.85,
    roughness: 0.3,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const zoneBorderMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xff3b30,
    emissiveIntensity: 1.85,
    roughness: 0.2,
    transparent: true,
    opacity: 0.92,
  });

  const zoneFloor = new THREE.Mesh(new THREE.PlaneGeometry(zW, zD), zoneFloorMat);
  zoneFloor.rotation.x = -Math.PI / 2;
  zoneFloor.position.y = 0.015;
  zoneFloor.renderOrder = 2;
  zoneGroup.add(zoneFloor);

  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(zW, zH), zoneWallMat);
  frontWall.position.set(0, zH * 0.5, zD * 0.5);
  const rearWall = new THREE.Mesh(new THREE.PlaneGeometry(zW, zH), zoneWallMat);
  rearWall.position.set(0, zH * 0.5, -zD * 0.5);
  const leftZoneWall = new THREE.Mesh(new THREE.PlaneGeometry(zD, zH), zoneWallMat);
  leftZoneWall.rotation.y = Math.PI * 0.5;
  leftZoneWall.position.set(-zW * 0.5, zH * 0.5, 0);
  const rightZoneWall = new THREE.Mesh(new THREE.PlaneGeometry(zD, zH), zoneWallMat);
  rightZoneWall.rotation.y = Math.PI * 0.5;
  rightZoneWall.position.set(zW * 0.5, zH * 0.5, 0);
  zoneGroup.add(frontWall, rearWall, leftZoneWall, rightZoneWall);

  for (const stripY of [0.04, zH]) {
    const stripFront = new THREE.Mesh(new THREE.BoxGeometry(zW + 0.14, 0.07, 0.09), zoneBorderMat);
    stripFront.position.set(0, stripY, zD * 0.5);
    const stripBack = new THREE.Mesh(new THREE.BoxGeometry(zW + 0.14, 0.07, 0.09), zoneBorderMat);
    stripBack.position.set(0, stripY, -zD * 0.5);
    const stripLeft = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, zD), zoneBorderMat);
    stripLeft.position.set(-zW * 0.5, stripY, 0);
    const stripRight = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, zD), zoneBorderMat);
    stripRight.position.set(zW * 0.5, stripY, 0);
    zoneGroup.add(stripFront, stripBack, stripLeft, stripRight);
  }

  const pillarGeo = new THREE.BoxGeometry(0.16, zH, 0.16);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, zoneBorderMat);
      pillar.position.set(sx * (zW * 0.5), zH * 0.5, sz * (zD * 0.5));
      zoneGroup.add(pillar);
    }
  }

  const vSignCanvas = document.createElement('canvas');
  vSignCanvas.width = 768;
  vSignCanvas.height = 144;
  const vsCtx = vSignCanvas.getContext('2d')!;
  vsCtx.fillStyle = 'rgba(124, 45, 18, 0.9)';
  vsCtx.fillRect(0, 0, 768, 144);
  vsCtx.strokeStyle = '#fb923c';
  vsCtx.lineWidth = 6;
  vsCtx.strokeRect(4, 4, 760, 136);
  vsCtx.fillStyle = '#ffffff';
  vsCtx.font = '700 42px "Kanit", sans-serif';
  vsCtx.textAlign = 'center';
  vsCtx.textBaseline = 'middle';
  vsCtx.fillText('โซนสร้างรถยนต์ (Isuzu D-Max)', 384, 52);
  vsCtx.fillStyle = '#fed7aa';
  vsCtx.font = '600 25px "Kanit", sans-serif';
  vsCtx.fillText('เดินเข้ามาเพื่อประกอบ เสกรถ และติดตั้งเครื่องเสียงบนรถ', 384, 106);
  const vSignTex = new THREE.CanvasTexture(vSignCanvas);
  vSignTex.colorSpace = THREE.SRGBColorSpace;
  const vSignBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(9.0, 1.65),
    new THREE.MeshBasicMaterial({ map: vSignTex, transparent: true, opacity: 0.94, side: THREE.DoubleSide }),
  );
  vSignBoard.position.set(0, zH + 0.85, zD * 0.5);
  zoneGroup.add(vSignBoard);

  zoneGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      (obj as THREE.Mesh).raycast = () => {};
    }
  });

  wh.add(zoneGroup);

  // Wall colliders (front +Z bay left completely open for walking & driving!)
  colliders.push(
    { minX: centerX - W * 0.5 - 0.6, maxX: centerX + W * 0.5 + 0.6, minZ: centerZ - D * 0.5 - 0.6, maxZ: centerZ - D * 0.5 + 0.6 },
    { minX: centerX - W * 0.5 - 0.6, maxX: centerX - W * 0.5 + 0.6, minZ: centerZ - D * 0.5, maxZ: centerZ + D * 0.5 },
    { minX: centerX + W * 0.5 - 0.6, maxX: centerX + W * 0.5 + 0.6, minZ: centerZ - D * 0.5, maxZ: centerZ + D * 0.5 },
  );

  scene.add(wh);
  return { wallMat: zoneWallMat, floorMat: zoneFloorMat, borderMat: zoneBorderMat };
}

function buildOffshoreJetSkis(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  isSoftwareGl: boolean,
): {
  update: (elapsed: number, dt: number, skatersActive?: boolean) => void;
} {
  const hullConfigs = [
    { hull: 0xef4444, accent: 0x111827, seat: 0x1e293b, grip: 0xf97316 },
    { hull: 0x06b6d4, accent: 0x0f172a, seat: 0x1e293b, grip: 0x22c55e },
    { hull: 0xfacc15, accent: 0x18181b, seat: 0x1e293b, grip: 0xec4899 },
  ];
  const craftEntries: Array<{
    root: THREE.Group;
    bankPivot: THREE.Group;
    steerGroup: THREE.Group;
    throttleGrip: THREE.Group;
    wakeMesh: THREE.Mesh;
    wakeMat: THREE.MeshBasicMaterial;
    riderRig: JetSkiRiderRig;
    idx: number;
  }> = [];

  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.62 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.88 });
  const windshieldMat = new THREE.MeshPhysicalMaterial({
    color: 0x020617,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.72,
    clearcoat: 1.0,
  });
  const dashGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const buildJetSkiHullParts = (hc: (typeof hullConfigs)[number], includeRiderSlot = true) => {
    const bankPivot = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({
      color: hc.hull,
      roughness: 0.2,
      metalness: 0.24,
    });
    const hullAccentMat = new THREE.MeshStandardMaterial({
      color: hc.accent,
      roughness: 0.34,
      metalness: 0.2,
    });
    const seatMat = new THREE.MeshStandardMaterial({
      color: hc.seat,
      roughness: 0.78,
    });
    const gripMat = new THREE.MeshStandardMaterial({
      color: hc.grip,
      roughness: 0.55,
    });

    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.22, 2.38), hullAccentMat);
    lowerHull.position.set(0, 0.04, 0.04);
    const bowKeel = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.24, 6), hullMat);
    bowKeel.rotation.x = Math.PI * 0.5;
    bowKeel.scale.set(1.04, 0.85, 0.42);
    bowKeel.position.set(0, 0.16, 1.56);

    for (const side of [-1, 1]) {
      const gunwale = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 2.15), hullMat);
      gunwale.position.set(side * 0.47, 0.22, -0.02);
      const rubRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 2.2), rubberMat);
      rubRail.position.set(side * 0.48, 0.17, -0.02);
      const footwellMat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 1.35), rubberMat);
      footwellMat.position.set(side * 0.27, 0.155, -0.05);
      bankPivot.add(gunwale, rubRail, footwellMat);
    }

    const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.12, 0.42), hullMat);
    rearDeck.position.set(0, 0.18, -1.04);
    const jetNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.22, 12), chromeMat);
    jetNozzle.rotation.x = Math.PI * 0.5;
    jetNozzle.position.set(0, 0.06, -1.24);
    const grabBar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 14, Math.PI), chromeMat);
    grabBar.rotation.x = Math.PI * 0.5;
    grabBar.position.set(0, 0.41, -0.96);

    const centerSpine = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 1.58), hullMat);
    centerSpine.position.set(0, 0.3, -0.18);
    const saddleBase = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 1.04), seatMat);
    saddleBase.position.set(0, 0.49, -0.25);
    const rearBolster = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.24), hullAccentMat);
    rearBolster.position.set(0, 0.55, -0.7);
    rearBolster.rotation.x = -0.22;

    const frontCowl = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.3, 0.88), hullMat);
    frontCowl.position.set(0, 0.42, 0.72);
    frontCowl.rotation.x = 0.26;
    const cowlHood = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.68), hullAccentMat);
    cowlHood.position.set(0, 0.54, 0.64);
    cowlHood.rotation.x = 0.32;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.04), windshieldMat);
    visor.position.set(0, 0.72, 0.46);
    visor.rotation.x = -0.58;
    const dashScreen = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.02), dashGlowMat);
    dashScreen.position.set(0, 0.66, 0.41);
    dashScreen.rotation.x = -0.45;
    for (const side of [-1, 1]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.05), hullAccentMat);
      mirror.position.set(side * 0.42, 0.62, 0.55);
      mirror.rotation.y = side * -0.25;
      bankPivot.add(mirror);
    }

    bankPivot.add(
      lowerHull,
      bowKeel,
      rearDeck,
      jetNozzle,
      grabBar,
      centerSpine,
      saddleBase,
      rearBolster,
      frontCowl,
      cowlHood,
      visor,
      dashScreen,
    );

    const steerGroup = new THREE.Group();
    steerGroup.position.set(0, 0.65, 0.32);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.18, 10), darkTrimMat);
    stem.position.set(0, 0.06, -0.05);
    stem.rotation.x = -0.55;
    const barPad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.08), gripMat);
    barPad.position.set(0, 0.12, -0.105);
    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 10), chromeMat);
    crossBar.rotation.z = Math.PI * 0.5;
    crossBar.position.set(0, 0.12, -0.105);

    const leftGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.14, 10), rubberMat);
    leftGrip.rotation.z = Math.PI * 0.5;
    leftGrip.position.set(0.25, 0.12, -0.105);

    const throttleGrip = new THREE.Group();
    throttleGrip.position.set(-0.25, 0.12, -0.105);
    const throttleSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.14, 12), gripMat);
    throttleSleeve.rotation.z = Math.PI * 0.5;
    const throttleFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.018, 12), rubberMat);
    throttleFlange.rotation.z = Math.PI * 0.5;
    throttleFlange.position.x = 0.062;
    const throttleTrigger = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.042), chromeMat);
    throttleTrigger.position.set(0.01, -0.022, 0.024);
    throttleGrip.add(throttleSleeve, throttleFlange, throttleTrigger);

    steerGroup.add(stem, barPad, crossBar, leftGrip, throttleGrip);
    bankPivot.add(steerGroup);

    if (!isSoftwareGl && includeRiderSlot) {
      lowerHull.castShadow = true;
      centerSpine.castShadow = true;
    }

    return { bankPivot, steerGroup, throttleGrip };
  };

  for (let i = 0; i < 3; i++) {
    const hc = hullConfigs[i];
    const root = new THREE.Group();
    const { bankPivot, steerGroup, throttleGrip } = buildJetSkiHullParts(hc, true);
    root.add(bankPivot);

    const riderRig = createDetailedJetSkiRider(i);
    bankPivot.add(riderRig.root);

    const wakeMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 6.8), wakeMat);
    wakeMesh.rotation.x = -Math.PI * 0.5;
    wakeMesh.position.set(0, 0.05, -4.2);
    root.add(wakeMesh);

    root.scale.setScalar(1.32);
    const pose = computeJetSkiOrbitPose(0, i);
    root.position.set(pose.x, pose.y, pose.z);
    root.rotation.y = pose.rotY;
    scene.add(root);
    craftEntries.push({
      root,
      bankPivot,
      steerGroup,
      throttleGrip,
      wakeMesh,
      wakeMat,
      riderRig,
      idx: i,
    });
  }

  // === BEACH CHRISTMAS FROZEN SEA-ICE SKATING RINK + DRY PIER ISLAND CHRISTMAS TREE + 3 PARKED JET SKIS ===
  const RL = BEACH_ICE_RINK_LAYOUT;
  const winterRinkGroup = new THREE.Group();
  winterRinkGroup.visible = false;

  const iceRinkMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    map: tex.iceRink,
    roughness: 0.11,
    metalness: 0.16,
  });
  const snowRimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
  const rinkDisc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.08, 48), iceRinkMat);
  rinkDisc.scale.set(RL.radiusX, 1, RL.radiusZ);
  rinkDisc.position.set(RL.centerX, RL.surfaceY - 0.04, RL.centerZ);
  rinkDisc.receiveShadow = true;
  winterRinkGroup.add(rinkDisc);

  // Soft snow perimeter bank framing the frozen sea-ice rink
  const rimSegs = 40;
  const snowBankGeo = new THREE.SphereGeometry(0.95, 8, 6);
  for (let s = 0; s < rimSegs; s++) {
    const ang = (s / rimSegs) * Math.PI * 2;
    const bank = new THREE.Mesh(snowBankGeo, snowRimMat);
    bank.scale.set(2.4, 0.34, 1.5);
    bank.position.set(
      RL.centerX + Math.cos(ang) * (RL.radiusX + 0.35),
      RL.surfaceY - 0.02,
      RL.centerZ + Math.sin(ang) * (RL.radiusZ + 0.35),
    );
    bank.rotation.y = -ang;
    winterRinkGroup.add(bank);
  }

  // Snow-draped wooden pier island (deckTopY = -0.46) + shore gangway + decorated Christmas Tree + Gift Boxes
  const pierWoodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a24, roughness: 0.78 });
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(RL.islandW, 0.18, RL.islandD), pierWoodMat);
  pierDeck.position.set(RL.islandX, RL.deckTopY - 0.09, RL.islandZ);
  pierDeck.receiveShadow = true;
  winterRinkGroup.add(pierDeck);

  // Wooden pier snow crust border planks (outer apron)
  const pierSnowApron = new THREE.Mesh(
    new THREE.BoxGeometry(RL.islandW - 0.4, 0.04, RL.islandD - 0.4),
    snowRimMat,
  );
  pierSnowApron.position.set(RL.islandX, RL.deckTopY + 0.02, RL.islandZ);
  pierSnowApron.receiveShadow = true;
  winterRinkGroup.add(pierSnowApron);

  for (const sx of [-RL.islandW * 0.42, 0, RL.islandW * 0.42]) {
    for (const sz of [-RL.islandD * 0.4, RL.islandD * 0.4]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.4, 8), pierWoodMat);
      piling.position.set(RL.islandX + sx, RL.deckTopY - 0.75, RL.islandZ + sz);
      winterRinkGroup.add(piling);
    }
  }

  // Timber gangway bridge connecting beach shore (z = 224) cleanly onto pier deck
  const gangway = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 12.2), pierWoodMat);
  gangway.position.set(RL.islandX, -0.34, 229.0);
  gangway.rotation.x = 0.028;
  winterRinkGroup.add(gangway);

  // Decorated Giant Christmas Tree on top of dry pier deck (treeBaseY = deckTopY + 0.04)
  const treeBaseY = RL.deckTopY + 0.04;
  const xmasTree = new THREE.Group();
  xmasTree.position.set(RL.islandX, treeBaseY, RL.islandZ);

  const treeTrunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.34, 1.15, 10),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 }),
  );
  treeTrunk.position.y = 0.56;
  xmasTree.add(treeTrunk);

  const pineTreeMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.78 });
  const tierDefs = [
    { r: 2.15, h: 2.1, y: 1.85 },
    { r: 1.72, h: 1.85, y: 3.1 },
    { r: 1.28, h: 1.6, y: 4.18 },
    { r: 0.82, h: 1.32, y: 5.08 },
  ];
  const ornamentMats = [0xef4444, 0xfacc15, 0x38bdf8, 0xec4899].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.2 }),
  );
  tierDefs.forEach((td, tIdx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(td.r, td.h, 12), pineTreeMat);
    cone.position.y = td.y;
    cone.castShadow = true;
    xmasTree.add(cone);

    const snowTip = new THREE.Mesh(new THREE.ConeGeometry(td.r * 0.94, td.h * 0.25, 12), snowRimMat);
    snowTip.position.y = td.y + td.h * 0.38;
    xmasTree.add(snowTip);

    const orbCount = 6 - tIdx;
    for (let o = 0; o < orbCount; o++) {
      const ang = (o / orbCount) * Math.PI * 2 + tIdx * 0.65;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 8, 8),
        ornamentMats[(o + tIdx) % ornamentMats.length],
      );
      orb.position.set(
        Math.cos(ang) * (td.r * 0.78),
        td.y - td.h * 0.24,
        Math.sin(ang) * (td.r * 0.78),
      );
      xmasTree.add(orb);
    }
  });

  // Glowing Golden Star at peak
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 2.2,
    toneMapped: false,
  });
  const starA = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), starMat);
  starA.scale.set(1.0, 1.35, 0.38);
  starA.position.y = 5.95;
  xmasTree.add(starA);

  const treeGlowLight = new THREE.PointLight(0xfde047, 2.2, 26, 1.5);
  treeGlowLight.position.set(0, 3.6, 0);
  xmasTree.add(treeGlowLight);

  // Colorful Wrapped Gift Boxes resting neatly around the Christmas tree on deckTopY
  const giftSpecs = [
    { x: -1.55, z: 1.05, w: 0.72, h: 0.56, d: 0.72, box: 0xdc2626, rib: 0xfacc15, ry: 0.25 },
    { x: 1.5, z: 1.15, w: 0.66, h: 0.68, d: 0.66, box: 0x16a34a, rib: 0xf8fafc, ry: -0.35 },
    { x: -1.35, z: -1.1, w: 0.8, h: 0.5, d: 0.68, box: 0x2563eb, rib: 0xfacc15, ry: 0.45 },
    { x: 1.45, z: -0.95, w: 0.62, h: 0.48, d: 0.62, box: 0xec4899, rib: 0xf8fafc, ry: -0.2 },
    { x: 0.2, z: 1.65, w: 0.75, h: 0.52, d: 0.64, box: 0xf59e0b, rib: 0xdc2626, ry: 0.12 },
  ];
  for (const g of giftSpecs) {
    const gg = new THREE.Group();
    gg.position.set(g.x, 0, g.z);
    gg.rotation.y = g.ry;
    const boxMesh = new THREE.Mesh(
      new THREE.BoxGeometry(g.w, g.h, g.d),
      new THREE.MeshStandardMaterial({ color: g.box, roughness: 0.36 }),
    );
    boxMesh.position.y = g.h * 0.5;
    const ribMat = new THREE.MeshStandardMaterial({ color: g.rib, roughness: 0.28, metalness: 0.35 });
    const ribX = new THREE.Mesh(new THREE.BoxGeometry(g.w + 0.03, g.h + 0.03, 0.1), ribMat);
    ribX.position.y = g.h * 0.5;
    const ribZ = new THREE.Mesh(new THREE.BoxGeometry(0.1, g.h + 0.03, g.d + 0.03), ribMat);
    ribZ.position.y = g.h * 0.5;
    gg.add(boxMesh, ribX, ribZ);
    xmasTree.add(gg);
  }

  winterRinkGroup.add(xmasTree);

  // 3 Empty Parked Jet Skis waiting cleanly along the snowy beach shore
  RL.parkedJetSkiSpots.forEach((spot, idx) => {
    const parked = new THREE.Group();
    const { bankPivot } = buildJetSkiHullParts(hullConfigs[idx], false);
    parked.add(bankPivot);
    parked.scale.setScalar(1.28);
    parked.position.set(spot.x, groundHeightAt(spot.x, spot.z) + 0.06, spot.z);
    parked.rotation.y = spot.rotY;
    winterRinkGroup.add(parked);
  });

  scene.add(winterRinkGroup);

  let currentWinterMode: boolean | null = null;

  return {
    update: (elapsed: number, dt: number, skatersActive = false) => {
      if (currentWinterMode !== skatersActive) {
        currentWinterMode = skatersActive;
        winterRinkGroup.visible = skatersActive;
        for (const entry of craftEntries) {
          entry.root.visible = !skatersActive;
          entry.riderRig.setWinterMode?.(skatersActive);
          if (skatersActive) {
            scene.add(entry.riderRig.root);
            entry.riderRig.root.scale.setScalar(1.25);
          } else {
            entry.bankPivot.add(entry.riderRig.root);
            entry.riderRig.root.position.set(0, 0, 0);
            entry.riderRig.root.rotation.set(0, 0, 0);
            entry.riderRig.root.scale.setScalar(1);
          }
        }
      }

      if (skatersActive) {
        starA.rotation.y = elapsed * 1.1;
        for (const entry of craftEntries) {
          const skatePose = computeIceSkaterPose(elapsed, entry.idx);
          entry.riderRig.root.position.set(skatePose.x, skatePose.y + 0.02, skatePose.z);
          entry.riderRig.root.rotation.set(0, skatePose.rotY, 0);
          updateJetSkiRiderSkatingPose(entry.riderRig, skatePose, elapsed, dt);
        }
        return;
      }

      for (const entry of craftEntries) {
        const pose = computeJetSkiOrbitPose(elapsed, entry.idx);
        entry.root.position.set(pose.x, pose.y, pose.z);
        entry.root.rotation.y = pose.rotY;
        entry.bankPivot.rotation.z = pose.bankRoll;
        entry.bankPivot.rotation.x = pose.pitchX;
        entry.steerGroup.rotation.y = pose.steerAngle;
        entry.throttleGrip.rotation.x = -0.68 * pose.throttleTwist;

        const speedRatio = Math.max(0.15, Math.min(1.25, pose.speed / 12));
        entry.wakeMesh.scale.set(
          0.55 + speedRatio * 0.52 + Math.sin(elapsed * 5 + entry.idx) * 0.08 * speedRatio,
          0.2 + speedRatio * 0.92 + Math.cos(elapsed * 6 + entry.idx) * 0.08 * speedRatio,
          1,
        );
        entry.wakeMesh.position.z = -1.6 - speedRatio * 2.5;
        entry.wakeMat.opacity = 0.14 + speedRatio * 0.42;

        updateJetSkiRiderRig(entry.riderRig, elapsed, dt, pose);
      }
    },
  };
}

function buildRoadsideCampaignBanner(
  scene: THREE.Scene,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  isSoftwareGl: boolean,
): { update: (elapsed: number) => void } {
  const L = ROADSIDE_CAMPAIGN_BANNER_LAYOUT;
  const gY = groundHeightAt(L.x, L.z);

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const drawFallbackAndBannerFooter = () => {
    // Draw dark emerald attribution strip covering original provincial footer cleanly
    const barX = 166;
    const barY = 452;
    const barW = 692;
    const barH = 48;
    const grad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    grad.addColorStop(0, '#064e3b');
    grad.addColorStop(0.5, '#047857');
    grad.addColorStop(1, '#064e3b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 10);
    ctx.fill();
    ctx.strokeStyle = '#a7f3d0';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px "Kanit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(L.attributionText, 512, barY + barH / 2 + 1);
  };

  // Immediate fallback poster until JPEG image decodes
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = '#b91c1c';
  ctx.font = '800 56px "Kanit", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('4 ห้าม  3 ต้อง · ลดอุบัติเหตุทางถนน', 512, 220);
  drawFallbackAndBannerFooter();

  const bannerTex = new THREE.CanvasTexture(canvas);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  bannerTex.needsUpdate = true;

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.drawImage(img, 0, 0, 1024, 512);
      drawFallbackAndBannerFooter();
      bannerTex.needsUpdate = true;
    };
    img.src = L.imagePath;
  }

  const group = new THREE.Group();
  group.position.set(L.x, gY, L.z);
  group.rotation.y = L.rotY;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.88, metalness: 0.04 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });

  const postSpan = L.width * 0.5 + 0.14;
  const totalPostH = L.postBaseOffsetY + L.height + 0.25;
  for (const px of [-postSpan, postSpan]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, totalPostH, 8), woodMat);
    post.position.set(px, totalPostH * 0.5, 0);
    if (!isSoftwareGl) post.castShadow = true;
    group.add(post);

    // Angled wooden rear brace strut
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.5, 6), woodMat);
    brace.position.set(px, 0.68, -0.45);
    brace.rotation.x = 0.58;
    group.add(brace);

    // Cable-tie / rope wraps anchoring corners
    for (const ry of [L.postBaseOffsetY + 0.14, L.postBaseOffsetY + L.height - 0.14]) {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.016, 6, 12), ropeMat);
      tie.rotation.x = Math.PI / 2;
      tie.position.set(px, ry, 0.02);
      group.add(tie);
    }
  }

  // Horizontal weathered bamboo/timber backing rails top & bottom
  for (const ry of [L.postBaseOffsetY + 0.06, L.postBaseOffsetY + L.height - 0.06]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, L.width + 0.36, 8), woodMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, ry, -0.02);
    group.add(rail);
  }

  // Subdivided vinyl sheet displaced with deterministic crumpled fabric folds & vertex normals
  const clothGeo = new THREE.PlaneGeometry(L.width, L.height, 32, 18);
  const posAttr = clothGeo.attributes.position as THREE.BufferAttribute;
  const uvAttr = clothGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const u = uvAttr.getX(i);
    const v = uvAttr.getY(i);
    const dz = computeCrumpledRoadsideBannerOffset(u, v);
    posAttr.setZ(i, dz);
  }
  clothGeo.computeVertexNormals();

  const clothMesh = new THREE.Mesh(clothGeo, bannerMat);
  clothMesh.position.set(0, L.postBaseOffsetY + L.height * 0.5, 0.055);
  if (!isSoftwareGl) clothMesh.castShadow = true;
  clothMesh.userData.bannerText = L.attributionText;
  group.add(clothMesh);

  scene.add(group);

  // Subtle roadside post collider keeping vehicle/player from clipping cleanly through poles
  colliders.push({
    minX: L.x - 1.6,
    maxX: L.x + 1.6,
    minZ: L.z - 1.6,
    maxZ: L.z + 1.6,
  });

  return {
    update: (elapsed: number) => {
      // Gentle outdoor wind flutter on suspended vinyl
      clothMesh.rotation.x = Math.sin(elapsed * 1.45) * 0.018;
      clothMesh.rotation.y = Math.cos(elapsed * 0.95) * 0.014;
    },
  };
}

function createRestaurantSignTexture(
  titleText: string,
  subText: string,
  bgHex: string,
  borderHex: string,
  accentHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = accentHex;
  ctx.font = '800 50px "Kanit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(titleText, 256, 62);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px "Kanit", sans-serif';
  ctx.fillText(subText, 256, 118);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function createWrinkledRestaurantVinylMesh(
  width: number,
  height: number,
  bannerMat: THREE.MeshStandardMaterial,
  isSoftwareGl: boolean,
  phaseOffset = 0,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, height, 34, 20);
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const uvAttr = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const u = uvAttr.getX(i);
    const v = uvAttr.getY(i);
    // Noticeable crumpled/wrinkled outdoor vinyl waves ("ป้ายไวนิล ยิบๆ")
    const base = computeVinylBannerVertexOffset(u, v + phaseOffset * 0.1);
    const crinkle =
      Math.sin((u * 13.5 + v * 4.2 + phaseOffset) * Math.PI) * 0.022 +
      Math.cos((v * 11.0 - u * 5.0) * Math.PI) * 0.016;
    posAttr.setX(i, posAttr.getX(i) + base.dx);
    posAttr.setY(i, posAttr.getY(i) + base.dy);
    posAttr.setZ(i, base.dz * 1.45 + crinkle);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, bannerMat);
  if (!isSoftwareGl) mesh.castShadow = true;
  return mesh;
}

function buildMadeToOrderRestaurant(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  isSoftwareGl: boolean,
): { update: (elapsed: number) => void } {
  const L = MADE_TO_ORDER_RESTAURANT_LAYOUT;
  const root = new THREE.Group();

  // Load user-uploaded Thai Made-to-Order Restaurant vinyl texture onto canvas immediately
  const bannerCanvas = document.createElement('canvas');
  bannerCanvas.width = 1024;
  bannerCanvas.height = 512;
  const bctx = bannerCanvas.getContext('2d')!;
  bctx.fillStyle = '#fff3d6';
  bctx.fillRect(0, 0, 1024, 512);
  bctx.fillStyle = '#dc2626';
  bctx.fillRect(0, 0, 1024, 48);
  bctx.fillStyle = '#b91c1c';
  bctx.font = '900 84px "Kanit", sans-serif';
  bctx.textAlign = 'center';
  bctx.fillText('ร้านอาหารตามสั่ง', 512, 185);
  bctx.fillStyle = '#78350f';
  bctx.font = '700 42px "Kanit", sans-serif';
  bctx.fillText('อร่อย สะอาด ราคาย่อมเยา · ผัดกะเพรา ข้าวผัด ต้มยำกุ้ง', 512, 310);

  const vinylTex = new THREE.CanvasTexture(bannerCanvas);
  vinylTex.colorSpace = THREE.SRGBColorSpace;
  vinylTex.needsUpdate = true;

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      bctx.drawImage(img, 0, 0, 1024, 512);
      vinylTex.needsUpdate = true;
    };
    img.src = L.bannerImagePath;
  }

  const vinylBannerMat = new THREE.MeshStandardMaterial({
    map: vinylTex,
    color: 0xffffff,
    roughness: 0.56,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xc2c9d2,
    map: tex.warehouseConcrete,
    roughness: 0.84,
  });
  const tileFloorMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe6,
    roughness: 0.42,
    metalness: 0.08,
  });
  const kioskPadMat = new THREE.MeshStandardMaterial({
    color: 0xd6cfc2,
    roughness: 0.78,
  });
  const wallLowerMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.68,
  });
  const wallUpperMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.78,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.68,
  });
  const stainlessMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4ee,
    roughness: 0.24,
    metalness: 0.82,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.54,
    metalness: 0.24,
  });
  const awningRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const awningWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x854d0e,
    roughness: 0.76,
  });
  const bluePlasticMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.45,
  });
  const redPlasticMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.45,
  });
  const warmBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfde047,
    emissiveIntensity: 2.0,
    toneMapped: false,
  });

  // 1. Paved Courtyard Apron linking East Park Road (z = 42) to Both Small Stall & Large Dining Hall
  const compoundW = L.compoundMaxX - L.compoundMinX;
  const compoundD = L.compoundMaxZ - L.compoundMinZ;
  const courtyard = new THREE.Mesh(new THREE.BoxGeometry(compoundW, 0.08, compoundD), concreteMat);
  courtyard.position.set((L.compoundMinX + L.compoundMaxX) / 2, 0.02, (L.compoundMinZ + L.compoundMaxZ) / 2);
  courtyard.receiveShadow = true;
  root.add(courtyard);

  // Smooth concrete ramps at BOTH Entrance (215) & Exit (225) portals
  for (const px of [L.entranceCenterX, L.exitCenterX]) {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 2.0), concreteMat);
    ramp.position.set(px, 0.12, L.doorZ - 0.9);
    ramp.rotation.x = -0.12;
    ramp.receiveShadow = true;
    root.add(ramp);
  }

  // 2. LARGE MAIN DINING HALL ("โซนใหญ่" x: 209..231, z: 61..75)
  const hallSlab = new THREE.Mesh(new THREE.BoxGeometry(L.width + 0.8, L.floorY, L.depth + 0.8), concreteMat);
  hallSlab.position.set(L.centerX, L.floorY / 2, L.centerZ);
  hallSlab.receiveShadow = true;
  root.add(hallSlab);

  const hallTiles = new THREE.Mesh(new THREE.BoxGeometry(L.width - 0.2, 0.03, L.depth - 0.2), tileFloorMat);
  hallTiles.position.set(L.centerX, L.floorY + 0.015, L.centerZ);
  hallTiles.receiveShadow = true;
  root.add(hallTiles);

  const buildHallWall = (len: number, thickness: number, wx: number, wz: number, rotY: number) => {
    const grp = new THREE.Group();
    grp.position.set(wx, L.floorY, wz);
    grp.rotation.y = rotY;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(len, 1.25, thickness), wallLowerMat);
    lower.position.y = 0.625;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(len, L.wallHeight - 1.25, thickness), wallUpperMat);
    upper.position.y = 1.25 + (L.wallHeight - 1.25) / 2;
    if (!isSoftwareGl) {
      lower.castShadow = true;
      upper.castShadow = true;
    }
    grp.add(lower, upper);
    root.add(grp);
  };

  // Back wall, West wall, East wall
  buildHallWall(L.width, 0.34, L.centerX, L.maxZ, 0);
  buildHallWall(L.depth, 0.34, L.minX, L.centerZ, Math.PI / 2);
  buildHallWall(L.depth, 0.34, L.maxX, L.centerZ, Math.PI / 2);

  // Front wall (z = 61) split into 3 solid piers leaving WIDE 5m open Entrance & 5m open Exit portals
  buildHallWall(3.5, 0.34, 210.75, L.doorZ, 0); // West front pier (209..212.5)
  buildHallWall(5.0, 0.34, 220.0, L.doorZ, 0);  // Center pier between Entrance & Exit (217.5..222.5)
  buildHallWall(3.5, 0.34, 229.25, L.doorZ, 0); // East front pier (227.5..231)

  // Overhead lintel beam spanning the entire front facade above both 5m doorways
  const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(L.width, 1.05, 0.36), wallLowerMat);
  frontHeader.position.set(L.centerX, L.floorY + L.wallHeight - 0.525, L.doorZ);
  root.add(frontHeader);

  // Colliders for outer hall walls ONLY (strictly zero colliders across Entrance 212.5..217.5 or Exit 222.5..227.5!)
  colliders.push(
    { minX: L.minX - 0.25, maxX: L.maxX + 0.25, minZ: L.maxZ - 0.28, maxZ: L.maxZ + 0.28 },
    { minX: L.minX - 0.28, maxX: L.minX + 0.28, minZ: L.minZ, maxZ: L.maxZ },
    { minX: L.maxX - 0.28, maxX: L.maxX + 0.28, minZ: L.minZ, maxZ: L.maxZ },
    { minX: 209.0, maxX: 212.35, minZ: L.doorZ - 0.25, maxZ: L.doorZ + 0.25 },
    { minX: 217.65, maxX: 222.35, minZ: L.doorZ - 0.25, maxZ: L.doorZ + 0.25 },
    { minX: 227.65, maxX: 231.0, minZ: L.doorZ - 0.25, maxZ: L.doorZ + 0.25 },
  );

  // Hall Roof + Sloped Striped Front Canopy Awning
  const hallRoof = new THREE.Mesh(new THREE.BoxGeometry(L.width + 1.2, 0.28, L.depth + 1.2), roofMat);
  hallRoof.position.set(L.centerX, L.floorY + L.wallHeight + 0.14, L.centerZ);
  root.add(hallRoof);

  for (let s = 0; s < 11; s++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(L.width / 11, 0.08, 3.2),
      s % 2 === 0 ? awningRedMat : awningWhiteMat,
    );
    stripe.position.set(L.minX + (s + 0.5) * (L.width / 11), L.floorY + 3.45, L.doorZ - 1.5);
    stripe.rotation.x = 0.26;
    root.add(stripe);
  }

  // Clear "ทางเข้า / ENTRANCE" (x = 215) & "ทางออก / EXIT" (x = 225) Portal Signs mounted on front awning edge (facing North toward road/spawn)
  const entranceTex = createRestaurantSignTexture('ทางเข้า · ENTRANCE', 'เดินเข้าด้านขวา →', '#064e3b', '#34d399', '#6ee7b7');
  const exitTex = createRestaurantSignTexture('ทางออก · EXIT', '← ออกทางซ้ายสะดวก', '#7c2d12', '#fb923c', '#fdba74');
  const entranceSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 1.05),
    new THREE.MeshBasicMaterial({ map: entranceTex, side: THREE.DoubleSide }),
  );
  entranceSign.position.set(L.entranceCenterX, L.floorY + 3.02, L.doorZ - 3.06);
  entranceSign.rotation.y = Math.PI;
  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 1.05),
    new THREE.MeshBasicMaterial({ map: exitTex, side: THREE.DoubleSide }),
  );
  exitSign.position.set(L.exitCenterX, L.floorY + 3.02, L.doorZ - 3.06);
  exitSign.rotation.y = Math.PI;
  root.add(entranceSign, exitSign);

  // Indoor Kitchen Counter, Dual Wok Range, Exhaust Hood & Stainless Prep Station
  const kitchenCounter = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.95, 1.35), stainlessMat);
  kitchenCounter.position.set(L.centerX, L.floorY + 0.475, L.maxZ - 1.45);
  root.add(kitchenCounter);
  colliders.push({ minX: L.centerX - 5.25, maxX: L.centerX + 5.25, minZ: L.maxZ - 2.15, maxZ: L.maxZ - 0.75 });

  for (const wx of [L.centerX - 2.2, L.centerX + 0.4]) {
    const wok = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.18, 0.2, 14), steelMat);
    wok.position.set(wx, L.floorY + 1.05, L.maxZ - 1.4);
    root.add(wok);
  }
  const exhaustHood = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.75, 1.7), stainlessMat);
  exhaustHood.position.set(L.centerX - 0.8, L.floorY + 3.05, L.maxZ - 1.45);
  root.add(exhaustHood);

  // Beverage cooler fridge along East wall
  const fridge = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.2, 0.9), steelMat);
  fridge.position.set(L.maxX - 1.1, L.floorY + 1.1, L.maxZ - 1.5);
  const fridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.55, 0.06), awningWhiteMat);
  fridgeGlass.position.set(L.maxX - 1.1, L.floorY + 1.25, L.maxZ - 1.04);
  root.add(fridge, fridgeGlass);

  // Large Hall Dining Tables + Plastic Stools (kept clear of direct Entrance/Exit lanes!)
  const tableXs = [212.2, 220.0, 227.8];
  const tableZs = [65.5, 69.2];
  for (const tx of tableXs) {
    for (const tz of tableZs) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.95), stainlessMat);
      top.position.set(tx, L.floorY + 0.74, tz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.72, 8), steelMat);
      leg.position.set(tx, L.floorY + 0.36, tz);
      root.add(top, leg);
      for (const szOff of [-0.68, 0.68]) {
        const stool = new THREE.Mesh(
          new THREE.CylinderGeometry(0.2, 0.24, 0.44, 8),
          Math.round(tx + tz) % 2 === 0 ? bluePlasticMat : redPlasticMat,
        );
        stool.position.set(tx, L.floorY + 0.22, tz + szOff);
        root.add(stool);
      }
      colliders.push({ minX: tx - 0.8, maxX: tx + 0.8, minZ: tz - 0.5, maxZ: tz + 0.5 });
    }
  }

  // Warm interior lights + bulbs (max 2 PointLights to protect GPU budget)
  for (const lx of [215, 225]) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), warmBulbMat);
    bulb.position.set(lx, L.floorY + 3.65, L.centerZ);
    root.add(bulb);
    const pt = new THREE.PointLight(0xffe0a3, isSoftwareGl ? 3.5 : 5.5, 24, 1.6);
    pt.position.set(lx, L.floorY + 3.4, L.centerZ);
    root.add(pt);
  }

  // 3. SMALL OUTDOOR STREET-FOOD STALL & MINI SEATING ZONE ("โซนเล็กๆ" x: 196..207.5, z: 61..74)
  const kioskCx = (L.kioskMinX + L.kioskMaxX) / 2;
  const kioskCz = (L.kioskMinZ + L.kioskMaxZ) / 2;
  const kioskPad = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.12, 12.6), kioskPadMat);
  kioskPad.position.set(kioskCx, 0.06, kioskCz);
  kioskPad.receiveShadow = true;
  root.add(kioskPad);

  // 4 corner poles + red/white striped tarp canopy over the small street stall
  for (const px of [L.kioskMinX + 0.4, L.kioskMaxX - 0.4]) {
    for (const pz of [L.kioskMinZ + 0.5, L.kioskMaxZ - 0.5]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.1, 8), steelMat);
      pole.position.set(px, 1.6, pz);
      root.add(pole);
    }
  }
  for (let s = 0; s < 8; s++) {
    const tarp = new THREE.Mesh(
      new THREE.BoxGeometry(11.4 / 8, 0.06, 12.8),
      s % 2 === 0 ? awningRedMat : awningWhiteMat,
    );
    tarp.position.set(L.kioskMinX + (s + 0.5) * (11.4 / 8), 3.22, kioskCz);
    root.add(tarp);
  }

  // Compact Thai Made-to-Order Noodle/Wok Street Cart inside the small stall
  const cartBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.96, 1.15), stainlessMat);
  cartBody.position.set(kioskCx, 0.58, L.kioskMaxZ - 1.6);
  const cartShelf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 0.65), steelMat);
  cartShelf.position.set(kioskCx - 0.2, 1.42, L.kioskMaxZ - 1.6);
  const cartWok = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.14, 0.16, 12), steelMat);
  cartWok.position.set(kioskCx + 1.0, 1.12, L.kioskMaxZ - 1.6);
  root.add(cartBody, cartShelf, cartWok);
  colliders.push({
    minX: kioskCx - 1.65,
    maxX: kioskCx + 1.65,
    minZ: L.kioskMaxZ - 2.25,
    maxZ: L.kioskMaxZ - 0.95,
  });

  // 2 small folding wood/plastic dining sets in the small zone
  for (const [stx, stz] of [
    [kioskCx - 2.4, 65.5],
    [kioskCx + 2.1, 65.5],
  ] as const) {
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 0.8), woodMat);
    tbl.position.set(stx, 0.74, stz);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.68, 8), steelMat);
    leg.position.set(stx, 0.39, stz);
    root.add(tbl, leg);
    for (const dx of [-0.72, 0.72]) {
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.42, 8), redPlasticMat);
      stool.position.set(stx + dx, 0.26, stz);
      root.add(stool);
    }
  }

  // 4. WRINKLED VINYL BANNERS ("ป้ายไวนิล ยิบๆ" displaying uploaded Thai restaurant vinyl image)
  const animatedBanners: Array<{ mesh: THREE.Mesh; phase: number; baseRx: number }> = [];

  // Banner A: Huge Hero Overhead Roofline Vinyl Banner above Large Dining Hall (facing North toward spawn)
  const heroVinyl = createWrinkledRestaurantVinylMesh(8.2, 3.0, vinylBannerMat, isSoftwareGl, 0);
  heroVinyl.position.set(L.centerX, L.floorY + L.wallHeight + 1.75, L.doorZ - 0.35);
  heroVinyl.rotation.y = Math.PI;
  for (const px of [L.centerX - 3.8, L.centerX + 3.8]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.2, 8), steelMat);
    strut.position.set(px, L.floorY + L.wallHeight + 1.55, L.doorZ - 0.22);
    root.add(strut);
  }
  root.add(heroVinyl);
  animatedBanners.push({ mesh: heroVinyl, phase: 0.2, baseRx: 0 });

  // Banner B: Center Front Pier Vinyl Menu Banner between Entrance (215) & Exit (225)
  const centerPierVinyl = createWrinkledRestaurantVinylMesh(4.1, 2.05, vinylBannerMat, isSoftwareGl, 1.3);
  centerPierVinyl.position.set(220.0, L.floorY + 1.85, L.doorZ - 0.24);
  centerPierVinyl.rotation.y = Math.PI;
  root.add(centerPierVinyl);
  animatedBanners.push({ mesh: centerPierVinyl, phase: 1.5, baseRx: 0 });

  // Banner C: Roadside Small-Stall Wrinkled Vinyl Banner mounted on bamboo/timber frame facing North
  const stallVinylFrame = new THREE.Group();
  stallVinylFrame.position.set(kioskCx, 0.06, L.kioskMinZ - 2.6);
  stallVinylFrame.rotation.y = Math.PI;
  const stallVinyl = createWrinkledRestaurantVinylMesh(4.6, 2.25, vinylBannerMat, isSoftwareGl, 2.4);
  stallVinyl.position.set(0, 1.95, 0.08);
  stallVinylFrame.add(stallVinyl);
  for (const px of [-2.42, 2.42]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.25, 8), woodMat);
    post.position.set(px, 1.62, 0);
    stallVinylFrame.add(post);
  }
  root.add(stallVinylFrame);
  animatedBanners.push({ mesh: stallVinyl, phase: 2.8, baseRx: 0 });
  colliders.push({
    minX: kioskCx - 2.55,
    maxX: kioskCx + 2.55,
    minZ: L.kioskMinZ - 2.95,
    maxZ: L.kioskMinZ - 2.25,
  });

  scene.add(root);

  return {
    update: (elapsed: number) => {
      for (const b of animatedBanners) {
        b.mesh.rotation.x = b.baseRx + Math.sin(elapsed * 1.65 + b.phase) * 0.02;
        b.mesh.rotation.z = Math.cos(elapsed * 1.15 + b.phase) * 0.008;
      }
    },
  };
}

function createRiceFieldSignTexture(
  topText: string,
  bottomText: string,
  bgTop: string,
  bgBottom: string,
  accentColor: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 12;
  ctx.strokeRect(12, 12, c.width - 24, c.height - 24);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 58px "Noto Sans Thai", system-ui, sans-serif';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(topText, c.width / 2, 96);

  ctx.font = '700 36px "Noto Sans Thai", system-ui, sans-serif';
  ctx.fillStyle = accentColor;
  ctx.fillText(bottomText, c.width / 2, 178);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * West Overpass Bridge (สะพานขึ้นไปทุ่งนาทำงาน) located immediately West (-X) past the Vehicle Build Warehouse,
 * arching cleanly over a flowing irrigation canal stream along z = 15 so players and vehicles can climb and cross smoothly.
 */
function buildRiceFieldBridgeAndStream(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  waterNormalTex: THREE.Texture,
  isSoftwareGl: boolean,
): { riceStreamWaterMesh: THREE.Mesh } {
  const B = RICE_FIELD_BRIDGE_LAYOUT;
  const group = new THREE.Group();

  // Flowing irrigation stream water surface under the bridge
  const streamLen = B.streamMaxZ - B.streamMinZ;
  const streamGeo = new THREE.PlaneGeometry(B.streamHalfWidth * 2.15, streamLen, 10, 24);
  streamGeo.rotateX(-Math.PI / 2);
  const streamMat = new THREE.MeshStandardMaterial({
    color: 0x1c758a,
    normalMap: waterNormalTex,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.14,
    metalness: 0.58,
    transparent: true,
    opacity: 0.92,
  });
  const riceStreamWaterMesh = new THREE.Mesh(streamGeo, streamMat);
  riceStreamWaterMesh.position.set(
    B.streamCenterX,
    B.streamWaterY,
    (B.streamMinZ + B.streamMaxZ) * 0.5,
  );
  riceStreamWaterMesh.receiveShadow = true;
  group.add(riceStreamWaterMesh);

  // Materials for concrete overpass, steel arch trusses, safety curbs & signage
  const concreteMat = new THREE.MeshStandardMaterial({
    map: tex.warehouseConcrete,
    color: 0xcbd2d9,
    roughness: 0.88,
    metalness: 0.04,
  });
  const darkConcreteMat = new THREE.MeshStandardMaterial({
    map: tex.warehouseConcrete,
    color: 0x7c8691,
    roughness: 0.92,
    metalness: 0.05,
  });
  const archSteelMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.36,
    metalness: 0.62,
  });
  const railSteelMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.34,
    metalness: 0.72,
  });
  const yellowCurbMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.62,
    metalness: 0.08,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.6,
    roughness: 0.25,
  });

  // Segmented concrete deck slab & side curbs matching riceFieldBridgeDeckHeightAt(x)
  const deckSegs = 28;
  const xStart = B.rampEastX;
  const xEnd = B.rampWestX;
  const totalLen = Math.abs(xEnd - xStart);
  const segLen = totalLen / deckSegs;

  for (let i = 0; i < deckSegs; i++) {
    const x0 = xStart - i * segLen;
    const x1 = xStart - (i + 1) * segLen;
    const xm = (x0 + x1) * 0.5;
    const y0 = riceFieldBridgeDeckHeightAt(x0);
    const y1 = riceFieldBridgeDeckHeightAt(x1);
    const ym = (y0 + y1) * 0.5;
    const slopeAngle = Math.atan2(y1 - y0, x1 - x0); // since x1 < x0, handle tilt carefully
    const dx = x0 - x1;
    const dy = y0 - y1;
    const hyp = Math.hypot(dx, dy);
    const tiltZ = Math.atan2(dy, dx);
    void slopeAngle;

    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(hyp + 0.14, 0.52, B.deckWidth + 0.4),
      concreteMat,
    );
    slab.position.set(xm, ym - 0.29, B.centerZ);
    slab.rotation.z = tiltZ;
    slab.receiveShadow = true;
    slab.castShadow = !isSoftwareGl;
    group.add(slab);

    // Raised North & South curbs + steel guardrails
    for (const side of [-1, 1] as const) {
      const cz = B.centerZ + side * (B.deckWidth * 0.5 - 0.12);
      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(hyp + 0.12, 0.34, 0.42),
        i % 2 === 0 ? yellowCurbMat : darkConcreteMat,
      );
      curb.position.set(xm, ym + 0.12, cz);
      curb.rotation.z = tiltZ;
      group.add(curb);

      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(hyp + 0.1, 0.11, 0.1),
        railSteelMat,
      );
      topRail.position.set(xm, ym + 0.92, cz);
      topRail.rotation.z = tiltZ;
      group.add(topRail);

      const midRail = new THREE.Mesh(
        new THREE.BoxGeometry(hyp + 0.1, 0.08, 0.08),
        railSteelMat,
      );
      midRail.position.set(xm, ym + 0.56, cz);
      midRail.rotation.z = tiltZ;
      group.add(midRail);

      if (i % 2 === 0) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.96, 0.14), darkConcreteMat);
        post.position.set(xm, ym + 0.48, cz);
        group.add(post);
      }
    }
  }

  // Concrete bridge piers & crosshead beams supporting the central elevated span
  const pierXs = [B.spanStartX, B.streamCenterX, B.spanEndX];
  for (const px of pierXs) {
    const deckY = riceFieldBridgeDeckHeightAt(px);
    const crossBeam = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.72, B.deckWidth + 0.8),
      darkConcreteMat,
    );
    crossBeam.position.set(px, deckY - 0.78, B.centerZ);
    group.add(crossBeam);

    for (const side of [-1, 1] as const) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.64, deckY + 3.2, 10),
        concreteMat,
      );
      col.position.set(px, (deckY - 3.2) * 0.5, B.centerZ + side * (B.deckWidth * 0.34));
      col.castShadow = !isSoftwareGl;
      col.receiveShadow = true;
      group.add(col);
    }
  }

  // Twin graceful amber-steel arch trusses + vertical hangers + warm bridge lamps over the main span
  const archSpan = Math.abs(B.spanEndX - B.spanStartX);
  const archSegs = 16;
  const archHeight = 4.35;
  for (const side of [-1, 1] as const) {
    const az = B.centerZ + side * (B.deckWidth * 0.5 + 0.04);
    for (let s = 0; s < archSegs; s++) {
      const u0 = s / archSegs;
      const u1 = (s + 1) / archSegs;
      const x0 = B.spanStartX - u0 * archSpan;
      const x1 = B.spanStartX - u1 * archSpan;
      const y0 = B.deckY + Math.sin(u0 * Math.PI) * archHeight;
      const y1 = B.deckY + Math.sin(u1 * Math.PI) * archHeight;
      const dx = x0 - x1;
      const dy = y0 - y1;
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(Math.hypot(dx, dy) + 0.14, 0.34, 0.32),
        archSteelMat,
      );
      seg.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, az);
      seg.rotation.z = Math.atan2(dy, dx);
      seg.castShadow = !isSoftwareGl;
      group.add(seg);

      if (s > 0 && s < archSegs && s % 2 === 0) {
        const hangerH = Math.max(0.4, y0 - B.deckY);
        const hanger = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, hangerH, 6),
          railSteelMat,
        );
        hanger.position.set(x0, B.deckY + hangerH * 0.5, az);
        group.add(hanger);
      }
    }

    // Bridge approach lamp posts
    for (const lx of [B.spanStartX, B.streamCenterX, B.spanEndX]) {
      const ly = riceFieldBridgeDeckHeightAt(lx);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.6, 8), railSteelMat);
      pole.position.set(lx, ly + 1.8, az);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), lampGlowMat);
      globe.position.set(lx, ly + 3.65, az);
      group.add(pole, globe);
    }
  }

  // Overhead cross-braces linking the twin steel arches
  for (const u of [0.28, 0.5, 0.72]) {
    const bx = B.spanStartX - u * archSpan;
    const by = B.deckY + Math.sin(u * Math.PI) * archHeight;
    const brace = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.24, B.deckWidth + 0.12),
      archSteelMat,
    );
    brace.position.set(bx, by, B.centerZ);
    group.add(brace);
  }

  // Side railing colliders so walking players & vehicles safely stay on the bridge deck
  colliders.push(
    {
      minX: B.rampWestX + 1.0,
      maxX: B.rampEastX - 1.0,
      minZ: B.centerZ - B.deckWidth * 0.5 - 0.55,
      maxZ: B.centerZ - B.deckWidth * 0.5 + 0.18,
    },
    {
      minX: B.rampWestX + 1.0,
      maxX: B.rampEastX - 1.0,
      minZ: B.centerZ + B.deckWidth * 0.5 - 0.18,
      maxZ: B.centerZ + B.deckWidth * 0.5 + 0.55,
    },
  );

  // Roadside directional signboard near East approach past Vehicle Warehouse (facing approaching traffic)
  const dirTex = createRiceFieldSignTexture(
    '← สะพานขึ้นทุ่งนาทำงาน',
    'เกี่ยวข้าวพาร์ทไทม์ · $800–$1,200 / กอ',
    '#14532d',
    '#052e16',
    '#fbbf24',
  );
  const dirSignGroup = new THREE.Group();
  dirSignGroup.position.set(B.rampEastX + 5.5, 0, B.centerZ + 6.4);
  dirSignGroup.rotation.y = Math.PI * 0.44;
  const signPostGeo = new THREE.CylinderGeometry(0.08, 0.1, 3.6, 8);
  for (const px of [-1.85, 1.85]) {
    const sp = new THREE.Mesh(signPostGeo, railSteelMat);
    sp.position.set(px, 1.8, 0);
    dirSignGroup.add(sp);
  }
  const dirBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.25, 0.14),
    [
      darkConcreteMat,
      darkConcreteMat,
      darkConcreteMat,
      darkConcreteMat,
      new THREE.MeshStandardMaterial({ map: dirTex, roughness: 0.42 }),
      new THREE.MeshStandardMaterial({ map: dirTex, roughness: 0.42 }),
    ],
  );
  dirBoard.position.set(0, 3.05, 0);
  dirSignGroup.add(dirBoard);
  group.add(dirSignGroup);

  scene.add(group);
  return { riceStreamWaterMesh };
}

/**
 * Interactive Golden Rice Paddy Part-Time Work Zone (ทุ่งนาทำงานพาร์ทไทม์)
 * Located immediately West of the overpass bridge (x = -268..-196, z = -44..+10).
 * Includes terraced paddy beds, wooden Thai entrance arch, farmer's stilt hut (เถียงนา),
 * scarecrow, hay bales, 24 harvestable golden rice clumps with cut stubble & smooth regrowth,
 * nearest-clump targeting ring, and pre-allocated zero-GC 3D golden grain burst particles.
 */
function buildRiceFieldWorkZone(
  scene: THREE.Scene,
  tex: ProceduralTexturePack,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  isSoftwareGl: boolean,
): RiceFieldWorldHandles {
  const Z = RICE_FIELD_ZONE_LAYOUT;
  const root = new THREE.Group();
  const zoneW = Z.maxX - Z.minX;
  const zoneD = Z.maxZ - Z.minZ;

  // 1. Irrigated terraced paddy field base & walkable earthen bund footpaths (คันนา)
  const wetPaddyMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d22,
    roughness: 0.34,
    metalness: 0.18,
  });
  const paddyWaterMat = new THREE.MeshStandardMaterial({
    color: 0x4b7447,
    roughness: 0.16,
    metalness: 0.42,
    transparent: true,
    opacity: 0.52,
  });
  const bundDirtMat = new THREE.MeshStandardMaterial({
    map: tex.gravelRoad,
    color: 0x8f744d,
    roughness: 0.94,
    metalness: 0.02,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6b4226,
    roughness: 0.88,
    metalness: 0.04,
  });
  const bambooMat = new THREE.MeshStandardMaterial({
    color: 0xb89552,
    roughness: 0.78,
    metalness: 0.04,
  });
  const thatchMat = new THREE.MeshStandardMaterial({
    color: 0xc29b48,
    roughness: 0.95,
    metalness: 0.02,
  });

  const paddyBase = new THREE.Mesh(new THREE.PlaneGeometry(zoneW, zoneD), wetPaddyMat);
  paddyBase.rotation.x = -Math.PI / 2;
  paddyBase.position.set(Z.centerX, 0.025, Z.centerZ);
  paddyBase.receiveShadow = true;
  root.add(paddyBase);

  const paddyWater = new THREE.Mesh(new THREE.PlaneGeometry(zoneW - 2.4, zoneD - 2.4), paddyWaterMat);
  paddyWater.rotation.x = -Math.PI / 2;
  paddyWater.position.set(Z.centerX, 0.042, Z.centerZ);
  root.add(paddyWater);

  // Outer perimeter earthen embankments (คันนาขอบแปลง) + interior grid footpaths
  const outerNorth = new THREE.Mesh(new THREE.BoxGeometry(zoneW + 1.4, 0.24, 1.5), bundDirtMat);
  outerNorth.position.set(Z.centerX, 0.08, Z.minZ);
  const outerEast = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, zoneD + 1.4), bundDirtMat);
  outerEast.position.set(Z.maxX, 0.08, Z.centerZ);
  const outerWest = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, zoneD + 1.4), bundDirtMat);
  outerWest.position.set(Z.minX, 0.08, Z.centerZ);
  // South embankment split to leave a wide entrance driveway around x = -222
  const outerSouthLeft = new THREE.Mesh(new THREE.BoxGeometry(40, 0.24, 1.5), bundDirtMat);
  outerSouthLeft.position.set(-248, 0.08, Z.maxZ);
  const outerSouthRight = new THREE.Mesh(new THREE.BoxGeometry(20, 0.24, 1.5), bundDirtMat);
  outerSouthRight.position.set(-206, 0.08, Z.maxZ);
  root.add(outerNorth, outerEast, outerWest, outerSouthLeft, outerSouthRight);

  // Crisp dirt entry apron connecting Road #4 (z=15) into spawn pad (-222, 8.2)
  const entryPad = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.14, 7.6), bundDirtMat);
  entryPad.position.set(Z.spawnX, 0.04, Z.maxZ + 1.8);
  entryPad.receiveShadow = true;
  root.add(entryPad);

  // Walkable interior bund paths between paddy rows
  for (const bz of [-1.5, -12.5, -24.0, -34.8]) {
    const hBund = new THREE.Mesh(new THREE.BoxGeometry(zoneW - 1.2, 0.14, 1.15), bundDirtMat);
    hBund.position.set(Z.centerX, 0.05, bz);
    hBund.receiveShadow = true;
    root.add(hBund);
  }
  for (const bx of [-254.5, -243.5, -232.0, -220.0, -209.0]) {
    const vBund = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, zoneD - 1.2), bundDirtMat);
    vBund.position.set(bx, 0.05, Z.centerZ);
    vBund.receiveShadow = true;
    root.add(vBund);
  }

  // 2. Wooden Thai Work-Zone Entrance Archway (ซุ้มประตูทุ่งนาทำงาน) straddling x = -222, z = 10.6
  const archTex = createRiceFieldSignTexture(
    'ทุ่งนาทำงานพาร์ทไทม์ · เกี่ยวข้าวรับเงิน',
    'กด E เกี่ยวข้าวรับ $800 – $1,200 / กอ · เดินออกสรุปยอดทันที',
    '#451a03',
    '#78350f',
    '#fde047',
  );
  const archGroup = new THREE.Group();
  archGroup.position.set(Z.spawnX, 0, Z.maxZ + 0.6);
  for (const ax of [-4.4, 4.4]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 5.2, 10), woodMat);
    post.position.set(ax, 2.6, 0);
    post.castShadow = !isSoftwareGl;
    archGroup.add(post);

    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.16, 0.36, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.8,
        roughness: 0.3,
      }),
    );
    lantern.position.set(ax, 4.75, 0.32);
    archGroup.add(lantern);

    colliders.push({
      minX: Z.spawnX + ax - 0.35,
      maxX: Z.spawnX + ax + 0.35,
      minZ: Z.maxZ + 0.25,
      maxZ: Z.maxZ + 0.95,
    });
  }
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.34, 0.36), woodMat);
  archBeam.position.set(0, 5.1, 0);
  const archBoard = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 1.65, 0.18),
    [
      woodMat,
      woodMat,
      woodMat,
      woodMat,
      new THREE.MeshStandardMaterial({ map: archTex, roughness: 0.42 }),
      new THREE.MeshStandardMaterial({ map: archTex, roughness: 0.42 }),
    ],
  );
  archBoard.position.set(0, 4.35, 0);
  archGroup.add(archBeam, archBoard);
  root.add(archGroup);

  // Corner warm boundary lantern markers around the Rice Field perimeter
  const cornerLanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });
  for (const [cx, cz] of [
    [Z.minX + 0.8, Z.minZ + 0.8],
    [Z.maxX - 0.8, Z.minZ + 0.8],
    [Z.minX + 0.8, Z.maxZ - 0.8],
    [Z.maxX - 0.8, Z.maxZ - 0.8],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 8), bambooMat);
    post.position.set(cx, 1.2, cz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), cornerLanternMat);
    bulb.position.set(cx, 2.45, cz);
    root.add(post, bulb);
  }

  // 3. Traditional Thai Farmer's Stilt Hut (เถียงนา) + Straw Hay Bales + Scarecrow (หุ่นไล่กา)
  const hutGroup = new THREE.Group();
  hutGroup.position.set(Z.hutX, 0, Z.hutZ);
  for (const [hx, hz] of [
    [-2.4, -1.8],
    [2.4, -1.8],
    [-2.4, 1.8],
    [2.4, 1.8],
  ]) {
    const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.6, 8), woodMat);
    stilt.position.set(hx, 1.8, hz);
    stilt.castShadow = !isSoftwareGl;
    hutGroup.add(stilt);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 4.0), bambooMat);
  deck.position.set(0, 1.05, 0);
  deck.receiveShadow = true;
  hutGroup.add(deck);
  // Gable thatched roof
  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.22, 2.8), thatchMat);
  roofLeft.position.set(0, 3.72, -1.15);
  roofLeft.rotation.x = 0.46;
  roofLeft.castShadow = !isSoftwareGl;
  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.22, 2.8), thatchMat);
  roofRight.position.set(0, 3.72, 1.15);
  roofRight.rotation.x = -0.46;
  roofRight.castShadow = !isSoftwareGl;
  hutGroup.add(roofLeft, roofRight);
  // Warm hanging hut light bulb
  const hutLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), cornerLanternMat);
  hutLamp.position.set(0, 3.15, 0);
  hutGroup.add(hutLamp);
  // Stacked golden straw bales beside the hut
  for (const [bx, by, bz, ry] of [
    [4.4, 0.55, 0.6, 0.2],
    [5.6, 0.55, 0.2, -0.15],
    [4.95, 1.5, 0.4, 0.45],
    [-4.3, 0.55, 0.8, -0.3],
  ]) {
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.05, 10), thatchMat);
    bale.rotation.z = Math.PI / 2;
    bale.rotation.y = ry;
    bale.position.set(bx, by, bz);
    bale.castShadow = !isSoftwareGl;
    hutGroup.add(bale);
  }
  root.add(hutGroup);
  colliders.push({
    minX: Z.hutX - 2.75,
    maxX: Z.hutX + 2.75,
    minZ: Z.hutZ - 2.15,
    maxZ: Z.hutZ + 2.15,
  });

  // Traditional Thai Scarecrow (หุ่นไล่กา) standing watch in the West paddy
  const scarecrow = new THREE.Group();
  scarecrow.position.set(-244, 0, -12.5);
  const scPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.5, 6), woodMat);
  scPole.position.y = 1.25;
  const scCross = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.8, 6), woodMat);
  scCross.rotation.z = Math.PI / 2;
  scCross.position.y = 1.78;
  const scShirt = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.82, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.88 }),
  );
  scShirt.position.y = 1.62;
  const scHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9 }),
  );
  scHead.position.y = 2.24;
  const scHat = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.34, 12), thatchMat);
  scHat.position.y = 2.52;
  scarecrow.add(scPole, scCross, scShirt, scHead, scHat);
  root.add(scarecrow);

  // 4. 24 Interactive Golden Rice Clumps (กอข้าวสุกสีทอง) with lush leaves, arched drooping golden panicles, cut stubble & smooth regrowth
  const clumpDefs = generateRiceClumpPositions();
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x4d7c0f,
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const stalkMat = new THREE.MeshStandardMaterial({
    color: 0xa3a324,
    roughness: 0.82,
    metalness: 0.02,
  });
  const goldenEarMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0x5c3602,
    emissiveIntensity: 0.3,
    roughness: 0.58,
    metalness: 0.08,
  });
  const stubbleMat = new THREE.MeshStandardMaterial({
    color: 0x856a2c,
    roughness: 0.92,
  });

  // Shared geometries for lush organic Thai golden rice sheaves
  const stalkGeo = new THREE.CylinderGeometry(0.018, 0.032, 1.18, 5);
  stalkGeo.translate(0, 0.59, 0);
  const earGeo = new THREE.CapsuleGeometry(0.042, 0.36, 4, 6);
  earGeo.translate(0, 0.2, 0);
  const leafGeo = new THREE.BoxGeometry(0.09, 0.72, 0.018);
  leafGeo.translate(0, 0.36, 0);
  const stubbleGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.22, 5);
  stubbleGeo.translate(0, 0.11, 0);
  const moundGeo = new THREE.CylinderGeometry(0.92, 1.12, 0.14, 12);
  moundGeo.translate(0, 0.07, 0);

  interface RiceClumpRuntime {
    id: number;
    x: number;
    z: number;
    seed: number;
    ripeGroup: THREE.Group;
    stubbleGroup: THREE.Group;
    state: 'ripe' | 'regrowing';
    regrowTimer: number;
  }

  const clumps: RiceClumpRuntime[] = [];
  const stalkCountPerClump = isSoftwareGl ? 14 : 18;

  for (const def of clumpDefs) {
    const holder = new THREE.Group();
    holder.position.set(def.x, 0.03, def.z);

    // Subtle earthen paddy clump mound
    const mound = new THREE.Mesh(moundGeo, wetPaddyMat);
    mound.receiveShadow = true;
    holder.add(mound);

    const ripeGroup = new THREE.Group();
    const stubbleGroup = new THREE.Group();

    // Lush basal rice leaf crown arching outward
    for (let l = 0; l < 8; l++) {
      const lang = (l / 8) * Math.PI * 2 + def.seed * 3.1;
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(Math.cos(lang) * 0.24, 0.06, Math.sin(lang) * 0.24);
      leaf.rotation.y = lang;
      leaf.rotation.z = 0.55 + (l % 2) * 0.18;
      ripeGroup.add(leaf);
    }

    for (let s = 0; s < stalkCountPerClump; s++) {
      const ang = (s / stalkCountPerClump) * Math.PI * 2 + def.seed * 6.28;
      const ring = s % 3 === 0 ? 0.14 : s % 3 === 1 ? 0.38 : 0.62;
      const sx = Math.cos(ang) * ring;
      const sz = Math.sin(ang) * ring;
      const hScale = 0.86 + ((s * 29 + def.id * 11) % 10) * 0.038;

      const stalkWrap = new THREE.Group();
      stalkWrap.position.set(sx, 0.04, sz);
      stalkWrap.rotation.y = ang;
      stalkWrap.rotation.z = 0.14 + ring * 0.42;

      const stalk = new THREE.Mesh(stalkGeo, stalkMat);
      stalk.scale.set(1, hScale, 1);
      const ear = new THREE.Mesh(earGeo, goldenEarMat);
      ear.position.set(0.06, 1.08 * hScale, 0);
      ear.rotation.z = -0.82; // graceful heavy drooping golden rice grain panicle!
      stalkWrap.add(stalk, ear);
      ripeGroup.add(stalkWrap);

      if (s % 2 === 0) {
        const stub = new THREE.Mesh(stubbleGeo, stubbleMat);
        stub.position.set(sx, 0.04, sz);
        stub.rotation.z = (s % 4 === 0 ? 1 : -1) * 0.14;
        stubbleGroup.add(stub);
      }
    }

    stubbleGroup.visible = false;
    holder.add(ripeGroup, stubbleGroup);
    root.add(holder);

    clumps.push({
      id: def.id,
      x: def.x,
      z: def.z,
      seed: def.seed,
      ripeGroup,
      stubbleGroup,
      state: 'ripe',
      regrowTimer: 0,
    });
  }

  // 5. Shared golden targeting ring highlighting the nearest harvestable clump in reach
  const targetRingMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const targetRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.24, 28), targetRingMat);
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.14;
  targetRing.visible = false;
  root.add(targetRing);

  // 6. Pre-allocated Zero-GC 3D Golden Grain & Straw Burst Particle Pool
  const particleCount = 36;
  const particleGeo = new THREE.BoxGeometry(0.08, 0.24, 0.08);
  const particleMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.45,
    roughness: 0.45,
  });
  interface GrainParticle {
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    life: number;
    maxLife: number;
  }
  const particles: GrainParticle[] = [];
  for (let i = 0; i < particleCount; i++) {
    const pm = new THREE.Mesh(particleGeo, particleMat);
    pm.visible = false;
    root.add(pm);
    particles.push({ mesh: pm, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.65 });
  }
  let nextParticleCursor = 0;

  const spawnHarvestBurst = (wx: number, wz: number) => {
    const burst = 14;
    for (let i = 0; i < burst; i++) {
      const p = particles[nextParticleCursor];
      nextParticleCursor = (nextParticleCursor + 1) % particles.length;
      const ang = (i / burst) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 1.4 + Math.random() * 2.2;
      p.mesh.position.set(wx + Math.cos(ang) * 0.25, 0.72 + Math.random() * 0.35, wz + Math.sin(ang) * 0.25);
      p.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      p.mesh.scale.setScalar(1);
      p.mesh.visible = true;
      p.vx = Math.cos(ang) * spd;
      p.vy = 2.6 + Math.random() * 2.2;
      p.vz = Math.sin(ang) * spd;
      p.maxLife = 0.55 + Math.random() * 0.28;
      p.life = p.maxLife;
    }
  };

  scene.add(root);

  return {
    update: (dt: number, elapsed: number, playerX: number, playerZ: number, inZone: boolean) => {
      let nearestId: number | null = null;
      let nearestDistSq = Infinity;
      let ripeCount = 0;
      const reachSq = Z.harvestReachMeters * Z.harvestReachMeters;

      for (let i = 0; i < clumps.length; i++) {
        const cl = clumps[i];
        if (cl.state === 'regrowing') {
          cl.regrowTimer -= dt;
          if (cl.regrowTimer <= 0) {
            cl.state = 'ripe';
            cl.regrowTimer = 0;
            cl.ripeGroup.visible = true;
            cl.ripeGroup.scale.set(1, 1, 1);
            cl.stubbleGroup.visible = false;
          } else {
            const p = 1 - cl.regrowTimer / Z.regrowSec;
            if (p > 0.35) {
              const growT = (p - 0.35) / 0.65;
              cl.ripeGroup.visible = true;
              cl.ripeGroup.scale.set(0.65 + growT * 0.35, 0.2 + growT * 0.8, 0.65 + growT * 0.35);
            } else {
              cl.ripeGroup.visible = false;
            }
          }
        }

        if (cl.state === 'ripe') {
          ripeCount++;
          // Gentle golden countryside breeze sway
          const sway = Math.sin(elapsed * 2.1 + cl.seed * 12 + cl.x * 0.15) * 0.065;
          cl.ripeGroup.rotation.z = sway;
          cl.ripeGroup.rotation.x = Math.cos(elapsed * 1.65 + cl.seed * 9) * 0.035;

          const dx = cl.x - playerX;
          const dz = cl.z - playerZ;
          const dSq = dx * dx + dz * dz;
          if (dSq < nearestDistSq) {
            nearestDistSq = dSq;
            nearestId = cl.id;
          }
        }
      }

      const nearRipeClump = inZone && nearestId !== null && nearestDistSq <= reachSq;
      if (nearRipeClump && nearestId !== null) {
        const targetClump = clumps[nearestId];
        targetRing.visible = true;
        targetRing.position.set(targetClump.x, 0.14, targetClump.z);
        const s = 1 + Math.sin(elapsed * 5.2) * 0.07;
        targetRing.scale.set(s, s, 1);
      } else {
        targetRing.visible = false;
      }

      // Step 3D golden grain burst particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.mesh.visible = false;
          continue;
        }
        p.vy -= 9.2 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y = Math.max(0.06, p.mesh.position.y + p.vy * dt);
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += 6.5 * dt;
        p.mesh.rotation.z += 5.2 * dt;
        const alpha = Math.max(0.05, p.life / p.maxLife);
        p.mesh.scale.setScalar(alpha);
      }

      return {
        nearestClumpId: nearRipeClump ? nearestId : null,
        nearRipeClump,
        ripeCount,
        totalClumps: clumps.length,
      };
    },

    harvestClump: (clumpId: number) => {
      const cl = clumps[clumpId];
      if (!cl || cl.state !== 'ripe') return false;
      cl.state = 'regrowing';
      cl.regrowTimer = Z.regrowSec;
      cl.ripeGroup.visible = false;
      cl.stubbleGroup.visible = true;
      spawnHarvestBurst(cl.x, cl.z);
      return true;
    },

    getClumpPosition: (clumpId: number) => {
      const cl = clumps[clumpId];
      return cl ? { x: cl.x, z: cl.z } : null;
    },
  };
}






