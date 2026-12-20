import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Disc3, Flame, Power, Sliders, X, Zap } from './Icons';
import {
  TEAM_AUDIO_4CH_SEGMENTS,
  computeTeamAudio4ChLedState,
  computeVuBarWithPeakHold,
  createVuPeakHoldState,
  getTeamAudioVuLedPalette,
  stepVuPeakHold,
  type TeamAudio4ChLedResult,
  type VuPeakHoldChannelState,
} from '../game/catalog';
import type { AmpUnitAnalysis, AudioMeterSnapshot, LanguageCode } from '../game/types';

type DemoSignalMode = 'live' | 'kick_sub' | 'full_band' | 'bass_drag' | 'vocal_only';
type DetailTab = 'meters' | 'matrix' | 'architecture';

interface TeamAudioInspectorModalProps {
  lang?: LanguageCode;
  isOpen: boolean;
  onClose: () => void;
  selectedAmpAnalysis?: AmpUnitAnalysis;
  getMeterSnapshot?: () => AudioMeterSnapshot;
  bassBoostActive?: boolean;
  ampStackDistortion?: number;
}

const DB_RAIL_MARKS = ['CLIP', '+6', '0', '-3', '-6', '-10', '-15', '-20', 'SIG'] as const;

const CHANNEL_DEEP_GUIDE = [
  {
    ch: 'CH 1',
    titleTh: 'ซับเบส & หัวกระเดื่อง (Sub / Kick)',
    titleEn: 'Sub Bass & Kick Transient',
    freq: '30 – 110 Hz',
    driverTh: 'ตอบสนองไวสุดต่อหัวกระเดื่อง (kickHit) และแรงอัดซับ (sub) หากเปิดเบสลากยาว (sustainedSub ≥ 0.42) จะล็อกไฟแดง +6dB/CLIP ทันทีเพื่อเตือนโอเวอร์โหลด',
    driverEn: 'Tracks fast kick transients and sub energy. Sustained bass drags (>=0.42) pin the top red +6dB/CLIP segments.',
  },
  {
    ch: 'CH 2',
    titleTh: 'ลูกตบพั้นช์ & เบสกลาง (Punch / Low-Mid)',
    titleEn: 'Punch & Low-Mid Body',
    freq: '110 – 450 Hz',
    driverTh: 'ขับเคลื่อนด้วยจังหวะสแนร์ ทอม และฮาร์มอนิกของเบส สร้างการเด้งสลับลูกกับ CH 1 ให้หน้าแท่นมีมิติเหมือนเครื่องเสียงงานจริง',
    driverEn: 'Follows snare/tom punch and bass harmonics, creating rhythmic counter-motion alongside CH 1.',
  },
  {
    ch: 'CH 3',
    titleTh: 'เสียงกลาง & ปากฮอร์น (Mid / Horn)',
    titleEn: 'Midrange & Horn Presence',
    freq: '450 Hz – 3.2 kHz',
    driverTh: 'จับจังหวะดนตรีประสานกับเสียงร้องเมื่อมีบีท แต่จะตัดเป็นศูนย์อัตโนมัติ (Vocal-Only Gate) หากมีเฉพาะเสียงร้องล้วนไม่มีกลองหรือเบส',
    driverEn: 'Monitors mid/horn musical presence; automatically silenced by Vocal-Only Gate when singing lacks rhythm.',
  },
  {
    ch: 'CH 4',
    titleTh: 'ปลายแหลม & แฉ/เชคเกอร์ (High / Shaker)',
    titleEn: 'Highs & Shaker Transients',
    freq: '3.2 – 18 kHz',
    driverTh: 'ไวต่อไฮแฮท ฉาบ และลูกเขย่า (shaker) ทำให้ยอดพีคแถวขวาเต้นถี่และคมกว่าฝั่งซับเบสอย่างชัดเจน',
    driverEn: 'Sensitive to hi-hats, cymbals, and shakers, giving fast crisp transient spikes independent of sub bass.',
  },
] as const;

