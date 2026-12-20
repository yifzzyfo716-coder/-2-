import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Backpack,
  CheckCircle2,
  Hammer,
  Layers,
  PackageCheck,
  ReceiptText,
  Trash2,
  X,
} from './Icons';
import {
  CHARACTER_SLOT_NUMBERS,
  computeSpeakerBuildCheckoutSummary,
  formatAmpBandLabel,
} from '../game/catalog';
import { t } from '../game/i18n';
import type {
  AmpBand,
  CharacterSlotNumber,
  CharacterSlotsMap,
  LanguageCode,
  PlacedSpeaker,
  SpeakerBuildCheckoutDestination,
} from '../game/types';

export interface BuildCheckoutSuccessReceipt {
  totalPrice: number;
  totalUnits: number;
  totalWatts: number;
  destination: SpeakerBuildCheckoutDestination;
  packedSlot?: CharacterSlotNumber;
  itemNames: string[];
}

interface BuildCheckoutModalProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  open: boolean;
  money: number;
  draftSpeakers: PlacedSpeaker[];
  characterSlots: CharacterSlotsMap;
  targetSaveSlot: CharacterSlotNumber;
  successReceipt: BuildCheckoutSuccessReceipt | null;
  onChangeTargetSlot: (slot: CharacterSlotNumber) => void;
  onRemoveCatalogFromDraft: (catalogId: string) => void;
  onToggleDraftAmpBand?: (catalogId: string, band: AmpBand) => void;
  onClearDraft: () => void;
  onConfirmCheckout: (destination: SpeakerBuildCheckoutDestination, slot: CharacterSlotNumber) => void;
  onKeepBuildingInZone: () => void;
  onCloseAfterSuccess: () => void;
}

