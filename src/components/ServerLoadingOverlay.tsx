import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  Music2,
  Type,
  Wind,
  X,
} from './Icons';
import { t } from '../game/i18n';
import type { LanguageCode } from '../game/types';
import {
  SERVER_SPLASH_IMAGE_URL,
  computeServerLoadProgress,
  formatLoadingElapsed,
  type AssetLoadCategoryKey,
  type ServerLoadState,
} from '../game/worldLoader';

interface ServerLoadingOverlayProps {
  lang: LanguageCode;
  compactMobile?: boolean;
  loadState: ServerLoadState;
  onCancel: () => void;
}

export const ServerLoadingOverlay: React.FC<ServerLoadingOverlayProps> = ({
  lang,
  compactMobile = false,
  loadState,
  onCancel,
}) => {
  if (loadState.phase === 'idle' || loadState.phase === 'ready') {
    return null;
  }

  if (loadState.phase === 'streaming_world') {
    const pct = Math.max(0, Math.min(100, Math.round(loadState.streamProgress01 * 100)));
    return (
      <div
        data-testid="world-streaming-hud"
        className={`fixed inset-x-0 z-40 flex flex-col items-center pointer-events-none ${
          compactMobile ? 'top-2.5 px-2' : 'top-5 px-4'
        }`}
      >
        <div
          className={`w-full max-w-xl rounded-xl bg-[#0a0e16]/88 backdrop-blur-md border border-sky-400/40 shadow-2xl ${
            compactMobile ? 'px-3 py-2 space-y-1.5' : 'px-5 py-3.5 space-y-2.5'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Layers className="w-4 h-4 text-sky-400 shrink-0 animate-pulse" />
              <div className="min-w-0">
                <p className={`${compactMobile ? 'text-xs' : 'text-sm'} font-bold text-white truncate`}>
                  {t(lang, 'serverLoadStreamingTitle')}
                </p>
                <p className="text-[11px] text-sky-300/90 font-mono-num">
                  {t(lang, 'serverLoadStreamingWave')}: {loadState.streamWaveIndex} / {loadState.streamWaveTotal} ({pct}%)
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/45 px-2.5 py-1 text-[10px] font-semibold text-emerald-200">
              <Wind className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
              <span>{t(lang, 'serverLoadAmbientActive')}</span>
            </span>
          </div>

          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-400 transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  // Phase 1: Full-screen Splash Image + Asset Loading Progress + Extended Duration Timer
  const overallPct = Math.max(0, Math.min(100, Math.round(computeServerLoadProgress(loadState) * 100)));
  const elapsedLabel = formatLoadingElapsed(loadState.elapsedMs);

  const categoryRows: Array<{
    key: AssetLoadCategoryKey;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'server',
      label: loadState.categories.server.done ? t(lang, 'serverLoadConnected') : 'Server',
      icon: <Globe className="w-3.5 h-3.5" />,
    },
    {
      key: 'fonts',
      label: t(lang, 'serverLoadFonts'),
      icon: <Type className="w-3.5 h-3.5" />,
    },
    {
      key: 'images',
      label: t(lang, 'serverLoadImages'),
      icon: <ImageIcon className="w-3.5 h-3.5" />,
    },
    {
      key: 'audio',
      label: t(lang, 'serverLoadAudio'),
      icon: <Music2 className="w-3.5 h-3.5" />,
    },
    {
      key: 'world',
      label: t(lang, 'serverLoadWorldObjects'),
      icon: <Layers className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div
      data-testid="server-loading-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'serverLoadConnecting')}
      className="fixed inset-0 z-50 bg-[#060910] flex flex-col justify-end overflow-hidden"
    >
      {/* Full-screen Splash Backdrop */}
      <img
        src={SERVER_SPLASH_IMAGE_URL}
        alt={t(lang, 'serverLoadConnecting')}
        data-testid="server-loading-splash"
        className="absolute inset-0 w-full h-full object-cover object-center select-none"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#05080f] via-[#05080f]/45 to-black/25 pointer-events-none" />

      {/* Bottom Frosted Progress & Elapsed Timer Panel */}
      <div className={`relative z-10 w-full max-w-4xl mx-auto ${compactMobile ? 'p-2.5 pb-3' : 'p-6 pb-7'}`}>
        <div
          className={`rounded-2xl bg-[#090d16]/90 backdrop-blur-md border border-white/15 shadow-2xl ${
            compactMobile ? 'p-3 space-y-2' : 'p-5 space-y-3.5'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
                <h2 className={`${compactMobile ? 'text-sm' : 'text-lg'} font-display font-bold text-white truncate`}>
                  {t(lang, 'serverLoadConnecting')}
                </h2>
              </div>
              <p className="text-xs text-slate-300 mt-0.5 truncate">
                <span className="font-semibold text-amber-300">{loadState.targetServerName || 'Server'}</span>
                {loadState.targetEndpoint ? (
                  <span className="ml-2 font-mono-num text-slate-400">{loadState.targetEndpoint}</span>
                ) : null}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                data-testid="server-load-elapsed"
                className="flex items-center gap-1.5 rounded-lg bg-[#141a26] border border-white/10 px-2.5 py-1.5 text-xs font-mono-num text-sky-200"
              >
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                <span>{t(lang, 'serverLoadElapsed')}:</span>
                <span className="font-bold text-white">{elapsedLabel}</span>
              </div>
              <button
                type="button"
                data-testid="server-load-cancel-btn"
                onClick={onCancel}
                aria-label={t(lang, 'serverLoadCancelBtn')}
                className="flex items-center gap-1 rounded-lg bg-rose-900/70 hover:bg-rose-800 border border-rose-400/40 px-2.5 py-1.5 text-xs font-semibold text-rose-100 cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t(lang, 'serverLoadCancelBtn')}</span>
              </button>
            </div>
          </div>

          {loadState.errorMessage && (
            <div className="flex items-center gap-2 rounded-lg bg-rose-950/80 border border-rose-500/50 px-3 py-2 text-xs text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="flex-1">{loadState.errorMessage}</span>
            </div>
          )}

          {/* Overall Progress Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-300">{t(lang, 'serverLoadAssets')}</span>
              <span className="font-mono-num font-bold text-amber-300">{overallPct}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 via-pink-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>

          {/* 5 Asset Category Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {categoryRows.map((row) => {
              const cat = loadState.categories[row.key];
              return (
                <div
                  key={row.key}
                  className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] ${
                    cat.done
                      ? 'bg-emerald-950/50 border-emerald-500/45 text-emerald-200'
                      : 'bg-[#121824]/90 border-white/10 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={cat.done ? 'text-emerald-400' : 'text-amber-400'}>{row.icon}</span>
                    <span className="truncate font-medium">{row.label}</span>
                  </div>
                  {cat.done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <span className="font-mono-num text-[10px] text-slate-400 shrink-0">
                      {cat.loaded}/{cat.total}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            {t(lang, 'serverLoadLongWaitNote')}
          </p>
        </div>
      </div>
    </div>
  );
};