function buildSyntheticDemoMeter(mode: DemoSignalMode, elapsedSec: number, kickPulse: number): AudioMeterSnapshot {
  if (mode === 'vocal_only') {
    const vibrato = 0.55 + 0.25 * Math.sin(elapsedSec * 7.2);
    return {
      sub: 0.015,
      mid: vibrato,
      high: 0.36,
      peak: vibrato,
      kick: 0.01,
      kickHit: false,
      drum: 0.01,
      drumHit: false,
      vocal: 0.86,
      vocalOnly: true,
      music: 0.02,
      shaker: 0.02,
    };
  }

  if (mode === 'bass_drag') {
    const wave = 0.78 + 0.14 * Math.sin(elapsedSec * 5.0);
    return {
      sub: Math.min(1, wave + kickPulse * 0.2),
      mid: 0.28,
      high: 0.2,
      peak: 0.94,
      kick: 0.72,
      kickHit: kickPulse > 0.7,
      sustainedSub: 0.74,
      drum: 0.52,
      drumHit: false,
      music: 0.32,
      shaker: 0.18,
    };
  }

  // 134 BPM rhythm (~0.447s per beat)
  const beatPhase = (elapsedSec * (134 / 60)) % 1;
  const kickEnv = Math.max(kickPulse, Math.pow(Math.max(0, 1 - beatPhase * 3.1), 2.2));
  const offBeatPhase = (elapsedSec * (134 / 60) + 0.5) % 1;
  const snareEnv = Math.pow(Math.max(0, 1 - offBeatPhase * 4.2), 2.0);
  const sixteenthPhase = (elapsedSec * (134 / 60) * 4) % 1;
  const hatEnv = Math.pow(Math.max(0, 1 - sixteenthPhase * 3.4), 1.8);

  if (mode === 'kick_sub') {
    return {
      sub: Math.min(1, 0.25 + kickEnv * 0.72),
      mid: 0.14 + snareEnv * 0.28,
      high: 0.08 + hatEnv * 0.18,
      peak: Math.min(1, 0.3 + kickEnv * 0.68),
      kick: Math.min(1, kickEnv * 0.96),
      kickHit: beatPhase < 0.08 || kickPulse > 0.65,
      drum: Math.min(1, kickEnv * 0.68 + snareEnv * 0.42),
      drumHit: offBeatPhase < 0.08,
      music: 0.22 + snareEnv * 0.24,
      shaker: hatEnv * 0.24,
    };
  }

  // full_band
  return {
    sub: Math.min(1, 0.22 + kickEnv * 0.7),
    mid: Math.min(1, 0.26 + snareEnv * 0.54 + Math.sin(elapsedSec * 3.4) * 0.08),
    high: Math.min(1, 0.22 + hatEnv * 0.68),
    peak: Math.min(1, Math.max(kickEnv, snareEnv, hatEnv)),
    kick: Math.min(1, kickEnv * 0.94),
    kickHit: beatPhase < 0.08 || kickPulse > 0.65,
    drum: Math.min(1, snareEnv * 0.82 + kickEnv * 0.46),
    drumHit: offBeatPhase < 0.08 || sixteenthPhase < 0.08,
    music: Math.min(1, 0.35 + snareEnv * 0.48),
    vocal: 0.36 + 0.14 * Math.sin(elapsedSec * 4.1),
    shaker: Math.min(1, 0.24 + hatEnv * 0.72),
  };
}