export const BuildCheckoutModal: React.FC<BuildCheckoutModalProps> = ({
  lang = 'th',
  compactMobile = false,
  open,
  money,
  draftSpeakers,
  characterSlots,
  targetSaveSlot,
  successReceipt,
  onChangeTargetSlot,
  onRemoveCatalogFromDraft,
  onToggleDraftAmpBand,
  onClearDraft,
  onConfirmCheckout,
  onKeepBuildingInZone,
  onCloseAfterSuccess,
}) => {
  const [destination, setDestination] = useState<SpeakerBuildCheckoutDestination>('backpack_items');

  const summary = useMemo(
    () => computeSpeakerBuildCheckoutSummary(draftSpeakers, money),
    [draftSpeakers, money],
  );

  if (!open) return null;

  const isSuccess = Boolean(successReceipt);
  const canConfirm = !isSuccess && summary.totalUnits > 0 && summary.affordable && summary.allInsideBuildZone;

  return (
    <div
      data-testid="build-checkout-modal"
      role="dialog"
      aria-modal="true"
      aria-label={isSuccess ? t(lang, 'checkoutSuccessTitle') : t(lang, 'checkoutTitle')}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 ${
        compactMobile ? 'p-2' : 'p-4'
      }`}
    >
      <div
        className={`w-full rounded-2xl bg-[#10131c] border-2 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
          isSuccess ? 'border-emerald-400/80 max-w-md' : 'border-amber-400/80 max-w-xl'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between border-b ${
            isSuccess
              ? 'bg-emerald-950/85 border-emerald-500/40'
              : 'bg-[#1a1510] border-amber-500/35'
          } ${compactMobile ? 'px-3 py-2' : 'px-5 py-3.5'}`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                isSuccess
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                  : 'bg-amber-500/20 border-amber-400/60 text-amber-300'
              }`}
            >
              {isSuccess ? <CheckCircle2 className="w-5 h-5" /> : <ReceiptText className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h2 className={`font-display font-bold text-white leading-tight truncate ${compactMobile ? 'text-sm' : 'text-lg'}`}>
                {isSuccess ? t(lang, 'checkoutSuccessTitle') : t(lang, 'checkoutTitle')}
              </h2>
              <p className={`${compactMobile ? 'text-[10px]' : 'text-xs'} text-slate-300 leading-snug`}>
                {isSuccess ? t(lang, 'checkoutSuccessBody') : t(lang, 'checkoutSubtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={isSuccess ? onCloseAfterSuccess : onKeepBuildingInZone}
            aria-label={t(lang, 'zoneExitBtn')}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {isSuccess && successReceipt ? (
          <div className={`space-y-4 ${compactMobile ? 'p-3' : 'p-5'}`}>
            <div
              data-testid="checkout-success-banner"
              className="rounded-xl bg-emerald-950/50 border border-emerald-500/45 p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-200">
                  {t(lang, 'checkoutTotalDueLabel')}
                </span>
                <span className="font-mono-num text-lg font-extrabold text-emerald-300">
                  -${successReceipt.totalPrice.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {successReceipt.itemNames.map((name, i) => (
                  <span
                    key={`${name}-${i}`}
                    className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-xs font-semibold text-emerald-100"
                  >
                    {name}
                  </span>
                ))}
              </div>
              <p className="text-xs text-slate-200 pt-1">
                {successReceipt.destination === 'backpack_slot' && successReceipt.packedSlot
                  ? `Hotbar #${successReceipt.packedSlot} (${successReceipt.totalUnits} · ${successReceipt.totalWatts}W)`
                  : successReceipt.destination === 'keep_placed'
                    ? `${successReceipt.totalUnits} (${successReceipt.totalWatts}W)`
                    : `Backpack (${successReceipt.totalUnits} · ${successReceipt.totalWatts}W)`}
              </p>
            </div>

            <button
              type="button"
              data-testid="checkout-success-done-btn"
              onClick={onCloseAfterSuccess}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0b0d11] font-display font-bold py-2.5 px-4 text-sm shadow-lg cursor-pointer"
            >
              <Backpack className="w-4 h-4" />
              <span>{t(lang, 'checkoutSuccessDoneBtn')}</span>
            </button>
          </div>
        ) : (
          <div className={`overflow-y-auto panel-scroll space-y-3.5 ${compactMobile ? 'p-3' : 'p-5'}`}>
            {/* Out-of-zone safety warning if any draft somehow sits outside zone */}
            {!summary.allInsideBuildZone && summary.totalUnits > 0 && (
              <div
                data-testid="checkout-zone-error"
                className="flex items-center gap-2 rounded-lg bg-red-950/80 border border-red-500 text-red-200 px-3 py-2 text-xs font-semibold"
              >
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{t(lang, 'outOfBuildZonePlaceWarning')}</span>
              </div>
            )}

            {/* Itemized list of speakers built in the warehouse zone */}
            <div className="space-y-2" data-testid="checkout-line-items">
              {summary.items.map((line) => {
                const isAmpLine = line.category === 'amp';
                const activeBands = line.ampBands ?? [];
                return (
                  <div
                    key={line.catalogId}
                    className="flex flex-col gap-2 rounded-xl bg-[#161b27] border border-white/10 px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {line.referenceImage ? (
                          <img
                            src={line.referenceImage}
                            alt={lang === 'th' ? line.thaiName : line.name}
                            className="w-10 h-10 rounded-md object-cover bg-[#0b0d11] border border-white/10 shrink-0"
                          />
                        ) : (
                          <div
                            className="w-10 h-10 rounded-md bg-[#0b0d11] border border-white/10 shrink-0 flex items-center justify-center text-[10px] font-bold"
                            style={{ color: line.accentHex }}
                          >
                            SPK
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-white truncate">
                            {lang === 'th' ? line.thaiName : line.name}
                          </p>
                          <p className="text-[11px] font-mono-num text-slate-300">
                            ${line.unitPrice.toLocaleString()} × {line.quantity}
                            {line.totalWatts > 0 ? ` · ${line.totalWatts}W` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-num font-bold text-sm text-amber-300">
                          ${line.lineTotal.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          data-testid={`checkout-remove-${line.catalogId}`}
                          onClick={() => onRemoveCatalogFromDraft(line.catalogId)}
                          aria-label={`${t(lang, 'checkoutClearDraftBtn')} ${lang === 'th' ? line.thaiName : line.name}`}
                          className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isAmpLine && onToggleDraftAmpBand && (
                      <div
                        data-testid={`checkout-amp-bands-${line.catalogId}`}
                        className="rounded-lg bg-[#0d111a] border border-emerald-500/30 px-2.5 py-2 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[10px] font-bold text-emerald-300">
                            {t(lang, 'preBuildAmpBandLabel')}
                          </span>
                          <span className="text-[10px] font-mono-num font-semibold text-amber-300">
                            {activeBands.length > 0
                              ? activeBands.map(formatAmpBandLabel).join(' + ')
                              : t(lang, 'ampUnassignedBadge')}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          {(
                            [
                              { band: 'low' as const, label: t(lang, 'ampBandLow'), split: false },
                              { band: 'mid' as const, label: t(lang, 'ampBandMid'), split: true },
                              { band: 'horn' as const, label: t(lang, 'ampBandHorn'), split: true },
                              { band: 'high' as const, label: t(lang, 'ampBandHigh'), split: true },
                              { band: 'mid_high' as const, label: t(lang, 'ampBandMidHigh'), split: false },
                              { band: 'full_range' as const, label: t(lang, 'ampBandFullRange'), split: false },
                            ]
                          ).map((opt) => {
                            const active = activeBands.includes(opt.band);
                            return (
                              <button
                                key={opt.band}
                                type="button"
                                data-testid={`checkout-amp-band-${line.catalogId}-${opt.band}`}
                                aria-pressed={active}
                                onClick={() => onToggleDraftAmpBand(line.catalogId, opt.band)}
                                className={`rounded font-semibold cursor-pointer border transition-colors ${
                                  compactMobile ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'
                                } ${
                                  active
                                    ? opt.split
                                      ? 'bg-emerald-500 text-[#0b0d11] border-emerald-300 font-bold'
                                      : 'bg-amber-400 text-[#0b0d11] border-amber-300 font-bold'
                                    : 'bg-[#181d28] text-slate-300 border-white/15 hover:border-emerald-400/50'
                                }`}
                              >
                                {opt.split ? `+ ${opt.label}` : opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Price & Budget Summary Box */}
            <div className="rounded-xl bg-[#151822] border border-amber-500/35 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>{t(lang, 'checkoutBudgetLabel')}</span>
                <span className="font-mono-num font-bold text-white">${money.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-2">
                <span className="text-sm font-bold text-amber-200">{t(lang, 'checkoutTotalDueLabel')}</span>
                <span
                  data-testid="checkout-total-price"
                  className="font-mono-num text-xl font-extrabold text-amber-400"
                >
                  ${summary.totalPrice.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">{t(lang, 'checkoutRemainingLabel')}</span>
                <span
                  className={`font-mono-num font-bold ${
                    summary.affordable ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  ${summary.remainingMoney.toLocaleString()}
                </span>
              </div>

              {!summary.affordable && summary.totalUnits > 0 && (
                <div
                  data-testid="checkout-insufficient-funds"
                  className="rounded-lg bg-rose-950/70 border border-rose-500/60 px-2.5 py-1.5 text-xs font-semibold text-rose-200"
                >
                  {t(lang, 'checkoutInsufficientFunds')}
                </div>
              )}
            </div>

            {/* Destination Choice: Store into Backpack (Items or Hotbar Slot) or Keep Placed */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-200">{t(lang, 'checkoutDestLabel')}</p>

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  data-testid="checkout-dest-backpack-items"
                  aria-pressed={destination === 'backpack_items'}
                  onClick={() => setDestination('backpack_items')}
                  className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                    destination === 'backpack_items'
                      ? 'bg-emerald-950/45 border-emerald-400 text-white'
                      : 'bg-[#151a25] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <Backpack className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold">{t(lang, 'checkoutDestBackpackItems')}</p>
                    <p className="text-[11px] text-slate-300">{t(lang, 'checkoutDestBackpackItemsSub')}</p>
                  </div>
                </button>

                <div
                  className={`rounded-xl border transition-colors ${
                    destination === 'backpack_slot'
                      ? 'bg-amber-950/35 border-amber-400 text-white'
                      : 'bg-[#151a25] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <button
                    type="button"
                    data-testid="checkout-dest-backpack-slot"
                    aria-pressed={destination === 'backpack_slot'}
                    onClick={() => setDestination('backpack_slot')}
                    className="w-full flex items-start gap-2.5 p-2.5 text-left cursor-pointer"
                  >
                    <PackageCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold">{t(lang, 'checkoutDestBackpackSlot')}</p>
                      <p className="text-[11px] text-slate-300">{t(lang, 'checkoutDestBackpackSlotSub')}</p>
                    </div>
                  </button>

                  {destination === 'backpack_slot' && (
                    <div className="px-3 pb-2.5 flex items-center gap-1.5 flex-wrap">
                      {CHARACTER_SLOT_NUMBERS.map((slotNum) => {
                        const existing = characterSlots[slotNum];
                        const active = targetSaveSlot === slotNum;
                        return (
                          <button
                            key={slotNum}
                            type="button"
                            onClick={() => onChangeTargetSlot(slotNum)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border cursor-pointer ${
                              active
                                ? 'bg-amber-500 border-amber-300 text-[#0b0d11]'
                                : 'bg-[#0e121a] border-white/15 text-slate-200 hover:border-amber-400/50'
                            }`}
                          >
                            #{slotNum} {existing ? `(${existing.nodes.length})` : ''}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  data-testid="checkout-dest-keep-placed"
                  aria-pressed={destination === 'keep_placed'}
                  onClick={() => setDestination('keep_placed')}
                  className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                    destination === 'keep_placed'
                      ? 'bg-sky-950/40 border-sky-400 text-white'
                      : 'bg-[#151a25] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <Layers className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold">{t(lang, 'checkoutDestKeepPlaced')}</p>
                    <p className="text-[11px] text-slate-300">{t(lang, 'checkoutDestKeepPlacedSub')}</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                data-testid="confirm-build-checkout-btn"
                disabled={!canConfirm}
                onClick={() => onConfirmCheckout(destination, targetSaveSlot)}
                className={`flex-1 min-w-[200px] flex items-center justify-center gap-2 rounded-xl py-2.5 px-4 font-display font-bold text-sm transition-colors ${
                  canConfirm
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-[#0b0d11] shadow-lg cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Backpack className="w-4 h-4" />
                <span>
                  {t(lang, 'checkoutConfirmBuyBtn')} (${summary.totalPrice.toLocaleString()})
                </span>
              </button>

              <button
                type="button"
                data-testid="checkout-add-more-btn"
                onClick={onKeepBuildingInZone}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#1a2130] hover:bg-[#232c40] border border-white/15 text-slate-100 font-semibold py-2.5 px-3 text-xs cursor-pointer"
              >
                <Hammer className="w-3.5 h-3.5 text-amber-400" />
                <span>{t(lang, 'checkoutAddMoreBtn')}</span>
              </button>

              <button
                type="button"
                data-testid="checkout-cancel-draft-btn"
                onClick={onClearDraft}
                className="flex items-center justify-center gap-1 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 font-semibold py-2.5 px-3 text-xs cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t(lang, 'checkoutCancelDraftBtn')}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
