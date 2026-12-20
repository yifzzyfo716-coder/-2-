import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FolderOpen,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from './Icons';
import { t, pickLangText } from '../game/i18n';
import {
  MANUAL_SAVE_SLOTS,
  formatThaiSaveTimestamp,
  type SaveSlotId,
  type SaveSlotSummary,
} from '../game/saveSystem';
import type { LanguageCode } from '../game/types';

interface SaveLoadModalProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  open: boolean;
  onClose: () => void;
  summaries: Record<SaveSlotId, SaveSlotSummary | null>;
  currentMoney: number;
  currentSpeakerCount: number;
  currentInventoryCount: number;
  currentCableCount: number;
  lastAutoSavedAt: number | null;
  onSaveSlot: (slotId: Exclude<SaveSlotId, 'auto'>) => void;
  onLoadSlot: (slotId: SaveSlotId) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onResetNewGame: (clearAllSlots?: boolean) => void;
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  lang = 'th',
  compactMobile = false,
  open,
  onClose,
  summaries,
  currentMoney,
  currentSpeakerCount,
  currentInventoryCount,
  currentCableCount,
  lastAutoSavedAt,
  onSaveSlot,
  onLoadSlot,
  onDeleteSlot,
  onResetNewGame,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const autoSummary = summaries.auto;
  const latestManualSlot = MANUAL_SAVE_SLOTS
    .map((s) => summaries[s.id])
    .filter((s): s is SaveSlotSummary => Boolean(s))
    .sort((a, b) => b.savedAt - a.savedAt)[0];

  return (
    <div
      data-testid="save-load-modal"
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/75 ${
        compactMobile ? 'p-2' : 'p-3 sm:p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'saveModalTitle')}
    >
      <div
        className={`w-full max-w-2xl flex flex-col rounded-xl bg-[#11151d] border border-white/15 shadow-2xl overflow-hidden ${
          compactMobile ? 'max-h-[94vh]' : 'max-h-[90vh]'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between border-b border-white/10 bg-[#0d1016] ${
            compactMobile ? 'px-3.5 py-2' : 'px-5 py-3.5'
          }`}
        >
          <div className="flex items-center gap-2">
            <div
              className={`rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center ${
                compactMobile ? 'w-7 h-7' : 'w-9 h-9'
              }`}
            >
              <Save className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h2
                className={`font-display font-bold text-white leading-tight ${
                  compactMobile ? 'text-sm' : 'text-lg'
                }`}
              >
                {t(lang, 'saveModalTitle')}
              </h2>
              {!compactMobile && (
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {t(lang, 'saveModalSub')}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onClose();
            }}
            aria-label={t(lang, 'saveCloseBtn')}
            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className={compactMobile ? 'w-4 h-4' : 'w-5 h-5'} />
          </button>
        </div>

        {/* Body */}
        <div className={`overflow-y-auto panel-scroll ${compactMobile ? 'p-3 space-y-2.5' : 'p-5 space-y-4'}`}>
          {/* Current Session Snapshot + Quick Save / Quick Load */}
          <div className="rounded-lg bg-[#161c27] border border-amber-500/30 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-amber-300">{t(lang, 'hudBudget')}</p>
                <p className="text-[11px] text-slate-300 font-mono-num mt-0.5">
                  <strong className="text-amber-400">${currentMoney.toLocaleString()}</strong> ·{' '}
                  <strong className="text-white">{currentSpeakerCount}</strong> {t(lang, 'hudSpeakersUnit')} ·{' '}
                  <strong className="text-emerald-400">{currentInventoryCount}</strong> ·{' '}
                  <strong className="text-sky-400">{currentCableCount}</strong> {t(lang, 'hudCablesUnit')}
                </p>
              </div>
              {lastAutoSavedAt && (
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-md">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="font-mono-num">{formatThaiSaveTimestamp(lastAutoSavedAt)}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="quick-save-btn"
                onClick={() => onSaveSlot('slot_1')}
                className="flex-1 min-w-[150px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#0b0d11] font-display font-bold text-sm transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{t(lang, 'saveActionSave')} #1</span>
              </button>

              <button
                type="button"
                data-testid="quick-load-btn"
                disabled={!latestManualSlot && !autoSummary}
                onClick={() => {
                  if (latestManualSlot) {
                    onLoadSlot(latestManualSlot.slotId);
                  } else if (autoSummary) {
                    onLoadSlot('auto');
                  }
                }}
                className="flex-1 min-w-[150px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-40 disabled:cursor-not-allowed border border-sky-400/50 text-sky-200 font-display font-bold text-sm transition-colors cursor-pointer"
              >
                <FolderOpen className="w-4 h-4" />
                <span>
                  {latestManualSlot ? `${t(lang, 'saveActionLoad')} (${latestManualSlot.label})` : t(lang, 'saveAutoSlotLabel')}
                </span>
              </button>
            </div>
          </div>

          {/* Auto-Save Row */}
          <div className="rounded-lg bg-[#181d28] border border-emerald-500/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                <p className="text-sm font-bold text-white">{t(lang, 'saveAutoSlotLabel')}</p>
              </div>
              {autoSummary ? (
                <div className="mt-1 space-y-0.5">
                  <p className="text-xs text-slate-300 font-mono-num">
                    <span className="text-amber-400 font-semibold">${autoSummary.money.toLocaleString()}</span> ·{' '}
                    {autoSummary.speakerCount} {t(lang, 'hudSpeakersUnit')} · {autoSummary.inventoryCount} · {autoSummary.cableCount} {t(lang, 'hudCablesUnit')}
                  </p>
                  <p className="text-[11px] text-slate-400 flex items-center gap-1 font-mono-num">
                    <Clock className="w-3 h-3" />
                    <span>{formatThaiSaveTimestamp(autoSummary.savedAt)}</span>
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-400 mt-1">{t(lang, 'saveSlotEmpty')}</p>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="load-slot-auto"
                disabled={!autoSummary}
                onClick={() => onLoadSlot('auto')}
                className="px-3.5 py-2 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-40 disabled:cursor-not-allowed border border-emerald-400/40 text-emerald-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>{t(lang, 'saveActionLoad')}</span>
              </button>

              {autoSummary && (
                <button
                  type="button"
                  data-testid="delete-btn-auto"
                  onClick={() => onDeleteSlot('auto')}
                  aria-label={t(lang, 'saveActionDelete')}
                  title={t(lang, 'saveActionDelete')}
                  className="p-2 rounded-md bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/35 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* 3 Manual Save Slots */}
          <div className="space-y-2.5">
            {MANUAL_SAVE_SLOTS.map((slot) => {
              const info = summaries[slot.id];
              return (
                <div
                  key={slot.id}
                  data-testid={`save-slot-row-${slot.id}`}
                  className="rounded-lg bg-[#151a24] border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">{slot.label}</p>
                    {info ? (
                      <div className="mt-1 space-y-0.5">
                        <p className="text-xs text-slate-300 font-mono-num">
                          <span className="text-amber-400 font-semibold">${info.money.toLocaleString()}</span> ·{' '}
                          {info.speakerCount} {t(lang, 'hudSpeakersUnit')} · {info.inventoryCount} · {info.cableCount} {t(lang, 'hudCablesUnit')}
                        </p>
                        <p className="text-[11px] text-slate-400 flex items-center gap-1 font-mono-num">
                          <Clock className="w-3 h-3" />
                          <span>{formatThaiSaveTimestamp(info.savedAt)}</span>
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 mt-0.5">{t(lang, 'saveSlotEmpty')}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid={`save-btn-${slot.id}`}
                      onClick={() => onSaveSlot(slot.id)}
                      className="px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#0b0d11] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{t(lang, 'saveActionSave')}</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`load-btn-${slot.id}`}
                      disabled={!info}
                      onClick={() => onLoadSlot(slot.id)}
                      className="px-3 py-1.5 rounded-md bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-35 disabled:cursor-not-allowed border border-sky-400/40 text-sky-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>{t(lang, 'saveActionLoad')}</span>
                    </button>

                    {info && (
                      <button
                        type="button"
                        data-testid={`delete-btn-${slot.id}`}
                        onClick={() => onDeleteSlot(slot.id)}
                        aria-label={t(lang, 'saveActionDelete')}
                        title={t(lang, 'saveActionDelete')}
                        className="p-1.5 rounded-md bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/35 text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer: Reset New Game & Close */}
        <div className="px-5 py-3.5 border-t border-white/10 bg-[#0d1016] flex flex-wrap items-center justify-between gap-2">
          {!confirmReset ? (
            <button
              type="button"
              data-testid="reset-new-game-btn"
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{pickLangText(lang, { th: 'เริ่มใหม่ทั้งหมด ($25,000)', en: 'New Game ($25,000)', my: 'ဂိမ်းအသစ်စမည် ($25,000)', id: 'Permainan Baru ($25,000)', km: 'ចាប់ផ្តើមថ្មី ($25,000)' })}</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="confirm-reset-btn"
                onClick={() => {
                  setConfirmReset(false);
                  onResetNewGame(false);
                }}
                className="px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                {pickLangText(lang, { th: 'ยืนยันเริ่มใหม่', en: 'Confirm Reset', my: 'အတည်ပြုပြန်စမည်', id: 'Konfirmasi Reset', km: 'បញ្ជាក់ការកំណត់ឡើងវិញ' })}
              </button>
              <button
                type="button"
                data-testid="confirm-reset-all-btn"
                onClick={() => {
                  setConfirmReset(false);
                  onResetNewGame(true);
                }}
                className="px-3 py-1.5 rounded-md bg-rose-900/90 hover:bg-rose-800 border border-rose-400/40 text-rose-100 text-xs font-bold cursor-pointer"
              >
                {pickLangText(lang, { th: 'ล้างข้อมูลทั้งหมด (รวมช่องเซฟ 1–3)', en: 'Clear All Saves', my: 'သိမ်းထားသမျှအားလုံးရှင်းမည်', id: 'Hapus Semua Simpanan', km: 'លុបទិន្នន័យរក្សាទុកទាំងអស់' })}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/15 text-slate-200 text-xs cursor-pointer"
              >
                {t(lang, 'exitConfirmStay')}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onClose();
            }}
            className="px-4 py-2 rounded-md bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-semibold cursor-pointer"
          >
            {t(lang, 'saveCloseBtn')}
          </button>
        </div>
      </div>
    </div>
  );
};
