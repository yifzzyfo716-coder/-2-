import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookmarkPlus,
  Flame,
  Lock,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sliders,
  Trash2,
  Volume2,
  Wifi,
  X,
  Zap,
} from './Icons';
import {
  DEFAULT_BASE_SPEAKER_DB,
  DEFAULT_EQ_CURVE_GAINS,
  DEFAULT_SPEAKER_STACK_MULTIPLIER,
  EQ_CURVE_FREQUENCIES,
  EQ_CURVE_LABELS,
  FACTORY_EQ_PRESETS,
  MUSIC_TRACKS,
  computeLiveMusicScaledDb,
  evaluateEqCurveResponseDb,
  sanitizeEqCurveGains,
} from '../game/catalog';
import {
  deleteEqCurvePreset,
  readSavedEqCurvePresets,
  saveEqCurvePreset,
} from '../game/saveSystem';
import { pickLangText, t } from '../game/i18n';
import type {
  AudioMeterSnapshot,
  EqCurvePreset,
  LanguageCode,
  MixerState,
  RigPowerAmplification,
  SpeakerListenZone,
} from '../game/types';

interface MixerPanelProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  open: boolean;
  mixer: MixerState;
  speakerCount: number;
  ampTotalWatts: number;
  loudnessGain: number;
  splDb: number;
  ampPower?: RigPowerAmplification;
  listenZone: SpeakerListenZone;
  listenGain: number;
  cameraShakeBlur: boolean;
  onToggleCameraShakeBlur: () => void;
  onClose: () => void;
  onOpenMusic: () => void;
  onChangeMixer: (next: MixerState) => void;
  getMeterSnapshot: () => AudioMeterSnapshot;
}

const TABLET_EXIT_MS = 230;

interface RotaryKnobProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  accentHex: string;
  displayValue: string;
  testId?: string;
  compact?: boolean;
  hintTitle?: string;
  onChange: (val: number) => void;
}

const RotaryKnob: React.FC<RotaryKnobProps> = ({
  label,
  value,
  min,
  max,
  step = 0.5,
  defaultValue = 0,
  accentHex,
  displayValue,
  testId,
  compact = false,
  hintTitle,
  onChange,
}) => {
  const dragRef = useRef<{ startY: number; startX: number; startVal: number } | null>(null);
  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const angleDeg = -135 + ratio * 270;
  const size = compact ? 52 : 64;
  const cx = size / 2;
  const cy = size / 2;
  const r = compact ? 20 : 25;

  const polarToXY = (deg: number, radius: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
  };

  const describeArc = (startAngle: number, endAngle: number) => {
    const start = polarToXY(endAngle, r);
    const end = polarToXY(startAngle, r);
    const largeArc = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;
    const sweep = endAngle >= startAngle ? 1 : 0;
    return `M ${end.x.toFixed(1)} ${end.y.toFixed(1)} A ${r} ${r} 0 ${largeArc} ${sweep} ${start.x.toFixed(1)} ${start.y.toFixed(1)}`;
  };

  const clampStep = (raw: number) => {
    const clamped = Math.max(min, Math.min(max, raw));
    const snapped = Math.round(clamped / step) * step;
    return Number(snapped.toFixed(3));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startY: e.clientY, startX: e.clientX, startVal: value };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dy = dragRef.current.startY - e.clientY;
    const dx = e.clientX - dragRef.current.startX;
    const delta = (dy + dx * 0.4) / 110;
    const nextVal = clampStep(dragRef.current.startVal + delta * (max - min));
    if (nextVal !== value) onChange(nextVal);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
      dragRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    onChange(clampStep(value + dir * step));
  };

  const ptrInner = polarToXY(angleDeg, compact ? 7 : 9);
  const ptrOuter = polarToXY(angleDeg, compact ? 15 : 19);

  return (
    <div className="flex flex-col items-center select-none">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        data-testid={testId}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        onDoubleClick={() => onChange(defaultValue)}
        title={hintTitle}
        className="relative cursor-ns-resize touch-none flex items-center justify-center rounded-full focus:outline-none focus:ring-2 focus:ring-amber-400/60"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Track background arc */}
          <path
            d={describeArc(-135, 135)}
            fill="none"
            stroke="#222a38"
            strokeWidth={compact ? 4 : 4.5}
            strokeLinecap="round"
          />
          {/* Active value arc */}
          {Math.abs(angleDeg - -135) > 1 && (
            <path
              d={describeArc(-135, angleDeg)}
              fill="none"
              stroke={accentHex}
              strokeWidth={compact ? 4 : 4.5}
              strokeLinecap="round"
            />
          )}
          {/* Tactile brushed dial cap */}
          <circle
            cx={cx}
            cy={cy}
            r={compact ? 14 : 18}
            fill="#141925"
            stroke="#475569"
            strokeWidth={1.5}
          />
          <circle
            cx={cx}
            cy={cy}
            r={compact ? 10 : 13}
            fill="#0d111a"
            stroke="#1e293b"
            strokeWidth={1}
          />
          {/* Pointer line */}
          <line
            x1={ptrInner.x}
            y1={ptrInner.y}
            x2={ptrOuter.x}
            y2={ptrOuter.y}
            stroke={accentHex}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        </svg>
      </div>
      <span className="font-mono-num text-[10px] sm:text-[11px] font-bold text-slate-100 mt-0.5">
        {displayValue}
      </span>
    </div>
  );
};

