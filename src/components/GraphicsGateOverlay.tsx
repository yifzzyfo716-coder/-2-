import React, { useEffect, useState } from 'react';
import { Check, Lock, Monitor, Sparkles, Zap } from './Icons';
import { t } from '../game/i18n';
import {
  classifyResponsiveModalLayout,
  readLiveViewportDimensions,
  type ResponsiveModalLayout,
} from '../game/inputHelpers';
import type { LanguageCode, StartupGraphicsTier } from '../game/types';

interface GraphicsGateOverlayProps {
  lang: LanguageCode;
  initialTier?: StartupGraphicsTier;
  modalLayout?: ResponsiveModalLayout;
  onConfirm: (tier: StartupGraphicsTier) => void;
}

export const GraphicsGateOverlay: React.FC<GraphicsGateOverlayProps> = ({
  lang,
  initialTier = 'max',
  modalLayout,
  onConfirm,
}) => {
  const [selectedTier, setSelectedTier] = useState<StartupGraphicsTier>(initialTier);
  const [fallbackLayout, setFallbackLayout] = useState<ResponsiveModalLayout>(() => {
    const dims = readLiveViewportDimensions();
    return classifyResponsiveModalLayout(dims.width, dims.height);
  });

  useEffect(() => {
    if (modalLayout) return;
    const sync = () => {
      const dims = readLiveViewportDimensions();
      setFallbackLayout(classifyResponsiveModalLayout(dims.width, dims.height));
    };
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    window.visualViewport?.addEventListener('resize', sync);
    sync();
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      window.visualViewport?.removeEventListener('resize', sync);
    };
  }, [modalLayout]);

  const layout = modalLayout ?? fallbackLayout;
  const isMobile = layout.tier === 'mobile';
  const isTablet = layout.tier === 'tablet';
  const isShortLandscape = isMobile && layout.isShortLandscape;

  const cardWidthClass = isShortLandscape
    ? 'max-w-[470px]'
    : isMobile
      ? 'max-w-[300px]'
      : isTablet
        ? 'max-w-[420px]'
        : 'max-w-[480px]';

  return (
    <div
      data-testid="graphics-gate-overlay"
      data-ui-tier={layout.tier}
      data-short-landscape={isShortLandscape ? '1' : '0'}
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'graphicsGateTitle')}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#070a10]/90 select-none ${
        isMobile ? 'p-2' : isTablet ? 'p-3.5' : 'p-4'
      }`}
    >
      <div
        data-testid="graphics-gate-card"
        className={`w-full ${cardWidthClass} max-h-[92dvh] flex flex-col rounded-xl bg-[#101520] border border-amber-400/45 shadow-2xl overflow-hidden transition-[max-width] duration-150`}
      >
        {/* Header */}
        <div
          className={`flex items-center bg-[#151c2b] border-b border-white/10 shrink-0 ${
            isMobile ? 'gap-2 px-3 py-2' : isTablet ? 'gap-2.5 px-4 py-3' : 'gap-3 px-5 py-3.5'
          }`}
        >
          <div
            className={`rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0 ${
              isMobile ? 'w-7 h-7' : isTablet ? 'w-9 h-9' : 'w-10 h-10'
            }`}
          >
            <Monitor className={`${isMobile ? 'w-3.5 h-3.5' : isTablet ? 'w-4 h-4' : 'w-5 h-5'} text-amber-400`} />
          </div>
          <div className="min-w-0">
            <h1
              className={`font-display font-bold text-white leading-tight truncate ${
                isMobile ? 'text-xs' : isTablet ? 'text-base' : 'text-lg'
              }`}
            >
              {t(lang, 'graphicsGateTitle')}
            </h1>
            <p className={`text-slate-300 leading-snug ${isMobile ? 'text-[10px] mt-0.5' : 'text-xs mt-0.5'}`}>
              {t(lang, 'graphicsGateSubtitle')}
            </p>
          </div>
        </div>

        {/* Graphics Tier Cards: Low vs Max */}
        <div
          className={`overflow-y-auto panel-scroll ${
            isMobile ? 'p-2.5 space-y-2' : isTablet ? 'p-4 space-y-2.5' : 'p-5 space-y-3'
          }`}
        >
          <div className={isShortLandscape ? 'grid grid-cols-2 gap-2' : isMobile ? 'space-y-1.5' : 'space-y-2.5'}>
            <button
              type="button"
              data-testid="graphics-option-low"
              aria-pressed={selectedTier === 'low'}
              onClick={() => setSelectedTier('low')}
              className={`w-full flex items-center justify-between rounded-lg border-2 text-left transition-all cursor-pointer ${
                isMobile ? 'gap-2 p-2' : isTablet ? 'gap-3 p-3' : 'gap-3.5 p-3.5'
              } ${
                selectedTier === 'low'
                  ? 'bg-emerald-500/18 border-emerald-400 shadow-lg'
                  : 'bg-[#161c29] border-white/10 hover:border-white/25'
              }`}
            >
              <div className={`flex items-center min-w-0 ${isMobile ? 'gap-2' : 'gap-3'}`}>
                <div
                  className={`rounded-md bg-[#0d121c] border border-white/15 flex items-center justify-center text-emerald-300 shrink-0 ${
                    isMobile ? 'w-7 h-7' : isTablet ? 'w-9 h-9' : 'w-11 h-11'
                  }`}
                >
                  <Zap className={isMobile ? 'w-3.5 h-3.5' : 'w-5 h-5'} />
                </div>
                <div className="min-w-0">
                  <p
                    className={`font-display font-bold text-white leading-tight ${
                      isMobile ? 'text-xs' : isTablet ? 'text-sm' : 'text-base'
                    }`}
                  >
                    {t(lang, 'graphicsLowLabel')}
                  </p>
                  <p
                    className={`text-slate-300 leading-snug ${
                      isMobile ? 'text-[10px] mt-0.5 line-clamp-2' : 'text-xs mt-0.5'
                    }`}
                  >
                    {t(lang, 'graphicsLowSub')}
                  </p>
                </div>
              </div>
              <div
                className={`rounded-full flex items-center justify-center border shrink-0 ${
                  isMobile ? 'w-4 h-4' : isTablet ? 'w-5 h-5' : 'w-6 h-6'
                } ${
                  selectedTier === 'low'
                    ? 'bg-emerald-400 border-emerald-200 text-[#0b0d11]'
                    : 'border-white/25 text-transparent'
                }`}
              >
                <Check className={`${isMobile ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} stroke-[3]`} />
              </div>
            </button>

            <button
              type="button"
              data-testid="graphics-option-max"
              aria-pressed={selectedTier === 'max'}
              onClick={() => setSelectedTier('max')}
              className={`w-full flex items-center justify-between rounded-lg border-2 text-left transition-all cursor-pointer ${
                isMobile ? 'gap-2 p-2' : isTablet ? 'gap-3 p-3' : 'gap-3.5 p-3.5'
              } ${
                selectedTier === 'max'
                  ? 'bg-amber-500/18 border-amber-400 shadow-lg'
                  : 'bg-[#161c29] border-white/10 hover:border-white/25'
              }`}
            >
              <div className={`flex items-center min-w-0 ${isMobile ? 'gap-2' : 'gap-3'}`}>
                <div
                  className={`rounded-md bg-[#0d121c] border border-white/15 flex items-center justify-center text-amber-300 shrink-0 ${
                    isMobile ? 'w-7 h-7' : isTablet ? 'w-9 h-9' : 'w-11 h-11'
                  }`}
                >
                  <Sparkles className={isMobile ? 'w-3.5 h-3.5' : 'w-5 h-5'} />
                </div>
                <div className="min-w-0">
                  <p
                    className={`font-display font-bold text-white leading-tight ${
                      isMobile ? 'text-xs' : isTablet ? 'text-sm' : 'text-base'
                    }`}
                  >
                    {t(lang, 'graphicsMaxLabel')}
                  </p>
                  <p
                    className={`text-slate-300 leading-snug ${
                      isMobile ? 'text-[10px] mt-0.5 line-clamp-2' : 'text-xs mt-0.5'
                    }`}
                  >
                    {t(lang, 'graphicsMaxSub')}
                  </p>
                </div>
              </div>
              <div
                className={`rounded-full flex items-center justify-center border shrink-0 ${
                  isMobile ? 'w-4 h-4' : isTablet ? 'w-5 h-5' : 'w-6 h-6'
                } ${
                  selectedTier === 'max'
                    ? 'bg-amber-400 border-amber-200 text-[#0b0d11]'
                    : 'border-white/25 text-transparent'
                }`}
              >
                <Check className={`${isMobile ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} stroke-[3]`} />
              </div>
            </button>
          </div>

          {/* Permanent Lock Notice */}
          <div
            className={`flex items-start gap-1.5 rounded-lg bg-rose-950/45 border border-rose-400/35 text-rose-200 ${
              isMobile ? 'px-2.5 py-1.5 text-[10px]' : 'px-3 py-2 text-xs'
            }`}
          >
            <Lock className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} text-rose-300 shrink-0 mt-0.5`} />
            <p className="leading-snug">{t(lang, 'graphicsLockNote')}</p>
          </div>
        </div>

        {/* Confirm Footer */}
        <div className={`shrink-0 ${isMobile ? 'px-2.5 pb-2.5 pt-0.5' : isTablet ? 'px-4 pb-4 pt-1' : 'px-5 pb-5 pt-1'}`}>
          <button
            type="button"
            data-testid="graphics-confirm-btn"
            onClick={() => onConfirm(selectedTier)}
            className={`w-full flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 active:translate-y-[1px] text-[#0b0d11] font-display font-bold tracking-wide shadow-[0_6px_22px_rgba(245,158,11,0.38)] transition-all cursor-pointer ${
              isMobile ? 'py-2 px-3 text-xs' : isTablet ? 'py-2.5 px-5 text-sm' : 'py-3 px-6 text-base'
            }`}
          >
            <Lock className={`${isMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} stroke-[2.6]`} />
            <span>{t(lang, 'graphicsConfirmBtn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
