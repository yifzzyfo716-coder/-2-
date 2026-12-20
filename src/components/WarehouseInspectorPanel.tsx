import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Layers,
  Move,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ShoppingCart,
  Trash2,
  Undo2,
} from './Icons';
import {
  WAREHOUSE_ANGLE_STEPS_DEG,
  WAREHOUSE_SNAP_STEPS,
  WAREHOUSE_STUDIO_MAX_UNITS,
  cycleStepValue,
  formatStudioPrice,
} from '../game/warehouseBuilder';
import { pickLangText } from '../game/i18n';
import type { GizmoMode, LanguageCode } from '../game/types';

export interface WarehouseInspectorPanelProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  totalPrice: number;
  unitCount: number;
  maxUnits?: number;
  hasSelection: boolean;
  selectedCount: number;
  editPurchasedMode: boolean;
  gizmoMode: GizmoMode;
  gizmoVisible: boolean;
  multiSelectMode: boolean;
  snapStep: number;
  angleStepDeg: number;
  canUndo: boolean;
  canCheckout: boolean;
  onChangeSnapStep: (step: number) => void;
  onChangeAngleStep: (deg: number) => void;
  onDuplicate: () => void;
  onToggleEditPurchased: () => void;
  onCycleGizmoMode: () => void;
  onToggleGizmoVisible: () => void;
  onToggleMultiSelect: () => void;
  onResetDraft: () => void;
  onOpenCheckout: () => void;
  onOpenSaveLoad: () => void;
  onUndo: () => void;
  onNudge: (delta: { dx?: number; dy?: number; dz?: number; dRotY?: number }) => void;
  onSnapFloor: () => void;
  onResetRotation: () => void;
  onDelete: () => void;
  onConfirm: () => void;
}

