import React, { useEffect, useState } from 'react';
import { Check, Languages } from './Icons';
import { t } from '../game/i18n';
import {
  classifyResponsiveModalLayout,
  readLiveViewportDimensions,
  type ResponsiveModalLayout,
} from '../game/inputHelpers';
import type { LanguageCode } from '../game/types';
import { LanguageFlagIcon } from './LanguageFlagIcon';

interface LanguageGateOverlayProps {
  initialLanguage: LanguageCode;
  modalLayout?: ResponsiveModalLayout;
  onConfirm: (lang: LanguageCode) => void;
}

export const LanguageGateOverlay: React.FC<LanguageGateOverlayProps> = ({
  initialLanguage,
  modalLayout,
  onConfirm,
}) => {
  const [selectedLang, setSelectedLang] = useState<LanguageCode>(initialLanguage);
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
    ? 'max-w-[560px]'
    : isMobile
      ? 'max-w-[310px]'
      : isTablet
        ? 'max-w-[440px]'
        : 'max-w-[500px]';

  const options: Array<{
    code: LanguageCode;
    testId: string;
    labelKey:
      | 'langThaiLabel'
      | 'langEnglishLabel'
      | 'langBurmeseLabel'
      | 'langIndonesianLabel'
      | 'langKhmerLabel';
    subKey:
      | 'langThaiSub'
      | 'langEnglishSub'
      | 'langBurmeseSub'
      | 'langIndonesianSub'
      | 'langKhmerSub';
    activeCard: string;
    activeCheck: string;
  }> = [
    {
      code: 'th',
      testId: 'lang-option-th',
      labelKey: 'langThaiLabel',
      subKey: 'langThaiSub',
      activeCard: 'bg-amber-500/18 border-amber-400 shadow-lg',
      activeCheck: 'bg-amber-400 border-amber-200 text-[#0b0d11]',
    },
    {
      code: 'en',
      testId: 'lang-option-en',
      labelKey: 'langEnglishLabel',
      subKey: 'langEnglishSub',
      activeCard: 'bg-sky-500/18 border-sky-400 shadow-lg',
      activeCheck: 'bg-sky-400 border-sky-200 text-[#0b0d11]',
    },
    {
      code: 'my',
      testId: 'lang-option-my',
      labelKey: 'langBurmeseLabel',
      subKey: 'langBurmeseSub',
      activeCard: 'bg-emerald-500/18 border-emerald-400 shadow-lg',
      activeCheck: 'bg-emerald-400 border-emerald-200 text-[#0b0d11]',
    },
    {
      code: 'id',
      testId: 'lang-option-id',
      labelKey: 'langIndonesianLabel',
      subKey: 'langIndonesianSub',
      activeCard: 'bg-rose-500/18 border-rose-400 shadow-lg',
      activeCheck: 'bg-rose-400 border-rose-200 text-[#0b0d11]',
    },
    {
      code: 'km',
      testId: 'lang-option-km',
      labelKey: 'langKhmerLabel',
      subKey: 'langKhmerSub',
      activeCard: 'bg-indigo-500/18 border-indigo-400 shadow-lg',
      activeCheck: 'bg-indigo-400 border-indigo-200 text-[#0b0d11]',
    },
  ];

  return (
    <div
      data-testid="language-gate-overlay"
      data-ui-tier={layout.tier}
      data-short-landscape={isShortLandscape ? '1' : '0'}
      role="dialog"
      aria-modal="true"
      aria-label={t(selectedLang, 'langGateTitle')}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#070a10]/88 select-none ${
        isMobile ? 'p-2' : isTablet ? 'p-3.5' : 'p-4'
      }`}
    >
      <div
        data-testid="language-gate-card"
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
            <Languages className={`${isMobile ? 'w-3.5 h-3.5' : isTablet ? 'w-4 h-4' : 'w-5 h-5'} text-amber-400`} />
          </div>
          <div className="min-w-0">
            <h1
              className={`font-display font-bold text-white leading-tight truncate ${
                isMobile ? 'text-xs' : isTablet ? 'text-base' : 'text-lg'
              }`}
            >
              {t(selectedLang, 'langGateTitle')}
            </h1>
            <p
              className={`text-slate-300 leading-snug ${
                isMobile ? 'text-[10px] mt-0.5' : 'text-xs mt-0.5'
              }`}
            >
              {t(selectedLang, 'langGateSubtitle')}
            </p>
          </div>
        </div>

        {/* Language Cards */}
        <div
          className={`overflow-y-auto panel-scroll ${
            isShortLandscape
              ? 'p-2.5 grid grid-cols-5 gap-1.5'
              : isMobile
                ? 'p-2.5 space-y-1.5'
                : isTablet
                  ? 'p-3.5 space-y-2'
                  : 'p-4 space-y-2'
          }`}
        >
          {options.map((opt) => {
            const active = selectedLang === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                data-testid={opt.testId}
                aria-pressed={active}
                onClick={() => setSelectedLang(opt.code)}
                className={`w-full rounded-lg border-2 transition-all cursor-pointer ${
                  isShortLandscape
                    ? 'flex flex-col items-center justify-between gap-1.5 p-2 text-center'
                    : isMobile
                      ? 'flex items-center justify-between gap-2 p-2 text-left'
                      : isTablet
                        ? 'flex items-center justify-between gap-3 p-3 text-left'
                        : 'flex items-center justify-between gap-3.5 p-3.5 text-left'
                } ${active ? opt.activeCard : 'bg-[#161c29] border-white/10 hover:border-white/25'}`}
              >
                <div
                  className={
                    isShortLandscape
                      ? 'flex flex-col items-center gap-1 min-w-0'
                      : `flex items-center min-w-0 ${isMobile ? 'gap-2' : 'gap-3'}`
                  }
                >
                  <div
                    className={`rounded-md bg-[#0d121c] border border-white/15 flex items-center justify-center shrink-0 ${
                      isMobile ? 'w-8 h-7' : isTablet ? 'w-10 h-9' : 'w-12 h-10'
                    }`}
                  >
                    <LanguageFlagIcon
                      lang={opt.code}
                      className={`rounded-[2px] shadow border border-white/25 ${
                        isMobile ? 'w-5 h-3.5' : isTablet ? 'w-7 h-4.5' : 'w-8 h-5'
                      }`}
                    />
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`font-display font-bold text-white leading-tight ${
                        isMobile ? 'text-xs' : isTablet ? 'text-sm' : 'text-base'
                      }`}
                    >
                      {t(selectedLang, opt.labelKey)}
                    </p>
                    {!isShortLandscape && (
                      <p
                        className={`text-slate-300 leading-snug ${
                          isMobile ? 'text-[10px] mt-0.5 line-clamp-1' : 'text-xs mt-0.5'
                        }`}
                      >
                        {t(selectedLang, opt.subKey)}
                      </p>
                    )}
                  </div>
                </div>
                <div
                  className={`rounded-full flex items-center justify-center border shrink-0 ${
                    isMobile ? 'w-4 h-4' : isTablet ? 'w-5 h-5' : 'w-6 h-6'
                  } ${active ? opt.activeCheck : 'border-white/25 text-transparent'}`}
                >
                  <Check className={`${isMobile ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} stroke-[3]`} />
                </div>
              </button>
            );
          })}
        </div>

        {/* Confirm Footer */}
        <div className={`shrink-0 ${isMobile ? 'px-2.5 pb-2.5 pt-0.5' : isTablet ? 'px-4 pb-4 pt-1' : 'px-5 pb-5 pt-1'}`}>
          <button
            type="button"
            data-testid="lang-confirm-btn"
            onClick={() => onConfirm(selectedLang)}
            className={`w-full flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 active:translate-y-[1px] text-[#0b0d11] font-display font-bold tracking-wide shadow-[0_6px_22px_rgba(245,158,11,0.38)] transition-all cursor-pointer ${
              isMobile ? 'py-2 px-3 text-xs' : isTablet ? 'py-2.5 px-5 text-sm' : 'py-3 px-6 text-base'
            }`}
          >
            <Check className={`${isMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} stroke-[2.8]`} />
            <span>{t(selectedLang, 'langConfirmBtn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
