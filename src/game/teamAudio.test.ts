import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CLASSIC_VU_RED_HEX,
  CLASSIC_VU_YELLOW_HEX,
  TEAM_AUDIO_4CH_SEGMENTS,
  computeTeamAudio4ChLedState,
  computeVuBarWithPeakHold,
  createVuPeakHoldState,
  getCatalogItem,
  getTeamAudioVuLedPalette,
  stepVuPeakHold,
  supportsVuPeakHold,
} from './catalog';
import type { AmpUnitAnalysis } from './types';

function makeAssigned4ChUnit(bands: AmpUnitAnalysis['bands'] = ['full_range'], ratio = 0.88): AmpUnitAnalysis {
  return {
    speakerId: 'test_team_audio_1',
    catalogId: 'amp_team_audio_4ch',
    totalRms: 7600,
    bands,
    isAssigned: bands.length > 0,
    isSplitDual: bands.length > 1,
    leftChannel: {
      band: bands[0] ?? 'low',
      allocatedRms: 3800,
      bandLoadRatio: ratio,
      loadZone: ratio > 1 ? 'overdrive' : 'optimal',
      vuLevel: 0,
      clip: false,
    },
    rightChannel: {
      band: bands[1] ?? bands[0] ?? 'high',
      allocatedRms: 3800,
      bandLoadRatio: ratio,
      loadZone: ratio > 1 ? 'overdrive' : 'optimal',
      vuLevel: 0,
      clip: false,
    },
  };
}

test('Team Audio 4-CH catalog item, image asset, Peak Hold, and 14-segment palette', () => {
  const item = getCatalogItem('amp_team_audio_4ch');
  assert.ok(item, 'amp_team_audio_4ch must exist in SPEAKER_CATALOG');
  assert.equal(item.category, 'amp');
  assert.equal(item.price, 5400);
  assert.equal(item.wattage, 7600);
  assert.deepEqual(item.size, [0.92, 0.3, 0.78]);
  assert.equal(item.referenceImage, '/assets/aistudio/IMG_0941_36d8e551.jpeg');

  const assetPath = path.resolve(process.cwd(), 'public', 'assets', 'aistudio', 'IMG_0941_36d8e551.jpeg');
  assert.equal(fs.existsSync(assetPath), true, 'Reference photo must exist in public/assets/aistudio');

  assert.equal(supportsVuPeakHold('amp_team_audio_4ch'), true);

  const palette = getTeamAudioVuLedPalette(TEAM_AUDIO_4CH_SEGMENTS);
  assert.equal(palette.length, 14);
  assert.equal(palette[0], 0x00ff55);
  assert.equal(palette[7], 0x00ff55);
  assert.equal(palette[8], CLASSIC_VU_YELLOW_HEX);
  assert.equal(palette[11], CLASSIC_VU_YELLOW_HEX);
  assert.equal(palette[12], CLASSIC_VU_RED_HEX);
  assert.equal(palette[13], CLASSIC_VU_RED_HEX);
});

test('computeTeamAudio4ChLedState differentiates CH1..CH4 across kick/sub vs high/shaker transients', () => {
  const unit = makeAssigned4ChUnit(['full_range'], 0.88);

  const kickHeavy = computeTeamAudio4ChLedState(unit, {
    sub: 0.9,
    mid: 0.14,
    high: 0.08,
    peak: 0.92,
    kick: 0.95,
    kickHit: true,
    drum: 0.6,
    drumHit: true,
    music: 0.2,
    vocal: 0.05,
    shaker: 0.06,
  });
  assert.equal(kickHeavy.powerSwitchLit, true);
  assert.equal(kickHeavy.vocalGated, false);
  assert.ok(
    kickHeavy.channels[0].vuLevel > kickHeavy.channels[3].vuLevel + 0.3,
    `Expected CH1 (${kickHeavy.channels[0].vuLevel}) >> CH4 (${kickHeavy.channels[3].vuLevel}) on kick`,
  );
  assert.ok(kickHeavy.cyanEdgeGlow > 0.75);

  const shakerHeavy = computeTeamAudio4ChLedState(unit, {
    sub: 0.06,
    mid: 0.32,
    high: 0.92,
    peak: 0.92,
    kick: 0.04,
    kickHit: false,
    drum: 0.35,
    drumHit: true,
    music: 0.35,
    vocal: 0.1,
    shaker: 0.96,
  });
  assert.ok(
    shakerHeavy.channels[3].vuLevel > shakerHeavy.channels[0].vuLevel + 0.45,
    `Expected CH4 (${shakerHeavy.channels[3].vuLevel}) >> CH1 (${shakerHeavy.channels[0].vuLevel}) on shaker/high`,
  );
});

test('computeTeamAudio4ChLedState gates vocal-only audio, handles unassigned state, and clips on sustained sub', () => {
  const unit = makeAssigned4ChUnit(['full_range'], 0.9);

  const vocalOnly = computeTeamAudio4ChLedState(unit, {
    sub: 0.02,
    mid: 0.78,
    high: 0.45,
    peak: 0.78,
    vocal: 0.85,
    vocalOnly: true,
  });
  assert.equal(vocalOnly.vocalGated, true);
  assert.equal(vocalOnly.powerSwitchLit, true);
  assert.deepEqual(
    vocalOnly.channels.map((c) => c.vuLevel),
    [0, 0, 0, 0],
  );

  const unassigned = makeAssigned4ChUnit([], 0.85);
  const offRes = computeTeamAudio4ChLedState(unassigned, { sub: 0.9, mid: 0.9, high: 0.9, peak: 0.9 });
  assert.equal(offRes.powerSwitchLit, false);
  assert.deepEqual(
    offRes.channels.map((c) => c.vuLevel),
    [0, 0, 0, 0],
  );

  const sustainedBass = computeTeamAudio4ChLedState(unit, {
    sub: 0.88,
    mid: 0.3,
    high: 0.2,
    peak: 0.9,
    kick: 0.8,
    sustainedSub: 0.72,
  });
  assert.equal(sustainedBass.channels[0].clip, true);
  assert.ok(sustainedBass.channels[0].vuLevel >= 0.9);
  assert.equal(sustainedBass.channels[0].dbEstimate, 6);
});

test('Team Audio 14-segment Peak Hold leads bar and decays smoothly after hold window', () => {
  let peakState = createVuPeakHoldState();
  peakState = stepVuPeakHold(peakState, 0.74, 0.016, 14);
  const barOnPeak = computeVuBarWithPeakHold(0.74, peakState.peakLevel, 14, false);
  assert.ok(barOnPeak.litCount >= 9 && barOnPeak.litCount < 14);
  assert.ok(barOnPeak.peakIndex > barOnPeak.litCount, 'Floating peak dot should lead above main bar');

  // Drop signal and advance past 0.28s hold time
  const heldPeak = peakState.peakLevel;
  for (let i = 0; i < 4; i++) {
    peakState = stepVuPeakHold(peakState, 0.0, 0.05, 14);
  }
  assert.equal(peakState.peakLevel, heldPeak, 'Peak dot should remain latched during 0.28s hold window');

  for (let i = 0; i < 12; i++) {
    peakState = stepVuPeakHold(peakState, 0.0, 0.05, 14);
  }
  assert.ok(peakState.peakLevel < heldPeak, 'Peak dot should decay downward after hold expires');
});
