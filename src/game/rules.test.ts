import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STARTING_MONEY,
  REFUND_RATIO,
  SPEAKER_CATALOG,
  MUSIC_TRACKS,
  CREDITS_TEAM,
  applyPurchase,
  applyBuyToInventory,
  applyPlaceFromInventory,
  applyReturnSpeakerToInventory,
  getTotalInventoryCount,
  applyDeleteSpeaker,
  applyMoveSpeaker,
  applyConnectSpeakers,
  getPoweredSpeakerIds,
  computeSystemMetrics,
  groundHeightAt,
  watRoadCenterX,
  beachRoadCenterX,
  sanitizeMixerState,
  getCatalogItem,
  createVuPeakHoldState,
  stepSingleDotPeakIndicator,
  computeSingleDotPeakLedIndex,
  supportsSingleDotPeakAmp,
  getQSoundVuLedPalette,
  computeFir26MeterLevels,
  getSpeakerDefaultBands,
  computeTerrainMeshY,
  WAREHOUSE_BUILD_ZONE,
  WAREHOUSE_FOOTPRINT,
  VEHICLE_WAREHOUSE_LAYOUT,
  BEACH_ICE_RINK_LAYOUT,
  VILLAGE_WINTER_NPC_SPECS,
  getChristmasHolidayState,
  computeIceSkaterPose,
  computeVillageWinterActivityPose,
  computeSnowSweeperRoadPose,
  getNextMusicTrack,
  getPrevMusicTrack,
} from './catalog';
import type { CableConnection, PlacedSpeaker, SpawnedVehicleState } from './types';
import { censorProfanity, maskProfanityText } from './profanityFilter';
import {
  SERVER_MAINTENANCE_DURATION_MS,
  SERVER_RESTART_MINUTE_MARKS,
  SERVER_RESTART_TTS_AUDIO,
  createServerRestartCycle,
  formatCountdownMmSs,
  pickRandomRestartMinutes,
  resolveNextRestartAnnouncement,
  stepServerRestartState,
} from './serverRestart';

test('starting budget is $25,000 and catalog covers all 7 categories + 16 new equipment items + 2 stage lights', () => {
  assert.equal(STARTING_MONEY, 25000);
  const categories = new Set(SPEAKER_CATALOG.map((i) => i.category));
  assert.deepEqual(categories, new Set(['sub', 'mid', 'high', 'full_range', 'amp', 'other', 'decorations', 'blocks']));

  const catalogIds = new Set(SPEAKER_CATALOG.map((i) => i.id));
  const newRequiredIds = [
    'mid_nexon_turbo_horn',
    'mid_tamumi_8inch',
    'amp_wartech_cyber_td',
    'amp_aek_ab1800',
    'amp_proeuro_ma3000',
    'amp_tdk_td26',
    'amp_royal_k3600',
    'amp_nps_pa2000',
    'amp_wartech_3600vz',
    'amp_tafn_q10004',
    'amp_heritage_ha6500',
    'amp_heritage_ha3600',
    'amp_heritage_85k_pro',
    'other_soundvision_su990d',
    'other_microtech_mt777s',
    'other_heritage_h2020',
  ];
  for (const id of newRequiredIds) {
    assert.ok(catalogIds.has(id), `Missing catalog item: ${id}`);
  }
});

test('shop buy -> inventory -> place -> return to inventory flow updates money, counts, and cables cleanly', () => {
  const buy1 = applyBuyToInventory(STARTING_MONEY, {}, 'mid_nexon_turbo_horn');
  assert.equal(buy1.ok, true);
  assert.equal(buy1.inventory['mid_nexon_turbo_horn'], 1);
  assert.equal(getTotalInventoryCount(buy1.inventory), 1);

  const buy2 = applyBuyToInventory(buy1.money, buy1.inventory, 'amp_heritage_85k_pro');
  assert.equal(buy2.ok, true);
  assert.equal(getTotalInventoryCount(buy2.inventory), 2);

  // Insufficient funds guard
  const buyPoor = applyBuyToInventory(100, buy2.inventory, 'amp_heritage_85k_pro');
  assert.equal(buyPoor.ok, false);
  assert.equal(buyPoor.money, 100);

  // Place from inventory decrements count and appends speaker
  const spHorn: PlacedSpeaker = {
    id: 'sp_horn_1',
    catalogId: 'mid_nexon_turbo_horn',
    ownerId: 'local',
    x: 1,
    y: 0,
    z: 2,
    rotY: 0,
  };
  const placeOk = applyPlaceFromInventory(buy2.inventory, [], spHorn);
  assert.equal(placeOk.ok, true);
  assert.equal(placeOk.inventory['mid_nexon_turbo_horn'], undefined);
  assert.equal(getTotalInventoryCount(placeOk.inventory), 1);
  assert.equal(placeOk.speakers.length, 1);

  // Cannot place item not in inventory
  const placeEmpty = applyPlaceFromInventory(placeOk.inventory, placeOk.speakers, {
    ...spHorn,
    id: 'sp_horn_2',
  });
  assert.equal(placeEmpty.ok, false);
  assert.equal(placeEmpty.speakers.length, 1);

  // Returning placed speaker puts it back in inventory and strips attached cables
  const cables: CableConnection[] = [{ id: 'c1', fromId: 'sp_horn_1', toId: 'amp_x', ownerId: 'local' }];
  const returned = applyReturnSpeakerToInventory(placeOk.inventory, placeOk.speakers, cables, 'sp_horn_1');
  assert.equal(returned.returnedCatalogId, 'mid_nexon_turbo_horn');
  assert.equal(returned.speakers.length, 0);
  assert.equal(returned.cables.length, 0);
  assert.equal(returned.inventory['mid_nexon_turbo_horn'], 1);
});

test('buying deducts exact price and guards against duplicate IDs or insufficient funds', () => {
  const sp1: PlacedSpeaker = {
    id: 'sp_1',
    catalogId: 'sub_dx_horn',
    ownerId: 'local',
    x: 0,
    y: 0,
    z: 0,
    rotY: 0,
  };
  const res1 = applyPurchase(STARTING_MONEY, [], sp1);
  assert.equal(res1.ok, true);
  assert.equal(res1.money, STARTING_MONEY - 2400);
  assert.equal(res1.speakers.length, 1);

  // Duplicate ID guard (idempotency)
  const resDup = applyPurchase(res1.money, res1.speakers, sp1);
  assert.equal(resDup.ok, false);
  assert.equal(resDup.speakers.length, 1);

  // Insufficient funds guard
  const resPoor = applyPurchase(500, [], { ...sp1, id: 'sp_2' });
  assert.equal(resPoor.ok, false);
  assert.equal(resPoor.money, 500);
});

test('moving speaker clamps ground Y and updates X/Y/Z/rotY accurately', () => {
  const sp: PlacedSpeaker = {
    id: 'sp_move',
    catalogId: 'sub_wartech_nexon',
    ownerId: 'local',
    x: 2,
    y: 0,
    z: 4,
    rotY: 0,
  };
  const movedUp = applyMoveSpeaker([sp], 'sp_move', { dx: 1.5, dy: 0.96, dz: -1, dRotY: Math.PI / 2 });
  assert.equal(movedUp[0].x, 3.5);
  assert.equal(movedUp[0].y, 0.96);
  assert.equal(movedUp[0].z, 3);
  assert.ok(Math.abs(movedUp[0].rotY - Math.PI / 2) < 1e-6);

  // Moving below ground clamps to terrain height (0 at yard)
  const movedDown = applyMoveSpeaker(movedUp, 'sp_move', { dy: -5 });
  assert.equal(movedDown[0].y, 0);
});

test('connecting amp -> sub -> mid propagates power and calculates wattage', () => {
  const speakers: PlacedSpeaker[] = [
    { id: 'amp1', catalogId: 'amp_wartech_1500', ownerId: 'local', x: -2, y: 0, z: 0, rotY: 0 },
    { id: 'sub1', catalogId: 'sub_ch_gip', ownerId: 'local', x: 0, y: 0, z: 0, rotY: 0 },
    { id: 'mid1', catalogId: 'mid_line_array', ownerId: 'local', x: 0, y: 1.04, z: 0, rotY: 0 },
  ];
  let cables: CableConnection[] = [];

  const c1 = applyConnectSpeakers(speakers, cables, 'amp1', 'sub1', 'local');
  assert.ok(c1.added);
  cables = c1.cables;

  // Duplicate cable prevented
  const cDup = applyConnectSpeakers(speakers, cables, 'sub1', 'amp1', 'local');
  assert.equal(cDup.added, undefined);
  assert.equal(cDup.cables.length, 1);

  const c2 = applyConnectSpeakers(speakers, cables, 'sub1', 'mid1', 'local');
  assert.ok(c2.added);
  cables = c2.cables;

  const powered = getPoweredSpeakerIds(speakers, cables);
  assert.equal(powered.has('amp1'), true);
  assert.equal(powered.has('sub1'), true);
  assert.equal(powered.has('mid1'), true);

  const metrics = computeSystemMetrics(speakers, cables);
  assert.equal(metrics.ampCount, 1);
  assert.equal(metrics.subCount, 1);
  assert.equal(metrics.poweredCount, 2);
  assert.equal(metrics.totalWatts, 2400 + 1000);
});

test('deleting speaker refunds 85% and removes attached cables', () => {
  const speakers: PlacedSpeaker[] = [
    { id: 'amp1', catalogId: 'amp_wartech_1500', ownerId: 'local', x: 0, y: 0, z: 0, rotY: 0 },
    { id: 'sub1', catalogId: 'sub_dx_horn', ownerId: 'local', x: 1, y: 0, z: 0, rotY: 0 },
  ];
  const cables: CableConnection[] = [{ id: 'cab1', fromId: 'amp1', toId: 'sub1', ownerId: 'local' }];

  const res = applyDeleteSpeaker(10000, speakers, cables, 'sub1');
  assert.equal(res.refund, Math.round(2400 * REFUND_RATIO));
  assert.equal(res.money, 10000 + res.refund);
  assert.equal(res.speakers.length, 1);
  assert.equal(res.cables.length, 0);
});

test('terrain height is flat at warehouse yard, graded along curved rural roads, and slopes to distant beach', async () => {
  const { WAT_NA_KHOK_LAYOUT, PUBLIC_PARK_LAYOUT } = await import('./catalog');
  assert.equal(groundHeightAt(0, 0), 0);
  assert.equal(groundHeightAt(6, 10), 0);
  assert.equal(groundHeightAt(PUBLIC_PARK_LAYOUT.spawnX, PUBLIC_PARK_LAYOUT.spawnZ), 0);
  assert.ok(groundHeightAt(0, 235) < -1.0, 'Distant beach shoreline should dip below 0');
  assert.equal(
    groundHeightAt(WAT_NA_KHOK_LAYOUT.gateX, WAT_NA_KHOK_LAYOUT.gateZ),
    WAT_NA_KHOK_LAYOUT.drivewayFloorY,
    'Far Wat Khok Nao archway ground should be level on the concrete driveway',
  );
  // Curved rural roads stay smoothly graded
  assert.ok(Math.abs(groundHeightAt(watRoadCenterX(-100), -100)) < 1.0);
  assert.ok(Math.abs(groundHeightAt(beachRoadCenterX(100), 100)) < 1.0);
});

test('credits swap and categorized MP3 tracks include all 8 newly uploaded tracks', () => {
  assert.equal(CREDITS_TEAM[0].name, 'Nut_ZAa');
  assert.equal(CREDITS_TEAM[1].name, 'nyxx._sound61');
  assert.equal(CREDITS_TEAM[2].name, 'ส.สตางค์ อินเตอร์');

  const ids = new Set(MUSIC_TRACKS.map((t) => t.id));
  const expectedTracks = [
    'macarena_sound_check',
    'sansound',
    'ragatak_90s_battle',
    'chill_bass_vol53',
    'nothing_to_lose',
    'ngan_taeng_khon_jon',
    'kham_won_kon_la',
    'num_noi_la_buat',
    'phet_ruang_nai_salum',
    'khwam_rak_yak_khiao',
    'riang_khwam_rueang_mae',
  ];
  for (const id of expectedTracks) {
    assert.ok(ids.has(id), `Missing uploaded track: ${id}`);
  }
  const categories = new Set(MUSIC_TRACKS.map((t) => t.category));
  assert.deepEqual(
    categories,
    new Set(['custom', 'burmese_sound', 'indo_sound', 'battle_mix', 'dance_edm', 'movie_sound', 'soundcheck', 'lukthung', 'rock_pop', 'synth', 'christmas']),
  );
});

test('mixer and crossover parameters clamp safely within audio DSP bounds', () => {
  const clean = sanitizeMixerState({
    trackId: 'macarena_sound_check',
    isPlaying: true,
    masterVolume: 2.5,
    bassGain: 40,
    midGain: -30,
    trebleGain: 5,
    subCrossoverHz: 10,
    highCrossoverHz: 20000,
    subBoost: true,
  });
  assert.equal(clean.masterVolume, 1);
  assert.equal(clean.bassGain, 12);
  assert.equal(clean.midGain, -12);
  assert.equal(clean.subCrossoverHz, 50);
  assert.equal(clean.highCrossoverHz, 7500);
});

test('camera drag recovers cleanly from pointercancel, stale touches, and mouse release outside window', async () => {
  const {
    createInitialCameraDragState,
    startCameraDrag,
    moveCameraDrag,
    endCameraDrag,
    cancelCameraDrag,
    computeJoystickVector,
  } = await import('./inputHelpers');

  let state = createInitialCameraDragState();
  state = startCameraDrag(state, 1, 'touch', 200, 200, 1000);
  assert.equal(state.active, true);

  const m1 = moveCameraDrag(state, 1, 'touch', 1, 260, 180, 1016);
  assert.equal(m1.dx, 60);
  assert.equal(m1.dy, -20);
  state = m1.next;

  // Browser fires pointercancel mid-drag -> must unlock immediately
  state = cancelCameraDrag(state, 1);
  assert.equal(state.active, false);
  assert.equal(state.pointerId, null);

  // Subsequent drag starts cleanly with new pointerId
  state = startCameraDrag(state, 2, 'touch', 300, 200, 1100);
  assert.equal(state.active, true);
  assert.equal(state.pointerId, 2);

  // Stale drag recovery if browser dropped pointerup/pointercancel for > 3.5s
  state = startCameraDrag(state, 3, 'touch', 320, 210, 6000);
  assert.equal(state.pointerId, 3);

  // Mouse drag auto-releases when pointermove reports buttons === 0
  let mState = startCameraDrag(createInitialCameraDragState(), 10, 'mouse', 100, 100, 1000);
  const released = moveCameraDrag(mState, 10, 'mouse', 0, 150, 120, 1020);
  assert.equal(released.next.active, false);
  assert.equal(released.dx, 0);

  // Ending drag returns distance moved
  const ended = endCameraDrag(state, 3, 350, 250);
  assert.equal(ended.wasActive, true);
  assert.equal(ended.next.active, false);
  assert.equal(ended.movedDist, 50);

  // Virtual joystick vector clamps to radius cleanly
  const joy = computeJoystickVector(200, 100, 100, 100, 44);
  assert.equal(joy.knobX, 44);
  assert.equal(joy.knobY, 0);
  assert.equal(joy.normX, 1);
  assert.equal(joy.normY, 0);
});

test('enlarged warehouse translucent red build zone covers 43.2m x 23.6m bay with raised 0.35m floor', async () => {
  const {
    WAREHOUSE_BUILD_ZONE,
    WAT_NA_KHOK_LAYOUT,
    isPointInWarehouseBuildZone,
    isPointInsideWarehouse,
  } = await import('./catalog');

  // Enlarged red zone spans the 46m x 26m warehouse interior bay (width 43.2m x depth 23.6m x height 6.2m)
  assert.ok(WAREHOUSE_BUILD_ZONE.width >= 43.0);
  assert.ok(WAREHOUSE_BUILD_ZONE.depth >= 23.4);
  assert.ok(WAREHOUSE_BUILD_ZONE.height >= 6.0);
  assert.equal(isPointInWarehouseBuildZone(0, -23.8), true);
  assert.equal(isPointInWarehouseBuildZone(-20.5, -34.5), true);
  assert.equal(isPointInWarehouseBuildZone(20.5, -12.5), true);
  assert.equal(isPointInWarehouseBuildZone(WAREHOUSE_BUILD_ZONE.minX, WAREHOUSE_BUILD_ZONE.maxZ), true);
  assert.equal(isPointInWarehouseBuildZone(WAREHOUSE_BUILD_ZONE.maxX, WAREHOUSE_BUILD_ZONE.minZ), true);

  // Outside zone: front plaza, far side of warehouse, and distant temple
  assert.equal(isPointInWarehouseBuildZone(0, 8.5), false);
  assert.equal(isPointInWarehouseBuildZone(0, 0), false);
  assert.equal(isPointInWarehouseBuildZone(26, -24), false);
  assert.equal(isPointInWarehouseBuildZone(WAT_NA_KHOK_LAYOUT.gateX, WAT_NA_KHOK_LAYOUT.gateZ), false);

  // Inside warehouse concrete slab lifts cleanly to 0.35m floor top
  assert.equal(groundHeightAt(0, -24), WAREHOUSE_BUILD_ZONE.floorY);
  assert.equal(groundHeightAt(-20, -34), WAREHOUSE_BUILD_ZONE.floorY);
  assert.equal(groundHeightAt(0, 0), 0);

  // Warehouse footprint bounds check
  assert.equal(isPointInsideWarehouse(0, -24), true);
  assert.equal(isPointInsideWarehouse(-22, -35), true);
  assert.equal(isPointInsideWarehouse(0, 4), false);
  assert.equal(isPointInsideWarehouse(WAT_NA_KHOK_LAYOUT.complexX, WAT_NA_KHOK_LAYOUT.complexZ), false);
  assert.equal(isPointInsideWarehouse(10, 180), false);
});

test('stock purchase quantities 1-4 and placing speakers both INSIDE the red build zone and anywhere outside work end-to-end', () => {
  // Buy stock quantity 3 of DX-18 Folded Horn ($2,400 x 3 = $7,200)
  const buy3 = applyBuyToInventory(STARTING_MONEY, {}, 'sub_dx_horn', 3);
  assert.equal(buy3.ok, true);
  assert.equal(buy3.quantity, 3);
  assert.equal(buy3.totalPrice, 2400 * 3);
  assert.equal(buy3.money, STARTING_MONEY - 7200);
  assert.equal(buy3.inventory['sub_dx_horn'], 3);

  // Buy stock quantity 4 of Tweeter ($950 x 4 = $3,800)
  const buy4 = applyBuyToInventory(buy3.money, buy3.inventory, 'high_bullet_bar', 4);
  assert.equal(buy4.ok, true);
  assert.equal(buy4.quantity, 4);
  assert.equal(buy4.inventory['high_bullet_bar'], 4);
  assert.equal(getTotalInventoryCount(buy4.inventory), 7);

  // Placing directly INSIDE the translucent red warehouse build zone (0, -16) succeeds cleanly!
  const placeInsideRedZone = applyPlaceFromInventory(buy4.inventory, [], {
    id: 'sp_inside_red_zone',
    catalogId: 'sub_dx_horn',
    ownerId: 'local',
    x: 0,
    y: 0.35,
    z: -16,
    rotY: 0,
  });
  assert.equal(placeInsideRedZone.ok, true);
  assert.equal(placeInsideRedZone.inventory['sub_dx_horn'], 2);
  assert.equal(placeInsideRedZone.speakers.length, 1);

  // Placing outside warehouse at yard (0, 5) and Grand Wat Khok Nao (-124, -195) also succeeds
  const placeYard = applyPlaceFromInventory(placeInsideRedZone.inventory, placeInsideRedZone.speakers, {
    id: 'sp_yard',
    catalogId: 'sub_dx_horn',
    ownerId: 'local',
    x: 0,
    y: 0,
    z: 5,
    rotY: 0,
  });
  assert.equal(placeYard.ok, true);
  assert.equal(placeYard.inventory['sub_dx_horn'], 1);

  const placeTemple = applyPlaceFromInventory(placeYard.inventory, placeYard.speakers, {
    id: 'sp_temple',
    catalogId: 'sub_dx_horn',
    ownerId: 'local',
    x: -124,
    y: 0,
    z: -195,
    rotY: 0,
  });
  assert.equal(placeTemple.ok, true);
  assert.equal(placeTemple.inventory['sub_dx_horn'], undefined);
  assert.equal(placeTemple.speakers.length, 3);
});

test('passive income adds +$20,000 every 15 minutes (900 seconds) and roadside utility poles never sit in the middle of the road', async () => {
  const {
    PASSIVE_INCOME_AMOUNT,
    PASSIVE_INCOME_INTERVAL_SEC,
    stepPassiveIncomeTimer,
    formatCountdownMmSs,
    getWatRoadsidePoleCoords,
  } = await import('./catalog');

  assert.equal(PASSIVE_INCOME_AMOUNT, 20000);
  assert.equal(PASSIVE_INCOME_INTERVAL_SEC, 900);
  assert.equal(formatCountdownMmSs(900), '15:00');
  assert.equal(formatCountdownMmSs(899), '14:59');
  assert.equal(formatCountdownMmSs(65), '01:05');

  // At 899 seconds, no payout yet
  const step899 = stepPassiveIncomeTimer(25000, 0, 899);
  assert.equal(step899.payouts, 0);
  assert.equal(step899.money, 25000);
  assert.equal(step899.nextElapsedSec, 899);

  // Crossing 900 seconds (15 minutes) adds +$20,000
  const step900 = stepPassiveIncomeTimer(step899.money, step899.nextElapsedSec, 1);
  assert.equal(step900.payouts, 1);
  assert.equal(step900.addedMoney, 20000);
  assert.equal(step900.money, 45000);
  assert.equal(step900.nextElapsedSec, 0);

  // Every utility pole along the Wat Khok Nao road must sit >= 5.5m outside the road centerline (road half-width is 3.4m)
  const poles = getWatRoadsidePoleCoords();
  assert.ok(poles.length >= 8);
  for (const [px, pz] of poles) {
    const lateralOffset = Math.abs(px - watRoadCenterX(pz));
    assert.ok(
      lateralOffset >= 5.5,
      `Utility pole at (${px}, ${pz}) is too close to road center (${watRoadCenterX(pz).toFixed(2)})`,
    );
  }
});

test('anti-lag performance optimizer scales down resolution, grass, and shadow frequency under heavy Ultra load and recovers when smooth', async () => {
  const { createOptimizerState, stepPerformanceOptimizer } = await import('./optimizer');
  const ultraSettings = {
    preset: 'ultra' as const,
    resolutionScale: 1.0,
    shadows: true,
    grassDensity: 1.0,
    sunGlare: true,
    antiLagOptimizer: true,
    cameraShakeBlur: true,
  };

  let state = createOptimizerState();
  let lastStep = stepPerformanceOptimizer(state, 16.0, ultraSettings, false);
  state = lastStep.state;
  assert.equal(lastStep.isThrottling, false);

  // Simulate 16 heavy frames (45ms / ~22 FPS) on Max/Ultra graphics
  for (let i = 0; i < 16; i++) {
    lastStep = stepPerformanceOptimizer(state, 45.0, ultraSettings, false);
    state = lastStep.state;
  }
  assert.equal(lastStep.isThrottling, true);
  assert.ok(lastStep.effectiveResolutionScale < 1.0, 'Dynamic resolution scale should step down under heavy load');
  assert.ok(lastStep.effectiveGrassDensity < 1.0, 'Grass density should step down under heavy load');
  assert.ok(state.shadowUpdateInterval >= 2, 'Shadow map updates should throttle to every 2-3 frames');

  // Simulate sustained smooth frames (12ms / ~83 FPS) -> recovers back toward 1.0
  const throttledRes = lastStep.effectiveResolutionScale;
  for (let i = 0; i < 65; i++) {
    lastStep = stepPerformanceOptimizer(state, 12.0, ultraSettings, false);
    state = lastStep.state;
  }
  assert.ok(lastStep.effectiveResolutionScale > throttledRes, 'Resolution scale should recover once frame times stabilize');
});

test('all 7 newly uploaded MP3 tracks are registered in MUSIC_TRACKS with valid local asset paths', () => {
  const byId = new Map(MUSIC_TRACKS.map((t) => [t.id, t]));
  const newSevenIds = [
    'dj_shell_hai_pi_dai_ko',
    'lan_the_sa_thuean',
    'rok_pralat_oi_puat_fan',
    'yam_yak_yodrak',
    'yak_mi_khu_suksan',
    'khon_mai_kap_ruea_tiktok',
    'ska_variety_mocca',
  ];
  for (const id of newSevenIds) {
    const track = byId.get(id);
    assert.ok(track, `Missing new MP3 track: ${id}`);
    assert.equal(track.type, 'file');
    assert.ok(track.url?.startsWith('/assets/aistudio/'), `Invalid URL for ${id}: ${track.url}`);
  }
});

test('save/load system persists slots, auto-loads newest save, sanitizes invalid entries, and handles corrupt JSON', async () => {
  const {
    buildSavePayload,
    writeSaveSlot,
    readSaveSlot,
    deleteSaveSlot,
    listSaveSlotSummaries,
    pickLatestSaveForAutoLoad,
    SAVE_STORAGE_PREFIX,
  } = await import('./saveSystem');

  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };

  const fallbackMixer = {
    trackId: 'macarena_sound_check',
    isPlaying: false,
    masterVolume: 0.85,
    bassGain: 4.5,
    midGain: 0,
    trebleGain: 2.0,
    subCrossoverHz: 110,
    highCrossoverHz: 3400,
    subBoost: true,
  };
  const fallbackSettings = {
    graphics: {
      preset: 'high' as const,
      resolutionScale: 1,
      shadows: true,
      grassDensity: 0.85,
      sunGlare: true,
      antiLagOptimizer: true,
      cameraShakeBlur: true,
    },
    audio: { masterVolume: 0.85, bgmVolume: 0.34, rigVolume: 0.9, voiceVolume: 0.9, muted: false },
    controls: {
      mouseSensitivity: 1,
      invertY: false,
      keyForward: 'KeyW',
      keyBackward: 'KeyS',
      keyLeft: 'KeyA',
      keyRight: 'KeyD',
      keyJump: 'Space',
      keySprint: 'ShiftLeft',
      keyVoice: 'KeyV',
    },
  };

  const payload1 = buildSavePayload({
    slotId: 'slot_1',
    money: 18500,
    inventory: { sub_dx_horn: 2, invalid_item_xyz: 5 },
    speakers: [
      { id: 's1', catalogId: 'amp_wartech_1500', ownerId: 'local', x: 1.5, y: 0, z: -2.0, rotY: 0.5 },
      { id: 's2', catalogId: 'sub_dx_horn', ownerId: 'local', x: 3.0, y: -5.0, z: -2.0, rotY: 0 },
    ],
    cables: [
      { id: 'c1', fromId: 's1', toId: 's2', ownerId: 'local' },
      { id: 'c_orphan', fromId: 's1', toId: 'missing_speaker', ownerId: 'local' },
    ],
    mixer: { ...fallbackMixer, trackId: 'sansound', isPlaying: true, bassGain: 8 },
    weatherMode: 'sunset',
    settings: fallbackSettings,
    playerTransform: { x: 2, y: 0.35, z: -15, rotY: 3.14 },
    now: 1_700_000_000_000,
  });

  assert.equal(writeSaveSlot('slot_1', payload1, mockStorage), true);

  const loaded1 = readSaveSlot('slot_1', fallbackMixer, fallbackSettings, mockStorage);
  assert.ok(loaded1);
  assert.equal(loaded1.money, 18500);
  assert.equal(loaded1.inventory['sub_dx_horn'], 2);
  assert.equal(loaded1.inventory['invalid_item_xyz'], undefined);
  assert.equal(loaded1.speakers.length, 2);
  assert.ok(loaded1.speakers[1].y >= 0, 'Saved speaker Y below ground should clamp safely');
  assert.equal(loaded1.cables.length, 1, 'Orphaned cable should be pruned');
  assert.equal(loaded1.mixer.trackId, 'sansound');
  assert.equal(loaded1.mixer.isPlaying, false, 'Loaded save should not auto-blast music unexpectedly');
  assert.equal(loaded1.weatherMode, 'sunset');
  assert.equal(loaded1.playerTransform.z, -15);
  assert.equal(loaded1.settings.graphics.antiLagOptimizer, true);
  assert.equal(loaded1.settings.graphics.cameraShakeBlur, true);

  const autoPayload = buildSavePayload({
    slotId: 'auto',
    money: 15000,
    inventory: { mid_nexon_turbo_horn: 1 },
    speakers: [{ id: 's9', catalogId: 'sub_ch_gip', ownerId: 'local', x: 0, y: 0, z: 5, rotY: 0 }],
    cables: [],
    mixer: fallbackMixer,
    weatherMode: 'night',
    settings: fallbackSettings,
    playerTransform: { x: 0, y: 0.35, z: -14, rotY: Math.PI },
    now: 1_700_000_050_000,
  });
  writeSaveSlot('auto', autoPayload, mockStorage);

  const best = pickLatestSaveForAutoLoad(fallbackMixer, fallbackSettings, mockStorage);
  assert.ok(best);
  assert.equal(best.slotId, 'auto');
  assert.equal(best.money, 15000);
  assert.equal(best.weatherMode, 'night');

  mockStorage.setItem(`${SAVE_STORAGE_PREFIX}slot_2`, '{broken_json');
  assert.equal(readSaveSlot('slot_2', fallbackMixer, fallbackSettings, mockStorage), null);

  const summaries = listSaveSlotSummaries(fallbackMixer, fallbackSettings, mockStorage);
  assert.equal(summaries.slot_1?.money, 18500);
  assert.equal(summaries.auto?.speakerCount, 1);
  assert.equal(summaries.slot_2, null);

  deleteSaveSlot('auto', mockStorage);
  const nextBest = pickLatestSaveForAutoLoad(fallbackMixer, fallbackSettings, mockStorage);
  assert.equal(nextBest?.slotId, 'slot_1');
});

test('Huge Wat Na Khok relocated far beyond Canal Bridge 1 & Canal Bridge 2 (z = -395) sits beside the road and never overlaps road or canals', async () => {
  const {
    WAT_NA_KHOK_LAYOUT,
    CANAL_BRIDGE_LAYOUT,
    CANAL_RIVER_LAYOUT,
    CANAL2_BRIDGE_LAYOUT,
    CANAL2_RIVER_LAYOUT,
    bridgeDeckHeightAt,
    bridge2DeckHeightAt,
    canalCenterZ,
    canal2CenterZ,
    isPointInsideWatNaKhokCompound,
    isPointOnCanalBridge,
    isPointOnCanal2Bridge,
  } = await import('./catalog');

  const roadHalfWidth = 3.4;
  // Verify along the entire extended road z = 15..-470 that no point on the asphalt roadway enters the temple compound
  for (let z = 15; z >= -470; z -= 2) {
    const roadCenter = watRoadCenterX(z);
    const roadWestEdge = roadCenter - roadHalfWidth;
    assert.equal(
      isPointInsideWatNaKhokCompound(roadCenter, z),
      false,
      `Road center (${roadCenter.toFixed(2)}, ${z}) overlaps Wat Na Khok compound`,
    );
    assert.equal(
      isPointInsideWatNaKhokCompound(roadWestEdge, z),
      false,
      `Road west edge (${roadWestEdge.toFixed(2)}, ${z}) overlaps Wat Na Khok compound`,
    );
  }

  // Canal 1 riverbed & Bridge 1
  assert.ok(groundHeightAt(0, canalCenterZ(0)) < -1.5, 'River canal 1 bed away from bridge should carve deeply below water surface');
  assert.equal(isPointOnCanalBridge(CANAL_BRIDGE_LAYOUT.centerX, -205), true);
  assert.equal(bridgeDeckHeightAt(-205), CANAL_BRIDGE_LAYOUT.deckY);
  assert.equal(groundHeightAt(CANAL_BRIDGE_LAYOUT.centerX, -205), CANAL_BRIDGE_LAYOUT.deckY);
  assert.ok(CANAL_RIVER_LAYOUT.waterSurfaceY < CANAL_BRIDGE_LAYOUT.deckY);

  // Canal 2 riverbed & Bridge 2 leading into the huge Wat Khok Nao fairgrounds
  assert.ok(groundHeightAt(0, canal2CenterZ(0)) < -1.5, 'River canal 2 bed away from bridge should carve deeply below water surface');
  assert.equal(isPointOnCanal2Bridge(CANAL2_BRIDGE_LAYOUT.centerX, -302), true);
  assert.equal(bridge2DeckHeightAt(-302), CANAL2_BRIDGE_LAYOUT.deckY);
  assert.equal(groundHeightAt(CANAL2_BRIDGE_LAYOUT.centerX, -302), CANAL2_BRIDGE_LAYOUT.deckY);
  assert.ok(CANAL2_RIVER_LAYOUT.waterSurfaceY < CANAL2_BRIDGE_LAYOUT.deckY);

  // Huge relocated Wat Khok Nao (116m x 124m) sits far beyond Canal Bridge 2 (z = -395) and strictly West of the road
  assert.ok(WAT_NA_KHOK_LAYOUT.entranceZ < CANAL2_BRIDGE_LAYOUT.rampNorthZ - 60);
  const roadAtEntrance = watRoadCenterX(WAT_NA_KHOK_LAYOUT.gateZ);
  assert.ok(
    WAT_NA_KHOK_LAYOUT.gateX < roadAtEntrance - 10,
    `Wat Na Khok Gate (${WAT_NA_KHOK_LAYOUT.gateX}) must sit beside the road (${roadAtEntrance.toFixed(2)})`,
  );
  assert.ok(
    WAT_NA_KHOK_LAYOUT.maxX < roadAtEntrance - 25,
    `Wat Na Khok temple wall (${WAT_NA_KHOK_LAYOUT.maxX}) must sit west of the gate and road`,
  );
  assert.ok(WAT_NA_KHOK_LAYOUT.maxX - WAT_NA_KHOK_LAYOUT.minX >= 110, 'Temple compound width should be >= 110m');
  assert.ok(WAT_NA_KHOK_LAYOUT.maxZ - WAT_NA_KHOK_LAYOUT.minZ >= 120, 'Temple compound depth should be >= 120m');
  assert.equal(groundHeightAt(WAT_NA_KHOK_LAYOUT.complexX, WAT_NA_KHOK_LAYOUT.complexZ), WAT_NA_KHOK_LAYOUT.courtyardFloorY);
  assert.equal(groundHeightAt(WAT_NA_KHOK_LAYOUT.gateX, WAT_NA_KHOK_LAYOUT.gateZ), WAT_NA_KHOK_LAYOUT.drivewayFloorY);
  assert.equal(groundHeightAt(WAT_NA_KHOK_LAYOUT.demoPlazaX, WAT_NA_KHOK_LAYOUT.demoPlazaZ), WAT_NA_KHOK_LAYOUT.courtyardFloorY);
  assert.equal(groundHeightAt(WAT_NA_KHOK_LAYOUT.salaX, WAT_NA_KHOK_LAYOUT.salaZ), WAT_NA_KHOK_LAYOUT.courtyardFloorY);
});

test('music playback is blocked when 0 speakers exist, directional audio varies from behind < side < front, and camera beat shake toggles cleanly', async () => {
  const {
    canPlayMusicWithSpeakers,
    computeDirectionalSpeakerAudio,
    computeCameraBeatEffect,
  } = await import('./catalog');

  // 1. When no speakers exist, music cannot be played
  const noSpeakersCheck = canPlayMusicWithSpeakers([]);
  assert.equal(noSpeakersCheck.ok, false);
  assert.ok(noSpeakersCheck.reason?.includes('ยังไม่มีลำโพง'));

  const noSpAudio = computeDirectionalSpeakerAudio({ x: 0, z: 4 }, []);
  assert.equal(noSpAudio.hasSpeakers, false);
  assert.equal(noSpAudio.gain, 0);
  assert.equal(noSpAudio.zone, 'none');

  // 2. Place a speaker at (0, 0, 0) with rotY = 0 (front grille faces +Z)
  const sp: PlacedSpeaker = {
    id: 'sp_dir_1',
    catalogId: 'sub_dx_horn',
    ownerId: 'local',
    x: 0,
    y: 0,
    z: 0,
    rotY: 0,
  };
  const withSpeakerCheck = canPlayMusicWithSpeakers([sp]);
  assert.equal(withSpeakerCheck.ok, true);

  // Behind the cabinet (0, -4) -> quiet & muffled
  const behind = computeDirectionalSpeakerAudio({ x: 0, z: -4 }, [sp]);
  // Left / Right of the cabinet (-4, 0) and (4, 0) -> clearer & louder than behind
  const leftSide = computeDirectionalSpeakerAudio({ x: -4, z: 0 }, [sp]);
  const rightSide = computeDirectionalSpeakerAudio({ x: 4, z: 0 }, [sp]);
  // Directly in front of the cabinet (0, 4) -> full volume & crisp clarity
  const front = computeDirectionalSpeakerAudio({ x: 0, z: 4 }, [sp]);

  assert.equal(behind.zone, 'behind');
  assert.equal(leftSide.zone, 'side');
  assert.equal(rightSide.zone, 'side');
  assert.equal(front.zone, 'front');

  assert.ok(behind.gain < leftSide.gain, `Behind gain (${behind.gain}) should be quieter than left side (${leftSide.gain})`);
  assert.equal(leftSide.gain, rightSide.gain);
  assert.ok(leftSide.gain < front.gain, `Side gain (${leftSide.gain}) should be lower than front (${front.gain})`);
  assert.equal(front.gain, 1.0);

  assert.ok(behind.lowpassHz < leftSide.lowpassHz, 'Behind cabinet should muffle highs more than side');
  assert.ok(leftSide.lowpassHz < front.lowpassHz, 'Side of cabinet should have lower lowpass cutoff than directly in front');

  // 3. Camera Bass Shake & Beat Blur responds to beat when enabled and zeroes out when disabled
  const meter = { sub: 0.85, mid: 0.6, high: 0.5, peak: 0.85 };
  const shakeOn = computeCameraBeatEffect(meter, front.gain, true, true, 1.25);
  assert.ok(shakeOn.blurPx > 0.5, 'Beat blur should be active when playing and enabled');
  assert.ok(Math.abs(shakeOn.fovDelta) > 0.2, 'FOV bass punch should be active when playing and enabled');
  assert.ok(shakeOn.scalePunch > 1.002, 'Scale punch should be active when playing and enabled');

  const shakeOff = computeCameraBeatEffect(meter, front.gain, true, false, 1.25);
  assert.equal(shakeOff.offsetX, 0);
  assert.equal(shakeOff.offsetY, 0);
  assert.equal(shakeOff.fovDelta, 0);
  assert.equal(shakeOff.blurPx, 0);
  assert.equal(shakeOff.scalePunch, 1);
});

test('all 12 newly uploaded MP3 tracks are registered in MUSIC_TRACKS and Public Park distant spawn sits >= 100m from warehouse', async () => {
  const { PUBLIC_PARK_LAYOUT, isPointInsidePublicPark } = await import('./catalog');
  const byId = new Map(MUSIC_TRACKS.map((t) => [t.id, t]));
  const newTwelveIds = [
    'plop_jai_nak_yui',
    'dj_trap_dont_let_me_down',
    'dj_min_thu_sound_chot',
    'thahan_akat_khat_rak_mix',
    'ao_nae_yodrak_mix',
    'sound_demo_most_wanted',
    'technic_sound_yodrak',
    'sound_90s_rare',
    'mrsun_drum_test_2024',
    'hislerim_mid_bass_kung_mix',
    'stay_with_me_track',
    'wartech_show_sound',
  ];
  for (const id of newTwelveIds) {
    const track = byId.get(id);
    assert.ok(track, `Missing newly uploaded MP3 track: ${id}`);
    assert.equal(track.type, 'file');
    assert.ok(track.url?.startsWith('/assets/aistudio/'), `Invalid asset URL for ${id}: ${track.url}`);
  }

  // Public Park spawn is far (>= 100m) from the warehouse center (0, -24) and sits on flat level ground
  const distFromWarehouse = Math.hypot(PUBLIC_PARK_LAYOUT.spawnX - 0, PUBLIC_PARK_LAYOUT.spawnZ - -24);
  assert.ok(distFromWarehouse >= 100, `Public Park spawn (${distFromWarehouse.toFixed(1)}m) must be >= 100m away from warehouse`);
  assert.equal(isPointInsidePublicPark(PUBLIC_PARK_LAYOUT.spawnX, PUBLIC_PARK_LAYOUT.spawnZ), true);
  assert.equal(groundHeightAt(PUBLIC_PARK_LAYOUT.spawnX, PUBLIC_PARK_LAYOUT.spawnZ), 0);
});

test('newly uploaded audio tracks jeng sound 153 and movie sound 002 are registered in MUSIC_TRACKS', () => {
  const byId = new Map(MUSIC_TRACKS.map((t) => [t.id, t]));
  const latestIds = ['jeng_sound_153_original_sound', 'movie_sound_002_bass_heavy'];
  for (const id of latestIds) {
    const track = byId.get(id);
    assert.ok(track, `Missing latest audio track: ${id}`);
    assert.equal(track.type, 'file');
    assert.ok(track.url?.startsWith('/assets/aistudio/'));
  }
});

test('kick-drum onset detector triggers on sharp kick transients, decays cleanly on sustained bass, and drives camera beat shake', async () => {
  const {
    createKickDetectorState,
    stepKickDetector,
    computeCameraBeatEffect,
  } = await import('./catalog');

  let kd = createKickDetectorState();
  // Quiet baseline
  for (let i = 0; i < 6; i++) {
    const res = stepKickDetector(kd, 0.08, i * 16, 0.016);
    kd = res.state;
    assert.equal(res.kickHit, false);
  }

  // Sharp kick drum hit -> kickHit = true and envelope jumps high
  const hit = stepKickDetector(kd, 0.78, 120, 0.016);
  kd = hit.state;
  assert.equal(hit.kickHit, true);
  assert.ok(hit.kick >= 0.75, `Kick envelope (${hit.kick}) should surge on drum transient`);

  const beatAtHit = computeCameraBeatEffect(
    { sub: 0.78, mid: 0.3, high: 0.2, peak: 0.8, kick: hit.kick, kickHit: hit.kickHit },
    1.0,
    true,
    true,
    0.5,
  );
  assert.ok(beatAtHit.blurPx > 0.8, 'Kick onset should drive visible beat blur');
  assert.ok(Math.abs(beatAtHit.fovDelta) > 0.5, 'Kick onset should punch camera FOV');

  // Sustained constant sub drone adapts baseline and decays kick envelope without false retriggers
  for (let i = 1; i <= 35; i++) {
    const sustain = stepKickDetector(kd, 0.42, 120 + i * 20, 0.02);
    kd = sustain.state;
  }
  assert.ok(kd.envelope < 0.15, `Sustained flat drone should decay kick envelope smoothly (got ${kd.envelope})`);
});

test('canal bridge and road are strictly collinear and level at both ramp approaches, and Free Cam 6-DOF flight/rotation/zoom works end-to-end', async () => {
  const {
    CANAL_BRIDGE_LAYOUT,
    FREE_CAM_FOV_MAX,
    FREE_CAM_FOV_MIN,
    bridgeDeckHeightAt,
    clampFreeCamFov,
    createFreeCamState,
    stepFreeCamMovement,
  } = await import('./catalog');

  // 1. Wat Khok Nao road must be 100% collinear (x = -116) across the entire bridge AND 16m straight approach tangents (z = -156..-254)
  for (let z = -156; z >= -254; z -= 1) {
    assert.equal(
      watRoadCenterX(z),
      CANAL_BRIDGE_LAYOUT.centerX,
      `Road center at z=${z} (${watRoadCenterX(z)}) must align exactly with bridge center (${CANAL_BRIDGE_LAYOUT.centerX})`,
    );
  }

  // 2. Approach roadbed immediately south of South Ramp (z = -172..-156) and north of North Ramp (z = -254..-238) must sit at exact y = 0 with zero vertical step
  assert.equal(bridgeDeckHeightAt(CANAL_BRIDGE_LAYOUT.rampSouthZ), 0);
  assert.equal(bridgeDeckHeightAt(CANAL_BRIDGE_LAYOUT.rampNorthZ), 0);
  for (const z of [-158, -164, -170, -171, -172, -238, -239, -244, -252]) {
    const cx = watRoadCenterX(z);
    for (const dx of [-3.2, 0, 3.2]) {
      const y = groundHeightAt(cx + dx, z);
      assert.ok(
        Math.abs(y) < 1e-6,
        `Roadbed at (${(cx + dx).toFixed(1)}, ${z}) must be flush at y=0 (got ${y})`,
      );
    }
  }

  // 3. Free Cam 6-DOF flight (forward, backward, left, right, up, down), yaw/pitch rotation, and zoom in/out
  const start = createFreeCamState({ x: 0, y: 5, z: 0 }, 0, 0);

  // Move forward (-Z when yaw=0, pitch=0 looking North)
  const movedFwd = stepFreeCamMovement(start, { forward: 1 }, 0.1);
  assert.ok(movedFwd.z < start.z - 1.5, `Expected forward movement to advance -Z (got ${movedFwd.z})`);

  // Move backward (+Z)
  const movedBack = stepFreeCamMovement(start, { forward: -1 }, 0.1);
  assert.ok(movedBack.z > start.z + 1.5, `Expected backward movement to retreat +Z (got ${movedBack.z})`);

  // Strafe right (+X when yaw=0 looking toward -Z) and left (-X)
  const movedRight = stepFreeCamMovement(start, { right: 1 }, 0.1);
  const movedLeft = stepFreeCamMovement(start, { right: -1 }, 0.1);
  assert.ok(movedRight.x > start.x + 1.5, `Expected right strafe to move +X (got ${movedRight.x})`);
  assert.ok(movedLeft.x < start.x - 1.5, `Expected left strafe to move -X (got ${movedLeft.x})`);

  // Fly up (+Y) and down (-Y, clamped above terrain floor)
  const movedUp = stepFreeCamMovement(start, { up: 1 }, 0.1);
  const movedDown = stepFreeCamMovement(start, { up: -1 }, 0.1);
  assert.ok(movedUp.y > start.y + 1.5, `Expected upward flight to increase Y (got ${movedUp.y})`);
  assert.ok(movedDown.y < start.y - 1.5, `Expected downward flight to decrease Y (got ${movedDown.y})`);

  // Rotate yaw & pitch and zoom FOV in/out
  const rotatedAndZoomed = stepFreeCamMovement(
    start,
    { yawDelta: 0.5, pitchDelta: 0.35, fovDelta: -10 },
    0.5,
  );
  assert.ok(rotatedAndZoomed.yaw !== start.yaw, 'Yaw should rotate when yawDelta is non-zero');
  assert.ok(rotatedAndZoomed.pitch > start.pitch, 'Pitch should update when pitchDelta > 0');
  assert.ok(rotatedAndZoomed.fov < start.fov, 'Zoom in (fovDelta < 0) should decrease FOV');
  assert.equal(clampFreeCamFov(5), FREE_CAM_FOV_MIN);
  assert.equal(clampFreeCamFov(140), FREE_CAM_FOV_MAX);
});

test('character locomotion poses smoothly transition across idle, walk, run, jump, and fall with articulated elbows and knees', async () => {
  const { computeCharacterLocomotionPose } = await import('./characterModel');

  const idlePose = computeCharacterLocomotionPose({
    walkPhase: 0.5,
    speed: 0,
    isGrounded: true,
    verticalVelocity: 0,
    elapsed: 1.2,
    landingCompression: 0,
  });
  assert.equal(idlePose.state, 'idle');

  const walkPose = computeCharacterLocomotionPose({
    walkPhase: Math.PI / 2,
    speed: 3.2,
    isGrounded: true,
    verticalVelocity: 0,
    elapsed: 1.5,
    landingCompression: 0,
  });
  assert.equal(walkPose.state, 'walk');

  const runPose = computeCharacterLocomotionPose({
    walkPhase: Math.PI / 2,
    speed: 8.6,
    isGrounded: true,
    verticalVelocity: 0,
    elapsed: 1.5,
    landingCompression: 0,
  });
  assert.equal(runPose.state, 'run');
  assert.ok(
    Math.abs(runPose.leftLegX) > Math.abs(walkPose.leftLegX),
    'Run stride amplitude should exceed walk stride amplitude',
  );
  assert.ok(
    runPose.torsoPitchX > walkPose.torsoPitchX,
    'Running posture should lean further forward than walking posture',
  );
  assert.ok(
    runPose.leftForearmX < -0.5,
    'Running should bend elbow/forearm naturally',
  );

  const jumpPose = computeCharacterLocomotionPose({
    walkPhase: 1.0,
    speed: 4.5,
    isGrounded: false,
    verticalVelocity: 6.2,
    elapsed: 2.0,
    landingCompression: 0,
  });
  assert.equal(jumpPose.state, 'jump');
  assert.ok(jumpPose.leftShinX > 0.4, 'Jump ascent should tuck knees');

  const fallPose = computeCharacterLocomotionPose({
    walkPhase: 1.4,
    speed: 4.0,
    isGrounded: false,
    verticalVelocity: -5.4,
    elapsed: 2.4,
    landingCompression: 0,
  });
  assert.equal(fallPose.state, 'fall');
  assert.notEqual(
    fallPose.leftArmX,
    jumpPose.leftArmX,
    'Falling descent pose should differ from upward jump launch pose',
  );
  assert.ok(
    fallPose.leftArmZ > jumpPose.leftArmZ,
    'Falling descent pose spreads arms wider for airborne balance',
  );
});

test('power amplifier VU LEDs synchronize directly with kick-drum hits and decay cleanly between beats', async () => {
  const { computeAmpKickLedIntensities } = await import('./catalog');

  // Standby when music is silent
  const silent = computeAmpKickLedIntensities(
    { sub: 0, mid: 0, high: 0, peak: 0, kick: 0, kickHit: false },
    5,
    true,
  );
  assert.equal(silent.length, 5);
  assert.ok(silent[0] > 0.5, 'First green power indicator LED stays softly lit when amp is active');
  assert.ok(silent[4] < 0.2, 'Clip/red LED stays off when no kick drum is hitting');

  // Between kicks (moderate mid/high, low kick envelope) -> top red clip LED stays dark
  const betweenKicks = computeAmpKickLedIntensities(
    { sub: 0.16, mid: 0.35, high: 0.3, peak: 0.32, kick: 0.08, kickHit: false },
    5,
    true,
  );
  assert.ok(betweenKicks[1] > silent[1], 'Low-level LED responds to groove');
  assert.ok(betweenKicks[4] < 0.25, 'Top clip LED must not stay lit between kick hits');

  // Heavy kick drum transient (kickHit = true, kick = 0.92) -> all 5 LED stages slam bright in sync with the kick
  const onKickHit = computeAmpKickLedIntensities(
    { sub: 0.88, mid: 0.4, high: 0.25, peak: 0.9, kick: 0.92, kickHit: true },
    5,
    true,
  );
  for (let i = 0; i < 5; i++) {
    assert.ok(
      onKickHit[i] > 2.2,
      `LED stage ${i} (${onKickHit[i]}) must flash brightly on kick-drum transient`,
    );
  }
  assert.ok(onKickHit[4] > betweenKicks[4] * 10, 'Top red LED must slam on kick drum transient');
});

test('Character Inventory Slots 1-4 save completed speaker rigs or purchased orders, persist in save data, and deploy anywhere across the map', async () => {
  const {
    PUBLIC_PARK_LAYOUT,
    WAREHOUSE_BUILD_ZONE,
    buildCharacterSlotFromCatalogPurchase,
    createEmptyCharacterSlots,
    deployCharacterSlotAtPosition,
    saveRigToCharacterSlot,
  } = await import('./catalog');
  const { buildSavePayload, parseSavePayload } = await import('./saveSystem');

  let slots = createEmptyCharacterSlots();
  assert.equal(slots[1], null);
  assert.equal(slots[2], null);
  assert.equal(slots[3], null);
  assert.equal(slots[4], null);

  // 1. Player builds a 3-cabinet speaker stack + Speakon cable inside the warehouse red build zone
  const builtSpeakers = [
    {
      id: 'sp_sub_1',
      catalogId: 'sub_dx_horn',
      ownerId: 'local',
      x: -2.0,
      y: WAREHOUSE_BUILD_ZONE.floorY,
      z: -24.0,
      rotY: 0,
    },
    {
      id: 'sp_mid_1',
      catalogId: 'mid_nexon_turbo_horn',
      ownerId: 'local',
      x: 0.0,
      y: WAREHOUSE_BUILD_ZONE.floorY,
      z: -24.0,
      rotY: 0,
    },
    {
      id: 'sp_amp_1',
      catalogId: 'amp_wartech_1500',
      ownerId: 'local',
      x: 2.0,
      y: WAREHOUSE_BUILD_ZONE.floorY,
      z: -24.0,
      rotY: 0,
    },
  ];
  const builtCables = [
    {
      id: 'cab_1',
      fromId: 'sp_amp_1',
      toId: 'sp_sub_1',
      ownerId: 'local',
    },
  ];

  // Save completed rig into Character Inventory Slot 1 (and pack from build zone)
  const savedRes = saveRigToCharacterSlot(slots, 1, builtSpeakers, builtCables, {
    packFromBuildZone: true,
    customTitle: 'เซ็ตเทอร์โบชุดใหญ่ ช่อง 1',
  });
  assert.equal(savedRes.ok, true);
  assert.ok(savedRes.saved);
  assert.equal(savedRes.saved.slot, 1);
  assert.equal(savedRes.saved.nodes.length, 3);
  assert.equal(savedRes.saved.cables.length, 1);
  assert.ok(savedRes.saved.totalWatts >= 2000);
  assert.equal(savedRes.speakers.length, 0, 'Packing into slot clears the packed rig from the warehouse floor');
  slots = savedRes.slots;

  // 2. Also populate Character Inventory Slot 2 directly from a shop stock purchase (x4 order)
  const slot2Purchase = buildCharacterSlotFromCatalogPurchase(2, 'sub_dx_horn', 4);
  assert.ok(slot2Purchase);
  assert.equal(slot2Purchase.slot, 2);
  assert.equal(slot2Purchase.nodes.length, 4);
  slots = { ...slots, 2: slot2Purchase };

  // 3. Deploy Character Inventory Slot 1 at the distant Public Park (x = 128, z = 125)
  const deployedPark = deployCharacterSlotAtPosition(
    slots[1],
    { x: PUBLIC_PARK_LAYOUT.spawnX, y: 0, z: PUBLIC_PARK_LAYOUT.spawnZ - 4, rotY: Math.PI / 2 },
    [],
    [],
    'local',
  );
  assert.equal(deployedPark.ok, true);
  assert.equal(deployedPark.addedSpeakers.length, 3);
  assert.equal(deployedPark.addedCables.length, 1);
  assert.equal(deployedPark.speakers.length, 3);

  // 4. Verify saveSystem round-trips Character Inventory Slots 1-4 accurately
  const defaultMixer = {
    trackId: 'macarena_sound_check',
    isPlaying: false,
    masterVolume: 0.85,
    bassGain: 4.5,
    midGain: 0,
    trebleGain: 2.0,
    subCrossoverHz: 110,
    highCrossoverHz: 3400,
    subBoost: true,
  };
  const defaultSettings = {
    graphics: {
      preset: 'high' as const,
      resolutionScale: 1,
      shadows: true,
      grassDensity: 0.85,
      sunGlare: true,
      antiLagOptimizer: true,
      cameraShakeBlur: true,
    },
    audio: {
      masterVolume: 0.85,
      bgmVolume: 0.34,
      rigVolume: 0.9,
      voiceVolume: 0.9,
      muted: false,
    },
    controls: {
      mouseSensitivity: 1,
      invertY: false,
      keyForward: 'KeyW',
      keyBackward: 'KeyS',
      keyLeft: 'KeyA',
      keyRight: 'KeyD',
      keyJump: 'Space',
      keySprint: 'ShiftLeft',
      keyVoice: 'KeyV',
    },
  };

  const payload = buildSavePayload({
    slotId: 'slot_1',
    money: 45000,
    inventory: { sub_dx_horn: 4 },
    characterSlots: slots,
    speakers: deployedPark.speakers,
    cables: deployedPark.cables,
    mixer: defaultMixer,
    weatherMode: 'auto',
    settings: defaultSettings,
    playerTransform: { x: 128, y: 0, z: 125, rotY: 3.14 },
  });
  const parsed = parseSavePayload(JSON.stringify(payload), 'slot_1', defaultMixer, defaultSettings);
  assert.ok(parsed);
  assert.ok(parsed.characterSlots);
  assert.equal(parsed.characterSlots[1]?.nodes.length, 3);
  assert.equal(parsed.characterSlots[2]?.nodes.length, 4);
  assert.equal(parsed.characterSlots[3], null);
  assert.equal(parsed.characterSlots[4], null);
});

test('viewport classifier scales down UI strictly for mobile phones while keeping tablets and PCs normal full size', async () => {
  const { classifyViewportDevice } = await import('./inputHelpers');

  // Smartphone landscape screens -> compact mobile UI (< 1.0 scale) with touch controls
  for (const [w, h] of [
    [667, 375],
    [844, 390],
    [932, 430],
    [390, 844],
  ]) {
    const p = classifyViewportDevice(w, h, true);
    assert.equal(p.deviceMode, 'mobile', `Expected mobile for ${w}x${h}`);
    assert.equal(p.isCompactMobile, true);
    assert.equal(p.showTouchControls, true);
    assert.ok(p.uiScale < 1, `Expected scaled-down UI for phone ${w}x${h}`);
  }

  // Tablets (e.g., iPad 1024x768, 1180x820, 1280x800) -> normal full-size UI (uiScale = 1) + touch controls
  for (const [w, h] of [
    [1024, 768],
    [1180, 820],
    [1280, 800],
  ]) {
    const t = classifyViewportDevice(w, h, true);
    assert.equal(t.deviceMode, 'tablet', `Expected tablet for ${w}x${h}`);
    assert.equal(t.isCompactMobile, false);
    assert.equal(t.showTouchControls, true);
    assert.equal(t.uiScale, 1);
  }

  // Desktop / PC screens -> normal full-size UI (uiScale = 1) without mobile touch joysticks
  for (const [w, h, touch] of [
    [1280, 720, false],
    [1440, 900, false],
    [1920, 1080, true],
  ] as const) {
    const d = classifyViewportDevice(w, h, touch);
    assert.equal(d.deviceMode, 'desktop', `Expected desktop for ${w}x${h}`);
    assert.equal(d.isCompactMobile, false);
    assert.equal(d.showTouchControls, false);
    assert.equal(d.uiScale, 1);
  }
});

test('Decorations stage lights (LED Par & Moving Beam) support Stock/Slot placement, animate pan/tilt & colors, and stay distinct from audio speakers', async () => {
  const {
    WAT_NA_KHOK_LAYOUT,
    buildCharacterSlotFromCatalogPurchase,
    canPlayMusicWithSpeakers,
    computeDecorationLightState,
    deployCharacterSlotAtPosition,
    getCatalogItem,
  } = await import('./catalog');

  const par = getCatalogItem('deco_led_par_stage');
  const beam = getCatalogItem('deco_moving_beam');
  assert.ok(par);
  assert.ok(beam);
  assert.equal(par.category, 'decorations');
  assert.equal(beam.category, 'decorations');
  assert.equal(par.referenceImage, '/assets/aistudio/th-11134207-81ztc-mr1g3nzosidd5a_4e43cf09.jpeg');
  assert.equal(beam.referenceImage, '/assets/aistudio/images__23__edb4aff4.jpeg');

  // Buy stock x4 and save into Character Slot 3 -> deploy at Wat Khok Nao Audio Demo Plaza
  const buyPar = applyBuyToInventory(STARTING_MONEY, {}, 'deco_led_par_stage', 2);
  const buyBeam = applyBuyToInventory(buyPar.money, buyPar.inventory, 'deco_moving_beam', 2);
  assert.equal(buyBeam.ok, true);

  const slot3 = buildCharacterSlotFromCatalogPurchase(3, 'deco_moving_beam', 2);
  assert.ok(slot3);
  const deployed = deployCharacterSlotAtPosition(
    slot3,
    { x: WAT_NA_KHOK_LAYOUT.demoPlazaX, y: 0, z: WAT_NA_KHOK_LAYOUT.demoPlazaZ, rotY: 0 },
    [],
    [],
    'local',
  );
  assert.equal(deployed.ok, true);
  assert.equal(deployed.addedSpeakers.length, 2);

  // Placing ONLY stage lights without audio speakers still guards music playback properly
  const onlyLightsCheck = canPlayMusicWithSpeakers(deployed.speakers);
  assert.equal(onlyLightsCheck.ok, false);

  // Par LED cycles bright multi-ring colors over time
  const par0 = computeDecorationLightState('par_led', 0.2, 0, 0.5);
  const par1 = computeDecorationLightState('par_led', 1.2, 0, 0.5);
  assert.notEqual(par0.hue, par1.hue);
  assert.ok(par0.intensity > 1.2);
  assert.equal(par0.panRad, 0);

  // Moving Head Beam sweeps pan/tilt angles back and forth AND cycles beam hue continuously
  const beamA = computeDecorationLightState('moving_beam', 0.1, 0, 0.4);
  const beamB = computeDecorationLightState('moving_beam', 1.4, 0, 0.4);
  assert.notEqual(beamA.panRad, beamB.panRad);
  assert.notEqual(beamA.tiltRad, beamB.tiltRad);
  assert.notEqual(beamA.hue, beamB.hue);
});

test('all interconnected roads & tunnel connect Park, Beach, Wat Khok Nao, and map borders without ever overlapping warehouse footprint', async () => {
  const {
    ROAD_TUNNEL_LAYOUT,
    WAREHOUSE_BUILD_ZONE,
    WAREHOUSE_FOOTPRINT,
    getAllRoadPolylines,
    isPointInWarehouseBuildZone,
    isPointInsideWarehouse,
  } = await import('./catalog');

  const polylines = getAllRoadPolylines();
  assert.ok(Object.keys(polylines).length >= 8);

  // 1. Verify NO road centerline or 4.8m road half-width touches WAREHOUSE_FOOTPRINT or WAREHOUSE_BUILD_ZONE
  for (const [name, pts] of Object.entries(polylines)) {
    assert.ok(pts.length >= 3, `Road ${name} must have >= 3 samples`);
    for (const [x, z] of pts) {
      assert.equal(
        isPointInsideWarehouse(x, z),
        false,
        `Road ${name} point (${x}, ${z}) intrudes into WAREHOUSE_FOOTPRINT`,
      );
      assert.equal(
        isPointInWarehouseBuildZone(x, z),
        false,
        `Road ${name} point (${x}, ${z}) intrudes into WAREHOUSE_BUILD_ZONE`,
      );
      // Verify clearance around warehouse perimeter too
      const clearOfWarehouse =
        x < WAREHOUSE_FOOTPRINT.minX - 5 ||
        x > WAREHOUSE_FOOTPRINT.maxX + 5 ||
        z < WAREHOUSE_FOOTPRINT.minZ - 5 ||
        z > WAREHOUSE_FOOTPRINT.maxZ + 4;
      assert.ok(
        clearOfWarehouse,
        `Road ${name} point (${x}, ${z}) passes within 4-5m of warehouse boundary`,
      );
    }
  }

  // 2. Road tunnel bypass sits at z = -95 (far north of warehouse) and keeps level y = 0 roadway inside
  assert.ok(ROAD_TUNNEL_LAYOUT.centerZ < WAREHOUSE_FOOTPRINT.minZ - 40);
  for (let tx = ROAD_TUNNEL_LAYOUT.startX; tx <= ROAD_TUNNEL_LAYOUT.endX; tx += 7) {
    assert.equal(groundHeightAt(tx, ROAD_TUNNEL_LAYOUT.centerZ), 0);
  }

  // 3. Roads reach far map borders on West (-430), East (+430), North (-470), and South Coastal Highway (z = 182)
  assert.equal(polylines.yardWestBorder[polylines.yardWestBorder.length - 1][0], -430);
  assert.equal(polylines.parkEast[polylines.parkEast.length - 1][0], 430);
  assert.equal(polylines.watRoad[polylines.watRoad.length - 1][1], -470);
  assert.equal(polylines.coastalHighway[0][0], -430);
  assert.equal(polylines.coastalHighway[polylines.coastalHighway.length - 1][0], 430);
  assert.ok(WAREHOUSE_BUILD_ZONE.minZ > ROAD_TUNNEL_LAYOUT.centerZ);
});

test('Outdoor Cinema Screen & Waving Thai National Flag belong to Decorations, deploy via Stock/Slots, and stay distinct from audio speakers', async () => {
  const {
    WAT_NA_KHOK_LAYOUT,
    buildCharacterSlotFromCatalogPurchase,
    canPlayMusicWithSpeakers,
    computeOutdoorCinemaProjectionState,
    deployCharacterSlotAtPosition,
    getCatalogItem,
  } = await import('./catalog');

  const cinema = getCatalogItem('deco_outdoor_cinema_screen');
  const flag = getCatalogItem('deco_thai_flag');
  assert.ok(cinema);
  assert.ok(flag);
  assert.equal(cinema.category, 'decorations');
  assert.equal(flag.category, 'decorations');
  assert.ok(cinema.size[0] >= 5.0, 'Outdoor cinema screen truss must be large stage scale');
  assert.ok(flag.size[1] >= 4.0, 'Thai flag pole should stand tall');

  const buyCinema = applyBuyToInventory(STARTING_MONEY, {}, 'deco_outdoor_cinema_screen', 1);
  assert.equal(buyCinema.ok, true);
  const buyFlag = applyBuyToInventory(buyCinema.money, buyCinema.inventory, 'deco_thai_flag', 2);
  assert.equal(buyFlag.ok, true);

  const slot4 = buildCharacterSlotFromCatalogPurchase(4, 'deco_outdoor_cinema_screen', 1);
  assert.ok(slot4);
  const deployed = deployCharacterSlotAtPosition(
    slot4,
    { x: WAT_NA_KHOK_LAYOUT.demoPlazaX, y: 0, z: WAT_NA_KHOK_LAYOUT.demoPlazaZ, rotY: 0 },
    [],
    [],
    'local',
  );
  assert.equal(deployed.ok, true);
  assert.equal(deployed.addedSpeakers.length, 1);

  // Cinema screen alone without audio speakers does not satisfy audio speaker check
  const onlyCinemaCheck = canPlayMusicWithSpeakers(deployed.speakers);
  assert.equal(onlyCinemaCheck.ok, false);

  // Projection flicker & cloth wave progress continuously with time & beat energy
  const s0 = computeOutdoorCinemaProjectionState(0.1, 0, 0.0);
  const s1 = computeOutdoorCinemaProjectionState(1.6, 0, 0.8);
  assert.ok(s1.waveTime > s0.waveTime);
  assert.ok(s1.screenEmissiveIntensity > s0.screenEmissiveIntensity);
  assert.notEqual(s0.marqueeHue, s1.marqueeHue);
});

test('roomSync prevents old cleared or reset speakers from respawning on WebSocket init/reconnect while preserving active multiplayer peers', async () => {
  const { reconcileInitSpeakersAndCables, shouldAcceptRemoteSpeakerAdd } = await import('./roomSync');

  const oldSp1 = { id: 'sp_old_1', catalogId: 'sub_dx_horn', ownerId: 'p_prev', clientId: 'cli_me', x: 0, y: 0.35, z: -24, rotY: 0 };
  const oldSp2 = { id: 'sp_old_2', catalogId: 'amp_wartech_1500', ownerId: 'p_prev', clientId: 'cli_me', x: 2, y: 0.35, z: -24, rotY: 0 };
  const newSp = { id: 'sp_new_1', catalogId: 'sub_ch_gip', ownerId: 'p_curr', clientId: 'cli_me', x: -1, y: 0.35, z: -20, rotY: 0 };
  const peerSp = { id: 'sp_peer_1', catalogId: 'mid_nexon_turbo_horn', ownerId: 'p_friend', clientId: 'cli_friend', x: 5, y: 0.35, z: -20, rotY: 0 };

  // 1. Solo mode after reset + building a new cabinet: stale server speakers NEVER respawn on reconnect
  const soloAfterReset = reconcileInitSpeakersAndCables({
    localSpeakers: [newSp],
    localCables: [],
    serverSpeakers: [oldSp1, oldSp2],
    serverCables: [{ id: 'c_old', fromId: 'sp_old_1', toId: 'sp_old_2', ownerId: 'p_prev' }],
    clearedSpeakerIds: new Set(['sp_old_1', 'sp_old_2']),
    roomPlayerCount: 1,
    selfClientId: 'cli_me',
  });
  assert.equal(soloAfterReset.speakers.length, 1);
  assert.equal(soloAfterReset.speakers[0].id, 'sp_new_1');
  assert.equal(soloAfterReset.cables.length, 0);
  assert.equal(soloAfterReset.shouldReplaceServerRoom, true, 'Solo reconnect should push clean local room to server');

  // 2. Solo mode immediately after Reset (0 local speakers) while server still cached old cabinets
  const soloEmptyAfterReset = reconcileInitSpeakersAndCables({
    localSpeakers: [],
    localCables: [],
    serverSpeakers: [oldSp1, oldSp2],
    serverCables: [],
    clearedSpeakerIds: new Set(),
    roomPlayerCount: 1,
    selfClientId: 'cli_me',
  });
  assert.equal(soloEmptyAfterReset.speakers.length, 0);
  assert.equal(soloEmptyAfterReset.shouldReplaceServerRoom, true);

  // 3. Multiplayer mode (2+ players): keeps new local speakers + active friend speakers, blocks old self/cleared speakers
  const mpReconnect = reconcileInitSpeakersAndCables({
    localSpeakers: [newSp],
    localCables: [],
    serverSpeakers: [oldSp1, oldSp2, peerSp],
    serverCables: [],
    clearedSpeakerIds: new Set(['sp_old_1']),
    roomPlayerCount: 2,
    selfClientId: 'cli_me',
  });
  assert.deepEqual(
    mpReconnect.speakers.map((s) => s.id),
    ['sp_new_1', 'sp_peer_1'],
  );
  assert.deepEqual(mpReconnect.staleSelfServerSpeakerIds, ['sp_old_1', 'sp_old_2']);
  assert.deepEqual(
    mpReconnect.missingOnServerSpeakers.map((s) => s.id),
    ['sp_new_1'],
  );

  // 4. Real-time speaker:added guard rejects cleared or self-client ghost packets, accepts friend speakers
  assert.equal(shouldAcceptRemoteSpeakerAdd([newSp], oldSp1, new Set(['sp_old_1']), 'cli_me'), false);
  assert.equal(shouldAcceptRemoteSpeakerAdd([newSp], oldSp2, new Set(), 'cli_me'), false);
  assert.equal(shouldAcceptRemoteSpeakerAdd([newSp], peerSp, new Set(['sp_old_1']), 'cli_me'), true);
});

test('new Power Amps (WARTECH 8000RMS, 5000RMS, DV-88D 3500W) and Folding X-Table catalog, kick LEDs, and wattage loudness scaling work properly', async () => {
  const {
    computeAmpKickLedIntensities,
    computeCameraBeatEffect,
    computeRigPowerAmplification,
    createKickDetectorState,
    getCatalogItem,
    stepKickDetector,
  } = await import('./catalog');

  const w8000 = getCatalogItem('amp_wartech_8000rms');
  const w5000 = getCatalogItem('amp_wartech_5000rms');
  const dv88d = getCatalogItem('amp_dv_88d_3500w');
  const table = getCatalogItem('deco_folding_x_table');

  assert.ok(w8000 && w5000 && dv88d && table);
  assert.equal(w8000.category, 'amp');
  assert.equal(w8000.wattage, 8000);
  assert.equal(w8000.referenceImage, '/assets/aistudio/images__24__8be28db5.jpeg');
  assert.equal(w5000.category, 'amp');
  assert.equal(w5000.wattage, 5000);
  assert.equal(w5000.referenceImage, '/assets/aistudio/images__25__bde50644.jpeg');
  assert.equal(dv88d.category, 'amp');
  assert.equal(dv88d.wattage, 3500);
  assert.equal(dv88d.referenceImage, '/assets/aistudio/images__26__b8acbad4.jpeg');
  assert.equal(table.category, 'decorations');
  assert.equal(table.wattage, 0);
  assert.equal(table.referenceImage, '/assets/aistudio/images__27__bb9dee9a.jpeg');

  // 1. Mid/High speaker alone vs adding power amps + higher wattage + stacking multiple amps
  const mid1 = { id: 'm1', catalogId: 'mid_tamumi_8inch', ownerId: 'local', x: 0, y: 0, z: -20, rotY: 0 };
  const sub1 = { id: 's1', catalogId: 'sub_dx_horn', ownerId: 'local', x: 1, y: 0, z: -20, rotY: 0 };
  const amp3500 = { id: 'a3500', catalogId: 'amp_dv_88d_3500w', ownerId: 'local', x: -1, y: 0, z: -20, rotY: 0, ampBands: ['full_range' as const] };
  const amp5000 = { id: 'a5000', catalogId: 'amp_wartech_5000rms', ownerId: 'local', x: -1, y: 0, z: -20, rotY: 0, ampBands: ['full_range' as const] };
  const amp8000 = { id: 'a8000', catalogId: 'amp_wartech_8000rms', ownerId: 'local', x: -1, y: 0, z: -20, rotY: 0, ampBands: ['full_range' as const] };
  const amp8000b = { id: 'a8000b', catalogId: 'amp_wartech_8000rms', ownerId: 'local', x: -2, y: 0, z: -20, rotY: 0, ampBands: ['full_range' as const] };

  const noAmp = computeRigPowerAmplification([mid1]);
  const with3500 = computeRigPowerAmplification([mid1, amp3500]);
  const with5000 = computeRigPowerAmplification([mid1, amp5000]);
  const with8000 = computeRigPowerAmplification([mid1, amp8000]);
  const stackedTwo8000 = computeRigPowerAmplification([mid1, sub1, amp8000, amp8000b]);

  assert.equal(noAmp.ampTotalWatts, 0);
  assert.ok(with3500.loudnessGain > noAmp.loudnessGain, 'Adding a power amp increases loudness');
  assert.ok(with5000.loudnessGain > with3500.loudnessGain, '5000W amp is louder than 3500W amp');
  assert.ok(with8000.loudnessGain > with5000.loudnessGain, '8000W amp is louder than 5000W amp');
  assert.ok(with8000.splDb > with5000.splDb && with5000.splDb > with3500.splDb);
  assert.ok(
    stackedTwo8000.loudnessGain > with8000.loudnessGain && stackedTwo8000.bassPunchBoost > with8000.bassPunchBoost,
    'Placing multiple power amps increases total wattage, loudness, and bass punch',
  );

  // 2. Kick detector triggers cleanly on lower-level kick transients (e.g. MP3 / real mixes)
  let kd = createKickDetectorState();
  for (let i = 0; i < 6; i++) {
    kd = stepKickDetector(kd, 0.05, i * 16, 0.016).state;
  }
  const hitRes = stepKickDetector(kd, 0.28, 220, 0.016);
  assert.equal(hitRes.kickHit, true, 'Kick transient above rolling floor triggers kickHit');
  assert.ok(hitRes.kick > 0.65);

  // 3. 12-stage and 10-stage power amp LEDs react strongly on kick and settle on idle
  const quietMeter = { sub: 0, mid: 0, high: 0, peak: 0, kick: 0, kickHit: false };
  const punchMeter = { sub: 0.72, mid: 0.45, high: 0.3, peak: 0.78, kick: 0.85, kickHit: true };
  const leds12Idle = computeAmpKickLedIntensities(quietMeter, 12, true, 1.0);
  const leds12Beat = computeAmpKickLedIntensities(punchMeter, 12, true, stackedTwo8000.bassPunchBoost);
  const leds10Beat = computeAmpKickLedIntensities(punchMeter, 10, true, with5000.bassPunchBoost);
  assert.equal(leds12Beat.length, 12);
  assert.equal(leds10Beat.length, 10);
  assert.ok(leds12Beat[11] > leds12Idle[11] * 5, 'Top LED on 12-stage WARTECH 8000RMS illuminates strongly on kick');
  assert.ok(leds10Beat[9] > 1.5, 'Top LED on 10-stage WARTECH 5000RMS illuminates strongly on kick');

  // 4. Camera bass shake scales strongly with bassPunchBoost
  const beatWeakAmp = computeCameraBeatEffect(punchMeter, 1.0, true, true, 1.25, 0.75);
  const beatStrongAmp = computeCameraBeatEffect(punchMeter, 1.0, true, true, 1.25, stackedTwo8000.bassPunchBoost);
  assert.ok(beatStrongAmp.blurPx > beatWeakAmp.blurPx);
  assert.ok(Math.abs(beatStrongAmp.fovDelta) > Math.abs(beatWeakAmp.fovDelta));
});

test('multiplayer per-owner directional speaker audio, custom server config validation, and admin-only empty vehicle spawner', async () => {
  const {
    computeDirectionalAudioForOwner,
    sanitizeCustomServerPayload,
    evaluateAdminVehicleAccess,
  } = await import('./catalog');

  // 1. Per-owner directional audio isolates friend A vs friend B speakers cleanly
  const speakers = [
    { id: 'spA', catalogId: 'sub_dx_horn', ownerId: 'friend_A', x: 0, y: 0, z: 0, rotY: 0 },
    { id: 'spB', catalogId: 'sub_ch_gip', ownerId: 'friend_B', x: 120, y: 0, z: 0, rotY: 0 },
  ];
  const nearAFront = computeDirectionalAudioForOwner({ x: 0, z: 4 }, speakers, 'friend_A');
  const nearBFromA = computeDirectionalAudioForOwner({ x: 0, z: 4 }, speakers, 'friend_B');
  assert.equal(nearAFront.hasSpeakers, true);
  assert.equal(nearAFront.zone, 'front');
  assert.ok(nearAFront.gain > 0.9);
  assert.ok(nearBFromA.distance > 110);
  assert.ok(nearBFromA.gain < nearAFront.gain * 0.4);

  // 2. Custom server validation
  const badName = sanitizeCustomServerPayload({ serverName: 'a', hostIp: '127.0.0.1', port: 3000, maxPlayers: 10 });
  assert.equal(badName.ok, false);
  const badPort = sanitizeCustomServerPayload({ serverName: 'MyRoom', hostIp: '127.0.0.1', port: 80, maxPlayers: 10 });
  assert.equal(badPort.ok, false);
  const badIp = sanitizeCustomServerPayload({ serverName: 'MyRoom', hostIp: 'bad ip!!', port: 3000, maxPlayers: 10 });
  assert.equal(badIp.ok, false);
  const valid = sanitizeCustomServerPayload({
    serverName: 'โคกนาวซาวด์ VIP',
    hostIp: '192.168.1.55',
    port: 4005,
    password: '999',
    maxPlayers: 20,
    description: 'เทสระบบเครื่องไฟ',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.config?.port, 4005);
  assert.equal(valid.config?.password, '999');
  assert.equal(valid.config?.hostIp, '192.168.1.55');

  // 3. Admin-only empty vehicle spawner policy (test mode only, zero vehicles)
  const guestAccess = evaluateAdminVehicleAccess(false);
  assert.equal(guestAccess.canOpenAdminTools, false);
  assert.equal(guestAccess.availableVehicles.length, 0);
  assert.equal(guestAccess.emptyMessage, 'ไม่มีรถ');
  assert.match(guestAccess.testOnlyNote, /ทดสอบระบบเท่านั้น/);

  const adminAccess = evaluateAdminVehicleAccess(true);
  assert.equal(adminAccess.canOpenAdminTools, true);
  assert.equal(adminAccess.availableVehicles.length, 0);
  assert.equal(adminAccess.emptyMessage, 'ไม่มีรถ');
});

test('Audio Equipment Shop (ร้านขายเครื่องเสียง) is far from warehouse, flattens terrain & entrance ramp, fades Café Mellow by proximity, and Seller NPC stands still with crossed arms scanning left/right', async () => {
  const {
    AUDIO_SHOP_LAYOUT,
    WAREHOUSE_BUILD_ZONE,
    computeAudioShopPresence,
    isPointInsideAudioShop,
    isPointNearAnyRoadCorridor,
  } = await import('./catalog');
  const { computeSellerNpcPose } = await import('./characterModel');

  // 1. Far away from speaker warehouse (> 200m) along the East Park Road (z = 42)
  const distFromWarehouse = Math.hypot(
    AUDIO_SHOP_LAYOUT.centerX - WAREHOUSE_BUILD_ZONE.centerX,
    AUDIO_SHOP_LAYOUT.centerZ - WAREHOUSE_BUILD_ZONE.centerZ,
  );
  assert.ok(distFromWarehouse > 200, `Shop should be far from warehouse, got ${distFromWarehouse}m`);
  assert.equal(isPointNearAnyRoadCorridor(AUDIO_SHOP_LAYOUT.spawnX, AUDIO_SHOP_LAYOUT.spawnZ), true);

  // 2. Flat shop floor slab (y = 0.25) and flat apron road connection (y = 0)
  assert.equal(groundHeightAt(AUDIO_SHOP_LAYOUT.centerX, AUDIO_SHOP_LAYOUT.centerZ), AUDIO_SHOP_LAYOUT.floorY);
  assert.equal(groundHeightAt(AUDIO_SHOP_LAYOUT.sellerX, AUDIO_SHOP_LAYOUT.sellerZ), AUDIO_SHOP_LAYOUT.floorY);
  assert.equal(groundHeightAt(AUDIO_SHOP_LAYOUT.spawnX, AUDIO_SHOP_LAYOUT.spawnZ), 0);
  assert.equal(isPointInsideAudioShop(AUDIO_SHOP_LAYOUT.centerX, AUDIO_SHOP_LAYOUT.centerZ), true);
  assert.equal(isPointInsideAudioShop(AUDIO_SHOP_LAYOUT.spawnX, AUDIO_SHOP_LAYOUT.spawnZ), false);

  // 3. Proximity fade curve: 0 outside at spawn -> ramps up at doorway -> strong inside -> 1.0 near counter radio -> back to 0 outside
  const outsideSpawn = computeAudioShopPresence(AUDIO_SHOP_LAYOUT.spawnX, AUDIO_SHOP_LAYOUT.spawnZ);
  assert.equal(outsideSpawn.inside, false);
  assert.equal(outsideSpawn.proximityGain, 0);
  assert.equal(outsideSpawn.bgmDuckFactor, 1);

  const doorwayEdge = computeAudioShopPresence(AUDIO_SHOP_LAYOUT.doorMinX + 2.5, AUDIO_SHOP_LAYOUT.doorZ + 1.8);
  assert.equal(doorwayEdge.inside, false);
  assert.ok(doorwayEdge.proximityGain > 0.1 && doorwayEdge.proximityGain < 0.7);

  const insideBackCorner = computeAudioShopPresence(AUDIO_SHOP_LAYOUT.centerX, AUDIO_SHOP_LAYOUT.doorZ - 2.0);
  assert.equal(insideBackCorner.inside, true);
  assert.ok(insideBackCorner.proximityGain >= 0.7);

  const atRadioCounter = computeAudioShopPresence(AUDIO_SHOP_LAYOUT.radioX, AUDIO_SHOP_LAYOUT.radioZ + 1.8);
  assert.equal(atRadioCounter.inside, true);
  assert.ok(atRadioCounter.proximityGain > 0.95);
  assert.ok(atRadioCounter.bgmDuckFactor < 0.2);

  // 4. Seller NPC idle animation: stationary legs, crossed arms across chest, looking left & right
  const pLeft = computeSellerNpcPose(1.7);
  const pRight = computeSellerNpcPose(5.1);
  assert.equal(pLeft.leftLegX, 0);
  assert.equal(pLeft.rightLegX, 0);
  assert.ok(pLeft.leftForearmX < -1.0 && pLeft.rightForearmX < -1.0, 'Arms should be bent across chest');
  assert.ok(Math.abs(pLeft.leftForearmZ) > 1.0 && Math.abs(pRight.rightForearmZ) > 1.0, 'Forearms fold inward across torso');
  assert.ok(pLeft.headYawY * pRight.headYawY < 0, 'Head must look both left (+) and right (-) over time');
});

test('hanging wrinkled vinyl banner folds, 7-Eleven & 3-story commercial shophouses parking plaza flatten terrain cleanly without overlaps', async () => {
  const {
    AUDIO_SHOP_LAYOUT,
    COMMERCIAL_DISTRICT_LAYOUT,
    WAREHOUSE_BUILD_ZONE,
    computeVinylBannerVertexOffset,
    isPointInCommercialDistrict,
    isPointNearAnyRoadCorridor,
  } = await import('./catalog');

  // 1. Hanging vinyl banner produces real 3D diagonal folds & looser bottom sag than taut grommets
  const topCorner = computeVinylBannerVertexOffset(0, 1);
  const midRippleA = computeVinylBannerVertexOffset(0.28, 0.35);
  const midRippleB = computeVinylBannerVertexOffset(0.62, 0.25);
  assert.ok(Math.abs(midRippleA.dz) > Math.abs(topCorner.dz) * 1.5, 'Lower fabric has deeper wrinkle depth than top edge');
  assert.ok(Math.abs(midRippleA.dz) > 0.015 || Math.abs(midRippleB.dz) > 0.015, 'Vinyl folds have visible Z displacement');

  // 2. Commercial District encloses 7-Eleven (West), Audio Shop (Center), and 3-Unit Shophouses (East)
  assert.equal(isPointInCommercialDistrict(COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX, COMMERCIAL_DISTRICT_LAYOUT.sevenElevenZ), true);
  assert.equal(isPointInCommercialDistrict(COMMERCIAL_DISTRICT_LAYOUT.shophouseX, COMMERCIAL_DISTRICT_LAYOUT.shophouseZ), true);
  assert.equal(isPointInCommercialDistrict(AUDIO_SHOP_LAYOUT.centerX, AUDIO_SHOP_LAYOUT.centerZ), true);
  assert.equal(isPointInCommercialDistrict(WAREHOUSE_BUILD_ZONE.centerX, WAREHOUSE_BUILD_ZONE.centerZ), false);

  // 3. Flat asphalt parking lot & building pads sit at y = 0 while Audio Shop retains elevated floorY = 0.25
  assert.equal(groundHeightAt(COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX, 30), 0);
  assert.equal(groundHeightAt(COMMERCIAL_DISTRICT_LAYOUT.shophouseX, 30), 0);
  assert.equal(groundHeightAt(AUDIO_SHOP_LAYOUT.centerX, AUDIO_SHOP_LAYOUT.centerZ), AUDIO_SHOP_LAYOUT.floorY);
  assert.equal(isPointNearAnyRoadCorridor(COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX, 25), true);
  assert.equal(isPointNearAnyRoadCorridor(COMMERCIAL_DISTRICT_LAYOUT.shophouseX, 25), true);

  // 4. Non-overlapping X spans: 7-Eleven [196..214] < Audio Shop [235..257] < Shophouses [278..302]
  assert.ok(COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX + COMMERCIAL_DISTRICT_LAYOUT.sevenElevenW / 2 < AUDIO_SHOP_LAYOUT.minX);
  assert.ok(AUDIO_SHOP_LAYOUT.maxX < COMMERCIAL_DISTRICT_LAYOUT.shophouseX - COMMERCIAL_DISTRICT_LAYOUT.shophouseW / 2);
});

test('symmetric 21m 7-Eleven/shophouse spacing, walkable 7-Eleven automatic sliding door sensor/chime, and animated male/female staff', async () => {
  const {
    AUDIO_SHOP_LAYOUT,
    COMMERCIAL_DISTRICT_LAYOUT,
    evaluateSevenElevenDoorSensor,
    isPointInsideSevenEleven,
  } = await import('./catalog');
  const { computeSevenElevenStaffPose } = await import('./characterModel');

  // 1. Exact symmetric 21m gap flanking the Audio Equipment Shop [235..257]
  const sevenMaxX = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX + COMMERCIAL_DISTRICT_LAYOUT.sevenElevenW / 2;
  const shopWestGap = AUDIO_SHOP_LAYOUT.minX - sevenMaxX;
  const shophouseMinX = COMMERCIAL_DISTRICT_LAYOUT.shophouseX - COMMERCIAL_DISTRICT_LAYOUT.shophouseW / 2;
  const shopEastGap = shophouseMinX - AUDIO_SHOP_LAYOUT.maxX;
  assert.equal(shopWestGap, 21);
  assert.equal(shopEastGap, 21);

  // 2. Walkable 7-Eleven elevated tiled floor & tapered south entrance ramp
  assert.equal(groundHeightAt(COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX, COMMERCIAL_DISTRICT_LAYOUT.sevenElevenZ), COMMERCIAL_DISTRICT_LAYOUT.sevenElevenFloorY);
  const rampH = groundHeightAt(COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX, COMMERCIAL_DISTRICT_LAYOUT.sevenElevenDoorZ + 0.9);
  assert.ok(rampH > 0 && rampH < COMMERCIAL_DISTRICT_LAYOUT.sevenElevenFloorY, 'Entrance ramp smoothly connects parking lot to store floor');
  assert.equal(isPointInsideSevenEleven(COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX, COMMERCIAL_DISTRICT_LAYOUT.sevenElevenZ), true);
  assert.equal(isPointInsideSevenEleven(COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX, 29.5), false);

  // 3. Automatic sliding door & infrared sensor chime state machine
  const farOutside = evaluateSevenElevenDoorSensor(205, 30.0, false, 5000, 0);
  assert.equal(farOutside.nearSensor, false);
  assert.equal(farOutside.doorOpenTarget, 0);
  assert.equal(farOutside.shouldTriggerChime, false);

  const triggerApproach = evaluateSevenElevenDoorSensor(205, 26.5, false, 6000, 0);
  assert.equal(triggerApproach.nearSensor, true);
  assert.equal(triggerApproach.doorOpenTarget, 1);
  assert.equal(triggerApproach.shouldTriggerChime, true);

  // Standing still in beam does not re-trigger chime
  const holdInBeam = evaluateSevenElevenDoorSensor(205, 26.0, true, 6500, 6000);
  assert.equal(holdInBeam.nearSensor, true);
  assert.equal(holdInBeam.doorOpenTarget, 1);
  assert.equal(holdInBeam.shouldTriggerChime, false);

  // Leaving beam inside cooldown still closes door without re-chime; re-entering inside cooldown suppresses spam
  const leaveBeam = evaluateSevenElevenDoorSensor(205, 30.0, true, 7000, 6000);
  assert.equal(leaveBeam.doorOpenTarget, 0);
  assert.equal(leaveBeam.shouldTriggerChime, false);
  const quickReenter = evaluateSevenElevenDoorSensor(205, 26.5, false, 7200, 6000, 3600);
  assert.equal(quickReenter.doorOpenTarget, 1);
  assert.equal(quickReenter.shouldTriggerChime, false);

  // 4. Female cashier & Male stock clerk animations cover pressing_counter, checking_stock, and walking without NaNs
  const cashierPress = computeSevenElevenStaffPose('cashier_female', 1.2);
  const cashierWalk = computeSevenElevenStaffPose('cashier_female', 4.6);
  assert.equal(cashierPress.task, 'pressing_counter');
  assert.equal(cashierPress.localX, -6.4);
  assert.equal(cashierPress.rotY, Math.PI / 2);
  assert.equal(cashierWalk.task, 'walking');
  assert.ok(Math.abs(cashierWalk.leftLegX) > 0.05);

  const stockCheck = computeSevenElevenStaffPose('stock_male', 1.5);
  const stockWalk = computeSevenElevenStaffPose('stock_male', 5.0);
  assert.equal(stockCheck.task, 'checking_stock');
  assert.ok(stockCheck.rightArmX < -0.5, 'Stock clerk holds barcode scanner up while checking shelves');
  assert.equal(stockWalk.task, 'walking');
  assert.ok(Number.isFinite(stockWalk.localX) && Number.isFinite(stockWalk.localZ));
});

test('Audio Shop lounge bossa track, 7-Eleven sensor chime asset, and Public Park replacement logo asset are wired and present', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { SHOP_LOUNGE_BOSSA_URL, SEVEN_ELEVEN_CHIME_URL } = await import('./audioEngine');

  assert.equal(SHOP_LOUNGE_BOSSA_URL, '/assets/aistudio/Cafe__Lounge_Bossa_Nova_-_usesuno.com_97abca5e.mp3');
  assert.equal(SEVEN_ELEVEN_CHIME_URL, '/assets/aistudio/7-11_Sound_7-Eleven_Hello_Welcome_98373c4c.mp3');

  const requiredPublicAssets = [
    'public/assets/aistudio/7-11_Sound_7-Eleven_Hello_Welcome_98373c4c.mp3',
    'public/assets/aistudio/1000149548_27456ccc.png',
    'public/assets/aistudio/KuyRai_975ae69a.png',
    'public/assets/aistudio/Cafe__Lounge_Bossa_Nova_-_usesuno.com_97abca5e.mp3',
  ];
  for (const rel of requiredPublicAssets) {
    const abs = path.resolve(process.cwd(), rel);
    assert.ok(fs.existsSync(abs), `Missing required asset on disk: ${rel}`);
    assert.ok(fs.statSync(abs).size > 1024, `Asset appears empty: ${rel}`);
  }
});

test('7-Eleven AC hum fades in/out smoothly, outdoor nature birdsong ducks indoors, and Boonterm 3D kiosk sits beside doorway', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    BOONTERM_LAYOUT,
    COMMERCIAL_DISTRICT_LAYOUT,
    computeNatureAmbienceGain,
    computeSevenElevenAcPresence,
  } = await import('./catalog');
  const { NATURE_AMBIENCE_URL, SEVEN_ELEVEN_AC_URL } = await import('./audioEngine');

  assert.equal(SEVEN_ELEVEN_AC_URL, '/assets/aistudio/bretbernhoft-air-conditioner-02-414913_7aa93d95.mp3');
  assert.equal(NATURE_AMBIENCE_URL, '/assets/aistudio/evilmaster-wind-blowing-bamboo-tree-297946_bcde8dff.mp3');

  // 1. 7-Eleven AC hum presence curve
  const acFar = computeSevenElevenAcPresence(COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX, 31.0);
  assert.equal(acFar.inside, false);
  assert.equal(acFar.acGain, 0);
  assert.equal(acFar.natureDuckFactor, 1);

  const acDoorway = computeSevenElevenAcPresence(COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX, 26.2);
  assert.equal(acDoorway.inside, false);
  assert.ok(acDoorway.acGain > 0.1 && acDoorway.acGain < 0.7);

  const acDeep = computeSevenElevenAcPresence(COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX, 18.0);
  assert.equal(acDeep.inside, true);
  assert.equal(acDeep.acGain, 1);
  assert.ok(acDeep.natureDuckFactor < 0.2);

  // 2. Outdoor tropical nature ambience ducks indoors and silences on pause/title/mute
  const outdoorNature = computeNatureAmbienceGain({
    inGameplay: true,
    muted: false,
    sevenAcGain: 0,
    audioShopGain: 0,
    rigPlaying: false,
    rigSpatialGain: 0,
  });
  const insideSevenNature = computeNatureAmbienceGain({
    inGameplay: true,
    muted: false,
    sevenAcGain: acDeep.acGain,
    audioShopGain: 0,
    rigPlaying: false,
    rigSpatialGain: 0,
  });
  const titleNature = computeNatureAmbienceGain({
    inGameplay: false,
    muted: false,
    sevenAcGain: 0,
    audioShopGain: 0,
    rigPlaying: false,
    rigSpatialGain: 0,
  });
  assert.ok(outdoorNature > 0.35);
  assert.ok(insideSevenNature < outdoorNature * 0.25);
  assert.equal(titleNature, 0);

  // 3. Boonterm 3D kiosk clears the 3.6m doorway opening and sits in front of 7-Eleven porch
  const doorEastEdge = COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX + COMMERCIAL_DISTRICT_LAYOUT.sevenElevenDoorW / 2;
  assert.ok(BOONTERM_LAYOUT.worldX - BOONTERM_LAYOUT.width / 2 > doorEastEdge);
  assert.ok(BOONTERM_LAYOUT.worldX + BOONTERM_LAYOUT.width / 2 < COMMERCIAL_DISTRICT_LAYOUT.sevenElevenX + 5.5);

  for (const rel of [
    'public/assets/aistudio/bretbernhoft-air-conditioner-02-414913_7aa93d95.mp3',
    'public/assets/aistudio/IMG_0762_c690e7ca.jpeg',
    'public/assets/aistudio/evilmaster-wind-blowing-bamboo-tree-297946_bcde8dff.mp3',
  ]) {
    const abs = path.resolve(process.cwd(), rel);
    assert.ok(fs.existsSync(abs), `Missing uploaded asset: ${rel}`);
    assert.ok(fs.statSync(abs).size > 1024, `Empty asset: ${rel}`);
  }
});

test('behind-Wat Na Khok Loy Krathong festival removed while natural rear river bed remains intact', async () => {
  const catalog = await import('./catalog');
  const {
    WAT_NA_KHOK_LAYOUT,
    WAT_REAR_RIVER_LAYOUT,
    rearRiverCenterX,
  } = catalog;

  // 1. Loy Krathong festival layout/market/pier helpers have been completely removed
  assert.equal('WAT_RIVER_LOY_KRATHONG_LAYOUT' in catalog, false);
  assert.equal('isPointInLoyKrathongMarket' in catalog, false);
  assert.equal('isPointOnLoyKrathongPier' in catalog, false);
  assert.equal('loyKrathongPierHeightAt' in catalog, false);
  assert.equal('isPlayerNearKrathongPier' in catalog, false);
  assert.equal('computeLoyKrathongFloatPose' in catalog, false);

  // 2. Ground directly behind Wat Na Khok rear perimeter wall (x = -296, z = -395) is clean flat natural grass (y = 0)
  assert.ok(WAT_REAR_RIVER_LAYOUT.riverCenterXBase < WAT_NA_KHOK_LAYOUT.minX);
  assert.equal(groundHeightAt(-296, -395), 0);
  assert.ok(
    groundHeightAt(-315, -395) <= 0 && groundHeightAt(-315, -395) > -0.1,
    'Natural sloping river bank instead of raised wooden pier deck',
  );

  // 3. Natural rear river canal bed still carves cleanly below water level
  const riverX = rearRiverCenterX(-430);
  assert.ok(
    groundHeightAt(riverX - 8, -430) < WAT_REAR_RIVER_LAYOUT.riverWaterSurfaceY - 0.8,
    'Natural rear river bed should still carve well below water level',
  );
});

test('roadside 4-tube LED poles & Wat perimeter wall palm light towers stay off asphalt roadways and outside Wat walls', async () => {
  const {
    getRoadsideFourTubeLightCoords,
    getWatWallPalmLightCoords,
    isPointInsideWatNaKhokCompound,
  } = await import('./catalog');

  const fourTubeCoords = getRoadsideFourTubeLightCoords();
  assert.ok(fourTubeCoords.length >= 16);
  for (const [lx, lz] of fourTubeCoords) {
    const roadDist = Math.abs(lx - watRoadCenterX(lz));
    assert.ok(
      roadDist >= 4.2 || lx < -280,
      `4-tube pole (${lx}, ${lz}) must sit clear of asphalt roadway`,
    );
  }

  const palmCoords = getWatWallPalmLightCoords();
  assert.ok(palmCoords.length >= 6);
  for (const [px, pz] of palmCoords) {
    assert.equal(
      isPointInsideWatNaKhokCompound(px, pz),
      false,
      `Palm light tower (${px}, ${pz}) must sit outside Wat Na Khok perimeter wall`,
    );
    const roadDist = Math.abs(px - watRoadCenterX(pz));
    assert.ok(roadDist >= 6.0, `Palm tower (${px}, ${pz}) must clear asphalt roadway`);
    assert.equal(groundHeightAt(px, pz), 0);
  }
});

test('LOCOMOTION_SPEED_CONFIG and continuous walk-to-sprint locomotion blending transition smoothly without snapping', async () => {
  const { LOCOMOTION_SPEED_CONFIG } = await import('./catalog');
  const { computeCharacterLocomotionPose } = await import('./characterModel');

  assert.ok(LOCOMOTION_SPEED_CONFIG.sprintMaxSpeed >= LOCOMOTION_SPEED_CONFIG.walkMaxSpeed * 2);
  assert.ok(LOCOMOTION_SPEED_CONFIG.sprintFovBoost > 4);

  const walkPose = computeCharacterLocomotionPose({
    walkPhase: 1.1,
    speed: LOCOMOTION_SPEED_CONFIG.walkMaxSpeed,
    isGrounded: true,
    verticalVelocity: 0,
    elapsed: 1.0,
    landingCompression: 0,
  });
  const midBlendPose = computeCharacterLocomotionPose({
    walkPhase: 1.1,
    speed: 6.1,
    isGrounded: true,
    verticalVelocity: 0,
    elapsed: 1.0,
    landingCompression: 0,
  });
  const sprintPose = computeCharacterLocomotionPose({
    walkPhase: 1.1,
    speed: LOCOMOTION_SPEED_CONFIG.sprintMaxSpeed,
    isGrounded: true,
    verticalVelocity: 0,
    elapsed: 1.0,
    landingCompression: 0,
  });

  assert.equal(walkPose.state, 'walk');
  assert.equal(sprintPose.state, 'run');
  assert.ok(sprintPose.torsoPitchX > walkPose.torsoPitchX, 'Sprint leans forward more than walk');
  assert.ok(
    midBlendPose.torsoPitchX >= walkPose.torsoPitchX && midBlendPose.torsoPitchX <= sprintPose.torsoPitchX,
    'Continuous runBlend interpolates smoothly between walk and sprint',
  );
  assert.ok(Math.abs(sprintPose.leftLegX) >= Math.abs(walkPose.leftLegX), 'Sprint stride exceeds walk stride');
});

test('vivid beat-reactive power amp LEDs and warehouse neon room lighting saturate brightly on beats', async () => {
  const { computeAmpKickLedIntensities, computeWarehouseNeonState } = await import('./catalog');

  const idleLeds = computeAmpKickLedIntensities(
    { peak: 0, sub: 0, mid: 0, high: 0, kick: 0, kickHit: false },
    6,
    false,
    1.0,
  );
  const beatLeds = computeAmpKickLedIntensities(
    { peak: 0.92, sub: 0.95, mid: 0.72, high: 0.65, kick: 0.94, kickHit: true },
    6,
    true,
    1.35,
  );
  assert.equal(idleLeds.length, 6);
  assert.ok(idleLeds[1] <= 0.1, 'Unlit upper VU segments stay deep dark for high contrast');
  assert.ok(beatLeds[0] >= 3.0 && beatLeds[5] >= 3.0, 'Full kick beat lights all amp VU segments vividly');

  const idleNeon = computeWarehouseNeonState(
    { peak: 0, sub: 0, mid: 0, high: 0, kick: 0, kickHit: false },
    1.2,
    false,
  );
  const dropNeon = computeWarehouseNeonState(
    { peak: 0.9, sub: 0.92, mid: 0.75, high: 0.6, kick: 0.95, kickHit: true },
    1.2,
    true,
  );
  assert.equal(idleNeon.isBeatActive, false);
  assert.equal(dropNeon.isBeatActive, true);
  assert.ok(dropNeon.primaryHue >= 0 && dropNeon.primaryHue <= 1);
  assert.ok(dropNeon.stripEmissiveIntensity > idleNeon.stripEmissiveIntensity * 1.8);
  assert.ok(dropNeon.pointLightIntensity > idleNeon.pointLightIntensity * 1.6);
});

test('rural village, chicken zone ambience fading, and PA speaker tower 08:00/18:00 National Anthem echo evaluate accurately', async () => {
  const {
    RURAL_VILLAGE_LAYOUT,
    PA_SPEAKER_TOWER_LAYOUT,
    computeChickenAmbienceGain,
    evaluatePaTowerBroadcast,
    groundHeightAt,
    isPointInRuralVillageZone,
    watRoadCenterX,
  } = await import('./catalog');

  // Rural village & PA tower sit East of Wat Khok Nao road on flat ground without overlapping Wat road poles
  assert.ok(RURAL_VILLAGE_LAYOUT.minX > watRoadCenterX(-396) + 6);
  assert.equal(groundHeightAt(RURAL_VILLAGE_LAYOUT.spawnX, RURAL_VILLAGE_LAYOUT.spawnZ), 0);
  assert.equal(groundHeightAt(PA_SPEAKER_TOWER_LAYOUT.x, PA_SPEAKER_TOWER_LAYOUT.z), 0);
  assert.equal(isPointInRuralVillageZone(PA_SPEAKER_TOWER_LAYOUT.x, PA_SPEAKER_TOWER_LAYOUT.z), true);

  // Chicken ambience fades cleanly from 1 inside zone to 0 outside zone
  const insideGain = computeChickenAmbienceGain({
    x: RURAL_VILLAGE_LAYOUT.chickenZoneCenterX,
    z: RURAL_VILLAGE_LAYOUT.chickenZoneCenterZ,
    inGameplay: true,
  });
  const edgeGain = computeChickenAmbienceGain({
    x: RURAL_VILLAGE_LAYOUT.chickenZoneCenterX + 36,
    z: RURAL_VILLAGE_LAYOUT.chickenZoneCenterZ,
    inGameplay: true,
  });
  const farGain = computeChickenAmbienceGain({ x: 0, z: 0, inGameplay: true });
  assert.equal(insideGain, 1);
  assert.ok(edgeGain > 0 && edgeGain < 1);
  assert.equal(farGain, 0);

  // PA Speaker Tower broadcasts daily at 08:00 and 18:00 with distance attenuation + outdoor echo mix
  const morningNear = evaluatePaTowerBroadcast({
    timeOfDayMinutes: 8 * 60,
    listenerX: PA_SPEAKER_TOWER_LAYOUT.x + 8,
    listenerZ: PA_SPEAKER_TOWER_LAYOUT.z + 6,
  });
  const morningFar = evaluatePaTowerBroadcast({
    timeOfDayMinutes: 8 * 60,
    listenerX: PA_SPEAKER_TOWER_LAYOUT.x + 95,
    listenerZ: PA_SPEAKER_TOWER_LAYOUT.z + 30,
  });
  const eveningOn = evaluatePaTowerBroadcast({
    timeOfDayMinutes: 18 * 60 + 0.5,
    listenerX: RURAL_VILLAGE_LAYOUT.spawnX,
    listenerZ: RURAL_VILLAGE_LAYOUT.spawnZ,
  });
  const offHour = evaluatePaTowerBroadcast({
    timeOfDayMinutes: 12 * 60,
    listenerX: PA_SPEAKER_TOWER_LAYOUT.x,
    listenerZ: PA_SPEAKER_TOWER_LAYOUT.z,
  });

  assert.equal(morningNear.shouldPlay, true);
  assert.equal(morningNear.scheduledSlot, 'morning_0800');
  assert.equal(morningNear.formattedTime, '08:00');
  assert.equal(eveningOn.shouldPlay, true);
  assert.equal(eveningOn.scheduledSlot, 'evening_1800');
  assert.equal(offHour.shouldPlay, false);
  assert.ok(morningNear.spatialGain > morningFar.spatialGain, 'Volume drops smoothly over outdoor distance');
  assert.ok(morningFar.echoWetMix > morningNear.echoWetMix, 'Distant sound picks up more outdoor echo');
  assert.ok(morningFar.lowpassHz < morningNear.lowpassHz, 'Distant sound has air high-frequency roll-off');

  // Verify real Thailand Time (UTC+7 Asia/Bangkok) triggers 08:00 & 18:00 accurately with live offset
  const { getThailandTimeInfo } = await import('./catalog');
  // 2026-11-22T01:00:25Z === 08:00:25 Thailand time (UTC+7)
  const thMorning = getThailandTimeInfo(Date.UTC(2026, 10, 22, 1, 0, 25));
  assert.equal(thMorning.formattedHhMmSs, '08:00:25');
  const thMorningBroadcast = evaluatePaTowerBroadcast({
    timeOfDayMinutes: thMorning.minutesOfDay,
    listenerX: PA_SPEAKER_TOWER_LAYOUT.x + 10,
    listenerZ: PA_SPEAKER_TOWER_LAYOUT.z + 10,
  });
  assert.equal(thMorningBroadcast.scheduledSlot, 'morning_0800');
  assert.equal(thMorningBroadcast.shouldPlay, true);
  assert.ok(Math.abs(thMorningBroadcast.elapsedBroadcastSec - 25) < 0.2);

  // 2026-11-22T11:00:15Z === 18:00:15 Thailand time (UTC+7)
  const thEvening = getThailandTimeInfo(Date.UTC(2026, 10, 22, 11, 0, 15));
  assert.equal(thEvening.formattedHhMmSs, '18:00:15');
  const thEveningBroadcast = evaluatePaTowerBroadcast({
    timeOfDayMinutes: thEvening.minutesOfDay,
    listenerX: PA_SPEAKER_TOWER_LAYOUT.x + 10,
    listenerZ: PA_SPEAKER_TOWER_LAYOUT.z + 10,
  });
  assert.equal(thEveningBroadcast.scheduledSlot, 'evening_1800');
  assert.equal(thEveningBroadcast.shouldPlay, true);
  assert.ok(Math.abs(thEveningBroadcast.elapsedBroadcastSec - 15) < 0.2);

  // 2026-11-22T05:30:00Z === 12:30:00 Thailand time -> off broadcast window
  const thNoon = getThailandTimeInfo(Date.UTC(2026, 10, 22, 5, 30, 0));
  assert.equal(thNoon.formattedHhMm, '12:30');
  const thNoonBroadcast = evaluatePaTowerBroadcast({
    timeOfDayMinutes: thNoon.minutesOfDay,
    listenerX: PA_SPEAKER_TOWER_LAYOUT.x,
    listenerZ: PA_SPEAKER_TOWER_LAYOUT.z,
  });
  assert.equal(thNoonBroadcast.scheduledSlot, null);
  assert.equal(thNoonBroadcast.shouldPlay, false);
});

test('Vehicle Build Warehouse zone, stretchable blocks vs fixed audio models, truck physics, cargo anchors, Jet Ski orbits, and 24h dark night/sun glare cycle', async () => {
  const {
    VEHICLE_BUILD_ZONE,
    VEHICLE_CATALOG,
    VEHICLE_WAREHOUSE_LAYOUT,
    WAREHOUSE_BUILD_ZONE,
    anchorSpeakerToVehicle,
    applyScaleSpeaker,
    applySetSpeakerTransform,
    computeJetSkiOrbitPose,
    computeSunMoonCyclePose,
    isPointInVehicleBuildZone,
    isPointOverVehicleBed,
    resolveActiveBuildZoneKind,
    resolveAnchoredSpeakerWorldTransform,
    stepVehiclePhysics,
    unanchorSpeakerFromVehicle,
  } = await import('./catalog');

  // 1. Catalog categories include 'blocks', and only blocks are stretchable
  const categories = new Set(SPEAKER_CATALOG.map((i) => i.category));
  assert.ok(categories.has('blocks'), 'Catalog must include blocks category');
  const blockItem = SPEAKER_CATALOG.find((i) => i.id === 'block_steel_truss');
  const subItem = SPEAKER_CATALOG.find((i) => i.id === 'sub_dx_horn');
  assert.equal(blockItem?.stretchable, true);
  assert.ok(!subItem?.stretchable, 'Audio speaker models must remain strictly non-stretchable');

  const spBlock: PlacedSpeaker = {
    id: 'blk_1',
    catalogId: 'block_steel_truss',
    ownerId: 'local',
    x: 0,
    y: 0,
    z: 0,
    rotY: 0,
  };
  const spSub: PlacedSpeaker = {
    id: 'sub_fixed',
    catalogId: 'sub_dx_horn',
    ownerId: 'local',
    x: 1,
    y: 0,
    z: 0,
    rotY: 0,
  };

  const scaledBlock = applyScaleSpeaker([spBlock, spSub], 'blk_1', { scaleX: 2.5, scaleY: 1.4, scaleZ: 3.0 });
  assert.equal(scaledBlock.ok, true);
  assert.equal(scaledBlock.speakers[0].scaleX, 2.5);
  assert.equal(scaledBlock.speakers[0].scaleY, 1.4);
  assert.equal(scaledBlock.speakers[0].scaleZ, 3.0);

  const rejectedSubScale = applyScaleSpeaker(scaledBlock.speakers, 'sub_fixed', { scaleX: 2.0 });
  assert.equal(rejectedSubScale.ok, false);
  assert.equal(rejectedSubScale.speakers[1].scaleX, undefined);

  // Continuous free transform sets exact X/Y/Z/RotY
  const transformed = applySetSpeakerTransform(scaledBlock.speakers, 'sub_fixed', { x: 4.25, y: 1.85, z: -3.5, rotY: 1.2 });
  assert.equal(transformed[1].x, 4.25);
  assert.equal(transformed[1].y, 1.85);
  assert.equal(transformed[1].z, -3.5);
  assert.equal(transformed[1].rotY, 1.2);

  // 2. Vehicle Build Warehouse sits to the LEFT (-X) of Speaker Warehouse and resolves zone kind cleanly
  assert.ok(VEHICLE_WAREHOUSE_LAYOUT.centerX < WAREHOUSE_BUILD_ZONE.minX - 40);
  assert.equal(isPointInVehicleBuildZone(VEHICLE_BUILD_ZONE.centerX, VEHICLE_BUILD_ZONE.centerZ), true);
  assert.equal(resolveActiveBuildZoneKind(VEHICLE_BUILD_ZONE.centerX, VEHICLE_BUILD_ZONE.centerZ), 'vehicle');
  assert.equal(resolveActiveBuildZoneKind(WAREHOUSE_BUILD_ZONE.centerX, WAREHOUSE_BUILD_ZONE.centerZ), 'speaker');
  assert.equal(resolveActiveBuildZoneKind(0, 60), 'none');
  assert.equal(groundHeightAt(VEHICLE_WAREHOUSE_LAYOUT.centerX, VEHICLE_WAREHOUSE_LAYOUT.centerZ), VEHICLE_BUILD_ZONE.floorY);

  // 3. Drivable Isuzu D-Max catalog, engine start state machine, acceleration/steering, and cargo anchoring
  assert.equal(VEHICLE_CATALOG.length, 3);
  let veh: SpawnedVehicleState = {
    id: 'veh_test_1',
    modelId: 'isuzu_dmax_2021_box',
    ownerId: 'local',
    x: -112,
    y: 0,
    z: 6,
    rotY: Math.PI,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    engineState: 'off',
    startTimerSec: 0,
    throttle: 0,
    turboSpool: 0,
  };

  // Cannot drive when engine is off
  const parked = stepVehiclePhysics(veh, { throttle: 1, brake: 0, steer: 0 }, 0.04);
  assert.equal(parked.speed, 0);

  // Starting transitions to running after >= 1.15s
  veh = { ...veh, engineState: 'starting', startTimerSec: 0 };
  for (let i = 0; i < 30; i++) {
    veh = stepVehiclePhysics(veh, { throttle: 0, brake: 0, steer: 0 }, 0.045);
  }
  assert.equal(veh.engineState, 'running');

  // Anchor a speaker onto truck cargo bed before driving
  const bedPoint = {
    id: 'cargo_sp_1',
    catalogId: 'sub_dx_horn',
    ownerId: 'local',
    x: veh.x,
    y: veh.y + 0.92,
    z: veh.z - 1.45,
    rotY: Math.PI,
  };
  assert.equal(isPointOverVehicleBed(bedPoint.x, bedPoint.z, veh), true);
  const anchored = anchorSpeakerToVehicle(bedPoint, veh);
  assert.equal(anchored.anchoredVehicleId, veh.id);

  // Drive forward & turn -> vehicle moves, turbo spools, anchored speaker moves with truck
  const prevX = veh.x;
  const prevZ = veh.z;
  for (let i = 0; i < 20; i++) {
    veh = stepVehiclePhysics(veh, { throttle: 1, brake: 0, steer: 0.5 }, 0.04);
  }
  assert.ok(veh.speed > 4.0, `Truck should accelerate when running (got ${veh.speed})`);
  assert.ok(veh.turboSpool > 0.25, 'Turbo spool should climb under throttle');
  assert.ok(Math.hypot(veh.x - prevX, veh.z - prevZ) > 1.0);

  const syncedWorld = resolveAnchoredSpeakerWorldTransform(anchored, veh);
  assert.ok(Math.hypot(syncedWorld.x - bedPoint.x, syncedWorld.z - bedPoint.z) > 1.0, 'Anchored speaker travels with truck');

  const unanchored = unanchorSpeakerFromVehicle(anchored);
  assert.equal(unanchored.anchoredVehicleId, undefined);

  // 4. Offshore Beach NPC Jet Ski orbits
  const j0 = computeJetSkiOrbitPose(0, 0);
  const j1 = computeJetSkiOrbitPose(2.5, 1);
  assert.ok(j0.z >= 250 && j1.z >= 250, 'NPC Jet Skis patrol offshore south of beach');
  assert.ok(j0.speed > 5, 'Jet Skis cruise at lively speed');

  // 5. Realistic 24h Day / Evening Sunset / Deep Dark Night cycle
  const noonPose = computeSunMoonCyclePose(12 * 60, 'sunny');
  const eveningPose = computeSunMoonCyclePose(17 * 60 + 50, 'sunset');
  const nightPose = computeSunMoonCyclePose(23 * 60 + 30, 'night');
  assert.ok(noonPose.sunElevationDeg > 40);
  assert.ok(eveningPose.glareFactor > 1.2, 'Golden evening sunset has strong directional sun glare');
  assert.ok(nightPose.nightDarknessFactor === 1);
  assert.ok(nightPose.envIntensity <= 0.15, 'Night environment light is genuinely dark');
  assert.equal(nightPose.glareFactor, 0);
});

test('creator/player overhead rank badges, decoupled world vs Thai anthem clock, bass boost beat sync, crumpled banner, and TH/EN i18n', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    DEFAULT_FICTIONAL_WORLD_MINUTES,
    PA_SPEAKER_TOWER_LAYOUT,
    PLAYER_CREATOR_NAME,
    RANK_ICON_PATHS,
    ROADSIDE_CAMPAIGN_BANNER_LAYOUT,
    computeAmpKickLedIntensities,
    computeCameraBeatEffect,
    computeCrumpledRoadsideBannerOffset,
    evaluatePaTowerBroadcast,
    getThailandTimeInfo,
    resolvePlayerRankBadges,
    stepFictionalWorldTime,
    stepKickDetector,
  } = await import('./catalog');
  const { NATURE_AMBIENCE_URL } = await import('./audioEngine');
  const { TRANSLATIONS, t } = await import('./i18n');

  // 1. Overhead rank badges: Nyxx_sound61 -> 3 creator badges; others -> single Mic badge
  assert.equal(PLAYER_CREATOR_NAME, 'Nyxx_sound61');
  const creatorRank = resolvePlayerRankBadges('Nyxx_sound61');
  assert.equal(creatorRank.isCreator, true);
  assert.deepEqual(creatorRank.badges, ['hammer', 'mic', 'crown']);

  const regularRank = resolvePlayerRankBadges('Somchai_Audio');
  assert.equal(regularRank.isCreator, false);
  assert.deepEqual(regularRank.badges, ['mic']);

  assert.equal(RANK_ICON_PATHS.hammer, '/assets/aistudio/IMG_0816_8a94f16d.png');
  assert.equal(RANK_ICON_PATHS.mic, '/assets/aistudio/IMG_0817_9ca753f0.png');
  assert.equal(RANK_ICON_PATHS.crown, '/assets/aistudio/IMG_0818_f20e1233.png');

  // 2. Decoupled fictional world sky clock vs real Thailand time (PA Tower anthem ONLY)
  const nextAuto = stepFictionalWorldTime(DEFAULT_FICTIONAL_WORLD_MINUTES, 'auto_fictional', 0.25);
  assert.ok(nextAuto > DEFAULT_FICTIONAL_WORLD_MINUTES);
  const manualSky = stepFictionalWorldTime(600, 'manual', 0.25, 1380); // 23:00 manual night sky
  assert.equal(manualSky, 1380);

  // Even when fictional sky is night (23:00), PA broadcast is governed independently by real Thailand time (UTC+7)
  const realMorningMs = Date.UTC(2026, 10, 22, 1, 0, 10); // 08:00:10 UTC+7
  const thTimeMorning = getThailandTimeInfo(realMorningMs);
  assert.equal(thTimeMorning.formattedHhMm, '08:00');
  const paDuringMorning = evaluatePaTowerBroadcast({
    timeOfDayMinutes: thTimeMorning.minutesOfDay,
    listenerX: PA_SPEAKER_TOWER_LAYOUT.x + 5,
    listenerZ: PA_SPEAKER_TOWER_LAYOUT.z + 5,
  });
  assert.equal(paDuringMorning.shouldPlay, true);
  assert.equal(paDuringMorning.scheduledSlot, 'morning_0800');
  assert.notEqual(manualSky, thTimeMorning.minutesOfDay);

  // 3. Sustained high-energy kick detector does not lock out + Bass Boost amplifies LEDs & camera shake
  let kd = { rollingAvg: 0.8, prevEnergy: 0.82, envelope: 0.4, lastHitMs: 0 };
  let firedAtSustained = false;
  for (let step = 1; step <= 20; step++) {
    const res = stepKickDetector(kd, 0.92, step * 25, 0.025);
    kd = res.state;
    if (res.kickHit) firedAtSustained = true;
  }
  assert.equal(firedAtSustained, true, 'Sustained high kick energy still triggers kick hits without locking out');

  const boostMeter = { peak: 0.88, sub: 0.9, mid: 0.68, high: 0.55, kick: 0.92, kickHit: true };
  const camNormal = computeCameraBeatEffect(boostMeter, 1.0, true, true, 1.2, 1.25, false);
  const camBoosted = computeCameraBeatEffect(boostMeter, 1.0, true, true, 1.2, 1.25, true);
  assert.ok(Math.abs(camBoosted.fovDelta) > Math.abs(camNormal.fovDelta), 'Bass Boost increases camera FOV punch');
  assert.ok(camBoosted.blurPx >= camNormal.blurPx, 'Bass Boost deepens camera beat blur');

  const ledNormal = computeAmpKickLedIntensities(boostMeter, 6, true, 1.2, false);
  const ledBoost = computeAmpKickLedIntensities(boostMeter, 6, true, 1.2, true);
  assert.ok(ledBoost[5] > ledNormal[5], 'Bass Boost drives top amp VU neon segments brighter');

  // 4. Roadside crumpled campaign banner near Canal Bridge 1 & updated bamboo wind nature sound
  assert.equal(ROADSIDE_CAMPAIGN_BANNER_LAYOUT.imagePath, '/assets/aistudio/IMG_0819_4b88c011.jpeg');
  assert.equal(
    ROADSIDE_CAMPAIGN_BANNER_LAYOUT.attributionText,
    'ด้วยความปรารถนาดีจาก องค์ปกครองอำเภอ นาโคก',
  );
  const roadClearance = Math.abs(
    ROADSIDE_CAMPAIGN_BANNER_LAYOUT.x - watRoadCenterX(ROADSIDE_CAMPAIGN_BANNER_LAYOUT.z),
  );
  assert.ok(roadClearance >= 5.5, `Banner (${roadClearance}m) sits clearly off asphalt roadway`);

  const cornerOffset = computeCrumpledRoadsideBannerOffset(0.01, 0.01);
  const midRippleA = computeCrumpledRoadsideBannerOffset(0.42, 0.52);
  const midRippleB = computeCrumpledRoadsideBannerOffset(0.68, 0.34);
  assert.ok(Math.abs(cornerOffset) < Math.abs(midRippleA), 'Pinned corners displace less than crumpled fabric center');
  assert.notEqual(midRippleA, midRippleB, 'Crumpled surface varies across banner interior');

  assert.equal(NATURE_AMBIENCE_URL, '/assets/aistudio/evilmaster-wind-blowing-bamboo-tree-297946_bcde8dff.mp3');

  // 5. Required new assets on disk & > 1024 bytes
  for (const rel of [
    'public/assets/aistudio/evilmaster-wind-blowing-bamboo-tree-297946_bcde8dff.mp3',
    'public/assets/aistudio/IMG_0816_8a94f16d.png',
    'public/assets/aistudio/IMG_0817_9ca753f0.png',
    'public/assets/aistudio/IMG_0818_f20e1233.png',
    'public/assets/aistudio/IMG_0819_4b88c011.jpeg',
  ]) {
    const abs = path.resolve(process.cwd(), rel);
    assert.ok(fs.existsSync(abs), `Missing required asset on disk: ${rel}`);
    assert.ok(fs.statSync(abs).size > 1024, `Asset appears empty: ${rel}`);
  }

  // 6. Complete TH / EN i18n key parity and non-empty strings
  const thKeys = Object.keys(TRANSLATIONS.th).sort();
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  assert.deepEqual(enKeys, thKeys, 'TH and EN translation packs must have matching keys');
  for (const key of thKeys as Array<keyof typeof TRANSLATIONS.th>) {
    assert.ok(t('th', key).trim().length > 0, `Empty TH translation for ${key}`);
    assert.ok(t('en', key).trim().length > 0, `Empty EN translation for ${key}`);
  }
});

test('power-amp VU LEDs and camera beat blur pump dynamically up and down during compressed MP3 bass without locking flat ON', async () => {
  const {
    createKickDetectorState,
    stepKickDetector,
    computeAmpKickLedIntensities,
    computeCameraBeatEffect,
  } = await import('./catalog');

  let kd = createKickDetectorState();
  const activeCountsNormal: number[] = [];
  const activeCountsBoost: number[] = [];
  const blursBetweenBeats: number[] = [];
  const blursAtPeak: number[] = [];

  // Simulate 3 full beats @ ~132 BPM (~450ms/beat, 15 frames of 30ms per beat)
  // with strong background MP3 bass (0.38..0.82) that caused earlier LEDs to freeze at 100%
  for (let frame = 0; frame < 45; frame++) {
    const phase = (frame % 15) / 15;
    const isHitFrame = phase === 0;
    const kickBand = isHitFrame ? 0.84 : 0.14 + Math.exp(-phase * 7.0) * 0.55;
    const subEnergy = 0.36 + Math.exp(-phase * 5.0) * 0.46;
    const peakEnergy = Math.max(subEnergy, 0.48 + Math.exp(-phase * 5.5) * 0.4);

    const k = stepKickDetector(kd, kickBand, frame * 30, 0.03);
    kd = k.state;

    const meter = {
      sub: subEnergy,
      mid: 0.45,
      high: 0.35,
      peak: peakEnergy,
      kick: k.kick,
      kickHit: k.kickHit,
    };

    const ledsNormal = computeAmpKickLedIntensities(meter, 12, true, 1.3, false);
    const ledsBoost = computeAmpKickLedIntensities(meter, 12, true, 1.3, true);
    activeCountsNormal.push(ledsNormal.filter((v) => v > 0.16).length);
    activeCountsBoost.push(ledsBoost.filter((v) => v > 0.16).length);

    const cam = computeCameraBeatEffect(meter, 1.0, true, true, frame * 0.03, 1.3, false);
    if (phase === 0) blursAtPeak.push(cam.blurPx);
    if (phase >= 0.7) blursBetweenBeats.push(cam.blurPx);
  }

  const minNormal = Math.min(...activeCountsNormal);
  const maxNormal = Math.max(...activeCountsNormal);
  const minBoost = Math.min(...activeCountsBoost);
  const maxBoost = Math.max(...activeCountsBoost);

  assert.ok(minNormal <= 3, `Normal VU ladder must drop down between beats (got min=${minNormal})`);
  assert.ok(maxNormal >= 11, `Normal VU ladder must climb to top on kick hits (got max=${maxNormal})`);
  assert.ok(maxNormal - minNormal >= 8, `Expected wide VU swing (got ${minNormal}..${maxNormal})`);

  assert.ok(minBoost <= 5, `Bass Boost VU ladder must still drop between beats instead of freezing solid ON (got min=${minBoost})`);
  assert.ok(maxBoost === 12, `Bass Boost VU ladder must slam all 12 LEDs on kick peak (got max=${maxBoost})`);

  const avgPeakBlur = blursAtPeak.reduce((a, b) => a + b, 0) / blursAtPeak.length;
  const avgValleyBlur = blursBetweenBeats.reduce((a, b) => a + b, 0) / blursBetweenBeats.length;
  assert.ok(avgPeakBlur > 0.9, `Expected camera beat punch on kick peaks (got ${avgPeakBlur})`);
  assert.ok(avgValleyBlur < 0.45, `Camera blur must clear between beats (got ${avgValleyBlur})`);
});

test('drum/bass-only beat detection ignores singing vocals completely and drives 12-tick VU tower & single solo beat bar', async () => {
  const {
    STARTING_MONEY,
    getCatalogItem,
    computeAmpKickLedIntensities,
    computeSingleBeatBarState,
    computeWarehouseNeonState,
    applyBuyToInventory,
    applyPlaceFromInventory,
  } = await import('./catalog');

  // 1. Pure loud vocal / mid-high melody with ZERO kick or sub bass must NOT trigger any beat lights
  const vocalOnlyMeter = { sub: 0, mid: 0.95, high: 0.9, peak: 0.95, kick: 0, kickHit: false };
  const vocalVu = computeAmpKickLedIntensities(vocalOnlyMeter, 12, true, 1.4, true);
  assert.ok(
    vocalVu.slice(1).every((v) => v <= 0.05),
    `Vocals/melody alone must not climb upper VU tick bars (got ${vocalVu.slice(1).join(',')})`,
  );

  const vocalSingle = computeSingleBeatBarState(vocalOnlyMeter, true);
  assert.equal(vocalSingle.active, false, 'Single solo beat bar must stay dark during vocals-only');
  assert.equal(vocalSingle.intensity, 0);

  const vocalNeon = computeWarehouseNeonState(vocalOnlyMeter, 2.0, true);
  assert.equal(vocalNeon.isBeatActive, false, 'Warehouse beat neon must stay calm idle during vocals-only');

  // 2. Real kick-drum / bass drop snaps single solo bar ON brightly, then snaps dark between beats
  const betweenBeatsMeter = { sub: 0.14, mid: 0.6, high: 0.5, peak: 0.6, kick: 0.06, kickHit: false };
  const singleIdle = computeSingleBeatBarState(betweenBeatsMeter, false);
  assert.equal(singleIdle.active, false, 'Single solo bar drops dark between drum hits');

  const kickHitMeter = { sub: 0.78, mid: 0.2, high: 0.15, peak: 0.85, kick: 0.88, kickHit: true };
  const singleHit = computeSingleBeatBarState(kickHitMeter, false);
  const singleHitBoost = computeSingleBeatBarState(kickHitMeter, true);
  assert.equal(singleHit.active, true);
  assert.ok(singleHit.intensity >= 3.5, `Expected bright single-bar flash on kick (got ${singleHit.intensity})`);
  assert.ok(singleHitBoost.intensity > singleHit.intensity, 'Bass Boost intensifies single solo bar');

  // 3. New standalone Decorations catalog items exist, purchase, and deploy cleanly
  const tickTower = getCatalogItem('deco_vu_tick_tower');
  const singleBar = getCatalogItem('deco_single_tick_bar');
  assert.ok(tickTower, '12-Tick VU Tower must exist in catalog');
  assert.ok(singleBar, 'Single Solo Beat Bar must exist in catalog');
  assert.equal(tickTower?.category, 'decorations');
  assert.equal(singleBar?.category, 'decorations');
  assert.ok(!tickTower?.stretchable && !singleBar?.stretchable);

  const buy1 = applyBuyToInventory(STARTING_MONEY, {}, 'deco_vu_tick_tower', 1);
  assert.equal(buy1.ok, true);
  const buy2 = applyBuyToInventory(buy1.money, buy1.inventory, 'deco_single_tick_bar', 1);
  assert.equal(buy2.ok, true);
  const placed1 = applyPlaceFromInventory(buy2.inventory, [], {
    id: 'tower_test_1',
    catalogId: 'deco_vu_tick_tower',
    ownerId: 'local',
    x: 0,
    y: 0,
    z: 0,
    rotY: 0,
  });
  assert.equal(placed1.ok, true);
  const placed2 = applyPlaceFromInventory(placed1.inventory, placed1.speakers, {
    id: 'single_test_1',
    catalogId: 'deco_single_tick_bar',
    ownerId: 'local',
    x: 2,
    y: 0,
    z: 0,
    rotY: 0,
  });
  assert.equal(placed2.ok, true);
  assert.equal(placed2.speakers.length, 2);
});

test('all 9 newly uploaded MP3 tracks are categorized in MUSIC_TRACKS and Outdoor Cinema Screen image upload is strictly owner-only', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    applyBuyToInventory,
    applyPlaceFromInventory,
    applySetCinemaScreenImage,
    canEditCinemaScreen,
    isSpeakerOwner,
  } = await import('./catalog');
  const { reconcileInitSpeakersAndCables } = await import('./roomSync');
  const { buildSavePayload, parseSavePayload } = await import('./saveSystem');
  const testMixer = {
    trackId: 'kao_soundcheck_8',
    isPlaying: false,
    masterVolume: 0.85,
    bassGain: 2,
    midGain: 0,
    trebleGain: 1,
    subCrossoverHz: 110,
    highCrossoverHz: 3400,
    subBoost: false,
  };

  // 1. All 9 newly attached MP3 tracks exist with unique IDs, proper categories, and real files on disk
  const expectedNewNine: Array<{ id: string; category: 'soundcheck' | 'lukthung' | 'rock_pop' }> = [
    { id: 'kao_soundcheck_8', category: 'soundcheck' },
    { id: 'no_coke_wartech', category: 'soundcheck' },
    { id: 'bun_chuang_ruea_savannakhet_dj_nicky', category: 'soundcheck' },
    { id: 'rak_toem_pro_dj_bim_777', category: 'soundcheck' },
    { id: 'norah_indo_style_rutremix', category: 'soundcheck' },
    { id: 'o_o_o_dance_prani_dj_gk_bass_boom', category: 'soundcheck' },
    { id: 'jub_nong_jim', category: 'lukthung' },
    { id: 'dance_hello_1234_kaew_lod_fah', category: 'lukthung' },
    { id: 'pap_beatband_flower_indo_funky', category: 'rock_pop' },
  ];

  const allTrackIds = MUSIC_TRACKS.map((t) => t.id);
  assert.equal(new Set(allTrackIds).size, allTrackIds.length, 'Every track ID in MUSIC_TRACKS must be unique');

  const trackById = new Map(MUSIC_TRACKS.map((t) => [t.id, t]));
  for (const spec of expectedNewNine) {
    const tr = trackById.get(spec.id);
    assert.ok(tr, `Missing new track: ${spec.id}`);
    assert.equal(tr.category, spec.category, `Track ${spec.id} must be in category ${spec.category}`);
    assert.equal(tr.type, 'file');
    assert.ok(tr.url?.startsWith('/assets/aistudio/'), `Track ${spec.id} must point to local /assets/aistudio/ file`);
    const absPath = path.resolve(process.cwd(), 'public' + tr.url);
    assert.ok(fs.existsSync(absPath), `Audio file missing on disk for ${spec.id}: ${absPath}`);
    assert.ok(fs.statSync(absPath).size > 10_000, `Audio file too small for ${spec.id}`);
  }

  // 2. Player buys & places their own Outdoor Cinema Screen (player-created only)
  const buyRes = applyBuyToInventory(25_000, {}, 'deco_outdoor_cinema_screen', 1);
  assert.equal(buyRes.ok, true);
  const placeRes = applyPlaceFromInventory(buyRes.inventory, [], {
    id: 'cinema_owner_1',
    catalogId: 'deco_outdoor_cinema_screen',
    ownerId: 'player_A',
    clientId: 'cli_A',
    x: 4,
    y: 0,
    z: 6,
    rotY: 0,
  });
  assert.equal(placeRes.ok, true);

  const subPlace: PlacedSpeaker = {
    id: 'sub_normal_1',
    catalogId: 'sub_dx_horn',
    ownerId: 'player_A',
    clientId: 'cli_A',
    x: 0,
    y: 0,
    z: 0,
    rotY: 0,
  };
  const speakers = [...placeRes.speakers, subPlace];

  // Ownership checks
  assert.equal(isSpeakerOwner(speakers[0], 'player_A', 'cli_A'), true);
  assert.equal(isSpeakerOwner(speakers[0], 'player_B', 'cli_B'), false);
  assert.equal(canEditCinemaScreen(speakers[0], 'player_A', 'cli_A'), true);
  assert.equal(canEditCinemaScreen(speakers[0], 'player_B', 'cli_B'), false);
  assert.equal(canEditCinemaScreen(subPlace, 'player_A', 'cli_A'), false, 'Non-cinema speakers cannot upload screen image');

  // 3. Owner uploads custom image -> succeeds; Non-owner attempts to overwrite or clear -> strictly rejected
  const samplePngDataUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR42mP8z8DwHwMQMAIAK4MD/U4f8f0AAAAASUVORK5CYII=';

  const ownerUpload = applySetCinemaScreenImage(speakers, 'cinema_owner_1', 'player_A', samplePngDataUrl, 'cli_A');
  assert.equal(ownerUpload.ok, true);
  assert.equal(ownerUpload.updated?.customScreenImage, samplePngDataUrl);

  const nonOwnerAttempt = applySetCinemaScreenImage(
    ownerUpload.speakers,
    'cinema_owner_1',
    'player_B',
    'data:image/png;base64,AAAA',
    'cli_B',
  );
  assert.equal(nonOwnerAttempt.ok, false);
  assert.equal(nonOwnerAttempt.speakers[0].customScreenImage, samplePngDataUrl, 'Non-owner must not alter owner screen');

  const nonOwnerClearAttempt = applySetCinemaScreenImage(
    ownerUpload.speakers,
    'cinema_owner_1',
    'player_B',
    undefined,
    'cli_B',
  );
  assert.equal(nonOwnerClearAttempt.ok, false);
  assert.equal(nonOwnerClearAttempt.speakers[0].customScreenImage, samplePngDataUrl);

  // Unsafe / invalid URLs are rejected even by owner
  const unsafeAttempt = applySetCinemaScreenImage(
    ownerUpload.speakers,
    'cinema_owner_1',
    'player_A',
    'javascript:alert(1)',
    'cli_A',
  );
  assert.equal(unsafeAttempt.ok, false);

  // 4. Save & Load persistence and Multiplayer Room Sync preserve customScreenImage
  const defaultSettings = {
    graphics: {
      preset: 'high' as const,
      resolutionScale: 1,
      shadows: true,
      grassDensity: 0.85,
      sunGlare: true,
      antiLagOptimizer: true,
      cameraShakeBlur: true,
    },
    audio: { masterVolume: 0.9, bgmVolume: 0.5, rigVolume: 1, voiceVolume: 0.9, muted: false },
    controls: {
      mouseSensitivity: 1,
      invertY: false,
      keyForward: 'KeyW',
      keyBackward: 'KeyS',
      keyLeft: 'KeyA',
      keyRight: 'KeyD',
      keyJump: 'Space',
      keySprint: 'ShiftLeft',
      keyVoice: 'KeyV',
    },
  };
  const payload = buildSavePayload({
    slotId: 'slot_1',
    money: 20_000,
    inventory: {},
    speakers: ownerUpload.speakers,
    cables: [],
    mixer: testMixer,
    weatherMode: 'sunny',
    settings: defaultSettings,
    playerTransform: { x: 0, y: 0, z: 0, rotY: 0 },
  });
  const parsed = parseSavePayload(JSON.stringify(payload), 'slot_1', testMixer, defaultSettings);
  assert.ok(parsed);
  assert.equal(parsed.speakers[0].customScreenImage, samplePngDataUrl);

  const synced = reconcileInitSpeakersAndCables({
    localSpeakers: [],
    localCables: [],
    serverSpeakers: ownerUpload.speakers,
    serverCables: [],
    clearedSpeakerIds: new Set(),
    roomPlayerCount: 2,
    selfClientId: 'cli_B',
  });
  assert.equal(synced.speakers.length, 2);
  assert.equal(synced.speakers[0].customScreenImage, samplePngDataUrl);

  // Owner resets screen back to default animated cinema projection
  const ownerReset = applySetCinemaScreenImage(ownerUpload.speakers, 'cinema_owner_1', 'player_A', undefined, 'cli_A');
  assert.equal(ownerReset.ok, true);
  assert.equal(ownerReset.updated?.customScreenImage, undefined);
});

test('LED scrolling marquee sign enforces max char limit, owner lock, title music asset, and manual weather overrides night hours', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    LED_SIGN_MAX_CHARS,
    SPEAKER_CATALOG,
    applyBuyToInventory,
    applyPlaceFromInventory,
    applyUpdateLedSign,
    canEditLedSign,
    computeSunMoonCyclePose,
    resolveAutoWeatherForMinutes,
    sanitizeLedSignText,
  } = await import('./catalog');
  const { reconcileInitSpeakersAndCables } = await import('./roomSync');
  const { buildSavePayload, parseSavePayload } = await import('./saveSystem');

  // 1. LED Scrolling Sign in Decorations catalog & reference image exists on disk
  const ledItem = SPEAKER_CATALOG.find((s) => s.id === 'deco_led_marquee_sign');
  assert.ok(ledItem, 'Missing deco_led_marquee_sign in catalog');
  assert.equal(ledItem.category, 'decorations');
  assert.equal(ledItem.referenceImage, '/assets/aistudio/IMG_0833_e349e983.jpeg');
  assert.ok(fs.existsSync(path.resolve(process.cwd(), 'public' + ledItem.referenceImage)));

  // 2. Title BGM file exists and is referenced by audioEngine.ts
  const titleBgmUrl = '/assets/aistudio/Initialize_Force_6c055479.mp3';
  assert.ok(fs.existsSync(path.resolve(process.cwd(), 'public' + titleBgmUrl)));
  const audioSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/audioEngine.ts'), 'utf8');
  assert.ok(audioSrc.includes(titleBgmUrl), 'audioEngine.ts must use Initialize_Force_6c055479.mp3 for title BGM');

  // 3. LED Sign purchase, placement, max char guard, RGB mode switch, owner check & persistence
  const bought = applyBuyToInventory(25_000, {}, 'deco_led_marquee_sign', 1);
  assert.equal(bought.ok, true);
  const placed = applyPlaceFromInventory(bought.inventory, [], {
    id: 'led_sign_1',
    catalogId: 'deco_led_marquee_sign',
    ownerId: 'owner_1',
    clientId: 'cli_1',
    x: 2,
    y: 0,
    z: 3,
    rotY: 0,
  });
  assert.equal(placed.ok, true);
  assert.equal(canEditLedSign(placed.speakers[0], 'owner_1', 'cli_1'), true);
  assert.equal(canEditLedSign(placed.speakers[0], 'other_2', 'cli_2'), false);

  // Over max length strictly rejected
  const overLimitText = 'ก'.repeat(LED_SIGN_MAX_CHARS + 1);
  const overLimitRes = applyUpdateLedSign(placed.speakers, 'led_sign_1', 'owner_1', overLimitText, 'rainbow_scroll', 'cli_1');
  assert.equal(overLimitRes.ok, false, 'Text exceeding LED_SIGN_MAX_CHARS must be rejected');

  // Empty text strictly rejected
  const emptyRes = applyUpdateLedSign(placed.speakers, 'led_sign_1', 'owner_1', '   ', 'border_blink', 'cli_1');
  assert.equal(emptyRes.ok, false);

  // Valid custom text + rainbow_blink / border_blink / rainbow_scroll
  const customText = 'วัดโคกนาว ซาวด์ 99';
  assert.ok(customText.length <= LED_SIGN_MAX_CHARS);
  const validRes = applyUpdateLedSign(placed.speakers, 'led_sign_1', 'owner_1', customText, 'rainbow_blink', 'cli_1');
  assert.equal(validRes.ok, true);
  assert.equal(validRes.updated?.customSignText, customText);
  assert.equal(validRes.updated?.ledSignMode, 'rainbow_blink');

  // Non-owner blocked from editing
  const intruderRes = applyUpdateLedSign(validRes.speakers, 'led_sign_1', 'other_2', 'HACKED', 'border_blink', 'cli_2');
  assert.equal(intruderRes.ok, false);
  assert.equal(intruderRes.speakers[0].customSignText, customText);

  // Sanitizer clamps gracefully for storage/network
  assert.equal(sanitizeLedSignText('A'.repeat(40)).length, LED_SIGN_MAX_CHARS);

  // Save/load & multiplayer sync preserve customSignText + ledSignMode
  const testMixer = {
    trackId: 'kao_soundcheck_8',
    isPlaying: false,
    masterVolume: 0.85,
    bassGain: 2,
    midGain: 0,
    trebleGain: 1,
    subCrossoverHz: 110,
    highCrossoverHz: 3400,
    subBoost: false,
  };
  const defaultSettings = {
    graphics: {
      preset: 'high' as const,
      resolutionScale: 1,
      shadows: true,
      grassDensity: 0.85,
      sunGlare: true,
      antiLagOptimizer: true,
      cameraShakeBlur: true,
    },
    audio: { masterVolume: 0.9, bgmVolume: 0.5, rigVolume: 1, voiceVolume: 0.9, muted: false },
    controls: {
      mouseSensitivity: 1,
      invertY: false,
      keyForward: 'KeyW',
      keyBackward: 'KeyS',
      keyLeft: 'KeyA',
      keyRight: 'KeyD',
      keyJump: 'Space',
      keySprint: 'ShiftLeft',
      keyVoice: 'KeyV',
    },
  };
  const payload = buildSavePayload({
    slotId: 'slot_1',
    money: 21_200,
    inventory: {},
    speakers: validRes.speakers,
    cables: [],
    mixer: testMixer,
    weatherMode: 'sunny',
    settings: defaultSettings,
    playerTransform: { x: 0, y: 0, z: 0, rotY: 0 },
  });
  const parsed = parseSavePayload(JSON.stringify(payload), 'slot_1', testMixer, defaultSettings);
  assert.ok(parsed);
  assert.equal(parsed.speakers[0].customSignText, customText);
  assert.equal(parsed.speakers[0].ledSignMode, 'rainbow_blink');

  const synced = reconcileInitSpeakersAndCables({
    localSpeakers: [],
    localCables: [],
    serverSpeakers: validRes.speakers,
    serverCables: [],
    clearedSpeakerIds: new Set(),
    roomPlayerCount: 2,
    selfClientId: 'cli_2',
  });
  assert.equal(synced.speakers[0].customSignText, customText);
  assert.equal(synced.speakers[0].ledSignMode, 'rainbow_blink');

  // 4. Night / Weather Lock Fix: manual weather selections override night clock hours (23:30 = 1410 mins)
  const autoAtNight = computeSunMoonCyclePose(23 * 60 + 30, 'night', 'auto');
  assert.equal(autoAtNight.isNight, true);

  const manualSunnyAtNightClock = computeSunMoonCyclePose(23 * 60 + 30, 'sunny', 'sunny');
  assert.equal(manualSunnyAtNightClock.isNight, false, 'Selecting sunny must NOT stay stuck in night even at 23:30');
  assert.ok(manualSunnyAtNightClock.sunElevationDeg >= 30, 'Manual sunny must keep sun bright above horizon');
  assert.ok(manualSunnyAtNightClock.sunIntensity > 2.5);

  const manualRainAtNightClock = computeSunMoonCyclePose(2 * 60, 'rain', 'rain');
  assert.equal(manualRainAtNightClock.isNight, false, 'Selecting rain must render rainy daylight instead of locking on night');

  const manualSunsetAtNightClock = computeSunMoonCyclePose(23 * 60 + 30, 'sunset', 'sunset');
  assert.equal(manualSunsetAtNightClock.isNight, false);
  assert.equal(manualSunsetAtNightClock.sunElevationDeg, 5.5);

  const manualNightAtNoon = computeSunMoonCyclePose(12 * 60, 'night', 'night');
  assert.equal(manualNightAtNoon.isNight, true);

  assert.equal(resolveAutoWeatherForMinutes(12 * 60), 'sunny');
  assert.equal(resolveAutoWeatherForMinutes(17 * 60 + 50), 'sunset');
  assert.equal(resolveAutoWeatherForMinutes(23 * 60 + 30), 'night');
});

test('Hardware mouse/keyboard detection hides virtual joystick, jump, and FreeCam touch controls on PC while preserving touch controls on pure touch devices', async () => {
  const {
    classifyViewportDevice,
    detectDesktopMouseKeyboard,
    shouldShowFreeCamTouchControls,
  } = await import('./inputHelpers');

  // 1. Standard desktop PC (pointer: fine + hover: hover)
  assert.equal(
    detectDesktopMouseKeyboard({
      hasFinePointer: true,
      canHover: true,
      hasAnyFinePointer: true,
      hasAnyHover: true,
      hasTouch: false,
      seenMouseEvent: false,
      seenKeyboardEvent: false,
      lastInputType: null,
    }),
    true,
  );

  // 2. Touchscreen Windows/Mac laptop (hasTouch: true, pointer: fine + hover: hover)
  assert.equal(
    detectDesktopMouseKeyboard({
      hasFinePointer: true,
      canHover: true,
      hasAnyFinePointer: true,
      hasAnyHover: true,
      hasTouch: true,
      seenMouseEvent: false,
      seenKeyboardEvent: false,
      lastInputType: 'touch',
    }),
    true,
  );

  // 3. Narrow PC browser / split preview pane (e.g. 640x480 or 1280x720 touchscreen laptop) -> hides joystick, jump & FreeCam touch pads
  for (const [w, h, touch] of [
    [640, 480, false],
    [700, 500, true],
    [1366, 768, true],
    [1440, 900, false],
  ] as const) {
    const pcProfile = classifyViewportDevice(w, h, touch, true);
    assert.equal(pcProfile.deviceMode, 'desktop');
    assert.equal(pcProfile.showTouchControls, false);
    assert.equal(shouldShowFreeCamTouchControls(true, pcProfile.showTouchControls), false);
  }

  // 4. Pure mobile/tablet without mouse/keyboard (pointer: coarse + hover: none)
  assert.equal(
    detectDesktopMouseKeyboard({
      hasFinePointer: false,
      canHover: false,
      hasAnyFinePointer: false,
      hasAnyHover: false,
      hasTouch: true,
      seenMouseEvent: false,
      seenKeyboardEvent: false,
      lastInputType: null,
    }),
    false,
  );
  const mobileProfile = classifyViewportDevice(844, 390, true, false);
  assert.equal(mobileProfile.deviceMode, 'mobile');
  assert.equal(mobileProfile.showTouchControls, true);
  assert.equal(shouldShowFreeCamTouchControls(true, mobileProfile.showTouchControls), true);
  assert.equal(shouldShowFreeCamTouchControls(false, mobileProfile.showTouchControls), false);

  // 5. Dynamic connect & disconnect on an iPad/Android tablet:
  // External mouse + keyboard used -> hides touch controls; tapping screen afterwards -> restores touch controls
  assert.equal(
    detectDesktopMouseKeyboard({
      hasFinePointer: false,
      canHover: false,
      hasAnyFinePointer: true,
      hasAnyHover: true,
      hasTouch: true,
      seenMouseEvent: true,
      seenKeyboardEvent: true,
      lastInputType: 'mouse_keyboard',
    }),
    true,
  );
  assert.equal(
    detectDesktopMouseKeyboard({
      hasFinePointer: false,
      canHover: false,
      hasAnyFinePointer: false,
      hasAnyHover: false,
      hasTouch: true,
      seenMouseEvent: true,
      seenKeyboardEvent: true,
      lastInputType: 'touch',
    }),
    false,
  );
});

test('Regular speakers never trigger cinema screen lock notice, preserve clientId across slot deployment & reload, and personal saves never hijack foreign speakers', async () => {
  const {
    computeCleanRigGainStage,
    createEmptyCharacterSlots,
    deployCharacterSlotAtPosition,
    getSpeakerLockNoticeKey,
    isSpeakerOwner,
    saveRigToCharacterSlot,
    softClipSample,
  } = await import('./catalog');
  const {
    filterOwnedSpeakersAndCablesForPersonalSave,
    resolveOwnedSavedSpeakers,
  } = await import('./saveSystem');

  // 1. Lock notice separation: only deco_outdoor_cinema_screen shows cinemaOwnerOnlyNotice
  assert.equal(getSpeakerLockNoticeKey('deco_outdoor_cinema_screen'), 'cinemaOwnerOnlyNotice');
  assert.equal(getSpeakerLockNoticeKey('deco_led_marquee_sign'), 'ledSignOwnerOnlyNotice');
  assert.equal(getSpeakerLockNoticeKey('deco_led_scrolling_sign'), 'ledSignOwnerOnlyNotice');
  assert.equal(getSpeakerLockNoticeKey('sub_dx_horn'), 'speakerOwnerOnlyNotice');
  assert.equal(getSpeakerLockNoticeKey('amp_wartech_1500'), 'speakerOwnerOnlyNotice');
  assert.equal(getSpeakerLockNoticeKey(undefined), 'speakerOwnerOnlyNotice');

  // 2. Character slot deployment persists clientId so reload keeps edit permission
  let slots = createEmptyCharacterSlots();
  const baseRig = [
    { id: 'slot_sp_1', catalogId: 'sub_dx_horn', ownerId: 'sock_old', clientId: 'cli_me', x: 0, y: 0, z: 0, rotY: 0 },
    { id: 'slot_sp_2', catalogId: 'amp_wartech_1500', ownerId: 'sock_old', clientId: 'cli_me', x: 2, y: 0, z: 0, rotY: 0 },
  ];
  const savedSlot = saveRigToCharacterSlot(slots, 1, baseRig, [], { packFromBuildZone: true });
  assert.equal(savedSlot.ok, true);
  slots = savedSlot.slots;
  const deployed = deployCharacterSlotAtPosition(slots[1], { x: 10, y: 0, z: 10, rotY: 0 }, [], [], 'sock_sess_1', 'cli_me');
  assert.equal(deployed.ok, true);
  assert.equal(deployed.addedSpeakers.length, 2);
  assert.equal(deployed.addedSpeakers[0].clientId, 'cli_me');
  assert.equal(isSpeakerOwner(deployed.addedSpeakers[0], 'sock_reloaded_2', 'cli_me'), true);
  assert.equal(isSpeakerOwner(deployed.addedSpeakers[0], 'sock_other', 'cli_other'), false);

  // 3. Personal save strips foreign players' speakers/cables and reload never steals foreign items
  const foreignSpeaker = {
    id: 'foreign_1',
    catalogId: 'sub_dx_horn',
    ownerId: 'sock_friend',
    clientId: 'cli_friend',
    x: 20,
    y: 0,
    z: 20,
    rotY: 0,
  };
  const legacyLocalSpeaker = {
    id: 'legacy_mine',
    catalogId: 'mid_nexon_turbo_horn',
    ownerId: 'local',
    x: 4,
    y: 0,
    z: 4,
    rotY: 0,
  };
  const mixedSpeakers = [...deployed.addedSpeakers, foreignSpeaker, legacyLocalSpeaker];
  const mixedCables = [
    { id: 'c_mine', fromId: deployed.addedSpeakers[0].id, toId: deployed.addedSpeakers[1].id, ownerId: 'sock_sess_1' },
    { id: 'c_foreign', fromId: deployed.addedSpeakers[0].id, toId: foreignSpeaker.id, ownerId: 'sock_friend' },
  ];

  const personal = filterOwnedSpeakersAndCablesForPersonalSave(mixedSpeakers, mixedCables, 'sock_sess_1', 'cli_me');
  assert.equal(personal.speakers.length, 3);
  assert.equal(personal.speakers.some((s) => s.id === 'foreign_1'), false);
  assert.equal(personal.cables.length, 1);
  assert.equal(personal.cables[0].id, 'c_mine');

  // Even if an older polluted save file contained a foreign speaker with a different clientId, loading refuses to claim it
  const resolvedOnReload = resolveOwnedSavedSpeakers(mixedSpeakers, 'sock_new_session', 'cli_me');
  assert.equal(resolvedOnReload.some((s) => s.id === 'foreign_1'), false);
  assert.equal(resolvedOnReload.length, 3);
  for (const mine of resolvedOnReload) {
    assert.equal(mine.ownerId, 'sock_new_session');
    assert.equal(mine.clientId, 'cli_me');
  }

  // 4. Clean rig gain staging + soft ceiling curve keep peaks distortion-free even at extreme rig boost
  const hotStage = computeCleanRigGainStage({
    loudnessGain: 2.8,
    ampBassDb: 10,
    bassGain: 12,
    subBoost: true,
    midGain: 12,
    trebleGain: 12,
  });
  assert.equal(hotStage.preTrim, 0.42);
  assert.ok(hotStage.driveGain <= 1.56 && hotStage.driveGain >= 0.78);
  assert.ok(hotStage.bassShelfDb <= 10.5);
  assert.equal(softClipSample(0.5), 0.5, 'Signals below soft-knee threshold remain strictly linear');
  assert.ok(Math.abs(softClipSample(4.5)) < 0.98, 'Hard transients cap safely below digital 0dBFS clipping');
  assert.ok(Math.abs(softClipSample(-6.0)) < 0.98);
});

test('Server loading elapsed timer, category progress, world wave calculation, and cancellation handle multi-minute to 5+ hour waits cleanly', async () => {
  const {
    WORLD_STREAM_WAVE_COUNT,
    advanceServerLoadCategory,
    computeServerLoadProgress,
    computeWorldStreamWaveIndex,
    createInitialServerLoadState,
    formatLoadingElapsed,
    runServerConnectAndAssetLoadPipeline,
  } = await import('./worldLoader');

  // Elapsed timer formatting across seconds, minutes, 1 hour, and 5+ hours
  assert.equal(formatLoadingElapsed(0), '00:00');
  assert.equal(formatLoadingElapsed(45_000), '00:45');
  assert.equal(formatLoadingElapsed(125_000), '02:05');
  assert.equal(formatLoadingElapsed(3_665_000), '01:01:05');
  assert.equal(formatLoadingElapsed(18_005_000), '05:00:05');

  let st = createInitialServerLoadState('Thai Sound Arena', '127.0.0.1:3000', 1000);
  assert.equal(computeServerLoadProgress(st), 0);
  st = advanceServerLoadCategory(st, 'server', 1, 1, true);
  st = advanceServerLoadCategory(st, 'fonts', 1, 1, true);
  assert.ok(Math.abs(computeServerLoadProgress(st) - 0.44) < 1e-6);

  assert.equal(computeWorldStreamWaveIndex(0), 0);
  assert.equal(computeWorldStreamWaveIndex(0.5), 4);
  assert.equal(computeWorldStreamWaveIndex(1), WORLD_STREAM_WAVE_COUNT);

  // Full pipeline completes cleanly once server handshake resolves (no premature client timeout)
  const states: string[] = [];
  let resolveServer!: () => void;
  const serverPromise = new Promise<void>((res) => {
    resolveServer = res;
  });
  const pipelinePromise = runServerConnectAndAssetLoadPipeline({
    targetServerName: 'Wat Khok Nao #1',
    targetEndpoint: '127.0.0.1:3000',
    waitForServerHandshake: () => serverPromise,
    onStateChange: (s) => states.push(s.phase),
    minSplashMs: 10,
  });
  resolveServer();
  const doneRes = await pipelinePromise;
  assert.equal(doneRes.ok, true);
  assert.equal(doneRes.cancelled, false);
  assert.equal(doneRes.state.phase, 'streaming_world');
  assert.equal(doneRes.state.categories.server.done, true);
  assert.ok(states.includes('loading_splash'));
  assert.ok(states.includes('streaming_world'));

  // Cancellation aborts wait immediately
  const abortCtrl = new AbortController();
  const neverResolves = new Promise<void>(() => {});
  const cancelledPromise = runServerConnectAndAssetLoadPipeline({
    targetServerName: 'Slow Server',
    targetEndpoint: '10.0.0.5:3000',
    waitForServerHandshake: () => neverResolves,
    onStateChange: () => {},
    signal: abortCtrl.signal,
    minSplashMs: 10,
  });
  abortCtrl.abort();
  const cancelledRes = await cancelledPromise;
  assert.equal(cancelledRes.ok, false);
  assert.equal(cancelledRes.cancelled, true);
});

test('Startup Low/Max graphics gate builds expected quality profiles, persists lock across sessions, and prevents post-confirmation changes', async () => {
  const {
    applyGraphicsSettingsUpdate,
    buildLockedGraphicsSettings,
    persistStoredGraphicsLock,
    readStoredGraphicsLock,
  } = await import('./saveSystem');

  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };

  assert.deepEqual(readStoredGraphicsLock(mockStorage), { locked: false, tier: null });

  const lowProfile = buildLockedGraphicsSettings('low');
  assert.equal(lowProfile.preset, 'low');
  assert.equal(lowProfile.shadows, false);
  assert.equal(lowProfile.resolutionScale, 0.65);

  const maxProfile = buildLockedGraphicsSettings('max');
  assert.equal(maxProfile.preset, 'max');
  assert.equal(maxProfile.shadows, true);
  assert.equal(maxProfile.resolutionScale, 1.0);
  assert.equal(maxProfile.grassDensity, 1.0);
  assert.equal(maxProfile.sunGlare, true);
  assert.equal(maxProfile.antiLagOptimizer, false);

  // Confirming locks graphics permanently in storage
  persistStoredGraphicsLock('max', mockStorage);
  assert.deepEqual(readStoredGraphicsLock(mockStorage), { locked: true, tier: 'max' });

  // Attempted update while locked keeps locked profile intact; unlocked permits update
  const afterLockedAttempt = applyGraphicsSettingsUpdate(maxProfile, lowProfile, true);
  assert.equal(afterLockedAttempt.preset, 'max');
  assert.equal(afterLockedAttempt.shadows, true);

  const afterUnlockedUpdate = applyGraphicsSettingsUpdate(maxProfile, lowProfile, false);
  assert.equal(afterUnlockedUpdate.preset, 'low');
});

test('Expanded Public Park houses twin rotating logo monuments with pink & red floor effects and clear road links', async () => {
  const {
    COMMERCIAL_DISTRICT_LAYOUT,
    PUBLIC_PARK_LAYOUT,
    WAREHOUSE_FOOTPRINT,
    groundHeightAt,
    isPointInsidePublicPark,
  } = await import('./catalog');
  const fs = await import('node:fs');
  const path = await import('node:path');

  assert.ok(PUBLIC_PARK_LAYOUT.radius >= 40, `Expected expanded park radius >= 40m (got ${PUBLIC_PARK_LAYOUT.radius})`);
  assert.equal(isPointInsidePublicPark(PUBLIC_PARK_LAYOUT.spawnX, PUBLIC_PARK_LAYOUT.spawnZ), true);
  assert.equal(isPointInsidePublicPark(PUBLIC_PARK_LAYOUT.logoX, PUBLIC_PARK_LAYOUT.logoZ), true);
  assert.equal(isPointInsidePublicPark(PUBLIC_PARK_LAYOUT.logo2X, PUBLIC_PARK_LAYOUT.logo2Z), true);
  assert.equal(groundHeightAt(PUBLIC_PARK_LAYOUT.spawnX, PUBLIC_PARK_LAYOUT.spawnZ), 0);

  const logoSeparation = Math.hypot(
    PUBLIC_PARK_LAYOUT.logoX - PUBLIC_PARK_LAYOUT.logo2X,
    PUBLIC_PARK_LAYOUT.logoZ - PUBLIC_PARK_LAYOUT.logo2Z,
  );
  assert.ok(logoSeparation >= 12, `Twin logo monuments should be well-separated (${logoSeparation.toFixed(1)}m)`);

  // Must stay well clear of Commercial District and Warehouse
  assert.ok(PUBLIC_PARK_LAYOUT.centerX + PUBLIC_PARK_LAYOUT.radius < COMMERCIAL_DISTRICT_LAYOUT.minX);
  assert.ok(PUBLIC_PARK_LAYOUT.centerX - PUBLIC_PARK_LAYOUT.radius > WAREHOUSE_FOOTPRINT.maxX + 20);

  // Verify worldBuilder wires both 1000149548_27456ccc.png and KuyRai_975ae69a.png
  const worldSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/worldBuilder.ts'), 'utf8');
  assert.ok(worldSrc.includes('1000149548_27456ccc.png'));
  assert.ok(worldSrc.includes('KuyRai_975ae69a.png'));
});

test('All 35 RAHAM speaker drivers and 5 rainbow beat-reactive LED lights are registered in decorations with valid assets & pure animations', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    RAHAM_DRIVER_SPECS,
    SPEAKER_CATALOG,
    computeDriverShowcaseExcursion,
    computeRainbowLedState,
    isAnimatedSpeakerDriverCatalogId,
  } = await import('./catalog');

  const decoItems = SPEAKER_CATALOG.filter((item) => item.category === 'decorations');
  const driverItems = decoItems.filter((item) => isAnimatedSpeakerDriverCatalogId(item.id));
  assert.equal(driverItems.length, 35, `Expected 35 animated RAHAM drivers, got ${driverItems.length}`);

  for (const item of driverItems) {
    assert.ok(item.referenceImage?.endsWith('.webp'), `Expected .webp photo on ${item.id}`);
    const abs = path.resolve(process.cwd(), 'public', item.referenceImage!.replace(/^\//, ''));
    assert.ok(fs.existsSync(abs), `Missing driver photo on disk: ${item.referenceImage}`);
    assert.ok(item.id in RAHAM_DRIVER_SPECS, `Missing RAHAM_DRIVER_SPECS entry for ${item.id}`);
  }

  const rainbowIds = [
    'deco_butterfly_rainbow_led',
    'deco_horizontal_rainbow_led',
    'deco_rainbow_starburst_bar',
    'deco_rainbow_equalizer_wall',
    'deco_rainbow_laser_scanner',
  ];
  for (const id of rainbowIds) {
    const item = decoItems.find((d) => d.id === id);
    assert.ok(item, `Missing rainbow LED decoration ${id}`);
    if (item.referenceImage) {
      const abs = path.resolve(process.cwd(), 'public', item.referenceImage.replace(/^\//, ''));
      assert.ok(fs.existsSync(abs), `Missing rainbow LED photo on disk: ${item.referenceImage}`);
    }
  }

  // Cone excursion responds proportionally to sub/kick (woofer) and high (tweeter)
  const quietWoofer = computeDriverShowcaseExcursion(
    { sub: 0, mid: 0, high: 0, peak: 0, kick: 0, kickHit: false },
    0.4,
    0,
    'woofer',
    18,
  );
  const loudWoofer = computeDriverShowcaseExcursion(
    { sub: 0.92, mid: 0.3, high: 0.2, peak: 0.92, kick: 0.95, kickHit: true },
    0.4,
    0,
    'woofer',
    18,
  );
  assert.ok(loudWoofer.conePulseScale > quietWoofer.conePulseScale);
  assert.ok(Math.abs(loudWoofer.coneOffsetZ) > Math.abs(quietWoofer.coneOffsetZ));

  // Rainbow LED state rotates hue continuously and amplifies on beats
  const rIdle = computeRainbowLedState(
    'butterfly_rainbow',
    0.2,
    0,
    { sub: 0, mid: 0, high: 0, peak: 0, kick: 0, kickHit: false },
  );
  const rLater = computeRainbowLedState(
    'butterfly_rainbow',
    1.1,
    0,
    { sub: 0.88, mid: 0.65, high: 0.4, peak: 0.9, kick: 0.95, kickHit: true },
  );
  assert.notEqual(rIdle.baseHue, rLater.baseHue);
  assert.ok(rLater.brightness > rIdle.brightness);
  assert.ok(rLater.beatBoost >= 0.9);
});

test('All 17 newly mastered AAC (.m4a) tracks exist cleanly within strict byte budgets and are registered in MUSIC_TRACKS', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const expected17Ids = [
    'khao_lue_wa_jao_edm_havana',
    'system_brazil_battle_mode',
    'sia_bali_dj_phet',
    'phone_ringing_soundcheck_sfx',
    'phro_phi_rak_jing_namthip',
    'mak_ai_lai_ili_kaem_live',
    'morlam_ban_satang_pluakdaeng',
    'khao_jam_ver2026_sad',
    'poet_jai_sao_tae_ann',
    'mai_chai_ban_rao_tai_orathai',
    'tha_paeng_ro_jane_jao_kha',
    'lam_tang_wai_jimmy_live2024',
    'lukthung_soft_bass_ep7',
    'loop_bunsunan_asia7',
    'nid_noi_bunsunan_joey',
    'nee_hang_bunsunan_khiankhai',
    'klang_rak_bunsunan',
  ];

  const byId = new Map(MUSIC_TRACKS.map((tr) => [tr.id, tr]));
  let totalBytes = 0;

  for (const id of expected17Ids) {
    const tr = byId.get(id);
    assert.ok(tr, `Missing new track in MUSIC_TRACKS: ${id}`);
    assert.equal(tr.type, 'file');
    assert.ok(tr.url?.startsWith('/assets/aistudio/') && tr.url.endsWith('.m4a'), `Expected .m4a URL for ${id}, got ${tr.url}`);
    const abs = path.resolve(process.cwd(), 'public', tr.url!.replace(/^\//, ''));
    assert.ok(fs.existsSync(abs), `Missing mastered audio file on disk: ${abs}`);
    const size = fs.statSync(abs).size;
    assert.ok(size > 10_000, `Audio file ${id} unexpectedly tiny (${size} bytes)`);
    assert.ok(size <= 6_500_000, `Audio file ${id} exceeds 6.5MB byte cap (${size} bytes)`);
    totalBytes += size;
  }

  assert.ok(
    totalBytes <= 32_000_000,
    `Total size of 17 new mastered tracks (${(totalBytes / 1048576).toFixed(2)} MB) must stay compact (<= 32 MB)`,
  );
});

test('Microphone constraints disable telephony AEC/AGC/NS to preserve media audio and mute stops hardware mic tracks', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { buildMediaFriendlyMicConstraints } = await import('./multiplayer');

  const constraints = buildMediaFriendlyMicConstraints();
  assert.equal(constraints.video, false);
  assert.equal(typeof constraints.audio, 'object');
  const audioCfg = constraints.audio as MediaTrackConstraints;
  assert.equal(audioCfg.echoCancellation, false);
  assert.equal(audioCfg.noiseSuppression, false);
  assert.equal(audioCfg.autoGainControl, false);
  assert.equal(audioCfg.channelCount, 1);

  const mpSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/multiplayer.ts'), 'utf8');
  assert.ok(mpSrc.includes('t.stop()'), 'Muting mic must call track.stop() to release OS call-volume mode');
  assert.ok(mpSrc.includes('this.localStream = null'), 'Muting mic must clear localStream');
});

test('Made-to-Order Thai Restaurant sits far from Vehicle Warehouse with large hall, small stall, separate Entrance/Exit portals, and wrinkled vinyl banner asset', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    MADE_TO_ORDER_RESTAURANT_LAYOUT,
    VEHICLE_WAREHOUSE_LAYOUT,
    isPointInRestaurantDistrict,
    isPointInsideRestaurantHall,
  } = await import('./catalog');

  // Located far (> 250m) from Vehicle Build Warehouse
  const distFromCarWarehouse = Math.hypot(
    MADE_TO_ORDER_RESTAURANT_LAYOUT.centerX - VEHICLE_WAREHOUSE_LAYOUT.centerX,
    MADE_TO_ORDER_RESTAURANT_LAYOUT.centerZ - VEHICLE_WAREHOUSE_LAYOUT.centerZ,
  );
  assert.ok(
    distFromCarWarehouse >= 250,
    `Restaurant (${distFromCarWarehouse.toFixed(1)}m) must be far away from Vehicle Build Warehouse`,
  );

  // Separate unobstructed Entrance (ทางเข้า) & Exit (ทางออก) portals & dual large/small dining zones
  assert.notEqual(
    MADE_TO_ORDER_RESTAURANT_LAYOUT.entranceCenterX,
    MADE_TO_ORDER_RESTAURANT_LAYOUT.exitCenterX,
    'Entrance and Exit portals must be distinct',
  );
  assert.equal(
    isPointInRestaurantDistrict(MADE_TO_ORDER_RESTAURANT_LAYOUT.spawnX, MADE_TO_ORDER_RESTAURANT_LAYOUT.spawnZ),
    true,
  );
  assert.equal(
    isPointInsideRestaurantHall(
      MADE_TO_ORDER_RESTAURANT_LAYOUT.entranceCenterX,
      MADE_TO_ORDER_RESTAURANT_LAYOUT.minZ + 2,
    ),
    true,
  );
  assert.equal(
    isPointInRestaurantDistrict(
      MADE_TO_ORDER_RESTAURANT_LAYOUT.kioskMinX + 2,
      MADE_TO_ORDER_RESTAURANT_LAYOUT.kioskMinZ + 2,
    ),
    true,
  );
  assert.equal(groundHeightAt(MADE_TO_ORDER_RESTAURANT_LAYOUT.spawnX, MADE_TO_ORDER_RESTAURANT_LAYOUT.spawnZ), 0);

  // Vinyl banner image exists and is wired into worldBuilder
  assert.equal(
    MADE_TO_ORDER_RESTAURANT_LAYOUT.bannerImagePath,
    '/assets/aistudio/file_00000000d1dc82118635ab8072d8da00_cb7529ae.png',
  );
  const bannerDiskPath = path.resolve(
    process.cwd(),
    'public/assets/aistudio/file_00000000d1dc82118635ab8072d8da00_cb7529ae.png',
  );
  assert.ok(fs.existsSync(bannerDiskPath), 'Restaurant vinyl banner image must exist in public assets');
  const worldSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/worldBuilder.ts'), 'utf8');
  assert.ok(worldSrc.includes('L.bannerImagePath'));
  assert.ok(worldSrc.includes('ทางเข้า') && worldSrc.includes('ทางออก'));
});

test('Power Amp RMS headroom/overload affects VU climb, red clip LEDs, and overdrive distortion cleanly', async () => {
  const {
    computeAmpChannelVu,
    computeRigPowerAmplification,
  } = await import('./catalog');

  const amp5000a = {
    id: 'amp_1',
    catalogId: 'amp_wartech_5000rms',
    ownerId: 'local',
    x: -2,
    y: 0,
    z: -20,
    rotY: 0,
    ampBands: ['low' as const],
  };
  const amp5000b = {
    id: 'amp_2',
    catalogId: 'amp_wartech_5000rms',
    ownerId: 'local',
    x: -3,
    y: 0,
    z: -20,
    rotY: 0,
    ampBands: ['low' as const],
  };
  // sub_wartech_nexon (1800W) + sub_bandpass_compact (1200W) = 3000W
  // + sub_uacoustic_satuk (2000W) + sub_uacoustic_satuk (2000W) = 7000W
  const sub1800 = { id: 's1800', catalogId: 'sub_wartech_nexon', ownerId: 'local', x: 0, y: 0, z: -20, rotY: 0 };
  const sub1200 = { id: 's1200', catalogId: 'sub_bandpass_compact', ownerId: 'local', x: 1, y: 0, z: -20, rotY: 0 };
  const sub2000a = { id: 's2000a', catalogId: 'sub_uacoustic_satuk', ownerId: 'local', x: 2, y: 0, z: -20, rotY: 0 };
  const sub2000b = { id: 's2000b', catalogId: 'sub_uacoustic_satuk', ownerId: 'local', x: 3, y: 0, z: -20, rotY: 0 };

  const hotMeter = { sub: 0.78, mid: 0.45, high: 0.35, peak: 0.8, kick: 0.75, kickHit: true };

  // Case 1: 5000 RMS Amp vs 3000 RMS Subwoofer (60% load) -> headroom reserve, slow low VU, clean quieter output
  const caseUnder = computeRigPowerAmplification([amp5000a, sub1800, sub1200], []);
  assert.equal(caseUnder.ampTotals.Low, 5000);
  assert.equal(caseUnder.speakerTotals.Low, 3000);
  assert.equal(caseUnder.dominantLoadZone, 'underpowered_headroom');
  assert.equal(caseUnder.overdriveAmount, 0);
  assert.ok(caseUnder.headroomOutputScale < 0.9);
  const vuUnder = computeAmpChannelVu('low', 0.6, hotMeter, false);
  assert.ok(vuUnder.vuLevel < 0.5, `60% load VU (${vuUnder.vuLevel}) should climb below halfway`);
  assert.equal(vuUnder.clip, false);

  // Case 2: 5000 RMS Amp vs 7000 RMS Subwoofer (140% overload) -> VU hits red easily + overdrive clip
  const caseOver = computeRigPowerAmplification([amp5000a, sub1800, sub1200, sub2000a, sub2000b], []);
  assert.equal(caseOver.ampTotals.Low, 5000);
  assert.equal(caseOver.speakerTotals.Low, 7000);
  assert.equal(caseOver.dominantLoadZone, 'overdrive');
  assert.ok(caseOver.overdriveAmount > 0.4);
  const vuOver = computeAmpChannelVu('low', 1.4, hotMeter, false);
  assert.ok(vuOver.vuLevel >= 0.85, `Overdrive VU (${vuOver.vuLevel}) should slam red`);
  assert.equal(vuOver.clip, true);

  // Case 3: Add 2nd 5000 RMS Amp -> ampTotals.Low = 10000 RMS -> 7000 / 10000 = 70% (Optimal clean, no clip!)
  const caseTwoAmps = computeRigPowerAmplification([amp5000a, amp5000b, sub1800, sub1200, sub2000a, sub2000b], []);
  assert.equal(caseTwoAmps.ampTotals.Low, 10000);
  assert.equal(caseTwoAmps.speakerTotals.Low, 7000);
  assert.equal(caseTwoAmps.dominantLoadZone, 'optimal');
  assert.equal(caseTwoAmps.overdriveAmount, 0);
  const vuTwoAmps = computeAmpChannelVu('low', 0.7, hotMeter, false);
  assert.equal(vuTwoAmps.clip, false);
  assert.ok(vuTwoAmps.vuLevel > vuUnder.vuLevel && vuTwoAmps.vuLevel < 0.86);
});

test('Customizable BaseSpeakerDB + SpeakerStackMultiplier follows Log10 stack ceiling and live music dB scaling', async () => {
  const {
    DEFAULT_BASE_SPEAKER_DB,
    DEFAULT_SPEAKER_STACK_MULTIPLIER,
    computeLiveMusicScaledDb,
    computeRigPowerAmplification,
    computeSpeakerStackCeiling,
    getCatalogItem,
    getSingleSpeakerBaseDb,
  } = await import('./catalog');

  assert.equal(DEFAULT_BASE_SPEAKER_DB, 15.0);
  assert.equal(DEFAULT_SPEAKER_STACK_MULTIPLIER, 3.5);

  const sub18 = getCatalogItem('sub_dx_horn')!;
  const loudestSingleDB = getSingleSpeakerBaseDb(sub18, 15.0);
  assert.equal(loudestSingleDB, 16.5);

  assert.equal(computeSpeakerStackCeiling(1, 16.5, 3.5), 16.5);
  assert.equal(computeSpeakerStackCeiling(2, 16.5, 3.5), 17.55);
  assert.equal(computeSpeakerStackCeiling(4, 16.5, 3.5), 18.61);
  assert.equal(computeSpeakerStackCeiling(10, 16.5, 3.5), 20.0);
  assert.equal(computeSpeakerStackCeiling(20, 16.5, 3.5), 21.05);

  const stack4 = [0, 1, 2, 3].map((i) => ({
    id: `stk_${i}`,
    catalogId: 'sub_dx_horn',
    ownerId: 'local',
    x: i * 1.2,
    y: 0,
    z: -20,
    rotY: 0,
  }));
  const defaultRig = computeRigPowerAmplification(stack4, []);
  assert.equal(defaultRig.maxPossibleDB, 18.61);

  // Custom BaseSpeakerDB = 18.0 & SpeakerStackMultiplier = 4.5 boosts ceiling dynamically
  const customRig = computeRigPowerAmplification(stack4, [], {
    baseSpeakerDB: 18.0,
    speakerStackMultiplier: 4.5,
  });
  assert.equal(customRig.loudestSingleSpeakerDB, 19.5);
  assert.ok(customRig.maxPossibleDB > defaultRig.maxPossibleDB);

  // Live music scaled dB rises with music intensity and drops to 0 when silent/paused
  const quietDb = computeLiveMusicScaledDb({
    maxPossibleDB: customRig.maxPossibleDB,
    meter: { sub: 0.01, mid: 0.01, high: 0.01, peak: 0.01 },
    isPlaying: true,
  });
  const loudDb = computeLiveMusicScaledDb({
    maxPossibleDB: customRig.maxPossibleDB,
    meter: { sub: 0.9, mid: 0.6, high: 0.4, peak: 0.9, kick: 0.95 },
    isPlaying: true,
  });
  assert.equal(quietDb, 0);
  assert.ok(loudDb > customRig.maxPossibleDB * 0.7 && loudDb <= customRig.maxPossibleDB);
});

test('Power Amp Split-Channel Dual-Band Multi-Select splits RMS 50/50 and drives independent L/R VU meters', async () => {
  const {
    applyUpdateSpeakerAmpBands,
    computeAmpUnitChannelsVu,
    computeRigPowerAmplification,
    toggleAmpBandSelection,
  } = await import('./catalog');

  // 1. Toggle selection rules
  assert.deepEqual(toggleAmpBandSelection(['low'], 'mid'), ['mid']);
  assert.deepEqual(toggleAmpBandSelection(['mid'], 'high'), ['mid', 'high']);
  // Clicking already selected 'mid' deselects it and restores 100% to 'high'
  assert.deepEqual(toggleAmpBandSelection(['mid', 'high'], 'mid'), ['high']);
  // Clicking 'low' clears dual split mode immediately
  assert.deepEqual(toggleAmpBandSelection(['mid', 'high'], 'low'), ['low']);

  // 2. 5000W Amp in Dual Split [Mid, High] splits 2500 RMS to Mid & 2500 RMS to High
  const ampSplit = {
    id: 'amp_split_1',
    catalogId: 'amp_wartech_5000rms',
    ownerId: 'local',
    x: 0,
    y: 0,
    z: -20,
    rotY: 0,
    ampBands: ['mid' as const, 'high' as const],
  };
  const midLoad = { id: 'mid_1', catalogId: 'mid_tamumi_8inch', ownerId: 'local', x: 1, y: 0, z: -20, rotY: 0 };
  const rig = computeRigPowerAmplification([ampSplit, midLoad], []);
  assert.equal(rig.ampTotals.Mid, 2500);
  assert.equal(rig.ampTotals.High, 2500);
  assert.equal(rig.ampTotals.Low, 0);

  const unit = rig.ampUnits['amp_split_1'];
  assert.ok(unit);
  assert.equal(unit.isSplitDual, true);
  assert.equal(unit.leftChannel.band, 'mid');
  assert.equal(unit.leftChannel.allocatedRms, 2500);
  assert.equal(unit.rightChannel.band, 'high');
  assert.equal(unit.rightChannel.allocatedRms, 2500);

  // Independent L/R VU response: heavy mid signal with silent highs moves L VU strongly while R VU stays low
  const chVu = computeAmpUnitChannelsVu(
    unit,
    { sub: 0.1, mid: 0.85, high: 0.05, peak: 0.8, kick: 0.1 },
    false,
  );
  assert.ok(
    chVu.left.vuLevel > chVu.right.vuLevel * 2,
    `Left (${chVu.left.vuLevel}) should respond strongly to mid while Right (${chVu.right.vuLevel}) stays low`,
  );

  // 3. Switching back via applyUpdateSpeakerAmpBands updates placed speaker cleanly
  const toggled = applyUpdateSpeakerAmpBands([ampSplit], 'amp_split_1', 'mid');
  assert.deepEqual(toggled.updated?.ampBands, ['high']);
});

test('Stacking more power amps progressively increases sub-bass boost, punch, and overdrive distortion', async () => {
  const {
    computeAmpChannelVu,
    computeAmpStackBassAndDistortion,
    computeRigPowerAmplification,
  } = await import('./catalog');

  const makeAmps = (count: number, catalogId = 'amp_wartech_5000rms') =>
    Array.from({ length: count }, (_, i) => ({
      id: `stack_amp_${i}`,
      catalogId,
      ownerId: 'local',
      x: -3 + i * 0.8,
      y: 0,
      z: -20,
      rotY: 0,
      ampBands: ['low' as const],
    }));

  const subs = [
    { id: 'stk_sub_1', catalogId: 'sub_dx_horn', ownerId: 'local', x: 0, y: 0, z: -18, rotY: 0 },
    { id: 'stk_sub_2', catalogId: 'sub_dx_horn', ownerId: 'local', x: 1.5, y: 0, z: -18, rotY: 0 },
  ];

  // Direct stack curve checks
  const s1 = computeAmpStackBassAndDistortion(1, 5000, 5000, 4800);
  const s3 = computeAmpStackBassAndDistortion(3, 15000, 15000, 4800);
  const s6 = computeAmpStackBassAndDistortion(6, 30000, 30000, 4800);
  assert.equal(s1.ampStackDistortion, 0);
  assert.ok(s3.bassShelfBoostDb > s1.bassShelfBoostDb);
  assert.ok(s6.bassShelfBoostDb > s3.bassShelfBoostDb);
  assert.ok(s3.ampStackDistortion > 0);
  assert.ok(s6.ampStackDistortion > s3.ampStackDistortion);

  // Full rig progression across 1 -> 2 -> 3 -> 5 -> 8 amps
  const counts = [1, 2, 3, 5, 8];
  const rigs = counts.map((c) => computeRigPowerAmplification([...makeAmps(c), ...subs], []));

  for (let i = 1; i < rigs.length; i++) {
    assert.ok(
      rigs[i].bassShelfBoostDb > rigs[i - 1].bassShelfBoostDb,
      `Expected ${counts[i]} amps bassShelfBoostDb (${rigs[i].bassShelfBoostDb}) > ${counts[i - 1]} amps (${rigs[i - 1].bassShelfBoostDb})`,
    );
    assert.ok(
      rigs[i].bassPunchBoost > rigs[i - 1].bassPunchBoost,
      `Expected ${counts[i]} amps bassPunchBoost (${rigs[i].bassPunchBoost}) > ${counts[i - 1]} amps (${rigs[i - 1].bassPunchBoost})`,
    );
    assert.ok(
      rigs[i].loudnessGain > rigs[i - 1].loudnessGain,
      `Expected ${counts[i]} amps loudnessGain (${rigs[i].loudnessGain}) > ${counts[i - 1]} amps (${rigs[i - 1].loudnessGain})`,
    );
  }

  // 3, 5, 8 amps progressively climb in stack distortion & combined overdrive without volume ducking
  assert.ok(rigs[2].ampStackDistortion > 0.1);
  assert.ok(rigs[3].ampStackDistortion > rigs[2].ampStackDistortion);
  assert.ok(rigs[4].ampStackDistortion > rigs[3].ampStackDistortion);
  assert.ok(rigs[3].overdriveAmount > rigs[2].overdriveAmount);
  assert.ok(rigs[4].overdriveAmount >= 0.85);
  assert.ok(rigs[2].headroomOutputScale >= 1.0);
  assert.ok(rigs[4].headroomOutputScale >= 1.25);
  assert.equal(rigs[4].dominantLoadZone, 'severe_clip');

  // Heavy 8000W multi-amp stack also drives VU higher and lights red Clip LED
  const hotMeter = { sub: 0.72, mid: 0.4, high: 0.3, peak: 0.75, kick: 0.72, kickHit: true };
  const cleanVu = computeAmpChannelVu('low', 0.4, hotMeter, false, 0);
  const stackedVu = computeAmpChannelVu('low', 0.25, hotMeter, false, rigs[4].ampStackDistortion);
  assert.ok(stackedVu.vuLevel > cleanVu.vuLevel);
  assert.equal(stackedVu.clip, true);
});

test('Unassigned Power Amps keep VU lights off & mute unselected Mid/Horn/High/Low bands, slider -12 mutes band, and low-wattage amps stay clean', async () => {
  const {
    computeAmpUnitChannelsVu,
    computeCleanRigGainStage,
    computeRigPowerAmplification,
    sanitizeAmpBands,
    toggleAmpBandSelection,
  } = await import('./catalog');

  // 1. Newly placed / empty amp starts unassigned ([]) with VU lights completely off and 0W output
  assert.deepEqual(sanitizeAmpBands(undefined, 'amp_wartech_5000rms'), []);
  assert.deepEqual(sanitizeAmpBands([], 'amp_wartech_8000rms'), []);

  const unassignedAmp = {
    id: 'amp_idle_1',
    catalogId: 'amp_wartech_5000rms',
    ownerId: 'local',
    x: -1,
    y: 0,
    z: -20,
    rotY: 0,
    ampBands: [],
  };
  const sub = { id: 'sub_idle_1', catalogId: 'sub_dx_horn', ownerId: 'local', x: 0, y: 0, z: -18, rotY: 0 };
  const mid = { id: 'mid_idle_1', catalogId: 'mid_tamumi_8inch', ownerId: 'local', x: 1, y: 0, z: -18, rotY: 0 };

  const idleRig = computeRigPowerAmplification([unassignedAmp, sub, mid], []);
  assert.equal(idleRig.placedAmpCount, 1);
  assert.equal(idleRig.ampCount, 0);
  assert.equal(idleRig.ampTotalWatts, 0);
  assert.equal(idleRig.loudnessGain, 0);
  assert.deepEqual(idleRig.ampTotals, { Low: 0, Mid: 0, Horn: 0, High: 0 });
  assert.equal(idleRig.ampUnits['amp_idle_1'].isAssigned, false);

  const hotMeter = { sub: 0.92, mid: 0.85, high: 0.78, peak: 0.95, kick: 0.95, kickHit: true };
  const idleVu = computeAmpUnitChannelsVu(idleRig.ampUnits['amp_idle_1'], hotMeter, true, 0.8);
  assert.equal(idleVu.left.vuLevel, 0);
  assert.equal(idleVu.right.vuLevel, 0);
  assert.equal(idleVu.left.clip, false);
  assert.equal(idleVu.right.clip, false);

  // 2. Selecting a band turns it on; clicking the sole active band turns it OFF back to []
  assert.deepEqual(toggleAmpBandSelection([], 'low'), ['low']);
  assert.deepEqual(toggleAmpBandSelection(['low'], 'low'), []);

  // 3. Selecting only Low keeps Mid / Horn / High unpowered (ampTotals = 0) and muted in DSP stage
  const lowOnlyAmp = { ...unassignedAmp, ampBands: ['low' as const] };
  const lowOnlyRig = computeRigPowerAmplification([lowOnlyAmp, sub, mid], []);
  assert.equal(lowOnlyRig.ampCount, 1);
  assert.equal(lowOnlyRig.ampTotals.Low, 5000);
  assert.equal(lowOnlyRig.ampTotals.Mid, 0);
  assert.equal(lowOnlyRig.ampTotals.Horn, 0);
  assert.equal(lowOnlyRig.ampTotals.High, 0);

  const lowOnlyStage = computeCleanRigGainStage({
    loudnessGain: lowOnlyRig.loudnessGain,
    ampBassDb: lowOnlyRig.bassShelfBoostDb,
    bassGain: 4,
    subBoost: true,
    midGain: 2,
    trebleGain: 2,
    lowActive: lowOnlyRig.ampTotals.Low > 0,
    midActive: lowOnlyRig.ampTotals.Mid > 0,
    highActive: lowOnlyRig.ampTotals.Horn + lowOnlyRig.ampTotals.High > 0,
  });
  assert.ok(lowOnlyStage.subBandGain > 1.0);
  assert.equal(lowOnlyStage.midBandGain, 0);
  assert.equal(lowOnlyStage.highBandGain, 0);

  // 4. Sliding Mixer Low / Mid / High all the way down (-12 dB) mutes each respective band cleanly to 0
  const mutedBass = computeCleanRigGainStage({
    loudnessGain: 1.5,
    ampBassDb: 4,
    bassGain: -12,
    subBoost: true,
    midGain: 0,
    trebleGain: 0,
  });
  assert.equal(mutedBass.subBandGain, 0);
  assert.ok(mutedBass.midBandGain > 0);
  assert.ok(mutedBass.highBandGain > 0);

  const mutedMidHigh = computeCleanRigGainStage({
    loudnessGain: 1.5,
    ampBassDb: 4,
    bassGain: 2,
    subBoost: false,
    midGain: -12,
    trebleGain: -12,
  });
  assert.ok(mutedMidHigh.subBandGain > 0);
  assert.equal(mutedMidHigh.midBandGain, 0);
  assert.equal(mutedMidHigh.highBandGain, 0);

  // 5. Low-wattage amp setups (e.g. 1x or 3x 3500W = 10.5kW <= 12.5kW) produce clean output with zero distortion,
  // while higher wattage drives stronger loudness and stacked high-wattage amps produce distortion
  const smallAmps3 = [0, 1, 2].map((i) => ({
    id: `sm_${i}`,
    catalogId: 'amp_dv_88d_3500w',
    ownerId: 'local',
    x: i,
    y: 0,
    z: -20,
    rotY: 0,
    ampBands: ['full_range' as const],
  }));
  const smallRig = computeRigPowerAmplification([...smallAmps3, sub, mid], []);
  assert.equal(smallRig.ampTotalWatts, 10500);
  assert.equal(smallRig.ampStackDistortion, 0);
  assert.equal(smallRig.overdriveAmount, 0);

  const bigAmps4 = [0, 1, 2, 3].map((i) => ({
    id: `bg_${i}`,
    catalogId: 'amp_wartech_8000rms',
    ownerId: 'local',
    x: i,
    y: 0,
    z: -20,
    rotY: 0,
    ampBands: ['full_range' as const],
  }));
  const bigRig = computeRigPowerAmplification([...bigAmps4, sub, mid], []);
  assert.ok(bigRig.loudnessGain > smallRig.loudnessGain);
  assert.ok(bigRig.ampStackDistortion > 0.3);
  assert.ok(bigRig.overdriveAmount > 0.3);
});

test('Speaker Mid/Horn/High modes auto-connect matching amps, isolate 4-band audio, and sanitize manualOpenBands', async () => {
  const {
    applyUpdateSpeakerAmpBands,
    autoConnectMatchingRigCables,
    computeCleanRigGainStage,
    computeRigPowerAmplification,
    getSpeakerEffectiveBands,
    sanitizeMixerState,
  } = await import('./catalog');

  const ampLow = {
    id: 'amp_low_1',
    catalogId: 'amp_wartech_5000rms',
    ownerId: 'local',
    x: -2,
    y: 0,
    z: -20,
    rotY: 0,
    ampBands: ['low' as const],
  };
  const ampHorn = {
    id: 'amp_horn_1',
    catalogId: 'amp_wartech_5000rms',
    ownerId: 'local',
    x: 2,
    y: 0,
    z: -20,
    rotY: 0,
    ampBands: ['horn' as const],
  };
  const ampIdle = {
    id: 'amp_idle_2',
    catalogId: 'amp_wartech_5000rms',
    ownerId: 'local',
    x: 4,
    y: 0,
    z: -20,
    rotY: 0,
    ampBands: [],
  };
  const sub1 = { id: 'sub_1', catalogId: 'sub_dx_horn', ownerId: 'local', x: -2, y: 0, z: -18, rotY: 0 };
  const mid1 = { id: 'mid_1', catalogId: 'mid_tamumi_8inch', ownerId: 'local', x: 2, y: 0, z: -18, rotY: 0 };

  // 1. Default speaker effective bands & switching mid speaker to Horn mode
  assert.deepEqual(getSpeakerEffectiveBands(sub1), ['low']);
  assert.deepEqual(getSpeakerEffectiveBands(mid1), ['mid']);
  const switched = applyUpdateSpeakerAmpBands([ampLow, ampHorn, ampIdle, sub1, mid1], 'mid_1', 'horn');
  assert.deepEqual(switched.updated?.ampBands, ['mid', 'horn']);
  const switchedHornOnly = applyUpdateSpeakerAmpBands(switched.speakers, 'mid_1', 'mid');
  assert.deepEqual(switchedHornOnly.updated?.ampBands, ['horn']);

  const rig = computeRigPowerAmplification(switchedHornOnly.speakers, []);
  assert.equal(rig.speakerTotals.Horn, 750);
  assert.equal(rig.speakerTotals.Mid, 0);

  // 2. Auto-connect links matching amp <-> speaker without duplicates or touching unassigned amp
  const connMid = autoConnectMatchingRigCables(switchedHornOnly.speakers, [], 'mid_1', 'local');
  assert.equal(connMid.added.length, 1);
  assert.equal(connMid.added[0].fromId, 'amp_horn_1');
  assert.equal(connMid.added[0].toId, 'mid_1');

  const connSub = autoConnectMatchingRigCables(switchedHornOnly.speakers, connMid.cables, 'amp_low_1', 'local');
  assert.equal(connSub.added.length, 1);
  assert.equal(connSub.added[0].fromId, 'amp_low_1');
  assert.equal(connSub.added[0].toId, 'sub_1');

  // Re-running doesn't duplicate cables
  const connRepeat = autoConnectMatchingRigCables(switchedHornOnly.speakers, connSub.cables, 'amp_low_1', 'local');
  assert.equal(connRepeat.added.length, 0);

  // 3. 4-band crossover gain stage isolates Horn from Mid and High
  const hornOnlyStage = computeCleanRigGainStage({
    loudnessGain: 1.4,
    ampBassDb: 0,
    bassGain: 0,
    subBoost: false,
    midGain: 0,
    trebleGain: 2,
    lowActive: false,
    midActive: false,
    hornActive: true,
    highActive: false,
  });
  assert.equal(hornOnlyStage.subBandGain, 0);
  assert.equal(hornOnlyStage.midBandGain, 0);
  assert.ok(hornOnlyStage.hornBandGain > 0.8);
  assert.equal(hornOnlyStage.highBandGain, 0);

  // 4. sanitizeMixerState preserves manualOpenBands flags cleanly
  const sanitized = sanitizeMixerState({
    trackId: 'kfw2_noname',
    isPlaying: false,
    masterVolume: 0.85,
    bassGain: 0,
    midGain: 3,
    trebleGain: -12,
    subCrossoverHz: 110,
    highCrossoverHz: 3400,
    subBoost: false,
    manualOpenBands: { low: true, mid: true, high: false },
  });
  assert.deepEqual(sanitized.manualOpenBands, { low: true, mid: true, high: false });
});

test('WARTECH 8000RMS Peak Indicator (Peak Hold) always leads main VU bar and decays slowly on level drop', async () => {
  const {
    computeVuBarWithPeakHold,
    createVuPeakHoldState,
    stepVuPeakHold,
    supportsVuPeakHold,
  } = await import('./catalog');

  assert.equal(supportsVuPeakHold('amp_wartech_8000rms'), true);
  assert.equal(supportsVuPeakHold('amp_wartech_5000rms'), false);

  // 1. On beat spike, Peak Hold jumps strictly ahead of main bar with a visible dark gap
  let state = createVuPeakHoldState();
  state = stepVuPeakHold(state, 0.55, 0.016, 12);
  assert.ok(state.peakLevel > 0.55, 'Peak Hold leads ahead of current VU level');
  assert.ok(state.holdTimer > 0.2, 'Peak Hold starts hold timer on peak');

  const barOnBeat = computeVuBarWithPeakHold(0.55, state.peakLevel, 12, false);
  assert.ok(barOnBeat.litCount >= 5 && barOnBeat.litCount <= 8);
  assert.ok(barOnBeat.peakIndex > barOnBeat.litCount, 'Single floating Peak LED runs ahead of main bar');
  assert.equal(barOnBeat.gapIndex, barOnBeat.litCount, 'Dark gap separates main bar from single floating Peak dot');

  // 2. When audio drops suddenly, Peak Hold holds briefly then slowly glides/decays down
  const peakAtKick = state.peakLevel;
  const duringHold = stepVuPeakHold(state, 0.15, 0.1, 12);
  assert.equal(duringHold.peakLevel, peakAtKick, 'Peak Hold stays frozen during initial hold period');

  // Step past holdTimer and verify slow linear decay while staying above new quiet main bar
  const decaying = stepVuPeakHold(duringHold, 0.15, 0.22, 12);
  const afterSmallDrop = stepVuPeakHold(decaying, 0.15, 0.2, 12);
  assert.ok(afterSmallDrop.peakLevel < peakAtKick, 'Peak Hold decays after hold timer expires');
  assert.ok(afterSmallDrop.peakLevel > 0.45, 'Decay is gradual (slow glide down, not instant snap)');

  // Even during decay over quiet bar, single Peak dot remains clearly separated ahead
  const barDuringDecay = computeVuBarWithPeakHold(0.15, afterSmallDrop.peakLevel, 12, false);
  assert.ok(barDuringDecay.peakIndex > barDuringDecay.litCount + 1);

  // 3. On prolonged silence, Peak Hold eventually decays smoothly back to 0 (LEDs off)
  let silent = afterSmallDrop;
  for (let i = 0; i < 30; i++) {
    silent = stepVuPeakHold(silent, 0, 0.15, 12);
  }
  assert.equal(silent.peakLevel, 0);
  const barIdle = computeVuBarWithPeakHold(0, silent.peakLevel, 12, false);
  assert.equal(barIdle.litCount, 0);
  assert.equal(barIdle.peakIndex, -1);
});

test('Quiet song sections never pump false VU meters while long sustained bass pegs VU hot red realistically', async () => {
  const {
    computeAmpChannelVu,
    computeAmpKickLedIntensities,
    createKickDetectorState,
    shouldSynthesizeFallbackBeat,
    stepKickDetector,
  } = await import('./catalog');

  // 1. Live WebAudio playing quiet section must NOT synthesize fake BPM pulses
  const quietLive = shouldSynthesizeFallbackBeat({
    hasRunningAnalyser: true,
    audioPlaying: true,
    isFileTrack: true,
    peak: 0.004,
    kickEnergy: 0.002,
    msSinceLastHit: 4000,
    beatSec: 0.45,
  });
  assert.equal(quietLive.fullFallback, false);
  assert.equal(quietLive.overdueAssist, false);

  // Quiet noise floor (0.018) stays strictly at 0 VU even on overloaded rig
  const noiseVu = computeAmpChannelVu('low', 1.8, {
    sub: 0.018,
    mid: 0.015,
    high: 0.012,
    peak: 0.018,
    kick: 0.01,
    kickHit: false,
    sustainedSub: 0,
  });
  assert.equal(noiseVu.vuLevel, 0);
  assert.equal(noiseVu.clip, false);

  // 2. Long sustained heavy bass ("เบสลากยาวๆ") builds sustainedSub and pegs VU hot red!
  let kd = createKickDetectorState();
  let lastRes = stepKickDetector(kd, 0.72, 100, 0.03, 0.76);
  kd = lastRes.state;
  for (let i = 1; i <= 12; i++) {
    lastRes = stepKickDetector(kd, 0.7, 100 + i * 30, 0.03, 0.78);
    kd = lastRes.state;
  }
  assert.ok(lastRes.sustainedSub >= 0.7, `Expected sustainedSub to engage on long bass drag (got ${lastRes.sustainedSub})`);

  const sustainedMeter = {
    sub: 0.78,
    mid: 0.25,
    high: 0.15,
    peak: 0.78,
    kick: lastRes.kick,
    kickHit: lastRes.kickHit,
    sustainedSub: lastRes.sustainedSub,
  };
  const sustainedVu = computeAmpChannelVu('low', 0.85, sustainedMeter, false);
  assert.ok(sustainedVu.vuLevel >= 0.94, `Long bass drag should pin VU red (got ${sustainedVu.vuLevel})`);
  assert.equal(sustainedVu.clip, true, 'Long sustained bass holds red clip realistically');

  const sustainedLeds = computeAmpKickLedIntensities(sustainedMeter, 12, true, 1.0, false);
  assert.ok(sustainedLeds[11] > 1.5, 'Top red LED stays lit during sustained bass drag');

  // 3. When long bass stops, sustainedSub decays back to 0 cleanly
  let releaseRes = lastRes;
  for (let i = 0; i < 20; i++) {
    releaseRes = stepKickDetector(releaseRes.state, 0.01, 500 + i * 30, 0.03, 0.01);
  }
  assert.equal(releaseRes.sustainedSub, 0);
});

test('All Power Amp VU meters use the classic Green -> Yellow -> Red LED palette across every segment count', async () => {
  const {
    CLASSIC_VU_GREEN_HEX,
    CLASSIC_VU_YELLOW_HEX,
    CLASSIC_VU_RED_HEX,
    getClassicVuLedPalette,
  } = await import('./catalog');

  const allowed = new Set([CLASSIC_VU_GREEN_HEX, CLASSIC_VU_YELLOW_HEX, CLASSIC_VU_RED_HEX]);
  const expectedCounts: Record<number, { green: number; yellow: number; red: number }> = {
    6: { green: 3, yellow: 2, red: 1 },
    8: { green: 4, yellow: 2, red: 2 },
    10: { green: 5, yellow: 3, red: 2 },
    12: { green: 7, yellow: 3, red: 2 },
  };

  for (const count of [6, 8, 10, 12]) {
    const palette = getClassicVuLedPalette(count);
    assert.equal(palette.length, count, `Expected ${count} LED segments`);
    for (const hex of palette) {
      assert.ok(allowed.has(hex), `Unexpected non-classic VU color 0x${hex.toString(16)}`);
    }

    const { green, yellow, red } = expectedCounts[count];
    assert.deepEqual(
      palette.slice(0, green),
      Array(green).fill(CLASSIC_VU_GREEN_HEX),
      `Segment count ${count} should start with ${green} green LEDs`
    );
    assert.deepEqual(
      palette.slice(green, green + yellow),
      Array(yellow).fill(CLASSIC_VU_YELLOW_HEX),
      `Segment count ${count} should follow with ${yellow} yellow LEDs`
    );
    assert.deepEqual(
      palette.slice(green + yellow),
      Array(red).fill(CLASSIC_VU_RED_HEX),
      `Segment count ${count} should end with ${red} red LEDs`
    );
  }
});

test('Vocal-only singing & pre-music quiet audio never pump VU meters across any amp band while drum flux distinguishes real drums', async () => {
  const {
    computeAmpChannelVu,
    computePercussiveDrumFlux,
    computeSingleBeatBarState,
    isVocalOnlyMeter,
    shouldSynthesizeFallbackBeat,
  } = await import('./catalog');

  // 1. Live WebAudio must never fabricate overdue BPM pulses before/between beats
  const overdueLive = shouldSynthesizeFallbackBeat({
    hasRunningAnalyser: true,
    audioPlaying: true,
    isFileTrack: true,
    peak: 0.72,
    kickEnergy: 0.65,
    msSinceLastHit: 2500,
    beatSec: 0.45,
  });
  assert.equal(overdueLive.fullFallback, false);
  assert.equal(overdueLive.overdueAssist, false);

  // 2. Vocal-only singing (strong mid/high voice, zero bass/drums) stays 0 VU across ALL amp modes
  const vocalOnlyMeter = {
    sub: 0.02,
    mid: 0.88,
    high: 0.65,
    peak: 0.88,
    kick: 0.01,
    kickHit: false,
    drum: 0.02,
    drumHit: false,
    sustainedSub: 0,
    vocalOnly: true,
  };
  assert.equal(isVocalOnlyMeter(vocalOnlyMeter), true);

  for (const band of ['low', 'mid', 'horn', 'high', 'mid_high', 'full_range'] as const) {
    const vu = computeAmpChannelVu(band, 1.4, vocalOnlyMeter, true, 0.5);
    assert.equal(vu.vuLevel, 0, `Band ${band} must remain 0 VU on singing-only audio`);
    assert.equal(vu.clip, false);
  }
  assert.equal(computeSingleBeatBarState(vocalOnlyMeter, true).active, false);

  // 3. Spectral flux rejects steady singing formants (260-1700Hz) vs sharp percussive drum strikes (95-215Hz & 1800-6500Hz)
  const hzPerBin = 23.4375; // 48kHz / 2048 FFT
  const len = 512;
  const prevVocal = new Uint8Array(len);
  const currVocal = new Uint8Array(len);
  for (let i = Math.floor(280 / hzPerBin); i <= Math.ceil(1600 / hzPerBin); i++) {
    prevVocal[i] = 170;
    currVocal[i] = 178; // smooth vocal vibrato change
  }
  const vocalFlux = computePercussiveDrumFlux(currVocal, prevVocal, hzPerBin);
  assert.ok(vocalFlux.vocalBandEnergy > 0.5);
  assert.equal(vocalFlux.drumSnapEnergy, 0, 'Smooth singing vibrato must produce 0 drum snap flux');

  const prevDrum = new Uint8Array(len);
  const currDrum = new Uint8Array(len);
  for (let i = Math.floor(105 / hzPerBin); i <= Math.ceil(205 / hzPerBin); i++) {
    currDrum[i] = 215; // crisp tom/snare body hit
  }
  for (let i = Math.floor(2000 / hzPerBin); i <= Math.ceil(5800 / hzPerBin); i++) {
    currDrum[i] = 175; // broadband snare/stick transient
  }
  const drumFlux = computePercussiveDrumFlux(currDrum, prevDrum, hzPerBin);
  assert.ok(drumFlux.drumSnapEnergy >= 0.65, `Percussive drum hit must spike drumSnapEnergy (got ${drumFlux.drumSnapEnergy})`);
});

test('Drum & bass detector tracks rapid multi-hits (double/triple fills) AND slow sparse drum hits accurately', async () => {
  const {
    computeAmpChannelVu,
    createKickDetectorState,
    stepKickDetector,
  } = await import('./catalog');

  // 1. Rapid multi-hits ("ตีหลายครั้ง") at 85ms intervals even when follow-up hits are slightly softer
  let kd = createKickDetectorState();
  let t = 0;
  for (let i = 0; i < 4; i++) {
    t += 20;
    kd = stepKickDetector(kd, 0.02, t, 0.02, 0.02, 0).state;
  }

  // Hit #1 (0.86) -> valley (0.26) -> Hit #2 (0.68) -> valley (0.24) -> Hit #3 (0.64)
  const h1 = stepKickDetector(kd, 0.86, 120, 0.02, 0.82, 0.72);
  kd = h1.state;
  assert.equal(h1.drumHit, true);

  kd = stepKickDetector(kd, 0.26, 165, 0.02, 0.24, 0.1).state;
  const h2 = stepKickDetector(kd, 0.68, 205, 0.02, 0.62, 0.58);
  kd = h2.state;
  assert.equal(h2.drumHit, true, 'Rapid 2nd hit 85ms later must re-trigger cleanly');

  kd = stepKickDetector(kd, 0.24, 250, 0.02, 0.22, 0.08).state;
  const h3 = stepKickDetector(kd, 0.64, 290, 0.02, 0.58, 0.54);
  kd = h3.state;
  assert.equal(h3.drumHit, true, 'Rapid 3rd hit 85ms later must re-trigger cleanly');
  assert.equal(h3.drumCadence, 'rapid');
  assert.equal(h3.drumHitCount, 3);

  // 2. Slow drum hits ("ตีช้า") spaced 1,400ms apart: decay cleanly to 0 between hits, trigger crisply on isolated hit
  let slowKd = createKickDetectorState();
  const s1 = stepKickDetector(slowKd, 0.58, 1000, 0.02, 0.52, 0.45);
  slowKd = s1.state;
  assert.equal(s1.drumHit, true);

  // 1,350ms quiet gap between slow drum hits
  let midGap = s1;
  for (let ms = 1040; ms <= 2360; ms += 40) {
    midGap = stepKickDetector(midGap.state, 0.015, ms, 0.04, 0.015, 0);
  }
  assert.ok(midGap.drum < 0.03, `Envelope must drop cleanly between slow drum hits (got ${midGap.drum})`);
  const gapVu = computeAmpChannelVu('low', 0.9, {
    sub: 0.015,
    mid: 0.4,
    high: 0.2,
    peak: 0.4,
    kick: midGap.kick,
    kickHit: midGap.kickHit,
    drum: midGap.drum,
    drumHit: midGap.drumHit,
  });
  assert.equal(gapVu.vuLevel, 0, 'VU meter stays still during vocal/quiet gap between slow drum hits');

  // Next slow isolated hit at moderate level (0.26) triggers immediately and classifies as 'slow'
  const s2 = stepKickDetector(midGap.state, 0.26, 2400, 0.04, 0.24, 0.32);
  assert.equal(s2.drumHit, true, 'Slow moderate drum hit 1.4s later must trigger immediately');
  assert.equal(s2.drumCadence, 'slow');
  assert.equal(s2.drumHitCount, 2);
});

test('Intro video holds final frame before welcome voice audio, then fades out only after voice finishes', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    INTRO_HOLD_BEFORE_VOICE_MS,
    INTRO_WELCOME_VOICE_URL,
    getNextIntroVideoStage,
  } = await import('./catalog');

  assert.equal(
    INTRO_WELCOME_VOICE_URL,
    '/assets/aistudio/Generated_Audio_November_28__2026_-_4_53PM_cabad9a5.wav',
  );
  assert.ok(INTRO_HOLD_BEFORE_VOICE_MS >= 600);

  const absVoice = path.resolve(
    process.cwd(),
    'public/assets/aistudio/Generated_Audio_November_28__2026_-_4_53PM_cabad9a5.wav',
  );
  assert.ok(fs.existsSync(absVoice), 'Welcome voice WAV must exist in public/assets/aistudio');
  assert.ok(fs.statSync(absVoice).size > 100000);

  // Stage state machine: video_ended -> holding -> hold_elapsed -> speaking -> voice_ended -> fading -> fade_completed -> done
  assert.equal(getNextIntroVideoStage('playing_video', 'video_ended'), 'holding');
  assert.equal(getNextIntroVideoStage('holding', 'hold_elapsed'), 'speaking');
  assert.equal(getNextIntroVideoStage('speaking', 'voice_ended'), 'fading');
  assert.equal(getNextIntroVideoStage('fading', 'fade_completed'), 'done');

  // Out-of-order events must not skip holding or speaking stages
  assert.equal(getNextIntroVideoStage('playing_video', 'voice_ended'), 'playing_video');
  assert.equal(getNextIntroVideoStage('holding', 'voice_ended'), 'holding');
});

test('Custom Bass Boost (0/10) stays locked until bought in Shop, scales bass DSP/shake, and Settings quick toggles bypass graphics lock', async () => {
  const {
    CUSTOM_BASS_BOOST_MAX_LEVEL,
    CUSTOM_BASS_BOOST_PRICE,
    applyBuyCustomBassBoost,
    clampCustomBassBoostLevel,
    computeCameraBeatEffect,
    computeCleanRigGainStage,
    sanitizeMixerState,
  } = await import('./catalog');
  const { applyGraphicsSettingsUpdate, sanitizeSettings } = await import('./saveSystem');

  // 1. Locked by default: cannot raise level above 0 until purchased
  assert.equal(clampCustomBassBoostLevel(7, false), 0);
  const lockedMixer = sanitizeMixerState({
    trackId: 'macarena_sound_check',
    isPlaying: false,
    masterVolume: 0.85,
    bassGain: 4,
    midGain: 0,
    trebleGain: 2,
    subCrossoverHz: 110,
    highCrossoverHz: 3400,
    subBoost: true,
    customBassBoostUnlocked: false,
    customBassBoostLevel: 9,
  });
  assert.equal(lockedMixer.customBassBoostUnlocked, false);
  assert.equal(lockedMixer.customBassBoostLevel, 0);

  // 2. Purchasing Custom Bass Boost in Shop validates money & prevents double purchase
  const tooPoor = applyBuyCustomBassBoost(CUSTOM_BASS_BOOST_PRICE - 1, false);
  assert.equal(tooPoor.ok, false);

  const bought = applyBuyCustomBassBoost(25000, false);
  assert.equal(bought.ok, true);
  assert.equal(bought.money, 25000 - CUSTOM_BASS_BOOST_PRICE);

  const repeatBuy = applyBuyCustomBassBoost(25000, true);
  assert.equal(repeatBuy.ok, false);

  // 3. Unlocked stepper clamps cleanly 0..10 and boosts sub DSP + beat effect
  assert.equal(clampCustomBassBoostLevel(-3, true), 0);
  assert.equal(clampCustomBassBoostLevel(15, true), CUSTOM_BASS_BOOST_MAX_LEVEL);
  assert.equal(clampCustomBassBoostLevel(6.4, true), 6);

  const unlockedMixer = sanitizeMixerState({
    ...lockedMixer,
    customBassBoostUnlocked: true,
    customBassBoostLevel: 10,
  });
  assert.equal(unlockedMixer.customBassBoostUnlocked, true);
  assert.equal(unlockedMixer.customBassBoostLevel, 10);

  const baseStage = computeCleanRigGainStage({
    loudnessGain: 1.2,
    ampBassDb: 0,
    bassGain: 2,
    subBoost: true,
    customBassBoostLevel: 0,
    midGain: 0,
    trebleGain: 0,
  });
  const customStage = computeCleanRigGainStage({
    loudnessGain: 1.2,
    ampBassDb: 0,
    bassGain: 2,
    subBoost: true,
    customBassBoostLevel: 10,
    midGain: 0,
    trebleGain: 0,
  });
  assert.ok(customStage.bassShelfDb > baseStage.bassShelfDb);
  assert.ok(customStage.subBandGain > baseStage.subBandGain);

  const sampleMeter = { sub: 0.46, mid: 0.3, high: 0.2, peak: 0.5, kick: 0.44, kickHit: false };
  const beatBase = computeCameraBeatEffect(sampleMeter, 1.0, true, true, 1.15, 1.0, false, 0);
  const beatCustom = computeCameraBeatEffect(sampleMeter, 1.0, true, true, 1.15, 1.0, false, 10);
  assert.ok(beatCustom.blurPx > beatBase.blurPx);
  assert.ok(Math.abs(beatCustom.fovDelta) > Math.abs(beatBase.fovDelta));

  // 4. Settings quick toggles (vehicleMuted, cameraShakeBlur, potatoMode) persist & bypass locked graphics tier
  const fallbackSettings = {
    graphics: {
      preset: 'ultra' as const,
      resolutionScale: 1.0,
      shadows: true,
      grassDensity: 1.0,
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
    },
  };
  const baseSettings = sanitizeSettings(
    {
      ...fallbackSettings,
      audio: {
        ...fallbackSettings.audio,
        vehicleMuted: true,
      },
    },
    fallbackSettings,
  );
  assert.equal(baseSettings.audio.vehicleMuted, true);
  assert.equal(baseSettings.graphics.potatoMode, false);

  const afterLockedUpdate = applyGraphicsSettingsUpdate(
    baseSettings.graphics,
    {
      ...baseSettings.graphics,
      preset: 'low',
      resolutionScale: 0.65,
      cameraShakeBlur: false,
      potatoMode: true,
    },
    true,
  );
  assert.equal(afterLockedUpdate.preset, 'ultra', 'Locked startup graphics preset remains unchanged');
  assert.equal(afterLockedUpdate.resolutionScale, 1.0);
  assert.equal(afterLockedUpdate.cameraShakeBlur, false, 'Camera shake toggle updates even when graphics tier is locked');
  assert.equal(afterLockedUpdate.potatoMode, true, 'Potato graphics toggle updates even when graphics tier is locked');
});

test('Burmese Sound category includes 2 new tracks, full Burmese translations have 100% key parity, and Praditcharoen FET-1000A & P.M.2009 Single-Dot Peak Hold behave accurately', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    CATEGORY_LABELS,
    MUSIC_CATEGORY_LABELS,
    MUSIC_TRACKS,
    combineMusicAndMicPeakLevel,
    computePm2009BandPeakInputs,
    computeSingleDotPeakLedIndex,
    getCatalogItem,
    stepSingleDotPeakIndicator,
  } = await import('./catalog');
  const { TRANSLATIONS, pickLangText, t } = await import('./i18n');

  // 1. Burmese Sound tracks exist in catalog & on disk (originally 2 + 4 newly added = 6)
  const burmeseTracks = MUSIC_TRACKS.filter((tr) => tr.category === 'burmese_sound');
  assert.ok(burmeseTracks.length >= 6, 'Expected at least 6 Burmese Sound tracks in burmese_sound category');
  for (const tr of burmeseTracks) {
    assert.ok(tr.url && tr.url.startsWith('/assets/aistudio/'));
    const absMp3 = path.resolve(process.cwd(), 'public', tr.url.slice(1));
    assert.ok(fs.existsSync(absMp3), `Burmese track audio must exist on disk: ${absMp3}`);
    assert.ok(fs.statSync(absMp3).size > 100000);
  }

  // 2. Full Burmese ('my') translation parity across every key in TranslationPack + labels
  const thKeys = Object.keys(TRANSLATIONS.th);
  const myKeys = Object.keys(TRANSLATIONS.my);
  assert.deepEqual(myKeys.sort(), thKeys.sort(), 'TRANSLATIONS.my must define every key in TranslationPack');
  for (const k of thKeys as Array<keyof typeof TRANSLATIONS.th>) {
    assert.ok(typeof t('my', k) === 'string' && t('my', k).trim().length > 0, `Empty 'my' translation for ${String(k)}`);
  }
  assert.ok(MUSIC_CATEGORY_LABELS.burmese_sound.my.trim().length > 0);
  for (const cat of Object.keys(CATEGORY_LABELS) as Array<keyof typeof CATEGORY_LABELS>) {
    assert.ok(CATEGORY_LABELS[cat].my.trim().length > 0, `Missing 'my' category label for ${String(cat)}`);
  }
  assert.equal(pickLangText('my', { th: 'ไทย', en: 'EN', my: 'မြန်မာ' }), 'မြန်မာ');

  // 3. Praditcharoen FET-1000A (amp) & Praditcharoen P.M.2009 (decorations) exist with valid assets
  const fet1000 = getCatalogItem('amp_praditcharoen_fet1000a');
  assert.ok(fet1000);
  assert.equal(fet1000.category, 'amp');
  assert.equal(fet1000.wattage, 2000);
  assert.ok(fet1000.referenceImage);
  assert.ok(fs.existsSync(path.resolve(process.cwd(), 'public', fet1000.referenceImage.slice(1))));

  const pm2009 = getCatalogItem('deco_praditcharoen_pm2009');
  assert.ok(pm2009);
  assert.equal(pm2009.category, 'decorations');
  assert.equal(pm2009.wattage, 0);
  assert.ok(pm2009.referenceImage);
  assert.ok(fs.existsSync(path.resolve(process.cwd(), 'public', pm2009.referenceImage.slice(1))));

  // 4. Single-Dot Peak Hold ("ไฟขีดเดียว"): smooth rise, slow decay, mic-responsive even without music
  const silentIdx = computeSingleDotPeakLedIndex(0, 10);
  assert.equal(silentIdx, -1, 'Silent Peak Hold turns all LEDs off');

  const micOnlyLevel = combineMusicAndMicPeakLevel(0, 0.55, false, true);
  assert.ok(micOnlyLevel > 0.7, 'Active microphone drives Peak Hold even when music is off');

  let state = { peakLevel: 0, holdTimer: 0 };
  state = stepSingleDotPeakIndicator(state, micOnlyLevel, 0.03);
  assert.ok(state.peakLevel > 0.1 && state.peakLevel < micOnlyLevel, 'Peak Hold glides up smoothly without instant 1-frame snap');
  for (let i = 0; i < 12; i++) {
    state = stepSingleDotPeakIndicator(state, micOnlyLevel, 0.03);
  }
  const peakIdx = computeSingleDotPeakLedIndex(state.peakLevel, 10);
  assert.ok(peakIdx >= 6 && peakIdx <= 9, `Single lit dot index climbs cleanly on mic input (got ${peakIdx})`);

  // Slow decay when mic/music drops back to 0
  const held = stepSingleDotPeakIndicator(state, 0, 0.12);
  assert.equal(held.peakLevel, state.peakLevel, 'Holds briefly at peak before gliding down');
  let falling = held;
  for (let i = 0; i < 5; i++) {
    falling = stepSingleDotPeakIndicator(falling, 0, 0.12);
  }
  assert.ok(falling.peakLevel < state.peakLevel && falling.peakLevel > 0.2, 'Glides down slowly after hold window');

  // 5. Rapid upward bounce on drum/kick transients (reaches high LEDs within 3 frames @ 60fps = ~50ms)
  const bandInputs = computePm2009BandPeakInputs(
    { sub: 0.65, mid: 0.55, high: 0.45, peak: 0.85, kick: 0.82, kickHit: true, drum: 0.72, drumHit: true },
    0,
    true,
    false,
  );
  assert.ok(bandInputs[0] >= 0.9, 'LO band surges on kick transient');
  let fastBounce = { peakLevel: 0, holdTimer: 0 };
  for (let f = 0; f < 3; f++) {
    fastBounce = stepSingleDotPeakIndicator(fastBounce, bandInputs[0], 1 / 60);
  }
  const fastIdx = computeSingleDotPeakLedIndex(fastBounce.peakLevel, 10);
  assert.ok(fastIdx >= 6, `P.M.2009 Peak dot must bounce rapidly up >= index 6 within 50ms (got ${fastIdx})`);
});

test('Power Amp ampBands (Low/Mid/Horn/High) persist across save/load, Hotbar Slots 1-4 pack/deploy, and roomSync reconciliation', async () => {
  const {
    applyUpdateSpeakerAmpBands,
    buildCharacterSlotFromCatalogPurchase,
    createEmptyCharacterSlots,
    deployCharacterSlotAtPosition,
    resolveTargetSlotForPurchase,
    saveRigToCharacterSlot,
  } = await import('./catalog');
  const { reconcileInitSpeakersAndCables } = await import('./roomSync');
  const { buildSavePayload, parseSavePayload } = await import('./saveSystem');

  // 1. Smart Hotbar Slot allocation for Stock 1-4 purchases (fills 1 -> 2 -> 3 -> 4 without clobbering)
  let slots = createEmptyCharacterSlots();
  assert.equal(resolveTargetSlotForPurchase(slots, 1), 1);
  slots = { ...slots, 1: buildCharacterSlotFromCatalogPurchase(1, 'amp_wartech_8000rms', 1) };
  assert.equal(resolveTargetSlotForPurchase(slots, 1), 2);
  slots = { ...slots, 2: buildCharacterSlotFromCatalogPurchase(2, 'sub_dx_horn', 4) };
  assert.equal(resolveTargetSlotForPurchase(slots, 1), 3);
  slots = { ...slots, 3: buildCharacterSlotFromCatalogPurchase(3, 'mid_nexon_turbo_horn', 2) };
  assert.equal(resolveTargetSlotForPurchase(slots, 1), 4);
  slots = { ...slots, 4: buildCharacterSlotFromCatalogPurchase(4, 'high_bullet_bar', 2) };
  assert.equal(resolveTargetSlotForPurchase(slots, 2), 2);

  // Verify amp node in purchase slot starts with explicit empty ampBands: []
  assert.deepEqual(slots[1]?.nodes[0]?.ampBands, []);

  // 2. Toggle Low / Mid / Horn / High modes on placed amps and pack/save into Hotbar + SaveSlot
  type PlacedSpeakerT = import('./types').PlacedSpeaker;
  const ampLowBase: PlacedSpeakerT = {
    id: 'amp_persist_low',
    catalogId: 'amp_wartech_8000rms',
    ownerId: 'local',
    clientId: 'cli_self',
    x: 10,
    y: 0,
    z: 10,
    rotY: 0,
    ampBands: [],
  };
  const ampMidHornBase: PlacedSpeakerT = {
    id: 'amp_persist_mh',
    catalogId: 'amp_wartech_5000rms',
    ownerId: 'local',
    clientId: 'cli_self',
    x: 12,
    y: 0,
    z: 10,
    rotY: 0,
    ampBands: [],
  };

  const ampHighBase: PlacedSpeakerT = {
    id: 'amp_persist_high',
    catalogId: 'amp_wartech_1500',
    ownerId: 'local',
    clientId: 'cli_self',
    x: 14,
    y: 0,
    z: 10,
    rotY: 0,
    ampBands: [],
  };

  let speakers: PlacedSpeakerT[] = [ampLowBase, ampMidHornBase, ampHighBase];
  speakers = applyUpdateSpeakerAmpBands(speakers, 'amp_persist_low', 'low').speakers;
  speakers = applyUpdateSpeakerAmpBands(speakers, 'amp_persist_mh', 'mid').speakers;
  speakers = applyUpdateSpeakerAmpBands(speakers, 'amp_persist_mh', 'horn').speakers;
  speakers = applyUpdateSpeakerAmpBands(speakers, 'amp_persist_high', 'high').speakers;

  assert.deepEqual(speakers[0].ampBands, ['low']);
  assert.deepEqual(speakers[1].ampBands, ['mid', 'horn']);
  assert.deepEqual(speakers[2].ampBands, ['high']);

  const savedRig = saveRigToCharacterSlot(slots, 1, speakers, [], { packFromBuildZone: false });
  assert.equal(savedRig.ok, true);
  assert.deepEqual(savedRig.saved?.nodes[0]?.ampBands, ['low']);
  assert.deepEqual(savedRig.saved?.nodes[1]?.ampBands, ['mid', 'horn']);
  assert.deepEqual(savedRig.saved?.nodes[2]?.ampBands, ['high']);

  // 3. Exit & Re-enter persistence (buildSavePayload -> parseSavePayload)
  const defaultMixer = {
    trackId: 'macarena_sound_check',
    isPlaying: false,
    masterVolume: 0.85,
    bassGain: 4.5,
    midGain: 0,
    trebleGain: 2.0,
    subCrossoverHz: 110,
    highCrossoverHz: 3400,
    subBoost: true,
  };
  const defaultSettings = {
    graphics: {
      preset: 'high' as const,
      resolutionScale: 1,
      shadows: true,
      grassDensity: 0.85,
      sunGlare: true,
      antiLagOptimizer: true,
      cameraShakeBlur: true,
    },
    audio: {
      masterVolume: 0.85,
      bgmVolume: 0.34,
      rigVolume: 0.9,
      voiceVolume: 0.9,
      muted: false,
    },
    controls: {
      mouseSensitivity: 1,
      invertY: false,
      keyForward: 'KeyW',
      keyBackward: 'KeyS',
      keyLeft: 'KeyA',
      keyRight: 'KeyD',
      keyJump: 'Space',
      keySprint: 'ShiftLeft',
      keyVoice: 'KeyV',
    },
  };

  const payload = buildSavePayload({
    slotId: 'auto',
    money: 50000,
    inventory: { sub_dx_horn: 4 },
    characterSlots: savedRig.slots,
    speakers,
    cables: [],
    mixer: defaultMixer,
    weatherMode: 'auto',
    settings: defaultSettings,
    playerTransform: { x: 128, y: 0, z: 125, rotY: 0 },
  });
  const parsed = parseSavePayload(JSON.stringify(payload), 'auto', defaultMixer, defaultSettings);
  assert.ok(parsed);
  assert.deepEqual(parsed.speakers[0].ampBands, ['low']);
  assert.deepEqual(parsed.speakers[1].ampBands, ['mid', 'horn']);
  assert.deepEqual(parsed.speakers[2].ampBands, ['high']);
  assert.deepEqual(parsed.characterSlots?.[1]?.nodes[0]?.ampBands, ['low']);
  assert.deepEqual(parsed.characterSlots?.[1]?.nodes[1]?.ampBands, ['mid', 'horn']);
  assert.deepEqual(parsed.characterSlots?.[1]?.nodes[2]?.ampBands, ['high']);

  // Deploying saved Hotbar slot at another location preserves ampBands
  const deployed = deployCharacterSlotAtPosition(
    parsed.characterSlots?.[1],
    { x: 132, y: 0, z: 120, rotY: 0 },
    [],
    [],
    'local',
    'cli_self',
  );
  assert.equal(deployed.ok, true);
  assert.deepEqual(deployed.addedSpeakers[0].ampBands, ['low']);
  assert.deepEqual(deployed.addedSpeakers[1].ampBands, ['mid', 'horn']);
  assert.deepEqual(deployed.addedSpeakers[2].ampBands, ['high']);

  // 4. roomSync solo & multiplayer reconciliation keeps local ampBands and detects server drift
  const staleServerSpeakers = parsed.speakers.map((s) => ({ ...s, ampBands: [] }));
  const soloSync = reconcileInitSpeakersAndCables({
    localSpeakers: parsed.speakers,
    localCables: [],
    serverSpeakers: staleServerSpeakers,
    serverCables: [],
    clearedSpeakerIds: new Set(),
    roomPlayerCount: 1,
    selfClientId: 'cli_self',
  });
  assert.equal(soloSync.shouldReplaceServerRoom, true, 'Solo reconnect pushes updated ampBands back to server');
  assert.deepEqual(soloSync.speakers[0].ampBands, ['low']);
  assert.deepEqual(soloSync.speakers[1].ampBands, ['mid', 'horn']);
  assert.deepEqual(soloSync.speakers[2].ampBands, ['high']);

  const remoteFriendAmp = {
    id: 'amp_friend_1',
    catalogId: 'amp_wartech_8000rms',
    ownerId: 'p_friend',
    clientId: 'cli_friend',
    x: 140,
    y: 0,
    z: 120,
    rotY: 0,
    ampBands: ['horn' as const],
  };
  const mpSync = reconcileInitSpeakersAndCables({
    localSpeakers: parsed.speakers,
    localCables: [],
    serverSpeakers: [...staleServerSpeakers, remoteFriendAmp],
    serverCables: [],
    clearedSpeakerIds: new Set(),
    roomPlayerCount: 2,
    selfClientId: 'cli_self',
  });
  assert.equal(mpSync.updatedOnServerSpeakers.length, 3, 'Multiplayer reconnect flags owned amps with updated ampBands');
  const mergedFriend = mpSync.speakers.find((s) => s.id === 'amp_friend_1');
  assert.deepEqual(mergedFriend?.ampBands, ['horn'], 'Multiplayer merge preserves remote player ampBands');
});

test('P.M.2009 Peak Hold separates LO (drums/bass), ML (music), MH (vocals), and HI (shaker)', async () => {
  const {
    computePm2009BandPeakInputs,
    computePm2009SpectralBands,
  } = await import('./catalog');

  const hzPerBin = 23.4375; // 48 kHz / 2048 FFT
  const len = 700; // covers up to ~16.4 kHz

  // 1. Singing-only voice (400-2200 Hz formants): MH vocalEnergy spikes while ML musicEnergy & HI shakerEnergy stay 0
  const prevSinging = new Uint8Array(len);
  const currSinging = new Uint8Array(len);
  for (let i = Math.floor(450 / hzPerBin); i <= Math.ceil(2100 / hzPerBin); i++) {
    prevSinging[i] = 175;
    currSinging[i] = 185;
  }
  const singingBands = computePm2009SpectralBands(currSinging, prevSinging, hzPerBin);
  assert.ok(singingBands.vocalEnergy >= 0.65, `MH must detect singing formants (got ${singingBands.vocalEnergy})`);
  assert.equal(singingBands.musicEnergy, 0, 'Acapella singing must not trigger ML instrument band');
  assert.equal(singingBands.shakerEnergy, 0, 'Acapella singing must not trigger HI shaker band');

  // 2. Instrumental music bed (120-400 Hz chord/guitar/keyboard + 420-1200 Hz chord onset): ML musicEnergy spikes
  const prevInst = new Uint8Array(len);
  const currInst = new Uint8Array(len);
  for (let i = Math.floor(120 / hzPerBin); i <= Math.ceil(380 / hzPerBin); i++) {
    prevInst[i] = 60;
    currInst[i] = 195;
  }
  for (let i = Math.floor(450 / hzPerBin); i <= Math.ceil(1200 / hzPerBin); i++) {
    prevInst[i] = 20;
    currInst[i] = 135;
  }
  const instBands = computePm2009SpectralBands(currInst, prevInst, hzPerBin);
  assert.ok(instBands.musicEnergy >= 0.65, `ML must detect music accompaniment (got ${instBands.musicEnergy})`);
  assert.equal(instBands.shakerEnergy, 0, 'Mid-low instruments alone must not trigger HI shaker');

  // 3. Shaker / maraca / hi-hat rhythmic shake (4500-13000 Hz transient): HI shakerEnergy spikes strongly
  const prevShake = new Uint8Array(len);
  const currShake = new Uint8Array(len);
  for (let i = Math.floor(4800 / hzPerBin); i <= Math.ceil(12800 / hzPerBin); i++) {
    prevShake[i] = 15;
    currShake[i] = 190;
  }
  const shakerBands = computePm2009SpectralBands(currShake, prevShake, hzPerBin);
  assert.ok(shakerBands.shakerEnergy >= 0.75, `HI must surge on shaker shake transients (got ${shakerBands.shakerEnergy})`);
  assert.equal(shakerBands.musicEnergy, 0, 'Pure shaker shake must not spill into ML music');
  assert.equal(shakerBands.vocalEnergy, 0, 'Pure shaker shake must not spill into MH vocals');

  // 4. Band routing via computePm2009BandPeakInputs:
  //    (a) Vocal-only moment: LO = 0, ML = 0, MH >= 0.75, HI = 0
  const vocalOnlyInputs = computePm2009BandPeakInputs(
    {
      sub: 0,
      mid: 0,
      high: 0,
      peak: 0,
      kick: 0,
      kickHit: false,
      drum: 0,
      drumHit: false,
      vocalOnly: true,
      music: 0,
      vocal: 0.78,
      shaker: 0,
    },
    0,
    true,
    false,
  );
  assert.equal(vocalOnlyInputs[0], 0, 'LO stays 0 during vocal-only singing');
  assert.equal(vocalOnlyInputs[1], 0, 'ML stays 0 during acapella singing');
  assert.ok(vocalOnlyInputs[2] >= 0.75, `MH bounces strongly on singing (got ${vocalOnlyInputs[2]})`);
  assert.equal(vocalOnlyInputs[3], 0, 'HI stays 0 without shakers');

  //    (b) Shaker + Bass/Drum hit (no singing): LO & HI surge while MH stays quiet
  const bassAndShakerInputs = computePm2009BandPeakInputs(
    {
      sub: 0.76,
      mid: 0.2,
      high: 0.8,
      peak: 0.85,
      kick: 0.84,
      kickHit: true,
      drum: 0.6,
      drumHit: true,
      vocalOnly: false,
      music: 0.52,
      vocal: 0.04,
      shaker: 0.84,
    },
    0,
    true,
    false,
  );
  assert.ok(bassAndShakerInputs[0] >= 0.9, `LO surges on kick/bass (got ${bassAndShakerInputs[0]})`);
  assert.ok(bassAndShakerInputs[1] >= 0.55, `ML tracks music instruments (got ${bassAndShakerInputs[1]})`);
  assert.ok(bassAndShakerInputs[2] < 0.1, `MH stays quiet when no vocals (got ${bassAndShakerInputs[2]})`);
  assert.ok(bassAndShakerInputs[3] >= 0.9, `HI surges on shaker transients (got ${bassAndShakerInputs[3]})`);

  //    (c) Live mic input peaks MH (vocals) strongest
  const micInputs = computePm2009BandPeakInputs(
    { sub: 0, mid: 0, high: 0, peak: 0 },
    0.55,
    false,
    true,
  );
  assert.ok(micInputs[2] > micInputs[1] && micInputs[1] > micInputs[0], 'Live mic drives MH vocal band strongest');
});

test('All 7 newly uploaded MP3 tracks exist on disk and are categorized cleanly in MUSIC_TRACKS', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { MUSIC_TRACKS } = await import('./catalog');

  const expectedTracks: Array<{ id: string; category: 'soundcheck' | 'lukthung' }> = [
    { id: 'yipun_ma_laeo_pao_remix', category: 'soundcheck' },
    { id: 'battle_mix_dj_min_thu', category: 'soundcheck' },
    { id: 'shafa_audio_obat_ngamuk', category: 'soundcheck' },
    { id: 'lamphun_7_provinces_bass_100m', category: 'soundcheck' },
    { id: 'el_gallinero_djtal_uts', category: 'soundcheck' },
    { id: 'jeng_sound_remix_114', category: 'soundcheck' },
    { id: 'khuen_wan_loy_krathong_won_mae_khongkha', category: 'lukthung' },
  ];

  const byId = new Map(MUSIC_TRACKS.map((tr) => [tr.id, tr]));
  assert.equal(new Set(MUSIC_TRACKS.map((tr) => tr.id)).size, MUSIC_TRACKS.length);

  for (const exp of expectedTracks) {
    const tr = byId.get(exp.id);
    assert.ok(tr, `Missing new track in MUSIC_TRACKS: ${exp.id}`);
    assert.equal(tr.category, exp.category);
    assert.equal(tr.type, 'file');
    assert.ok(tr.url && tr.url.startsWith('/assets/aistudio/'));
    const absPath = path.resolve(process.cwd(), 'public', tr.url.slice(1));
    assert.ok(fs.existsSync(absPath), `Audio asset missing on disk: ${absPath}`);
    assert.ok(fs.statSync(absPath).size > 500000);
  }
});

test('Selling old speakers, building new speakers, and packing into Hotbar Slot / Inventory never resurrects or stacks old/foreign speakers', async () => {
  const {
    WAREHOUSE_BUILD_ZONE,
    applyBuyToInventory,
    applyDeleteSpeaker,
    applyPackAllSpeakersToInventory,
    applyPlaceFromInventory,
    applySellFromInventory,
    createEmptyCharacterSlots,
    deployCharacterSlotAtPosition,
    saveRigToCharacterSlot,
  } = await import('./catalog');

  let money = 40000;
  let inventory: Record<string, number> = {};
  let speakers: Array<import('./types').PlacedSpeaker> = [];
  let cables: Array<import('./types').CableConnection> = [];
  let slots = createEmptyCharacterSlots();

  // 1. Buy old speaker -> place -> sell old speaker
  const buyOld = applyBuyToInventory(money, inventory, 'sub_dx_horn', 1);
  assert.equal(buyOld.ok, true);
  money = buyOld.money;
  inventory = buyOld.inventory;

  const oldSp: import('./types').PlacedSpeaker = {
    id: 'sp_old_sold_1',
    catalogId: 'sub_dx_horn',
    ownerId: 'sock_me',
    clientId: 'cli_me',
    x: WAREHOUSE_BUILD_ZONE.centerX,
    y: WAREHOUSE_BUILD_ZONE.floorY,
    z: WAREHOUSE_BUILD_ZONE.centerZ,
    rotY: 0,
  };
  const placeOld = applyPlaceFromInventory(inventory, speakers, oldSp);
  assert.equal(placeOld.ok, true);
  inventory = placeOld.inventory;
  speakers = placeOld.speakers;

  const delOld = applyDeleteSpeaker(money, speakers, cables, oldSp.id);
  assert.ok(delOld.refund > 0);
  money = delOld.money;
  speakers = delOld.speakers;
  cables = delOld.cables;
  assert.equal(speakers.length, 0);
  assert.equal(slots[1], null, 'Buying/placing/selling never pollutes Hotbar Slots 1-4');

  // 2. Buy new speakers -> place inside & outside build zone (plus a friend's foreign speaker nearby)
  const buyNew = applyBuyToInventory(money, inventory, 'mid_nexon_turbo_horn', 2);
  assert.equal(buyNew.ok, true);
  money = buyNew.money;
  inventory = buyNew.inventory;

  const newInside: import('./types').PlacedSpeaker = {
    id: 'sp_new_inside',
    catalogId: 'mid_nexon_turbo_horn',
    ownerId: 'sock_me',
    clientId: 'cli_me',
    x: WAREHOUSE_BUILD_ZONE.centerX + 1,
    y: WAREHOUSE_BUILD_ZONE.floorY,
    z: WAREHOUSE_BUILD_ZONE.centerZ,
    rotY: 0,
  };
  const newOutside: import('./types').PlacedSpeaker = {
    id: 'sp_new_outside',
    catalogId: 'mid_nexon_turbo_horn',
    ownerId: 'sock_me',
    clientId: 'cli_me',
    x: 40,
    y: 0,
    z: 60,
    rotY: 0,
  };
  const foreignSpeaker: import('./types').PlacedSpeaker = {
    id: 'sp_friend_foreign',
    catalogId: 'sub_w_bin',
    ownerId: 'sock_friend',
    clientId: 'cli_friend',
    x: WAREHOUSE_BUILD_ZONE.centerX - 2,
    y: WAREHOUSE_BUILD_ZONE.floorY,
    z: WAREHOUSE_BUILD_ZONE.centerZ,
    rotY: 0,
  };

  let p1 = applyPlaceFromInventory(inventory, speakers, newInside);
  assert.equal(p1.ok, true);
  let p2 = applyPlaceFromInventory(p1.inventory, p1.speakers, newOutside);
  assert.equal(p2.ok, true);
  inventory = p2.inventory;
  speakers = [...p2.speakers, foreignSpeaker];

  // 3. Pack all owned speakers into Hotbar Slot 1: packs BOTH owned speakers, leaves friend's speaker untouched, zero old sold items
  const packedSlot = saveRigToCharacterSlot(slots, 1, speakers, cables, {
    packFromBuildZone: true,
    packAllOwned: true,
    ownerId: 'sock_me',
    clientId: 'cli_me',
  });
  assert.equal(packedSlot.ok, true);
  assert.equal(packedSlot.packedIds.length, 2);
  assert.deepEqual(packedSlot.packedIds.sort(), ['sp_new_inside', 'sp_new_outside']);
  assert.equal(packedSlot.saved?.nodes.length, 2);
  assert.ok(packedSlot.saved?.nodes.every((n) => n.catalogId === 'mid_nexon_turbo_horn'));
  assert.deepEqual(
    packedSlot.speakers.map((s) => s.id),
    ['sp_friend_foreign'],
  );

  // 4. Deploy packed slot -> pack all owned speakers back into Backpack Inventory -> sell 1 from Inventory
  const deployed = deployCharacterSlotAtPosition(
    packedSlot.saved,
    { x: 100, y: 0, z: 100, rotY: 0 },
    packedSlot.speakers,
    packedSlot.cables,
    'sock_me',
    'cli_me',
  );
  assert.equal(deployed.ok, true);
  assert.equal(deployed.addedSpeakers.length, 2);
  assert.ok(deployed.addedSpeakers.every((s) => s.catalogId === 'mid_nexon_turbo_horn'));

  const packAll = applyPackAllSpeakersToInventory(
    inventory,
    deployed.speakers,
    deployed.cables,
    'sock_me',
    'cli_me',
  );
  assert.equal(packAll.ok, true);
  assert.equal(packAll.packedCount, 2);
  assert.equal(packAll.inventory['mid_nexon_turbo_horn'], 2);
  assert.equal(packAll.inventory['sub_dx_horn'] ?? 0, 0);
  assert.deepEqual(
    packAll.speakers.map((s) => s.id),
    ['sp_friend_foreign'],
  );

  const soldInv1 = applySellFromInventory(money, packAll.inventory, 'mid_nexon_turbo_horn', 1);
  assert.equal(soldInv1.ok, true);
  assert.equal(soldInv1.soldQuantity, 1);
  assert.equal(soldInv1.inventory['mid_nexon_turbo_horn'], 1);

  const soldInv2 = applySellFromInventory(soldInv1.money, soldInv1.inventory, 'mid_nexon_turbo_horn', 1);
  assert.equal(soldInv2.ok, true);
  assert.equal(soldInv2.inventory['mid_nexon_turbo_horn'], undefined);
});

test('strict live-peer ownership blocks cross-player deletion even on shared clientId, legacy foreign saves stay isolated, and overhead speaking mic bounces smoothly', async () => {
  const { isSpeakerOwner } = await import('./catalog');
  const {
    filterOwnedSpeakersAndCablesForPersonalSave,
    resolveOwnedSavedSpeakers,
  } = await import('./saveSystem');
  const { computeSpeakingMicBounceOffset, SPEAKING_MIC_BASE_Y } = await import('./characterModel');

  // 1. Live online peer protection: even if a second window ever shared clientId, active peer ownerId blocks edits/deletes
  const liveFriendSp = {
    id: 'sp_friend_live',
    catalogId: 'sub_dx_horn',
    ownerId: 'p_friend_online',
    clientId: 'cli_collided',
    x: 0,
    y: 0,
    z: 0,
    rotY: 0,
  };
  const onlinePeers = new Set(['p_me_online', 'p_friend_online']);
  assert.equal(
    isSpeakerOwner(liveFriendSp, 'p_me_online', 'cli_collided', onlinePeers),
    false,
    'Active online peer speaker must NEVER be editable/deletable by another online player',
  );
  // After reload (old session p_prev_offline is NOT in onlinePeers), clientId reclaim still works for own rig
  const myOldSessionSp = { ...liveFriendSp, ownerId: 'p_prev_offline', clientId: 'cli_me' };
  assert.equal(
    isSpeakerOwner(myOldSessionSp, 'p_me_online', 'cli_me', onlinePeers),
    true,
    'Own disconnected previous-session speaker with matching clientId remains editable after reload',
  );

  // 2. Legacy foreign speaker without clientId is never claimed into personal saves
  const legacyForeignNoClient = {
    id: 'sp_legacy_foreign',
    catalogId: 'amp_wartech_1500',
    ownerId: 'p_some_friend',
    x: 4,
    y: 0,
    z: 4,
    rotY: 0,
  };
  const personalFiltered = filterOwnedSpeakersAndCablesForPersonalSave(
    [legacyForeignNoClient],
    [],
    'p_me_online',
    'cli_me',
  );
  assert.equal(personalFiltered.speakers.length, 0);

  const reloadResolved = resolveOwnedSavedSpeakers([legacyForeignNoClient], 'p_me_online', 'cli_me');
  assert.equal(reloadResolved.length, 0);

  // 3. Speaking overhead mic bounce helper oscillates cleanly up and down above nameplate
  assert.ok(SPEAKING_MIC_BASE_Y > 2.5);
  const y0 = computeSpeakingMicBounceOffset(0);
  const yPeak = computeSpeakingMicBounceOffset(Math.PI / 7.2);
  const yReturn = computeSpeakingMicBounceOffset((2 * Math.PI) / 7.2);
  assert.ok(Math.abs(y0) < 1e-6);
  assert.ok(Math.abs(yPeak - 0.14) < 1e-4, `Expected peak bounce ~0.14m, got ${yPeak}`);
  assert.ok(Math.abs(yReturn) < 1e-4, `Expected full cycle return ~0, got ${yReturn}`);
});

test('UGY25KS generator, SA H-514 MD 21" horn, bass-driven black exhaust smoke, and realistic Mixer EQ -> all Power Amp VU sync', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    GENERATOR_AUDIBLE_RADIUS_M,
    computeAmpChannelVu,
    computeCleanRigGainStage,
    computeEqBandMeterMultipliers,
    computeGeneratorExhaustSmokeIntensity,
    computeGeneratorSpatialGain,
    getCatalogItem,
    getSpeakerDefaultBands,
  } = await import('./catalog');

  // 1. Catalog registration & uploaded reference media assets exist on disk
  const gen = getCatalogItem('deco_ugy25ks_generator');
  const saHorn = getCatalogItem('mid_sa_h514md_horn');
  assert.ok(gen && gen.category === 'decorations', 'UGY25KS generator must be in decorations category');
  assert.ok(saHorn && saHorn.category === 'mid', 'SA H-514 MD horn must be in mid category');
  assert.deepEqual(getSpeakerDefaultBands('mid_sa_h514md_horn'), ['mid', 'horn']);
  assert.equal(
    fs.existsSync(path.resolve(process.cwd(), 'public/assets/aistudio/IMG_0870_d357dd36.webp')),
    true,
  );
  assert.equal(
    fs.existsSync(path.resolve(process.cwd(), 'public/assets/aistudio/l3hrja-running-generator-163754_685ceeb7.mp3')),
    true,
  );
  assert.equal(
    fs.existsSync(path.resolve(process.cwd(), 'public/assets/aistudio/IMG_0871_ca6f462a.jpeg')),
    true,
  );

  // 2. Generator spatial engine sound radius & mute handling
  const genPos = [{ x: 10, z: -20 }];
  assert.equal(
    computeGeneratorSpatialGain({ listenerX: 11, listenerZ: -20, generators: genPos, inGameplay: true }),
    1,
  );
  const midDistGain = computeGeneratorSpatialGain({
    listenerX: 10 + GENERATOR_AUDIBLE_RADIUS_M * 0.5,
    listenerZ: -20,
    generators: genPos,
    inGameplay: true,
  });
  assert.ok(midDistGain > 0.1 && midDistGain < 0.6);
  assert.equal(
    computeGeneratorSpatialGain({
      listenerX: 10 + GENERATOR_AUDIBLE_RADIUS_M + 2,
      listenerZ: -20,
      generators: genPos,
      inGameplay: true,
    }),
    0,
  );
  assert.equal(
    computeGeneratorSpatialGain({ listenerX: 10, listenerZ: -20, generators: genPos, inGameplay: true, muted: true }),
    0,
  );

  // 3. Generator black diesel exhaust smoke scales strictly with bass heaviness
  const heavySmoke = computeGeneratorExhaustSmokeIntensity({
    bassLevel: 0.78,
    kickLevel: 0.85,
    sustainedSub: 0.55,
    bassGainDb: 9,
    bassBoostActive: true,
    customBassBoostLevel: 6,
    isPlaying: true,
  });
  const lightSmoke = computeGeneratorExhaustSmokeIntensity({
    bassLevel: 0.22,
    kickLevel: 0.2,
    bassGainDb: -4,
    isPlaying: true,
  });
  const mutedBassSmoke = computeGeneratorExhaustSmokeIntensity({
    bassLevel: 0.8,
    kickLevel: 0.9,
    bassGainDb: -12,
    lowBandMuted: true,
    isPlaying: true,
  });
  const idleSmoke = computeGeneratorExhaustSmokeIntensity({
    bassLevel: 0.8,
    kickLevel: 0.9,
    bassGainDb: 6,
    isPlaying: false,
  });
  assert.ok(heavySmoke.intensity > 0.85 && heavySmoke.darkness > 0.85 && heavySmoke.spawnRatePerSec > 18);
  assert.ok(lightSmoke.intensity < heavySmoke.intensity * 0.35);
  assert.equal(mutedBassSmoke.intensity, 0);
  assert.equal(mutedBassSmoke.spawnRatePerSec, 0);
  assert.equal(idleSmoke.intensity, 0);

  // 4. Mixer EQ Bass/Mid/Treble cut, mute, and boost drive gain stage AND every Power Amp VU band realistically
  const rawMeter = { sub: 0.62, mid: 0.58, high: 0.54, peak: 0.68, kick: 0.72, kickHit: true, drum: 0.65, drumHit: true };

  // Mute Bass -> Low amp goes dark while Mid & High amps keep reacting
  const eqNoBass = computeEqBandMeterMultipliers({
    masterVolume: 0.9,
    bassGain: -12,
    midGain: 4,
    trebleGain: 4,
  });
  assert.equal(eqNoBass.bassMuted, true);
  assert.equal(eqNoBass.subMult, 0);
  const meterNoBass = {
    ...rawMeter,
    sub: rawMeter.sub * eqNoBass.subMult,
    kick: rawMeter.kick * eqNoBass.kickMult,
    mid: rawMeter.mid * eqNoBass.midMult,
    high: rawMeter.high * eqNoBass.highMult,
    drum: rawMeter.drum * eqNoBass.drumSnapMult,
  };
  assert.equal(computeAmpChannelVu('low', 0.85, meterNoBass).vuLevel, 0);
  assert.ok(computeAmpChannelVu('mid', 0.85, meterNoBass).vuLevel > 0.45);
  assert.ok(computeAmpChannelVu('high', 0.85, meterNoBass).vuLevel > 0.45);

  // Mute Mid -> Mid amp goes dark while Low & High amps keep reacting
  const eqNoMid = computeEqBandMeterMultipliers({
    masterVolume: 0.9,
    bassGain: 6,
    midGain: -12,
    trebleGain: 4,
  });
  assert.equal(eqNoMid.midMuted, true);
  const meterNoMid = {
    ...rawMeter,
    sub: rawMeter.sub * eqNoMid.subMult,
    kick: rawMeter.kick * eqNoMid.kickMult,
    mid: rawMeter.mid * eqNoMid.midMult,
    high: rawMeter.high * eqNoMid.highMult,
    drum: rawMeter.drum * eqNoMid.drumSnapMult,
  };
  assert.ok(computeAmpChannelVu('low', 0.85, meterNoMid).vuLevel > 0.5);
  assert.equal(computeAmpChannelVu('mid', 0.85, meterNoMid).vuLevel, 0);
  assert.ok(computeAmpChannelVu('high', 0.85, meterNoMid).vuLevel > 0.45);

  // Mute Treble -> High amp goes dark while Low & Mid amps keep reacting
  const eqNoTreble = computeEqBandMeterMultipliers({
    masterVolume: 0.9,
    bassGain: 6,
    midGain: 4,
    trebleGain: -12,
  });
  assert.equal(eqNoTreble.trebleMuted, true);
  const meterNoTreble = {
    ...rawMeter,
    sub: rawMeter.sub * eqNoTreble.subMult,
    kick: rawMeter.kick * eqNoTreble.kickMult,
    mid: rawMeter.mid * eqNoTreble.midMult,
    high: rawMeter.high * eqNoTreble.highMult,
    drum: rawMeter.drum * eqNoTreble.drumSnapMult,
  };
  assert.ok(computeAmpChannelVu('low', 0.85, meterNoTreble).vuLevel > 0.5);
  assert.ok(computeAmpChannelVu('mid', 0.85, meterNoTreble).vuLevel > 0.45);
  assert.equal(computeAmpChannelVu('high', 0.85, meterNoTreble).vuLevel, 0);

  // Low EQ (-9 dB) vs Boosted EQ (+10 dB) scales both audio gain stage and amp VU proportionally
  const stageLow = computeCleanRigGainStage({
    loudnessGain: 1.4,
    ampBassDb: 4,
    bassGain: -9,
    subBoost: false,
    midGain: -9,
    trebleGain: -9,
  });
  const stageBoost = computeCleanRigGainStage({
    loudnessGain: 1.4,
    ampBassDb: 4,
    bassGain: 10,
    subBoost: true,
    midGain: 10,
    trebleGain: 10,
  });
  assert.ok(stageBoost.subBandGain > stageLow.subBandGain * 2);
  assert.ok(stageBoost.midBandGain > stageLow.midBandGain * 2);
  assert.ok(stageBoost.highBandGain > stageLow.highBandGain * 2);
});

test('mergeRawMeterSample & resolveMeterFromRawSample preserve inter-frame beats and honor instant EQ mutes', async () => {
  const {
    computeEqBandMeterMultipliers,
    mergeRawMeterSample,
    resolveMeterFromRawSample,
  } = await import('./catalog');

  const kickBeat = {
    rawSub: 0.78,
    rawKick: 0.86,
    rawMid: 0.42,
    rawHigh: 0.35,
    rawDrumSnap: 0.55,
    rawMusic: 0.45,
    rawVocal: 0.3,
    rawShaker: 0.25,
    vocalBandEnergy: 0.2,
    kick: 0.88,
    kickHit: true,
    sustainedSub: 0.62,
    drum: 0.6,
    drumHit: true,
    drumCadence: 'normal' as const,
    drumHitCount: 1,
    fullFallback: false,
    hasRunningAnalyser: true,
  };
  const quietGap = {
    ...kickBeat,
    rawSub: 0.02,
    rawKick: 0.02,
    rawMid: 0.03,
    rawHigh: 0.02,
    rawDrumSnap: 0.01,
    kick: 0,
    kickHit: false,
    sustainedSub: 0,
    drum: 0,
    drumHit: false,
  };

  let latch = mergeRawMeterSample(null, kickBeat);
  latch = mergeRawMeterSample(latch, quietGap);
  assert.ok(latch.rawKick >= 0.85, 'Peak kick preserved across quiet gap');
  assert.equal(latch.kickHit, true, 'kickHit preserved across quiet gap');

  const activeEq = computeEqBandMeterMultipliers({
    masterVolume: 0.85,
    bassGain: 6,
    midGain: 0,
    trebleGain: 2,
    subBoost: true,
  });
  const activeSnap = resolveMeterFromRawSample(latch, activeEq);
  assert.ok(activeSnap.sub > 0.5 && (activeSnap.kick ?? 0) > 0.7, 'Active EQ delivers strong bass/kick');

  const bassMutedEq = computeEqBandMeterMultipliers({
    masterVolume: 0.85,
    bassGain: -12,
    midGain: 0,
    trebleGain: 2,
    subBoost: false,
  });
  const mutedSnap = resolveMeterFromRawSample(latch, bassMutedEq);
  assert.equal(mutedSnap.sub, 0, 'Bass mute immediately zeros sub');
  assert.equal(mutedSnap.kick, 0, 'Bass mute immediately zeros kick');
  assert.equal(mutedSnap.kickHit, false, 'Bass mute immediately clears kickHit');
  assert.ok(mutedSnap.mid > 0.2, 'Mid remains active when only bass is muted');
});

test('Chatri Sound Horizontal & Vertical Power Amps (green/red Peak Hold) and Steel Scaffolding Frame work accurately', async () => {
  const {
    applyScaleSpeaker,
    CLASSIC_VU_GREEN_HEX,
    CLASSIC_VU_RED_HEX,
    CLASSIC_VU_YELLOW_HEX,
    computeVuBarWithPeakHold,
    createVuPeakHoldState,
    getCatalogItem,
    getChatriVuLedPalette,
    isGreenRedPeakAmp,
    stepVuPeakHold,
    supportsVuPeakHold,
  } = await import('./catalog');

  const chatriH = getCatalogItem('amp_chatri_sound_h');
  const chatriV = getCatalogItem('amp_chatri_sound_v');
  const scaffold = getCatalogItem('block_scaffolding');

  assert.ok(chatriH && chatriH.category === 'amp', 'Chatri Sound Horizontal exists in amp category');
  assert.ok(chatriV && chatriV.category === 'amp', 'Chatri Sound Vertical exists in amp category');
  assert.ok(chatriH.size[0] > chatriH.size[1], 'Horizontal Chatri Sound amp is wider than tall');
  assert.ok(chatriV.size[1] > chatriV.size[0], 'Vertical Chatri Sound amp is taller than wide');
  assert.equal(supportsVuPeakHold('amp_chatri_sound_h'), true);
  assert.equal(supportsVuPeakHold('amp_chatri_sound_v'), true);
  assert.equal(isGreenRedPeakAmp('amp_chatri_sound_h'), true);
  assert.equal(isGreenRedPeakAmp('amp_chatri_sound_v'), true);

  const palette = getChatriVuLedPalette(10);
  assert.equal(palette.length, 10);
  assert.equal(palette[0], CLASSIC_VU_GREEN_HEX);
  assert.equal(palette[6], CLASSIC_VU_GREEN_HEX);
  assert.equal(palette[7], CLASSIC_VU_RED_HEX);
  assert.equal(palette[9], CLASSIC_VU_RED_HEX);
  assert.ok(!palette.includes(CLASSIC_VU_YELLOW_HEX), 'Chatri VU palette uses strictly bright Green + Red');

  const peak1 = stepVuPeakHold(createVuPeakHoldState(), 0.78, 0.05, 10);
  const peak2 = stepVuPeakHold(peak1, 0.15, 0.05, 10);
  const bar = computeVuBarWithPeakHold(0.15, peak2.peakLevel, 10, false);
  assert.ok(bar.peakIndex > bar.litCount, 'Chatri Sound Peak Hold dot leads above falling main VU bar');

  assert.ok(scaffold && scaffold.category === 'blocks', 'Scaffolding exists in blocks category');
  assert.equal(scaffold.stretchable, true, 'Scaffolding can be stretched X/Y/Z cleanly');
  const stretchedRes = applyScaleSpeaker(
    [{ id: 'scaf1', catalogId: 'block_scaffolding', ownerId: 'local', x: 0, y: 0, z: 0, rotY: 0 }],
    'scaf1',
    { scaleX: 1.5, scaleY: 2.0, scaleZ: 1.0 },
  );
  assert.equal(stretchedRes.ok, true);
  assert.equal(stretchedRes.speakers[0].scaleX, 1.5);
  assert.equal(stretchedRes.speakers[0].scaleY, 2.0);
});

test('Responsive modal layout classifier immediately distinguishes Mobile APK (portrait & short landscape), Tablet, and Desktop PC sizes', async () => {
  const { classifyResponsiveModalLayout } = await import('./inputHelpers');

  // Mobile APK portrait screens
  for (const [w, h] of [
    [360, 780],
    [390, 844],
    [412, 915],
  ]) {
    const layout = classifyResponsiveModalLayout(w, h);
    assert.equal(layout.tier, 'mobile', `Expected mobile tier for ${w}x${h}`);
    assert.equal(layout.isShortLandscape, false, `Portrait ${w}x${h} should not be short landscape`);
  }

  // Mobile APK landscape screens (short height <= 520)
  for (const [w, h] of [
    [640, 360],
    [740, 360],
    [844, 390],
    [915, 412],
  ]) {
    const layout = classifyResponsiveModalLayout(w, h);
    assert.equal(layout.tier, 'mobile', `Expected mobile tier for APK landscape ${w}x${h}`);
    assert.equal(layout.isShortLandscape, true, `APK landscape ${w}x${h} should flag isShortLandscape`);
  }

  // Tablet screens
  for (const [w, h] of [
    [768, 1024],
    [820, 1180],
    [1024, 768],
  ]) {
    const layout = classifyResponsiveModalLayout(w, h);
    assert.equal(layout.tier, 'tablet', `Expected tablet tier for ${w}x${h}`);
    assert.equal(layout.isShortLandscape, false);
  }

  // PC / Desktop screens
  for (const [w, h] of [
    [1280, 800],
    [1440, 900],
    [1920, 1080],
  ]) {
    const layout = classifyResponsiveModalLayout(w, h);
    assert.equal(layout.tier, 'desktop', `Expected desktop tier for ${w}x${h}`);
    assert.equal(layout.isShortLandscape, false);
  }
});

test('Packing and re-deploying rotated & stacked speaker rigs matches Three.js Y-rotation 1:1 with zero position shift and preserves elevation & scale', async () => {
  const {
    WAREHOUSE_BUILD_ZONE,
    createEmptyCharacterSlots,
    deployCharacterSlotAtPosition,
    saveRigToCharacterSlot,
  } = await import('./catalog');

  const rot90 = Math.PI / 2;
  const originalRig: Array<import('./types').PlacedSpeaker> = [
    {
      id: 'sp_a',
      catalogId: 'sub_dx_horn',
      ownerId: 'sock_me',
      clientId: 'cli_me',
      x: 10.0,
      y: 0.0,
      z: 20.0,
      rotY: rot90,
    },
    {
      id: 'sp_b',
      catalogId: 'mid_nexon_turbo_horn',
      ownerId: 'sock_me',
      clientId: 'cli_me',
      x: 10.0,
      y: 1.15,
      z: 22.0,
      rotY: rot90 + Math.PI / 4,
    },
    {
      id: 'sp_c',
      catalogId: 'block_scaffolding',
      ownerId: 'sock_me',
      clientId: 'cli_me',
      x: 13.0,
      y: 0.0,
      z: 20.0,
      rotY: rot90,
      scaleX: 1.8,
      scaleY: 2.2,
      scaleZ: 1.4,
    },
  ];

  // 1. Pack all owned speakers into Slot 1
  const packed = saveRigToCharacterSlot(createEmptyCharacterSlots(), 1, originalRig, [], {
    packFromBuildZone: true,
    packAllOwned: true,
    ownerId: 'sock_me',
    clientId: 'cli_me',
  });
  assert.equal(packed.ok, true);
  assert.ok(packed.saved);
  assert.equal(packed.speakers.length, 0);

  // 2. Re-deploy at the exact original centroid & base rotation -> ZERO shift (< 0.005m)
  const cx = (10 + 10 + 13) / 3;
  const cz = (20 + 22 + 20) / 3;
  const redeployedSame = deployCharacterSlotAtPosition(
    packed.saved,
    { x: cx, y: 0, z: cz, rotY: rot90 },
    [],
    [],
    'sock_me',
    'cli_me',
  );
  assert.equal(redeployedSame.ok, true);
  for (let i = 0; i < originalRig.length; i++) {
    const orig = originalRig[i];
    const dep = redeployedSame.addedSpeakers[i];
    assert.ok(Math.abs(dep.x - orig.x) < 0.005, `Node ${i} X shifted: ${dep.x} vs ${orig.x}`);
    assert.ok(Math.abs(dep.y - orig.y) < 0.005, `Node ${i} Y shifted: ${dep.y} vs ${orig.y}`);
    assert.ok(Math.abs(dep.z - orig.z) < 0.005, `Node ${i} Z shifted: ${dep.z} vs ${orig.z}`);
    assert.ok(Math.abs(dep.rotY - orig.rotY) < 0.005, `Node ${i} rotY shifted: ${dep.rotY} vs ${orig.rotY}`);
  }
  assert.equal(redeployedSame.addedSpeakers[2].scaleX, 1.8);
  assert.equal(redeployedSame.addedSpeakers[2].scaleY, 2.2);
  assert.equal(redeployedSame.addedSpeakers[2].scaleZ, 1.4);

  // 3. Deploy at a new rotated placement (rotY = Math.PI/3) on raised bed (y = 0.92):
  // Verify exact Three.js right-handed rotation (x = cx + dx*cos + dz*sin, z = cz - dx*sin + dz*cos) & raised Y!
  const targetRot = Math.PI / 3;
  const targetPos = { x: 45, y: 0.92, z: 50, rotY: targetRot };
  const deployedRotated = deployCharacterSlotAtPosition(
    packed.saved,
    targetPos,
    [],
    [],
    'sock_me',
    'cli_me',
  );
  assert.equal(deployedRotated.ok, true);
  const cosT = Math.cos(targetRot);
  const sinT = Math.sin(targetRot);
  packed.saved.nodes.forEach((node, idx) => {
    const dep = deployedRotated.addedSpeakers[idx];
    const expectedThreeX = targetPos.x + node.dx * cosT + node.dz * sinT;
    const expectedThreeZ = targetPos.z - node.dx * sinT + node.dz * cosT;
    assert.ok(Math.abs(dep.x - expectedThreeX) < 0.005, `Three.js ghost X mismatch at node ${idx}`);
    assert.ok(Math.abs(dep.z - expectedThreeZ) < 0.005, `Three.js ghost Z mismatch at node ${idx}`);
    assert.ok(dep.y >= 0.91 + node.dy, `Raised targetPos.y must be preserved at node ${idx} (got ${dep.y})`);
  });

  // Ensure warehouse floor placement stays flush at floorY
  const deployedWarehouse = deployCharacterSlotAtPosition(
    packed.saved,
    { x: WAREHOUSE_BUILD_ZONE.centerX, y: WAREHOUSE_BUILD_ZONE.floorY, z: WAREHOUSE_BUILD_ZONE.centerZ, rotY: 0 },
    [],
    [],
    'sock_me',
    'cli_me',
  );
  assert.equal(deployedWarehouse.ok, true);
  assert.ok(Math.abs(deployedWarehouse.addedSpeakers[0].y - WAREHOUSE_BUILD_ZONE.floorY) < 0.005);
});

test('multiplayer anti-copy: reconnecting player NEVER copies, resurrects, or re-uploads another player speakers', async () => {
  const { reconcileInitSpeakersAndCables } = await import('./roomSync');
  const {
    filterOwnedSpeakersAndCablesForPersonalSave,
    resolveOwnedSavedSpeakers,
  } = await import('./saveSystem');
  const {
    applyPackAllSpeakersToInventory,
    createEmptyCharacterSlots,
    saveRigToCharacterSlot,
  } = await import('./catalog');

  const playerASpeakers = [
    { id: 'sp_a1', catalogId: 'sub_bv18', ownerId: 'p_A', clientId: 'cli_A', x: 10, y: 0, z: 10, rotY: 0 },
    { id: 'sp_a2', catalogId: 'amp_chatri_h', ownerId: 'p_A', clientId: 'cli_A', x: 12, y: 0, z: 10, rotY: 0 },
  ];
  const playerACables = [
    { id: 'cab_a1', fromId: 'sp_a2', toId: 'sp_a1', ownerId: 'p_A' },
  ];
  const playerBSpeaker = {
    id: 'sp_b1',
    catalogId: 'sub_wbin21',
    ownerId: 'p_B2',
    clientId: 'cli_B',
    x: -15,
    y: 0,
    z: 10,
    rotY: 0,
  };

  // Case 1: Player B had seen Player A's speakers in live state, then WS reconnects while Player A's speakers left server (roomPlayerCount > 1)
  const reconMulti = reconcileInitSpeakersAndCables({
    localSpeakers: [...playerASpeakers, playerBSpeaker],
    localCables: playerACables,
    serverSpeakers: [],
    serverCables: [],
    clearedSpeakerIds: new Set(),
    roomPlayerCount: 2,
    selfClientId: 'cli_B',
    selfId: 'p_B2',
    onlinePlayerIds: new Set(['p_A', 'p_B2']),
  });
  assert.deepEqual(
    reconMulti.missingOnServerSpeakers.map((s) => s.id),
    ['sp_b1'],
    'Player B must ONLY upload its own speaker, NEVER Player A speakers',
  );
  assert.deepEqual(
    reconMulti.speakers.map((s) => s.id),
    ['sp_b1'],
    'Gone foreign speakers from previous connection must NEVER be kept/resurrected',
  );
  assert.equal(reconMulti.missingOnServerCables.length, 0);

  // Case 2: Player B reconnects while temporarily solo (roomPlayerCount <= 1) after Player A left
  const reconSolo = reconcileInitSpeakersAndCables({
    localSpeakers: [...playerASpeakers, playerBSpeaker],
    localCables: playerACables,
    serverSpeakers: [],
    serverCables: [],
    clearedSpeakerIds: new Set(),
    roomPlayerCount: 1,
    selfClientId: 'cli_B',
    selfId: 'p_B2',
    onlinePlayerIds: new Set(['p_B2']),
  });
  assert.deepEqual(
    reconSolo.speakers.map((s) => s.id),
    ['sp_b1'],
    'Solo reconnect replace_room must NEVER include another player speakers',
  );
  assert.equal(reconSolo.shouldReplaceServerRoom, true);

  // Case 3: Player B exits & re-enters while Player A IS in the room -> sees Player A speakers with Player A ownership, saves 0 of them
  const reconReenter = reconcileInitSpeakersAndCables({
    localSpeakers: [playerBSpeaker],
    localCables: [],
    serverSpeakers: playerASpeakers,
    serverCables: playerACables,
    clearedSpeakerIds: new Set(),
    roomPlayerCount: 2,
    selfClientId: 'cli_B',
    selfId: 'p_B2',
    onlinePlayerIds: new Set(['p_A', 'p_B2']),
  });
  assert.deepEqual(reconReenter.missingOnServerSpeakers.map((s) => s.id), ['sp_b1']);
  assert.equal(reconReenter.speakers.length, 3);
  const savedForB = filterOwnedSpeakersAndCablesForPersonalSave(
    reconReenter.speakers,
    reconReenter.cables,
    'p_B2',
    'cli_B',
    new Set(['p_A', 'p_B2']),
  );
  assert.deepEqual(
    savedForB.speakers.map((s) => s.id),
    ['sp_b1'],
    'Personal save for Player B must exclude ALL of Player A speakers',
  );
  assert.equal(savedForB.cables.length, 0);

  // Case 4: Legacy leaked speaker ID collision — server's authoritative Player A speaker MUST win over leaked local copy
  const leakedCopy = { ...playerASpeakers[0], ownerId: 'p_B2', clientId: 'cli_B' };
  const reconHeal = reconcileInitSpeakersAndCables({
    localSpeakers: [leakedCopy, playerBSpeaker],
    localCables: [],
    serverSpeakers: playerASpeakers,
    serverCables: playerACables,
    clearedSpeakerIds: new Set(),
    roomPlayerCount: 2,
    selfClientId: 'cli_B',
    selfId: 'p_B2',
    onlinePlayerIds: new Set(['p_A', 'p_B2']),
  });
  const resolvedA1 = reconHeal.speakers.find((s) => s.id === 'sp_a1');
  assert.ok(resolvedA1);
  assert.equal(resolvedA1.ownerId, 'p_A', 'Server owner p_A must override leaked local ID');
  assert.equal(resolvedA1.clientId, 'cli_A', 'Server clientId cli_A must override leaked local ID');
  assert.deepEqual(reconHeal.missingOnServerSpeakers.map((s) => s.id), ['sp_b1']);
  assert.equal(reconHeal.updatedOnServerSpeakers.length, 0);

  // Case 5: Strict save/restore rejects malformed empty ownerId and foreign speakers; pack/slot respects onlinePlayerIds
  const malformedForeign = [
    { id: 'sp_bad1', catalogId: 'sub_bv18', ownerId: '', x: 0, y: 0, z: 0, rotY: 0 },
    { id: 'sp_bad2', catalogId: 'sub_bv18', ownerId: 'p_A', x: 1, y: 0, z: 0, rotY: 0 },
    ...playerASpeakers,
  ];
  assert.equal(
    filterOwnedSpeakersAndCablesForPersonalSave(malformedForeign, [], 'p_B2', 'cli_B', new Set(['p_A', 'p_B2']))
      .speakers.length,
    0,
  );
  assert.equal(resolveOwnedSavedSpeakers(malformedForeign, 'p_B2', 'cli_B').length, 0);

  const packAttempt = applyPackAllSpeakersToInventory(
    {},
    playerASpeakers,
    playerACables,
    'p_B2',
    'cli_B',
    new Set(['p_A', 'p_B2']),
  );
  assert.equal(packAttempt.ok, false);
  assert.equal(packAttempt.packedCount, 0);

  const slotAttempt = saveRigToCharacterSlot(
    createEmptyCharacterSlots(),
    1,
    playerASpeakers,
    playerACables,
    { packAllOwned: true, packFromBuildZone: true, ownerId: 'p_B2', clientId: 'cli_B', onlinePlayerIds: new Set(['p_A', 'p_B2']) },
  );
  assert.equal(slotAttempt.ok, false);
  assert.equal(slotAttempt.packedIds.length, 0);
});

test('Victory Max Onnut 30 Full Range cabinet, continuous rainbow ring math, music library search, and saveable EQ curve presets', async () => {
  const {
    CATEGORY_LABELS,
    DEFAULT_EQ_CURVE_GAINS,
    EQ_CURVE_FREQUENCIES,
    FACTORY_EQ_PRESETS,
    VICTORY_GORILLA_LOGO_URL,
    computeRigPowerAmplification,
    computeVictoryRainbowRingColorHsl,
    evaluateEqCurveResponseDb,
    filterMusicTracksByQueryAndCategory,
    getCatalogItem,
    getSpeakerEffectiveBands,
    sanitizeEqCurveGains,
  } = await import('./catalog');
  const {
    deleteEqCurvePreset,
    readSavedEqCurvePresets,
    saveEqCurvePreset,
  } = await import('./saveSystem');

  // 1. Victory Max Onnut 30 exists in full_range category with wide proportion, reference image & gorilla dustcap logo
  const victory = getCatalogItem('full_victory_max_onnut30');
  assert.ok(victory, 'full_victory_max_onnut30 must exist in SPEAKER_CATALOG');
  assert.equal(victory.category, 'full_range');
  assert.equal(CATEGORY_LABELS.full_range.th, 'Full Range');
  assert.ok(victory.size[0] > victory.size[1] * 2.2, 'Victory cabinet must have wide horizontal proportions');
  assert.equal(victory.referenceImage, '/assets/aistudio/Screenshot_20261130_105427_TikTok_68836a40.png');
  assert.equal(VICTORY_GORILLA_LOGO_URL, '/assets/aistudio/Screenshot_20261130_131849_Chrome_103d7bc9.png');

  const sp: PlacedSpeaker = {
    id: 'sp_victory_1',
    catalogId: 'full_victory_max_onnut30',
    ownerId: 'p1',
    x: 0,
    y: 0,
    z: 0,
    rotY: 0,
  };
  assert.deepEqual(getSpeakerEffectiveBands(sp), ['full_range']);
  const rigAmp = computeRigPowerAmplification([sp], []);
  assert.equal(rigAmp.stackSpeakerCount, 1);
  assert.ok(rigAmp.maxPossibleDB > 0, 'Full Range speaker must contribute to speaker stack dB ceiling');

  // 2. Continuous rainbow rings smoothly cycle hues across time even when idle (beatEnergy = 0)
  const c0 = computeVictoryRainbowRingColorHsl(0, 0, 0.0, 0, 0);
  const c1 = computeVictoryRainbowRingColorHsl(0, 0, 1.0, 0, 0);
  const cBeat = computeVictoryRainbowRingColorHsl(0, 0, 1.0, 0, 0.9);
  assert.notEqual(c0.h, c1.h, 'Rainbow ring hue must continuously rotate over time');
  assert.ok(c0.h >= 0 && c0.h < 1 && c1.h >= 0 && c1.h < 1);
  assert.ok(cBeat.l > c1.l, 'Beat energy should brighten the rainbow ring');

  // 3. Music Library search & category filtering
  const allTracks = filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'all', '');
  assert.equal(allTracks.length, MUSIC_TRACKS.length);
  const burmeseOnly = filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'burmese_sound', '');
  assert.ok(burmeseOnly.length >= 2);
  assert.ok(burmeseOnly.every((tr) => tr.category === 'burmese_sound'));
  const searchMacarena = filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'all', 'macarena');
  assert.ok(searchMacarena.some((tr) => tr.id === 'macarena_sound_check'));
  const searchEmpty = filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'all', '___nonexistent_track_xyz___');
  assert.equal(searchEmpty.length, 0);

  // 4. 7-band EQ curve sanitization, interpolation & MixerState integration
  assert.equal(EQ_CURVE_FREQUENCIES.length, 7);
  assert.equal(DEFAULT_EQ_CURVE_GAINS.length, 7);
  assert.ok(FACTORY_EQ_PRESETS.length >= 4);
  const clamped = sanitizeEqCurveGains([25, -20, 3.2, Number.NaN, 0, 6.7, -4.1]);
  assert.deepEqual(clamped, [12, -12, 3, 0, 0, 6.5, -4]);
  assert.equal(evaluateEqCurveResponseDb([6, 6, 0, 0, 0, -4, -4], 32), 6);
  assert.equal(evaluateEqCurveResponseDb([6, 6, 0, 0, 0, -4, -4], 12000), -4);
  const midVal = evaluateEqCurveResponseDb([6, 6, 0, 0, 0, -4, -4], 250);
  assert.ok(midVal > -0.01 && midVal < 6.01);

  const sanitizedMixer = sanitizeMixerState({
    trackId: 'macarena_sound_check',
    isPlaying: false,
    masterVolume: 0.85,
    bassGain: 4,
    midGain: 0,
    trebleGain: 2,
    subCrossoverHz: 110,
    highCrossoverHz: 3400,
    subBoost: false,
    eqCurveGains: [8, 5, 2, -1, 0, 4, 6],
  });
  assert.deepEqual(sanitizedMixer.eqCurveGains, [8, 5, 2, -1, 0, 4, 6]);

  // 5. Save, load, overwrite by name, and delete custom EQ curve presets
  const mem = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
    removeItem: (k: string) => {
      mem.delete(k);
    },
  };
  assert.equal(readSavedEqCurvePresets(mockStorage).length, 0);
  const emptyFail = saveEqCurvePreset('   ', [1, 2, 3, 4, 5, 6, 7], mockStorage);
  assert.equal(emptyFail.ok, false);

  const saved1 = saveEqCurvePreset('เบสงานวัดเดือด', [9, 7, 3, -1, 1, 4, 5], mockStorage, 1000);
  assert.equal(saved1.ok, true);
  assert.equal(saved1.presets.length, 1);
  assert.deepEqual(readSavedEqCurvePresets(mockStorage)[0].gains, [9, 7, 3, -1, 1, 4, 5]);

  // Overwriting same name updates gains without duplicating
  const savedOverwrite = saveEqCurvePreset('เบสงานวัดเดือด', [6, 5, 2, 0, 0, 2, 3], mockStorage, 2000);
  assert.equal(savedOverwrite.ok, true);
  assert.equal(savedOverwrite.presets.length, 1);
  assert.deepEqual(readSavedEqCurvePresets(mockStorage)[0].gains, [6, 5, 2, 0, 0, 2, 3]);

  // Deleting removes it cleanly
  const afterDelete = deleteEqCurvePreset(savedOverwrite.saved!.id, mockStorage);
  assert.equal(afterDelete.length, 0);
  assert.equal(readSavedEqCurvePresets(mockStorage).length, 0);
});

test('West Overpass Bridge, Golden Rice Paddy Work Zone, high-yield harvest timing ($800-$1,200), exit shift summary, MP3 asset, and i18n parity', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    RICE_FIELD_BRIDGE_LAYOUT,
    RICE_FIELD_MUSIC_URL,
    RICE_FIELD_ZONE_LAYOUT,
    computeRiceFieldShiftSummary,
    evaluateRiceHarvestTiming,
    generateRiceClumpPositions,
    isPointInRiceFieldWorkZone,
    isPointOnRiceFieldBridge,
    riceFieldBridgeDeckHeightAt,
  } = await import('./catalog');
  const { TRANSLATIONS } = await import('./i18n');

  // 1. Attached Rice Field MP3 asset exists on disk in public/
  const mp3DiskPath = path.join(process.cwd(), 'public', RICE_FIELD_MUSIC_URL.replace(/^\//, ''));
  assert.equal(fs.existsSync(mp3DiskPath), true, `Expected MP3 asset at ${mp3DiskPath}`);

  // 2. West Overpass Bridge climbs smoothly from 0 at rampEastX (-124) to 3.2m over span (-140..-176) and descends to 0 at rampWestX (-192)
  assert.equal(riceFieldBridgeDeckHeightAt(RICE_FIELD_BRIDGE_LAYOUT.rampEastX), 0);
  assert.equal(riceFieldBridgeDeckHeightAt(RICE_FIELD_BRIDGE_LAYOUT.rampWestX), 0);
  assert.equal(
    riceFieldBridgeDeckHeightAt(RICE_FIELD_BRIDGE_LAYOUT.streamCenterX),
    RICE_FIELD_BRIDGE_LAYOUT.deckY,
  );
  const midEastRampY = riceFieldBridgeDeckHeightAt(-132);
  assert.ok(midEastRampY > 1.2 && midEastRampY < 2.0, `Expected smooth mid-ramp height, got ${midEastRampY}`);
  assert.equal(
    groundHeightAt(RICE_FIELD_BRIDGE_LAYOUT.streamCenterX, RICE_FIELD_BRIDGE_LAYOUT.centerZ),
    RICE_FIELD_BRIDGE_LAYOUT.deckY,
  );
  assert.equal(
    isPointOnRiceFieldBridge(RICE_FIELD_BRIDGE_LAYOUT.streamCenterX, RICE_FIELD_BRIDGE_LAYOUT.centerZ),
    true,
  );

  // 3. Irrigation stream carved under bridge dips below water surface, while Rice Field Work Zone stays flat at y = 0
  const streamFloorY = groundHeightAt(RICE_FIELD_BRIDGE_LAYOUT.streamCenterX, -10);
  assert.ok(
    streamFloorY < RICE_FIELD_BRIDGE_LAYOUT.streamWaterY,
    `Expected stream bed below water (${RICE_FIELD_BRIDGE_LAYOUT.streamWaterY}), got ${streamFloorY}`,
  );
  assert.equal(groundHeightAt(RICE_FIELD_ZONE_LAYOUT.centerX, RICE_FIELD_ZONE_LAYOUT.centerZ), 0);
  assert.equal(
    isPointInRiceFieldWorkZone(RICE_FIELD_ZONE_LAYOUT.spawnX, RICE_FIELD_ZONE_LAYOUT.spawnZ),
    true,
  );
  assert.equal(
    isPointInRiceFieldWorkZone(RICE_FIELD_ZONE_LAYOUT.spawnX, RICE_FIELD_BRIDGE_LAYOUT.centerZ),
    false,
  );

  // 4. Deterministic 24 golden rice clumps all sit cleanly inside the Rice Field Work Zone
  const clumps = generateRiceClumpPositions();
  assert.equal(clumps.length, 24);
  const ids = new Set(clumps.map((c) => c.id));
  assert.equal(ids.size, 24);
  for (const c of clumps) {
    assert.equal(
      isPointInRiceFieldWorkZone(c.x, c.z),
      true,
      `Clump ${c.id} at (${c.x}, ${c.z}) must be inside Rice Field Work Zone`,
    );
  }

  // 5. High-yield timing harvest evaluation ($800 normal, $1,000 good, $1,200 perfect)
  const perfectCut = evaluateRiceHarvestTiming(0.5, 2);
  assert.equal(perfectCut.grade, 'perfect');
  assert.equal(perfectCut.payout, 1200);
  assert.equal(perfectCut.nextCombo, 3);

  const goodCut = evaluateRiceHarvestTiming(0.36, 3);
  assert.equal(goodCut.grade, 'good');
  assert.equal(goodCut.payout, 1000);
  assert.equal(goodCut.nextCombo, 4);

  const normalCut = evaluateRiceHarvestTiming(0.08, 4);
  assert.equal(normalCut.grade, 'normal');
  assert.equal(normalCut.payout, 800);
  assert.equal(normalCut.nextCombo, 0);

  // 6. Shift summary triggers only when >= 1 clump harvested and computes accurate earnings & duration
  assert.equal(
    computeRiceFieldShiftSummary({
      harvestedCount: 0,
      sessionEarnings: 0,
      perfectHits: 0,
      maxCombo: 0,
      durationSec: 4,
    }),
    null,
  );
  const summary = computeRiceFieldShiftSummary({
    harvestedCount: 4,
    sessionEarnings: 4200,
    perfectHits: 2,
    maxCombo: 3,
    durationSec: 42,
  });
  assert.ok(summary !== null);
  assert.equal(summary.harvestedCount, 4);
  assert.equal(summary.totalEarnings, 4200);
  assert.equal(summary.perfectHits, 2);
  assert.equal(summary.maxCombo, 3);
  assert.equal(summary.durationSec, 42);

  // 7. 100% i18n key parity across th, en, and my
  const thKeys = Object.keys(TRANSLATIONS.th).sort();
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  const myKeys = Object.keys(TRANSLATIONS.my).sort();
  assert.deepEqual(enKeys, thKeys);
  assert.deepEqual(myKeys, thKeys);
  assert.ok(thKeys.includes('hudTpRiceField'));
  assert.ok(thKeys.includes('riceSummaryTitle'));
});

test('strict speaker build zone enforcement, out-of-zone rejection, price summary checkout to Backpack, and free outside-zone deployment', async () => {
  const {
    PUBLIC_PARK_LAYOUT,
    WAREHOUSE_BUILD_ZONE,
    applySpeakerBuildCheckoutToBackpack,
    computeSpeakerBuildCheckoutSummary,
    createDraftBuildSpeakers,
    createEmptyCharacterSlots,
    deployCharacterSlotAtPosition,
    getCatalogItem,
    validateWarehouseSpeakerBuildPlacement,
  } = await import('./catalog');
  const { TRANSLATIONS } = await import('./i18n');

  // 1. Building outside WAREHOUSE_BUILD_ZONE is strictly rejected
  const outsideCheck = validateWarehouseSpeakerBuildPlacement(0, WAREHOUSE_BUILD_ZONE.maxZ + 1.5, 'sub_dx_horn', 1, 0);
  assert.equal(outsideCheck.ok, false);
  assert.equal(outsideCheck.inZone, false);
  assert.ok(outsideCheck.reason && outsideCheck.reason.length > 0);

  // Batch of 4 placed right on the east edge so outer cabinets spill outside zone -> rejected
  const edgeBatch = validateWarehouseSpeakerBuildPlacement(WAREHOUSE_BUILD_ZONE.maxX - 0.1, WAREHOUSE_BUILD_ZONE.centerZ, 'sub_dx_horn', 4, 0);
  assert.equal(edgeBatch.ok, false);

  // Inside zone -> valid
  const insideCheck = validateWarehouseSpeakerBuildPlacement(WAREHOUSE_BUILD_ZONE.centerX, WAREHOUSE_BUILD_ZONE.centerZ, 'sub_dx_horn', 2, 0);
  assert.equal(insideCheck.ok, true);
  assert.equal(insideCheck.positions.length, 2);

  // 2. Staging draft speakers rejects outside zone and succeeds inside zone
  const badDraft = createDraftBuildSpeakers(
    'sub_dx_horn',
    { x: PUBLIC_PARK_LAYOUT.spawnX, y: 0, z: PUBLIC_PARK_LAYOUT.spawnZ, rotY: 0 },
    1,
    'local',
  );
  assert.equal(badDraft.ok, false);
  assert.equal(badDraft.addedSpeakers.length, 0);

  const draftSubs = createDraftBuildSpeakers(
    'sub_dx_horn',
    { x: WAREHOUSE_BUILD_ZONE.centerX, y: 0, z: WAREHOUSE_BUILD_ZONE.centerZ, rotY: 0 },
    2,
    'local',
  );
  assert.equal(draftSubs.ok, true);
  assert.equal(draftSubs.addedSpeakers.length, 2);
  assert.equal(draftSubs.addedSpeakers[0].isDraftBuild, true);
  assert.equal(draftSubs.addedSpeakers[0].y, WAREHOUSE_BUILD_ZONE.floorY);

  const draftAmp = createDraftBuildSpeakers(
    'amp_wartech_1500',
    { x: WAREHOUSE_BUILD_ZONE.centerX + 2, y: WAREHOUSE_BUILD_ZONE.floorY, z: WAREHOUSE_BUILD_ZONE.centerZ, rotY: 0 },
    1,
    'local',
  );
  assert.equal(draftAmp.ok, true);

  const allDrafts = [...draftSubs.addedSpeakers, ...draftAmp.addedSpeakers];
  const subPrice = getCatalogItem('sub_dx_horn')!.price;
  const ampPrice = getCatalogItem('amp_wartech_1500')!.price;
  const expectedTotal = subPrice * 2 + ampPrice;

  // 3. Price summary accurately aggregates line items, total price, remaining funds, and zone validity
  const summary = computeSpeakerBuildCheckoutSummary(allDrafts, STARTING_MONEY);
  assert.equal(summary.totalUnits, 3);
  assert.equal(summary.totalPrice, expectedTotal);
  assert.equal(summary.remainingMoney, STARTING_MONEY - expectedTotal);
  assert.equal(summary.affordable, true);
  assert.equal(summary.allInsideBuildZone, true);
  assert.equal(summary.items.length, 2);

  // Guard: out-of-zone draft fails checkout
  const tamperedOutDraft = [{ ...allDrafts[0], z: WAREHOUSE_BUILD_ZONE.maxZ + 8 }];
  const outCheckout = applySpeakerBuildCheckoutToBackpack({
    money: STARTING_MONEY,
    inventory: {},
    characterSlots: createEmptyCharacterSlots(),
    speakers: [],
    cables: [],
    draftSpeakers: tamperedOutDraft,
    destination: 'backpack_items',
  });
  assert.equal(outCheckout.ok, false);

  // Guard: insufficient funds fails checkout
  const poorCheckout = applySpeakerBuildCheckoutToBackpack({
    money: 100,
    inventory: {},
    characterSlots: createEmptyCharacterSlots(),
    speakers: [],
    cables: [],
    draftSpeakers: allDrafts,
    destination: 'backpack_items',
  });
  assert.equal(poorCheckout.ok, false);

  // 4. Confirm purchase into Backpack (inventory) -> deducts money, clears drafts, stocks Backpack
  const backpackBuy = applySpeakerBuildCheckoutToBackpack({
    money: STARTING_MONEY,
    inventory: {},
    characterSlots: createEmptyCharacterSlots(),
    speakers: [],
    cables: [],
    draftSpeakers: allDrafts,
    destination: 'backpack_items',
  });
  assert.equal(backpackBuy.ok, true);
  assert.equal(backpackBuy.money, STARTING_MONEY - expectedTotal);
  assert.equal(backpackBuy.draftSpeakers.length, 0);
  assert.equal(backpackBuy.inventory['sub_dx_horn'], 2);
  assert.equal(backpackBuy.inventory['amp_wartech_1500'], 1);

  // 5. Walk outside warehouse to Public Park and place purchased speaker from Backpack anywhere freely!
  const placedOutside = applyPlaceFromInventory(backpackBuy.inventory, backpackBuy.speakers, {
    id: 'sp_park_deploy_1',
    catalogId: 'sub_dx_horn',
    ownerId: 'local',
    x: PUBLIC_PARK_LAYOUT.spawnX,
    y: 0,
    z: PUBLIC_PARK_LAYOUT.spawnZ - 3,
    rotY: 0,
  });
  assert.equal(placedOutside.ok, true);
  assert.equal(placedOutside.inventory['sub_dx_horn'], 1);
  assert.equal(placedOutside.speakers.length, 1);

  // 6. Confirm purchase into Backpack Hotbar Slot #2 and deploy outside warehouse
  const slotBuy = applySpeakerBuildCheckoutToBackpack({
    money: STARTING_MONEY,
    inventory: {},
    characterSlots: createEmptyCharacterSlots(),
    speakers: [],
    cables: [],
    draftSpeakers: allDrafts,
    destination: 'backpack_slot',
    targetSlot: 2,
  });
  assert.equal(slotBuy.ok, true);
  assert.equal(slotBuy.packedSlot, 2);
  assert.ok(slotBuy.characterSlots[2]);
  assert.equal(slotBuy.characterSlots[2]!.nodes.length, 3);

  const slotDeployOutside = deployCharacterSlotAtPosition(
    slotBuy.characterSlots[2],
    { x: PUBLIC_PARK_LAYOUT.spawnX + 10, y: 0, z: PUBLIC_PARK_LAYOUT.spawnZ, rotY: 0 },
    [],
    [],
    'local',
  );
  assert.equal(slotDeployOutside.ok, true);
  assert.equal(slotDeployOutside.addedSpeakers.length, 3);

  // 7. i18n keys exist across th, en, and my
  const thKeys = Object.keys(TRANSLATIONS.th).sort();
  assert.deepEqual(Object.keys(TRANSLATIONS.en).sort(), thKeys);
  assert.deepEqual(Object.keys(TRANSLATIONS.my).sort(), thKeys);
  for (const key of ['buildInZoneTab', 'backpackTab', 'outOfBuildZonePlaceWarning', 'checkoutTitle', 'checkoutSuccessTitle']) {
    assert.ok(thKeys.includes(key), `Missing i18n key ${key}`);
  }
});

test('Q SOUND 6500W single-dot Peak Level Indicator amp, 5 new subwoofers, SA double round horn, and 2 AEK rack decorations are complete and accurate', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const expectedItems: Array<{ id: string; category: string }> = [
    { id: 'amp_qsound_6500w', category: 'amp' },
    { id: 'sub_ekachai_cinema_18', category: 'sub' },
    { id: 'sub_ekachai_deep_21', category: 'sub' },
    { id: 'sub_stom_zombie_21', category: 'sub' },
    { id: 'sub_green_chrome_21', category: 'sub' },
    { id: 'sub_phitoon_inter_21', category: 'sub' },
    { id: 'mid_sa_double_round_horn', category: 'mid' },
    { id: 'deco_aeksound_fir26', category: 'decorations' },
    { id: 'deco_aek_pla225', category: 'decorations' },
  ];

  for (const spec of expectedItems) {
    const item = getCatalogItem(spec.id);
    assert.ok(item, `Missing catalog item ${spec.id}`);
    assert.equal(item.category, spec.category, `Wrong category for ${spec.id}`);
    assert.ok(item.price > 0, `Invalid price for ${spec.id}`);
    assert.ok(item.referenceImage && item.referenceImage.startsWith('/assets/aistudio/'), `Missing referenceImage for ${spec.id}`);
    const diskPath = path.join(process.cwd(), 'public', item.referenceImage.replace(/^\//, ''));
    assert.equal(fs.existsSync(diskPath), true, `Reference image missing on disk: ${diskPath}`);
  }

  // Q SOUND 6500W uses Single-Dot ("ไฟขีดเดี่ยว") Peak Level Indicator mode
  assert.equal(supportsSingleDotPeakAmp('amp_qsound_6500w'), true);
  assert.equal(supportsSingleDotPeakAmp('amp_wartech_8000rms'), false);
  const qPalette = getQSoundVuLedPalette(16);
  assert.equal(qPalette.length, 16);
  assert.equal(qPalette[15], 0xff1122);

  // Single-dot Peak Level Indicator climbs rapidly on peak, holds briefly, and maps to strictly 1 LED index
  let peakState = createVuPeakHoldState();
  peakState = stepSingleDotPeakIndicator(peakState, 0.85, 0.05);
  assert.ok(peakState.peakLevel > 0.6);
  const activeDot = computeSingleDotPeakLedIndex(peakState.peakLevel, 16);
  assert.ok(activeDot >= 9 && activeDot <= 15);
  assert.equal(computeSingleDotPeakLedIndex(0, 16), -1);

  // SA Double Round Horn routes as mid + horn
  assert.deepEqual(getSpeakerDefaultBands('mid_sa_double_round_horn'), ['mid', 'horn']);

  // AEKSOUND FIR26 DSP meter separates 2 inputs (A/B) and 6 crossover outputs (Low/Mid/High)
  const firSilent = computeFir26MeterLevels(
    {
      peak: 0,
      sub: 0,
      kick: 0,
      mid: 0,
      high: 0,
      drum: 0,
      music: 0,
      vocal: 0,
      shaker: 0,
      kickHit: false,
      drumHit: false,
      vocalOnly: false,
      drumCadence: 'idle',
    },
    false,
  );
  assert.deepEqual(firSilent.inputs, [0, 0]);
  assert.deepEqual(firSilent.outputs, [0, 0, 0, 0, 0, 0]);

  const firActive = computeFir26MeterLevels(
    {
      peak: 0.82,
      sub: 0.9,
      kick: 0.88,
      mid: 0.55,
      high: 0.4,
      drum: 0.85,
      music: 0.6,
      vocal: 0.45,
      shaker: 0.35,
      kickHit: true,
      drumHit: true,
      vocalOnly: false,
      drumCadence: 'normal',
    },
    true,
  );
  assert.ok(firActive.inputs[0] >= 0.8);
  assert.ok(firActive.outputs[0] > firActive.outputs[2] && firActive.outputs[2] > firActive.outputs[4]);
});

test('speaker & vehicle warehouse terrain mesh stays depressed well below concrete floors and front yards (zero Z-fighting)', () => {
  // Physics floor inside Speaker Warehouse remains exact floorY (0.35m)
  assert.equal(groundHeightAt(0, -24), WAREHOUSE_BUILD_ZONE.floorY);
  assert.equal(groundHeightAt(-20, -34), WAREHOUSE_BUILD_ZONE.floorY);

  // Outer collar around Speaker Warehouse & front concrete yard stays completely flat at y = 0 (no hill clipping back corners)
  assert.equal(groundHeightAt(-26, -40), 0);
  assert.equal(groundHeightAt(26, -40), 0);
  assert.equal(groundHeightAt(0, 10), 0);

  // Visual grass terrain mesh inside Speaker Warehouse & front yard is depressed cleanly below slab bottom (-0.22 < 0 < 0.35)
  for (const [tx, tz] of [
    [0, -24],
    [-22, -36],
    [22, -12],
    [0, -10],
    [-20, 4],
    [20, 15],
  ]) {
    assert.ok(
      computeTerrainMeshY(tx, tz) <= -0.18,
      `Expected terrain mesh depressed below warehouse/yard slab at (${tx}, ${tz}), got ${computeTerrainMeshY(tx, tz)}`,
    );
  }

  // Same depression under Vehicle Warehouse and its front apron
  assert.ok(computeTerrainMeshY(VEHICLE_WAREHOUSE_LAYOUT.centerX, VEHICLE_WAREHOUSE_LAYOUT.centerZ) <= -0.18);
  assert.ok(computeTerrainMeshY(VEHICLE_WAREHOUSE_LAYOUT.centerX, 5) <= -0.18);

  // Immediately outside Speaker Warehouse perimeter, terrain mesh rests flush at 0 so there is zero seam gap
  assert.equal(computeTerrainMeshY(WAREHOUSE_FOOTPRINT.minX - 6, -24), 0);
  assert.equal(computeTerrainMeshY(0, WAREHOUSE_FOOTPRINT.minZ - 6), 0);
});

test('All 11 newly uploaded MP3 tracks exist on disk with accurate titles, artists, and category splits (4 Burmese, 2 Dance/EDM, 4 Movie Sound, 1 Thai)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { MUSIC_TRACKS, MUSIC_CATEGORY_LABELS, filterMusicTracksByQueryAndCategory } = await import('./catalog');

  const expectedBatch: Array<{
    id: string;
    category: 'burmese_sound' | 'dance_edm' | 'movie_sound' | 'rock_pop';
    artistContains: string;
    titleContains: string;
  }> = [
    // 4 Burmese Sound
    { id: 'mon_music_3cha_battle_mix_dj_rock_2019', category: 'burmese_sound', artistContains: 'DJ ROCK', titleContains: 'Mon Music' },
    { id: 'baby_bad_bad_battle_mix_dj_thu', category: 'burmese_sound', artistContains: 'DJ THU', titleContains: 'Baby Bad Bad' },
    { id: 'sound_mid_low_battle_mix_2021_no22_dj_min_thu', category: 'burmese_sound', artistContains: 'DJ MIN THU', titleContains: 'SOUND MID LOW' },
    { id: 'abl_boys_dj_cham_remix', category: 'burmese_sound', artistContains: 'ABL BOY', titleContains: 'ABL BOYS' },
    // 3 Dance / EDM
    { id: 'song_with_the_snake_dance_mix', category: 'dance_edm', artistContains: 'Dance', titleContains: 'งูออกมา' },
    { id: 'nobra_nora_bustek_lu_remix', category: 'dance_edm', artistContains: 'ลู่รีมิกซ์', titleContains: 'โนบรา' },
    { id: 'disco_dance_music_1_8m_views_megamix', category: 'dance_edm', artistContains: 'DJ Janelle', titleContains: 'Disco Dance Music' },
    // 4 Movie Sound
    { id: 'chatree_sound_cinema_236', category: 'movie_sound', artistContains: 'ชาตรีซาวด์', titleContains: '#236' },
    { id: 'sorson_singburi_made_in_thailand_usa_remix', category: 'movie_sound', artistContains: 'ส.สน สิงห์บุรี', titleContains: 'เมด อิน ไทยแลนด์' },
    { id: 'yodrak_sound_cinema_max_bass', category: 'movie_sound', artistContains: 'ยอดรัก สลักใจ', titleContains: 'ยอดรัก สลักใจ' },
    { id: 'djkotsr_movie_sound_e_be_yub_146', category: 'movie_sound', artistContains: 'DJKOT.SR', titleContains: 'E BE YUB' },
    { id: 'jeng_sound_153_original_sound', category: 'movie_sound', artistContains: 'JENGSOUND', titleContains: '153' },
    // 1 Thai Song
    { id: 'muea_thuk_khon_phop_freehand', category: 'rock_pop', artistContains: 'FREEHAND', titleContains: 'เมื่อถูกค้นพบ' },
  ];

  const byId = new Map(MUSIC_TRACKS.map((tr) => [tr.id, tr]));
  assert.equal(new Set(MUSIC_TRACKS.map((tr) => tr.id)).size, MUSIC_TRACKS.length);

  for (const exp of expectedBatch) {
    const tr = byId.get(exp.id);
    assert.ok(tr, `Missing track in MUSIC_TRACKS: ${exp.id}`);
    assert.equal(tr.category, exp.category);
    assert.equal(tr.type, 'file');
    assert.ok(tr.title.includes(exp.titleContains), `Unexpected title for ${exp.id}: ${tr.title}`);
    assert.ok(tr.artist.includes(exp.artistContains), `Unexpected artist for ${exp.id}: ${tr.artist}`);
    assert.ok(tr.url && tr.url.startsWith('/assets/aistudio/'));
    const absPath = path.resolve(process.cwd(), 'public', tr.url.slice(1));
    assert.ok(fs.existsSync(absPath), `Audio file missing on disk: ${absPath}`);
    assert.ok(fs.statSync(absPath).size > 500000);
  }

  const danceEdmTracks = filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'dance_edm', '');
  assert.ok(danceEdmTracks.length >= 3);
  for (const id of ['song_with_the_snake_dance_mix', 'nobra_nora_bustek_lu_remix', 'disco_dance_music_1_8m_views_megamix']) {
    assert.ok(danceEdmTracks.some((tr) => tr.id === id), `Missing ${id} in dance_edm`);
  }
  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'movie_sound', '').length, 6);
  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'burmese_sound', '').length, 6);
  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'all', 'FREEHAND').length, 1);
  assert.ok(MUSIC_CATEGORY_LABELS.dance_edm.my.trim().length > 0);
  assert.ok(MUSIC_CATEGORY_LABELS.movie_sound.my.trim().length > 0);
});

test('Add Noey 4-cabinet set, Nexon Wartech 3D neon sign, and large warehouse center hanging banner are configured properly', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    SPEAKER_CATALOG,
    WAREHOUSE_BUILD_ZONE,
    WAREHOUSE_CENTER_BANNER_LAYOUT,
    getCatalogItem,
  } = await import('./catalog');

  const martin8 = getCatalogItem('mid_addnoey_martin_8');
  const midlow12 = getCatalogItem('mid_addnoey_midlow_12');
  const impact12 = getCatalogItem('sub_addnoey_impact_dual_12');
  const fad12 = getCatalogItem('sub_addnoey_fad_dual_12');
  const nexonSign = getCatalogItem('deco_nexon_wartech_neon_sign');

  assert.ok(martin8 && martin8.category === 'mid');
  assert.ok(martin8.wattage >= 600);
  assert.ok(martin8.thaiName.includes('Martin 8'));

  assert.ok(midlow12 && midlow12.category === 'mid');
  assert.ok(midlow12.wattage >= 800);
  assert.ok(midlow12.thaiName.includes('Midlow 12'));

  assert.ok(impact12 && impact12.category === 'sub');
  assert.ok(impact12.wattage >= 2000);
  assert.ok(impact12.thaiName.includes('กระแทกคู่ 12'));

  assert.ok(fad12 && fad12.category === 'sub');
  assert.ok(fad12.wattage >= 1800);
  assert.ok(fad12.thaiName.includes('ตู้ฟาด 12'));

  // Modular flush stacking: 4 mid columns align with dual-12 impact sub width
  assert.equal(Math.round(4 * martin8.size[0] * 100), Math.round(impact12.size[0] * 100));
  assert.equal(Math.round(4 * midlow12.size[0] * 100), Math.round(impact12.size[0] * 100));

  // Nexon Wartech 3D neon sign decoration
  assert.ok(nexonSign && nexonSign.category === 'decorations');
  assert.equal(nexonSign.stretchable, true);
  assert.ok(nexonSign.size[0] >= 2.5);
  assert.ok(nexonSign.thaiName.includes('Nexon Wartech'));

  // Unique catalog IDs across the whole catalog
  assert.equal(new Set(SPEAKER_CATALOG.map((item) => item.id)).size, SPEAKER_CATALOG.length);

  // Large center warehouse banner sits centered inside the warehouse above the build zone height
  assert.ok(WAREHOUSE_CENTER_BANNER_LAYOUT.x >= WAREHOUSE_BUILD_ZONE.minX && WAREHOUSE_CENTER_BANNER_LAYOUT.x <= WAREHOUSE_BUILD_ZONE.maxX);
  assert.ok(WAREHOUSE_CENTER_BANNER_LAYOUT.z >= WAREHOUSE_BUILD_ZONE.minZ && WAREHOUSE_CENTER_BANNER_LAYOUT.z <= WAREHOUSE_BUILD_ZONE.maxZ);
  assert.ok(WAREHOUSE_CENTER_BANNER_LAYOUT.width >= 12);
  assert.ok(WAREHOUSE_CENTER_BANNER_LAYOUT.height >= 4);
  assert.ok(WAREHOUSE_CENTER_BANNER_LAYOUT.y - WAREHOUSE_CENTER_BANNER_LAYOUT.height / 2 > WAREHOUSE_BUILD_ZONE.height);

  // Attached banner & reference image files exist on disk
  for (const rel of [
    WAREHOUSE_CENTER_BANNER_LAYOUT.imagePath,
    '/assets/aistudio/image_c7347828.png',
    '/assets/aistudio/image_286c7f53.png',
  ]) {
    const absPath = path.resolve(process.cwd(), 'public', rel.slice(1));
    assert.ok(fs.existsSync(absPath), `Missing public asset: ${absPath}`);
  }
});

test('warehouse quiet zone covers interior and front yard, blocks front yard speaker placement, and references error SFX on disk', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    PLACEMENT_ERROR_SFX_URL,
    WAREHOUSE_BUILD_ZONE,
    WAREHOUSE_FRONT_YARD_BOUNDS,
    isPointInWarehouseFrontYard,
    isPointInWarehouseQuietZone,
    evaluateWarehouseQuietZone,
    validateWorldSpeakerPlacement,
    validateCharacterSlotWorldPlacement,
  } = await import('./catalog');

  // Error SFX MP3 file exists on disk
  const errorSfxAbs = path.resolve(process.cwd(), 'public', PLACEMENT_ERROR_SFX_URL.slice(1));
  assert.ok(fs.existsSync(errorSfxAbs), `Missing error SFX asset: ${errorSfxAbs}`);
  assert.ok(fs.statSync(errorSfxAbs).size > 1000);

  // Inside warehouse -> quiet zone (inWarehouse = true, inFrontYard = false)
  const insideWh = evaluateWarehouseQuietZone(0, -24);
  assert.equal(insideWh.inQuietZone, true);
  assert.equal(insideWh.inWarehouse, true);
  assert.equal(insideWh.inFrontYard, false);
  assert.equal(isPointInWarehouseQuietZone(0, -24), true);

  // Front yard -> quiet zone + no-place zone
  const frontYard = evaluateWarehouseQuietZone(0, 4);
  assert.equal(frontYard.inQuietZone, true);
  assert.equal(frontYard.inFrontYard, true);
  assert.equal(frontYard.inWarehouse, false);
  assert.equal(isPointInWarehouseFrontYard(0, 4), true);
  assert.equal(isPointInWarehouseFrontYard(WAREHOUSE_FRONT_YARD_BOUNDS.minX, WAREHOUSE_FRONT_YARD_BOUNDS.maxZ), true);

  // Outside warehouse & front yard -> normal sound & normal placement allowed
  const roadPark = evaluateWarehouseQuietZone(0, 26);
  assert.equal(roadPark.inQuietZone, false);
  assert.equal(roadPark.inFrontYard, false);
  assert.equal(roadPark.inWarehouse, false);

  // World placement check blocks warehouse front yard with warehouseFrontYardNoPlaceWarning
  const frontYardPlace = validateWorldSpeakerPlacement({
    x: 0,
    z: 6,
    catalogId: 'sub_dx_horn',
    restrictToBuildZone: false,
  });
  assert.equal(frontYardPlace.ok, false);
  assert.equal(frontYardPlace.errorKey, 'warehouseFrontYardNoPlaceWarning');

  // Build zone mode requires inside red zone
  const outsideBuildPlace = validateWorldSpeakerPlacement({
    x: 0,
    z: 6,
    catalogId: 'sub_dx_horn',
    restrictToBuildZone: true,
  });
  assert.equal(outsideBuildPlace.ok, false);
  assert.equal(outsideBuildPlace.errorKey, 'outOfBuildZonePlaceWarning');

  const insideBuildPlace = validateWorldSpeakerPlacement({
    x: WAREHOUSE_BUILD_ZONE.centerX,
    z: WAREHOUSE_BUILD_ZONE.centerZ,
    catalogId: 'sub_dx_horn',
    restrictToBuildZone: true,
  });
  assert.equal(insideBuildPlace.ok, true);

  // Outside warehouse quiet zone -> world placement allowed
  const parkPlace = validateWorldSpeakerPlacement({
    x: 12,
    z: 30,
    catalogId: 'sub_dx_horn',
    restrictToBuildZone: false,
  });
  assert.equal(parkPlace.ok, true);

  // Character hotbar slot deployment is also blocked if anchor or any speaker node lands in front yard
  const slotBlockedCenter = validateCharacterSlotWorldPlacement(null, { x: 0, z: 5, rotY: 0 });
  assert.equal(slotBlockedCenter.ok, false);
  assert.equal(slotBlockedCenter.errorKey, 'warehouseFrontYardNoPlaceWarning');

  const slotAllowed = validateCharacterSlotWorldPlacement(
    {
      slot: 1,
      title: 'Test Slot',
      savedAt: Date.now(),
      totalWatts: 2400,
      totalPrice: 2400,
      nodes: [{ catalogId: 'sub_dx_horn', dx: 0, dy: 0, dz: 0, dRotY: 0 }],
      cables: [],
    },
    { x: 0, z: 32, rotY: 0 },
  );
  assert.equal(slotAllowed.ok, true);
});

test('power amp frequency bands can be configured pre-build and edited before checkout confirmation', async () => {
  const {
    WAREHOUSE_BUILD_ZONE,
    createDraftBuildSpeakers,
    applyUpdateDraftCatalogAmpBands,
    computeSpeakerBuildCheckoutSummary,
    applySpeakerBuildCheckoutToBackpack,
    createEmptyCharacterSlots,
  } = await import('./catalog');

  // 1. Pre-build draft creation attaches chosen frequency band(s) right away
  const staged = createDraftBuildSpeakers(
    'amp_qsound_6500w',
    {
      x: WAREHOUSE_BUILD_ZONE.centerX,
      y: WAREHOUSE_BUILD_ZONE.floorY,
      z: WAREHOUSE_BUILD_ZONE.centerZ,
      rotY: 0,
    },
    1,
    'local',
    'cli_1',
    ['mid', 'high'],
  );
  assert.equal(staged.ok, true);
  assert.equal(staged.addedSpeakers.length, 1);
  assert.deepEqual(staged.addedSpeakers[0].ampBands, ['mid', 'high']);

  // 2. Toggle draft amp band before checkout confirmation -> updates summary & draft speakers
  const updated = applyUpdateDraftCatalogAmpBands(staged.addedSpeakers, 'amp_qsound_6500w', 'horn');
  assert.deepEqual(updated.nextBands, ['mid', 'horn']);
  const summary = computeSpeakerBuildCheckoutSummary(updated.draftSpeakers, 200000);
  assert.equal(summary.items.length, 1);
  assert.equal(summary.items[0].category, 'amp');
  assert.deepEqual(summary.items[0].ampBands, ['mid', 'horn']);

  // 3. Confirm checkout directly onto warehouse floor -> preserves chosen bands
  const placedCheckout = applySpeakerBuildCheckoutToBackpack({
    money: 200000,
    inventory: {},
    characterSlots: createEmptyCharacterSlots(),
    speakers: [],
    cables: [],
    draftSpeakers: updated.draftSpeakers,
    destination: 'keep_placed',
    ownerId: 'local',
    clientId: 'cli_1',
  });
  assert.equal(placedCheckout.ok, true);
  assert.equal(placedCheckout.addedSpeakers.length, 1);
  assert.deepEqual(placedCheckout.addedSpeakers[0].ampBands, ['mid', 'horn']);

  // 4. Confirm checkout into Backpack Hotbar slot -> preserves chosen bands in slot nodes
  const slotCheckout = applySpeakerBuildCheckoutToBackpack({
    money: 200000,
    inventory: {},
    characterSlots: createEmptyCharacterSlots(),
    speakers: [],
    cables: [],
    draftSpeakers: updated.draftSpeakers,
    destination: 'backpack_slot',
    targetSlot: 2,
    ownerId: 'local',
    clientId: 'cli_1',
  });
  assert.equal(slotCheckout.ok, true);
  assert.equal(slotCheckout.packedSlot, 2);
  assert.deepEqual(slotCheckout.characterSlots[2]?.nodes[0]?.ampBands, ['mid', 'horn']);
});

test('Wat Na Khok concrete courtyard (0.24m) and entrance driveway (0.20m) raise groundHeightAt and depress grass terrain mesh underneath', async () => {
  const {
    WAT_NA_KHOK_LAYOUT,
    computeTerrainMeshY,
    isPointInsideWatNaKhokCompound,
    isPointOnWatNaKhokDriveway,
  } = await import('./catalog');

  assert.equal(isPointInsideWatNaKhokCompound(WAT_NA_KHOK_LAYOUT.complexX, WAT_NA_KHOK_LAYOUT.complexZ), true);
  assert.equal(isPointOnWatNaKhokDriveway(WAT_NA_KHOK_LAYOUT.gateX, WAT_NA_KHOK_LAYOUT.gateZ), true);

  assert.equal(groundHeightAt(WAT_NA_KHOK_LAYOUT.complexX, WAT_NA_KHOK_LAYOUT.complexZ), 0.24);
  assert.equal(groundHeightAt(WAT_NA_KHOK_LAYOUT.demoPlazaX, WAT_NA_KHOK_LAYOUT.demoPlazaZ), 0.24);
  assert.equal(groundHeightAt(WAT_NA_KHOK_LAYOUT.gateX, WAT_NA_KHOK_LAYOUT.gateZ), 0.2);

  // Underlying terrain mesh must be depressed below 0 under Wat Na Khok concrete slabs so grass never Z-fights
  assert.ok(computeTerrainMeshY(WAT_NA_KHOK_LAYOUT.complexX, WAT_NA_KHOK_LAYOUT.complexZ) < -0.1);
  assert.ok(computeTerrainMeshY(WAT_NA_KHOK_LAYOUT.demoPlazaX, WAT_NA_KHOK_LAYOUT.demoPlazaZ) < -0.1);
  assert.ok(computeTerrainMeshY(WAT_NA_KHOK_LAYOUT.gateX, WAT_NA_KHOK_LAYOUT.gateZ) < -0.1);
});

test('Mobile WebView/APK falsely reporting fine pointer & hover keeps walk controls visible, soft keyboard typing is ignored, and D-pad vector normalizes cleanly', async () => {
  const {
    classifyViewportDevice,
    computeDpadVector,
    detectDesktopMouseKeyboard,
    resolveEffectiveShowTouchControls,
    shouldIgnoreKeyboardEventForInputDetection,
  } = await import('./inputHelpers');
  const { sanitizeSettings } = await import('./saveSystem');

  // 1. Android WebView / stylus phone reporting fine+hover must STILL show touch controls when isMobileDevice + hasTouch
  assert.equal(
    detectDesktopMouseKeyboard({
      hasFinePointer: true,
      canHover: true,
      hasAnyFinePointer: true,
      hasAnyHover: true,
      hasTouch: true,
      seenMouseEvent: false,
      seenKeyboardEvent: false,
      lastInputType: null,
      isMobileDevice: true,
    }),
    false,
  );
  // Even after a stray mouse event without hardware keyboard, mobile keeps touch controls visible
  assert.equal(
    detectDesktopMouseKeyboard({
      hasFinePointer: true,
      canHover: true,
      hasAnyFinePointer: true,
      hasAnyHover: true,
      hasTouch: true,
      seenMouseEvent: true,
      seenKeyboardEvent: false,
      lastInputType: 'mouse_keyboard',
      isMobileDevice: true,
    }),
    false,
  );
  // Tapping screen restores touch controls even if external mouse + keyboard were previously seen
  assert.equal(
    detectDesktopMouseKeyboard({
      hasFinePointer: true,
      canHover: true,
      hasAnyFinePointer: true,
      hasAnyHover: true,
      hasTouch: true,
      seenMouseEvent: true,
      seenKeyboardEvent: true,
      lastInputType: 'touch',
      isMobileDevice: true,
    }),
    false,
  );

  // 2. Mobile "Desktop Site" / high-DPI tablet > 1366px still receives touch controls when isMobileDevice is true
  const desktopSiteTablet = classifyViewportDevice(1440, 900, true, false, true);
  assert.equal(desktopSiteTablet.deviceMode, 'tablet');
  assert.equal(desktopSiteTablet.showTouchControls, true);

  // 3. Soft keyboard typing in INPUT / TEXTAREA / SELECT or IME keys must not count as hardware keyboard
  assert.equal(shouldIgnoreKeyboardEventForInputDetection('INPUT', false, 'a', 'KeyA', false), true);
  assert.equal(shouldIgnoreKeyboardEventForInputDetection('TEXTAREA', false, 'Enter', 'Enter', false), true);
  assert.equal(shouldIgnoreKeyboardEventForInputDetection('DIV', true, 'a', 'KeyA', false), true);
  assert.equal(shouldIgnoreKeyboardEventForInputDetection('BODY', false, 'Process', 'KeyA', false), true);
  assert.equal(shouldIgnoreKeyboardEventForInputDetection('BODY', false, 'w', 'KeyW', false), false);

  // 4. TouchControlsMode override ('auto' | 'always' | 'off')
  assert.equal(resolveEffectiveShowTouchControls(false, 'auto'), false);
  assert.equal(resolveEffectiveShowTouchControls(true, 'auto'), true);
  assert.equal(resolveEffectiveShowTouchControls(false, 'always'), true);
  assert.equal(resolveEffectiveShowTouchControls(true, 'off'), false);

  // 5. 4-Way D-pad vector calculation & diagonal normalization
  assert.deepEqual(computeDpadVector({ up: true, down: false, left: false, right: false }), { normX: 0, normY: -1 });
  assert.deepEqual(computeDpadVector({ up: false, down: true, left: false, right: false }), { normX: 0, normY: 1 });
  assert.deepEqual(computeDpadVector({ up: false, down: false, left: true, right: false }), { normX: -1, normY: 0 });
  assert.deepEqual(computeDpadVector({ up: false, down: false, left: false, right: true }), { normX: 1, normY: 0 });
  assert.deepEqual(computeDpadVector({ up: true, down: true, left: true, right: true }), { normX: 0, normY: 0 });
  const diag = computeDpadVector({ up: true, down: false, left: false, right: true });
  assert.ok(Math.abs(Math.hypot(diag.normX, diag.normY) - 1) < 1e-6);
  assert.ok(diag.normX > 0.7 && diag.normY < -0.7);

  // 6. Settings persistence preserves touchControlsMode & mobileWalkControlStyle
  const fallbackSettings = {
    graphics: {
      preset: 'high' as const,
      resolutionScale: 1,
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
      mouseSensitivity: 1,
      invertY: false,
      keyForward: 'KeyW',
      keyBackward: 'KeyS',
      keyLeft: 'KeyA',
      keyRight: 'KeyD',
      keyJump: 'Space',
      keySprint: 'ShiftLeft',
      keyVoice: 'KeyV',
      touchControlsMode: 'auto' as const,
      mobileWalkControlStyle: 'joystick' as const,
    },
  };
  const saved = sanitizeSettings(
    { controls: { touchControlsMode: 'always', mobileWalkControlStyle: 'dpad' } },
    fallbackSettings,
  );
  assert.equal(saved.controls.touchControlsMode, 'always');
  assert.equal(saved.controls.mobileWalkControlStyle, 'dpad');
});

test('Store catalog includes ป้ายชื่อสีรุ้ง (฿200), บูทเบส (฿110), high-tier items, and strict TrueMoney validation', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    SHOP_ITEMS,
    applyShopEntitlementUnlock,
    createDefaultStoreEntitlements,
    getShopItemById,
    hasValidImageMagicBytes,
    parseTrueMoneyGiftInput,
    sanitizeStoreEntitlements,
    validateShopAmountInput,
    validateSlipImageDataUrl,
  } = await import('./shopRules');

  assert.equal(SHOP_ITEMS.length, 6);
  const rainbow = getShopItemById('rainbow_nameplate');
  const bass = getShopItemById('bass_boost');
  assert.ok(rainbow);
  assert.equal(rainbow.name, 'ป้ายชื่อสีรุ้ง');
  assert.equal(rainbow.priceBaht, 200);
  assert.ok(bass);
  assert.equal(bass.name, 'บูทเบส');
  assert.equal(bass.priceBaht, 110);
  assert.ok(
    SHOP_ITEMS.some((i) => i.priceBaht >= 1000) && SHOP_ITEMS.some((i) => i.priceBaht >= 2000),
    'Store must include high-tier items',
  );

  // Strict TrueMoney Gift link validation
  const okUrl = parseTrueMoneyGiftInput('https://gift.truemoney.com/campaign/?v=019abcdef123456789');
  assert.equal(okUrl.ok, true);
  if (okUrl.ok) {
    assert.equal(okUrl.voucherId, '019abcdef123456789');
    assert.equal(okUrl.canonicalUrl, 'https://gift.truemoney.com/campaign/?v=019abcdef123456789');
  }
  const badOrigin = parseTrueMoneyGiftInput('https://evil.example.com/campaign/?v=019abcdef123456789');
  assert.equal(badOrigin.ok, false);
  const badShort = parseTrueMoneyGiftInput('short');
  assert.equal(badShort.ok, false);

  // Amount validation
  assert.equal(validateShopAmountInput('199', 200).ok, false);
  assert.equal(validateShopAmountInput('200', 200).ok, true);
  assert.equal(validateShopAmountInput('abc', 110).ok, false);

  // Slip validation + binary magic-byte header verification
  const fakePayload = Buffer.alloc(2400, 0x41).toString('base64');
  const slipParsed = validateSlipImageDataUrl(`data:image/png;base64,${fakePayload}`);
  assert.equal(slipParsed.ok, true);
  if (slipParsed.ok) {
    assert.equal(
      hasValidImageMagicBytes(Buffer.from(slipParsed.base64Data, 'base64'), 'image/png'),
      false,
      'Fake non-PNG bytes disguised as PNG data URL must fail magic-byte check',
    );
  }
  const realPngBytes = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(2200, 0x00),
  ]);
  assert.equal(hasValidImageMagicBytes(realPngBytes, 'image/png'), true);

  // Entitlement unlock & persistence sanitization
  let ent = createDefaultStoreEntitlements();
  const unlocked = applyShopEntitlementUnlock(ent, 10000, rainbow, {
    orderId: 'TM_ORDER_1',
    itemId: rainbow.id,
    itemName: rainbow.name,
    amountBaht: 200,
    voucherId: '019abcdef123456789',
    verifiedAt: Date.now(),
  });
  ent = unlocked.entitlements;
  assert.equal(ent.rainbowNameplateUnlocked, true);
  assert.equal(ent.bassBoostUnlocked, false);
  const sanitized = sanitizeStoreEntitlements(ent);
  assert.equal(sanitized.rainbowNameplateUnlocked, true);
  assert.equal(sanitized.purchaseHistory.length, 1);

  // Verify StoreShopModal.tsx, shopRules.ts, and /api/shop/* contain zero simulation/fake wording
  const forbiddenRe = /จำลอง|ปลอม|ทดสอบ|\bMock\b|\bFake\b|\bDemo\b/i;
  const shopModalSrc = fs.readFileSync(path.resolve('src/components/StoreShopModal.tsx'), 'utf8');
  const shopRulesSrc = fs.readFileSync(path.resolve('src/game/shopRules.ts'), 'utf8');
  const serverSrc = fs.readFileSync(path.resolve('server.ts'), 'utf8');
  const shopApiSlice = serverSrc.slice(
    serverSrc.indexOf("app.get('/api/shop/config'"),
    serverSrc.indexOf('const wss ='),
  );
  assert.equal(forbiddenRe.test(shopModalSrc), false, 'StoreShopModal must contain no simulation/fake wording');
  assert.equal(forbiddenRe.test(shopRulesSrc), false, 'shopRules must contain no simulation/fake wording');
  assert.equal(forbiddenRe.test(shopApiSlice), false, '/api/shop/* routes must contain no simulation/fake wording');
});

test('Green Market zone and HUD label are cleanly removed while Boonlert Studio Sound Demo 05 remains playable in MUSIC_TRACKS', async () => {
  const catalog = await import('./catalog');
  const { TRANSLATIONS } = await import('./i18n');

  assert.equal('GREEN_MARKET_ZONE_LAYOUT' in catalog, false, 'GREEN_MARKET_ZONE_LAYOUT should be removed');
  assert.equal('GREEN_MARKET_STAGE_AUDIO_URL' in catalog, false, 'GREEN_MARKET_STAGE_AUDIO_URL should be removed');
  assert.equal('computeGreenMarketStagePresence' in catalog, false, 'computeGreenMarketStagePresence should be removed');

  for (const lang of ['th', 'en', 'my', 'id', 'km'] as const) {
    assert.equal('hudTpGreenMarket' in TRANSLATIONS[lang], false, `hudTpGreenMarket should be removed from ${lang}`);
  }

  const track = catalog.MUSIC_TRACKS.find((t) => t.id === 'boonlert_studio_sound_demo_05');
  assert.ok(track, 'Boonlert Studio Sound Demo 05 must remain registered in MUSIC_TRACKS');
});

test('3 categorized uploaded tracks (Hotel California, รอพี่ที่นครพนม, Boonlert Sound Demo 05) are registered, categorized, and sized within budget', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { MUSIC_TRACKS, filterMusicTracksByQueryAndCategory } = await import('./catalog');

  const expectedThree = [
    {
      id: 'eagles_hotel_california',
      category: 'rock_pop' as const,
      titleIncludes: 'Hotel California',
      artistIncludes: 'Eagles',
      url: '/assets/aistudio/Eagles_-_Hotel_California__Official_Audio__0b111007.mp3',
    },
    {
      id: 'ro_phi_thi_nakhon_phanom_tai_orathai',
      category: 'lukthung' as const,
      titleIncludes: 'รอพี่ที่นครพนม',
      artistIncludes: 'ต่าย อรทัย',
      url: '/assets/aistudio/_______________-____________OFFICIAL_MV__ceaa028b.mp3',
    },
    {
      id: 'boonlert_studio_sound_demo_05',
      category: 'soundcheck' as const,
      titleIncludes: 'Boonlert Studio',
      artistIncludes: 'Boonlert Studio',
      url: '/assets/aistudio/SOUND_DEMO_________________________Boonlert_Studio__05_150f63f6.mp3',
    },
  ];

  const byId = new Map(MUSIC_TRACKS.map((tr) => [tr.id, tr]));
  assert.equal(new Set(MUSIC_TRACKS.map((tr) => tr.id)).size, MUSIC_TRACKS.length);

  for (const spec of expectedThree) {
    const tr = byId.get(spec.id);
    assert.ok(tr, `Missing track: ${spec.id}`);
    assert.equal(tr.category, spec.category);
    assert.equal(tr.type, 'file');
    assert.equal(tr.url, spec.url);
    assert.ok(tr.title.includes(spec.titleIncludes));
    assert.ok(tr.artist.includes(spec.artistIncludes));

    const abs = path.resolve(process.cwd(), 'public', spec.url.slice(1));
    assert.ok(fs.existsSync(abs), `Missing audio file on disk: ${abs}`);
    const bytes = fs.statSync(abs).size;
    assert.ok(bytes > 200_000, `Audio file too small: ${bytes}`);
    assert.ok(bytes <= 3_500_000, `Audio file should stay compact (${bytes} bytes)`);
  }

  assert.equal(
    filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'rock_pop', 'Hotel California').length,
    1,
  );
  assert.equal(
    filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'lukthung', 'นครพนม').length,
    1,
  );
  assert.equal(
    filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'soundcheck', 'Boonlert').length,
    3,
  );
});

test('Indonesian (id) and Khmer (km) translations have 100% key parity across TranslationPack, catalog labels, pickLangText, and flag icons', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { CATEGORY_LABELS, MUSIC_CATEGORY_LABELS } = await import('./catalog');
  const { TRANSLATIONS, pickLangText, t } = await import('./i18n');

  const thKeys = Object.keys(TRANSLATIONS.th).sort();
  for (const code of ['en', 'my', 'id', 'km'] as const) {
    const keys = Object.keys(TRANSLATIONS[code]).sort();
    assert.deepEqual(keys, thKeys, `TRANSLATIONS.${code} must define every key in TranslationPack`);
    for (const k of thKeys as Array<keyof typeof TRANSLATIONS.th>) {
      const val = t(code, k);
      assert.ok(typeof val === 'string' && val.trim().length > 0, `Empty '${code}' translation for ${String(k)}`);
    }
  }

  for (const cat of Object.keys(CATEGORY_LABELS) as Array<keyof typeof CATEGORY_LABELS>) {
    assert.ok(CATEGORY_LABELS[cat].id.trim().length > 0, `Missing 'id' category label for ${String(cat)}`);
    assert.ok(CATEGORY_LABELS[cat].km.trim().length > 0, `Missing 'km' category label for ${String(cat)}`);
  }

  for (const mc of Object.keys(MUSIC_CATEGORY_LABELS) as Array<keyof typeof MUSIC_CATEGORY_LABELS>) {
    assert.ok(MUSIC_CATEGORY_LABELS[mc].id.trim().length > 0, `Missing 'id' music category label for ${String(mc)}`);
    assert.ok(MUSIC_CATEGORY_LABELS[mc].km.trim().length > 0, `Missing 'km' music category label for ${String(mc)}`);
  }

  assert.equal(
    pickLangText('id', { th: 'ไทย', en: 'EN', my: 'မြန်မာ', id: 'Indonesia', km: 'ខ្មែរ' }),
    'Indonesia',
  );
  assert.equal(
    pickLangText('km', { th: 'ไทย', en: 'EN', my: 'မြန်မာ', id: 'Indonesia', km: 'ខ្មែរ' }),
    'ខ្មែរ',
  );

  // Verify LanguageFlagIcon renders distinct flags for all 5 languages (th, my, id, km, plus Union Jack for en)
  const flagSrc = fs.readFileSync(path.resolve('src/components/LanguageFlagIcon.tsx'), 'utf8');
  for (const code of ["'th'", "'my'", "'id'", "'km'", '#012169']) {
    assert.ok(flagSrc.includes(code), `LanguageFlagIcon must render flag for ${code}`);
  }
});

test('Newly added Indonesian Cek Sound & Subwoofer tracks exist on disk and are properly categorized across indo_sound and soundcheck', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { MUSIC_CATEGORY_LABELS, MUSIC_TRACKS, filterMusicTracksByQueryAndCategory } = await import('./catalog');

  const expectedTracks = [
    {
      id: 'dj_cek_sound_penggetar_kaca_v4_talango',
      category: 'indo_sound',
      url: '/assets/aistudio/DJ_CEK_SOUND_PENGGETAR_KACA_V4_FULL_BASS_GLERR_BY_TALANGO_MUSIK_96557817.mp3',
      artistMatch: 'Talango Music Production',
    },
    {
      id: 'dj_cek_sound_bass_middle_super_jernih_eva',
      category: 'indo_sound',
      url: '/assets/aistudio/DJ_CEK_SOUND___PENGGETAR_KACA___BASS_MIDDLE_SUPER_JERNIH_9358018e.mp3',
      artistMatch: 'Eva Revolution Production',
    },
    {
      id: 'dj_cek_sound_bass_opening_talango',
      category: 'soundcheck',
      url: '/assets/aistudio/DJ_CEK_SOUND_BASS_OPENING_PENGGETAR_KACA_BY_TALANGO_MUSIK_5d58cecb.mp3',
      artistMatch: 'Talango Music Production',
    },
    {
      id: 'dj_sub_woofer_bass_getarkan_dada_allkens',
      category: 'soundcheck',
      url: '/assets/aistudio/DJ_SUB_WOFER_BASS_COCOK_BUAT_GETARKAN_DADA_44465cec.mp3',
      artistMatch: 'Allkens Production BNP',
    },
  ] as const;

  const ids = MUSIC_TRACKS.map((tr) => tr.id);
  assert.equal(new Set(ids).size, ids.length, 'MUSIC_TRACKS ids must be unique');

  for (const spec of expectedTracks) {
    const track = MUSIC_TRACKS.find((tr) => tr.id === spec.id);
    assert.ok(track, `Expected track ${spec.id} in MUSIC_TRACKS`);
    assert.equal(track.category, spec.category);
    assert.equal(track.type, 'file');
    assert.equal(track.url, spec.url);
    assert.ok(track.artist.includes(spec.artistMatch));
    const diskPath = path.resolve('public', spec.url.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Audio file must exist at ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 500_000, `Audio file ${diskPath} must be non-empty`);
  }

  for (const langKey of ['th', 'en', 'my', 'id', 'km', 'desc'] as const) {
    assert.ok(
      MUSIC_CATEGORY_LABELS.indo_sound[langKey].trim().length > 0,
      `MUSIC_CATEGORY_LABELS.indo_sound.${langKey} must be non-empty`,
    );
  }

  const indoTracks = filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'indo_sound', '');
  assert.equal(indoTracks.length, 4);
  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'all', 'Talango').length, 2);
  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'all', 'Eva Revolution').length, 1);
  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'soundcheck', 'Allkens').length, 1);
  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'all', 'Cek Sound Indonesia').length, 4);
});

test('5 newly uploaded MP3 tracks exist on disk and are divided cleanly across battle_mix, soundcheck, lukthung, and rock_pop', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { MUSIC_CATEGORY_LABELS, MUSIC_TRACKS, filterMusicTracksByQueryAndCategory } = await import('./catalog');

  const expectedBatch = [
    {
      id: 'hislerim_kharisma_audio_battle_spl_db',
      category: 'battle_mix',
      url: '/assets/aistudio/HISLERIM_-_________________DEMO_AUDIO_BATTLE_SPL_DB_63c163bc.mp3',
      artistMatch: 'Kharisma Audio Bondowoso',
    },
    {
      id: 'battle_mix_dj_saithiha_basspower',
      category: 'battle_mix',
      url: '/assets/aistudio/Battle_Mix_______________DJ_SAITHIHA_REMIX___basspower__fyp_84db8e52.mp3',
      artistMatch: 'DJ Saithiha Remix',
    },
    {
      id: 'nhac_test_loa_speaker_test_edm',
      category: 'soundcheck',
      url: '/assets/aistudio/Nh_c_test_loa________c48d71c1.mp3',
      artistMatch: 'Sound Test Crew',
    },
    {
      id: 'severina_italiana_3cha_sisaket_radio',
      category: 'lukthung',
      url: '/assets/aistudio/_THAIREMIX_Severina_-_Italiana_3CHA_PROJECT_SISAKET_RADIO_9ee7e223.mp3',
      artistMatch: 'Sisaket Radio',
    },
    {
      id: 'akon_smack_that_youngxs_2k27_weerapat_rmx',
      category: 'rock_pop',
      url: '/assets/aistudio/___________tiktok___AKON_SMACK_THAT_YOUNGXS___2K27_V.______WEERAPAT_RMX_zZz_57cdcc23.mp3',
      artistMatch: 'Weerapat Remix',
    },
  ] as const;

  const ids = MUSIC_TRACKS.map((tr) => tr.id);
  assert.equal(new Set(ids).size, ids.length, 'MUSIC_TRACKS ids must remain unique');

  for (const spec of expectedBatch) {
    const track = MUSIC_TRACKS.find((tr) => tr.id === spec.id);
    assert.ok(track, `Expected track ${spec.id} in MUSIC_TRACKS`);
    assert.equal(track.category, spec.category);
    assert.equal(track.type, 'file');
    assert.equal(track.url, spec.url);
    assert.ok(track.artist.includes(spec.artistMatch));
    const diskPath = path.resolve('public', spec.url.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Audio file must exist at ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 500_000, `Audio file ${diskPath} must be non-empty`);
  }

  for (const langKey of ['th', 'en', 'my', 'id', 'km', 'desc'] as const) {
    assert.ok(
      MUSIC_CATEGORY_LABELS.battle_mix[langKey].trim().length > 0,
      `MUSIC_CATEGORY_LABELS.battle_mix.${langKey} must be non-empty`,
    );
  }

  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'battle_mix', '').length, 2);
  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'soundcheck', 'Nhạc Test Loa').length, 1);
  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'lukthung', 'Severina').length, 1);
  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'rock_pop', 'Smack That').length, 1);
  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'all', 'Kharisma').length, 1);
  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'all', 'Saithiha').length, 1);
});

test('offshore jet ski riders support throttle twisting, head scratching, and parked 3-way chat huddle offshore', async () => {
  const { computeJetSkiOrbitPose } = await import('./catalog');
  const { computeJetSkiRiderPose } = await import('./characterModel');

  // 1. All 3 craft remain safely offshore (z >= 250) and finite throughout full 30s cycle & wrap cleanly
  for (let t = 0; t <= 35; t += 0.5) {
    for (let idx = 0; idx < 3; idx++) {
      const p = computeJetSkiOrbitPose(t, idx);
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z), `Finite pose at t=${t}, idx=${idx}`);
      assert.ok(p.z >= 250, `Jet ski ${idx} must stay offshore (z=${p.z} >= 250) at t=${t}`);
    }
  }

  // Seamless periodic wrap (t=30 matches t=0)
  const p0 = computeJetSkiOrbitPose(0, 0);
  const p30 = computeJetSkiOrbitPose(30, 0);
  assert.ok(Math.hypot(p0.x - p30.x, p0.z - p30.z) < 0.05, '30s cycle wraps cleanly without teleport jump');

  // 2. Throttle-twisting revving phase (t=2.5 for rider 0 and t=28.3 takeoff)
  const revOrbit = computeJetSkiOrbitPose(2.5, 0);
  assert.ok(revOrbit.throttleTwist > 0.72, `Rider 0 should twist throttle during rev burst (got ${revOrbit.throttleTwist})`);
  assert.equal(revOrbit.actionMode, 'revving');
  const revRider = computeJetSkiRiderPose(2.5, 0, revOrbit);
  assert.ok(revRider.rightHandX < -0.35, `Throttle hand should twist backward (got ${revRider.rightHandX})`);
  assert.ok(revRider.torsoPitchX > 0.25, 'Rider should lean forward while revving throttle');
  assert.ok(revRider.thighPitchX < -1.0 && revRider.shinPitchX > 1.0, 'Seated legs straddle into footwells');

  // 3. Parked 3-way offshore chat huddle (t=19..25s)
  const park0 = computeJetSkiOrbitPose(19.4, 0);
  const park1 = computeJetSkiOrbitPose(19.4, 1);
  const park2 = computeJetSkiOrbitPose(19.4, 2);
  assert.ok(park0.speed < 0.5 && park1.speed < 0.5 && park2.speed < 0.5, 'All 3 jet skis slow to idle when parked chatting');
  assert.ok(park0.chatBlend > 0.9 && park1.chatBlend > 0.9 && park2.chatBlend > 0.9);
  const d01 = Math.hypot(park0.x - park1.x, park0.z - park1.z);
  const d02 = Math.hypot(park0.x - park2.x, park0.z - park2.z);
  const d12 = Math.hypot(park1.x - park2.x, park1.z - park2.z);
  assert.ok(d01 < 7.2 && d02 < 7.2 && d12 < 7.2, `All 3 jet skis huddle within 7.2m (got ${d01.toFixed(2)}, ${d02.toFixed(2)}, ${d12.toFixed(2)})`);
  assert.ok(d01 > 3.5 && d02 > 3.5 && d12 > 3.5, 'Huddle maintains hull clearance without overlapping');

  // Rider 0 scratches head around t=19.4 while Rider 1 speaks/gestures
  assert.equal(park0.actionMode, 'scratching_head');
  const scratchA = computeJetSkiRiderPose(19.4, 0, park0);
  const scratchB = computeJetSkiRiderPose(19.52, 0, computeJetSkiOrbitPose(19.52, 0));
  assert.ok(scratchA.rightArmX < -1.6 && scratchA.rightForearmX < -1.5, 'Scratching raises right arm & bends elbow to head');
  assert.notEqual(scratchA.rightForearmX, scratchB.rightForearmX, 'Scratching oscillates forearm smoothly');

  // Active speaker talks with mouth & left hand gestures during parked chat
  const chatBase = computeJetSkiOrbitPose(21.0, 0);
  const speakerIdx = chatBase.talkSpeakerIndex;
  const mouthSamples = [0, 0.08, 0.16, 0.24].map(
    (dt) => computeJetSkiRiderPose(21.0 + dt, speakerIdx, computeJetSkiOrbitPose(21.0 + dt, speakerIdx)).mouthOpen,
  );
  assert.ok(Math.max(...mouthSamples) > 0.1, `Speaker rider ${speakerIdx} animates mouth while talking`);
});

test('2 stage platforms in decorations and Skibidi JUEPAK track are registered with verified disk assets', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    SPEAKER_CATALOG,
    MUSIC_TRACKS,
    getCatalogItem,
    filterMusicTracksByQueryAndCategory,
  } = await import('./catalog');

  const stageIds = [
    {
      id: 'deco_truss_stage_stairs',
      image: '/assets/aistudio/___________1__2f848d70.webp',
      minW: 3.5,
    },
    {
      id: 'deco_folding_x_stage',
      image: '/assets/aistudio/images__30__a09c7f80.jpeg',
      minW: 2.2,
    },
  ] as const;

  assert.equal(new Set(SPEAKER_CATALOG.map((item) => item.id)).size, SPEAKER_CATALOG.length);

  for (const spec of stageIds) {
    const item = getCatalogItem(spec.id);
    assert.ok(item, `Stage item ${spec.id} must exist in SPEAKER_CATALOG`);
    assert.equal(item.category, 'decorations');
    assert.equal(item.stretchable, true, `${spec.id} should be stretchable`);
    assert.equal(item.referenceImage, spec.image);
    assert.ok(item.size[0] >= spec.minW && item.size[1] >= 0.6 && item.size[2] >= 1.2);
    const imgPath = path.resolve('public', spec.image.replace(/^\//, ''));
    assert.ok(fs.existsSync(imgPath), `Stage reference image missing on disk: ${imgPath}`);
  }

  const skibidi = MUSIC_TRACKS.find((tr) => tr.id === 'itim_skibidi_juepak');
  assert.ok(skibidi, 'itim_skibidi_juepak must exist in MUSIC_TRACKS');
  assert.equal(skibidi.category, 'dance_edm');
  assert.equal(skibidi.type, 'file');
  assert.equal(skibidi.url, '/assets/aistudio/_______Skibidi__-_JUEPAK__OFFICIAL_MV__1932a569.mp3');
  const mp3Path = path.resolve('public', skibidi.url.replace(/^\//, ''));
  assert.ok(fs.existsSync(mp3Path), `Audio file missing on disk: ${mp3Path}`);
  assert.ok(fs.statSync(mp3Path).size > 500_000, 'Skibidi MP3 must be non-empty');

  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'dance_edm', 'Skibidi').length, 1);
  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'all', 'JUEPAK').length, 1);
});

test('WARTECH BIPOLAR 3600 RMS amp is registered with verified photo and strictly green/red beat-reactive VU LEDs', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    SPEAKER_CATALOG,
    CLASSIC_VU_GREEN_HEX,
    CLASSIC_VU_RED_HEX,
    getCatalogItem,
    supportsVuPeakHold,
    isGreenRedPeakAmp,
    getChatriVuLedPalette,
    computeVuBarWithPeakHold,
  } = await import('./catalog');

  const amp = getCatalogItem('amp_wartech_3600rms');
  assert.ok(amp, 'amp_wartech_3600rms must exist in SPEAKER_CATALOG');
  assert.equal(amp.category, 'amp');
  assert.equal(amp.wattage, 3600);
  assert.equal(amp.price, 4200);
  assert.equal(amp.referenceImage, '/assets/aistudio/Screenshot_20261208_124627_TikTok_049bba7a.png');
  assert.equal(new Set(SPEAKER_CATALOG.map((item) => item.id)).size, SPEAKER_CATALOG.length);

  const imgPath = path.resolve('public', amp.referenceImage.replace(/^\//, ''));
  assert.ok(fs.existsSync(imgPath), `Reference image missing on disk: ${imgPath}`);
  assert.ok(fs.statSync(imgPath).size > 10_000, 'Reference image must be non-empty');

  assert.equal(supportsVuPeakHold('amp_wartech_3600rms'), true);
  assert.equal(isGreenRedPeakAmp('amp_wartech_3600rms'), true);

  // Strictly Green (rows 0..7) and Red (rows 8..10) — zero yellow/amber/cyan
  const palette = getChatriVuLedPalette(11);
  assert.equal(palette.length, 11);
  for (let i = 0; i < 8; i++) {
    assert.equal(palette[i], CLASSIC_VU_GREEN_HEX, `Row ${i} must be green`);
  }
  for (let i = 8; i < 11; i++) {
    assert.equal(palette[i], CLASSIC_VU_RED_HEX, `Row ${i} must be red`);
  }

  const midBeat = computeVuBarWithPeakHold(0.45, 0.55, 11, false);
  assert.ok(midBeat.litCount >= 4 && midBeat.litCount <= 7, 'Mid beat lights green rows');
  const heavyBeat = computeVuBarWithPeakHold(0.92, 0.96, 11, true);
  assert.ok(heavyBeat.peakIndex >= 9, 'Heavy kick/clip reaches top red peak LEDs');
});

test('PROEUROTECH I-2000B POWERAMP has Class TD specs, strictly green/yellow/red VU LEDs, and realistic spatial fan audio', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    SPEAKER_CATALOG,
    AMP_FAN_AMBIENCE_URL,
    AMP_FAN_AUDIBLE_RADIUS_M,
    CLASSIC_VU_GREEN_HEX,
    CLASSIC_VU_YELLOW_HEX,
    CLASSIC_VU_RED_HEX,
    getCatalogItem,
    supportsVuPeakHold,
    isGreenRedPeakAmp,
    getClassicVuLedPalette,
    computeVuBarWithPeakHold,
    computeAmpFanSpatialGain,
  } = await import('./catalog');

  const amp = getCatalogItem('amp_proeuro_i2000b');
  assert.ok(amp, 'amp_proeuro_i2000b must exist in SPEAKER_CATALOG');
  assert.equal(amp.category, 'amp');
  assert.equal(amp.wattage, 4000);
  assert.equal(amp.price, 4350);
  assert.equal(amp.referenceImage, '/assets/aistudio/gh_fcfb5088.jpg');
  assert.equal(new Set(SPEAKER_CATALOG.map((item) => item.id)).size, SPEAKER_CATALOG.length);

  const imgPath = path.resolve('public', amp.referenceImage.replace(/^\//, ''));
  assert.ok(fs.existsSync(imgPath), `Reference image missing on disk: ${imgPath}`);
  assert.ok(fs.statSync(imgPath).size > 10_000, 'Reference image must be non-empty');

  assert.equal(AMP_FAN_AMBIENCE_URL, '/assets/aistudio/dragon-studio-ceiling-fan-ambience-584737_2363b358.mp3');
  const fanMp3Path = path.resolve('public', AMP_FAN_AMBIENCE_URL.replace(/^\//, ''));
  assert.ok(fs.existsSync(fanMp3Path), `Fan ambience MP3 missing on disk: ${fanMp3Path}`);
  assert.ok(fs.statSync(fanMp3Path).size > 10_000, 'Fan ambience MP3 must be non-empty');

  assert.equal(supportsVuPeakHold('amp_proeuro_i2000b'), true);
  assert.equal(isGreenRedPeakAmp('amp_proeuro_i2000b'), false);

  // Strictly Green, Yellow, and Red (zero cyan/blue/white)
  const palette = getClassicVuLedPalette(8);
  assert.equal(palette.length, 8);
  const allowedColors = new Set([CLASSIC_VU_GREEN_HEX, CLASSIC_VU_YELLOW_HEX, CLASSIC_VU_RED_HEX]);
  for (const color of palette) {
    assert.ok(allowedColors.has(color), `Unexpected VU LED color: 0x${color.toString(16)}`);
  }
  assert.ok(palette.includes(CLASSIC_VU_GREEN_HEX));
  assert.ok(palette.includes(CLASSIC_VU_YELLOW_HEX));
  assert.ok(palette.includes(CLASSIC_VU_RED_HEX));

  const midBeat = computeVuBarWithPeakHold(0.68, 0.72, 8, false);
  assert.ok(midBeat.litCount >= 5 && midBeat.litCount <= 7, 'Mid-high beat reaches yellow LEDs');
  const heavyBeat = computeVuBarWithPeakHold(0.95, 0.98, 8, true);
  assert.equal(heavyBeat.peakIndex, 7, 'Heavy beat peaks at red top LED');

  const ampLoc = [{ x: 10, z: 20 }];
  const closeSingle = computeAmpFanSpatialGain({ listenerX: 10.5, listenerZ: 20.5, amps: ampLoc, inGameplay: true, muted: false });
  assert.equal(closeSingle, 0.86);
  const closeRack = computeAmpFanSpatialGain({
    listenerX: 10.5,
    listenerZ: 20.5,
    amps: [
      { x: 10, z: 20 },
      { x: 10, z: 20.3 },
      { x: 10, z: 20.6 },
      { x: 10, z: 20.9 },
    ],
    inGameplay: true,
    muted: false,
  });
  assert.equal(closeRack, 1);
  const midDistGain = computeAmpFanSpatialGain({ listenerX: 15, listenerZ: 20, amps: ampLoc, inGameplay: true, muted: false });
  assert.ok(midDistGain > 0.15 && midDistGain < 0.75, `Expected smooth attenuation at 5m, got ${midDistGain}`);
  assert.equal(
    computeAmpFanSpatialGain({ listenerX: 10 + AMP_FAN_AUDIBLE_RADIUS_M + 0.5, listenerZ: 20, amps: ampLoc, inGameplay: true, muted: false }),
    0,
  );
  assert.equal(computeAmpFanSpatialGain({ listenerX: 10, listenerZ: 20, amps: [], inGameplay: true, muted: false }), 0);
  assert.equal(computeAmpFanSpatialGain({ listenerX: 10, listenerZ: 20, amps: ampLoc, inGameplay: false, muted: false }), 0);
  assert.equal(computeAmpFanSpatialGain({ listenerX: 10, listenerZ: 20, amps: ampLoc, inGameplay: true, muted: true }), 0);
});

test('rhythmic bass screen wave, shockwave burst, radial blur, and envelope decay cleanly follow kick drops and settle between beats', async () => {
  const { computeCameraBeatEffect, stepBassWaveEnvelope } = await import('./catalog');

  const offBeat = computeCameraBeatEffect(
    { sub: 0.9, mid: 0.5, high: 0.4, peak: 0.92, kick: 0.95, kickHit: true, sustainedSub: 0.8 },
    1.0,
    true,
    false,
    1.5,
  );
  assert.equal(offBeat.waveAmount, 0);
  assert.equal(offBeat.shockwave, 0);
  assert.equal(offBeat.radialBlur, 0);
  assert.equal(offBeat.rgbSplit, 0);
  assert.equal(offBeat.rotZ, 0);

  const dropHit = computeCameraBeatEffect(
    { sub: 0.86, mid: 0.52, high: 0.4, peak: 0.94, kick: 0.92, kickHit: true, sustainedSub: 0.75 },
    1.0,
    true,
    true,
    1.15,
    1.4,
    true,
    4,
  );
  assert.ok(dropHit.waveAmount >= 0.75, `Expected strong screen wave on kick drop, got ${dropHit.waveAmount}`);
  assert.ok(dropHit.shockwave >= 0.65, `Expected radial shockwave on kick drop, got ${dropHit.shockwave}`);
  assert.ok(dropHit.radialBlur >= 0.65, `Expected radial ghost blur on kick drop, got ${dropHit.radialBlur}`);
  assert.ok(dropHit.rgbSplit >= 0.5, `Expected chromatic bass fringe on kick drop, got ${dropHit.rgbSplit}`);
  assert.ok(Math.abs(dropHit.rotZ) > 0.001, 'Expected subtle horizon roll on kick drop');

  // Envelope surges immediately on kickHit and decays cleanly in quiet valleys
  let env = stepBassWaveEnvelope(0, dropHit.waveAmount, true, true, 0.016);
  assert.ok(env >= 0.75, `Expected immediate wave surge on kickHit, got ${env}`);

  for (let i = 0; i < 25; i++) {
    env = stepBassWaveEnvelope(env, 0, false, true, 0.016);
  }
  assert.ok(env < 0.05, `Expected wave envelope to clear smoothly between beats (~400ms quiet), got ${env}`);

  assert.equal(stepBassWaveEnvelope(0.85, 0.9, true, false, 0.016), 0);
});

test('4 newly uploaded MP3 tracks including Nyxx_sound61 Discord Custom 90s track exist and match categories', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    MUSIC_CATEGORY_LABELS,
    MUSIC_TRACKS,
    OFFICIAL_DISCORD_DM_REPORT_TH,
    OFFICIAL_DISCORD_INVITE_URL,
    OFFICIAL_DISCORD_TITLE_TH,
    filterMusicTracksByQueryAndCategory,
  } = await import('./catalog');
  const { TRANSLATIONS } = await import('./i18n');

  const expectedBatch = [
    {
      id: 'movie_sound_90s_nyxx_custom',
      category: 'custom',
      url: '/assets/aistudio/__________90_______________9245e857.mp3',
      titleMatch: 'ซาวด์หนัง 90 ยุค',
      artistMatch: 'Nyxx_sound61',
    },
    {
      id: 'dance_slowbass_horeg_terbaru',
      category: 'indo_sound',
      url: '/assets/aistudio/DANCE_SLOWBASS____________HOREG_TERBARU_3dbcd4f4.mp3',
      titleMatch: 'HOREG TERBARU',
      artistMatch: 'Horeg Terbaru',
    },
    {
      id: 'sound_64_to_the_beat_nu_inter',
      category: 'soundcheck',
      url: '/assets/aistudio/___________64_-_TO_THE_BEAT__Original___Nu-INTER_Feat._Mike_Sound__63cf2e11.mp3',
      titleMatch: 'TO THE BEAT',
      artistMatch: 'Nu-INTER',
    },
    {
      id: 'movie_sound_002_bass_heavy',
      category: 'movie_sound',
      url: '/assets/aistudio/_______________________002____________________________________________________________ca77c76c.mp3',
      titleMatch: 'ซาวด์หนังกลางแปลง',
      artistMatch: 'Movie Sound',
    },
  ] as const;

  const ids = MUSIC_TRACKS.map((tr) => tr.id);
  assert.equal(new Set(ids).size, ids.length, 'MUSIC_TRACKS ids must stay unique');

  for (const spec of expectedBatch) {
    const track = MUSIC_TRACKS.find((tr) => tr.id === spec.id);
    assert.ok(track, `Expected track ${spec.id} in MUSIC_TRACKS`);
    assert.equal(track.category, spec.category);
    assert.equal(track.type, 'file');
    assert.equal(track.url, spec.url);
    assert.ok(track.title.includes(spec.titleMatch));
    assert.ok(track.artist.includes(spec.artistMatch));
    const diskPath = path.resolve('public', spec.url.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Audio file must exist at ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 500_000, `Audio file ${diskPath} must be non-empty`);
  }

  const customTracks = filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'custom', '');
  assert.equal(customTracks.length, 1);
  assert.equal(customTracks[0].id, 'movie_sound_90s_nyxx_custom');
  assert.ok(customTracks[0].artist.includes('Discord'));

  for (const langKey of ['th', 'en', 'my', 'id', 'km', 'desc'] as const) {
    assert.ok(MUSIC_CATEGORY_LABELS.custom[langKey].trim().length > 0);
  }
  for (const lang of ['th', 'en', 'my', 'id', 'km'] as const) {
    assert.ok(TRANSLATIONS[lang].musicTabCustom.trim().length > 0);
    assert.ok(TRANSLATIONS[lang].titleDiscordJoinTitle.trim().length > 0);
    assert.ok(TRANSLATIONS[lang].titleDiscordDmReport.trim().length > 0);
  }

  assert.equal(OFFICIAL_DISCORD_INVITE_URL, 'https://discord.gg/AuYdJnXeXN');
  assert.equal(OFFICIAL_DISCORD_TITLE_TH, 'กลุ่มเป็นทางการเครื่องไฟวัยรุ่น 2');
  assert.equal(OFFICIAL_DISCORD_DM_REPORT_TH, '📜 ติดต่อ DM แจ้งปัญหา เกมบั๊ก เครื่องไฟวัยรุ่น 2 🛎️');
  assert.equal(TRANSLATIONS.th.titleDiscordJoinTitle, OFFICIAL_DISCORD_TITLE_TH);
  assert.equal(TRANSLATIONS.th.titleDiscordDmReport, OFFICIAL_DISCORD_DM_REPORT_TH);
});

test('village bathing water jars and lids sit flush at rest and vibrate realistically when nearby speakers play bass', async () => {
  const {
    RURAL_VILLAGE_LAYOUT,
    VILLAGE_BATHING_JAR_SPOTS,
    computeVillageJarLidVibration,
  } = await import('./catalog');

  assert.equal(VILLAGE_BATHING_JAR_SPOTS.length, 8);
  for (const spot of VILLAGE_BATHING_JAR_SPOTS) {
    assert.ok(spot.radius > 0.3 && spot.height > 0.6);
    assert.ok(spot.lidStyle === 'zinc' || spot.lidStyle === 'wood');
    assert.ok(
      Math.hypot(spot.x - RURAL_VILLAGE_LAYOUT.centerX, spot.z - RURAL_VILLAGE_LAYOUT.centerZ) < 60,
      `Jar ${spot.id} should belong inside rural village compound`,
    );
  }

  const jar0 = VILLAGE_BATHING_JAR_SPOTS[0];
  const nearSub = [{ x: jar0.x + 2.5, z: jar0.z + 1.0, wattage: 2400, category: 'sub' as const }];
  const farSub = [{ x: jar0.x + 55, z: jar0.z, wattage: 3600, category: 'sub' as const }];

  // Silent or paused -> exact zero rest pose
  const silentPose = computeVillageJarLidVibration({
    jarX: jar0.x,
    jarZ: jar0.z,
    jarIndex: 0,
    speakers: nearSub,
    isPlaying: false,
    sub: 0.9,
    kick: 0.9,
    kickHit: true,
    elapsedSec: 1.25,
  });
  assert.deepEqual(silentPose, { intensity: 0, offsetY: 0, tiltX: 0, tiltZ: 0, yawJitter: 0 });

  // Out of acoustic range (>= 42m) -> zero vibration
  const farPose = computeVillageJarLidVibration({
    jarX: jar0.x,
    jarZ: jar0.z,
    jarIndex: 0,
    speakers: farSub,
    isPlaying: true,
    sub: 0.9,
    kick: 0.9,
    kickHit: true,
    elapsedSec: 1.25,
  });
  assert.deepEqual(farPose, { intensity: 0, offsetY: 0, tiltX: 0, tiltZ: 0, yawJitter: 0 });

  // Active nearby bass -> lid lifts upward (offsetY > 0) and tilts realistically
  const normalHit = computeVillageJarLidVibration({
    jarX: jar0.x,
    jarZ: jar0.z,
    jarIndex: 0,
    speakers: nearSub,
    isPlaying: true,
    sub: 0.78,
    kick: 0.74,
    kickHit: false,
    bassBoostActive: false,
    elapsedSec: 1.25,
  });
  assert.ok(normalHit.intensity > 0.25, `Expected strong lid intensity, got ${normalHit.intensity}`);
  assert.ok(normalHit.offsetY > 0.008, `Expected positive lid hop offsetY, got ${normalHit.offsetY}`);
  assert.ok(
    Math.abs(normalHit.tiltX) > 0.01 || Math.abs(normalHit.tiltZ) > 0.01,
    'Expected visible lid chatter tilt',
  );

  // Bass boost + kickHit drives stronger bounce than moderate normal sub
  const boostedHit = computeVillageJarLidVibration({
    jarX: jar0.x,
    jarZ: jar0.z,
    jarIndex: 0,
    speakers: nearSub,
    isPlaying: true,
    sub: 0.95,
    kick: 0.92,
    kickHit: true,
    bassPunchBoost: 1.5,
    bassBoostActive: true,
    elapsedSec: 1.25,
  });
  assert.ok(boostedHit.intensity > normalHit.intensity);
  assert.ok(boostedHit.offsetY > normalHit.offsetY);
});

test('Test 106: Praditcharoen TURBO 5500 power amp uses single-dot peak meter mode and balanced specs', () => {
  const item = getCatalogItem('amp_praditcharoen_turbo5500');
  assert.ok(item, 'amp_praditcharoen_turbo5500 must exist in SPEAKER_CATALOG');
  assert.equal(item.category, 'amp');
  assert.equal(item.wattage, 7200);
  assert.equal(item.price, 5600);
  assert.equal(supportsSingleDotPeakAmp('amp_praditcharoen_turbo5500'), true);

  const vuState = createVuPeakHoldState();
  const dotIdx = computeSingleDotPeakLedIndex(0.75, 10);
  assert.ok(dotIdx >= 1 && dotIdx < 10);
  const nextVuState = stepSingleDotPeakIndicator(vuState, 0.85, 0.05);
  assert.ok(nextVuState.peakLevel >= 0.8);
});

test('Test 107: December Christmas Snow Festival schedule, beach skaters, village NPCs, snow sweeper truck, and playlist transport', () => {
  // Schedule detection across December & non-December dates + URL overrides
  const dec9 = getChristmasHolidayState(new Date(Date.UTC(2026, 11, 9, 12, 0, 0)));
  assert.equal(dec9.isHolidayActive, true);
  assert.equal(dec9.phase, 'christmas_festival');
  assert.equal(dec9.snowActive, true);
  assert.equal(dec9.skatersActive, true);
  assert.equal(dec9.villageWinterActive, true);

  const dec24 = getChristmasHolidayState(new Date(Date.UTC(2026, 11, 24, 12, 0, 0)));
  assert.equal(dec24.isHolidayActive, true);
  assert.equal(dec24.phase, 'christmas_eve');

  const dec25 = getChristmasHolidayState(new Date(Date.UTC(2026, 11, 25, 12, 0, 0)));
  assert.equal(dec25.isHolidayActive, true);
  assert.equal(dec25.phase, 'christmas_day');

  const jul15 = getChristmasHolidayState(new Date(Date.UTC(2026, 6, 15, 12, 0, 0)));
  assert.equal(jul15.isHolidayActive, false);
  assert.equal(jul15.phase, 'off');

  assert.equal(getChristmasHolidayState(new Date(Date.UTC(2026, 6, 15, 12, 0, 0)), 'eve').phase, 'christmas_eve');
  assert.equal(getChristmasHolidayState(new Date(Date.UTC(2026, 6, 15, 12, 0, 0)), 'day').phase, 'christmas_day');
  assert.equal(getChristmasHolidayState(new Date(Date.UTC(2026, 11, 25, 12, 0, 0)), 'off').phase, 'off');

  // 3 Beach Ice Skaters stay on frozen rink surface and avoid overlapping tree pier
  const skaterPositions = [0, 1, 2].map((i) => computeIceSkaterPose(4.2, i));
  for (let i = 0; i < skaterPositions.length; i++) {
    const s = skaterPositions[i];
    assert.equal(s.y, BEACH_ICE_RINK_LAYOUT.surfaceY);
    assert.ok(s.speed > 2, `Skater ${i} must be gliding`);
    const distToIsland = Math.hypot(s.x - BEACH_ICE_RINK_LAYOUT.islandX, s.z - BEACH_ICE_RINK_LAYOUT.islandZ);
    assert.ok(distToIsland > 5.0, `Skater ${i} must stay clear of tree pier`);
  }

  // 6 Village Winter NPCs cycle through sweep -> throw -> dodge -> slide -> enter_house -> indoors -> exit_house
  assert.equal(VILLAGE_WINTER_NPC_SPECS.length, 6);
  const actionsSeen = new Set<string>();
  let sawFlyingArc = false;
  for (let t = 0; t < 28; t += 0.5) {
    const pose = computeVillageWinterActivityPose(t, 0);
    actionsSeen.add(pose.action);
    if (pose.snowballFlying && pose.snowballY > groundHeightAt(pose.snowballX, pose.snowballZ) + 0.5) {
      sawFlyingArc = true;
    }
  }
  for (const req of ['sweep', 'throw', 'dodge', 'slide', 'enter_house', 'indoors', 'exit_house']) {
    assert.ok(actionsSeen.has(req), `Expected village winter NPC action ${req}`);
  }
  assert.ok(sawFlyingArc, 'Expected parabolic flying snowball arc');

  // Autonomous Municipal Snow-Sweeper Truck closed road loop
  const sw0 = computeSnowSweeperRoadPose(0);
  const sw1 = computeSnowSweeperRoadPose(2.5);
  assert.equal(sw0.speed, 13);
  assert.ok(Math.hypot(sw1.x - sw0.x, sw1.z - sw0.z) > 10, 'Snow sweeper must move continuously');

  // Next / Prev music track cycling
  const firstTrack = MUSIC_TRACKS[0];
  const nextTrack = getNextMusicTrack(firstTrack.id, 'all', '');
  assert.notEqual(nextTrack.id, firstTrack.id);
  const backTrack = getPrevMusicTrack(nextTrack.id, 'all', '');
  assert.equal(backTrack.id, firstTrack.id);
});

test('Verify newly added audio tracks (Sound Check V3, Sound Demo 5, and Lok Bai Ti 2) exist in MUSIC_TRACKS', () => {
  const track1 = MUSIC_TRACKS.find((tr) => tr.id === 'sound_check_v3_y2mate');
  assert.ok(track1, 'sound_check_v3_y2mate must be registered in MUSIC_TRACKS');
  assert.equal(track1.category, 'soundcheck');

  const track2 = MUSIC_TRACKS.find((tr) => tr.id === 'sound_demo_5_hswmkb3rrka');
  assert.ok(track2, 'sound_demo_5_hswmkb3rrka must be registered in MUSIC_TRACKS');
  assert.equal(track2.category, 'soundcheck');

  const track3 = MUSIC_TRACKS.find((tr) => tr.id === 'lok_bai_ti_2_dance_3cha_dj_gez');
  assert.ok(track3, 'lok_bai_ti_2_dance_3cha_dj_gez must be registered in MUSIC_TRACKS');
  assert.equal(track3.category, 'dance_edm');
});

test('Verify latest 3 audio tracks exist in MUSIC_TRACKS', () => {
  const t1 = MUSIC_TRACKS.find((tr) => tr.id === 'slow_blues_version_ai_cover_bass');
  assert.ok(t1, 'slow_blues_version_ai_cover_bass must be registered');
  assert.equal(t1.category, 'soundcheck');

  const t2 = MUSIC_TRACKS.find((tr) => tr.id === 'hai_kerry_ma_song_dai_bo_bell_nipada');
  assert.ok(t2, 'hai_kerry_ma_song_dai_bo_bell_nipada must be registered');
  assert.equal(t2.category, 'lukthung');

  const t3 = MUSIC_TRACKS.find((tr) => tr.id === 'team_ngan_ya_ue_inter_tam_ma_tam_to');
  assert.ok(t3, 'team_ngan_ya_ue_inter_tam_ma_tam_to must be registered');
  assert.equal(t3.category, 'soundcheck');
});

test('Verify latest new audio tracks exist in MUSIC_TRACKS', () => {
  const t3 = MUSIC_TRACKS.find((tr) => tr.id === 'sound_64_to_the_beat_nu_inter');
  assert.ok(t3, 'sound_64_to_the_beat_nu_inter must be registered');
  assert.equal(t3.category, 'soundcheck');

  const t4 = MUSIC_TRACKS.find((tr) => tr.id === 'piu_piu_piu_sound_effect');
  assert.ok(t4, 'piu_piu_piu_sound_effect must be registered');
  assert.equal(t4.category, 'soundcheck');

  const t5 = MUSIC_TRACKS.find((tr) => tr.id === 'movie_sound_002_bass_heavy');
  assert.ok(t5, 'movie_sound_002_bass_heavy must be registered');
  assert.equal(t5.category, 'movie_sound');
});

test('Verify TikTok 2026 Alu Giang remix track exists in MUSIC_TRACKS', () => {
  const t = MUSIC_TRACKS.find((tr) => tr.id === 'tiktok_2026_alu_giang_remix');
  assert.ok(t, 'tiktok_2026_alu_giang_remix must be registered');
  assert.equal(t.category, 'dance_edm');
});

test('Verify newly added categorized tracks (IndiHome Paket Phoenix & เมรี กระแต-กระต่าย อาร์สยาม) exist in MUSIC_TRACKS', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { MUSIC_TRACKS, filterMusicTracksByQueryAndCategory } = await import('./catalog');

  const ids = MUSIC_TRACKS.map((tr) => tr.id);
  assert.equal(new Set(ids).size, ids.length, 'MUSIC_TRACKS ids must stay unique');

  const newTracks = [
    {
      id: 'indihome_paket_phoenix_full',
      category: 'indo_sound',
      url: '/assets/aistudio/IndiHome_Paket_Phoenix_full_version_174b68ae.mp3',
      query: 'IndiHome',
    },
    {
      id: 'meri_kratae_kratai_rsiam',
      category: 'lukthung',
      url: '/assets/aistudio/____________-_________________Official_MV__c4f09786.mp3',
      query: 'เมรี',
    },
  ] as const;

  for (const spec of newTracks) {
    const track = MUSIC_TRACKS.find((tr) => tr.id === spec.id);
    assert.ok(track, `Expected track ${spec.id} in MUSIC_TRACKS`);
    assert.equal(track.category, spec.category);
    assert.equal(track.type, 'file');
    assert.equal(track.url, spec.url);
    const diskPath = path.resolve('public', spec.url.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Audio file must exist at ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 500_000, `Audio file ${diskPath} must be non-empty`);
    assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, spec.category, spec.query).length, 1);
  }
});

test('Realistic iPhone HUD & 3D character smartphone rules, drag docking, live dB meter, camera framing, and 5-language i18n work accurately', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    ATTACHED_IPHONE_WALLPAPER_URL,
    DEFAULT_PHONE_SETTINGS,
    appendPhonePhoto,
    computeLiveDecibelReadout,
    computePhoneCameraRigPose,
    removePhonePhoto,
    resolveDraggedPhoneSide,
    sanitizePhoneGallery,
    sanitizePhoneSettings,
  } = await import('./phoneRules');
  const { computeCharacterPhoneHoldPose } = await import('./characterModel');
  const { TRANSLATIONS } = await import('./i18n');

  // 1. Attached iPhone wallpaper asset exists in public/
  const wallpaperDiskPath = path.resolve('public', ATTACHED_IPHONE_WALLPAPER_URL.replace(/^\//, ''));
  assert.ok(fs.existsSync(wallpaperDiskPath), `Attached iPhone wallpaper must exist at ${wallpaperDiskPath}`);
  assert.equal(DEFAULT_PHONE_SETTINGS.wallpaperId, 'attached');
  assert.equal(DEFAULT_PHONE_SETTINGS.side, 'right');

  // 2. Character 3D phone-raise animation pose transitions smoothly & differentiates front selfie vs back camera
  const restPose = computeCharacterPhoneHoldPose(0, 'back');
  assert.equal(restPose.rightArmX, 0);
  assert.equal(restPose.rightForearmX, 0);

  const backHold = computeCharacterPhoneHoldPose(1, 'back');
  const frontSelfie = computeCharacterPhoneHoldPose(1, 'front');
  assert.ok(backHold.rightArmX < -1.0, 'Holding phone raises right arm upward/forward');
  assert.ok(backHold.rightForearmX < -0.5, 'Back camera bends forearm cleanly toward chest/eye level');
  assert.ok(frontSelfie.rightArmX < backHold.rightArmX, 'Front selfie extends arm higher/further forward');
  assert.ok(Math.abs(frontSelfie.rightForearmX) < Math.abs(backHold.rightForearmX), 'Front selfie opens elbow slightly outward');

  // 3. Hand/pointer horizontal drag snaps Left vs Right with stable center deadband
  assert.equal(resolveDraggedPhoneSide(200, 1280, 'right'), 'left');
  assert.equal(resolveDraggedPhoneSide(1050, 1280, 'left'), 'right');
  assert.equal(resolveDraggedPhoneSide(640, 1280, 'left'), 'left');
  assert.equal(resolveDraggedPhoneSide(640, 1280, 'right'), 'right');

  // 4. Live decibel meter stays quiet when stopped, and climbs realistically in front of loud speakers
  const idleDb = computeLiveDecibelReadout({
    rigSplDb: 132,
    listenGain: 1,
    listenZone: 'front',
    meter: { sub: 0, mid: 0, high: 0, peak: 0 },
    isPlaying: false,
    hasSpeakers: true,
  });
  assert.equal(idleDb.tier, 'quiet');
  assert.ok(idleDb.splDb < 45);

  const loudDb = computeLiveDecibelReadout({
    rigSplDb: 136,
    listenGain: 1,
    listenZone: 'front',
    meter: { sub: 0.92, mid: 0.78, high: 0.65, peak: 0.9 },
    isPlaying: true,
    hasSpeakers: true,
  });
  assert.equal(loudDb.tier, 'extreme');
  assert.ok(loudDb.splDb >= 122, `Expected extreme SPL readout near rig (got ${loudDb.splDb})`);
  assert.ok(loudDb.subPct > 80);

  // 5. Camera rig framing: front looks back at player from +forward, back aims out into the 3D scene
  const backCam = computePhoneCameraRigPose({
    playerX: 10,
    playerY: 0,
    playerZ: 20,
    playerRotY: 0,
    camPitch: 0,
    facing: 'back',
  });
  const frontCam = computePhoneCameraRigPose({
    playerX: 10,
    playerY: 0,
    playerZ: 20,
    playerRotY: 0,
    camPitch: 0,
    facing: 'front',
  });
  assert.ok(backCam.lookAt[2] > backCam.eye[2] + 10, 'Back camera looks forward along player +Z direction');
  assert.ok(frontCam.eye[2] > 20.8 && frontCam.lookAt[2] < frontCam.eye[2], 'Front camera stands ahead of character and frames face & iPhone');

  // 6. Settings & Gallery persistence sanitization
  const cleanSettings = sanitizePhoneSettings({ side: 'left', brightness: 99, scale: 0.2, wallpaperId: 'midnight' });
  assert.equal(cleanSettings.side, 'left');
  assert.equal(cleanSettings.brightness, 1);
  assert.equal(cleanSettings.scale, 0.85);
  assert.equal(cleanSettings.wallpaperId, 'midnight');

  const g1 = appendPhonePhoto([], {
    id: 'p1',
    dataUrl: 'data:image/jpeg;base64,abc123',
    facing: 'front',
    takenAt: 1700000000000,
    splDb: 118,
  });
  assert.equal(g1.length, 1);
  const sanitizedG = sanitizePhoneGallery([...g1, { id: 'bad', dataUrl: 'http://evil.invalid' }]);
  assert.equal(sanitizedG.length, 1);
  assert.equal(removePhonePhoto(sanitizedG, 'p1').length, 0);

  // 7. All 5 UI languages define every iPhone translation key
  const requiredPhoneKeys = [
    'hudPhoneBtn',
    'phoneDragHint',
    'phoneSwapSideBtn',
    'phoneBackHome',
    'phonePutDownBtn',
    'phoneAppMessage',
    'phoneAppSettings',
    'phoneAppDecibel',
    'phoneAppCamera',
    'phoneAppGallery',
    'phoneMsgGlobalTab',
    'phoneMsgRoomTab',
    'phoneCamFrontLabel',
    'phoneCamBackLabel',
    'phoneCamSavedToast',
    'phoneGalleryEmpty',
  ] as const;
  for (const langCode of ['th', 'en', 'my', 'id', 'km'] as const) {
    for (const key of requiredPhoneKeys) {
      assert.ok(
        typeof TRANSLATIONS[langCode][key] === 'string' && TRANSLATIONS[langCode][key].trim().length > 0,
        `Missing iPhone translation key "${key}" for language "${langCode}"`,
      );
    }
  }
});

test('Chadow DJ.Kung Dance track, AEK Sound 3D neon sign, lighting clarity, and Mobile Optimizer work cleanly', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { computeSunMoonCyclePose } = await import('./catalog');
  const { createOptimizerState, stepPerformanceOptimizer } = await import('./optimizer');
  const { buildLockedGraphicsSettings } = await import('./saveSystem');

  // 1. Categorized Chadow dance remix track & MP3 file check
  const chadowTrack = MUSIC_TRACKS.find((t) => t.id === 'chadow_dj_kung_dance_mix');
  assert.ok(chadowTrack, 'chadow_dj_kung_dance_mix must be registered in MUSIC_TRACKS');
  assert.equal(chadowTrack.category, 'dance_edm');
  assert.equal(chadowTrack.url, '/assets/aistudio/______________________Chadow____DJ.Kung_Dance___2997bc77.mp3');
  const mp3DiskPath = path.resolve(process.cwd(), 'public', chadowTrack.url.slice(1));
  assert.ok(fs.existsSync(mp3DiskPath), `Missing MP3 file on disk: ${mp3DiskPath}`);
  assert.ok(fs.statSync(mp3DiskPath).size > 500_000, 'MP3 attachment must be intact on disk');

  // 2. AEK Sound & Light 3D neon sign catalog item & reference image check
  const aekSign = getCatalogItem('deco_aek_sound_3d_sign');
  assert.ok(aekSign, 'deco_aek_sound_3d_sign must exist in SPEAKER_CATALOG');
  assert.equal(aekSign.category, 'decorations');
  assert.equal(aekSign.stretchable, true);
  assert.equal(aekSign.referenceImage, '/assets/aistudio/images__32__e5b8635f.jpeg');
  const imgDiskPath = path.resolve(process.cwd(), 'public', aekSign.referenceImage.slice(1));
  assert.ok(fs.existsSync(imgDiskPath), `Missing AEK reference image on disk: ${imgDiskPath}`);
  assert.ok(fs.statSync(imgDiskPath).size > 5_000);

  // 3. Crisp daylight lighting & dark night invariants
  const noonPose = computeSunMoonCyclePose(12 * 60, 'sunny');
  const nightPose = computeSunMoonCyclePose(23 * 60 + 30, 'night');
  assert.ok(noonPose.sunIntensity >= 3.2, 'Clear daylight sun key intensity boosted');
  assert.ok(noonPose.envIntensity >= 1.1, 'Clear daylight ambient environment boosted');
  assert.ok(noonPose.fogDensity <= 0.0016, 'Daylight haze reduced for sharp long-distance visibility');
  assert.ok(nightPose.envIntensity <= 0.15, 'Night environment remains genuinely dark');

  // 4. Mobile Optimizer thresholds & mobile graphics tier locking
  const mobileMax = buildLockedGraphicsSettings('max', undefined, true);
  const desktopMax = buildLockedGraphicsSettings('max', undefined, false);
  assert.equal(mobileMax.antiLagOptimizer, true, 'Mobile Max tier enables Mobile Optimizer automatically');
  assert.ok(mobileMax.resolutionScale < 1.0 && mobileMax.grassDensity < 1.0);
  assert.equal(desktopMax.antiLagOptimizer, false);

  let mobileOpt = createOptimizerState();
  let stepRes = stepPerformanceOptimizer(mobileOpt, 16.0, mobileMax, false, true);
  for (let i = 0; i < 6; i++) {
    stepRes = stepPerformanceOptimizer(stepRes.state, 36.0, mobileMax, false, true);
  }
  assert.equal(stepRes.isThrottling, true, 'Mobile optimizer steps down faster under 36ms load');
  assert.ok(stepRes.state.shadowUpdateInterval >= 2, 'Mobile optimizer throttles shadow refresh under load');
});

test('Distance culling hides far landmarks, foliage, grass, and props with hysteresis and mobile scaling', async () => {
  const { computeEnvironmentCullDistances, evaluateDistanceCullVisibility } = await import('./distanceCulling');

  const desktopHigh = computeEnvironmentCullDistances({
    isMobileDevice: false,
    graphicsSettings: { preset: 'high', potatoMode: false },
  });
  const desktopLow = computeEnvironmentCullDistances({
    isMobileDevice: false,
    graphicsSettings: { preset: 'low', potatoMode: false },
  });
  const mobileHigh = computeEnvironmentCullDistances({
    isMobileDevice: true,
    graphicsSettings: { preset: 'high', potatoMode: false },
  });
  const aerialHigh = computeEnvironmentCullDistances({
    isMobileDevice: false,
    graphicsSettings: { preset: 'high', potatoMode: false },
    isAerialOrFreeCam: true,
  });

  // Mobile and low presets cull tighter than desktop high; aerial expands cleanly
  assert.ok(mobileHigh.landmark < desktopHigh.landmark);
  assert.ok(desktopLow.foliage < desktopHigh.foliage);
  assert.ok(desktopLow.grass < desktopHigh.grass);
  assert.ok(aerialHigh.landmark > desktopHigh.landmark);

  // Far temple (-215, -395, r=88) from warehouse spawn (0, 0) is beyond desktopHigh.landmark (285)
  const farTempleVisible = evaluateDistanceCullVisibility({
    objX: -215,
    objZ: -395,
    radius: 88,
    playerX: 0,
    playerZ: 0,
    camX: 0,
    camZ: 8,
    maxDistance: desktopHigh.landmark,
    currentlyVisible: true,
  });
  assert.equal(farTempleVisible, false, 'Distant Wat Khok Nao should cull when at Speaker Warehouse');

  // Hysteresis prevents boundary flickering at maxDistance (+/- 7m deadband)
  const stayVisibleAtEdge = evaluateDistanceCullVisibility({
    objX: 194,
    objZ: 0,
    radius: 0,
    playerX: 0,
    playerZ: 0,
    camX: 0,
    camZ: 0,
    maxDistance: 190,
    currentlyVisible: true,
    hysteresisMeters: 14,
  });
  assert.equal(stayVisibleAtEdge, true, 'Visible object inside +7m hysteresis band stays visible');

  const stayHiddenAtEdge = evaluateDistanceCullVisibility({
    objX: 186,
    objZ: 0,
    radius: 0,
    playerX: 0,
    playerZ: 0,
    camX: 0,
    camZ: 0,
    maxDistance: 190,
    currentlyVisible: false,
    hysteresisMeters: 14,
  });
  assert.equal(stayHiddenAtEdge, false, 'Hidden object still outside -7m re-entry band stays hidden');

  const revealWhenCloser = evaluateDistanceCullVisibility({
    objX: 180,
    objZ: 0,
    radius: 0,
    playerX: 0,
    playerZ: 0,
    camX: 0,
    camZ: 0,
    maxDistance: 190,
    currentlyVisible: false,
    hysteresisMeters: 14,
  });
  assert.equal(revealWhenCloser, true, 'Object reveals cleanly once closer than maxDistance - 7m');

  // Camera near object keeps object visible even when player is far away (e.g. FreeCam)
  const visibleNearFreeCam = evaluateDistanceCullVisibility({
    objX: 250,
    objZ: 20,
    radius: 20,
    playerX: 0,
    playerZ: 0,
    camX: 240,
    camZ: 30,
    maxDistance: 145,
    currentlyVisible: false,
  });
  assert.equal(visibleNearFreeCam, true);

  // forceVisible keeps selected/active props visible regardless of distance
  const forced = evaluateDistanceCullVisibility({
    objX: 400,
    objZ: 400,
    radius: 0,
    playerX: 0,
    playerZ: 0,
    camX: 0,
    camZ: 0,
    maxDistance: 100,
    currentlyVisible: false,
    forceVisible: true,
  });
  assert.equal(forced, true);
});

test('BuildDock warehouse category strip enforces min-w-0 horizontal scrollability and scroll buttons', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const buildDockSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/BuildDock.tsx'),
    'utf8',
  );
  assert.ok(buildDockSrc.includes('data-testid="warehouse-category-tablist"'));
  assert.ok(buildDockSrc.includes('data-testid="category-scroll-left-btn"'));
  assert.ok(buildDockSrc.includes('data-testid="category-scroll-right-btn"'));
  assert.ok(buildDockSrc.includes('min-w-0 flex-1 overflow-x-auto touch-pan-x'));
});

test('DJ Lawey x P1 Motor dance track is categorized and post-intro small cookie loader restores data', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { filterMusicTracksByQueryAndCategory } = await import('./catalog');
  const {
    buildSavePayload,
    writeSaveSlot,
  } = await import('./saveSystem');
  const {
    DEFAULT_COOKIE_MANIFEST,
    loadGameDataFromCookieAfterIntro,
    readSessionDataCookie,
    writeSessionDataCookie,
  } = await import('./cookieDataLoader');

  const testMixer = sanitizeMixerState({
    trackId: 'macarena_sound_check',
    isPlaying: false,
    masterVolume: 0.85,
    bassGain: 4.5,
    midGain: 0,
    trebleGain: 2.0,
    subCrossoverHz: 110,
    highCrossoverHz: 3400,
    subBoost: false,
  });
  const testSettings = {
    graphics: {
      preset: 'high' as const,
      resolutionScale: 1,
      shadows: true,
      grassDensity: 1,
      sunGlare: true,
      antiLagOptimizer: false,
      cameraShakeBlur: true,
      potatoMode: false,
    },
    audio: {
      masterVolume: 0.9,
      bgmVolume: 0.6,
      rigVolume: 0.95,
      voiceVolume: 0.9,
      muted: false,
      vehicleMuted: false,
    },
    controls: {
      mouseSensitivity: 1,
      invertY: false,
      keyForward: 'KeyW',
      keyBackward: 'KeyS',
      keyLeft: 'KeyA',
      keyRight: 'KeyD',
      keyJump: 'Space',
      keySprint: 'ShiftLeft',
      keyVoice: 'KeyV',
      touchControlsMode: 'auto' as const,
      mobileWalkControlStyle: 'joystick' as const,
    },
    worldTimeMode: 'auto_fictional' as const,
    manualWorldTimeMinutes: 600,
  };

  // 1. New dance_edm track registration & MP3 presence
  const ids = MUSIC_TRACKS.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, 'MUSIC_TRACKS IDs must remain unique');
  const track = MUSIC_TRACKS.find((t) => t.id === 'dj_lawey_p1_motor_dance_remix');
  assert.ok(track, 'dj_lawey_p1_motor_dance_remix must exist in MUSIC_TRACKS');
  assert.equal(track.category, 'dance_edm');
  assert.equal(
    track.url,
    '/assets/aistudio/___________________________________________________________c33d239d.mp3',
  );
  const mp3Path = path.resolve(process.cwd(), 'public', track.url.slice(1));
  assert.ok(fs.existsSync(mp3Path), `Missing audio asset on disk: ${mp3Path}`);
  assert.ok(fs.statSync(mp3Path).size > 500_000);
  assert.equal(filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, 'dance_edm', 'DJ Lawey').length, 1);

  // 2. Small cookie manifest file on disk (< 1 KB)
  const manifestPath = path.resolve(process.cwd(), 'public', 'kfw2-cookie-manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'Missing kfw2-cookie-manifest.json');
  const manifestRaw = fs.readFileSync(manifestPath, 'utf8');
  assert.ok(manifestRaw.length < 1024, 'Cookie boot manifest must remain lightweight (< 1 KB)');
  const manifestJson = JSON.parse(manifestRaw);
  assert.equal(manifestJson.cookieName, DEFAULT_COOKIE_MANIFEST.cookieName);

  // 3. Compact cookie write/read & post-intro data hydration
  const mockStore = new Map<string, string>();
  const storage = {
    getItem: (k: string) => mockStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mockStore.set(k, v);
    },
    removeItem: (k: string) => {
      mockStore.delete(k);
    },
  };
  const mockDoc = { cookie: '' };

  // Write a saved slot_1 payload & a compact cookie pointing to slot_1 + prefs
  const savedPayload = buildSavePayload({
    slotId: 'slot_1',
    money: 48500,
    inventory: {},
    speakers: [],
    cables: [],
    mixer: testMixer,
    weatherMode: 'sunset',
    settings: testSettings,
    playerTransform: { x: 12, y: 0, z: 34, rotY: 1.1 },
    now: 1700000000000,
  });
  writeSaveSlot('slot_1', savedPayload, storage);

  const writeRes = writeSessionDataCookie(
    {
      v: 1,
      lang: 'en',
      langConfirmed: true,
      graphicsTier: 'max',
      playerName: 'DJTester',
      activeSlot: 'slot_1',
      lastLoadedAt: 1700000000000,
      dataVersion: 1,
    },
    DEFAULT_COOKIE_MANIFEST,
    mockDoc,
  );
  assert.equal(writeRes.written, true);
  assert.ok(writeRes.encodedBytes <= 512, `Cookie payload should be tiny, got ${writeRes.encodedBytes} bytes`);
  assert.ok(mockDoc.cookie.includes('SameSite=Lax'));

  const parsedCookie = readSessionDataCookie(DEFAULT_COOKIE_MANIFEST.cookieName, mockDoc);
  assert.equal(parsedCookie?.activeSlot, 'slot_1');
  assert.equal(parsedCookie?.playerName, 'DJTester');

  const mockFetch = (async () =>
    new Response(manifestRaw, { status: 200, headers: { 'Content-Type': 'application/json' } })) as typeof fetch;

  const introLoaded = await loadGameDataFromCookieAfterIntro({
    fallbackMixer: testMixer,
    fallbackSettings: testSettings,
    storage,
    doc: mockDoc,
    fetchImpl: mockFetch,
    now: 1700000050000,
  });

  assert.equal(introLoaded.manifestFetchedFromFile, true);
  assert.equal(introLoaded.cookieExisted, true);
  assert.equal(introLoaded.saveData?.slotId, 'slot_1');
  assert.equal(introLoaded.saveData?.money, 48500);
  assert.equal(storage.getItem('kfw2_lang'), 'en');
  assert.equal(storage.getItem('kfw2_lang_confirmed'), '1');
  assert.equal(storage.getItem('kfw2_player_name'), 'DJTester');
  assert.equal(introLoaded.graphicsLock.tier, 'max');

  // 4. Verify App.tsx triggers post-intro cookie data loading on intro finish
  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  assert.ok(appSrc.includes('loadGameDataFromCookieAfterIntro'));
});

test('Sound System Team / Clan creation rules, 1:1 20MB logo & Discord validation, QR ID parsing, moderation permissions, and UI wiring', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    TEAM_CREATION_FEE,
    TEAM_MIN_CAPACITY,
    TEAM_MAX_CAPACITY,
    TEAM_MAX_LOGO_FILE_BYTES,
    clampTeamCapacity,
    validateTeamLogoFileSize,
    isSquareAspectRatio,
    validateTeamLogoDimensions,
    validateTeamLogoDataUrl,
    sanitizeDiscordInviteUrl,
    validateTeamCreateInput,
    formatTeamJoinUrl,
    parseTeamIdFromInput,
    canModerateTarget,
    isMemberChatBlocked,
    formatRemainingDurationLabel,
  } = await import('./teamRules');

  // 1. Creation fee and capacity bounds
  assert.equal(TEAM_CREATION_FEE, 25_900);
  assert.equal(TEAM_MIN_CAPACITY, 10);
  assert.equal(TEAM_MAX_CAPACITY, 20);
  assert.equal(clampTeamCapacity(5), 10);
  assert.equal(clampTeamCapacity(28), 20);
  assert.equal(clampTeamCapacity(16), 16);

  // 2. Logo 20 MB limit & 1:1 aspect ratio + PNG magic bytes
  assert.equal(TEAM_MAX_LOGO_FILE_BYTES, 20 * 1024 * 1024);
  assert.equal(validateTeamLogoFileSize(512_000).ok, true);
  assert.equal(validateTeamLogoFileSize(20 * 1024 * 1024).ok, true);
  assert.equal(validateTeamLogoFileSize(20 * 1024 * 1024 + 1).ok, false);
  assert.equal(isSquareAspectRatio(512, 512), true);
  assert.equal(isSquareAspectRatio(1920, 1080), false);
  assert.equal(validateTeamLogoDimensions(800, 600).ok, false);

  const validPngBytes = Buffer.alloc(128, 0);
  validPngBytes[0] = 0x89;
  validPngBytes[1] = 0x50;
  validPngBytes[2] = 0x4e;
  validPngBytes[3] = 0x47;
  validPngBytes[4] = 0x0d;
  validPngBytes[5] = 0x0a;
  validPngBytes[6] = 0x1a;
  validPngBytes[7] = 0x0a;
  const pngUrl = `data:image/png;base64,${validPngBytes.toString('base64')}`;
  assert.equal(validateTeamLogoDataUrl(pngUrl).ok, true);
  assert.equal(
    validateTeamLogoDataUrl(`data:image/png;base64,${Buffer.from('<html>bad</html>').toString('base64')}`).ok,
    false,
  );

  // 3. Discord URL sanitization
  assert.deepEqual(sanitizeDiscordInviteUrl(''), { ok: true, url: undefined });
  assert.deepEqual(sanitizeDiscordInviteUrl('discord.gg/aeksound'), {
    ok: true,
    url: 'https://discord.gg/aeksound',
  });
  assert.equal(sanitizeDiscordInviteUrl('javascript:alert(1)').ok, false);
  assert.equal(sanitizeDiscordInviteUrl('https://evil.example.com/invite').ok, false);

  // 4. Team create validation
  assert.equal(
    validateTeamCreateInput({
      name: 'AEK Sound Team',
      visibility: 'private',
      password: '12',
      maxMembers: 15,
    }).ok,
    false,
  );
  const validTeam = validateTeamCreateInput({
    name: 'ตระกูลเบสหนัก',
    visibility: 'private',
    password: 'pass1234',
    discordUrl: 'https://discord.gg/bassteam',
    logoDataUrl: pngUrl,
    maxMembers: 18,
  });
  assert.equal(validTeam.ok, true);
  if (validTeam.ok) {
    assert.equal(validTeam.data.maxMembers, 18);
    assert.equal(validTeam.data.visibility, 'private');
  }

  // 5. QR URL formatting & ID parsing
  const qrUrl = formatTeamJoinUrl('https://kfw2.app', 'tm-9a8b7c');
  assert.equal(qrUrl, 'https://kfw2.app/?team=TM-9A8B7C');
  assert.equal(parseTeamIdFromInput(qrUrl), 'TM-9A8B7C');
  assert.equal(parseTeamIdFromInput(' tm-112233 '), 'TM-112233');

  // 6. Role hierarchy (Owner vs Admin vs Member) for Timeout / Suspend / Ban / Unban
  assert.equal(canModerateTarget('owner', 'admin', 'timeout'), true);
  assert.equal(canModerateTarget('owner', 'member', 'ban'), true);
  assert.equal(canModerateTarget('owner', 'member', 'promote_admin'), true);
  assert.equal(canModerateTarget('admin', 'member', 'timeout'), true);
  assert.equal(canModerateTarget('admin', 'member', 'suspend'), true);
  assert.equal(canModerateTarget('admin', 'member', 'ban'), true);
  assert.equal(canModerateTarget('admin', 'owner', 'ban'), false);
  assert.equal(canModerateTarget('admin', 'admin', 'timeout'), false);
  assert.equal(canModerateTarget('admin', 'member', 'promote_admin'), false);
  assert.equal(canModerateTarget('member', 'member', 'timeout'), false);
  assert.equal(canModerateTarget('owner', 'owner', 'ban', true), false);

  // 7. Chat blocking during timeout / suspension
  const now = 1_700_000_000_000;
  const timedOutBlock = isMemberChatBlocked({ timedOutUntil: now + 90_000, suspendedUntil: null }, now);
  assert.equal(timedOutBlock.blocked, true);
  assert.equal(timedOutBlock.reason, 'timed_out');
  assert.equal(formatRemainingDurationLabel(90), '1m 30s');
  assert.equal(
    isMemberChatBlocked({ timedOutUntil: now - 1000, suspendedUntil: null }, now).blocked,
    false,
  );
  assert.equal(
    isMemberChatBlocked({ timedOutUntil: null, suspendedUntil: now + 600_000 }, now).reason,
    'suspended',
  );

  // 8. UI, Server & Translation wiring check
  const hudSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TopHud.tsx'), 'utf8');
  const modalSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TeamModal.tsx'), 'utf8');
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8');
  assert.ok(hudSrc.includes('open-team-btn'));
  assert.ok(modalSrc.includes('QRCode.toDataURL'));
  assert.ok(modalSrc.includes('team-timeout-btn-'));
  assert.ok(modalSrc.includes('team-suspend-btn-'));
  assert.ok(modalSrc.includes('team-ban-btn-'));
  assert.ok(serverSrc.includes('/api/teams/:id/moderate'));
});

test('new credit entry เนยเลิฟเวอร์ includes avatar and ลั่นทุ่ง SS2 logo badge assets', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  assert.equal(CREDITS_TEAM.length, 4);
  const newest = CREDITS_TEAM[3];
  assert.equal(newest.name, 'เนยเลิฟเวอร์ 🧈');
  assert.ok(newest.role.includes('เจ้าของแมพลั่นทุ่ง'));
  assert.ok(newest.badgeImage && newest.badgeImage.endsWith('KuyRai_975ae69a.png'));

  const avatarPath = path.resolve(process.cwd(), 'public', newest.avatar.replace(/^\//, ''));
  const badgePath = path.resolve(process.cwd(), 'public', newest.badgeImage.replace(/^\//, ''));
  assert.ok(fs.existsSync(avatarPath), 'Missing avatar image for new credit');
  assert.ok(fs.existsSync(badgePath), 'Missing KuyRai_975ae69a.png badge image for new credit');
});

test('audio DSP voicing, compressed Raham Pro track, wardrobe UI, and gender locomotion animations', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { AUDIO_DSP_VOICING_PROFILE } = await import('./audioEngine');
  const { computeCharacterLocomotionPose } = await import('./characterModel');
  const { sanitizeCharacterAppearance, switchGenderPresetAppearance } = await import('./characterRules');

  // 1. Raham Pro track registered and compressed within 500 KB .. 1 MB
  const track = MUSIC_TRACKS.find((t) => t.id === 'raham_pro_speakers_edm_bass');
  assert.ok(track && track.url, 'Missing raham_pro_speakers_edm_bass track');
  assert.equal(track.category, 'soundcheck');
  const mp3Path = path.resolve(process.cwd(), 'public', track.url.replace(/^\//, ''));
  const mp3Bytes = fs.statSync(mp3Path).size;
  assert.ok(mp3Bytes > 500_000 && mp3Bytes < 1_000_000, `Unexpected track size: ${mp3Bytes}`);

  // 2. Soft deep tight bass + crystal-clear mids/highs DSP voicing
  assert.ok(AUDIO_DSP_VOICING_PROFILE.warmSubShelfHz < 70 && AUDIO_DSP_VOICING_PROFILE.warmSubShelfDb > 0);
  assert.ok(
    AUDIO_DSP_VOICING_PROFILE.boxyMudDipHz >= 150 &&
      AUDIO_DSP_VOICING_PROFILE.boxyMudDipHz <= 220 &&
      AUDIO_DSP_VOICING_PROFILE.boxyMudDipDb < 0,
  );
  assert.ok(AUDIO_DSP_VOICING_PROFILE.clarityPresenceDb > 0);
  assert.ok(AUDIO_DSP_VOICING_PROFILE.airShimmerShelfDb > 0);
  assert.ok(AUDIO_DSP_VOICING_PROFILE.upperRollOffHz > 16_000);

  // 3. Appearance sanitizer & gender preset switching
  const sanitized = sanitizeCharacterAppearance({ gender: 'female', hairColor: 'not-a-hex' });
  assert.equal(sanitized.gender, 'female');
  assert.match(sanitized.hairColor, /^#[0-9a-f]{6}$/);
  const switchedMale = switchGenderPresetAppearance(sanitized, 'male');
  assert.equal(switchedMale.gender, 'male');

  // 4. Distinct locomotion kinematics between male and female
  const maleWalk = computeCharacterLocomotionPose({
    walkPhase: 1.2,
    speed: 3.4,
    isGrounded: true,
    verticalVelocity: 0,
    elapsed: 1.0,
    landingCompression: 0,
    gender: 'male',
  });
  const femaleWalk = computeCharacterLocomotionPose({
    walkPhase: 1.2,
    speed: 3.4,
    isGrounded: true,
    verticalVelocity: 0,
    elapsed: 1.0,
    landingCompression: 0,
    gender: 'female',
  });
  assert.notEqual(maleWalk.hipsRollZ, femaleWalk.hipsRollZ);
  assert.notEqual(maleWalk.leftForearmX, femaleWalk.leftForearmX);

  const maleJump = computeCharacterLocomotionPose({
    walkPhase: 0,
    speed: 2.0,
    isGrounded: false,
    verticalVelocity: 5.0,
    elapsed: 1.0,
    landingCompression: 0,
    gender: 'male',
  });
  const femaleJump = computeCharacterLocomotionPose({
    walkPhase: 0,
    speed: 2.0,
    isGrounded: false,
    verticalVelocity: 5.0,
    elapsed: 1.0,
    landingCompression: 0,
    gender: 'female',
  });
  assert.notEqual(maleJump.leftLegX, femaleJump.leftLegX);

  // 5. Title wardrobe trigger wired cleanly
  const titleSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TitleOverlay.tsx'), 'utf8');
  assert.ok(titleSrc.includes('title-wardrobe-btn'));
  assert.ok(titleSrc.includes('menuWardrobe'));
  assert.ok(titleSrc.includes('member.badgeImage'));
});

test('Warehouse Studio Builder helpers, inspector panel, and dock integration work correctly', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    WAREHOUSE_SNAP_STEPS,
    WAREHOUSE_ANGLE_STEPS_DEG,
    cycleStepValue,
    formatStudioPrice,
    computeStudioTotalValue,
    pushDraftUndoSnapshot,
    popDraftUndoSnapshot,
    duplicateSpeakerInWarehouse,
    applyBatchMoveSpeakers,
    applyBatchSnapFloor,
    applyBatchResetRotation,
    formatCategoryEnglishTag,
  } = await import('./warehouseBuilder');
  const { WAREHOUSE_BUILD_ZONE, getCatalogItem } = await import('./catalog');

  assert.equal(cycleStepValue(WAREHOUSE_SNAP_STEPS, 1), 2);
  assert.equal(cycleStepValue(WAREHOUSE_SNAP_STEPS, 2), 0.1);
  assert.equal(cycleStepValue(WAREHOUSE_ANGLE_STEPS_DEG, 45), 90);
  assert.equal(cycleStepValue(WAREHOUSE_ANGLE_STEPS_DEG, 90), 15);
  assert.equal(formatStudioPrice(39800), '39,800$');
  assert.equal(formatStudioPrice(0), '0$');
  assert.equal(formatCategoryEnglishTag('sub'), 'SUBWOOFER');
  assert.equal(formatCategoryEnglishTag('amp'), 'POWER AMP');

  const sampleCat = getCatalogItem('sub_dx_horn');
  assert.ok(sampleCat);
  const srcSpeaker = {
    id: 'draft_test_1',
    catalogId: 'sub_dx_horn',
    ownerId: 'local',
    x: WAREHOUSE_BUILD_ZONE.centerX,
    y: WAREHOUSE_BUILD_ZONE.floorY + 1.5,
    z: WAREHOUSE_BUILD_ZONE.centerZ,
    rotY: Math.PI / 4,
    isDraftBuild: true,
  };
  assert.equal(computeStudioTotalValue([srcSpeaker]), sampleCat.price);

  const dup = duplicateSpeakerInWarehouse(srcSpeaker, 1.0, 0, 'draft_');
  assert.notEqual(dup.id, srcSpeaker.id);
  assert.ok(dup.x >= WAREHOUSE_BUILD_ZONE.minX && dup.x <= WAREHOUSE_BUILD_ZONE.maxX);
  assert.ok(dup.z >= WAREHOUSE_BUILD_ZONE.minZ && dup.z <= WAREHOUSE_BUILD_ZONE.maxZ);

  // Batch move, floor snap, reset rotation
  const moved = applyBatchMoveSpeakers([srcSpeaker, dup], new Set([srcSpeaker.id, dup.id]), { dx: 0.5, dy: 0.5 }, true);
  assert.equal(moved[0].y, Number((srcSpeaker.y + 0.5).toFixed(3)));
  const floored = applyBatchSnapFloor(moved, new Set([srcSpeaker.id]), WAREHOUSE_BUILD_ZONE.floorY);
  assert.equal(floored[0].y, Number(WAREHOUSE_BUILD_ZONE.floorY.toFixed(3)));
  assert.equal(floored[1].y, moved[1].y);
  const resetRot = applyBatchResetRotation(floored, new Set([srcSpeaker.id]));
  assert.equal(resetRot[0].rotY, 0);

  // Undo stack push/pop
  let undoStack = pushDraftUndoSnapshot([], []);
  undoStack = pushDraftUndoSnapshot(undoStack, [srcSpeaker]);
  const pop1 = popDraftUndoSnapshot(undoStack);
  assert.equal(pop1.restored?.length, 1);
  const pop2 = popDraftUndoSnapshot(pop1.nextStack);
  assert.equal(pop2.restored?.length, 0);
  const pop3 = popDraftUndoSnapshot(pop2.nextStack);
  assert.equal(pop3.restored, null);

  // Component wiring assertions
  const inspectorSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/WarehouseInspectorPanel.tsx'), 'utf8');
  for (const tid of [
    'warehouse-inspector-panel',
    'studio-copy-btn',
    'studio-edit-purchased-btn',
    'studio-gizmo-mode-btn',
    'studio-gizmo-toggle-btn',
    'studio-multiselect-btn',
    'studio-reset-btn',
    'studio-buy-btn',
    'studio-saveload-btn',
    'studio-undo-btn',
    'studio-snap-step-btn',
    'studio-angle-step-btn',
    'studio-nudge-left',
    'studio-nudge-right',
    'studio-nudge-up',
    'studio-nudge-down',
    'studio-nudge-fwd',
    'studio-nudge-back',
    'studio-rot-left',
    'studio-rot-right',
    'studio-snap-floor-btn',
    'studio-reset-rot-btn',
    'studio-delete-btn',
    'studio-confirm-btn',
  ]) {
    assert.ok(inspectorSrc.includes(tid), `Missing testid ${tid} in WarehouseInspectorPanel.tsx`);
  }

  const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/GameEngine.ts'), 'utf8');
  assert.ok(engineSrc.includes('public setGizmoVisible(visible: boolean)'));

  const buildDockSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/BuildDock.tsx'), 'utf8');
  assert.ok(buildDockSrc.includes('warehouse-quick-mode-rail'));
  assert.ok(buildDockSrc.includes('studio-active-category-label'));
});

test('127. Profanity filter masks Thai and English profanity with "#" while preserving safe words', () => {
  // Thai profanity & zero-width bypass
  const thaiRes = censorProfanity('สวัสดี ไอ้เหี้ย แล้วก็ เ\u200Bหี้\u200Dย นะ');
  assert.equal(thaiRes.censored, true);
  assert.ok(thaiRes.matchCount >= 2);
  assert.ok(!thaiRes.text.includes('เหี้ย'));
  assert.ok(thaiRes.text.includes('สวัสดี'));
  assert.ok(thaiRes.text.includes('#'));
  assert.equal(maskProfanityText('ควย'), '###');
  assert.equal(maskProfanityText('มึง'), '###');

  // English whole-word profanity only (must not corrupt substrings like class / asset)
  assert.equal(maskProfanityText('What the fuck man'), 'What the #### man');
  assert.equal(maskProfanityText('BULLSHIT!'), '########!');
  assert.equal(maskProfanityText('classic asset management'), 'classic asset management');

  // Clean Thai & empty inputs remain untouched
  const cleanRes = censorProfanity('สวัสดีครับ มาลองเทสเบสกัน');
  assert.equal(cleanRes.censored, false);
  assert.equal(cleanRes.matchCount, 0);
  assert.equal(cleanRes.text, 'สวัสดีครับ มาลองเทสเบสกัน');
  assert.equal(maskProfanityText(''), '');
});

test('128. Server restart scheduler picks non-repeating random minutes, deduplicates TTS announcements, enters maintenance, and references real WAV files', async () => {
  const fsMod = await import('node:fs');
  const pathMod = await import('node:path');
  // All 6 uploaded TTS WAV files must exist on disk
  for (const mark of SERVER_RESTART_MINUTE_MARKS) {
    const rel = SERVER_RESTART_TTS_AUDIO[mark].replace(/^\//, '');
    const fullPath = pathMod.resolve(process.cwd(), 'public', rel);
    assert.ok(fsMod.existsSync(fullPath), `Missing TTS WAV asset for ${mark} min: ${fullPath}`);
  }

  // Non-repeating random pick across consecutive cycles
  for (const prev of SERVER_RESTART_MINUTE_MARKS) {
    for (let s = 0; s < 10; s++) {
      const picked = pickRandomRestartMinutes(prev, () => s / 10);
      assert.notEqual(picked, prev, `Picked minute ${picked} must not repeat previous ${prev}`);
    }
  }

  // Announcement deduplication within one cycle
  const t0 = 1_000_000;
  let state = createServerRestartCycle(t0, null, () => 0.5, 10);
  assert.equal(state.mode, 'countdown');
  assert.equal(state.initialMinutes, 10);
  assert.equal(formatCountdownMmSs(10 * 60_000), '10:00');
  assert.equal(formatCountdownMmSs(65_000), '01:05');

  const s1 = stepServerRestartState(state, t0 + 1_000);
  assert.equal(s1.announcedMinute, 10);
  state = s1.next;

  // Same minute mark must never fire twice
  assert.equal(resolveNextRestartAnnouncement(state, t0 + 2_000), null);
  const s2 = stepServerRestartState(state, t0 + 5_000);
  assert.equal(s2.announcedMinute, null);

  // Crossing 5-minute threshold triggers 5-min mark once
  const s5 = stepServerRestartState(state, state.targetAt - 4 * 60_000 - 500);
  assert.equal(s5.announcedMinute, 5);
  state = s5.next;
  assert.equal(stepServerRestartState(state, state.targetAt - 4 * 60_000 - 100).announcedMinute, null);

  // Reaching targetAt enters maintenance mode
  const sMaint = stepServerRestartState(state, state.targetAt);
  assert.equal(sMaint.enteredMaintenance, true);
  assert.equal(sMaint.next.mode, 'maintenance');
  assert.equal(sMaint.next.maintenanceEndsAt, state.targetAt + SERVER_MAINTENANCE_DURATION_MS);

  // After maintenance ends, recovers into a new cycle with different initialMinutes
  const sRecover = stepServerRestartState(sMaint.next, state.targetAt + SERVER_MAINTENANCE_DURATION_MS, () => 0.25);
  assert.equal(sRecover.recoveredFromMaintenance, true);
  assert.equal(sRecover.next.mode, 'countdown');
  assert.notEqual(sRecover.next.initialMinutes, state.initialMinutes);
});

test('129. Suttirax Sound Pre-Crossover, Initialize Force title BGM, and wall-clock server restart persistence work accurately', async () => {
  const fsMod = await import('node:fs');
  const pathMod = await import('node:path');
  const { computeSuttiraxMeterLevels } = await import('./catalog');
  const { reconcileServerRestartStateOnLoad } = await import('./serverRestart');

  // 1. Suttirax Sound catalog entry, photo asset & 3D/texture wiring
  const item = getCatalogItem('other_suttirax_precross');
  assert.ok(item, 'other_suttirax_precross must exist in SPEAKER_CATALOG');
  assert.equal(item.category, 'other');
  assert.equal(item.referenceImage, '/assets/aistudio/Screenshot_20261219_213452_Facebook_9a8d6d6e.png');
  assert.ok(fsMod.existsSync(pathMod.resolve(process.cwd(), 'public' + item.referenceImage)));

  const levelsIdle = computeSuttiraxMeterLevels({ peak: 0, sub: 0, kick: 0, drum: 0, mid: 0, music: 0, vocal: 0, high: 0, shaker: 0 }, false);
  assert.deepEqual(levelsIdle, [0, 0, 0, 0]);
  const levelsActive = computeSuttiraxMeterLevels(
    { peak: 0.9, sub: 0.82, kick: 0.91, drum: 0.72, mid: 0.66, music: 0.75, vocal: 0.62, high: 0.54, shaker: 0.58 },
    true,
  );
  assert.ok(levelsActive[0] > 0.8 && levelsActive[1] >= 0.6 && levelsActive[2] >= 0.7 && levelsActive[3] >= 0.5);

  const texSrc = fsMod.readFileSync(pathMod.resolve(process.cwd(), 'src/game/textures.ts'), 'utf8');
  assert.ok(texSrc.includes('other_suttirax_precross:'));
  assert.ok(texSrc.includes('other_suttirax_precross_top:'));
  const modelSrc = fsMod.readFileSync(pathMod.resolve(process.cwd(), 'src/game/speakerModels.ts'), 'utf8');
  assert.ok(modelSrc.includes('buildSuttiraxPreCross'));
  assert.ok(modelSrc.includes('suttirax_vu_meters'));

  // 2. Initialize Force.mp3 asset exists and is wired in audioEngine.ts
  const initForcePath = pathMod.resolve(process.cwd(), 'public/assets/aistudio/Initialize_Force_6c055479.mp3');
  assert.ok(fsMod.existsSync(initForcePath), 'Initialize_Force_6c055479.mp3 must exist');
  const audioSrc = fsMod.readFileSync(pathMod.resolve(process.cwd(), 'src/game/audioEngine.ts'), 'utf8');
  assert.ok(audioSrc.includes('/assets/aistudio/Initialize_Force_6c055479.mp3'));

  // 3. Thailand daily scheduled restart slots (03:00, 13:00, 15:00, 19:00, 21:30, 22:00, 23:00) & zero duplicates
  const {
    THAILAND_RESTART_SCHEDULE_SLOTS,
    THAILAND_UTC_OFFSET_MS,
    formatCountdownClock,
    getNextThailandRestartSlot,
  } = await import('./serverRestart');

  assert.deepEqual(
    THAILAND_RESTART_SCHEDULE_SLOTS.map((s) => s.label),
    ['03:00', '13:00', '15:00', '19:00', '21:30', '22:00', '23:00'],
  );

  const thMs = (y: number, mo: number, d: number, h: number, min: number) =>
    Date.UTC(y, mo - 1, d, h, min, 0, 0) - THAILAND_UTC_OFFSET_MS;

  assert.equal(getNextThailandRestartSlot(thMs(2026, 12, 19, 2, 15)).slotLabel, '03:00');
  assert.equal(getNextThailandRestartSlot(thMs(2026, 12, 19, 3, 1)).slotLabel, '13:00');
  assert.equal(getNextThailandRestartSlot(thMs(2026, 12, 19, 13, 0)).slotLabel, '15:00');
  assert.equal(getNextThailandRestartSlot(thMs(2026, 12, 19, 18, 45)).slotLabel, '19:00');
  assert.equal(getNextThailandRestartSlot(thMs(2026, 12, 19, 21, 10)).slotLabel, '21:30');
  assert.equal(getNextThailandRestartSlot(thMs(2026, 12, 19, 21, 30)).slotLabel, '22:00');
  assert.equal(getNextThailandRestartSlot(thMs(2026, 12, 19, 22, 5)).slotLabel, '23:00');
  const nextDaySlot = getNextThailandRestartSlot(thMs(2026, 12, 19, 23, 1));
  assert.equal(nextDaySlot.slotLabel, '03:00');
  assert.equal(nextDaySlot.dateKey, '2026-12-20');

  // Exclude guard strictly prevents repeating the same scheduled slot
  const slot2200 = getNextThailandRestartSlot(thMs(2026, 12, 19, 21, 40));
  assert.equal(slot2200.cycleId, 'rst_th_2026-12-19_2200');
  const skipped = getNextThailandRestartSlot(thMs(2026, 12, 19, 21, 40), slot2200.cycleId);
  assert.equal(skipped.slotLabel, '23:00');
  assert.notEqual(skipped.cycleId, slot2200.cycleId);

  // Clock formatter shows HH:MM:SS for >= 1h and MM:SS for < 1h
  assert.equal(formatCountdownClock(2 * 3600_000 + 15 * 60_000 + 5_000), '02:15:05');
  assert.equal(formatCountdownClock(14 * 60_000 + 9_000), '14:09');

  // Legacy random cycle upgrades cleanly to authoritative Thailand schedule
  const legacyRandom = createServerRestartCycle(thMs(2026, 12, 19, 21, 10), null, () => 0.5, 15);
  const upgraded = reconcileServerRestartStateOnLoad(legacyRandom, thMs(2026, 12, 19, 21, 10));
  assert.equal(upgraded.cycleId, 'rst_th_2026-12-19_2130');
  assert.equal(upgraded.scheduledTimeLabel, '21:30');

  // Reopening app/server restores exact Thailand slot target & skips passed marks without spam
  const savedTh = createServerRestartCycle(thMs(2026, 12, 19, 21, 0));
  assert.equal(savedTh.cycleId, 'rst_th_2026-12-19_2130');
  const reopenedAt2122 = reconcileServerRestartStateOnLoad(savedTh, thMs(2026, 12, 19, 21, 22));
  assert.equal(reopenedAt2122.cycleId, 'rst_th_2026-12-19_2130');
  assert.equal(reopenedAt2122.targetAt, savedTh.targetAt);
  assert.equal(reopenedAt2122.mode, 'countdown');
  assert.ok(reopenedAt2122.announcedMarks.includes(30));
  assert.ok(reopenedAt2122.announcedMarks.includes(20));
  assert.ok(reopenedAt2122.announcedMarks.includes(15));
  assert.ok(reopenedAt2122.announcedMarks.includes(10));
  assert.ok(!reopenedAt2122.announcedMarks.includes(5));

  // Reopening right inside maintenance enters maintenance; after maintenance advances to 22:00
  const duringMaint = reconcileServerRestartStateOnLoad(savedTh, savedTh.targetAt + 5_000);
  assert.equal(duringMaint.mode, 'maintenance');
  assert.equal(duringMaint.maintenanceEndsAt, savedTh.targetAt + SERVER_MAINTENANCE_DURATION_MS);
  const afterMaint = reconcileServerRestartStateOnLoad(savedTh, savedTh.targetAt + SERVER_MAINTENANCE_DURATION_MS + 1000);
  assert.equal(afterMaint.mode, 'countdown');
  assert.equal(afterMaint.cycleId, 'rst_th_2026-12-19_2200');
  assert.equal(afterMaint.scheduledTimeLabel, '22:00');
});

test('130. TopHud moves action buttons into 3-line hamburger menu and deco_white_crowd_barrier is wired', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { SPEAKER_CATALOG } = await import('./catalog');

  const topHudSource = fs.readFileSync(path.resolve('src/components/TopHud.tsx'), 'utf8');
  assert.ok(topHudSource.includes('Menu'), 'TopHud should use the 3-line Menu icon');
  assert.ok(topHudSource.includes('top-hud-menu-btn'), 'TopHud should expose top-hud-menu-btn');
  assert.ok(topHudSource.includes('top-hud-menu-panel'), 'TopHud should expose top-hud-menu-panel');
  assert.ok(topHudSource.includes('open-team-btn'), 'TopHud should keep open-team-btn inside the hamburger menu');
  const btnIdx = topHudSource.indexOf('top-hud-menu-btn');
  const panelIdx = topHudSource.indexOf('top-hud-menu-panel');
  const teamIdx = topHudSource.indexOf('open-team-btn');
  assert.ok(btnIdx !== -1 && panelIdx !== -1 && teamIdx > panelIdx, 'open-team-btn must be rendered inside top-hud-menu-panel');

  const barrierItem = SPEAKER_CATALOG.find((item) => item.id === 'deco_white_crowd_barrier');
  assert.ok(barrierItem, 'deco_white_crowd_barrier must exist in SPEAKER_CATALOG');
  assert.equal(barrierItem.category, 'decorations');
  assert.equal(barrierItem.price, 550);
  assert.equal(barrierItem.wattage, 0);
  assert.equal(barrierItem.referenceImage, '/assets/aistudio/image0_1a0b28f2.jpg');

  const photoPath = path.resolve('public/assets/aistudio/image0_1a0b28f2.jpg');
  assert.ok(fs.existsSync(photoPath), 'Reference image for white crowd barrier must exist on disk');

  const speakerModelsSource = fs.readFileSync(path.resolve('src/game/speakerModels.ts'), 'utf8');
  assert.ok(speakerModelsSource.includes("case 'deco_white_crowd_barrier':"), 'speakerModels must dispatch deco_white_crowd_barrier');
  assert.ok(speakerModelsSource.includes('private buildWhiteCrowdBarrier('), 'speakerModels must define buildWhiteCrowdBarrier');
});

test('131. Taramps HV 160.000 amplifier catalog entry, reference photo, textures, and 3D model are wired', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { SPEAKER_CATALOG } = await import('./catalog');

  const amp = SPEAKER_CATALOG.find((item) => item.id === 'amp_taramps_hv160000');
  assert.ok(amp, 'amp_taramps_hv160000 must exist in SPEAKER_CATALOG');
  assert.equal(amp.category, 'amp');
  assert.equal(amp.wattage, 160000);
  assert.equal(amp.referenceImage, '/assets/aistudio/HV-160.000-0.5-Ohm-2_9adf9ed8.jpg');
  assert.equal(new Set(SPEAKER_CATALOG.map((item) => item.id)).size, SPEAKER_CATALOG.length);

  const photoPath = path.resolve('public/assets/aistudio/HV-160.000-0.5-Ohm-2_9adf9ed8.jpg');
  assert.ok(fs.existsSync(photoPath), 'Reference image for Taramps HV 160.000 must exist on disk');

  const texturesSource = fs.readFileSync(path.resolve('src/game/textures.ts'), 'utf8');
  assert.ok(texturesSource.includes('amp_taramps_hv160000_top:'), 'textures must include amp_taramps_hv160000_top');
  assert.ok(texturesSource.includes('amp_taramps_hv160000_left_cap:'), 'textures must include amp_taramps_hv160000_left_cap');
  assert.ok(texturesSource.includes('amp_taramps_hv160000_right_cap:'), 'textures must include amp_taramps_hv160000_right_cap');

  const speakerModelsSource = fs.readFileSync(path.resolve('src/game/speakerModels.ts'), 'utf8');
  assert.ok(speakerModelsSource.includes("case 'amp_taramps_hv160000':"), 'speakerModels must dispatch amp_taramps_hv160000');
  assert.ok(speakerModelsSource.includes('private buildTarampsHv160000('), 'speakerModels must define buildTarampsHv160000');
  assert.ok(speakerModelsSource.includes("type: 'amp_fan_spin'"), 'buildTarampsHv160000 should drive spinning cooling fans');
});

test('132. Thai neon text truss signs (Chanchai Wartech, Film & Fourth, Wairun Furniture) are wired with photos and glowing textures', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { SPEAKER_CATALOG } = await import('./catalog');

  const expected = [
    {
      id: 'deco_neon_sign_chanchai_wartech',
      ref: '/assets/aistudio/Screenshot_20261220_111138_TikTok_96b0154c.png',
      textCheck: 'ชาญชัย วอร์เทค',
    },
    {
      id: 'deco_neon_sign_film_fourth',
      ref: '/assets/aistudio/Screenshot_20261220_110611_TikTok_903b28d5.png',
      textCheck: 'ฟิล์ม',
    },
    {
      id: 'deco_neon_sign_wairun_furniture',
      ref: '/assets/aistudio/Screenshot_20261220_110720_TikTok_f9dce274.png',
      textCheck: 'เฟอร์นิเจอร์',
    },
  ];

  const texturesSource = fs.readFileSync(path.resolve('src/game/textures.ts'), 'utf8');
  const speakerModelsSource = fs.readFileSync(path.resolve('src/game/speakerModels.ts'), 'utf8');

  for (const spec of expected) {
    const item = SPEAKER_CATALOG.find((entry) => entry.id === spec.id);
    assert.ok(item, `${spec.id} must exist in SPEAKER_CATALOG`);
    assert.equal(item.category, 'decorations');
    assert.equal(item.wattage, 0);
    assert.equal(item.stretchable, true);
    assert.equal(item.referenceImage, spec.ref);
    assert.ok(fs.existsSync(path.resolve('public' + spec.ref)), `Reference image must exist: ${spec.ref}`);
    assert.ok(texturesSource.includes(`${spec.id}:`), `textures.ts must include ${spec.id}`);
    assert.ok(texturesSource.includes(spec.textCheck), `textures.ts must render ${spec.textCheck}`);
    assert.ok(speakerModelsSource.includes(`case '${spec.id}':`), `speakerModels must dispatch ${spec.id}`);
  }
  assert.ok(speakerModelsSource.includes('private buildThaiNeonTrussSign('), 'speakerModels must define buildThaiNeonTrussSign');
  assert.equal(new Set(SPEAKER_CATALOG.map((item) => item.id)).size, SPEAKER_CATALOG.length);
});