interface EqCurveGraphProps {
  gains: number[];
  compact?: boolean;
  onChangeBand: (bandIdx: number, gainDb: number) => void;
  onResetBand: (bandIdx: number) => void;
}

const EqCurveGraph: React.FC<EqCurveGraphProps> = ({
  gains,
  compact = false,
  onChangeBand,
  onResetBand,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingBand, setDraggingBand] = useState<number | null>(null);

  const W = 720;
  const H = compact ? 162 : 178;
  const padL = 38;
  const padR = 20;
  const padT = 16;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const logMin = Math.log10(24);
  const logMax = Math.log10(16000);

  const freqToX = useCallback(
    (hz: number) => {
      const tNorm = (Math.log10(Math.max(20, Math.min(20000, hz))) - logMin) / (logMax - logMin);
      return padL + tNorm * plotW;
    },
    [logMin, logMax, plotW],
  );

  const dbToY = useCallback(
    (db: number) => {
      const norm = (12 - Math.max(-12, Math.min(12, db))) / 24;
      return padT + norm * plotH;
    },
    [plotH],
  );

  const clientYToDb = useCallback(
    (clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return 0;
      const rect = svg.getBoundingClientRect();
      if (rect.height <= 0) return 0;
      const svgY = ((clientY - rect.top) / rect.height) * H;
      const norm = Math.max(0, Math.min(1, (svgY - padT) / plotH));
      const rawDb = 12 - norm * 24;
      return Math.round(rawDb * 2) / 2;
    },
    [H, plotH],
  );

  const nodePositions = useMemo(
    () =>
      EQ_CURVE_FREQUENCIES.map((hz, i) => ({
        hz,
        label: EQ_CURVE_LABELS[i],
        gain: gains[i] ?? 0,
        x: freqToX(hz),
        y: dbToY(gains[i] ?? 0),
      })),
    [gains, freqToX, dbToY],
  );

  const { linePath, areaPath } = useMemo(() => {
    const samples = 72;
    const pts: Array<{ x: number; y: number }> = [];
    for (let s = 0; s <= samples; s++) {
      const u = s / samples;
      const logF = logMin + u * (logMax - logMin);
      const hz = Math.pow(10, logF);
      const db = evaluateEqCurveResponseDb(gains, hz);
      pts.push({ x: padL + u * plotW, y: dbToY(db) });
    }
    const line = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const zeroY = dbToY(0);
    const area = `${line} L ${(padL + plotW).toFixed(1)} ${zeroY.toFixed(1)} L ${padL.toFixed(1)} ${zeroY.toFixed(1)} Z`;
    return { linePath: line, areaPath: area };
  }, [gains, logMin, logMax, plotW, dbToY]);

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * W;
    // Find nearest frequency band column
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < nodePositions.length; i++) {
      const d = Math.abs(nodePositions[i].x - svgX);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingBand(bestIdx);
    onChangeBand(bestIdx, clientYToDb(e.clientY));
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingBand === null) return;
    onChangeBand(draggingBand, clientYToDb(e.clientY));
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingBand !== null) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setDraggingBand(null);
    }
  };

  return (
    <div className="w-full rounded-xl bg-[#070b12] border border-cyan-500/30 p-2 select-none">
      <svg
        ref={svgRef}
        data-testid="eq-curve-graph"
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block touch-none cursor-crosshair"
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerCancel={handleSvgPointerUp}
      >
        <defs>
          <linearGradient id="eqCurveFillGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.34" />
            <stop offset="50%" stopColor="#10b981" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.22" />
          </linearGradient>
          <linearGradient id="eqCurveStrokeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f97316" />
            <stop offset="48%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>

        {/* Horizontal dB Grid Lines */}
        {[12, 6, 0, -6, -12].map((db) => {
          const y = dbToY(db);
          const isZero = db === 0;
          return (
            <g key={db}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke={isZero ? '#475569' : '#1e293b'}
                strokeWidth={isZero ? 1.4 : 1}
                strokeDasharray={isZero ? undefined : '3 4'}
              />
              <text
                x={padL - 6}
                y={y + 3.5}
                textAnchor="end"
                fontSize="10"
                fill={isZero ? '#cbd5e1' : '#64748b'}
                fontFamily="IBM Plex Mono, monospace"
              >
                {db > 0 ? `+${db}` : db}
              </text>
            </g>
          );
        })}

        {/* Vertical Frequency Guide Lines + Labels */}
        {nodePositions.map((node, idx) => (
          <g key={node.hz}>
            <line
              x1={node.x}
              y1={padT}
              x2={node.x}
              y2={H - padB}
              stroke={draggingBand === idx ? '#38bdf8' : '#172030'}
              strokeWidth={draggingBand === idx ? 1.4 : 1}
            />
            <text
              x={node.x}
              y={H - 7}
              textAnchor="middle"
              fontSize="10"
              fill={draggingBand === idx ? '#38bdf8' : '#94a3b8'}
              fontWeight={draggingBand === idx ? '700' : '500'}
              fontFamily="IBM Plex Mono, monospace"
            >
              {node.label}
            </text>
          </g>
        ))}

        {/* Shaded Response Area */}
        <path d={areaPath} fill="url(#eqCurveFillGrad)" />

        {/* Glowing Frequency Curve Path */}
        <path
          d={linePath}
          fill="none"
          stroke="url(#eqCurveStrokeGrad)"
          strokeWidth={3}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Draggable EQ Control Points */}
        {nodePositions.map((node, idx) => {
          const isActive = draggingBand === idx;
          const color = idx <= 1 ? '#fb923c' : idx <= 4 ? '#34d399' : '#38bdf8';
          return (
            <g
              key={node.hz}
              data-testid={`eq-node-${idx}`}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onResetBand(idx);
              }}
              className="cursor-ns-resize"
            >
              <circle
                cx={node.x}
                cy={node.y}
                r={isActive ? 13 : 9}
                fill={color}
                fillOpacity={isActive ? 0.28 : 0.16}
              />
              <circle
                cx={node.x}
                cy={node.y}
                r={isActive ? 6.8 : 5.6}
                fill="#0b0f17"
                stroke={color}
                strokeWidth={2.5}
              />
              {(isActive || Math.abs(node.gain) >= 0.5) && (
                <text
                  x={node.x}
                  y={Math.max(padT + 9, node.y - 11)}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill="#f8fafc"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {node.gain > 0 ? `+${node.gain.toFixed(1)}` : node.gain.toFixed(1)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const MixerPanel: React.FC<MixerPanelProps> = ({
  lang = 'th',
  compactMobile = false,
  open,
  mixer,
  speakerCount,
  ampTotalWatts,
  loudnessGain,
  splDb,
  ampPower,
  listenZone,
  listenGain,
  cameraShakeBlur,
  onToggleCameraShakeBlur,
  onClose,
  onOpenMusic,
  onChangeMixer,
  getMeterSnapshot,
}) => {
  const subBarRef = useRef<HTMLDivElement | null>(null);
  const midBarRef = useRef<HTMLDivElement | null>(null);
  const highBarRef = useRef<HTMLDivElement | null>(null);
  const liveDbTextRef = useRef<HTMLSpanElement | null>(null);

  const [shouldRender, setShouldRender] = useState(open);
  const [isClosing, setIsClosing] = useState(false);
  const [savedPresets, setSavedPresets] = useState<EqCurvePreset[]>(() => readSavedEqCurvePresets());
  const [presetNameDraft, setPresetNameDraft] = useState('');
  const [presetFeedback, setPresetFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setShouldRender(true);
      setIsClosing(false);
      setSavedPresets(readSavedEqCurvePresets());
      return;
    }
    if (shouldRender) {
      setIsClosing(true);
      const timer = window.setTimeout(() => {
        setShouldRender(false);
        setIsClosing(false);
      }, TABLET_EXIT_MS);
      return () => window.clearTimeout(timer);
    }
  }, [open, shouldRender]);

  useEffect(() => {
    if (!shouldRender) return;
    let raf = 0;
    const loop = () => {
      const m = getMeterSnapshot();
      if (subBarRef.current) subBarRef.current.style.transform = `scaleX(${Math.max(0.02, m.sub)})`;
      if (midBarRef.current) midBarRef.current.style.transform = `scaleX(${Math.max(0.02, m.mid)})`;
      if (highBarRef.current) highBarRef.current.style.transform = `scaleX(${Math.max(0.02, m.high)})`;
      if (liveDbTextRef.current) {
        const liveDb = computeLiveMusicScaledDb({
          maxPossibleDB: ampPower?.maxPossibleDB ?? 0,
          meter: m,
          isPlaying: mixer.isPlaying,
          bassBoostActive: mixer.subBoost,
          headroomOutputScale: ampPower?.headroomOutputScale ?? 1,
        });
        liveDbTextRef.current.textContent = `${liveDb.toFixed(1)} dB`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [shouldRender, getMeterSnapshot, ampPower?.maxPossibleDB, ampPower?.headroomOutputScale, mixer.isPlaying, mixer.subBoost]);

  const eqGains = useMemo(() => sanitizeEqCurveGains(mixer.eqCurveGains), [mixer.eqCurveGains]);

  if (!shouldRender) return null;

  const currentTrack =
    mixer.trackId === 'custom'
      ? mixer.customTrackName ||
        pickLangText(lang, {
          th: 'ไฟล์เพลงที่อัปโหลด',
          en: 'Uploaded Audio File',
          my: 'တင်ထားသော အသံဖိုင်',
          id: 'File Audio Unggahan',
          km: 'ឯកសារសំឡេងដែលបានបង្ហោះ',
        })
      : MUSIC_TRACKS.find((tr) => tr.id === mixer.trackId)?.title ?? 'Macarena Sound Check';

  const bandMuted = (band: 'low' | 'mid' | 'high') => mixer.manualOpenBands?.[band] === false;

  const handleToggleBandMute = (band: 'low' | 'mid' | 'high') => {
    const currentlyMuted = bandMuted(band);
    onChangeMixer({
      ...mixer,
      manualOpenBands: {
        ...(mixer.manualOpenBands ?? {}),
        [band]: currentlyMuted ? true : false,
      },
    });
  };

  const handleChangeEqBand = (idx: number, gainDb: number) => {
    const nextGains = [...eqGains];
    nextGains[idx] = Math.max(-12, Math.min(12, Math.round(gainDb * 2) / 2));
    onChangeMixer({ ...mixer, eqCurveGains: nextGains });
  };

  const handleResetEqCurve = () => {
    onChangeMixer({ ...mixer, eqCurveGains: [...DEFAULT_EQ_CURVE_GAINS] });
  };

  const handleApplyEqPreset = (preset: EqCurvePreset) => {
    onChangeMixer({ ...mixer, eqCurveGains: sanitizeEqCurveGains(preset.gains) });
    setPresetFeedback(
      `${pickLangText(lang, {
        th: 'โหลดพรีเซ็ต',
        en: 'Loaded preset',
        my: 'Preset ဖွင့်ပြီး',
        id: 'Preset dimuat',
        km: 'បានផ្ទុកការកំណត់',
      })} "${preset.name}"`,
    );
    window.setTimeout(() => setPresetFeedback(null), 1800);
  };

  const handleSaveEqPreset = () => {
    const res = saveEqCurvePreset(presetNameDraft, eqGains);
    if (!res.ok) {
      setPresetFeedback(
        res.reason ||
          pickLangText(lang, {
            th: 'กรุณาตั้งชื่อกราฟ EQ',
            en: 'Please name your EQ preset',
            my: 'EQ အမည်ထည့်ပါ',
            id: 'Harap beri nama preset EQ',
            km: 'សូមដាក់ឈ្មោះក្រាហ្វ EQ',
          }),
      );
      window.setTimeout(() => setPresetFeedback(null), 2000);
      return;
    }
    setSavedPresets(res.presets);
    setPresetNameDraft('');
    setPresetFeedback(`${t(lang, 'mixerEqSavedNotice')}: ${res.saved?.name ?? ''}`);
    window.setTimeout(() => setPresetFeedback(null), 2200);
  };

  const handleDeleteEqPreset = (presetId: string) => {
    const next = deleteEqCurvePreset(presetId);
    setSavedPresets(next);
  };

  const baseSpeakerDB = mixer.baseSpeakerDB ?? DEFAULT_BASE_SPEAKER_DB;
  const speakerStackMultiplier = mixer.speakerStackMultiplier ?? DEFAULT_SPEAKER_STACK_MULTIPLIER;
  const ampStatusLabel = ampPower
    ? ampPower.placedAmpCount > 0 && ampPower.ampCount === 0
      ? t(lang, 'mixerAmpLoadUnassigned')
      : ampPower.ampStackDistortion > 0.15
        ? t(lang, 'mixerAmpLoadStackOverdrive')
        : ampPower.dominantLoadZone === 'severe_clip'
          ? t(lang, 'mixerAmpLoadSevereClip')
          : ampPower.dominantLoadZone === 'overdrive'
            ? t(lang, 'mixerAmpLoadOverdrive')
            : ampPower.dominantLoadZone === 'optimal'
              ? t(lang, 'mixerAmpLoadOptimal')
              : t(lang, 'mixerAmpLoadUnderpowered')
    : null;

  const activePresetMatch = [...FACTORY_EQ_PRESETS, ...savedPresets].find((p) =>
    p.gains.every((g, i) => Math.abs(g - (eqGains[i] ?? 0)) < 0.05),
  );

  return (
    <div
      data-testid="mixer-panel"
      data-tablet-state={isClosing ? 'closing' : 'open'}
      className={`fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/75 p-1.5 sm:p-4 overflow-hidden ${
        isClosing ? 'tablet-backdrop-close' : 'tablet-backdrop-open'
      }`}
      onClick={onClose}
    >
      {/* Pro Digital Mixer Tablet Outer Bezel */}
      <div
        className={`relative w-full ${
          compactMobile
            ? 'max-w-[780px] max-h-[95dvh] rounded-[20px] p-1.5'
            : 'max-w-[1040px] max-h-[92dvh] rounded-[28px] p-2.5 sm:p-3'
        } bg-gradient-to-b from-[#252d3c] via-[#151b26] to-[#0e121b] border border-slate-500/45 shadow-[0_28px_84px_rgba(0,0,0,0.9)] flex flex-col ${
          isClosing ? 'tablet-sheet-close' : 'tablet-sheet-open'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Tablet Hardware Bezel Strip */}
        <div className="flex items-center justify-between px-3 pb-1.5 pt-0.5 text-[10px] text-slate-400 select-none">
          <div className="flex items-center gap-2 font-mono-num">
            <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
              <Sliders className="w-3 h-3" />
              <span>PRO DSP MIXER TAB</span>
            </span>
            <span className="hidden sm:inline text-slate-500">·</span>
            <span className="hidden sm:inline text-slate-400">
              {speakerCount} {t(lang, 'hudSpeakersUnit')} · {ampTotalWatts.toLocaleString()}W · {splDb.toFixed(0)} dB
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#090c12] border border-slate-500/60 flex items-center justify-center">
              <span className="w-1 h-1 rounded-full bg-emerald-400/75" />
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
          </div>
          <div className="flex items-center gap-2 font-mono-num">
            <Wifi className="w-3 h-3 text-sky-400" />
            <span className="text-slate-300">
              {listenZone.toUpperCase()} {Math.round(listenGain * 100)}%
            </span>
          </div>
        </div>

        {/* Inner Tablet Screen */}
        <div
          className={`flex-1 min-h-0 flex flex-col bg-[#0b0f17] border border-white/10 overflow-hidden ${
            compactMobile ? 'rounded-[14px]' : 'rounded-[20px]'
          }`}
        >
          {/* Screen Top Header & Quick Transport */}
          <div
            className={`flex flex-wrap items-center justify-between border-b border-white/10 bg-[#101725] shrink-0 ${
              compactMobile ? 'px-3 py-2 gap-1.5' : 'px-4 sm:px-5 py-2.5 gap-2.5'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`${
                  compactMobile ? 'w-8 h-8' : 'w-9 h-9'
                } rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center shrink-0`}
              >
                <Sliders className={`${compactMobile ? 'w-4 h-4' : 'w-5 h-5'} text-emerald-400`} />
              </div>
              <div className="min-w-0">
                <h2
                  className={`font-display ${
                    compactMobile ? 'text-sm' : 'text-base sm:text-lg'
                  } font-bold text-slate-100 leading-tight truncate`}
                >
                  {t(lang, 'mixerTitle')}
                </h2>
                <p className="text-[11px] text-slate-400 truncate">
                  {currentTrack} · Gain x{loudnessGain.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => onChangeMixer({ ...mixer, isPlaying: !mixer.isPlaying })}
                className={`flex items-center gap-1 rounded-lg font-bold cursor-pointer transition-colors ${
                  compactMobile ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
                } ${
                  mixer.isPlaying
                    ? 'bg-emerald-500 text-[#0b0d11]'
                    : 'bg-amber-500 hover:bg-amber-400 text-[#0b0d11]'
                }`}
              >
                {mixer.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{mixer.isPlaying ? t(lang, 'musicPauseBtn') : t(lang, 'musicPlayBtn')}</span>
              </button>

              <button
                type="button"
                data-testid="mixer-sub-boost-toggle"
                onClick={() => onChangeMixer({ ...mixer, subBoost: !mixer.subBoost })}
                className={`flex items-center gap-1 rounded-lg border font-bold cursor-pointer transition-colors ${
                  compactMobile ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs'
                } ${
                  mixer.subBoost
                    ? 'bg-rose-600 text-white border-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.45)]'
                    : 'bg-[#171f2e] text-slate-300 border-white/10 hover:border-rose-400/50'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>{t(lang, 'mixerSubBoostBtn')}</span>
              </button>

              <button
                type="button"
                data-testid="mixer-cam-shake-toggle"
                onClick={onToggleCameraShakeBlur}
                className={`flex items-center gap-1 rounded-lg border font-semibold cursor-pointer transition-colors ${
                  compactMobile ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs'
                } ${
                  cameraShakeBlur
                    ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                    : 'bg-[#171f2e] text-slate-400 border-white/10'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t(lang, 'hudCamShake')}</span>
              </button>

              <button
                type="button"
                onClick={onOpenMusic}
                className={`flex items-center gap-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 font-semibold cursor-pointer ${
                  compactMobile ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs'
                }`}
              >
                <Music2 className="w-3.5 h-3.5" />
                <span>{t(lang, 'dockMusicBtn')}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label={t(lang, 'mixerCloseBtn')}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 border border-white/10 text-slate-300 hover:text-rose-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Tablet Workspace */}
          <div
            className={`flex-1 min-h-0 overflow-y-auto panel-scroll ${
              compactMobile ? 'p-2.5 space-y-2.5' : 'p-4 space-y-3.5'
            }`}
          >
            {/* Row 1: Rotary Knobs & Sliders (Master / Bass / Mid / Treble) + Live 3-Band VU */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              {/* 4-Channel Rotary Knobs + Sliders */}
              <div className="lg:col-span-8 rounded-2xl bg-[#111725] border border-white/10 p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t(lang, 'mixerTabControls')} · Master / Bass / Mid / Treble</span>
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {pickLangText(lang, {
                      th: 'หมุนปุ่มหรือเลื่อนสไลด์ได้ทั้งคู่',
                      en: 'Drag knobs or slide faders',
                      my: 'ခလုတ်လှည့်ခြင်း သို့ ဆွဲတင်ခြင်း နှစ်မျိုးလုံးသုံးနိုင်',
                      id: 'Putar kenop atau geser fader',
                      km: 'បង្វិលប៊ូតុង ឬរំកិលស្លាយទាំងពីរបាន',
                    })}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {/* Master Channel */}
                  <div className="rounded-xl bg-[#0b0f17] border border-amber-500/25 p-2.5 flex flex-col items-center gap-2">
                    <span className="text-[11px] font-bold text-amber-300 text-center truncate w-full">
                      {t(lang, 'mixerMaster')}
                    </span>
                    <RotaryKnob
                      label={t(lang, 'mixerMaster')}
                      value={mixer.masterVolume}
                      min={0}
                      max={1}
                      step={0.01}
                      defaultValue={0.85}
                      accentHex="#f59e0b"
                      displayValue={`${Math.round(mixer.masterVolume * 100)}%`}
                      testId="mixer-knob-master"
                      compact={compactMobile}
                      onChange={(val) => onChangeMixer({ ...mixer, masterVolume: val })}
                    />
                    <input
                      type="range"
                      aria-label={t(lang, 'mixerMaster')}
                      min={0}
                      max={1}
                      step={0.01}
                      value={mixer.masterVolume}
                      onChange={(e) => onChangeMixer({ ...mixer, masterVolume: parseFloat(e.target.value) })}
                      className="w-full studio-fader"
                    />
                  </div>

                  {/* Bass Channel */}
                  <div className="rounded-xl bg-[#0b0f17] border border-orange-500/25 p-2.5 flex flex-col items-center gap-2">
                    <div className="flex items-center justify-between w-full gap-1">
                      <span className="text-[11px] font-bold text-orange-300 truncate">
                        {t(lang, 'mixerBass')}
                      </span>
                      <button
                        type="button"
                        data-testid="mixer-band-toggle-low"
                        onClick={() => handleToggleBandMute('low')}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold border cursor-pointer ${
                          bandMuted('low')
                            ? 'bg-rose-600/80 text-white border-rose-400'
                            : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                        }`}
                      >
                        {bandMuted('low') ? 'OFF' : 'ON'}
                      </button>
                    </div>
                    <RotaryKnob
                      label={t(lang, 'mixerBass')}
                      value={mixer.bassGain}
                      min={-12}
                      max={12}
                      step={0.5}
                      defaultValue={0}
                      accentHex="#f97316"
                      displayValue={`${mixer.bassGain > 0 ? '+' : ''}${mixer.bassGain.toFixed(1)} dB`}
                      testId="mixer-knob-bass"
                      compact={compactMobile}
                      onChange={(val) => onChangeMixer({ ...mixer, bassGain: val })}
                    />
                    <input
                      type="range"
                      aria-label={t(lang, 'mixerBass')}
                      min={-12}
                      max={12}
                      step={0.5}
                      value={mixer.bassGain}
                      onChange={(e) => onChangeMixer({ ...mixer, bassGain: parseFloat(e.target.value) })}
                      className="w-full studio-fader"
                    />
                  </div>

                  {/* Mid Channel */}
                  <div className="rounded-xl bg-[#0b0f17] border border-emerald-500/25 p-2.5 flex flex-col items-center gap-2">
                    <div className="flex items-center justify-between w-full gap-1">
                      <span className="text-[11px] font-bold text-emerald-300 truncate">
                        {t(lang, 'mixerMid')}
                      </span>
                      <button
                        type="button"
                        data-testid="mixer-band-toggle-mid"
                        onClick={() => handleToggleBandMute('mid')}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold border cursor-pointer ${
                          bandMuted('mid')
                            ? 'bg-rose-600/80 text-white border-rose-400'
                            : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                        }`}
                      >
                        {bandMuted('mid') ? 'OFF' : 'ON'}
                      </button>
                    </div>
                    <RotaryKnob
                      label={t(lang, 'mixerMid')}
                      value={mixer.midGain}
                      min={-12}
                      max={12}
                      step={0.5}
                      defaultValue={0}
                      accentHex="#10b981"
                      displayValue={`${mixer.midGain > 0 ? '+' : ''}${mixer.midGain.toFixed(1)} dB`}
                      testId="mixer-knob-mid"
                      compact={compactMobile}
                      onChange={(val) => onChangeMixer({ ...mixer, midGain: val })}
                    />
                    <input
                      type="range"
                      aria-label={t(lang, 'mixerMid')}
                      min={-12}
                      max={12}
                      step={0.5}
                      value={mixer.midGain}
                      onChange={(e) => onChangeMixer({ ...mixer, midGain: parseFloat(e.target.value) })}
                      className="w-full studio-fader"
                    />
                  </div>

                  {/* Treble Channel */}
                  <div className="rounded-xl bg-[#0b0f17] border border-sky-500/25 p-2.5 flex flex-col items-center gap-2">
                    <div className="flex items-center justify-between w-full gap-1">
                      <span className="text-[11px] font-bold text-sky-300 truncate">
                        {t(lang, 'mixerTreble')}
                      </span>
                      <button
                        type="button"
                        data-testid="mixer-band-toggle-high"
                        onClick={() => handleToggleBandMute('high')}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold border cursor-pointer ${
                          bandMuted('high')
                            ? 'bg-rose-600/80 text-white border-rose-400'
                            : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                        }`}
                      >
                        {bandMuted('high') ? 'OFF' : 'ON'}
                      </button>
                    </div>
                    <RotaryKnob
                      label={t(lang, 'mixerTreble')}
                      value={mixer.trebleGain}
                      min={-12}
                      max={12}
                      step={0.5}
                      defaultValue={0}
                      accentHex="#38bdf8"
                      displayValue={`${mixer.trebleGain > 0 ? '+' : ''}${mixer.trebleGain.toFixed(1)} dB`}
                      testId="mixer-knob-treble"
                      compact={compactMobile}
                      onChange={(val) => onChangeMixer({ ...mixer, trebleGain: val })}
                    />
                    <input
                      type="range"
                      aria-label={t(lang, 'mixerTreble')}
                      min={-12}
                      max={12}
                      step={0.5}
                      value={mixer.trebleGain}
                      onChange={(e) => onChangeMixer({ ...mixer, trebleGain: parseFloat(e.target.value) })}
                      className="w-full studio-fader"
                    />
                  </div>
                </div>
              </div>

              {/* Live 3-Band VU Meter + Custom Bass Boost */}
              <div className="lg:col-span-4 rounded-2xl bg-[#111725] border border-white/10 p-3 flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-200">Live 3-Band VU Meter</span>
                    <span className="font-mono-num text-[11px] text-amber-300 font-bold">
                      {splDb.toFixed(1)} dB SPL
                    </span>
                  </div>
                  <div className="space-y-2">
                    {[
                      { label: 'SUB', ref: subBarRef, grad: 'from-emerald-400 via-amber-400 to-rose-500' },
                      { label: 'MID', ref: midBarRef, grad: 'from-emerald-400 via-cyan-400 to-amber-400' },
                      { label: 'HIGH', ref: highBarRef, grad: 'from-sky-400 via-indigo-400 to-rose-400' },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center gap-2">
                        <span className="w-9 text-[10px] font-mono-num font-bold text-slate-400">
                          {row.label}
                        </span>
                        <div className="flex-1 h-2.5 rounded bg-[#080c13] border border-white/10 overflow-hidden">
                          <div
                            ref={row.ref}
                            className={`h-full origin-left bg-gradient-to-r ${row.grad}`}
                            style={{ transform: 'scaleX(0.03)' }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Custom Heavy Bass Boost Slider (if unlocked) */}
                <div className="rounded-xl bg-[#0b0f17] border border-white/10 p-2.5">
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-bold text-rose-300 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" />
                      <span>Custom Bass Boost</span>
                    </span>
                    {mixer.customBassBoostUnlocked ? (
                      <span className="font-mono-num text-rose-200 font-bold">
                        Lv.{(mixer.customBassBoostLevel ?? 0).toFixed(0)} / 10
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                        <Lock className="w-3 h-3" />
                        <span>
                          {pickLangText(lang, {
                            th: 'ล็อก (ซื้อในร้าน)',
                            en: 'Locked (Store)',
                            my: 'ပိတ်ထား (ဆိုင်တွင်ဝယ်)',
                            id: 'Terkunci (Toko)',
                            km: 'ជាប់សោ (ទិញក្នុងហាង)',
                          })}
                        </span>
                      </span>
                    )}
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={1}
                    disabled={!mixer.customBassBoostUnlocked}
                    value={mixer.customBassBoostUnlocked ? (mixer.customBassBoostLevel ?? 0) : 0}
                    onChange={(e) =>
                      onChangeMixer({ ...mixer, customBassBoostLevel: parseInt(e.target.value, 10) })
                    }
                    className={`w-full studio-fader ${!mixer.customBassBoostUnlocked ? 'opacity-40 cursor-not-allowed' : ''}`}
                  />
                </div>
              </div>
            </div>

            {/* Row 2: Interactive 7-Band Frequency EQ Curve Graph & Saveable Presets */}
            <div className="rounded-2xl bg-[#111725] border border-cyan-500/35 p-3 sm:p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-cyan-200 flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-cyan-400" />
                    <span>{t(lang, 'mixerEqGraphTitle')}</span>
                    {activePresetMatch && (
                      <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-[10px] text-cyan-200">
                        {activePresetMatch.name}
                      </span>
                    )}
                  </h3>
                  <p className="text-[10px] sm:text-[11px] text-slate-400">{t(lang, 'mixerEqGraphHint')}</p>
                </div>

                <button
                  type="button"
                  data-testid="eq-curve-reset-btn"
                  onClick={handleResetEqCurve}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#192234] hover:bg-[#233049] border border-white/10 text-slate-200 text-[11px] font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t(lang, 'mixerEqResetBtn')}</span>
                </button>
              </div>

              {/* Interactive Draggable SVG Frequency Curve */}
              <EqCurveGraph
                gains={eqGains}
                compact={compactMobile}
                onChangeBand={handleChangeEqBand}
                onResetBand={(idx) => handleChangeEqBand(idx, 0)}
              />

              {/* Save Custom EQ Curve Preset Bar */}
              <div
                data-testid="eq-preset-bar"
                className="flex flex-wrap items-center justify-between gap-2 pt-1"
              >
                <div className="flex items-center gap-1.5 flex-1 min-w-[220px]">
                  <BookmarkPlus className="w-4 h-4 text-amber-400 shrink-0" />
                  <input
                    type="text"
                    data-testid="eq-preset-name-input"
                    value={presetNameDraft}
                    maxLength={24}
                    onChange={(e) => setPresetNameDraft(e.target.value.slice(0, 24))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveEqPreset();
                      }
                    }}
                    placeholder={t(lang, 'mixerEqPresetNamePlaceholder')}
                    className="flex-1 min-w-[140px] rounded-lg bg-[#0a0f18] border border-slate-600/50 focus:border-cyan-400 focus:outline-none px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    data-testid="eq-preset-save-btn"
                    onClick={handleSaveEqPreset}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#07111a] text-xs font-bold cursor-pointer shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{t(lang, 'mixerEqSavePresetBtn')}</span>
                  </button>
                </div>

                {presetFeedback && (
                  <span
                    data-testid="eq-preset-feedback"
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-[11px] font-semibold text-emerald-200"
                  >
                    {presetFeedback}
                  </span>
                )}
              </div>

              {/* Factory & Saved Custom EQ Presets List */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[10px] font-semibold text-slate-400 mr-1">
                  {t(lang, 'mixerEqPresetsTitle')}:
                </span>
                {FACTORY_EQ_PRESETS.map((preset) => {
                  const isActive = activePresetMatch?.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`eq-preset-${preset.id}`}
                      onClick={() => handleApplyEqPreset(preset)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-amber-500 text-[#0b0d11] border-amber-300'
                          : 'bg-[#0c111c] hover:bg-[#192234] text-slate-200 border-white/10'
                      }`}
                    >
                      {preset.name}
                    </button>
                  );
                })}
                {savedPresets.map((preset) => {
                  const isActive = activePresetMatch?.id === preset.id;
                  return (
                    <div
                      key={preset.id}
                      data-testid={`eq-saved-preset-${preset.id}`}
                      className={`inline-flex items-center rounded-lg border overflow-hidden ${
                        isActive
                          ? 'bg-cyan-500 text-[#07111a] border-cyan-300'
                          : 'bg-[#122030] text-cyan-100 border-cyan-500/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleApplyEqPreset(preset)}
                        className="px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                      >
                        ★ {preset.name}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${preset.name}`}
                        onClick={() => handleDeleteEqPreset(preset.id)}
                        className={`px-1.5 py-1 border-l cursor-pointer ${
                          isActive
                            ? 'border-black/20 hover:bg-black/15 text-[#07111a]'
                            : 'border-cyan-500/30 hover:bg-rose-500/30 text-cyan-200 hover:text-rose-200'
                        }`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Row 3: 3-Way Crossover + Power Amp Headroom + Speaker dB Ceiling */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {/* 3-Way Crossover Card */}
              <div className="rounded-2xl bg-[#111725] border border-white/10 p-3 space-y-2.5">
                <div className="text-xs font-bold text-slate-200">3-Way Crossover DSP</div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300">{t(lang, 'mixerSubXover')}</span>
                    <span className="font-mono-num text-amber-300 font-bold">{mixer.subCrossoverHz} Hz</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={220}
                    step={5}
                    value={mixer.subCrossoverHz}
                    onChange={(e) => onChangeMixer({ ...mixer, subCrossoverHz: parseInt(e.target.value, 10) })}
                    className="w-full studio-fader"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300">{t(lang, 'mixerHighXover')}</span>
                    <span className="font-mono-num text-sky-300 font-bold">{mixer.highCrossoverHz} Hz</span>
                  </div>
                  <input
                    type="range"
                    min={1800}
                    max={7500}
                    step={100}
                    value={mixer.highCrossoverHz}
                    onChange={(e) => onChangeMixer({ ...mixer, highCrossoverHz: parseInt(e.target.value, 10) })}
                    className="w-full studio-fader"
                  />
                </div>
              </div>

              {/* Power Amp Headroom Card */}
              <div
                data-testid="amp-headroom-card"
                className="rounded-2xl bg-[#111725] border border-white/10 p-3 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t(lang, 'mixerAmpHeadroomTitle')}</span>
                  </span>
                  <span className="font-mono-num text-[11px] text-emerald-300 font-bold">
                    {ampPower ? `${ampPower.ampTotalWatts.toLocaleString()}W` : `${ampTotalWatts.toLocaleString()}W`}
                  </span>
                </div>

                {ampPower && ampStatusLabel ? (
                  <div className="space-y-1.5 text-[11px]">
                    <div className="px-2 py-1 rounded-lg bg-[#0b0f17] border border-white/10 text-slate-200 font-semibold">
                      {ampStatusLabel}
                    </div>
                    <div className="grid grid-cols-4 gap-1 text-center font-mono-num text-[10px]">
                      {(['Low', 'Mid', 'Horn', 'High'] as const).map((band) => (
                        <div key={band} className="rounded bg-[#0b0f17] border border-white/10 p-1">
                          <div className="text-slate-400">{band}</div>
                          <div className="text-amber-300 font-bold">{ampPower.ampTotals[band]}W</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    {pickLangText(lang, {
                      th: 'วางเพาเวอร์แอมป์เพื่อดูโหลด RMS แยกย่าน',
                      en: 'Place a Power Amp to view per-band RMS load',
                      my: 'RMS ဝန်အားကြည့်ရန် Power Amp ချထားပါ',
                      id: 'Pasang Power Amp untuk melihat beban RMS per band',
                      km: 'ដាក់អាំភ្លី (Power Amp) ដើម្បីមើលបន្ទុក RMS តាមប្រេកង់',
                    })}
                  </p>
                )}
              </div>

              {/* Speaker dB & Log10 Stack Ceiling Card */}
              <div
                data-testid="speaker-db-card"
                className="rounded-2xl bg-[#111725] border border-white/10 p-3 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200">{t(lang, 'mixerSpeakerDbTitle')}</span>
                  <span ref={liveDbTextRef} className="font-mono-num text-emerald-300 font-bold">
                    0.0 dB
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono-num">
                  <div className="rounded bg-[#0b0f17] border border-white/10 px-2 py-1">
                    <span className="text-slate-400">Single: </span>
                    <span className="text-slate-100 font-bold">
                      {(ampPower?.loudestSingleSpeakerDB ?? 0).toFixed(1)} dB
                    </span>
                  </div>
                  <div className="rounded bg-[#0b0f17] border border-white/10 px-2 py-1">
                    <span className="text-slate-400">Max: </span>
                    <span className="text-amber-300 font-bold">
                      {(ampPower?.maxPossibleDB ?? 0).toFixed(1)} dB
                    </span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div>
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>{t(lang, 'mixerBaseSpeakerDbLabel')}</span>
                      <span className="font-mono-num text-slate-200">{baseSpeakerDB.toFixed(1)}</span>
                    </div>
                    <input
                      data-testid="base-speaker-db-slider"
                      type="range"
                      min={8}
                      max={30}
                      step={0.5}
                      value={baseSpeakerDB}
                      onChange={(e) => onChangeMixer({ ...mixer, baseSpeakerDB: parseFloat(e.target.value) })}
                      className="w-full studio-fader"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>{t(lang, 'mixerStackMultiplierLabel')}</span>
                      <span className="font-mono-num text-slate-200">{speakerStackMultiplier.toFixed(1)}</span>
                    </div>
                    <input
                      data-testid="stack-multiplier-slider"
                      type="range"
                      min={0.5}
                      max={10}
                      step={0.1}
                      value={speakerStackMultiplier}
                      onChange={(e) =>
                        onChangeMixer({ ...mixer, speakerStackMultiplier: parseFloat(e.target.value) })
                      }
                      className="w-full studio-fader"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Tablet Home Indicator Bar */}
        <div className="flex items-center justify-center pt-1.5 pb-0.5">
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'mixerCloseBtn')}
            className="w-24 h-1 rounded-full bg-slate-500/60 hover:bg-emerald-400/80 transition-colors cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};