export const WarehouseInspectorPanel: React.FC<WarehouseInspectorPanelProps> = ({
  lang = 'th',
  compactMobile = false,
  totalPrice,
  unitCount,
  maxUnits = WAREHOUSE_STUDIO_MAX_UNITS,
  hasSelection,
  selectedCount,
  editPurchasedMode,
  gizmoMode,
  gizmoVisible,
  multiSelectMode,
  snapStep,
  angleStepDeg,
  canUndo,
  canCheckout,
  onChangeSnapStep,
  onChangeAngleStep,
  onDuplicate,
  onToggleEditPurchased,
  onCycleGizmoMode,
  onToggleGizmoVisible,
  onToggleMultiSelect,
  onResetDraft,
  onOpenCheckout,
  onOpenSaveLoad,
  onUndo,
  onNudge,
  onSnapFloor,
  onResetRotation,
  onDelete,
  onConfirm,
}) => {
  const [folded, setFolded] = useState(false);
  const angleRad = (angleStepDeg * Math.PI) / 180;

  const gizmoModeLabel =
    gizmoMode === 'move'
      ? pickLangText(lang, { th: 'เลื่อน', en: 'Move', my: 'ရွှေ့', id: 'Geser', km: 'រំកិល' })
      : gizmoMode === 'rotate'
        ? pickLangText(lang, { th: 'หมุน', en: 'Rotate', my: 'လှည့်', id: 'Putar', km: 'បង្វិល' })
        : pickLangText(lang, { th: 'ขยาย', en: 'Scale', my: 'ချဲ့', id: 'Skala', km: 'ពង្រីក' });

  const padBtnBase = `group flex flex-col items-center justify-center rounded-lg border transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:scale-[0.97] ${
    compactMobile ? 'h-[34px] px-0.5 gap-0' : 'h-[46px] px-1 gap-0.5'
  }`;

  const neutralPadBtn = `${padBtnBase} ${
    hasSelection
      ? 'bg-[#171c26] hover:bg-[#222938] border-white/15 text-slate-100'
      : 'bg-[#131720] border-white/8 text-slate-500 cursor-not-allowed'
  }`;

  const utilBtnBase = `flex items-center justify-center gap-1 rounded-md border transition-colors cursor-pointer whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400 ${
    compactMobile ? 'h-[24px] px-1 text-[8.5px]' : 'h-[30px] px-1.5 text-[10.5px]'
  } font-semibold`;

  if (folded) {
    return (
      <div
        data-testid="warehouse-inspector-collapsed"
        className={`fixed z-20 pointer-events-auto ${
          compactMobile ? 'right-2 top-[52px]' : 'right-3 top-[66px]'
        }`}
      >
        <button
          type="button"
          data-testid="warehouse-inspector-expand-btn"
          onClick={() => setFolded(false)}
          className="flex items-center gap-1.5 rounded-lg bg-[#10141c]/95 hover:bg-[#171d29] border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-slate-100 shadow-xl cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5 text-sky-400" />
          <span className="font-mono-num tabular-nums">{formatStudioPrice(totalPrice)}</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      data-testid="warehouse-inspector-panel"
      aria-label={pickLangText(lang, {
        th: 'แผงควบคุมโกดังสร้างลำโพง',
        en: 'Speaker Warehouse Inspector',
        my: 'စပီကာဂိုဒေါင် ထိန်းချုပ်ဘုတ်',
        id: 'Inspektor Gudang Speaker',
        km: 'ផ្ទាំងគ្រប់គ្រងឃ្លាំងធុងបាស',
      })}
      className={`fixed z-20 pointer-events-auto flex flex-col select-none ${
        compactMobile
          ? 'right-1.5 top-[48px] w-[206px] gap-1 max-h-[calc(100vh-128px)] overflow-y-auto panel-scroll'
          : 'right-3 top-[64px] w-[274px] gap-1.5 max-h-[calc(100vh-92px)] overflow-y-auto panel-scroll'
      }`}
    >
      {/* Top 2x3 Studio Utility Bar */}
      <div
        data-testid="warehouse-utility-bar"
        className={`rounded-xl bg-[#10141c]/95 border border-white/15 shadow-xl ${
          compactMobile ? 'p-1' : 'p-1.5'
        }`}
      >
        <div className={`grid grid-cols-3 ${compactMobile ? 'gap-1' : 'gap-1.5'}`}>
          <button
            type="button"
            data-testid="studio-copy-btn"
            onClick={onDuplicate}
            disabled={!hasSelection}
            title={pickLangText(lang, {
              th: 'ก็อปปี้ชิ้นที่เลือก (Ctrl+V)',
              en: 'Duplicate selected (Ctrl+V)',
              my: 'ရွေးထားသည်ကို ကူးယူ (Ctrl+V)',
              id: 'Duplikat pilihan (Ctrl+V)',
              km: 'ចម្លងដែលបានជ្រើស (Ctrl+V)',
            })}
            className={`${utilBtnBase} ${
              hasSelection
                ? 'bg-[#1a202c] hover:bg-[#242c3c] border-white/12 text-slate-100'
                : 'bg-[#141821] border-white/6 text-slate-500 cursor-not-allowed'
            }`}
          >
            {!compactMobile && <Copy className="w-3 h-3 shrink-0 text-slate-300" />}
            <span className="truncate">{compactMobile ? 'ก็อปปี้' : 'ก็อปปี้ (Ctrl+V)'}</span>
          </button>

          <button
            type="button"
            data-testid="studio-edit-purchased-btn"
            onClick={onToggleEditPurchased}
            aria-pressed={editPurchasedMode}
            className={`${utilBtnBase} ${
              editPurchasedMode
                ? 'bg-amber-500/20 border-amber-400/70 text-amber-300'
                : 'bg-[#1a202c] hover:bg-[#242c3c] border-white/12 text-amber-300'
            }`}
          >
            <span className="truncate">
              {editPurchasedMode
                ? pickLangText(lang, { th: 'งานร่างใหม่', en: 'Draft Mode', my: 'မူကြမ်း', id: 'Mode Draf', km: 'របៀបព្រាង' })
                : pickLangText(lang, { th: 'แก้ไขงานที่ซื้อ', en: 'Edit Owned', my: 'ဝယ်ပြီးပြင်', id: 'Edit Milik', km: 'កែរបស់ទិញ' })}
            </span>
          </button>

          <button
            type="button"
            data-testid="studio-gizmo-mode-btn"
            onClick={onCycleGizmoMode}
            className={`${utilBtnBase} bg-[#1a202c] hover:bg-[#242c3c] border-white/12 text-sky-400`}
          >
            {!compactMobile && <Move className="w-3 h-3 shrink-0 text-sky-400" />}
            <span className="truncate">{gizmoModeLabel}</span>
          </button>

          <button
            type="button"
            data-testid="studio-gizmo-toggle-btn"
            onClick={onToggleGizmoVisible}
            aria-pressed={gizmoVisible}
            className={`${utilBtnBase} ${
              gizmoVisible
                ? 'bg-sky-500/18 border-sky-400/60 text-sky-300'
                : 'bg-[#1a202c] hover:bg-[#242c3c] border-white/12 text-slate-300'
            }`}
          >
            {gizmoVisible ? (
              <Eye className="w-3 h-3 shrink-0 text-sky-400" />
            ) : (
              <EyeOff className="w-3 h-3 shrink-0 text-rose-400" />
            )}
            <span className="truncate">Gizmo: {gizmoVisible ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            data-testid="studio-multiselect-btn"
            onClick={onToggleMultiSelect}
            aria-pressed={multiSelectMode}
            className={`${utilBtnBase} ${
              multiSelectMode
                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                : 'bg-[#1a202c] hover:bg-[#242c3c] border-white/12 text-slate-200'
            }`}
          >
            {!compactMobile && <Layers className="w-3 h-3 shrink-0" />}
            <span className="truncate">
              {multiSelectMode
                ? pickLangText(lang, {
                    th: `หลายชิ้น: เปิด${selectedCount > 1 ? ` (${selectedCount})` : ''}`,
                    en: `Multi: ON${selectedCount > 1 ? ` (${selectedCount})` : ''}`,
                    my: 'အများ: ဖွင့်',
                    id: 'Multi: ON',
                    km: 'ច្រើន: បើក',
                  })
                : pickLangText(lang, {
                    th: 'หลายชิ้น: ปิด',
                    en: 'Multi: OFF',
                    my: 'အများ: ပိတ်',
                    id: 'Multi: OFF',
                    km: 'ច្រើន: បិទ',
                  })}
            </span>
          </button>

          <button
            type="button"
            data-testid="studio-reset-btn"
            onClick={onResetDraft}
            className={`${utilBtnBase} bg-[#1a202c] hover:bg-rose-950/60 border-white/12 hover:border-rose-500/50 text-rose-400`}
          >
            <span className="truncate">
              {pickLangText(lang, { th: 'รีเซ็ตงาน', en: 'Reset', my: 'ပြန်စ', id: 'Reset', km: 'កំណត់ឡើងវិញ' })}
            </span>
          </button>
        </div>
      </div>

      {/* Main Inspector Card */}
      <div
        className={`rounded-xl bg-[#10141c]/95 border border-white/15 shadow-2xl flex flex-col ${
          compactMobile ? 'p-1.5 gap-1.5' : 'p-2.5 gap-2'
        }`}
      >
        {/* Total Price Display + Collapse Toggle */}
        <div className="relative flex items-center justify-center rounded-lg bg-[#0b0e15] border border-white/10 py-1.5 px-6">
          <span
            data-testid="studio-total-price"
            className={`font-display font-bold text-white font-mono-num tabular-nums leading-none ${
              compactMobile ? 'text-[16px]' : 'text-[22px]'
            }`}
          >
            {formatStudioPrice(totalPrice)}
          </span>
          <button
            type="button"
            data-testid="warehouse-inspector-collapse-btn"
            onClick={() => setFolded(true)}
            aria-label={pickLangText(lang, {
              th: 'พับเก็บแผงเครื่องมือ',
              en: 'Collapse inspector',
              my: 'ဘုတ်ကိုခေါက်သိမ်း',
              id: 'Ciutkan inspektor',
              km: 'បង្រួមផ្ទាំង',
            })}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Count Row: PRICE / N / 300 */}
        <div className={`flex items-center justify-between px-0.5 ${compactMobile ? 'text-[10px]' : 'text-[12px]'}`}>
          <span className="font-bold tracking-wide text-slate-200">
            {editPurchasedMode
              ? pickLangText(lang, { th: 'OWNED', en: 'OWNED', my: 'OWNED', id: 'OWNED', km: 'OWNED' })
              : 'PRICE'}
          </span>
          <span
            data-testid="studio-unit-count"
            className="font-mono-num tabular-nums font-bold text-white"
          >
            {unitCount} / {maxUnits}
          </span>
        </div>

        {/* Primary Action Row: Buy | Save/Load | Undo */}
        <div className={`grid grid-cols-3 ${compactMobile ? 'gap-1' : 'gap-1.5'}`}>
          <button
            type="button"
            data-testid="studio-buy-btn"
            onClick={onOpenCheckout}
            disabled={!canCheckout}
            className={`flex flex-col items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              compactMobile ? 'h-[36px] gap-0 text-[9px]' : 'h-[44px] gap-0.5 text-[11px]'
            } font-bold ${
              canCheckout
                ? 'bg-emerald-500/12 hover:bg-emerald-500/25 border-emerald-400/80 text-emerald-200'
                : 'bg-[#141821] border-emerald-500/35 text-emerald-300/50 cursor-not-allowed'
            }`}
          >
            <ShoppingCart className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span className="leading-none">
              {pickLangText(lang, { th: 'ซื้อ', en: 'Buy', my: 'ဝယ်', id: 'Beli', km: 'ទិញ' })}
            </span>
          </button>

          <button
            type="button"
            data-testid="studio-saveload-btn"
            onClick={onOpenSaveLoad}
            className={`flex flex-col items-center justify-center rounded-lg border bg-emerald-500/10 hover:bg-emerald-500/22 border-emerald-400/75 text-emerald-200 font-bold transition-colors cursor-pointer ${
              compactMobile ? 'h-[36px] gap-0 text-[8px]' : 'h-[44px] gap-0.5 text-[10px]'
            }`}
          >
            <RefreshCw className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span className="leading-none whitespace-nowrap">
              {pickLangText(lang, { th: 'บันทึก/โหลด', en: 'Save/Load', my: 'သိမ်း/ဖွင့်', id: 'Simpan/Muat', km: 'រក្សា/ផ្ទុក' })}
            </span>
          </button>

          <button
            type="button"
            data-testid="studio-undo-btn"
            onClick={onUndo}
            disabled={!canUndo}
            className={`flex flex-col items-center justify-center rounded-lg border transition-colors cursor-pointer font-bold ${
              compactMobile ? 'h-[36px] gap-0 text-[9px]' : 'h-[44px] gap-0.5 text-[10.5px]'
            } ${
              canUndo
                ? 'bg-rose-500/12 hover:bg-rose-500/25 border-rose-400/80 text-rose-200'
                : 'bg-[#141821] border-rose-500/30 text-rose-300/40 cursor-not-allowed'
            }`}
          >
            <Undo2 className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span className="leading-none">UNDO</span>
          </button>
        </div>

        {/* Precision Step Controls: SNAP & ANGLE */}
        <div className={`grid grid-cols-2 ${compactMobile ? 'gap-1' : 'gap-1.5'}`}>
          <button
            type="button"
            data-testid="studio-snap-step-btn"
            onClick={() => onChangeSnapStep(cycleStepValue(WAREHOUSE_SNAP_STEPS, snapStep))}
            title={pickLangText(lang, {
              th: 'กดเพื่อเปลี่ยนระยะเลื่อน (เมตร)',
              en: 'Click to cycle move snap distance (m)',
              my: 'ရွှေ့မည့်အကွာအဝေးပြောင်းရန် နှိပ်ပါ',
              id: 'Klik untuk ubah jarak geser (m)',
              km: 'ចុចដើម្បីប្ដូរចម្ងាយរំកិល (ម៉ែត្រ)',
            })}
            className={`flex items-center justify-between rounded-lg bg-[#171c26] hover:bg-[#222938] border border-white/12 cursor-pointer transition-colors ${
              compactMobile ? 'h-[24px] px-2 text-[9px]' : 'h-[30px] px-2.5 text-[10.5px]'
            }`}
          >
            <span className="font-semibold text-slate-300">SNAP</span>
            <span className="font-mono-num tabular-nums font-bold text-sky-400">{snapStep}</span>
          </button>

          <button
            type="button"
            data-testid="studio-angle-step-btn"
            onClick={() => onChangeAngleStep(cycleStepValue(WAREHOUSE_ANGLE_STEPS_DEG, angleStepDeg))}
            title={pickLangText(lang, {
              th: 'กดเพื่อเปลี่ยนองศาหมุน',
              en: 'Click to cycle rotation angle step (deg)',
              my: 'လှည့်မည့်ဒီဂရီပြောင်းရန် နှိပ်ပါ',
              id: 'Klik untuk ubah sudut putar (derajat)',
              km: 'ចុចដើម្បីប្ដូរមុំបង្វិល (ដឺក្រេ)',
            })}
            className={`flex items-center justify-between rounded-lg bg-[#171c26] hover:bg-[#222938] border border-white/12 cursor-pointer transition-colors ${
              compactMobile ? 'h-[24px] px-2 text-[9px]' : 'h-[30px] px-2.5 text-[10.5px]'
            }`}
          >
            <span className="font-semibold text-slate-300">ANGLE</span>
            <span className="font-mono-num tabular-nums font-bold text-sky-400">{angleStepDeg}°</span>
          </button>
        </div>

        {/* 4x3 Directional Transform & Action Pad */}
        <div className={`grid grid-cols-4 ${compactMobile ? 'gap-1' : 'gap-1.5'}`}>
          {/* Row 1: LEFT | RIGHT | DELETE | CONFIRM */}
          <button
            type="button"
            data-testid="studio-nudge-left"
            disabled={!hasSelection}
            onClick={() => onNudge({ dx: -snapStep })}
            className={neutralPadBtn}
          >
            <ArrowLeft className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span className={`${compactMobile ? 'text-[7px]' : 'text-[8.5px]'} font-bold leading-none`}>LEFT</span>
          </button>

          <button
            type="button"
            data-testid="studio-nudge-right"
            disabled={!hasSelection}
            onClick={() => onNudge({ dx: snapStep })}
            className={neutralPadBtn}
          >
            <ArrowRight className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span className={`${compactMobile ? 'text-[7px]' : 'text-[8.5px]'} font-bold leading-none`}>RIGHT</span>
          </button>

          <button
            type="button"
            data-testid="studio-delete-btn"
            disabled={!hasSelection}
            onClick={onDelete}
            className={`${padBtnBase} ${
              hasSelection
                ? 'bg-rose-500/12 hover:bg-rose-500/25 border-rose-400/80 text-rose-300'
                : 'bg-[#141821] border-rose-500/30 text-rose-300/40 cursor-not-allowed'
            }`}
          >
            <Trash2 className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span className={`${compactMobile ? 'text-[7px]' : 'text-[8.5px]'} font-bold leading-none`}>DELETE</span>
          </button>

          <button
            type="button"
            data-testid="studio-confirm-btn"
            onClick={onConfirm}
            className={`${padBtnBase} bg-emerald-500/12 hover:bg-emerald-500/25 border-emerald-400/80 text-emerald-300`}
          >
            <Check className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span className={`${compactMobile ? 'text-[6.5px]' : 'text-[8px]'} font-bold leading-none`}>CONFIRM</span>
          </button>

          {/* Row 2: UP | FWD | FLOOR | FACE 0° */}
          <button
            type="button"
            data-testid="studio-nudge-up"
            disabled={!hasSelection}
            onClick={() => onNudge({ dy: snapStep })}
            className={neutralPadBtn}
          >
            <ArrowUp className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span className={`${compactMobile ? 'text-[7px]' : 'text-[8.5px]'} font-bold leading-none`}>UP</span>
          </button>

          <button
            type="button"
            data-testid="studio-nudge-fwd"
            disabled={!hasSelection}
            onClick={() => onNudge({ dz: -snapStep })}
            className={neutralPadBtn}
          >
            <ArrowUp className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span className={`${compactMobile ? 'text-[7px]' : 'text-[8.5px]'} font-bold leading-none`}>FWD</span>
          </button>

          <button
            type="button"
            data-testid="studio-snap-floor-btn"
            disabled={!hasSelection}
            onClick={onSnapFloor}
            title={pickLangText(lang, {
              th: 'วางแนบพื้นโกดังทันที',
              en: 'Snap down to warehouse floor',
              my: 'ကြမ်းပြင်ပေါ်သို့ ချက်ချင်းချ',
              id: 'Ratakan ke lantai gudang',
              km: 'ដាក់ផ្ទាល់ដីឃ្លាំង',
            })}
            className={neutralPadBtn}
          >
            <ArrowDownToLine className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span className={`${compactMobile ? 'text-[7px]' : 'text-[8.5px]'} font-bold leading-none`}>FLOOR</span>
          </button>

          <button
            type="button"
            data-testid="studio-reset-rot-btn"
            disabled={!hasSelection}
            onClick={onResetRotation}
            title={pickLangText(lang, {
              th: 'รีเซ็ตมุมหมุนเป็น 0°',
              en: 'Reset rotation to 0°',
              my: 'လှည့်ထားမှု 0° ပြန်ထား',
              id: 'Reset rotasi ke 0°',
              km: 'កំណត់មុំបង្វិលទៅ 0°',
            })}
            className={neutralPadBtn}
          >
            <RefreshCw className={compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
            <span className={`${compactMobile ? 'text-[7px]' : 'text-[8.5px]'} font-bold leading-none`}>0°</span>
          </button>

          {/* Row 3: DOWN | BACK | ROT - | ROT + */}
          <button
            type="button"
            data-testid="studio-nudge-down"
            disabled={!hasSelection}
            onClick={() => onNudge({ dy: -snapStep })}
            className={neutralPadBtn}
          >
            <ArrowDown className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span className={`${compactMobile ? 'text-[7px]' : 'text-[8.5px]'} font-bold leading-none`}>DOWN</span>
          </button>

          <button
            type="button"
            data-testid="studio-nudge-back"
            disabled={!hasSelection}
            onClick={() => onNudge({ dz: snapStep })}
            className={neutralPadBtn}
          >
            <ArrowDown className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span className={`${compactMobile ? 'text-[7px]' : 'text-[8.5px]'} font-bold leading-none`}>BACK</span>
          </button>

          <button
            type="button"
            data-testid="studio-rot-left"
            disabled={!hasSelection}
            onClick={() => onNudge({ dRotY: -angleRad })}
            className={neutralPadBtn}
          >
            <RotateCcw className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span className={`${compactMobile ? 'text-[6.5px]' : 'text-[8px]'} font-bold leading-none`}>ROT -</span>
          </button>

          <button
            type="button"
            data-testid="studio-rot-right"
            disabled={!hasSelection}
            onClick={() => onNudge({ dRotY: angleRad })}
            className={neutralPadBtn}
          >
            <RotateCw className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span className={`${compactMobile ? 'text-[6.5px]' : 'text-[8px]'} font-bold leading-none`}>ROT +</span>
          </button>
        </div>

        {/* Quiet Selection Readout Footer */}
        <div
          className={`flex items-center justify-between pt-0.5 text-slate-400 ${
            compactMobile ? 'text-[8.5px]' : 'text-[10px]'
          }`}
        >
          <span>
            {hasSelection
              ? selectedCount > 1
                ? pickLangText(lang, {
                    th: `เลือกอยู่ ${selectedCount} ชิ้น`,
                    en: `${selectedCount} selected`,
                    my: `${selectedCount} ခုရွေးထား`,
                    id: `${selectedCount} dipilih`,
                    km: `បានជ្រើស ${selectedCount}`,
                  })
                : pickLangText(lang, {
                    th: 'เลือก 1 ชิ้น · กดปุ่มเพื่อจัดวาง',
                    en: '1 selected · ready to nudge',
                    my: '1 ခုရွေးထားသည်',
                    id: '1 dipilih · siap atur',
                    km: 'បានជ្រើស 1',
                  })
              : pickLangText(lang, {
                  th: 'แตะลำโพงในโกดังเพื่อแก้ไข',
                  en: 'Tap a speaker in zone to edit',
                  my: 'ပြင်ရန် စပီကာကိုနှိပ်ပါ',
                  id: 'Ketuk speaker untuk ubah',
                  km: 'ចុចធុងបាសដើម្បីកែ',
                })}
          </span>
          {!compactMobile && (
            <span className="font-mono-num tabular-nums text-sky-400/90">
              {snapStep}m · {angleStepDeg}°
            </span>
          )}
        </div>
      </div>
    </aside>
  );
};
