import type {
  AudioMeterSnapshot,
  AudioSettings,
  DirectionalAudioSnapshot,
  MixerState,
  MusicCategory,
  RemoteRigAudioState,
  RigPowerAmplification,
} from './types';
import {
  AMP_FAN_AMBIENCE_URL,
  MUSIC_TRACKS,
  EQ_CURVE_FREQUENCIES,
  PLACEMENT_ERROR_SFX_URL,
  RICE_FIELD_MUSIC_URL,
  computeCleanRigGainStage,
  computeEqBandMeterMultipliers,
  computePercussiveDrumFlux,
  computePm2009SpectralBands,
  createKickDetectorState,
  getNextMusicTrack,
  getPrevMusicTrack,
  mergeRawMeterSample,
  resolveMeterFromRawSample,
  sanitizeEqCurveGains,
  shouldSynthesizeFallbackBeat,
  softClipSample,
  stepKickDetector,
  type KickDetectorState,
  type RawMeterSample,
} from './catalog';
import { SERVER_LOADING_AUDIO_URL } from './worldLoader';

const TITLE_BGM_URL = '/assets/aistudio/Initialize_Force_6c055479.mp3';
export const SHOP_LOUNGE_BOSSA_URL = '/assets/aistudio/Cafe__Lounge_Bossa_Nova_-_usesuno.com_97abca5e.mp3';
export const SEVEN_ELEVEN_CHIME_URL = '/assets/aistudio/7-11_Sound_7-Eleven_Hello_Welcome_98373c4c.mp3';
export const SEVEN_ELEVEN_AC_URL = '/assets/aistudio/bretbernhoft-air-conditioner-02-414913_7aa93d95.mp3';
export const NATURE_AMBIENCE_URL = '/assets/aistudio/evilmaster-wind-blowing-bamboo-tree-297946_bcde8dff.mp3';
export const CHICKEN_SOUNDSCAPE_URL = '/assets/aistudio/julia_music-chicken-soundscape-200111_2cc6a999.mp3';
export const THAI_ANTHEM_URL = '/assets/aistudio/___________________________National_Anthem_of_Thailand_3a7843d2.mp3';
export const GENERATOR_ENGINE_URL = '/assets/aistudio/l3hrja-running-generator-163754_685ceeb7.mp3';

/**
 * Studio PA voicing profile for Khruang Fai Wairun 2:
 * - Soft, deep, tight sub-bass bloom (56 Hz shelf + 68 Hz punch, 185 Hz boxy mud cleanup, smooth Q=0.62 LPF)
 * - Clean, open, crystal-clear mids & highs (3.1 kHz vocal/horn clarity + 9.8 kHz air shimmer + 17.8 kHz open ceiling)
 */
export const AUDIO_DSP_VOICING_PROFILE = {
  subsonicCutHz: 28,
  subFilterQ: 0.62,
  warmSubShelfHz: 56,
  warmSubShelfDb: 2.4,
  tightBassPunchHz: 68,
  tightBassPunchQ: 0.9,
  tightBassPunchDb: 1.8,
  boxyMudDipHz: 185,
  boxyMudDipQ: 1.15,
  boxyMudDipDb: -2.2,
  antiChirpShelfHz: 11200,
  antiChirpShelfDb: -0.6,
  upperRollOffHz: 17800,
  upperRollOffQ: 0.5,
  clarityPresenceHz: 3100,
  clarityPresenceQ: 0.85,
  clarityPresenceDb: 1.85,
  airShimmerShelfHz: 9800,
  airShimmerShelfDb: 2.2,
  levelerThresholdDb: -14,
  levelerKneeDb: 18,
  levelerRatio: 1.85,
  levelerAttackSec: 0.018,
  levelerReleaseSec: 0.24,
} as const;

function createSoftCeilingWaveShaper(ctx: AudioContext): WaveShaperNode {
  const shaper = ctx.createWaveShaper();
  const sampleCount = 2048;
  const curve = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    const x = (i * 2) / (sampleCount - 1) - 1;
    curve[i] = softClipSample(x);
  }
  shaper.curve = curve;
  shaper.oversample = '4x';
  return shaper;
}

function createOverdriveWaveShaper(ctx: AudioContext): WaveShaperNode {
  const shaper = ctx.createWaveShaper();
  const sampleCount = 2048;
  const curve = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    const x = (i * 2) / (sampleCount - 1) - 1;
    // Asymmetric PA bass-breakup & hard-clip saturation curve when amps are stacked or overloaded
    const sat = Math.tanh(x * 11.5 + (x > 0 ? 0.28 * x * x : -0.09 * x * x));
    const crunch = Math.abs(x) > 0.42 ? Math.sign(x) * Math.min(0.98, 0.84 + (Math.abs(x) - 0.42) * 0.22) : sat;
    curve[i] = sat * 0.62 + crunch * 0.38;
  }
  shaper.curve = curve;
  shaper.oversample = '4x';
  return shaper;
}

interface RemoteRigChannel {
  playerId: string;
  inputGain: GainNode;
  ampDriveGain: GainNode;
  ampBassShelf: BiquadFilterNode;
  bassShelf: BiquadFilterNode;
  midPeak: BiquadFilterNode;
  trebleShelf: BiquadFilterNode;
  subFilter: BiquadFilterNode;
  subGainNode: GainNode;
  midLowCut: BiquadFilterNode;
  midHighCut: BiquadFilterNode;
  midGainNode: GainNode;
  hornLowCut: BiquadFilterNode;
  hornHighCut: BiquadFilterNode;
  hornGainNode: GainNode;
  highFilter: BiquadFilterNode;
  highGainNode: GainNode;
  drumFilter1: BiquadFilterNode;
  drumFilter2: BiquadFilterNode;
  bassAnalyser: AnalyserNode;
  bassFreqBins: Uint8Array<ArrayBuffer>;
  analyser: AnalyserNode;
  freqBins: Uint8Array<ArrayBuffer>;
  prevFreqBins: Uint8Array<ArrayBuffer>;
  limiter: DynamicsCompressorNode;
  directionalFilter: BiquadFilterNode;
  channelGain: GainNode;
  audioEl: HTMLAudioElement | null;
  mediaSrc: MediaElementAudioSourceNode | null;
  synthTimer: number | null;
  synthStep: number;
  mixer: MixerState;
  spatialGain: number;
  lowpassHz: number;
  ampDrive: number;
  ampBassDb: number;
  kickState: KickDetectorState;
  lastMeterMs: number;
}

