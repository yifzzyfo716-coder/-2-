import React from 'react';
import { Backpack, Car, Hammer, Sparkles, Wrench, X } from './Icons';
import { t } from '../game/i18n';
import type { BuildZoneKind, LanguageCode } from '../game/types';

interface BuildZonePromptProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  visible: boolean;
  zoneKind?: BuildZoneKind | null;
  money: number;
  inventoryCount: number;
  placedCount: number;
  onEnterBuildMode: (initialMode: 'shop' | 'inventory') => void;
  onOpenVehicleWorkshop?: () => void;
  onDismiss: () => void;
}

export const BuildZonePrompt: React.FC<BuildZonePromptProps> = ({
  lang = 'th',
  compactMobile = false,
  visible,
  zoneKind = 'speaker',
  money,
  inventoryCount,
  placedCount,
  onEnterBuildMode,
  onOpenVehicleWorkshop,
  onDismiss,
}) => {
  if (!visible) return null;

  const isVehicleZone = zoneKind === 'vehicle';

  return (
    <div
      data-testid="build-zone-prompt"
      role="dialog"
      aria-label={isVehicleZone ? t(lang, 'zoneVehicleTitle') : t(lang, 'zoneSpeakerTitle')}
      className={`fixed inset-x-0 z-40 flex justify-center px-3 pointer-events-none select-none ${
        compactMobile ? 'bottom-16' : 'bottom-20 sm:bottom-24 px-4'
      }`}
    >
      <div
        className={`pointer-events-auto w-full rounded-xl bg-[#110d12]/95 border-2 border-red-500/80 shadow-2xl overflow-hidden ${
          compactMobile ? 'max-w-sm' : 'max-w-md'
        }`}
      >
        {/* Glowing crimson header bar */}
        <div
          className={`flex items-center justify-between bg-red-600/20 border-b border-red-500/35 ${
            compactMobile ? 'px-3 py-1.5' : 'px-4 py-2.5'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
            <span className={`${compactMobile ? 'text-[11px]' : 'text-xs'} font-bold text-red-300 tracking-wide truncate`}>
              {isVehicleZone ? t(lang, 'hudTpCarWarehouse') : t(lang, 'hudTpWarehouse')}
            </span>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label={t(lang, 'zoneExitBtn')}
            className="p-1 rounded hover:bg-white/10 text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main interface body */}
        <div className={compactMobile ? 'p-2.5 space-y-2' : 'p-4 space-y-3.5'}>
          <div className="flex items-start gap-2.5">
            <div
              className={`rounded-lg bg-red-500/20 border border-red-500/50 flex items-center justify-center shrink-0 ${
                compactMobile ? 'w-8 h-8' : 'w-11 h-11'
              }`}
            >
              {isVehicleZone ? (
                <Wrench className={`${compactMobile ? 'w-4 h-4' : 'w-5 h-5'} text-amber-400`} />
              ) : (
                <Hammer className={`${compactMobile ? 'w-4 h-4' : 'w-5 h-5'} text-red-400`} />
              )}
            </div>
            <div className="min-w-0">
              <h2 className={`font-display font-bold text-white leading-tight ${compactMobile ? 'text-sm' : 'text-lg'}`}>
                {isVehicleZone ? t(lang, 'zoneVehicleTitle') : t(lang, 'zoneSpeakerTitle')}
              </h2>
              <p className={`text-slate-300 mt-0.5 leading-snug ${compactMobile ? 'text-[11px]' : 'text-xs leading-relaxed'}`}>
                {isVehicleZone ? t(lang, 'zoneVehicleSub') : t(lang, 'zoneSpeakerSub')}
              </p>
            </div>
          </div>

          {/* Quick rig status */}
          <div
            className={`grid grid-cols-3 gap-2 rounded-lg bg-[#1a141b] border border-red-500/20 text-center ${
              compactMobile ? 'px-2 py-1' : 'px-3 py-2'
            }`}
          >
            <div>
              <p className="text-[10px] text-slate-400">{t(lang, 'hudBudget')}</p>
              <p className={`font-mono-num font-bold text-amber-400 ${compactMobile ? 'text-[11px]' : 'text-xs'}`}>
                ${money.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">{t(lang, 'dockInventoryTab')}</p>
              <p className={`font-mono-num font-bold text-emerald-400 ${compactMobile ? 'text-[11px]' : 'text-xs'}`}>
                {inventoryCount}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">{t(lang, 'hudSpeakersUnit')}</p>
              <p className={`font-mono-num font-bold text-white ${compactMobile ? 'text-[11px]' : 'text-xs'}`}>
                {placedCount}
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {isVehicleZone && onOpenVehicleWorkshop && (
              <button
                type="button"
                data-testid="open-vehicle-workshop-btn"
                aria-label={t(lang, 'zoneVehicleOpenBtn')}
                onClick={onOpenVehicleWorkshop}
                className={`flex-1 min-w-[155px] flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-[#0b0d11] font-display font-bold shadow-lg transition-colors cursor-pointer ${
                  compactMobile ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm gap-2'
                }`}
              >
                <Car className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
                <span>{t(lang, 'zoneVehicleOpenBtn')}</span>
                {!compactMobile && (
                  <span className="hidden sm:inline text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-black/20 text-[#0b0d11]">
                    E
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              data-testid="enter-build-mode-btn"
              aria-label={t(lang, 'dockOpenBar')}
              onClick={() => onEnterBuildMode('shop')}
              className={`flex-1 min-w-[140px] flex items-center justify-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-500 active:scale-[0.99] text-white font-display font-bold shadow-lg transition-colors cursor-pointer ${
                compactMobile ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm gap-2'
              }`}
            >
              <Sparkles className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
              <span>{t(lang, 'dockOpenBar')}</span>
              {!isVehicleZone && !compactMobile && (
                <span className="hidden sm:inline text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-black/30 text-red-100">
                  E
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="enter-build-inventory-btn"
              aria-label={t(lang, 'dockInventoryTab')}
              onClick={() => onEnterBuildMode('inventory')}
              className={`flex items-center justify-center gap-1.5 rounded-lg bg-[#1f1922] hover:bg-[#2a222e] border border-white/15 text-slate-100 font-semibold transition-colors cursor-pointer ${
                compactMobile ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2.5 text-xs'
              }`}
            >
              <Backpack className={`${compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-emerald-400`} />
              <span>
                {t(lang, 'dockInventoryTab')} ({inventoryCount})
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