export const TeamAudioInspectorModal: React.FC<TeamAudioInspectorModalProps> = ({
  lang = 'th',
  isOpen,
  onClose,
  selectedAmpAnalysis,
  getMeterSnapshot,
  bassBoostActive = true,
  ampStackDistortion = 0,
}) => {
  const [signalMode, setSignalMode] = useState<DemoSignalMode>('full_band');
  const [activeTab, setActiveTab] = useState<DetailTab>('meters');
  const [telemetry, setTelemetry] = useState<TeamAudio4ChLedResult>(() =>
    computeTeamAudio4ChLedState(
      selectedAmpAnalysis,
      { sub: 0.65, mid: 0.48, high: 0.42, peak: 0.7, kick: 0.72, drum: 0.56, shaker: 0.44 },
      bassBoostActive,
      ampStackDistortion,
    ),
  );
  const [peakIndices, setPeakIndices] = useState<[number, number, number, number]>([9, 7, 6, 5]);

  const smoothRef = useRef<[number, number, number, number]>([0, 0, 0, 0]);
  const peakHoldRef = useRef<[VuPeakHoldChannelState, VuPeakHoldChannelState, VuPeakHoldChannelState, VuPeakHoldChannelState]>([
    createVuPeakHoldState(),
    createVuPeakHoldState(),
    createVuPeakHoldState(),
    createVuPeakHoldState(),
  ]);
  const manualKickRef = useRef(0);
  const palette = useMemo(() => getTeamAudioVuLedPalette(TEAM_AUDIO_4CH_SEGMENTS), []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    smoothRef.current = [0, 0, 0, 0];
    peakHoldRef.current = [
      createVuPeakHoldState(),
      createVuPeakHoldState(),
      createVuPeakHoldState(),
      createVuPeakHoldState(),
    ];
    manualKickRef.current = 0;
  }, [signalMode, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let raf = 0;
    let lastTs = performance.now();
    const startTs = lastTs;

    const tick = (now: number) => {
      const dt = Math.min(0.08, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;
      const elapsedSec = (now - startTs) / 1000;
      manualKickRef.current = Math.max(0, manualKickRef.current - dt * 2.8);

      let meter: AudioMeterSnapshot;
      if (signalMode === 'live' && getMeterSnapshot) {
        const live = getMeterSnapshot();
        const hasLiveSignal = (live.peak ?? 0) > 0.02 || (live.sub ?? 0) > 0.02 || (live.mid ?? 0) > 0.02;
        meter =
          hasLiveSignal || manualKickRef.current > 0.02
            ? {
                ...live,
                sub: Math.min(1, (live.sub ?? 0) + manualKickRef.current * 0.9),
                kick: Math.min(1, (live.kick ?? 0) + manualKickRef.current),
                kickHit: Boolean(live.kickHit || manualKickRef.current > 0.7),
              }
            : { sub: 0, mid: 0, high: 0, peak: 0 };
      } else {
        meter = buildSyntheticDemoMeter(signalMode, elapsedSec, manualKickRef.current);
      }

      const nextResult = computeTeamAudio4ChLedState(
        selectedAmpAnalysis,
        meter,
        bassBoostActive,
        ampStackDistortion,
      );

      const nextPeaks: [number, number, number, number] = [-1, -1, -1, -1];
      for (let c = 0; c < 4; c++) {
        const target = nextResult.channels[c].vuLevel;
        const prev = smoothRef.current[c];
        const follow = Math.min(1, dt * (target >= prev ? 26 : 11));
        const smoothed = prev + (target - prev) * follow;
        smoothRef.current[c] = smoothed < 0.006 && target <= 0.005 ? 0 : smoothed;

        const nextHold = stepVuPeakHold(peakHoldRef.current[c], smoothRef.current[c], dt, TEAM_AUDIO_4CH_SEGMENTS);
        peakHoldRef.current[c] = nextHold;

        const bar = computeVuBarWithPeakHold(
          smoothRef.current[c],
          nextHold.peakLevel,
          TEAM_AUDIO_4CH_SEGMENTS,
          nextResult.channels[c].clip,
        );
        nextPeaks[c] = bar.peakIndex;
        nextResult.channels[c] = {
          ...nextResult.channels[c],
          vuLevel: smoothRef.current[c],
        };
      }

      setTelemetry(nextResult);
      setPeakIndices(nextPeaks);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isOpen, signalMode, selectedAmpAnalysis, getMeterSnapshot, bassBoostActive, ampStackDistortion]);

  if (!isOpen) return null;

  const isTh = lang === 'th';

  return (
    <div
      data-testid="team-audio-inspector-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Team Audio 4-CH Deep Technical Inspector"
      className="fixed inset-0 z-50 pointer-events-auto bg-[#05080f]/88 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-5xl rounded-lg bg-[#0c111a] border border-sky-400/35 shadow-2xl text-slate-100 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-[#090d15]">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-white tracking-tight flex items-center gap-2">
              <Zap className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Team Audio PRO 4-CH Class TD</span>
            </h2>
            <p className="text-[11px] text-slate-300 mt-0.5 truncate">
              {isTh
                ? 'เจาะลึกการทำงานของไฟ LED VU 4 แถวตั้งอิสระตามจังหวะดนตรี เมทริกซ์สถานะสีน้ำเงิน และโครงสร้างระบายความร้อน'
                : 'Deep dive into 4-channel vertical beat-reactive VU meters, cobalt status matrix, and dual-fan chassis'}
            </p>
          </div>
          <button
            type="button"
            data-testid="close-team-audio-inspector"
            onClick={onClose}
            aria-label="Close inspector"
            className="p-1.5 rounded bg-[#161e2e] hover:bg-rose-500/25 border border-white/15 text-slate-200 hover:text-white cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-3 sm:p-4 overflow-y-auto panel-scroll">
          {/* Left Column: Hardware Front-Panel Live Simulator (IMG_0941 / IMG_0942 fidelity) */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="rounded-md bg-[#06090e] border border-slate-700/70 p-3 shadow-inner">
              {/* 19-inch Chassis Bezel */}
              <div className="grid grid-cols-[44px_1fr_44px] sm:grid-cols-12 gap-1.5 items-stretch bg-[#0d1118] border border-slate-700 rounded p-2">
                {/* Left Honeycomb Intake Wing */}
                <div
                  className="sm:col-span-3 rounded-sm border border-slate-800 bg-[#07090e] relative overflow-hidden flex items-center justify-center min-h-[196px]"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at center, rgba(56,189,248,0.06) 0%, rgba(10,14,22,0.95) 68%)',
                  }}
                >
                  <div className="w-10 h-10 sm:w-20 sm:h-20 rounded-full border-2 border-slate-700/80 bg-[#040609] flex items-center justify-center opacity-80">
                    <Disc3 className="w-7 h-7 sm:w-14 sm:h-14 text-slate-600 animate-spin" style={{ animationDuration: '2.2s' }} />
                  </div>
                  <div
                    className="absolute inset-0 pointer-events-none opacity-80"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(60deg, rgba(20,24,32,0.88) 0 4px, transparent 4px 18px), repeating-linear-gradient(-60deg, rgba(20,24,32,0.88) 0 4px, transparent 4px 18px)',
                    }}
                  />
                </div>

                {/* Center Control Bay (IMG_0942 focal zone: 4 vertical VU columns side-by-side) */}
                <div className="sm:col-span-6 relative rounded-sm border border-slate-600/80 bg-gradient-to-b from-[#161c26] via-[#0e1219] to-[#141a24] p-2 flex flex-col justify-between">
                  {/* Left Cyan Vertical Light Strip */}
                  <div
                    className="absolute left-1 top-1.5 bottom-1.5 w-1 rounded-full"
                    style={{
                      backgroundColor: '#22d3ee',
                      opacity: 0.35 + telemetry.cyanEdgeGlow * 0.65,
                      boxShadow: `0 0 ${Math.round(6 + telemetry.cyanEdgeGlow * 12)}px rgba(34,211,238,0.95)`,
                    }}
                  />

                  {/* Vertical Rotated TEAM AUDIO Stencil (far left inside cyan bar) */}
                  <div className="absolute left-1.5 sm:left-2 top-1/2 -translate-y-1/2 -rotate-90 origin-center pointer-events-none select-none">
                    <div className="text-[9px] sm:text-[11px] font-black tracking-[0.16em] text-slate-400/90 leading-none">
                      TEAM
                    </div>
                    <div className="text-[5px] sm:text-[6px] font-bold tracking-[0.24em] text-slate-300/80 text-center">
                      AUDIO
                    </div>
                  </div>

                  {/* Upper Meter Area: CH1 | CH2 | [TEAM + dB + 2x4 Blue Matrix] | CH3 | CH4 */}
                  <div className="pl-6 sm:pl-7 pr-0.5 pt-0.5 flex flex-col gap-2">
                    <div className="grid grid-cols-[1fr_1fr_1.45fr_1fr_1fr] items-stretch gap-1">
                      {/* CH 1 & CH 2 Columns */}
                      {[0, 1].map((chIdx) => {
                        const chData = telemetry.channels[chIdx];
                        const bar = computeVuBarWithPeakHold(
                          chData.vuLevel,
                          peakHoldRef.current[chIdx].peakLevel,
                          TEAM_AUDIO_4CH_SEGMENTS,
                          chData.clip,
                        );
                        return (
                          <div key={chData.channelLabel} className="flex flex-col items-center justify-end">
                            <div
                              data-testid={`inspector-vu-col-${chIdx + 1}`}
                              className="w-full max-w-[26px] bg-[#04060a] border border-slate-700/80 rounded-sm p-0.5 sm:p-1 flex flex-col gap-[2px]"
                            >
                              {Array.from({ length: TEAM_AUDIO_4CH_SEGMENTS }).map((_, revIdx) => {
                                const segIdx = TEAM_AUDIO_4CH_SEGMENTS - 1 - revIdx;
                                const isPeak = segIdx === peakIndices[chIdx];
                                const isLit = segIdx < bar.litCount && segIdx !== bar.gapIndex;
                                const isClipTop = chData.clip && segIdx >= TEAM_AUDIO_4CH_SEGMENTS - 1;
                                const hex = `#${palette[segIdx].toString(16).padStart(6, '0')}`;
                                const activeColor = isClipTop || (isPeak && segIdx >= 12) ? '#ff1122' : hex;
                                return (
                                  <span
                                    key={segIdx}
                                    className="block h-[6px] sm:h-[7px] w-full rounded-[1px]"
                                    style={{
                                      backgroundColor: isPeak || isLit || isClipTop ? activeColor : '#101520',
                                      boxShadow:
                                        isPeak || isLit || isClipTop
                                          ? `0 0 ${isPeak ? 7 : 4}px ${activeColor}`
                                          : 'none',
                                    }}
                                  />
                                );
                              })}
                            </div>
                            <span className="text-[7px] sm:text-[8px] font-mono-num font-bold text-slate-300 mt-1">
                              {chData.channelLabel}
                            </span>
                          </div>
                        );
                      })}

                      {/* Center Logo + dB Rail + 2x4 Cobalt Blue Matrix */}
                      <div className="flex flex-col items-center justify-between h-full px-0.5">
                        <div className="text-center pt-0.5">
                          <div className="text-xs sm:text-sm font-black tracking-wider text-white leading-none">TEAM</div>
                          <div className="text-[6px] sm:text-[7px] font-bold tracking-[0.18em] text-sky-300 mt-0.5 whitespace-nowrap">
                            AUDIO 4-CH
                          </div>
                        </div>

                        {/* Calibrated dB Rail */}
                        <div className="flex flex-col items-center text-[6px] font-mono-num leading-[1.16] text-slate-400 my-0.5">
                          {DB_RAIL_MARKS.map((mark, idx) => (
                            <span
                              key={mark}
                              className={
                                idx <= 1 ? 'text-rose-400 font-bold' : idx <= 3 ? 'text-amber-300' : 'text-emerald-400'
                              }
                            >
                              {mark}
                            </span>
                          ))}
                        </div>

                        {/* 2x4 Cobalt Blue Matrix LEDs (matching IMG_0941 / IMG_0942) */}
                        <div
                          data-testid="inspector-blue-matrix"
                          className="w-full rounded-sm bg-[#040710] border border-blue-900/70 px-1 py-1 flex flex-col gap-1 items-center"
                        >
                          {[0, 1].map((row) => (
                            <div key={row} className="grid grid-cols-4 gap-0.5 sm:gap-1 w-full justify-items-center">
                              {telemetry.channels.map((ch) => {
                                const lit =
                                  row === 1
                                    ? ch.statusActiveLed
                                    : ch.statusSignalLed || ch.vuLevel > 0.04;
                                return (
                                  <span
                                    key={`${row}-${ch.channelIndex}`}
                                    className="w-2 sm:w-2.5 h-1.5 rounded-[1px]"
                                    style={{
                                      backgroundColor: lit ? (row === 0 ? '#60a5fa' : '#2563eb') : '#0d1526',
                                      boxShadow: lit ? '0 0 7px rgba(59,130,246,0.95)' : 'none',
                                    }}
                                  />
                                );
                              })}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* CH 3 & CH 4 Columns */}
                      {[2, 3].map((chIdx) => {
                        const chData = telemetry.channels[chIdx];
                        const bar = computeVuBarWithPeakHold(
                          chData.vuLevel,
                          peakHoldRef.current[chIdx].peakLevel,
                          TEAM_AUDIO_4CH_SEGMENTS,
                          chData.clip,
                        );
                        return (
                          <div key={chData.channelLabel} className="flex flex-col items-center justify-end">
                            <div
                              data-testid={`inspector-vu-col-${chIdx + 1}`}
                              className="w-full max-w-[26px] bg-[#04060a] border border-slate-700/80 rounded-sm p-0.5 sm:p-1 flex flex-col gap-[2px]"
                            >
                              {Array.from({ length: TEAM_AUDIO_4CH_SEGMENTS }).map((_, revIdx) => {
                                const segIdx = TEAM_AUDIO_4CH_SEGMENTS - 1 - revIdx;
                                const isPeak = segIdx === peakIndices[chIdx];
                                const isLit = segIdx < bar.litCount && segIdx !== bar.gapIndex;
                                const isClipTop = chData.clip && segIdx >= TEAM_AUDIO_4CH_SEGMENTS - 1;
                                const hex = `#${palette[segIdx].toString(16).padStart(6, '0')}`;
                                const activeColor = isClipTop || (isPeak && segIdx >= 12) ? '#ff1122' : hex;
                                return (
                                  <span
                                    key={segIdx}
                                    className="block h-[6px] sm:h-[7px] w-full rounded-[1px]"
                                    style={{
                                      backgroundColor: isPeak || isLit || isClipTop ? activeColor : '#101520',
                                      boxShadow:
                                        isPeak || isLit || isClipTop
                                          ? `0 0 ${isPeak ? 7 : 4}px ${activeColor}`
                                          : 'none',
                                    }}
                                  />
                                );
                              })}
                            </div>
                            <span className="text-[7px] sm:text-[8px] font-mono-num font-bold text-slate-300 mt-1">
                              {chData.channelLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Bottom Control Row: 2 Knobs Left + Rocker Power + 2 Knobs Right */}
                    <div className="grid grid-cols-[1fr_1fr_1.45fr_1fr_1fr] items-center gap-1 pt-1.5 border-t border-slate-800">
                      {[0, 1].map((idx) => (
                        <div key={idx} className="flex flex-col items-center">
                          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-800 border-2 border-slate-500 flex items-center justify-center relative">
                            <div className="w-0.5 h-2 sm:h-2.5 bg-white rounded-full -translate-y-0.5 sm:-translate-y-1 rotate-25" />
                          </div>
                        </div>
                      ))}

                      {/* Rocker Switch */}
                      <div className="flex flex-col items-center">
                        <div className="w-5 h-6 sm:h-7 rounded-sm bg-[#06080d] border border-slate-600 flex items-start justify-center p-0.5">
                          <span
                            className="w-3 h-1 rounded-full"
                            style={{
                              backgroundColor: telemetry.powerSwitchLit ? '#38bdf8' : '#1e293b',
                              boxShadow: telemetry.powerSwitchLit ? '0 0 6px #38bdf8' : 'none',
                            }}
                          />
                        </div>
                        <span className="text-[7px] font-mono-num text-slate-400 mt-0.5">PWR</span>
                      </div>

                      {[2, 3].map((idx) => (
                        <div key={idx} className="flex flex-col items-center">
                          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-800 border-2 border-slate-500 flex items-center justify-center relative">
                            <div className="w-0.5 h-2 sm:h-2.5 bg-white rounded-full -translate-y-0.5 sm:-translate-y-1 rotate-45" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Honeycomb Intake Wing */}
                <div
                  className="sm:col-span-3 rounded-sm border border-slate-800 bg-[#07090e] relative overflow-hidden flex items-center justify-center min-h-[196px]"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at center, rgba(56,189,248,0.06) 0%, rgba(10,14,22,0.95) 68%)',
                  }}
                >
                  <div className="w-10 h-10 sm:w-20 sm:h-20 rounded-full border-2 border-slate-700/80 bg-[#040609] flex items-center justify-center opacity-80">
                    <Disc3 className="w-7 h-7 sm:w-14 sm:h-14 text-slate-600 animate-spin" style={{ animationDuration: '2.2s' }} />
                  </div>
                  <div
                    className="absolute inset-0 pointer-events-none opacity-80"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(60deg, rgba(20,24,32,0.88) 0 4px, transparent 4px 18px), repeating-linear-gradient(-60deg, rgba(20,24,32,0.88) 0 4px, transparent 4px 18px)',
                    }}
                  />
                </div>
              </div>

              {/* Interactive Signal Mode Bar */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'full_band' as const, label: isTh ? 'ครบทุกย่าน (Full Beat)' : 'Full Band Beat' },
                      { id: 'kick_sub' as const, label: isTh ? 'กระเดื่อง/ซับหนัก' : 'Kick + Sub' },
                      { id: 'bass_drag' as const, label: isTh ? 'เบสลากยาว (Clip)' : 'Bass Drag Clip' },
                      { id: 'vocal_only' as const, label: isTh ? 'เสียงร้องล้วน (Gate)' : 'Vocal-Only Gate' },
                      { id: 'live' as const, label: isTh ? 'สัญญาณจริงจากมิกเซอร์' : 'Live Mixer' },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`inspector-signal-${opt.id}`}
                      aria-pressed={signalMode === opt.id}
                      onClick={() => setSignalMode(opt.id)}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                        signalMode === opt.id
                          ? 'bg-sky-500 text-[#05080f] border-sky-300 font-bold'
                          : 'bg-[#131925] text-slate-300 border-white/10 hover:border-sky-400/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  data-testid="inspector-trigger-kick"
                  onClick={() => {
                    manualKickRef.current = 1.0;
                  }}
                  className="px-2.5 py-1 rounded text-[11px] font-bold bg-amber-500 hover:bg-amber-400 text-[#0b0d11] border border-amber-300 cursor-pointer flex items-center gap-1"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>{isTh ? 'ตบกระเดื่องทดสอบ' : 'Kick Hit'}</span>
                </button>
              </div>
            </div>

            {/* Live Per-Channel Tabular Telemetry Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {telemetry.channels.map((ch, idx) => (
                <div
                  key={ch.channelLabel}
                  className={`rounded-md border p-2.5 bg-[#0e1420] ${
                    ch.clip ? 'border-rose-500/70' : 'border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-white">{ch.channelLabel}</span>
                    <span
                      className={`text-[10px] font-mono-num font-bold ${
                        telemetry.vocalGated
                          ? 'text-amber-300'
                          : ch.clip
                            ? 'text-rose-400'
                            : ch.vuLevel > 0.65
                              ? 'text-amber-300'
                              : 'text-emerald-400'
                      }`}
                    >
                      {telemetry.vocalGated
                        ? 'GATED'
                        : ch.clip
                          ? 'CLIP +6dB'
                          : `${ch.dbEstimate > 0 ? '+' : ''}${ch.dbEstimate.toFixed(1)} dB`}
                    </span>
                  </div>
                  <div className="text-[10px] text-sky-300 font-semibold mt-0.5">{ch.roleLabel}</div>
                  <div className="text-[10px] text-slate-400 font-mono-num">
                    {ch.freqRange} · Peak #{Math.max(0, peakIndices[idx] + 1)}/14
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Deep Engineering Explanation */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {/* Tabs */}
            <div className="grid grid-cols-3 gap-1.5" role="tablist">
              {(
                [
                  { id: 'meters' as const, label: isTh ? 'ไฟ VU 4 แถว' : '4-CH VU Logic', icon: Activity },
                  { id: 'matrix' as const, label: isTh ? 'ไฟสถานะน้ำเงิน' : 'LED Matrix', icon: Power },
                  { id: 'architecture' as const, label: isTh ? 'ภาพจริง/พัดลม' : 'Photos & Cooling', icon: Sliders },
                ]
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    data-testid={`inspector-tab-${tab.id}`}
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-1.5 sm:px-2 py-2 rounded text-[10px] sm:text-[11px] font-bold border cursor-pointer flex items-center justify-center gap-1 ${
                      active
                        ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                        : 'bg-[#121824] border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'meters' && (
              <div className="rounded-md bg-[#101622] border border-white/10 p-3 flex flex-col gap-2.5 text-xs">
                <div className="border-b border-white/10 pb-2">
                  <h3 className="font-bold text-sky-300 text-sm">
                    {isTh ? 'การทำงานของไฟ VU 4 แถวตั้งอิสระ (ตามภาพ IMG_0942)' : 'How the 4 Vertical VU Columns React'}
                  </h3>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                    {isTh
                      ? 'แต่ละแถวมี LED 14 ชั้น (เขียว 8 ชั้น = -20 ถึง -6dB, เหลือง 4 ชั้น = -3 ถึง 0dB, แดง 2 ชั้นบน = +6dB/CLIP) พร้อมระบบ Peak Hold ลอยค้างยอดพีค 0.28 วินาทีแล้วค่อยๆ ไหลลง (0.30/วินาที) โดยแยกความถี่ไม่ให้ 4 แถวกระพริบเท่ากันทื่อๆ'
                      : 'Each column features 14 LED steps (8 emerald, 4 amber, 2 red clip) with 0.28s floating Peak Hold and per-channel frequency routing.'}
                  </p>
                </div>

                {CHANNEL_DEEP_GUIDE.map((item) => (
                  <div key={item.ch} className="rounded bg-[#0a0f18] border border-white/10 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white">
                        {item.ch}: {isTh ? item.titleTh : item.titleEn}
                      </span>
                      <span className="font-mono-num text-[10px] text-sky-300 font-semibold">{item.freq}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                      {isTh ? item.driverTh : item.driverEn}
                    </p>
                  </div>
                ))}

                {telemetry.vocalGated && (
                  <div className="rounded bg-amber-500/15 border border-amber-400/50 p-2 text-[11px] text-amber-200 font-semibold">
                    {isTh
                      ? 'กำลังทำงาน: Vocal-Only Gate ตัดไฟกระพริบหลอกเมื่อมีเฉพาะเสียงร้องล้วนไม่มีเบส/กลอง'
                      : 'Active: Vocal-Only Gate suppressed false VU bounces for pure vocal input.'}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'matrix' && (
              <div className="rounded-md bg-[#101622] border border-white/10 p-3 flex flex-col gap-2.5 text-xs">
                <h3 className="font-bold text-sky-300 text-sm border-b border-white/10 pb-2">
                  {isTh ? 'ความหมายของไฟหน้าแท่นทุกจุดบน Team Audio' : 'Front Panel Lighting & Matrix Diagnostics'}
                </h3>
                <div className="rounded bg-[#0a0f18] border border-white/10 p-2.5">
                  <div className="font-bold text-cyan-300">
                    {isTh ? '1. แถบไฟไซอันแนวตั้งซ้ายมือ (Cyan Light Bar)' : '1. Vertical Cyan Edge Strip'}
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                    {isTh
                      ? 'บอกสถานะภาคจ่ายไฟหลักพร้อมเร่งความสว่างไดนามิกตามแรงกระแทกของกระเดื่อง (cyanEdgeGlow) ให้ขอบหน้าปัดเรืองแสงเข้าจังหวะเพลงโดยไม่แยงตา'
                      : 'Indicates active power rail and dynamically modulates brightness with kick transients.'}
                  </p>
                </div>
                <div className="rounded bg-[#0a0f18] border border-white/10 p-2.5">
                  <div className="font-bold text-blue-400">
                    {isTh ? '2. เมทริกซ์ไฟสีน้ำเงิน 8 ดวง (2 แถว × 4 คอลัมน์)' : '2. 2×4 Cobalt Blue Status Matrix (8 LEDs)'}
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                    {isTh
                      ? 'แถวล่าง (4 ดวง): ยืนยันวงจร Bridge / Active Channel 1–4 พร้อมทำงาน · แถวบน (4 ดวง): สว่างตอบสนองเมื่อแต่ละแชนแนลตรวจพบสัญญาณเสียงเกิน -24dB'
                      : 'Bottom row confirms active CH1–CH4 bridge/output stage; top row illuminates per channel above -24dB signal threshold.'}
                  </p>
                </div>
                <div className="rounded bg-[#0a0f18] border border-white/10 p-2.5">
                  <div className="font-bold text-slate-100">
                    {isTh ? '3. วอลลุ่มลดทอน 4 ตัว + สวิตช์ POWER กลางล่าง' : '3. 4 Stepped Attenuators & Center Power Switch'}
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                    {isTh
                      ? 'ปุ่มหมุนทั้ง 4 ตัวเรียงตรงกับแถวไฟ VU CH1–CH4 ด้านบนเพื่อตั้ง Gain อิสระ พร้อมสวิตช์กระดกไฟสีฟ้าตรงกลางล่างสำหรับตัด-ต่อภาคจ่ายไฟหลัก'
                      : 'Each attenuator aligns directly beneath its CH1–CH4 meter column, flanking the recessed center rocker switch.'}
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'architecture' && (
              <div className="rounded-md bg-[#101622] border border-white/10 p-3 flex flex-col gap-2.5 text-xs">
                <h3 className="font-bold text-sky-300 text-sm border-b border-white/10 pb-2">
                  {isTh ? 'ภาพต้นแบบจริง & สถาปัตยกรรมภายใน Class TD' : 'Reference Hardware & Class TD Thermal Flow'}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded bg-[#090d14] border border-white/10 p-1.5">
                    <img
                      src="/assets/aistudio/IMG_0941_36d8e551.jpeg"
                      alt="Team Audio front chassis reference"
                      className="w-full h-24 object-cover rounded-sm"
                    />
                    <p className="text-[10px] text-slate-300 mt-1">
                      {isTh ? 'ภาพรวมหน้ากากรังผึ้ง + แถบไซอัน' : 'Front honeycomb grille & chassis'}
                    </p>
                  </div>
                  <div className="rounded bg-[#090d14] border border-white/10 p-1.5">
                    <img
                      src="/assets/aistudio/IMG_0942_4e553243.jpeg"
                      alt="Team Audio 4 vertical VU meter focus"
                      className="w-full h-24 object-cover rounded-sm"
                    />
                    <p className="text-[10px] text-slate-300 mt-1">
                      {isTh ? 'โฟกัสไฟ VU 4 แถวตั้ง + โลโก้ TEAM' : '4-column VU meter alignment'}
                    </p>
                  </div>
                </div>
                <div className="rounded bg-[#0a0f18] border border-white/10 p-2.5 space-y-1.5 text-[11px] text-slate-300 leading-relaxed">
                  <p>
                    <strong className="text-white">{isTh ? 'ระบบลม 4 ใบพัด:' : 'Quad-Turbine Airflow:'}</strong>{' '}
                    {isTh
                      ? 'ดูดลมเย็นผ่านตะแกรงหกเหลี่ยมขนาดใหญ่ด้านหน้า เข้าพัดลมคู่หน้า 2 ตัว ผ่านหม้อแปลงทอรอยด์ทองแดงคู่ คาปาซิเตอร์ฟิลเตอร์ 8 ลูก และซิงค์ครีบยาว แล้วเป่าออกพัดลมคู่หลัง 2 ตัว'
                      : 'Draws intake air through dual wide-hex honeycomb grilles into twin front turbines, across dual copper toroids, 8 filter caps, and heatsinks out the twin rear fans.'}
                  </p>
                  <p>
                    <strong className="text-white">{isTh ? 'ภาคหลัง 4 แชนแนลเต็มระบบ:' : 'Full 4-CH Rear I/O:'}</strong>{' '}
                    {isTh
                      ? 'XLR Input แยก 4 ช่อง · ช่องต่อลำโพง Speakon NL4 4 ช่อง · สวิตช์ Stereo/Parallel/Bridge และเบรกเกอร์ 32A'
                      : '4× balanced XLR inputs, 4× Speakon NL4 outputs, Stereo/Parallel/Bridge selector, and 32A breaker.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