export class SoundSystemAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rigGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;

  // 3-band EQ + Crossover + Power Amp Stage nodes for the sound system rig
  private rigInput: GainNode | null = null;
  private ampDriveGain: GainNode | null = null;
  private ampBassShelf: BiquadFilterNode | null = null;
  private ampHeadroomGain: GainNode | null = null;
  private ampOverdrivePreGain: GainNode | null = null;
  private ampOverdriveShaper: WaveShaperNode | null = null;
  private ampOverdriveDryGain: GainNode | null = null;
  private ampOverdriveWetGain: GainNode | null = null;
  private rigLimiter: DynamicsCompressorNode | null = null;
  private subFilter: BiquadFilterNode | null = null;
  private subGainNode: GainNode | null = null;
  private midLowCut: BiquadFilterNode | null = null;
  private midHighCut: BiquadFilterNode | null = null;
  private midGainNode: GainNode | null = null;
  private hornLowCut: BiquadFilterNode | null = null;
  private hornHighCut: BiquadFilterNode | null = null;
  private hornGainNode: GainNode | null = null;
  private highFilter: BiquadFilterNode | null = null;
  private highGainNode: GainNode | null = null;
  private bassShelf: BiquadFilterNode | null = null;
  private midPeak: BiquadFilterNode | null = null;
  private trebleShelf: BiquadFilterNode | null = null;
  private eqCurveFilters: BiquadFilterNode[] = [];
  private directionalFilter: BiquadFilterNode | null = null;
  private drumFilter1: BiquadFilterNode | null = null;
  private drumFilter2: BiquadFilterNode | null = null;
  private bassAnalyser: AnalyserNode | null = null;
  private bassFreqBins: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(1024));
  private analyser: AnalyserNode | null = null;
  private freqBins: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(1024));
  private prevFreqBins: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(1024));

  // HTMLAudio elements
  private bgmAudio: HTMLAudioElement | null = null;
  private bgmFadeFactor = 1;
  private bgmFadeTimer: number | null = null;
  private loadingAudio: HTMLAudioElement | null = null;
  private loadingFadeFactor = 0;
  private loadingFadeTimer: number | null = null;
  private loadingWanted = false;
  private shopRadioAudio: HTMLAudioElement | null = null;
  private sevenAcAudio: HTMLAudioElement | null = null;
  private sevenAcTargetGain = 0;
  private sevenAcCurrentGain = 0;
  private sevenAcLastFadeMs = 0;
  private natureAudio: HTMLAudioElement | null = null;
  private natureTargetGain = 0;
  private natureCurrentGain = 0;
  private natureLastFadeMs = 0;
  private chickenAudio: HTMLAudioElement | null = null;
  private chickenTargetGain = 0;
  private chickenCurrentGain = 0;
  private chickenLastFadeMs = 0;
  private generatorAudio: HTMLAudioElement | null = null;
  private generatorTargetGain = 0;
  private generatorCurrentGain = 0;
  private generatorLastFadeMs = 0;
  private ampFanAudio: HTMLAudioElement | null = null;
  private ampFanTargetGain = 0;
  private ampFanCurrentGain = 0;
  private ampFanLastFadeMs = 0;
  private riceFieldAudio: HTMLAudioElement | null = null;
  private riceFieldTargetGain = 0;
  private riceFieldCurrentGain = 0;
  private riceFieldLastFadeMs = 0;
  private anthemAudio: HTMLAudioElement | null = null;
  private anthemMediaSrc: MediaElementAudioSourceNode | null = null;
  private anthemFilter: BiquadFilterNode | null = null;
  private anthemDryGain: GainNode | null = null;
  private anthemWetGain: GainNode | null = null;
  private anthemSpatialGain: GainNode | null = null;
  private anthemWasBroadcasting = false;
  private sevenChimeAudio: HTMLAudioElement | null = null;
  private sevenChimeStopTimer: number | null = null;
  private sevenChimeBuffer: AudioBuffer | null = null;
  private sevenChimeSource: AudioBufferSourceNode | null = null;
  private sevenChimeLoadPromise: Promise<void> | null = null;
  private sevenChimePendingPlay = false;
  private sevenChimePlayCount = 0;
  private shopTargetGain = 0;
  private shopCurrentGain = 0;
  private shopBgmDuckFactor = 1;
  private shopLastFadeMs = 0;
  private announcementAudio: HTMLAudioElement | null = null;
  private announcementDuckFactor = 1;
  private maintenanceAudioActive = false;
  private rigAudio: HTMLAudioElement | null = null;
  private rigMediaSource: MediaElementAudioSourceNode | null = null;
  private customObjectUrl: string | null = null;

  // Synth sequencer for procedural Thai Sound System tracks
  private synthTimer: number | null = null;
  private synthStep = 0;

  private audioSettings: AudioSettings = {
    masterVolume: 0.85,
    bgmVolume: 0.32,
    rigVolume: 0.9,
    voiceVolume: 0.9,
    muted: false,
    vehicleMuted: false,
  };

  private mixer: MixerState = {
    trackId: 'macarena_sound_check',
    isPlaying: false,
    masterVolume: 0.85,
    bassGain: 4,
    midGain: 0,
    trebleGain: 2,
    subCrossoverHz: 110,
    highCrossoverHz: 3400,
    subBoost: false,
    customBassBoostUnlocked: false,
    customBassBoostLevel: 0,
  };

  private spatialAttenuation = 0;
  private hasPlacedSpeakers = false;
  private inWarehouseQuietZone = false;
  private wantedPlaying = false;
  private powerAmpConfig: RigPowerAmplification | null = null;
  private directionalLowpassHz = 18000;
  private bgmWanted = true;
  private onTrackAutoAdvance: ((nextTrackId: string) => void) | null = null;
  private activeMusicCategory: MusicCategory | 'all' = 'all';
  private activeMusicQuery = '';
  private errorSfxBuffer: AudioBuffer | null = null;
  private errorSfxLoadPromise: Promise<void> | null = null;
  private errorSfxLastPlayMs = 0;
  private kickState: KickDetectorState = createKickDetectorState();
  private lastMeterMs = 0;
  private lastRawSample: RawMeterSample | null = null;
  private lastRawSampleMs = 0;
  private engineTickRawLatch: RawMeterSample | null = null;
  private meterLatchTimer: number | null = null;

  // Remote multiplayer players' speaker rig audio & EQ channels
  private remoteMixers = new Map<string, RemoteRigAudioState>();
  private remoteChannels = new Map<string, RemoteRigChannel>();
  private remoteSpatialMap = new Map<string, { dir: DirectionalAudioSnapshot; amp: RigPowerAmplification }>();

  // Synthesized Diesel Truck Engine & Turbo Audio
  private vehicleEngineGain: GainNode | null = null;
  private vehicleEngineFilter: BiquadFilterNode | null = null;
  private vehicleIdleOsc: OscillatorNode | null = null;
  private vehicleRumbleOsc: OscillatorNode | null = null;
  private vehicleTurboOsc: OscillatorNode | null = null;
  private vehicleTurboGain: GainNode | null = null;
  private vehicleLastBlowOffMs = 0;

  // Synthesized Municipal Snow-Sweeper Truck (ambient road patrol diesel + rotary brushes)
  private sweeperEngineFilter: BiquadFilterNode | null = null;
  private sweeperEngineGain: GainNode | null = null;
  private sweeperIdleOsc: OscillatorNode | null = null;
  private sweeperRumbleOsc: OscillatorNode | null = null;
  private sweeperBrushSrc: AudioBufferSourceNode | null = null;
  private sweeperBrushFilter: BiquadFilterNode | null = null;
  private sweeperBrushGain: GainNode | null = null;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);

      this.rigGain = this.ctx.createGain();
      this.rigGain.connect(this.masterGain);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.connect(this.masterGain);
      this.preloadErrorSfx();

      // Build clean non-clipping Power-Amp Headroom Stage + Subsonic Filter + 3-Band EQ + 3-Way Crossover
      this.rigInput = this.ctx.createGain();
      this.rigInput.connect(this.bgmGain); // Clean background music (BGM) tap
      const preEqHeadroomTrim = this.ctx.createGain();
      preEqHeadroomTrim.gain.value = 0.42;

      const subsonicCut = this.ctx.createBiquadFilter();
      subsonicCut.type = 'highpass';
      subsonicCut.frequency.value = AUDIO_DSP_VOICING_PROFILE.subsonicCutHz;
      subsonicCut.Q.value = 0.72;

      this.ampDriveGain = this.ctx.createGain();
      this.ampDriveGain.gain.value = 0.9;

      this.ampBassShelf = this.ctx.createBiquadFilter();
      this.ampBassShelf.type = 'lowshelf';
      this.ampBassShelf.frequency.value = 85;
      this.ampBassShelf.gain.value = 0;

      // Dynamic Amp RMS Headroom & Overdrive/Clip Distortion Stage
      this.ampHeadroomGain = this.ctx.createGain();
      this.ampHeadroomGain.gain.value = 1.0;

      this.ampOverdrivePreGain = this.ctx.createGain();
      this.ampOverdrivePreGain.gain.value = 1.0;
      this.ampOverdriveShaper = createOverdriveWaveShaper(this.ctx);
      this.ampOverdriveDryGain = this.ctx.createGain();
      this.ampOverdriveDryGain.gain.value = 1.0;
      this.ampOverdriveWetGain = this.ctx.createGain();
      this.ampOverdriveWetGain.gain.value = 0.0;

      // Global EQ stage
      this.bassShelf = this.ctx.createBiquadFilter();
      this.bassShelf.type = 'lowshelf';
      this.bassShelf.frequency.value = 110;

      this.midPeak = this.ctx.createBiquadFilter();
      this.midPeak.type = 'peaking';
      this.midPeak.frequency.value = 1100;
      this.midPeak.Q.value = 1.0;

      this.trebleShelf = this.ctx.createBiquadFilter();
      this.trebleShelf.type = 'highshelf';
      this.trebleShelf.frequency.value = 3800;

      this.rigInput.connect(preEqHeadroomTrim);
      preEqHeadroomTrim.connect(subsonicCut);
      subsonicCut.connect(this.ampDriveGain);
      this.ampDriveGain.connect(this.ampBassShelf);
      this.ampBassShelf.connect(this.ampHeadroomGain);
      this.ampHeadroomGain.connect(this.ampOverdriveDryGain);
      this.ampHeadroomGain.connect(this.ampOverdrivePreGain);
      this.ampOverdrivePreGain.connect(this.ampOverdriveShaper);
      this.ampOverdriveShaper.connect(this.ampOverdriveWetGain);
      this.ampOverdriveDryGain.connect(this.bassShelf);
      this.ampOverdriveWetGain.connect(this.bassShelf);
      this.bassShelf.connect(this.midPeak);
      this.midPeak.connect(this.trebleShelf);

      // 7-Band Interactive Frequency EQ Curve chain (32Hz..12kHz)
      this.eqCurveFilters = EQ_CURVE_FREQUENCIES.map((hz, idx) => {
        const filter = this.ctx!.createBiquadFilter();
        filter.type =
          idx === 0
            ? 'lowshelf'
            : idx === EQ_CURVE_FREQUENCIES.length - 1
              ? 'highshelf'
              : 'peaking';
        filter.frequency.value = hz;
        filter.Q.value = idx === 0 || idx === EQ_CURVE_FREQUENCIES.length - 1 ? 0.707 : 1.35;
        filter.gain.value = 0;
        return filter;
      });
      let eqTail: AudioNode = this.trebleShelf;
      for (const f of this.eqCurveFilters) {
        eqTail.connect(f);
        eqTail = f;
      }

      // 4-Way Crossover Split (Low/Sub · Mid · Horn · High) with smooth Bessel-like Q=0.62 sub phase response
      this.subFilter = this.ctx.createBiquadFilter();
      this.subFilter.type = 'lowpass';
      this.subFilter.Q.value = AUDIO_DSP_VOICING_PROFILE.subFilterQ;
      this.subGainNode = this.ctx.createGain();

      this.midLowCut = this.ctx.createBiquadFilter();
      this.midLowCut.type = 'highpass';
      this.midHighCut = this.ctx.createBiquadFilter();
      this.midHighCut.type = 'lowpass';
      this.midGainNode = this.ctx.createGain();

      this.hornLowCut = this.ctx.createBiquadFilter();
      this.hornLowCut.type = 'highpass';
      this.hornLowCut.Q.value = 0.707;
      this.hornHighCut = this.ctx.createBiquadFilter();
      this.hornHighCut.type = 'lowpass';
      this.hornHighCut.Q.value = 0.707;
      this.hornGainNode = this.ctx.createGain();

      this.highFilter = this.ctx.createBiquadFilter();
      this.highFilter.type = 'highpass';
      this.highGainNode = this.ctx.createGain();

      const sumBus = this.ctx.createGain();
      this.analyser = this.ctx.createAnalyser();
      // 2048-pt FFT (~23 Hz/bin @ 48kHz) tapped pre-EQ & pre-limiter off rigInput with -82..-6 dB window
      // so stacked power-amp gains & bass boost never clip FFT bins flat at 255
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.16;
      this.analyser.minDecibels = -62;
      this.analyser.maxDecibels = -4;
      this.freqBins = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      this.prevFreqBins = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      // Hardware-style -24 dB/oct (2x cascaded Butterworth 70 Hz lowpass) drum & sub-bass isolator:
      // physically strips singing vocals (100 Hz - 4 kHz), guitars, snares & hi-hats before bass/kick VU analysis
      this.drumFilter1 = this.ctx.createBiquadFilter();
      this.drumFilter1.type = 'lowpass';
      this.drumFilter1.frequency.value = 70;
      this.drumFilter1.Q.value = 0.707;

      this.drumFilter2 = this.ctx.createBiquadFilter();
      this.drumFilter2.type = 'lowpass';
      this.drumFilter2.frequency.value = 70;
      this.drumFilter2.Q.value = 0.707;

      this.bassAnalyser = this.ctx.createAnalyser();
      this.bassAnalyser.fftSize = 2048;
      this.bassAnalyser.smoothingTimeConstant = 0.14;
      this.bassAnalyser.minDecibels = -62;
      this.bassAnalyser.maxDecibels = -4;
      this.bassFreqBins = new Uint8Array(new ArrayBuffer(this.bassAnalyser.frequencyBinCount));

      // Warm deep sub-bass + tight kick punch + anti-mud cleanup + crystal-clear mid/high air voicing
      const warmSubShelf = this.ctx.createBiquadFilter();
      warmSubShelf.type = 'lowshelf';
      warmSubShelf.frequency.value = AUDIO_DSP_VOICING_PROFILE.warmSubShelfHz;
      warmSubShelf.gain.value = AUDIO_DSP_VOICING_PROFILE.warmSubShelfDb;

      const tightBassPunch = this.ctx.createBiquadFilter();
      tightBassPunch.type = 'peaking';
      tightBassPunch.frequency.value = AUDIO_DSP_VOICING_PROFILE.tightBassPunchHz;
      tightBassPunch.Q.value = AUDIO_DSP_VOICING_PROFILE.tightBassPunchQ;
      tightBassPunch.gain.value = AUDIO_DSP_VOICING_PROFILE.tightBassPunchDb;

      const boxyMudDip = this.ctx.createBiquadFilter();
      boxyMudDip.type = 'peaking';
      boxyMudDip.frequency.value = AUDIO_DSP_VOICING_PROFILE.boxyMudDipHz;
      boxyMudDip.Q.value = AUDIO_DSP_VOICING_PROFILE.boxyMudDipQ;
      boxyMudDip.gain.value = AUDIO_DSP_VOICING_PROFILE.boxyMudDipDb;

      const mp3AntiChirpShelf = this.ctx.createBiquadFilter();
      mp3AntiChirpShelf.type = 'highshelf';
      mp3AntiChirpShelf.frequency.value = AUDIO_DSP_VOICING_PROFILE.antiChirpShelfHz;
      mp3AntiChirpShelf.gain.value = AUDIO_DSP_VOICING_PROFILE.antiChirpShelfDb;

      const mp3UpperRollOff = this.ctx.createBiquadFilter();
      mp3UpperRollOff.type = 'lowpass';
      mp3UpperRollOff.frequency.value = AUDIO_DSP_VOICING_PROFILE.upperRollOffHz;
      mp3UpperRollOff.Q.value = AUDIO_DSP_VOICING_PROFILE.upperRollOffQ;

      const clarityPresencePeak = this.ctx.createBiquadFilter();
      clarityPresencePeak.type = 'peaking';
      clarityPresencePeak.frequency.value = AUDIO_DSP_VOICING_PROFILE.clarityPresenceHz;
      clarityPresencePeak.Q.value = AUDIO_DSP_VOICING_PROFILE.clarityPresenceQ;
      clarityPresencePeak.gain.value = AUDIO_DSP_VOICING_PROFILE.clarityPresenceDb;

      const airShimmerShelf = this.ctx.createBiquadFilter();
      airShimmerShelf.type = 'highshelf';
      airShimmerShelf.frequency.value = AUDIO_DSP_VOICING_PROFILE.airShimmerShelfHz;
      airShimmerShelf.gain.value = AUDIO_DSP_VOICING_PROFILE.airShimmerShelfDb;

      // Gentle musical leveler + 4x oversampled soft ceiling + true brickwall limiter
      const musicalLeveler = this.ctx.createDynamicsCompressor();
      musicalLeveler.threshold.value = AUDIO_DSP_VOICING_PROFILE.levelerThresholdDb;
      musicalLeveler.knee.value = AUDIO_DSP_VOICING_PROFILE.levelerKneeDb;
      musicalLeveler.ratio.value = AUDIO_DSP_VOICING_PROFILE.levelerRatio;
      musicalLeveler.attack.value = AUDIO_DSP_VOICING_PROFILE.levelerAttackSec;
      musicalLeveler.release.value = AUDIO_DSP_VOICING_PROFILE.levelerReleaseSec;

      const softCeilingShaper = createSoftCeilingWaveShaper(this.ctx);

      this.rigLimiter = this.ctx.createDynamicsCompressor();
      this.rigLimiter.threshold.value = -1.2;
      this.rigLimiter.knee.value = 0.8;
      this.rigLimiter.ratio.value = 18;
      this.rigLimiter.attack.value = 0.0015;
      this.rigLimiter.release.value = 0.055;

      // Directional acoustic dispersion lowpass filter (muffled behind cabinet, clearer on left/right sides, crisp in front)
      this.directionalFilter = this.ctx.createBiquadFilter();
      this.directionalFilter.type = 'lowpass';
      this.directionalFilter.frequency.value = this.directionalLowpassHz;
      this.directionalFilter.Q.value = 0.65;

      // Parallel pre-EQ analyser taps: full-range for mid/high cones + strict 95 Hz lowpass isolator for drum/bass LEDs
      this.rigInput.connect(this.analyser);
      this.rigInput.connect(this.drumFilter1);
      this.drumFilter1.connect(this.drumFilter2);
      this.drumFilter2.connect(this.bassAnalyser);

      // Wire crossover paths from the end of the 7-band EQ curve chain
      const xoverSource: AudioNode =
        this.eqCurveFilters.length > 0 ? this.eqCurveFilters[this.eqCurveFilters.length - 1] : this.trebleShelf;
      xoverSource.connect(this.subFilter);
      this.subFilter.connect(this.subGainNode);
      this.subGainNode.connect(sumBus);

      xoverSource.connect(this.midLowCut);
      this.midLowCut.connect(this.midHighCut);
      this.midHighCut.connect(this.midGainNode);
      this.midGainNode.connect(sumBus);

      xoverSource.connect(this.hornLowCut);
      this.hornLowCut.connect(this.hornHighCut);
      this.hornHighCut.connect(this.hornGainNode);
      this.hornGainNode.connect(sumBus);

      xoverSource.connect(this.highFilter);
      this.highFilter.connect(this.highGainNode);
      this.highGainNode.connect(sumBus);

      sumBus.connect(warmSubShelf);
      warmSubShelf.connect(tightBassPunch);
      tightBassPunch.connect(boxyMudDip);
      boxyMudDip.connect(clarityPresencePeak);
      clarityPresencePeak.connect(airShimmerShelf);
      airShimmerShelf.connect(mp3AntiChirpShelf);
      mp3AntiChirpShelf.connect(mp3UpperRollOff);
      mp3UpperRollOff.connect(musicalLeveler);
      musicalLeveler.connect(softCeilingShaper);
      softCeilingShaper.connect(this.rigLimiter);
      this.rigLimiter.connect(this.directionalFilter);
      this.directionalFilter.connect(this.rigGain);

      this.applyAudioSettings();
      this.applyMixerParams();
      this.applyPowerAmplificationParams();
      this.rebuildPendingRemoteChannels();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (this.bgmWanted) {
      this.startTitleBgm();
    }
    if (this.mixer.isPlaying && this.hasPlacedSpeakers && !this.synthTimer && (!this.rigAudio || this.rigAudio.paused)) {
      this.startRigPlayback();
    }
    void this.preloadSevenElevenChime();
  }

  public startTitleBgm(): void {
    if (this.bgmFadeTimer !== null) {
      window.clearInterval(this.bgmFadeTimer);
      this.bgmFadeTimer = null;
    }
    this.bgmFadeFactor = 1;
    this.bgmWanted = true;
    if (!this.bgmAudio) {
      const audio = new Audio(TITLE_BGM_URL);
      audio.loop = true;
      audio.crossOrigin = 'anonymous';
      audio.volume = this.computeBgmVolume();
      this.bgmAudio = audio;
    }
    this.bgmAudio.volume = this.computeBgmVolume();
    if (this.bgmAudio.paused && !this.audioSettings.muted) {
      this.bgmAudio.play().catch(() => {
        // Autoplay blocked until first user gesture; unlock() will retry
      });
    }
  }

  /**
   * Smoothly fades down the main title screen music when clicking Enter Game ("เข้าเกม")
   * so gameplay opens cleanly into tropical nature ambience without abrupt cuts.
   */
  public fadeOutTitleBgm(durationMs = 1800): void {
    this.bgmWanted = false;
    if (this.bgmFadeTimer !== null) {
      window.clearInterval(this.bgmFadeTimer);
      this.bgmFadeTimer = null;
    }
    if (!this.bgmAudio || this.bgmAudio.paused || this.bgmFadeFactor <= 0.002) {
      this.bgmFadeFactor = 0;
      if (this.bgmAudio && !this.bgmAudio.paused) {
        this.bgmAudio.pause();
      }
      return;
    }
    const startFactor = this.bgmFadeFactor;
    const startMs = performance.now();
    const dur = Math.max(250, durationMs);
    this.bgmFadeTimer = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - startMs) / dur);
      // Smooth ease-out curve for natural volume fade
      const ease = (1 - t) * (1 - t);
      this.bgmFadeFactor = startFactor * ease;
      if (this.bgmAudio) {
        this.bgmAudio.volume = this.computeBgmVolume();
      }
      if (t >= 1) {
        if (this.bgmFadeTimer !== null) {
          window.clearInterval(this.bgmFadeTimer);
          this.bgmFadeTimer = null;
        }
        this.bgmFadeFactor = 0;
        if (this.bgmAudio && !this.bgmAudio.paused) {
          this.bgmAudio.pause();
        }
      }
    }, 32);
  }

  public stopTitleBgm(): void {
    if (this.bgmFadeTimer !== null) {
      window.clearInterval(this.bgmFadeTimer);
      this.bgmFadeTimer = null;
    }
    this.bgmWanted = false;
    this.bgmFadeFactor = 0;
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
    }
  }

  public startLoadingBgm(): void {
    if (this.loadingFadeTimer !== null) {
      window.clearInterval(this.loadingFadeTimer);
      this.loadingFadeTimer = null;
    }
    this.loadingFadeFactor = 1;
    this.loadingWanted = true;
    this.stopTitleBgm();
    if (!this.loadingAudio) {
      const audio = new Audio(SERVER_LOADING_AUDIO_URL);
      audio.loop = true;
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      this.loadingAudio = audio;
    }
    this.loadingAudio.volume = this.computeLoadingBgmVolume();
    if (this.loadingAudio.paused && !this.audioSettings.muted) {
      this.loadingAudio.play().catch(() => {});
    }
  }

  public fadeOutLoadingBgm(durationMs = 1400): void {
    this.loadingWanted = false;
    if (this.loadingFadeTimer !== null) {
      window.clearInterval(this.loadingFadeTimer);
      this.loadingFadeTimer = null;
    }
    if (!this.loadingAudio || this.loadingAudio.paused || this.loadingFadeFactor <= 0.002) {
      this.loadingFadeFactor = 0;
      if (this.loadingAudio && !this.loadingAudio.paused) {
        this.loadingAudio.pause();
      }
      return;
    }
    const startFactor = this.loadingFadeFactor;
    const startMs = performance.now();
    const dur = Math.max(250, durationMs);
    this.loadingFadeTimer = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - startMs) / dur);
      const ease = (1 - t) * (1 - t);
      this.loadingFadeFactor = startFactor * ease;
      if (this.loadingAudio) {
        this.loadingAudio.volume = this.computeLoadingBgmVolume();
      }
      if (t >= 1) {
        if (this.loadingFadeTimer !== null) {
          window.clearInterval(this.loadingFadeTimer);
          this.loadingFadeTimer = null;
        }
        this.loadingFadeFactor = 0;
        if (this.loadingAudio && !this.loadingAudio.paused) {
          this.loadingAudio.pause();
        }
      }
    }, 32);
  }

  public stopLoadingBgm(): void {
    if (this.loadingFadeTimer !== null) {
      window.clearInterval(this.loadingFadeTimer);
      this.loadingFadeTimer = null;
    }
    this.loadingWanted = false;
    this.loadingFadeFactor = 0;
    if (this.loadingAudio && !this.loadingAudio.paused) {
      this.loadingAudio.pause();
    }
  }

  private computeLoadingBgmVolume(): number {
    if (this.audioSettings.muted) return 0;
    return Math.max(
      0,
      Math.min(
        1,
        this.audioSettings.masterVolume * Math.max(0.28, this.audioSettings.bgmVolume) * 0.78 * this.loadingFadeFactor,
      ),
    );
  }

  public setAudioSettings(next: AudioSettings): void {
    this.audioSettings = { ...next };
    this.applyAudioSettings();
  }

  private computeBgmVolume(): number {
    if (this.audioSettings.muted || this.maintenanceAudioActive) return 0;
    return Math.max(
      0,
      Math.min(
        1,
        this.audioSettings.masterVolume *
          this.audioSettings.bgmVolume *
          0.65 *
          this.shopBgmDuckFactor *
          this.announcementDuckFactor *
          this.bgmFadeFactor,
      ),
    );
  }

  private ensureShopRadioAudio(): HTMLAudioElement {
    if (!this.shopRadioAudio) {
      const audio = new Audio(SHOP_LOUNGE_BOSSA_URL);
      audio.loop = true;
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      audio.volume = 0;
      this.shopRadioAudio = audio;
    }
    return this.shopRadioAudio;
  }

  private computeShopRadioVolume(gainNorm: number): number {
    if (this.audioSettings.muted) return 0;
    return Math.max(0, Math.min(1, this.audioSettings.masterVolume * 0.85 * Math.max(0, Math.min(1, gainNorm))));
  }

  /**
   * Smoothly fades Audio Equipment Shop radio music ("Café Mellow") up when entering the shop
   * and fades it smoothly back down to 0 when walking outside.
   */
  public setAudioShopProximity(proximityGain: number, bgmDuckFactor = 1): void {
    const clampedTarget = Math.max(0, Math.min(1, Number.isFinite(proximityGain) ? proximityGain : 0));
    const clampedDuck = Math.max(0.08, Math.min(1, Number.isFinite(bgmDuckFactor) ? bgmDuckFactor : 1));
    this.shopTargetGain = clampedTarget;
    this.shopBgmDuckFactor = clampedDuck;

    const nowMs = performance.now();
    const dtSec = this.shopLastFadeMs > 0 ? Math.min(0.25, Math.max(0.008, (nowMs - this.shopLastFadeMs) / 1000)) : 0.032;
    this.shopLastFadeMs = nowMs;

    const fadeRate = clampedTarget > this.shopCurrentGain ? 3.2 : 4.2;
    const alpha = 1 - Math.exp(-fadeRate * dtSec);
    this.shopCurrentGain += (clampedTarget - this.shopCurrentGain) * alpha;
    if (Math.abs(clampedTarget - this.shopCurrentGain) < 0.004) {
      this.shopCurrentGain = clampedTarget;
    }

    if (this.bgmAudio) {
      this.bgmAudio.volume = this.computeBgmVolume();
    }

    if (this.shopCurrentGain > 0.004 || this.shopTargetGain > 0.01) {
      const audio = this.ensureShopRadioAudio();
      audio.volume = this.computeShopRadioVolume(this.shopCurrentGain);
      if (audio.paused && !this.audioSettings.muted && this.shopCurrentGain > 0.004) {
        audio.play().catch(() => {
          // Autoplay blocked until first gesture; retried once user interacts
        });
      }
    } else if (this.shopRadioAudio) {
      this.shopRadioAudio.volume = 0;
      if (!this.shopRadioAudio.paused) {
        this.shopRadioAudio.pause();
      }
    }
  }

  public getShopAudioState(): {
    currentGain: number;
    targetGain: number;
    isPlaying: boolean;
    trackUrl: string;
  } {
    return {
      currentGain: Number(this.shopCurrentGain.toFixed(3)),
      targetGain: Number(this.shopTargetGain.toFixed(3)),
      isPlaying: Boolean(this.shopRadioAudio && !this.shopRadioAudio.paused),
      trackUrl: SHOP_LOUNGE_BOSSA_URL,
    };
  }

  /**
   * Fetches and decodes ONLY the opening ~80 KB slice (~8 seconds) of the 7-Eleven chime MP3
   * into a Web Audio AudioBuffer so sensor triggers play instantaneously without 6MB buffering lag.
   */
  public preloadSevenElevenChime(): Promise<void> {
    if (this.sevenChimeBuffer) return Promise.resolve();
    if (this.sevenChimeLoadPromise) return this.sevenChimeLoadPromise;

    this.sevenChimeLoadPromise = (async () => {
      try {
        const res = await fetch(SEVEN_ELEVEN_CHIME_URL, {
          headers: { Range: 'bytes=0-81919' },
        });
        if (!res.ok) return;

        let rawSlice: Uint8Array;
        if (res.body) {
          const reader = res.body.getReader();
          const chunks: Uint8Array[] = [];
          let total = 0;
          const cap = 81920;
          while (total < cap) {
            const { value, done } = await reader.read();
            if (done || !value) break;
            const take = Math.min(value.byteLength, cap - total);
            chunks.push(take === value.byteLength ? value : value.subarray(0, take));
            total += take;
            if (total >= cap) {
              reader.cancel().catch(() => {});
              break;
            }
          }
          rawSlice = new Uint8Array(total);
          let off = 0;
          for (const c of chunks) {
            rawSlice.set(c, off);
            off += c.byteLength;
          }
        } else {
          const buf = await res.arrayBuffer();
          rawSlice = new Uint8Array(buf.slice(0, 81920));
        }

        if (this.ctx && rawSlice.byteLength > 1024) {
          const ab = new ArrayBuffer(rawSlice.byteLength);
          new Uint8Array(ab).set(rawSlice);
          const decoded = await this.ctx.decodeAudioData(ab);
          this.sevenChimeBuffer = decoded;
          if (this.sevenChimePendingPlay) {
            this.sevenChimePendingPlay = false;
            this.triggerDecodedSevenElevenChime();
          }
        }
      } catch {
        // Fallback to HTMLAudio path if decode unavailable
      } finally {
        if (!this.sevenChimeBuffer) {
          this.sevenChimeLoadPromise = null;
        }
      }
    })();

    return this.sevenChimeLoadPromise;
  }

  private triggerDecodedSevenElevenChime(): boolean {
    if (!this.ctx || !this.masterGain || !this.sevenChimeBuffer || this.audioSettings.muted) {
      return false;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.sevenChimeSource) {
      try {
        this.sevenChimeSource.stop();
        this.sevenChimeSource.disconnect();
      } catch {
        // already stopped
      }
      this.sevenChimeSource = null;
    }

    const now = this.ctx.currentTime;
    const clipDur = Math.min(3.34, Math.max(0.5, this.sevenChimeBuffer.duration - 0.02));
    const src = this.ctx.createBufferSource();
    src.buffer = this.sevenChimeBuffer;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(1.15, now);
    gain.gain.setValueAtTime(1.15, now + Math.max(0.1, clipDur - 0.1));
    gain.gain.linearRampToValueAtTime(0.001, now + clipDur);

    src.connect(gain);
    gain.connect(this.masterGain);
    src.onended = () => {
      if (this.sevenChimeSource === src) {
        this.sevenChimeSource = null;
      }
      gain.disconnect();
    };
    src.start(now, 0.0, clipDur);
    this.sevenChimeSource = src;
    return true;
  }

  /**
   * Plays ONE complete 7-Eleven sensor chime ("ติ๊ง-ต่อง! Hello, Welcome!") from the attached MP3
   * (0.00s..3.34s) via pre-decoded Web Audio AudioBufferSourceNode so walking past the sensor always triggers audibly.
   */
  public playSevenElevenDoorChime(): void {
    this.sevenChimePlayCount += 1;
    if (this.audioSettings.muted) return;

    if (!this.ctx || !this.masterGain) {
      this.unlock();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (this.triggerDecodedSevenElevenChime()) {
      this.sevenChimePendingPlay = false;
      return;
    }

    if (this.ctx) {
      this.sevenChimePendingPlay = true;
      void this.preloadSevenElevenChime().then(() => {
        if (this.sevenChimePendingPlay && !this.sevenChimeBuffer) {
          this.sevenChimePendingPlay = false;
          this.playSevenElevenChimeHtmlFallback();
        }
      });
      return;
    }

    this.playSevenElevenChimeHtmlFallback();
  }

  private playSevenElevenChimeHtmlFallback(): void {
    if (this.audioSettings.muted) return;
    if (!this.sevenChimeAudio) {
      const audio = new Audio(SEVEN_ELEVEN_CHIME_URL);
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      audio.loop = false;
      audio.addEventListener('timeupdate', () => {
        if (this.sevenChimeAudio && this.sevenChimeAudio.currentTime >= 3.35) {
          this.sevenChimeAudio.pause();
        }
      });
      this.sevenChimeAudio = audio;
    }

    if (this.sevenChimeStopTimer !== null) {
      window.clearTimeout(this.sevenChimeStopTimer);
      this.sevenChimeStopTimer = null;
    }

    const audio = this.sevenChimeAudio;
    audio.volume = Math.max(0, Math.min(1, this.audioSettings.masterVolume * 0.95));
    if (audio.readyState >= 1) {
      try {
        audio.currentTime = 0;
      } catch {
        // ignore seek error
      }
    }
    const scheduleStopAfterPlay = () => {
      if (this.sevenChimeStopTimer !== null) window.clearTimeout(this.sevenChimeStopTimer);
      this.sevenChimeStopTimer = window.setTimeout(() => {
        if (this.sevenChimeAudio && !this.sevenChimeAudio.paused) {
          this.sevenChimeAudio.pause();
        }
        this.sevenChimeStopTimer = null;
      }, 3350);
    };
    audio.addEventListener('playing', scheduleStopAfterPlay, { once: true });
    audio.play().catch(() => {
      // Autoplay blocked prior to first user gesture
    });
  }

  /**
   * Procedural motorized automatic glass sliding door actuator sound ("เสียงเซเว่นเปิดประตูอัตโนมัติ")
   */
  public playSevenElevenDoorSlide(opening: boolean): void {
    if (this.audioSettings.muted) return;
    if (!this.ctx || !this.masterGain) {
      this.unlock();
    }
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const now = this.ctx.currentTime;
    const dur = 0.44;

    // 1. Soft pneumatic/rail glide noise
    const bufLen = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.sin((i / bufLen) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(opening ? 760 : 620, now);
    bandpass.frequency.exponentialRampToValueAtTime(opening ? 1180 : 420, now + dur);
    bandpass.Q.value = 1.4;

    const slideGain = this.ctx.createGain();
    slideGain.gain.setValueAtTime(0.001, now);
    slideGain.gain.linearRampToValueAtTime(0.16, now + 0.08);
    slideGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(bandpass);
    bandpass.connect(slideGain);
    slideGain.connect(this.masterGain);
    noise.start(now);

    // 2. Subtle electric sliding rail motor hum
    const motorOsc = this.ctx.createOscillator();
    const motorGain = this.ctx.createGain();
    motorOsc.type = 'triangle';
    motorOsc.frequency.setValueAtTime(opening ? 150 : 195, now);
    motorOsc.frequency.exponentialRampToValueAtTime(opening ? 215 : 135, now + dur);
    motorGain.gain.setValueAtTime(0.001, now);
    motorGain.gain.linearRampToValueAtTime(0.065, now + 0.06);
    motorGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    motorOsc.connect(motorGain);
    motorGain.connect(this.masterGain);
    motorOsc.start(now);
    motorOsc.stop(now + dur + 0.02);
  }

  private ensureSevenElevenAcAudio(): HTMLAudioElement {
    if (!this.sevenAcAudio) {
      const audio = new Audio(SEVEN_ELEVEN_AC_URL);
      audio.loop = true;
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      audio.volume = 0;
      this.sevenAcAudio = audio;
    }
    return this.sevenAcAudio;
  }

  private computeSevenAcVolume(gainNorm: number): number {
    if (this.audioSettings.muted) return 0;
    return Math.max(0, Math.min(1, this.audioSettings.masterVolume * 0.72 * Math.max(0, Math.min(1, gainNorm))));
  }

  /**
   * Smoothly fades 7-Eleven indoor air conditioner hum up when entering the store
   * and fades it smoothly back down to 0 when walking outside.
   */
  public setSevenElevenAcProximity(proximityGain: number): void {
    const clampedTarget = Math.max(0, Math.min(1, Number.isFinite(proximityGain) ? proximityGain : 0));
    this.sevenAcTargetGain = clampedTarget;

    const nowMs = performance.now();
    const dtSec =
      this.sevenAcLastFadeMs > 0
        ? Math.min(0.25, Math.max(0.008, (nowMs - this.sevenAcLastFadeMs) / 1000))
        : 0.032;
    this.sevenAcLastFadeMs = nowMs;

    const fadeRate = clampedTarget > this.sevenAcCurrentGain ? 2.6 : 3.5;
    const alpha = 1 - Math.exp(-fadeRate * dtSec);
    this.sevenAcCurrentGain += (clampedTarget - this.sevenAcCurrentGain) * alpha;
    if (Math.abs(clampedTarget - this.sevenAcCurrentGain) < 0.004) {
      this.sevenAcCurrentGain = clampedTarget;
    }

    if (this.sevenAcCurrentGain > 0.004 || this.sevenAcTargetGain > 0.01) {
      const audio = this.ensureSevenElevenAcAudio();
      audio.volume = this.computeSevenAcVolume(this.sevenAcCurrentGain);
      if (audio.paused && !this.audioSettings.muted && this.sevenAcCurrentGain > 0.004) {
        audio.play().catch(() => {
          // Autoplay blocked until first gesture; retried on user interaction
        });
      }
    } else if (this.sevenAcAudio) {
      this.sevenAcAudio.volume = 0;
      if (!this.sevenAcAudio.paused) {
        this.sevenAcAudio.pause();
      }
    }
  }

  private ensureNatureAmbienceAudio(): HTMLAudioElement {
    if (!this.natureAudio) {
      const audio = new Audio(NATURE_AMBIENCE_URL);
      audio.loop = true;
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      audio.volume = 0;
      this.natureAudio = audio;
    }
    return this.natureAudio;
  }

  private computeNatureVolume(gainNorm: number): number {
    if (this.audioSettings.muted) return 0;
    return Math.max(0, Math.min(1, this.audioSettings.masterVolume * 0.65 * Math.max(0, Math.min(1, gainNorm))));
  }

  /**
   * Smoothly fades outdoor tropical birdsong & nature ambience in gameplay,
   * ducking cleanly inside buildings or near active loud sound systems.
   */
  public setNatureAmbience(targetGain: number): void {
    const clampedTarget = Math.max(0, Math.min(1, Number.isFinite(targetGain) ? targetGain : 0));
    this.natureTargetGain = clampedTarget;

    const nowMs = performance.now();
    const dtSec =
      this.natureLastFadeMs > 0
        ? Math.min(0.25, Math.max(0.008, (nowMs - this.natureLastFadeMs) / 1000))
        : 0.032;
    this.natureLastFadeMs = nowMs;

    const fadeRate = clampedTarget > this.natureCurrentGain ? 1.8 : 2.8;
    const alpha = 1 - Math.exp(-fadeRate * dtSec);
    this.natureCurrentGain += (clampedTarget - this.natureCurrentGain) * alpha;
    if (Math.abs(clampedTarget - this.natureCurrentGain) < 0.004) {
      this.natureCurrentGain = clampedTarget;
    }

    if (this.natureCurrentGain > 0.004 || this.natureTargetGain > 0.01) {
      const audio = this.ensureNatureAmbienceAudio();
      audio.volume = this.computeNatureVolume(this.natureCurrentGain);
      if (audio.paused && !this.audioSettings.muted && this.natureCurrentGain > 0.004) {
        audio.play().catch(() => {
          // Autoplay blocked until first gesture; retried once user interacts
        });
      }
    } else if (this.natureAudio) {
      this.natureAudio.volume = 0;
      if (!this.natureAudio.paused) {
        this.natureAudio.pause();
      }
    }
  }

  public playServerAnnouncementTts(url: string): void {
    if (this.audioSettings.muted || !url) return;
    try {
      if (this.announcementAudio) {
        this.announcementAudio.pause();
        this.announcementAudio.src = '';
        this.announcementAudio = null;
      }
    } catch {
      // ignore previous audio cleanup errors
    }

    const restoreDuck = () => {
      this.announcementDuckFactor = 1;
      this.applyAudioSettings();
    };

    const audio = new Audio(url);
    audio.crossOrigin = 'anonymous';
    audio.preload = 'auto';
    audio.volume = Math.min(1, Math.max(0.55, this.audioSettings.masterVolume) * 0.95);
    this.announcementAudio = audio;
    this.announcementDuckFactor = 0.28;
    this.applyAudioSettings();

    audio.addEventListener(
      'ended',
      () => {
        if (this.announcementAudio === audio) {
          this.announcementAudio = null;
        }
        restoreDuck();
      },
      { once: true },
    );
    audio.addEventListener(
      'error',
      () => {
        if (this.announcementAudio === audio) {
          this.announcementAudio = null;
        }
        restoreDuck();
      },
      { once: true },
    );
    audio.play().catch(() => {
      if (this.announcementAudio === audio) {
        this.announcementAudio = null;
      }
      restoreDuck();
    });
  }

  public setMaintenanceAudioMode(active: boolean): void {
    if (this.maintenanceAudioActive === active) {
      if (active) {
        this.setNatureAmbience(0.62);
      }
      return;
    }
    this.maintenanceAudioActive = active;
    if (active) {
      this.setNatureAmbience(0.62);
    }
    this.applyAudioSettings();
  }

  private ensureChickenAudio(): HTMLAudioElement {
    if (!this.chickenAudio) {
      const audio = new Audio(CHICKEN_SOUNDSCAPE_URL);
      audio.loop = true;
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      audio.volume = 0;
      this.chickenAudio = audio;
    }
    return this.chickenAudio;
  }

  /**
   * Smoothly fades village chicken ambience up when entering the rural village chicken zone
   * and down to silence upon leaving.
   */
  public setChickenAmbience(targetGain: number): void {
    const clampedTarget = Math.max(0, Math.min(1, Number.isFinite(targetGain) ? targetGain : 0));
    this.chickenTargetGain = clampedTarget;

    const nowMs = performance.now();
    const dtSec =
      this.chickenLastFadeMs > 0
        ? Math.min(0.25, Math.max(0.008, (nowMs - this.chickenLastFadeMs) / 1000))
        : 0.032;
    this.chickenLastFadeMs = nowMs;

    const fadeRate = clampedTarget > this.chickenCurrentGain ? 2.1 : 3.2;
    const alpha = 1 - Math.exp(-fadeRate * dtSec);
    this.chickenCurrentGain += (clampedTarget - this.chickenCurrentGain) * alpha;
    if (Math.abs(clampedTarget - this.chickenCurrentGain) < 0.004) {
      this.chickenCurrentGain = clampedTarget;
    }

    if (this.chickenCurrentGain > 0.004 || this.chickenTargetGain > 0.01) {
      const audio = this.ensureChickenAudio();
      const vol = this.audioSettings.muted
        ? 0
        : Math.max(0, Math.min(1, this.audioSettings.masterVolume * 0.72 * this.chickenCurrentGain));
      audio.volume = vol;
      if (audio.paused && !this.audioSettings.muted && this.chickenCurrentGain > 0.004) {
        audio.play().catch(() => {
          // Retried after user interaction
        });
      }
    } else if (this.chickenAudio) {
      this.chickenAudio.volume = 0;
      if (!this.chickenAudio.paused) {
        this.chickenAudio.pause();
      }
    }
  }

  private ensureGeneratorAudio(): HTMLAudioElement {
    if (!this.generatorAudio) {
      const audio = new Audio(GENERATOR_ENGINE_URL);
      audio.loop = true;
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      audio.volume = 0;
      this.generatorAudio = audio;
    }
    return this.generatorAudio;
  }

  private computeGeneratorVolume(gainNorm: number): number {
    if (this.audioSettings.muted) return 0;
    return Math.max(0, Math.min(1, this.audioSettings.masterVolume * 0.78 * Math.max(0, Math.min(1, gainNorm))));
  }

  /**
   * Smoothly fades the UGY25KS diesel generator engine sound spatially as the player
   * approaches or walks away from placed generators.
   */
  public setGeneratorProximity(targetGain: number): void {
    const clampedTarget = Math.max(0, Math.min(1, Number.isFinite(targetGain) ? targetGain : 0));
    this.generatorTargetGain = clampedTarget;

    const nowMs = performance.now();
    const dtSec =
      this.generatorLastFadeMs > 0
        ? Math.min(0.25, Math.max(0.008, (nowMs - this.generatorLastFadeMs) / 1000))
        : 0.032;
    this.generatorLastFadeMs = nowMs;

    const fadeRate = clampedTarget > this.generatorCurrentGain ? 2.4 : 3.2;
    const alpha = 1 - Math.exp(-fadeRate * dtSec);
    this.generatorCurrentGain += (clampedTarget - this.generatorCurrentGain) * alpha;
    if (Math.abs(clampedTarget - this.generatorCurrentGain) < 0.004) {
      this.generatorCurrentGain = clampedTarget;
    }

    if (this.generatorCurrentGain > 0.004 || this.generatorTargetGain > 0.01) {
      const audio = this.ensureGeneratorAudio();
      audio.volume = this.computeGeneratorVolume(this.generatorCurrentGain);
      if (audio.paused && !this.audioSettings.muted && this.generatorCurrentGain > 0.004) {
        audio.play().catch(() => {
          // Retried after user unlocks audio
        });
      }
    } else if (this.generatorAudio) {
      this.generatorAudio.volume = 0;
      if (!this.generatorAudio.paused) {
        this.generatorAudio.pause();
      }
    }
  }

  private ensureAmpFanAudio(): HTMLAudioElement {
    if (!this.ampFanAudio) {
      const audio = new Audio(AMP_FAN_AMBIENCE_URL);
      audio.loop = true;
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      audio.volume = 0;
      this.ampFanAudio = audio;
    }
    return this.ampFanAudio;
  }

  private computeAmpFanVolume(gainNorm: number): number {
    if (this.audioSettings.muted) return 0;
    return Math.max(0, Math.min(1, this.audioSettings.masterVolume * 0.42 * Math.max(0, Math.min(1, gainNorm))));
  }

  /**
   * Smoothly fades realistic power-amp cooling fan airflow sound spatially
   * when approaching or walking away from placed power amplifiers.
   */
  public setAmpFanProximity(targetGain: number): void {
    const clampedTarget = Math.max(0, Math.min(1, Number.isFinite(targetGain) ? targetGain : 0));
    this.ampFanTargetGain = clampedTarget;

    const nowMs = performance.now();
    const dtSec =
      this.ampFanLastFadeMs > 0
        ? Math.min(0.25, Math.max(0.008, (nowMs - this.ampFanLastFadeMs) / 1000))
        : 0.032;
    this.ampFanLastFadeMs = nowMs;

    const fadeRate = clampedTarget > this.ampFanCurrentGain ? 2.6 : 3.4;
    const alpha = 1 - Math.exp(-fadeRate * dtSec);
    this.ampFanCurrentGain += (clampedTarget - this.ampFanCurrentGain) * alpha;
    if (Math.abs(clampedTarget - this.ampFanCurrentGain) < 0.004) {
      this.ampFanCurrentGain = clampedTarget;
    }

    if (this.ampFanCurrentGain > 0.004 || this.ampFanTargetGain > 0.01) {
      const audio = this.ensureAmpFanAudio();
      audio.volume = this.computeAmpFanVolume(this.ampFanCurrentGain);
      if (audio.paused && !this.audioSettings.muted && this.ampFanCurrentGain > 0.004) {
        audio.play().catch(() => {
          // Retried after user unlocks audio
        });
      }
    } else if (this.ampFanAudio) {
      this.ampFanAudio.volume = 0;
      if (!this.ampFanAudio.paused) {
        this.ampFanAudio.pause();
      }
    }
  }

  private ensureRiceFieldAudio(): HTMLAudioElement {
    if (!this.riceFieldAudio) {
      const audio = new Audio(RICE_FIELD_MUSIC_URL);
      audio.loop = true;
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      audio.volume = 0;
      this.riceFieldAudio = audio;
    }
    return this.riceFieldAudio;
  }

  private computeRiceFieldVolume(gainNorm: number): number {
    if (this.audioSettings.muted) return 0;
    // Gentle ambient blend so the attached Thai countryside melody plays smoothly alongside sound-system rigs
    return Math.max(0, Math.min(1, this.audioSettings.masterVolume * 0.44 * Math.max(0, Math.min(1, gainNorm))));
  }

  /**
   * Smoothly fades the uploaded Rice Field ambient melody in while the player is
   * inside the Golden Rice Paddy Part-Time Work Zone, and fades out upon leaving.
   */
  public setRiceFieldMusicPresence(inZone: boolean): void {
    const targetGain = inZone ? 1 : 0;
    this.riceFieldTargetGain = targetGain;

    const nowMs = performance.now();
    const dtSec =
      this.riceFieldLastFadeMs > 0
        ? Math.min(0.25, Math.max(0.008, (nowMs - this.riceFieldLastFadeMs) / 1000))
        : 0.032;
    this.riceFieldLastFadeMs = nowMs;

    const fadeRate = targetGain > this.riceFieldCurrentGain ? 1.8 : 2.6;
    const alpha = 1 - Math.exp(-fadeRate * dtSec);
    this.riceFieldCurrentGain += (targetGain - this.riceFieldCurrentGain) * alpha;
    if (Math.abs(targetGain - this.riceFieldCurrentGain) < 0.004) {
      this.riceFieldCurrentGain = targetGain;
    }

    if (this.riceFieldCurrentGain > 0.004 || this.riceFieldTargetGain > 0.01) {
      const audio = this.ensureRiceFieldAudio();
      audio.volume = this.computeRiceFieldVolume(this.riceFieldCurrentGain);
      if (audio.paused && !this.audioSettings.muted && this.riceFieldCurrentGain > 0.004) {
        audio.play().catch(() => {
          // Retried cleanly after first user gesture unlocks audio
        });
      }
    } else if (this.riceFieldAudio) {
      this.riceFieldAudio.volume = 0;
      if (!this.riceFieldAudio.paused) {
        this.riceFieldAudio.pause();
      }
    }
  }

  private ensureAnthemGraph(): HTMLAudioElement | null {
    if (!this.anthemAudio) {
      const audio = new Audio(THAI_ANTHEM_URL);
      audio.loop = false;
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      this.anthemAudio = audio;
    }
    if (this.ctx && this.masterGain && !this.anthemMediaSrc) {
      try {
        const src = this.ctx.createMediaElementSource(this.anthemAudio);
        const lpFilter = this.ctx.createBiquadFilter();
        lpFilter.type = 'lowpass';
        lpFilter.frequency.value = 6500;
        lpFilter.Q.value = 0.7;

        const dryGain = this.ctx.createGain();
        dryGain.gain.value = 0.75;

        // Multi-tap outdoor PA valley delay echoes (240ms & 430ms with air-damped feedback)
        const delayA = this.ctx.createDelay(1.0);
        delayA.delayTime.value = 0.24;
        const delayB = this.ctx.createDelay(1.0);
        delayB.delayTime.value = 0.43;

        const echoFeedback = this.ctx.createGain();
        echoFeedback.gain.value = 0.34;
        const echoAirFilter = this.ctx.createBiquadFilter();
        echoAirFilter.type = 'lowpass';
        echoAirFilter.frequency.value = 2400;

        const wetGain = this.ctx.createGain();
        wetGain.gain.value = 0.38;

        const spatialGain = this.ctx.createGain();
        spatialGain.gain.value = 0;

        src.connect(lpFilter);
        lpFilter.connect(dryGain);
        dryGain.connect(spatialGain);

        lpFilter.connect(delayA);
        delayA.connect(echoAirFilter);
        echoAirFilter.connect(delayB);
        delayB.connect(echoFeedback);
        echoFeedback.connect(delayA);

        delayA.connect(wetGain);
        echoAirFilter.connect(wetGain);
        delayB.connect(wetGain);
        wetGain.connect(spatialGain);

        spatialGain.connect(this.masterGain);

        this.anthemMediaSrc = src;
        this.anthemFilter = lpFilter;
        this.anthemDryGain = dryGain;
        this.anthemWetGain = wetGain;
        this.anthemSpatialGain = spatialGain;
      } catch {
        // Fallback direct element volume if MediaElementAudioSource creation fails
      }
    }
    return this.anthemAudio;
  }

  /**
   * Drives the Lattice PA Speaker Tower Thai National Anthem broadcast at 08:00 & 18:00
   * with distance attenuation, outdoor high-frequency air roll-off, and multi-tap valley echo.
   */
  public setWarehouseQuietZone(inQuietZone: boolean): void {
    if (this.inWarehouseQuietZone === inQuietZone) return;
    this.inWarehouseQuietZone = inQuietZone;
    if (inQuietZone) {
      if (this.ctx) {
        const t = this.ctx.currentTime;
        if (this.rigGain) {
          this.rigGain.gain.setTargetAtTime(0, t, 0.03);
        }
        if (this.bgmGain) {
          this.bgmGain.gain.setTargetAtTime(0, t, 0.03);
        }
        if (this.anthemSpatialGain) {
          this.anthemSpatialGain.gain.setTargetAtTime(0, t, 0.04);
        }
        for (const ch of this.remoteChannels.values()) {
          ch.channelGain.gain.setTargetAtTime(0, t, 0.04);
        }
      }
      if (this.anthemAudio && !this.anthemAudio.paused) {
        this.anthemAudio.pause();
      }
      if (this.mixer.isPlaying) {
        this.mixer = { ...this.mixer, isPlaying: false };
        this.stopRigPlayback();
      }
    } else {
      this.applyAudioSettings();
      this.rebuildPendingRemoteChannels();
    }
  }

  public updatePaAnthemAudio(
    shouldPlay: boolean,
    spatialGain: number,
    echoWetMix: number,
    lowpassHz: number,
    broadcastOffsetSec = 0,
  ): void {
    if (!shouldPlay || this.inWarehouseQuietZone) {
      this.anthemWasBroadcasting = false;
      if (this.anthemSpatialGain && this.ctx) {
        this.anthemSpatialGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      if (this.anthemAudio && !this.anthemAudio.paused) {
        this.anthemAudio.pause();
      }
      return;
    }

    const audio = this.ensureAnthemGraph();
    if (!audio) return;

    const clampedSpatial = this.audioSettings.muted ? 0 : Math.max(0, Math.min(1, spatialGain));
    if (this.ctx && this.anthemSpatialGain && this.anthemFilter && this.anthemDryGain && this.anthemWetGain) {
      const t = this.ctx.currentTime;
      const wet = Math.max(0.15, Math.min(0.85, echoWetMix));
      this.anthemFilter.frequency.setTargetAtTime(Math.max(900, Math.min(14000, lowpassHz)), t, 0.08);
      this.anthemDryGain.gain.setTargetAtTime(1.0 - wet * 0.45, t, 0.08);
      this.anthemWetGain.gain.setTargetAtTime(wet, t, 0.08);
      this.anthemSpatialGain.gain.setTargetAtTime(clampedSpatial * 0.95, t, 0.08);
      audio.volume = 1;
    } else {
      audio.volume = this.audioSettings.muted
        ? 0
        : Math.max(0, Math.min(1, this.audioSettings.masterVolume * clampedSpatial));
    }

    if (!this.anthemWasBroadcasting) {
      this.anthemWasBroadcasting = true;
      const seekSec = Math.max(0, broadcastOffsetSec);
      const safeLimit = Number.isFinite(audio.duration) && audio.duration > 1 ? audio.duration - 0.5 : seekSec;
      audio.currentTime = Math.min(seekSec, safeLimit);
      if (!this.audioSettings.muted && clampedSpatial > 0.01) {
        audio.play().catch(() => {
          // Retried after user unlocks audio
        });
      }
    } else if (audio.paused && !this.audioSettings.muted && clampedSpatial > 0.02 && !audio.ended) {
      audio.play().catch(() => {});
    }
  }

  public getSevenElevenAudioState(): {
    playCount: number;
    chimeUrl: string;
    decodedBufferReady: boolean;
    acCurrentGain: number;
    acTargetGain: number;
    acIsPlaying: boolean;
    acUrl: string;
  } {
    return {
      playCount: this.sevenChimePlayCount,
      chimeUrl: SEVEN_ELEVEN_CHIME_URL,
      decodedBufferReady: Boolean(this.sevenChimeBuffer),
      acCurrentGain: Number(this.sevenAcCurrentGain.toFixed(3)),
      acTargetGain: Number(this.sevenAcTargetGain.toFixed(3)),
      acIsPlaying: Boolean(this.sevenAcAudio && !this.sevenAcAudio.paused),
      acUrl: SEVEN_ELEVEN_AC_URL,
    };
  }

  public getNatureAudioState(): {
    currentGain: number;
    targetGain: number;
    isPlaying: boolean;
    url: string;
  } {
    return {
      currentGain: Number(this.natureCurrentGain.toFixed(3)),
      targetGain: Number(this.natureTargetGain.toFixed(3)),
      isPlaying: Boolean(this.natureAudio && !this.natureAudio.paused),
      url: NATURE_AMBIENCE_URL,
    };
  }

  private applyAudioSettings(): void {
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.computeBgmVolume();
      if (this.audioSettings.muted && !this.bgmAudio.paused) {
        this.bgmAudio.pause();
      } else if (!this.audioSettings.muted && this.bgmWanted && this.bgmFadeFactor > 0.01 && this.bgmAudio.paused) {
        this.bgmAudio.play().catch(() => {});
      }
    }
    if (this.loadingAudio) {
      this.loadingAudio.volume = this.computeLoadingBgmVolume();
      if (this.audioSettings.muted && !this.loadingAudio.paused) {
        this.loadingAudio.pause();
      } else if (!this.audioSettings.muted && this.loadingWanted && this.loadingFadeFactor > 0.01 && this.loadingAudio.paused) {
        this.loadingAudio.play().catch(() => {});
      }
    }
    if (this.shopRadioAudio) {
      this.shopRadioAudio.volume = this.computeShopRadioVolume(this.shopCurrentGain);
      if (this.audioSettings.muted && !this.shopRadioAudio.paused) {
        this.shopRadioAudio.pause();
      } else if (!this.audioSettings.muted && this.shopCurrentGain > 0.01 && this.shopRadioAudio.paused) {
        this.shopRadioAudio.play().catch(() => {});
      }
    }
    if (this.sevenAcAudio) {
      this.sevenAcAudio.volume = this.computeSevenAcVolume(this.sevenAcCurrentGain);
      if (this.audioSettings.muted && !this.sevenAcAudio.paused) {
        this.sevenAcAudio.pause();
      } else if (!this.audioSettings.muted && this.sevenAcCurrentGain > 0.01 && this.sevenAcAudio.paused) {
        this.sevenAcAudio.play().catch(() => {});
      }
    }
    if (this.natureAudio) {
      this.natureAudio.volume = this.computeNatureVolume(this.natureCurrentGain);
      if (this.audioSettings.muted && !this.natureAudio.paused) {
        this.natureAudio.pause();
      } else if (!this.audioSettings.muted && this.natureCurrentGain > 0.01 && this.natureAudio.paused) {
        this.natureAudio.play().catch(() => {});
      }
    }
    if (this.generatorAudio) {
      this.generatorAudio.volume = this.computeGeneratorVolume(this.generatorCurrentGain);
      if (this.audioSettings.muted && !this.generatorAudio.paused) {
        this.generatorAudio.pause();
      } else if (!this.audioSettings.muted && this.generatorCurrentGain > 0.01 && this.generatorAudio.paused) {
        this.generatorAudio.play().catch(() => {});
      }
    }
    if (this.ampFanAudio) {
      this.ampFanAudio.volume = this.computeAmpFanVolume(this.ampFanCurrentGain);
      if (this.audioSettings.muted && !this.ampFanAudio.paused) {
        this.ampFanAudio.pause();
      } else if (!this.audioSettings.muted && this.ampFanCurrentGain > 0.01 && this.ampFanAudio.paused) {
        this.ampFanAudio.play().catch(() => {});
      }
    }
    if (this.riceFieldAudio) {
      this.riceFieldAudio.volume = this.computeRiceFieldVolume(this.riceFieldCurrentGain);
      if (this.audioSettings.muted && !this.riceFieldAudio.paused) {
        this.riceFieldAudio.pause();
      } else if (!this.audioSettings.muted && this.riceFieldCurrentGain > 0.01 && this.riceFieldAudio.paused) {
        this.riceFieldAudio.play().catch(() => {});
      }
    }
    if (this.masterGain && this.ctx) {
      const target = this.audioSettings.muted ? 0 : this.audioSettings.masterVolume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
    }
    if (this.rigGain && this.ctx) {
      const target =
        this.hasPlacedSpeakers && !this.inWarehouseQuietZone && !this.maintenanceAudioActive
          ? this.audioSettings.rigVolume *
            this.mixer.masterVolume *
            this.spatialAttenuation *
            this.announcementDuckFactor
          : 0;
      this.rigGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
    }
    if (this.bgmGain && this.ctx) {
      const isBg = this.mixer.backgroundMode !== false && this.mixer.isPlaying;
      let bgmTarget = 0;
      if (isBg && !this.inWarehouseQuietZone && !this.maintenanceAudioActive) {
        const base = this.hasPlacedSpeakers ? 0.20 : 0.58;
        bgmTarget = this.audioSettings.muted
          ? 0
          : base * this.mixer.masterVolume * this.audioSettings.masterVolume * this.announcementDuckFactor;
      }
      this.bgmGain.gain.setTargetAtTime(bgmTarget, this.ctx.currentTime, 0.05);
    }
    if (this.ctx && (this.inWarehouseQuietZone || this.maintenanceAudioActive)) {
      for (const ch of this.remoteChannels.values()) {
        ch.channelGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      }
    }
    if (this.ctx && (this.audioSettings.muted || this.audioSettings.vehicleMuted)) {
      const t = this.ctx.currentTime;
      if (this.vehicleEngineGain) this.vehicleEngineGain.gain.setTargetAtTime(0, t, 0.05);
      if (this.vehicleTurboGain) this.vehicleTurboGain.gain.setTargetAtTime(0, t, 0.04);
    }
  }

  public setPowerAmplification(amp: RigPowerAmplification): void {
    this.powerAmpConfig = { ...amp };
    this.applyPowerAmplificationParams();
    this.applyMixerParams();
  }

  private getAmpBandEnableFlags(
    amp: RigPowerAmplification | null | undefined,
    mixer?: MixerState,
  ) {
    const hasPlacedAmps = (amp?.placedAmpCount ?? amp?.ampCount ?? 0) > 0;
    const hasSpeakerTotals = Boolean(
      amp &&
        amp.speakerTotals.Low + amp.speakerTotals.Mid + amp.speakerTotals.Horn + amp.speakerTotals.High > 0,
    );
    const baseLow = !amp
      ? true
      : hasPlacedAmps
        ? amp.ampTotals.Low > 0
        : !hasSpeakerTotals || amp.speakerTotals.Low > 0;
    const baseMid = !amp
      ? true
      : hasPlacedAmps
        ? amp.ampTotals.Mid > 0
        : !hasSpeakerTotals || amp.speakerTotals.Mid > 0;
    const baseHorn = !amp
      ? true
      : hasPlacedAmps
        ? amp.ampTotals.Horn > 0
        : !hasSpeakerTotals || amp.speakerTotals.Horn > 0;
    const baseHigh = !amp
      ? true
      : hasPlacedAmps
        ? amp.ampTotals.High > 0
        : !hasSpeakerTotals || amp.speakerTotals.High > 0;

    const manual = mixer?.manualOpenBands;
    const manualLow = Boolean(manual?.low && (mixer?.bassGain ?? 0) > -11.9);
    const manualMid = Boolean(manual?.mid && (mixer?.midGain ?? 0) > -11.9);
    const manualHigh = Boolean(manual?.high && (mixer?.trebleGain ?? 0) > -11.9);

    const lowActive = (baseLow || manualLow) && (!mixer || mixer.bassGain > -11.9);
    const midActive = (baseMid || manualMid) && (!mixer || mixer.midGain > -11.9);
    const hornActive = (baseHorn || manualHigh) && (!mixer || mixer.trebleGain > -11.9);
    const highActive = (baseHigh || manualHigh) && (!mixer || mixer.trebleGain > -11.9);

    return {
      hasPlacedAmps,
      anyManualOpen: manualLow || manualMid || manualHigh,
      lowActive,
      midActive,
      hornActive,
      highActive,
      highBandActive: hornActive || highActive,
    };
  }

  private applyPowerAmplificationParams(): void {
    if (!this.ctx || !this.powerAmpConfig) return;
    const t = this.ctx.currentTime;
    const bandFlags = this.getAmpBandEnableFlags(this.powerAmpConfig, this.mixer);
    const customLevel = this.mixer.customBassBoostUnlocked ? (this.mixer.customBassBoostLevel ?? 0) : 0;
    const stage = computeCleanRigGainStage({
      loudnessGain: this.powerAmpConfig.loudnessGain || 1.0,
      ampBassDb: this.powerAmpConfig.bassShelfBoostDb || 0,
      bassGain: this.mixer.bassGain,
      subBoost: this.mixer.subBoost,
      customBassBoostLevel: customLevel,
      midGain: this.mixer.midGain,
      trebleGain: this.mixer.trebleGain,
      lowActive: bandFlags.lowActive,
      midActive: bandFlags.midActive,
      hornActive: bandFlags.hornActive,
      highActive: bandFlags.highActive,
    });
    const ampCount = Math.max(0, this.powerAmpConfig.ampCount ?? 0);
    const overdrive = Math.max(0, Math.min(1.0, this.powerAmpConfig.overdriveAmount ?? 0));
    const lowEnabled = bandFlags.lowActive && this.mixer.bassGain > -11.9;
    const stackBassDb = lowEnabled
      ? Math.max(stage.ampBassDb, Math.min(18.0, this.powerAmpConfig.bassShelfBoostDb || 0))
      : 0;
    if (this.ampDriveGain) {
      const driveWithStack = stage.driveGain * (1 + Math.min(0.65, ampCount * 0.065));
      this.ampDriveGain.gain.setTargetAtTime(driveWithStack, t, 0.05);
    }
    if (this.ampBassShelf) {
      this.ampBassShelf.gain.setTargetAtTime(stackBassDb, t, 0.05);
    }
    const allAmpsUnassigned = bandFlags.hasPlacedAmps && ampCount === 0 && !bandFlags.anyManualOpen;
    const headroomScale = allAmpsUnassigned
      ? 0
      : bandFlags.hasPlacedAmps && ampCount === 0
        ? 0.78
        : Math.max(0.55, Math.min(1.4, this.powerAmpConfig.headroomOutputScale ?? 1.0));
    if (this.ampHeadroomGain) {
      this.ampHeadroomGain.gain.setTargetAtTime(headroomScale, t, 0.05);
    }
    if (this.ampOverdrivePreGain) {
      this.ampOverdrivePreGain.gain.setTargetAtTime(1.0 + overdrive * 6.5, t, 0.05);
    }
    if (this.ampOverdriveDryGain && this.ampOverdriveWetGain) {
      const wet = overdrive > 0.005 ? Math.min(0.95, 0.2 + overdrive * 0.75) : 0;
      const dry = overdrive > 0.005 ? Math.max(0.08, 1 - overdrive * 0.92) : 1.0;
      this.ampOverdriveDryGain.gain.setTargetAtTime(dry, t, 0.05);
      this.ampOverdriveWetGain.gain.setTargetAtTime(wet, t, 0.05);
    }
  }

  public setDirectionalSpatialAudio(snapshot: DirectionalAudioSnapshot): void {
    const hadSpeakers = this.hasPlacedSpeakers;
    this.hasPlacedSpeakers = snapshot.hasSpeakers;
    if (!snapshot.hasSpeakers) {
      this.spatialAttenuation = 0;
      this.directionalLowpassHz = 1200;
      if (this.mixer.isPlaying) {
        this.mixer = { ...this.mixer, isPlaying: false };
        this.stopRigPlayback();
      }
    } else {
      this.spatialAttenuation = snapshot.gain;
      this.directionalLowpassHz = snapshot.lowpassHz;
      if (!hadSpeakers && this.wantedPlaying && !this.mixer.isPlaying && !this.inWarehouseQuietZone) {
        this.mixer = { ...this.mixer, isPlaying: true };
        this.unlock();
        this.stopTitleBgm();
        this.startRigPlayback();
      }
    }

    if (this.ctx) {
      if (this.rigGain) {
        const target =
          this.hasPlacedSpeakers && !this.inWarehouseQuietZone && !this.maintenanceAudioActive
            ? this.audioSettings.rigVolume *
              this.mixer.masterVolume *
              this.spatialAttenuation *
              this.announcementDuckFactor
            : 0;
        this.rigGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.07);
      }
      if (this.directionalFilter) {
        this.directionalFilter.frequency.setTargetAtTime(this.directionalLowpassHz, this.ctx.currentTime, 0.07);
      }
    }
  }

  public setSpatialDistance(distanceMeters: number, hasAnySpeakers: boolean): void {
    const d = Math.max(0, distanceMeters);
    const distGain = hasAnySpeakers ? Math.max(0.18, Math.min(1.0, 1 / (1 + Math.max(0, d - 10) * 0.022))) : 0;
    this.setDirectionalSpatialAudio({
      hasSpeakers: hasAnySpeakers,
      distance: d,
      frontDot: hasAnySpeakers ? 1 : 0,
      directivity: hasAnySpeakers ? 1 : 0,
      gain: distGain,
      lowpassHz: hasAnySpeakers ? 18000 : 1200,
      zone: hasAnySpeakers ? 'front' : 'none',
    });
  }

  public updateMixer(next: MixerState): void {
    this.wantedPlaying = next.isPlaying && !this.inWarehouseQuietZone;
    const wasPlaying = this.mixer.isPlaying;
    const isBackground = next.backgroundMode !== false;
    const shouldBePlaying = this.wantedPlaying && (this.hasPlacedSpeakers || isBackground) && !this.inWarehouseQuietZone;
    const safeNext: MixerState = { ...next, isPlaying: shouldBePlaying };
    const trackChanged = safeNext.trackId !== this.mixer.trackId || safeNext.customTrackName !== this.mixer.customTrackName;
    const playChanged = safeNext.isPlaying !== wasPlaying;
    this.mixer = safeNext;
    this.applyPowerAmplificationParams();
    this.applyMixerParams();

    if (trackChanged || playChanged) {
      if (this.mixer.isPlaying && (this.hasPlacedSpeakers || isBackground) && !this.inWarehouseQuietZone) {
        this.unlock();
        this.stopTitleBgm(); // Fade out menu BGM when sound system rig plays
        this.startRigPlayback();
      } else {
        this.stopRigPlayback();
      }
    }
  }

  public setOnTrackAutoAdvance(cb: ((nextTrackId: string) => void) | null): void {
    this.onTrackAutoAdvance = cb;
  }

  public setActiveMusicFilter(category: MusicCategory | 'all', query = ''): void {
    this.activeMusicCategory = category;
    this.activeMusicQuery = query;
  }

  public nextTrack(): string {
    const next = getNextMusicTrack(
      this.mixer.trackId,
      this.activeMusicCategory,
      this.activeMusicQuery,
    );
    if (this.onTrackAutoAdvance) {
      this.onTrackAutoAdvance(next.id);
    } else {
      this.updateMixer({ ...this.mixer, trackId: next.id, isPlaying: true });
    }
    return next.id;
  }

  public prevTrack(): string {
    const prev = getPrevMusicTrack(
      this.mixer.trackId,
      this.activeMusicCategory,
      this.activeMusicQuery,
    );
    if (this.onTrackAutoAdvance) {
      this.onTrackAutoAdvance(prev.id);
    } else {
      this.updateMixer({ ...this.mixer, trackId: prev.id, isPlaying: true });
    }
    return prev.id;
  }

  public isBassBoostActive(): boolean {
    return Boolean(this.mixer.subBoost);
  }

  public loadCustomAudioFile(file: File): void {
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
    }
    this.customObjectUrl = URL.createObjectURL(file);
  }

  private applyMixerParams(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const bandFlags = this.getAmpBandEnableFlags(this.powerAmpConfig, this.mixer);
    const customLevel = this.mixer.customBassBoostUnlocked ? (this.mixer.customBassBoostLevel ?? 0) : 0;
    const stage = computeCleanRigGainStage({
      loudnessGain: this.powerAmpConfig?.loudnessGain || 1.0,
      ampBassDb: this.powerAmpConfig?.bassShelfBoostDb || 0,
      bassGain: this.mixer.bassGain,
      subBoost: this.mixer.subBoost,
      customBassBoostLevel: customLevel,
      midGain: this.mixer.midGain,
      trebleGain: this.mixer.trebleGain,
      lowActive: bandFlags.lowActive,
      midActive: bandFlags.midActive,
      hornActive: bandFlags.hornActive,
      highActive: bandFlags.highActive,
    });
    if (this.bassShelf) {
      this.bassShelf.frequency.setTargetAtTime(this.mixer.subCrossoverHz, t, 0.03);
      this.bassShelf.gain.setTargetAtTime(stage.bassShelfDb, t, 0.03);
    }
    if (this.midPeak) {
      const midCenter = Math.sqrt(this.mixer.subCrossoverHz * this.mixer.highCrossoverHz);
      this.midPeak.frequency.setTargetAtTime(midCenter, t, 0.03);
      this.midPeak.gain.setTargetAtTime(this.mixer.midGain * 0.65, t, 0.03);
    }
    if (this.trebleShelf) {
      this.trebleShelf.frequency.setTargetAtTime(this.mixer.highCrossoverHz, t, 0.03);
      this.trebleShelf.gain.setTargetAtTime(this.mixer.trebleGain * 0.65, t, 0.03);
    }
    if (this.eqCurveFilters.length > 0) {
      const curveGains = sanitizeEqCurveGains(this.mixer.eqCurveGains);
      for (let i = 0; i < this.eqCurveFilters.length; i++) {
        this.eqCurveFilters[i].gain.setTargetAtTime((curveGains[i] ?? 0) * 0.85, t, 0.03);
      }
    }
    const hornLowerHz = Math.max(
      this.mixer.subCrossoverHz + 260,
      Math.min(1800, Math.round(this.mixer.highCrossoverHz * 0.42)),
    );
    if (this.subFilter && this.midLowCut && this.midHighCut && this.highFilter) {
      this.subFilter.frequency.setTargetAtTime(this.mixer.subCrossoverHz, t, 0.03);
      this.midLowCut.frequency.setTargetAtTime(this.mixer.subCrossoverHz, t, 0.03);
      this.midHighCut.frequency.setTargetAtTime(hornLowerHz, t, 0.03);
      this.highFilter.frequency.setTargetAtTime(this.mixer.highCrossoverHz, t, 0.03);
    }
    if (this.hornLowCut && this.hornHighCut) {
      this.hornLowCut.frequency.setTargetAtTime(hornLowerHz, t, 0.03);
      this.hornHighCut.frequency.setTargetAtTime(this.mixer.highCrossoverHz, t, 0.03);
    }
    if (this.subGainNode) {
      const ampCount = Math.max(0, this.powerAmpConfig?.ampCount ?? 0);
      const overdrive = Math.max(0, Math.min(1, this.powerAmpConfig?.overdriveAmount ?? 0));
      const stackedSubGain = stage.subBandGain * (1 + Math.min(0.8, ampCount * 0.075 + overdrive * 0.25));
      this.subGainNode.gain.setTargetAtTime(stackedSubGain, t, 0.03);
    }
    if (this.midGainNode) {
      this.midGainNode.gain.setTargetAtTime(stage.midBandGain, t, 0.03);
    }
    if (this.hornGainNode) {
      this.hornGainNode.gain.setTargetAtTime(stage.hornBandGain, t, 0.03);
    }
    if (this.highGainNode) {
      this.highGainNode.gain.setTargetAtTime(stage.highBandGain, t, 0.03);
    }
    if (this.bgmGain) {
      const isBg = this.mixer.backgroundMode !== false && this.mixer.isPlaying;
      let bgmTarget = 0;
      if (isBg && !this.inWarehouseQuietZone && !this.maintenanceAudioActive) {
        const base = this.hasPlacedSpeakers ? 0.20 : 0.58;
        bgmTarget = this.audioSettings.muted
          ? 0
          : base * this.mixer.masterVolume * this.audioSettings.masterVolume * this.announcementDuckFactor;
      }
      this.bgmGain.gain.setTargetAtTime(bgmTarget, t, 0.05);
    }
    this.applyAudioSettings();
  }

  private startRigPlayback(): void {
    this.stopRigPlayback();
    if (!this.ctx || !this.rigInput) return;
    this.meterLatchTimer = window.setInterval(() => {
      if (this.mixer.isPlaying && (this.hasPlacedSpeakers || this.mixer.backgroundMode !== false)) {
        this.sampleRawMeter();
      }
    }, 45);

    if (this.mixer.trackId === 'custom' && this.customObjectUrl) {
      this.playHtmlTrackThroughRig(this.customObjectUrl);
      return;
    }

    const track = MUSIC_TRACKS.find((t) => t.id === this.mixer.trackId) ?? MUSIC_TRACKS[0];
    if (track.type === 'file' && track.url) {
      this.playHtmlTrackThroughRig(track.url);
    } else {
      this.startSynthTrack(track.id, track.bpm);
    }
  }

  private playHtmlTrackThroughRig(url: string): void {
    if (!this.ctx || !this.rigInput) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const shouldLoop = this.mixer.autoNextTrack === false;
    if (!this.rigAudio) {
      this.rigAudio = new Audio();
      this.rigAudio.loop = shouldLoop;
      this.rigAudio.crossOrigin = 'anonymous';
      this.rigAudio.onended = () => {
        if (this.mixer.autoNextTrack !== false) {
          this.handleTrackFinished();
        }
      };
      this.rigMediaSource = this.ctx.createMediaElementSource(this.rigAudio);
      this.rigMediaSource.connect(this.rigInput);
    } else {
      this.rigAudio.loop = shouldLoop;
      this.rigAudio.onended = () => {
        if (this.mixer.autoNextTrack !== false) {
          this.handleTrackFinished();
        }
      };
    }
    const resolvedHref = new URL(url, window.location.origin).href;
    if (this.rigAudio.src !== resolvedHref) {
      this.rigAudio.src = url;
      this.rigAudio.currentTime = 0;
      this.rigAudio.load();
    }
    this.rigAudio.play().catch(() => {});
  }

  private handleTrackFinished(): void {
    const next = getNextMusicTrack(
      this.mixer.trackId,
      this.activeMusicCategory,
      this.activeMusicQuery,
    );
    if (this.onTrackAutoAdvance) {
      this.onTrackAutoAdvance(next.id);
    } else {
      this.updateMixer({ ...this.mixer, trackId: next.id });
    }
  }

  private stopRigPlayback(): void {
    if (this.meterLatchTimer !== null) {
      window.clearInterval(this.meterLatchTimer);
      this.meterLatchTimer = null;
    }
    this.engineTickRawLatch = null;
    this.lastRawSample = null;
    this.lastRawSampleMs = 0;
    if (this.rigAudio && !this.rigAudio.paused) {
      this.rigAudio.pause();
    }
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
  }

  private startSynthTrack(trackId: string, bpm: number): void {
    if (!this.ctx || !this.rigInput) return;
    const stepMs = (60 / bpm / 4) * 1000;
    this.synthStep = 0;
    const targetInput = this.rigInput;

    const triggerStep = () => {
      if (!this.ctx || !this.mixer.isPlaying) return;
      if (this.mixer.autoNextTrack !== false && this.synthStep >= 64) {
        this.handleTrackFinished();
        return;
      }
      const step = this.synthStep % 16;
      const cycle = Math.floor(this.synthStep / 16);
      this.synthStep++;
      this.triggerSynthStepInto(targetInput, trackId, step, cycle);
    };

    triggerStep();
    this.synthTimer = window.setInterval(triggerStep, stepMs);
  }

  private triggerSynthStepInto(targetInput: GainNode, trackId: string, step: number, cycle: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (trackId === 'sub_check_sweep') {
      if (step % 4 === 0) {
        this.synthKickInto(targetInput, now, 0.95, 42);
      }
      if (step === 0 || step === 8) {
        const freqs = [38, 48, 56, 44];
        const f = freqs[cycle % freqs.length];
        this.synthSubToneInto(targetInput, now, f, 0.55, 0.6);
      }
      if (step % 2 === 1) {
        this.synthHiHatInto(targetInput, now, 0.14);
      }
    } else if (trackId === 'rot_hae_bass') {
      if (step % 4 === 0) {
        this.synthKickInto(targetInput, now, 1.0, 50);
      }
      if (step % 4 === 2) {
        this.synthSubToneInto(targetInput, now, step === 10 ? 55 : 46, 0.22, 0.55);
        this.synthHiHatInto(targetInput, now, 0.22);
      }
      if (step === 4 || step === 12) {
        this.synthSnareInto(targetInput, now, 0.45);
      }
      const melodyNotes = [293.66, 0, 329.63, 392.0, 440.0, 0, 392.0, 329.63, 293.66, 0, 261.63, 293.66, 392.0, 0, 329.63, 0];
      const note = melodyNotes[step];
      if (note > 0) {
        this.synthLeadInto(targetInput, now, note, 0.14, 'sawtooth', 0.18);
      }
    } else {
      if (step % 4 === 0) {
        this.synthKickInto(targetInput, now, 0.9, 52);
      }
      if (step === 4 || step === 12) {
        this.synthSnareInto(targetInput, now, 0.38);
      }
      if (step % 2 === 0) {
        this.synthHiHatInto(targetInput, now, 0.16);
      }
      const isanScale = [329.63, 392.0, 440.0, 493.88, 587.33, 493.88, 440.0, 392.0, 329.63, 293.66, 329.63, 392.0, 587.33, 493.88, 440.0, 392.0];
      const freq = isanScale[step];
      this.synthLeadInto(targetInput, now, freq, 0.11, 'square', 0.13);
      if (step % 4 === 2) {
        this.synthSubToneInto(targetInput, now, step < 8 ? 55 : 49, 0.2, 0.48);
      }
    }
  }

  private synthKickInto(target: GainNode, time: number, amp: number, endFreq: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.085);
    gain.gain.setValueAtTime(amp, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.34);
    osc.connect(gain);
    gain.connect(target);
    osc.start(time);
    osc.stop(time + 0.36);
  }

  private synthSubToneInto(target: GainNode, time: number, freq: number, dur: number, amp: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(target);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private synthSnareInto(target: GainNode, time: number, amp: number): void {
    if (!this.ctx) return;
    const bufLen = Math.floor(this.ctx.sampleRate * 0.12);
    const buffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.3));
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1100;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(amp, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(target);
    noise.start(time);
  }

  private synthHiHatInto(target: GainNode, time: number, amp: number): void {
    if (!this.ctx) return;
    const bufLen = Math.floor(this.ctx.sampleRate * 0.045);
    const buffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.25));
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(amp, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(target);
    noise.start(time);
  }

  private synthLeadInto(target: GainNode, time: number, freq: number, dur: number, type: OscillatorType, amp: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, time);
    gain.gain.setValueAtTime(amp, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(target);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private getCurrentEqMultipliers() {
    const bandFlags = this.getAmpBandEnableFlags(this.powerAmpConfig, this.mixer);
    return computeEqBandMeterMultipliers({
      masterVolume: this.mixer.masterVolume,
      bassGain: this.mixer.bassGain,
      midGain: this.mixer.midGain,
      trebleGain: this.mixer.trebleGain,
      subBoost: this.mixer.subBoost,
      customBassBoostUnlocked: this.mixer.customBassBoostUnlocked,
      customBassBoostLevel: this.mixer.customBassBoostLevel,
      subCrossoverHz: this.mixer.subCrossoverHz,
      highCrossoverHz: this.mixer.highCrossoverHz,
      lowActive: bandFlags.lowActive,
      midActive: bandFlags.midActive,
      hornActive: bandFlags.hornActive,
      highActive: bandFlags.highActive,
    });
  }

  private sampleRawMeter(): RawMeterSample | null {
    if (!this.mixer.isPlaying || !this.hasPlacedSpeakers) {
      this.kickState = createKickDetectorState();
      this.lastMeterMs = 0;
      this.lastRawSample = null;
      this.lastRawSampleMs = 0;
      this.engineTickRawLatch = null;
      this.prevFreqBins.fill(0);
      return null;
    }

    const track = MUSIC_TRACKS.find((t) => t.id === this.mixer.trackId);
    const isFileTrack = track?.type === 'file' || this.mixer.trackId === 'custom';
    const audioPlaying = Boolean(
      this.rigAudio && !this.rigAudio.paused && this.rigAudio.readyState >= 2 && this.rigAudio.currentTime > 0.06,
    );

    // Never jump VU lights prematurely while an MP3/audio file is still buffering or hasn't started playing
    if (isFileTrack && !audioPlaying) {
      this.kickState = createKickDetectorState();
      this.lastMeterMs = 0;
      this.lastRawSample = null;
      this.lastRawSampleMs = 0;
      this.engineTickRawLatch = null;
      this.prevFreqBins.fill(0);
      return null;
    }

    const nowMs = performance.now();
    // Reuse raw FFT & kick state within a 14ms window so 60Hz HUD calls never steal flux/beats from GameEngine
    if (this.lastRawSample && this.lastRawSampleMs > 0 && nowMs - this.lastRawSampleMs < 14) {
      return this.lastRawSample;
    }

    let rawSub = 0;
    let rawKick = 0;
    let rawMid = 0;
    let rawHigh = 0;
    let rawDrumSnap = 0;
    let vocalBandEnergy = 0;
    let rawMusic = 0;
    let rawVocal = 0;
    let rawShaker = 0;
    let rawPeak = 0;

    const eqMult = this.getCurrentEqMultipliers();

    const hasRunningAnalyser = Boolean(
      this.analyser &&
        this.bassAnalyser &&
        this.ctx?.state === 'running' &&
        (!isFileTrack || this.rigMediaSource),
    );

    if (this.analyser && this.bassAnalyser && this.ctx?.state === 'running') {
      this.analyser.getByteFrequencyData(this.freqBins);
      this.bassAnalyser.getByteFrequencyData(this.bassFreqBins);
      const len = this.freqBins.length;
      const bassLen = this.bassFreqBins.length;
      const nyquist = (this.ctx?.sampleRate ?? 48000) / 2;
      const hzPerBin = nyquist / Math.max(1, len);
      const bassHzPerBin = nyquist / Math.max(1, bassLen);

      // Strictly kick & sub bands sampled AFTER the -24 dB/oct 70 Hz cascaded lowpass filter (zero vocal bleed)
      const kickStart = Math.max(1, Math.floor(28 / bassHzPerBin));
      const kickEnd = Math.min(bassLen - 1, Math.max(kickStart + 1, Math.ceil(74 / bassHzPerBin)));
      const subEnd = Math.min(bassLen - 1, Math.max(kickEnd, Math.ceil(82 / bassHzPerBin)));
      const midStart = Math.max(2, Math.ceil(200 / hzPerBin));
      const midEnd = Math.min(len - 1, Math.max(midStart + 2, Math.ceil(2400 / hzPerBin)));
      const highEnd = Math.min(len - 1, Math.max(midEnd + 4, Math.ceil(12000 / hzPerBin)));

      let kickSum = 0;
      let kickMax = 0;
      for (let i = kickStart; i <= kickEnd; i++) {
        const raw = this.bassFreqBins[i] / 255;
        const v = raw < 0.045 ? 0 : raw;
        kickSum += v;
        if (v > kickMax) kickMax = v;
      }
      const kickAvg = kickSum / Math.max(1, kickEnd - kickStart + 1);

      let subSum = 0;
      let subMax = 0;
      for (let i = 0; i <= subEnd; i++) {
        const raw = this.bassFreqBins[i] / 255;
        const v = raw < 0.045 ? 0 : raw;
        subSum += v;
        if (v > subMax) subMax = v;
      }
      const subAvg = subSum / Math.max(1, subEnd + 1);
      rawSub = Math.min(1, subMax * 0.58 + subAvg * 0.42);
      rawKick = Math.min(1, kickMax * 0.66 + kickAvg * 0.34);

      let midSum = 0;
      let midMax = 0;
      for (let i = midStart; i <= midEnd; i++) {
        const raw = this.freqBins[i] / 255;
        const v = raw < 0.045 ? 0 : raw;
        midSum += v;
        if (v > midMax) midMax = v;
      }
      const midAvg = midSum / Math.max(1, midEnd - midStart + 1);
      rawMid = Math.min(1, (midMax * 0.42 + midAvg * 0.58) * 1.15);

      let highSum = 0;
      let highMax = 0;
      for (let i = midEnd + 1; i <= highEnd; i++) {
        const raw = this.freqBins[i] / 255;
        const v = raw < 0.045 ? 0 : raw;
        highSum += v;
        if (v > highMax) highMax = v;
      }
      const highAvg = highSum / Math.max(1, highEnd - midEnd);
      rawHigh = Math.min(1, (highMax * 0.38 + highAvg * 0.62) * 1.22);

      const flux = computePercussiveDrumFlux(this.freqBins, this.prevFreqBins, hzPerBin);
      const pmBands = computePm2009SpectralBands(this.freqBins, this.prevFreqBins, hzPerBin);
      this.prevFreqBins.set(this.freqBins);
      rawDrumSnap = Math.min(1, flux.drumSnapEnergy);
      vocalBandEnergy = flux.vocalBandEnergy;
      rawMusic = Math.min(1, pmBands.musicEnergy * 1.15);
      rawVocal = Math.min(1, pmBands.vocalEnergy * 1.18);
      rawShaker = Math.min(1, pmBands.shakerEnergy * 1.24);

      // Suppress faint vocal chest bleed into <82 Hz when strong vocals play with no real sub or drum hit
      if (rawSub < 0.16 && vocalBandEnergy > rawSub * 2.6 && rawDrumSnap < 0.14) {
        rawSub = 0;
        rawKick = 0;
      }

      rawPeak = Math.max(rawSub, rawMid, rawHigh, rawKick, rawDrumSnap);
    }

    const dtSec = this.lastMeterMs > 0 ? Math.min(0.1, Math.max(0.004, (nowMs - this.lastMeterMs) / 1000)) : 0.016;
    this.lastMeterMs = nowMs;

    const bpm = track?.bpm ?? 132;
    const beatSec = 60 / Math.max(60, Math.min(180, bpm));
    const fallbackDecision = shouldSynthesizeFallbackBeat({
      hasRunningAnalyser,
      audioPlaying,
      isFileTrack,
      peak: rawPeak,
      kickEnergy: rawKick,
      msSinceLastHit: nowMs - this.kickState.lastHitMs,
      beatSec,
    });
    if (fallbackDecision.fullFallback) {
      const clockSec = audioPlaying && this.rigAudio ? this.rigAudio.currentTime : nowMs / 1000;
      const phase = (clockSec % beatSec) / beatSec;
      const pulse = Math.exp(-phase * 8.5);
      const halfPhase = (clockSec % (beatSec * 0.5)) / (beatSec * 0.5);
      const offbeatAccent = Math.exp(-halfPhase * 7.5);
      const bpmKick = Math.min(1, 0.06 + pulse * 0.88);
      const bpmSub = Math.min(1, 0.08 + pulse * 0.78 + offbeatAccent * 0.16);
      rawKick = Math.max(rawKick, bpmKick);
      rawSub = Math.max(rawSub, bpmSub);
      rawMid = Math.max(rawMid, Math.min(1, 0.1 + offbeatAccent * 0.52));
      rawHigh = Math.max(rawHigh, Math.min(1, 0.08 + Math.abs(Math.sin(clockSec * Math.PI * (bpm / 60))) * 0.48));
      const quarterPhase = (clockSec % (beatSec * 0.25)) / (beatSec * 0.25);
      const shakerPulse = Math.exp(-quarterPhase * 6.5);
      const vocalSwell =
        0.3 + 0.52 * (0.5 + 0.5 * Math.sin(clockSec * 2.4)) * (0.65 + 0.35 * Math.sin(clockSec * 7.1));
      rawMusic = Math.max(rawMusic, Math.min(1, 0.14 + offbeatAccent * 0.68));
      rawVocal = Math.max(rawVocal, Math.min(1, vocalSwell));
      rawShaker = Math.max(rawShaker, Math.min(1, 0.08 + shakerPulse * 0.78));
      rawDrumSnap = Math.max(rawDrumSnap, pulse > 0.68 ? 0.62 : 0);
      rawPeak = Math.max(rawSub, rawMid, rawHigh, rawKick, rawDrumSnap);
    }

    const sub = Math.min(1, rawSub * eqMult.subMult);
    const kickEnergy = Math.min(1, rawKick * eqMult.kickMult);
    const drumSnapEnergy = Math.min(1, rawDrumSnap * eqMult.drumSnapMult);

    const k = stepKickDetector(this.kickState, kickEnergy, nowMs, dtSec, sub, drumSnapEnergy);
    this.kickState = k.state;

    const sample: RawMeterSample = {
      rawSub,
      rawKick,
      rawMid,
      rawHigh,
      rawDrumSnap,
      rawMusic,
      rawVocal,
      rawShaker,
      vocalBandEnergy,
      kick: k.kick,
      kickHit: k.kickHit,
      sustainedSub: k.sustainedSub,
      drum: k.drum,
      drumHit: k.drumHit,
      drumCadence: k.drumCadence,
      drumHitCount: k.drumHitCount,
      fullFallback: fallbackDecision.fullFallback,
      hasRunningAnalyser,
    };

    this.lastRawSample = sample;
    this.lastRawSampleMs = nowMs;
    this.engineTickRawLatch = mergeRawMeterSample(this.engineTickRawLatch, sample);
    return sample;
  }

  private emptyMeterSnapshot(): AudioMeterSnapshot {
    return {
      sub: 0,
      mid: 0,
      high: 0,
      peak: 0,
      kick: 0,
      kickHit: false,
      sustainedSub: 0,
      drum: 0,
      drumHit: false,
      drumCadence: 'idle',
      drumHitCount: 0,
      vocalOnly: false,
      music: 0,
      vocal: 0,
      shaker: 0,
    };
  }

  public getMeterSnapshot(): AudioMeterSnapshot {
    const sample = this.sampleRawMeter();
    if (!sample) return this.emptyMeterSnapshot();
    return resolveMeterFromRawSample(sample, this.getCurrentEqMultipliers());
  }

  /**
   * Peak-latched meter snapshot consumed once per 3D render frame by GameEngine.
   * Ensures every beat hit observed between render ticks drives 3D Amp VU LEDs and UGY25KS exhaust smoke
   * without frame-aliasing gaps, while still applying live Bass/Mid/Treble EQ mutes instantly.
   */
  public getEngineMeterSnapshot(): AudioMeterSnapshot {
    const current = this.sampleRawMeter();
    const latched = this.engineTickRawLatch ?? current;
    this.engineTickRawLatch = null;
    if (!latched) return this.emptyMeterSnapshot();
    return resolveMeterFromRawSample(latched, this.getCurrentEqMultipliers());
  }

  // === Remote Multiplayer Friend Rig Audio + Bass/Mid/Treble EQ Sync ===

  public syncRemoteRigMixers(rigs: RemoteRigAudioState[]): void {
    const nextMap = new Map<string, RemoteRigAudioState>();
    for (const r of rigs) {
      if (r && r.playerId) nextMap.set(r.playerId, r);
    }
    this.remoteMixers = nextMap;

    // Remove stale channels
    for (const id of Array.from(this.remoteChannels.keys())) {
      if (!nextMap.has(id)) {
        this.disposeRemoteChannel(id);
      }
    }

    if (!this.ctx) return;
    for (const rig of nextMap.values()) {
      this.applyRemoteRigChannelState(rig);
    }
  }

  public updateRemoteSpatialAudio(
    snapshots: Record<string, { dir: DirectionalAudioSnapshot; amp: RigPowerAmplification }>,
  ): void {
    this.remoteSpatialMap.clear();
    for (const [playerId, entry] of Object.entries(snapshots)) {
      this.remoteSpatialMap.set(playerId, entry);
      const ch = this.remoteChannels.get(playerId);
      if (!ch || !this.ctx) continue;
      ch.spatialGain = entry.dir.hasSpeakers ? entry.dir.gain : 0;
      ch.lowpassHz = entry.dir.lowpassHz;
      const remoteCustomLvl = ch.mixer.customBassBoostUnlocked ? (ch.mixer.customBassBoostLevel ?? 0) : 0;
      const stage = computeCleanRigGainStage({
        loudnessGain: entry.amp.loudnessGain || 1.0,
        ampBassDb: entry.amp.bassShelfBoostDb || 0,
        bassGain: ch.mixer.bassGain,
        subBoost: ch.mixer.subBoost,
        customBassBoostLevel: remoteCustomLvl,
        midGain: ch.mixer.midGain,
        trebleGain: ch.mixer.trebleGain,
      });
      ch.ampDrive = stage.driveGain;
      ch.ampBassDb = stage.ampBassDb;

      const t = this.ctx.currentTime;
      const targetVol =
        entry.dir.hasSpeakers && ch.mixer.isPlaying && !this.inWarehouseQuietZone
          ? this.audioSettings.rigVolume * ch.mixer.masterVolume * ch.spatialGain
          : 0;
      ch.channelGain.gain.setTargetAtTime(targetVol, t, 0.07);
      ch.directionalFilter.frequency.setTargetAtTime(ch.lowpassHz, t, 0.07);
      ch.ampDriveGain.gain.setTargetAtTime(ch.ampDrive, t, 0.06);
      ch.ampBassShelf.gain.setTargetAtTime(ch.ampBassDb, t, 0.06);
    }
  }

  public getRemoteMeterSnapshot(playerId: string): AudioMeterSnapshot {
    const ch = this.remoteChannels.get(playerId);
    const rig = this.remoteMixers.get(playerId);
    if (!ch || !rig?.mixer.isPlaying) {
      return {
        sub: 0,
        mid: 0,
        high: 0,
        peak: 0,
        kick: 0,
        kickHit: false,
        sustainedSub: 0,
        drum: 0,
        drumHit: false,
        drumCadence: 'idle',
        drumHitCount: 0,
        vocalOnly: false,
      };
    }
    return this.computeAnalyserMeter(
      ch.analyser,
      ch.freqBins,
      ch.prevFreqBins,
      ch.bassAnalyser,
      ch.bassFreqBins,
      ch.kickState,
      ch.lastMeterMs,
      ch.mixer,
      (nextState, nowMs) => {
        ch.kickState = nextState;
        ch.lastMeterMs = nowMs;
      },
    );
  }

  private computeAnalyserMeter(
    analyser: AnalyserNode,
    freqBins: Uint8Array<ArrayBuffer>,
    prevFreqBins: Uint8Array<ArrayBuffer>,
    bassAnalyser: AnalyserNode,
    bassFreqBins: Uint8Array<ArrayBuffer>,
    prevKickState: KickDetectorState,
    prevMeterMs: number,
    mixer: MixerState,
    commitState: (state: KickDetectorState, nowMs: number) => void,
  ): AudioMeterSnapshot {
    analyser.getByteFrequencyData(freqBins);
    bassAnalyser.getByteFrequencyData(bassFreqBins);
    const len = freqBins.length;
    const bassLen = bassFreqBins.length;
    const nyquist = (this.ctx?.sampleRate ?? 48000) / 2;
    const hzPerBin = nyquist / Math.max(1, len);
    const bassHzPerBin = nyquist / Math.max(1, bassLen);

    const kickStart = Math.max(1, Math.floor(28 / bassHzPerBin));
    const kickEnd = Math.min(bassLen - 1, Math.max(kickStart + 1, Math.ceil(74 / bassHzPerBin)));
    const subEnd = Math.min(bassLen - 1, Math.max(kickEnd, Math.ceil(82 / bassHzPerBin)));
    const midStart = Math.max(2, Math.ceil(200 / hzPerBin));
    const midEnd = Math.min(len - 1, Math.max(midStart + 2, Math.ceil(2400 / hzPerBin)));
    const highEnd = Math.min(len - 1, Math.max(midEnd + 4, Math.ceil(12000 / hzPerBin)));

    let kickSum = 0;
    let kickMax = 0;
    for (let i = kickStart; i <= kickEnd; i++) {
      const raw = bassFreqBins[i] / 255;
      const v = raw < 0.045 ? 0 : raw;
      kickSum += v;
      if (v > kickMax) kickMax = v;
    }
    const kickAvg = kickSum / Math.max(1, kickEnd - kickStart + 1);
    let rawKick = Math.min(1, kickMax * 0.66 + kickAvg * 0.34);

    let subSum = 0;
    let subMax = 0;
    for (let i = 0; i <= subEnd; i++) {
      const raw = bassFreqBins[i] / 255;
      const v = raw < 0.045 ? 0 : raw;
      subSum += v;
      if (v > subMax) subMax = v;
    }
    let rawSub = Math.min(1, subMax * 0.58 + (subSum / Math.max(1, subEnd + 1)) * 0.42);

    let midSum = 0;
    let midMax = 0;
    for (let i = midStart; i <= midEnd; i++) {
      const raw = freqBins[i] / 255;
      const v = raw < 0.045 ? 0 : raw;
      midSum += v;
      if (v > midMax) midMax = v;
    }
    const rawMid = Math.min(1, (midMax * 0.42 + (midSum / Math.max(1, midEnd - midStart + 1)) * 0.58) * 1.15);

    let highSum = 0;
    let highMax = 0;
    for (let i = midEnd + 1; i <= highEnd; i++) {
      const raw = freqBins[i] / 255;
      const v = raw < 0.045 ? 0 : raw;
      highSum += v;
      if (v > highMax) highMax = v;
    }
    const rawHigh = Math.min(1, (highMax * 0.38 + (highSum / Math.max(1, highEnd - midEnd)) * 0.62) * 1.22);

    const flux = computePercussiveDrumFlux(freqBins, prevFreqBins, hzPerBin);
    const pmBands = computePm2009SpectralBands(freqBins, prevFreqBins, hzPerBin);
    prevFreqBins.set(freqBins);
    if (rawSub < 0.16 && flux.vocalBandEnergy > rawSub * 2.6 && flux.drumSnapEnergy < 0.14) {
      rawSub = 0;
      rawKick = 0;
    }

    const eqMult = computeEqBandMeterMultipliers({
      masterVolume: mixer.masterVolume,
      bassGain: mixer.bassGain,
      midGain: mixer.midGain,
      trebleGain: mixer.trebleGain,
      subBoost: mixer.subBoost,
      customBassBoostUnlocked: mixer.customBassBoostUnlocked,
      customBassBoostLevel: mixer.customBassBoostLevel,
      subCrossoverHz: mixer.subCrossoverHz,
      highCrossoverHz: mixer.highCrossoverHz,
    });

    const sub = Math.min(1, rawSub * eqMult.subMult);
    const kickEnergy = Math.min(1, rawKick * eqMult.kickMult);
    const mid = Math.min(1, rawMid * eqMult.midMult);
    const high = Math.min(1, rawHigh * eqMult.highMult);
    const drumSnapEnergy = Math.min(1, flux.drumSnapEnergy * eqMult.drumSnapMult);
    const musicEnergy = Math.min(1, pmBands.musicEnergy * 1.15 * eqMult.musicMult);
    const vocalEnergy = Math.min(1, pmBands.vocalEnergy * 1.18 * eqMult.vocalMult);
    const shakerEnergy = Math.min(1, pmBands.shakerEnergy * 1.24 * eqMult.shakerMult);
    const peak = Math.max(sub, mid, high, kickEnergy, drumSnapEnergy);

    const nowMs = performance.now();
    const dtSec = prevMeterMs > 0 ? Math.min(0.1, Math.max(0.004, (nowMs - prevMeterMs) / 1000)) : 0.016;
    const k = stepKickDetector(prevKickState, kickEnergy, nowMs, dtSec, sub, drumSnapEnergy);
    commitState(k.state, nowMs);

    const rawNoMusicOrDrums =
      rawSub < 0.055 &&
      rawKick < 0.06 &&
      flux.drumSnapEnergy < 0.07 &&
      k.drum < 0.06 &&
      !k.drumHit;
    if (rawNoMusicOrDrums) {
      const hasVocals = rawMid >= 0.06 || rawHigh >= 0.06 || flux.vocalBandEnergy >= 0.06 || pmBands.vocalEnergy >= 0.06;
      return {
        sub: 0,
        mid: 0,
        high: 0,
        peak: 0,
        kick: 0,
        kickHit: false,
        sustainedSub: 0,
        drum: 0,
        drumHit: false,
        drumCadence: k.drumCadence,
        drumHitCount: k.drumHitCount,
        vocalOnly: hasVocals,
        music: musicEnergy,
        vocal: vocalEnergy,
        shaker: shakerEnergy,
      };
    }

    return {
      sub,
      mid,
      high,
      peak,
      kick: k.kick,
      kickHit: k.kickHit,
      sustainedSub: k.sustainedSub,
      drum: k.drum,
      drumHit: k.drumHit,
      drumCadence: k.drumCadence,
      drumHitCount: k.drumHitCount,
      vocalOnly: false,
      music: musicEnergy,
      vocal: vocalEnergy,
      shaker: shakerEnergy,
    };
  }

  private rebuildPendingRemoteChannels(): void {
    if (!this.ctx) return;
    for (const rig of this.remoteMixers.values()) {
      this.applyRemoteRigChannelState(rig);
    }
  }

  private createRemoteChannel(playerId: string, initialMixer: MixerState): RemoteRigChannel | null {
    if (!this.ctx || !this.masterGain) return null;
    const inputGain = this.ctx.createGain();
    const preEqTrim = this.ctx.createGain();
    preEqTrim.gain.value = 0.42;
    const subsonicCut = this.ctx.createBiquadFilter();
    subsonicCut.type = 'highpass';
    subsonicCut.frequency.value = AUDIO_DSP_VOICING_PROFILE.subsonicCutHz;
    subsonicCut.Q.value = 0.72;

    const ampDriveGain = this.ctx.createGain();
    ampDriveGain.gain.value = 0.9;
    const ampBassShelf = this.ctx.createBiquadFilter();
    ampBassShelf.type = 'lowshelf';
    ampBassShelf.frequency.value = 85;

    const bassShelf = this.ctx.createBiquadFilter();
    bassShelf.type = 'lowshelf';
    const midPeak = this.ctx.createBiquadFilter();
    midPeak.type = 'peaking';
    midPeak.Q.value = 1.0;
    const trebleShelf = this.ctx.createBiquadFilter();
    trebleShelf.type = 'highshelf';

    inputGain.connect(preEqTrim);
    preEqTrim.connect(subsonicCut);
    subsonicCut.connect(ampDriveGain);
    ampDriveGain.connect(ampBassShelf);
    ampBassShelf.connect(bassShelf);
    bassShelf.connect(midPeak);
    midPeak.connect(trebleShelf);

    const subFilter = this.ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.Q.value = AUDIO_DSP_VOICING_PROFILE.subFilterQ;
    const subGainNode = this.ctx.createGain();

    const midLowCut = this.ctx.createBiquadFilter();
    midLowCut.type = 'highpass';
    const midHighCut = this.ctx.createBiquadFilter();
    midHighCut.type = 'lowpass';
    const midGainNode = this.ctx.createGain();

    const hornLowCut = this.ctx.createBiquadFilter();
    hornLowCut.type = 'highpass';
    hornLowCut.Q.value = 0.707;
    const hornHighCut = this.ctx.createBiquadFilter();
    hornHighCut.type = 'lowpass';
    hornHighCut.Q.value = 0.707;
    const hornGainNode = this.ctx.createGain();

    const highFilter = this.ctx.createBiquadFilter();
    highFilter.type = 'highpass';
    const highGainNode = this.ctx.createGain();

    const sumBus = this.ctx.createGain();
    const analyser = this.ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.18;
    analyser.minDecibels = -62;
    analyser.maxDecibels = -4;
    const freqBins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    const prevFreqBins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

    const drumFilter1 = this.ctx.createBiquadFilter();
    drumFilter1.type = 'lowpass';
    drumFilter1.frequency.value = 70;
    drumFilter1.Q.value = 0.707;

    const drumFilter2 = this.ctx.createBiquadFilter();
    drumFilter2.type = 'lowpass';
    drumFilter2.frequency.value = 70;
    drumFilter2.Q.value = 0.707;

    const bassAnalyser = this.ctx.createAnalyser();
    bassAnalyser.fftSize = 2048;
    bassAnalyser.smoothingTimeConstant = 0.14;
    bassAnalyser.minDecibels = -62;
    bassAnalyser.maxDecibels = -4;
    const bassFreqBins = new Uint8Array(new ArrayBuffer(bassAnalyser.frequencyBinCount));

    const warmSubShelf = this.ctx.createBiquadFilter();
    warmSubShelf.type = 'lowshelf';
    warmSubShelf.frequency.value = AUDIO_DSP_VOICING_PROFILE.warmSubShelfHz;
    warmSubShelf.gain.value = AUDIO_DSP_VOICING_PROFILE.warmSubShelfDb;

    const tightBassPunch = this.ctx.createBiquadFilter();
    tightBassPunch.type = 'peaking';
    tightBassPunch.frequency.value = AUDIO_DSP_VOICING_PROFILE.tightBassPunchHz;
    tightBassPunch.Q.value = AUDIO_DSP_VOICING_PROFILE.tightBassPunchQ;
    tightBassPunch.gain.value = AUDIO_DSP_VOICING_PROFILE.tightBassPunchDb;

    const boxyMudDip = this.ctx.createBiquadFilter();
    boxyMudDip.type = 'peaking';
    boxyMudDip.frequency.value = AUDIO_DSP_VOICING_PROFILE.boxyMudDipHz;
    boxyMudDip.Q.value = AUDIO_DSP_VOICING_PROFILE.boxyMudDipQ;
    boxyMudDip.gain.value = AUDIO_DSP_VOICING_PROFILE.boxyMudDipDb;

    const clarityPresencePeak = this.ctx.createBiquadFilter();
    clarityPresencePeak.type = 'peaking';
    clarityPresencePeak.frequency.value = AUDIO_DSP_VOICING_PROFILE.clarityPresenceHz;
    clarityPresencePeak.Q.value = AUDIO_DSP_VOICING_PROFILE.clarityPresenceQ;
    clarityPresencePeak.gain.value = AUDIO_DSP_VOICING_PROFILE.clarityPresenceDb;

    const airShimmerShelf = this.ctx.createBiquadFilter();
    airShimmerShelf.type = 'highshelf';
    airShimmerShelf.frequency.value = AUDIO_DSP_VOICING_PROFILE.airShimmerShelfHz;
    airShimmerShelf.gain.value = AUDIO_DSP_VOICING_PROFILE.airShimmerShelfDb;

    const antiChirpShelf = this.ctx.createBiquadFilter();
    antiChirpShelf.type = 'highshelf';
    antiChirpShelf.frequency.value = AUDIO_DSP_VOICING_PROFILE.antiChirpShelfHz;
    antiChirpShelf.gain.value = AUDIO_DSP_VOICING_PROFILE.antiChirpShelfDb;

    const upperRollOff = this.ctx.createBiquadFilter();
    upperRollOff.type = 'lowpass';
    upperRollOff.frequency.value = AUDIO_DSP_VOICING_PROFILE.upperRollOffHz;
    upperRollOff.Q.value = AUDIO_DSP_VOICING_PROFILE.upperRollOffQ;

    const leveler = this.ctx.createDynamicsCompressor();
    leveler.threshold.value = AUDIO_DSP_VOICING_PROFILE.levelerThresholdDb;
    leveler.knee.value = AUDIO_DSP_VOICING_PROFILE.levelerKneeDb;
    leveler.ratio.value = AUDIO_DSP_VOICING_PROFILE.levelerRatio;
    leveler.attack.value = AUDIO_DSP_VOICING_PROFILE.levelerAttackSec;
    leveler.release.value = AUDIO_DSP_VOICING_PROFILE.levelerReleaseSec;

    const softCeiling = createSoftCeilingWaveShaper(this.ctx);

    const limiter = this.ctx.createDynamicsCompressor();
    limiter.threshold.value = -1.2;
    limiter.knee.value = 0.8;
    limiter.ratio.value = 18;
    limiter.attack.value = 0.0015;
    limiter.release.value = 0.055;

    const directionalFilter = this.ctx.createBiquadFilter();
    directionalFilter.type = 'lowpass';
    directionalFilter.frequency.value = 18000;
    directionalFilter.Q.value = 0.65;

    const channelGain = this.ctx.createGain();
    channelGain.gain.value = 0;

    // Parallel pre-EQ analyser taps for remote speakers + strict 95 Hz drum/bass LED isolator
    inputGain.connect(analyser);
    inputGain.connect(drumFilter1);
    drumFilter1.connect(drumFilter2);
    drumFilter2.connect(bassAnalyser);

    trebleShelf.connect(subFilter);
    subFilter.connect(subGainNode);
    subGainNode.connect(sumBus);

    trebleShelf.connect(midLowCut);
    midLowCut.connect(midHighCut);
    midHighCut.connect(midGainNode);
    midGainNode.connect(sumBus);

    trebleShelf.connect(hornLowCut);
    hornLowCut.connect(hornHighCut);
    hornHighCut.connect(hornGainNode);
    hornGainNode.connect(sumBus);

    trebleShelf.connect(highFilter);
    highFilter.connect(highGainNode);
    highGainNode.connect(sumBus);

    sumBus.connect(warmSubShelf);
    warmSubShelf.connect(tightBassPunch);
    tightBassPunch.connect(boxyMudDip);
    boxyMudDip.connect(clarityPresencePeak);
    clarityPresencePeak.connect(airShimmerShelf);
    airShimmerShelf.connect(antiChirpShelf);
    antiChirpShelf.connect(upperRollOff);
    upperRollOff.connect(leveler);
    leveler.connect(softCeiling);
    softCeiling.connect(limiter);
    limiter.connect(directionalFilter);
    directionalFilter.connect(channelGain);
    channelGain.connect(this.masterGain);

    const ch: RemoteRigChannel = {
      playerId,
      inputGain,
      ampDriveGain,
      ampBassShelf,
      bassShelf,
      midPeak,
      trebleShelf,
      subFilter,
      subGainNode,
      midLowCut,
      midHighCut,
      midGainNode,
      hornLowCut,
      hornHighCut,
      hornGainNode,
      highFilter,
      highGainNode,
      drumFilter1,
      drumFilter2,
      bassAnalyser,
      bassFreqBins,
      analyser,
      freqBins,
      prevFreqBins,
      limiter,
      directionalFilter,
      channelGain,
      audioEl: null,
      mediaSrc: null,
      synthTimer: null,
      synthStep: 0,
      mixer: { ...initialMixer, isPlaying: false },
      spatialGain: 0,
      lowpassHz: 18000,
      ampDrive: 1.0,
      ampBassDb: 0,
      kickState: createKickDetectorState(),
      lastMeterMs: 0,
    };
    this.remoteChannels.set(playerId, ch);
    return ch;
  }

  private applyRemoteRigChannelState(rig: RemoteRigAudioState): void {
    if (!this.ctx) return;
    let ch = this.remoteChannels.get(rig.playerId);
    if (!ch) {
      ch = this.createRemoteChannel(rig.playerId, rig.mixer) ?? undefined;
      if (!ch) return;
    }

    const prevPlaying = ch.mixer.isPlaying;
    const prevTrack = ch.mixer.trackId;
    ch.mixer = { ...rig.mixer };

    // Apply friend's exact Bass / Mid / Treble / Crossover / SubBoost EQ settings safely
    const t = this.ctx.currentTime;
    const spatial = this.remoteSpatialMap.get(rig.playerId);
    const bandFlags = this.getAmpBandEnableFlags(spatial?.amp, ch.mixer);
    const remoteCustomLvl = ch.mixer.customBassBoostUnlocked ? (ch.mixer.customBassBoostLevel ?? 0) : 0;
    const stage = computeCleanRigGainStage({
      loudnessGain: spatial?.amp.loudnessGain || 1.0,
      ampBassDb: spatial?.amp.bassShelfBoostDb || 0,
      bassGain: ch.mixer.bassGain,
      subBoost: ch.mixer.subBoost,
      customBassBoostLevel: remoteCustomLvl,
      midGain: ch.mixer.midGain,
      trebleGain: ch.mixer.trebleGain,
      lowActive: bandFlags.lowActive,
      midActive: bandFlags.midActive,
      hornActive: bandFlags.hornActive,
      highActive: bandFlags.highActive,
    });
    ch.bassShelf.frequency.setTargetAtTime(ch.mixer.subCrossoverHz, t, 0.03);
    ch.bassShelf.gain.setTargetAtTime(stage.bassShelfDb, t, 0.03);
    const midCenter = Math.sqrt(ch.mixer.subCrossoverHz * ch.mixer.highCrossoverHz);
    ch.midPeak.frequency.setTargetAtTime(midCenter, t, 0.03);
    ch.midPeak.gain.setTargetAtTime(ch.mixer.midGain * 0.65, t, 0.03);
    ch.trebleShelf.frequency.setTargetAtTime(ch.mixer.highCrossoverHz, t, 0.03);
    ch.trebleShelf.gain.setTargetAtTime(ch.mixer.trebleGain * 0.65, t, 0.03);

    const hornLowerHz = Math.max(
      ch.mixer.subCrossoverHz + 260,
      Math.min(1800, Math.round(ch.mixer.highCrossoverHz * 0.42)),
    );
    ch.subFilter.frequency.setTargetAtTime(ch.mixer.subCrossoverHz, t, 0.03);
    ch.midLowCut.frequency.setTargetAtTime(ch.mixer.subCrossoverHz, t, 0.03);
    ch.midHighCut.frequency.setTargetAtTime(hornLowerHz, t, 0.03);
    ch.hornLowCut.frequency.setTargetAtTime(hornLowerHz, t, 0.03);
    ch.hornHighCut.frequency.setTargetAtTime(ch.mixer.highCrossoverHz, t, 0.03);
    ch.highFilter.frequency.setTargetAtTime(ch.mixer.highCrossoverHz, t, 0.03);
    ch.subGainNode.gain.setTargetAtTime(stage.subBandGain, t, 0.03);
    ch.midGainNode.gain.setTargetAtTime(stage.midBandGain, t, 0.03);
    ch.hornGainNode.gain.setTargetAtTime(stage.hornBandGain, t, 0.03);
    ch.highGainNode.gain.setTargetAtTime(stage.highBandGain, t, 0.03);
    const hasSp = spatial ? spatial.dir.hasSpeakers : ch.spatialGain > 0;
    const spGain = spatial ? spatial.dir.gain : ch.spatialGain;
    ch.channelGain.gain.setTargetAtTime(
      hasSp && ch.mixer.isPlaying && !this.inWarehouseQuietZone
        ? this.audioSettings.rigVolume * ch.mixer.masterVolume * spGain
        : 0,
      t,
      0.05,
    );

    if (prevPlaying !== ch.mixer.isPlaying || prevTrack !== ch.mixer.trackId) {
      this.stopRemoteChannelPlayback(ch);
      if (ch.mixer.isPlaying) {
        this.startRemoteChannelPlayback(ch);
      }
    }
  }

  private startRemoteChannelPlayback(ch: RemoteRigChannel): void {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const track =
      ch.mixer.trackId === 'custom'
        ? { id: 'rot_hae_bass', type: 'synth' as const, bpm: 140 }
        : MUSIC_TRACKS.find((t) => t.id === ch.mixer.trackId) ?? MUSIC_TRACKS[0];

    if (track.type === 'file' && track.url) {
      if (!ch.audioEl) {
        ch.audioEl = new Audio();
        ch.audioEl.loop = true;
        ch.audioEl.crossOrigin = 'anonymous';
        ch.mediaSrc = this.ctx.createMediaElementSource(ch.audioEl);
        ch.mediaSrc.connect(ch.inputGain);
      }
      const resolvedHref = new URL(track.url, window.location.origin).href;
      if (ch.audioEl.src !== resolvedHref) {
        ch.audioEl.src = track.url;
        ch.audioEl.currentTime = 0;
        ch.audioEl.load();
      }
      ch.audioEl.play().catch(() => {});
    } else {
      const stepMs = (60 / track.bpm / 4) * 1000;
      ch.synthStep = 0;
      const tickRemote = () => {
        if (!this.ctx || !ch.mixer.isPlaying) return;
        const step = ch.synthStep % 16;
        const cycle = Math.floor(ch.synthStep / 16);
        ch.synthStep++;
        this.triggerSynthStepInto(ch.inputGain, track.id, step, cycle);
      };
      tickRemote();
      ch.synthTimer = window.setInterval(tickRemote, stepMs);
    }
  }

  private stopRemoteChannelPlayback(ch: RemoteRigChannel): void {
    if (ch.audioEl && !ch.audioEl.paused) {
      ch.audioEl.pause();
    }
    if (ch.synthTimer !== null) {
      window.clearInterval(ch.synthTimer);
      ch.synthTimer = null;
    }
  }

  private disposeRemoteChannel(playerId: string): void {
    const ch = this.remoteChannels.get(playerId);
    if (!ch) return;
    this.stopRemoteChannelPlayback(ch);
    try {
      ch.mediaSrc?.disconnect();
      ch.channelGain.disconnect();
    } catch {
      // ignore disconnect issues
    }
    if (ch.audioEl) {
      ch.audioEl.src = '';
    }
    this.remoteChannels.delete(playerId);
  }

  private preloadErrorSfx(): void {
    if (this.errorSfxBuffer || this.errorSfxLoadPromise || !this.ctx || typeof fetch === 'undefined') return;
    const activeCtx = this.ctx;
    this.errorSfxLoadPromise = fetch(PLACEMENT_ERROR_SFX_URL)
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((arr) => activeCtx.decodeAudioData(arr))
      .then((decoded) => {
        this.errorSfxBuffer = decoded;
      })
      .catch(() => {
        // Fallback HTMLAudioElement handles error SFX playback
      })
      .finally(() => {
        this.errorSfxLoadPromise = null;
      });
  }

  // Procedural Game SFX
  public playSfx(
    kind:
      | 'place'
      | 'connect'
      | 'delete'
      | 'footstep'
      | 'click'
      | 'money'
      | 'harvest'
      | 'harvest_perfect'
      | 'error'
      | 'shutter'
      | 'phone_open'
      | 'phone_close',
  ): void {
    if (kind === 'error') {
      if (this.audioSettings.muted) return;
      const nowPerf = performance.now();
      if (nowPerf - this.errorSfxLastPlayMs < 120) return;
      this.errorSfxLastPlayMs = nowPerf;
      if (this.ctx && this.masterGain && this.errorSfxBuffer) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        const src = this.ctx.createBufferSource();
        src.buffer = this.errorSfxBuffer;
        const g = this.ctx.createGain();
        g.gain.value = 0.85;
        src.connect(g);
        g.connect(this.masterGain);
        src.start();
        return;
      }
      this.preloadErrorSfx();
      try {
        const el = new Audio(PLACEMENT_ERROR_SFX_URL);
        el.volume = Math.max(0, Math.min(1, this.audioSettings.masterVolume * 0.85));
        el.play().catch(() => {});
      } catch {
        // Ignore audio element errors
      }
      return;
    }
    if (!this.ctx || !this.masterGain || this.audioSettings.muted) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;

    if (kind === 'shutter') {
      const bufLen = Math.floor(this.ctx.sampleRate * 0.055);
      const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp((-i / bufLen) * 5.2);
      }
      for (const offset of [0, 0.058]) {
        const nSrc = this.ctx.createBufferSource();
        nSrc.buffer = noiseBuf;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = offset === 0 ? 3100 : 2400;
        hp.Q.value = 1.4;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(offset === 0 ? 0.28 : 0.22, now + offset);
        ng.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.05);
        nSrc.connect(hp);
        hp.connect(ng);
        ng.connect(this.masterGain);
        nSrc.start(now + offset);
        nSrc.stop(now + offset + 0.055);
      }
      return;
    }

    if (kind === 'phone_open' || kind === 'phone_close') {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      if (kind === 'phone_open') {
        o.frequency.setValueAtTime(580, now);
        o.frequency.exponentialRampToValueAtTime(980, now + 0.09);
      } else {
        o.frequency.setValueAtTime(760, now);
        o.frequency.exponentialRampToValueAtTime(420, now + 0.09);
      }
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(now);
      o.stop(now + 0.11);
      return;
    }

    if (kind === 'harvest' || kind === 'harvest_perfect') {
      // 1) Crisp filtered noise swish simulating curved sickle slicing golden rice stalks
      const bufLen = Math.floor(this.ctx.sampleRate * 0.16);
      const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufLen) * Math.PI);
      }
      const noiseSrc = this.ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, now);
      bp.frequency.exponentialRampToValueAtTime(3400, now + 0.12);
      bp.Q.value = 1.6;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.24, now + 0.025);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      noiseSrc.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
      noiseSrc.start(now);
      noiseSrc.stop(now + 0.17);

      // 2) Rewarding coin chime (extra golden sparkle chord for Perfect cut)
      const notes =
        kind === 'harvest_perfect'
          ? [
              { freq: 880, delay: 0.03, dur: 0.16, peak: 0.18 },
              { freq: 1318.51, delay: 0.085, dur: 0.22, peak: 0.2 },
              { freq: 1760, delay: 0.145, dur: 0.3, peak: 0.18 },
            ]
          : [
              { freq: 783.99, delay: 0.035, dur: 0.15, peak: 0.16 },
              { freq: 1174.66, delay: 0.09, dur: 0.2, peak: 0.16 },
            ];
      for (const n of notes) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const t0 = now + n.delay;
        o.type = 'triangle';
        o.frequency.setValueAtTime(n.freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(n.peak, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + n.dur);
        o.connect(g);
        g.connect(this.masterGain);
        o.start(t0);
        o.stop(t0 + n.dur + 0.02);
      }
      return;
    }

    if (kind === 'money') {
      // Crisp 3-note ascending coin chime (B5 -> E6 -> G#6) with warm harmonic shimmer
      const notes: Array<{ freq: number; delay: number; dur: number; peak: number; type: OscillatorType }> = [
        { freq: 987.77, delay: 0, dur: 0.16, peak: 0.2, type: 'triangle' },
        { freq: 1318.51, delay: 0.065, dur: 0.22, peak: 0.22, type: 'sine' },
        { freq: 1661.22, delay: 0.135, dur: 0.34, peak: 0.2, type: 'sine' },
        { freq: 2637.02, delay: 0.145, dur: 0.24, peak: 0.08, type: 'triangle' },
      ];
      for (const n of notes) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const t0 = now + n.delay;
        o.type = n.type;
        o.frequency.setValueAtTime(n.freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(n.peak, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + n.dur);
        o.connect(g);
        g.connect(this.masterGain);
        o.start(t0);
        o.stop(t0 + n.dur + 0.02);
      }
      return;
    }

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (kind === 'place') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (kind === 'connect') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(780, now + 0.055);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (kind === 'delete') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (kind === 'footstep') {
      const pitch = 85 + Math.random() * 25;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.055);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.07);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.06);
    }
  }

  private ensureVehicleEngineNodes(): void {
    if (!this.ctx || !this.masterGain || this.vehicleEngineGain) return;
    const engineFilter = this.ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 320;
    engineFilter.Q.value = 1.4;

    const engineGain = this.ctx.createGain();
    engineGain.gain.value = 0;

    const idleOsc = this.ctx.createOscillator();
    idleOsc.type = 'sawtooth';
    idleOsc.frequency.value = 38;

    const rumbleOsc = this.ctx.createOscillator();
    rumbleOsc.type = 'triangle';
    rumbleOsc.frequency.value = 76;

    const turboGain = this.ctx.createGain();
    turboGain.gain.value = 0;

    const turboOsc = this.ctx.createOscillator();
    turboOsc.type = 'sine';
    turboOsc.frequency.value = 1450;

    idleOsc.connect(engineFilter);
    rumbleOsc.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(this.masterGain);

    turboOsc.connect(turboGain);
    turboGain.connect(this.masterGain);

    idleOsc.start();
    rumbleOsc.start();
    turboOsc.start();

    this.vehicleEngineFilter = engineFilter;
    this.vehicleEngineGain = engineGain;
    this.vehicleIdleOsc = idleOsc;
    this.vehicleRumbleOsc = rumbleOsc;
    this.vehicleTurboOsc = turboOsc;
    this.vehicleTurboGain = turboGain;
  }

  public triggerEngineStart(): void {
    if (this.audioSettings.muted || this.audioSettings.vehicleMuted) return;
    if (!this.ctx || !this.masterGain) {
      this.unlock();
    }
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.ensureVehicleEngineNodes();

    const now = this.ctx.currentTime;
    // Starter solenoid + 4 crisp diesel cranking pulses ending in engine catch roar
    for (let i = 0; i < 4; i++) {
      const t0 = now + i * 0.24;
      const crankOsc = this.ctx.createOscillator();
      const crankGain = this.ctx.createGain();
      crankOsc.type = 'sawtooth';
      crankOsc.frequency.setValueAtTime(92, t0);
      crankOsc.frequency.exponentialRampToValueAtTime(145, t0 + 0.14);
      crankGain.gain.setValueAtTime(0.001, t0);
      crankGain.gain.linearRampToValueAtTime(0.14, t0 + 0.04);
      crankGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.19);
      crankOsc.connect(crankGain);
      crankGain.connect(this.masterGain);
      crankOsc.start(t0);
      crankOsc.stop(t0 + 0.21);
    }
    // Ignition diesel catch thump at ~0.95s
    const catchOsc = this.ctx.createOscillator();
    const catchGain = this.ctx.createGain();
    catchOsc.type = 'triangle';
    catchOsc.frequency.setValueAtTime(115, now + 0.94);
    catchOsc.frequency.exponentialRampToValueAtTime(44, now + 1.38);
    catchGain.gain.setValueAtTime(0.001, now + 0.94);
    catchGain.gain.linearRampToValueAtTime(0.26, now + 1.02);
    catchGain.gain.exponentialRampToValueAtTime(0.001, now + 1.42);
    catchOsc.connect(catchGain);
    catchGain.connect(this.masterGain);
    catchOsc.start(now + 0.94);
    catchOsc.stop(now + 1.45);
  }

  public updateVehicleEngineAudio(params: {
    active: boolean;
    engineState: 'off' | 'starting' | 'running';
    speed: number;
    throttle: number;
    turboSpool: number;
  }): void {
    if (!this.ctx || !this.masterGain) {
      if (!params.active) return;
      return;
    }
    if (!params.active || params.engineState === 'off' || this.audioSettings.muted || this.audioSettings.vehicleMuted) {
      if (this.vehicleEngineGain && this.vehicleTurboGain) {
        const t = this.ctx.currentTime;
        this.vehicleEngineGain.gain.setTargetAtTime(0, t, 0.08);
        this.vehicleTurboGain.gain.setTargetAtTime(0, t, 0.06);
      }
      return;
    }

    this.ensureVehicleEngineNodes();
    if (
      !this.vehicleEngineGain ||
      !this.vehicleEngineFilter ||
      !this.vehicleIdleOsc ||
      !this.vehicleRumbleOsc ||
      !this.vehicleTurboOsc ||
      !this.vehicleTurboGain
    ) {
      return;
    }

    const t = this.ctx.currentTime;
    const speedNorm = Math.max(0, Math.min(1, params.speed / 28));
    const thr = Math.max(0, Math.min(1, params.throttle));
    const spool = Math.max(0, Math.min(1, params.turboSpool));

    if (params.engineState === 'starting') {
      this.vehicleIdleOsc.frequency.setTargetAtTime(34, t, 0.08);
      this.vehicleRumbleOsc.frequency.setTargetAtTime(68, t, 0.08);
      this.vehicleEngineGain.gain.setTargetAtTime(0.04, t, 0.08);
      this.vehicleTurboGain.gain.setTargetAtTime(0, t, 0.06);
      return;
    }

    const rpmHz = 38 + speedNorm * 46 + thr * 28;
    this.vehicleIdleOsc.frequency.setTargetAtTime(rpmHz, t, 0.06);
    this.vehicleRumbleOsc.frequency.setTargetAtTime(rpmHz * 2.02, t, 0.06);
    this.vehicleEngineFilter.frequency.setTargetAtTime(240 + speedNorm * 480 + thr * 420, t, 0.07);
    this.vehicleEngineGain.gain.setTargetAtTime(0.09 + thr * 0.07 + speedNorm * 0.05, t, 0.08);

    this.vehicleTurboOsc.frequency.setTargetAtTime(1450 + spool * 2650, t, 0.07);
    this.vehicleTurboGain.gain.setTargetAtTime(spool > 0.15 ? spool * 0.032 : 0, t, 0.06);
  }

  public triggerTurboBlowOffFlutter(strength: number): void {
    if (!this.ctx || !this.masterGain || this.audioSettings.muted || this.audioSettings.vehicleMuted) return;
    const nowMs = performance.now();
    if (nowMs - this.vehicleLastBlowOffMs < 450) return;
    this.vehicleLastBlowOffMs = nowMs;

    const power = Math.max(0.25, Math.min(1.0, strength));
    const now = this.ctx.currentTime;
    const dur = 0.56;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const p = i / len;
      // 4 crisp Thai pickup blow-off valve flutter pulses ("วิ้ว-ตุ-ตุ-ตุ")
      const flutterEnv = Math.pow(Math.max(0, Math.sin(p * Math.PI * 5.2)), 1.4) * (1 - p);
      ch[i] = (Math.random() * 2 - 1) * flutterEnv;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3400, now);
    bp.frequency.exponentialRampToValueAtTime(1550, now + dur);
    bp.Q.value = 2.8;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24 * power, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  private ensureSweeperTruckNodes(): void {
    if (!this.ctx || !this.masterGain || this.sweeperEngineGain) return;
    const engineFilter = this.ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 320;
    engineFilter.Q.value = 1.2;

    const engineGain = this.ctx.createGain();
    engineGain.gain.value = 0;

    const idleOsc = this.ctx.createOscillator();
    idleOsc.type = 'sawtooth';
    idleOsc.frequency.value = 42;

    const rumbleOsc = this.ctx.createOscillator();
    rumbleOsc.type = 'triangle';
    rumbleOsc.frequency.value = 84;

    idleOsc.connect(engineFilter);
    rumbleOsc.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(this.masterGain);

    idleOsc.start();
    rumbleOsc.start();

    // Filtered pink-ish bristle brush sweeping noise buffer (1.5s seamless loop)
    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * 1.5);
    const noiseBuf = this.ctx.createBuffer(1, len, sampleRate);
    const ch = noiseBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.08 * w) / 1.08;
      // Subtle 6 Hz bristle sweep modulation
      const pulse = 0.72 + 0.28 * Math.sin((i / sampleRate) * Math.PI * 2 * 6);
      ch[i] = Math.max(-1, Math.min(1, lastOut * 3.1 * pulse));
    }
    const brushSrc = this.ctx.createBufferSource();
    brushSrc.buffer = noiseBuf;
    brushSrc.loop = true;

    const brushFilter = this.ctx.createBiquadFilter();
    brushFilter.type = 'bandpass';
    brushFilter.frequency.value = 1100;
    brushFilter.Q.value = 1.3;

    const brushGain = this.ctx.createGain();
    brushGain.gain.value = 0;

    brushSrc.connect(brushFilter);
    brushFilter.connect(brushGain);
    brushGain.connect(this.masterGain);
    brushSrc.start();

    this.sweeperEngineFilter = engineFilter;
    this.sweeperEngineGain = engineGain;
    this.sweeperIdleOsc = idleOsc;
    this.sweeperRumbleOsc = rumbleOsc;
    this.sweeperBrushSrc = brushSrc;
    this.sweeperBrushFilter = brushFilter;
    this.sweeperBrushGain = brushGain;
  }

  public setSweeperTruckAudio(spatialGain: number, speed: number): void {
    if (!this.ctx || !this.masterGain) return;
    const clampedGain = Math.max(0, Math.min(1, spatialGain));
    if (this.audioSettings.muted || this.audioSettings.vehicleMuted || clampedGain <= 0.005) {
      if (this.sweeperEngineGain && this.sweeperBrushGain) {
        const t = this.ctx.currentTime;
        this.sweeperEngineGain.gain.setTargetAtTime(0, t, 0.12);
        this.sweeperBrushGain.gain.setTargetAtTime(0, t, 0.12);
      }
      return;
    }

    this.ensureSweeperTruckNodes();
    if (
      !this.sweeperEngineGain ||
      !this.sweeperEngineFilter ||
      !this.sweeperIdleOsc ||
      !this.sweeperRumbleOsc ||
      !this.sweeperBrushGain ||
      !this.sweeperBrushFilter
    ) {
      return;
    }

    const t = this.ctx.currentTime;
    const clampedSpeed = Math.max(0, Math.min(24, speed));
    const speedNorm = Math.min(1, clampedSpeed / 15);
    const rpmHz = 42 + clampedSpeed * 2.1;

    this.sweeperIdleOsc.frequency.setTargetAtTime(rpmHz, t, 0.09);
    this.sweeperRumbleOsc.frequency.setTargetAtTime(rpmHz * 2.01, t, 0.09);
    this.sweeperEngineFilter.frequency.setTargetAtTime(280 + speedNorm * 320, t, 0.1);
    this.sweeperEngineGain.gain.setTargetAtTime(clampedGain * 0.095, t, 0.1);

    this.sweeperBrushFilter.frequency.setTargetAtTime(920 + speedNorm * 460, t, 0.1);
    this.sweeperBrushGain.gain.setTargetAtTime(clampedGain * (0.045 + speedNorm * 0.055), t, 0.1);
  }

  public dispose(): void {
    this.stopRigPlayback();
    this.stopTitleBgm();
    this.stopLoadingBgm();
    if (this.loadingAudio) {
      this.loadingAudio.pause();
      this.loadingAudio.src = '';
      this.loadingAudio = null;
    }
    if (this.vehicleIdleOsc) {
      try {
        this.vehicleIdleOsc.stop();
        this.vehicleIdleOsc.disconnect();
      } catch {
        // ignore
      }
      this.vehicleIdleOsc = null;
    }
    if (this.vehicleRumbleOsc) {
      try {
        this.vehicleRumbleOsc.stop();
        this.vehicleRumbleOsc.disconnect();
      } catch {
        // ignore
      }
      this.vehicleRumbleOsc = null;
    }
    if (this.vehicleTurboOsc) {
      try {
        this.vehicleTurboOsc.stop();
        this.vehicleTurboOsc.disconnect();
      } catch {
        // ignore
      }
      this.vehicleTurboOsc = null;
    }
    this.vehicleEngineFilter = null;
    this.vehicleEngineGain = null;
    this.vehicleTurboGain = null;
    if (this.sweeperIdleOsc) {
      try {
        this.sweeperIdleOsc.stop();
        this.sweeperIdleOsc.disconnect();
      } catch {
        // ignore
      }
      this.sweeperIdleOsc = null;
    }
    if (this.sweeperRumbleOsc) {
      try {
        this.sweeperRumbleOsc.stop();
        this.sweeperRumbleOsc.disconnect();
      } catch {
        // ignore
      }
      this.sweeperRumbleOsc = null;
    }
    if (this.sweeperBrushSrc) {
      try {
        this.sweeperBrushSrc.stop();
        this.sweeperBrushSrc.disconnect();
      } catch {
        // ignore
      }
      this.sweeperBrushSrc = null;
    }
    this.sweeperEngineFilter = null;
    this.sweeperEngineGain = null;
    this.sweeperBrushFilter = null;
    this.sweeperBrushGain = null;
    if (this.shopRadioAudio) {
      this.shopRadioAudio.pause();
      this.shopRadioAudio.src = '';
      this.shopRadioAudio = null;
    }
    if (this.sevenAcAudio) {
      this.sevenAcAudio.pause();
      this.sevenAcAudio.src = '';
      this.sevenAcAudio = null;
    }
    if (this.natureAudio) {
      this.natureAudio.pause();
      this.natureAudio.src = '';
      this.natureAudio = null;
    }
    if (this.chickenAudio) {
      this.chickenAudio.pause();
      this.chickenAudio.src = '';
      this.chickenAudio = null;
    }
    if (this.generatorAudio) {
      this.generatorAudio.pause();
      this.generatorAudio.src = '';
      this.generatorAudio = null;
    }
    if (this.ampFanAudio) {
      this.ampFanAudio.pause();
      this.ampFanAudio.src = '';
      this.ampFanAudio = null;
    }
    if (this.riceFieldAudio) {
      this.riceFieldAudio.pause();
      this.riceFieldAudio.src = '';
      this.riceFieldAudio = null;
    }
    if (this.anthemAudio) {
      this.anthemAudio.pause();
      this.anthemAudio.src = '';
      this.anthemAudio = null;
    }
    if (this.anthemMediaSrc) {
      try {
        this.anthemMediaSrc.disconnect();
      } catch {
        // ignore
      }
      this.anthemMediaSrc = null;
    }
    this.anthemFilter = null;
    this.anthemDryGain = null;
    this.anthemWetGain = null;
    this.anthemSpatialGain = null;
    if (this.sevenChimeStopTimer !== null) {
      window.clearTimeout(this.sevenChimeStopTimer);
      this.sevenChimeStopTimer = null;
    }
    if (this.sevenChimeSource) {
      try {
        this.sevenChimeSource.stop();
        this.sevenChimeSource.disconnect();
      } catch {
        // ignore
      }
      this.sevenChimeSource = null;
    }
    if (this.sevenChimeAudio) {
      this.sevenChimeAudio.pause();
      this.sevenChimeAudio.src = '';
      this.sevenChimeAudio = null;
    }
    for (const id of Array.from(this.remoteChannels.keys())) {
      this.disposeRemoteChannel(id);
    }
    this.remoteMixers.clear();
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
