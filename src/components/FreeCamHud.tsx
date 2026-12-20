import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  Gauge,
  RotateCcw,
  RotateCw,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from './Icons';
import {
  FREE_CAM_FOV_DEFAULT,
  FREE_CAM_FOV_MAX,
  FREE_CAM_FOV_MIN,
  type FreeCamInput,
  type FreeCamState,
} from '../game/catalog';
import { t, pickLangText } from '../game/i18n';
import type { LanguageCode } from '../game/types';

interface FreeCamHudProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  showTouchControls?: boolean;
  freeCam: FreeCamState;
  uiHidden: boolean;
  onToggleHideUi: () => void;
  onNudge: (delta: Partial<FreeCamInput>, dtSec?: number) => void;
  onHoldInput: (
    partial: Partial<{
      forward: number;
      right: number;
      up: number;
      yawRate: number;
      pitchRate: number;
      zoomRate: number;
    }>,
  ) => void;
  onChangeFov: (fov: number) => void;
  onToggleSpeed: () => void;
  onResetView: () => void;
  onCapturePhoto: () => void;
  lastPhotoUrl: string | null;
  onClearPhoto: () => void;
  onExitFreeCam: () => void;
}

export const FreeCamHud: React.FC<FreeCamHudProps> = ({
  lang = 'th',
  compactMobile = false,
  showTouchControls = true,
  freeCam,
  uiHidden,
  onToggleHideUi,
  onNudge,
  onHoldInput,
  onChangeFov,
  onToggleSpeed,
  onResetView,
  onCapturePhoto,
  lastPhotoUrl,
  onClearPhoto,
  onExitFreeCam,
}) => {
  const [shutterFlash, setShutterFlash] = useState(false);

  if (!freeCam.active) return null;

  const triggerCapture = () => {
    setShutterFlash(true);
    window.setTimeout(() => setShutterFlash(false), 180);
    onCapturePhoto();
  };

  const zoomPercent = Math.round(((FREE_CAM_FOV_MAX - freeCam.fov) / (FREE_CAM_FOV_MAX - FREE_CAM_FOV_MIN)) * 100);
  const btnCls = compactMobile ? 'px-1.5 py-1 text-[10px]' : 'px-2 py-1.5 text-xs';
  const moveBtnCls = compactMobile ? 'px-1.5 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs';
  const iconCls = compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5';

  if (uiHidden) {
    return (
      <>
        {shutterFlash && (
          <div className="fixed inset-0 z-50 bg-white/80 pointer-events-none transition-opacity" />
        )}
        <div
          className={`fixed z-30 flex items-center gap-2 pointer-events-auto ${
            compactMobile ? 'bottom-2 right-2' : 'bottom-3 right-3'
          }`}
        >
          <button
            type="button"
            data-testid="freecam-capture-btn"
            onClick={triggerCapture}
            className={`flex items-center gap-1.5 rounded-full bg-amber-500 hover:bg-amber-400 text-[#0b0d11] font-bold shadow-xl cursor-pointer ${
              compactMobile ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'
            }`}
          >
            <Camera className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span>{pickLangText(lang, { th: 'ถ่ายรูป', en: 'Capture', my: 'ဓာတ်ပုံရိုက်', id: 'Ambil Foto', km: 'ថតរូប' })}</span>
          </button>
          <button
            type="button"
            data-testid="freecam-show-ui-btn"
            onClick={onToggleHideUi}
            className={`flex items-center gap-1.5 rounded-full bg-[#0e1118]/90 hover:bg-[#171d29] border border-white/20 font-semibold text-slate-200 shadow-xl cursor-pointer ${
              compactMobile ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
            }`}
          >
            <Eye className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {compactMobile
                ? pickLangText(lang, { th: 'แสดง UI', en: 'Show UI', my: 'UI ပြ', id: 'Tampil UI', km: 'បង្ហាញ UI' })
                : pickLangText(lang, { th: 'แสดงปุ่มฟรีแคม (H)', en: 'Show UI (H)', my: 'UI ပြ (H)', id: 'Tampilkan UI (H)', km: 'បង្ហាញប៊ូតុង (H)' })}
            </span>
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      {/* Camera Shutter Flash Effect */}
      {shutterFlash && (
        <div className="fixed inset-0 z-50 bg-white/80 pointer-events-none transition-opacity" />
      )}

      {/* Subtle Photo Viewfinder Rule-of-Thirds Frame Corners */}
      <div className={`fixed z-10 pointer-events-none ${compactMobile ? 'inset-3' : 'inset-6 sm:inset-10'}`}>
        <div
          className={`absolute top-0 left-0 border-t-2 border-l-2 border-amber-400/60 rounded-tl ${
            compactMobile ? 'w-5 h-5' : 'w-7 h-7'
          }`}
        />
        <div
          className={`absolute top-0 right-0 border-t-2 border-r-2 border-amber-400/60 rounded-tr ${
            compactMobile ? 'w-5 h-5' : 'w-7 h-7'
          }`}
        />
        <div
          className={`absolute bottom-0 left-0 border-b-2 border-l-2 border-amber-400/60 rounded-bl ${
            compactMobile ? 'w-5 h-5' : 'w-7 h-7'
          }`}
        />
        <div
          className={`absolute bottom-0 right-0 border-b-2 border-r-2 border-amber-400/60 rounded-br ${
            compactMobile ? 'w-5 h-5' : 'w-7 h-7'
          }`}
        />
      </div>

      {/* Top Free Cam Status & Telemetry Bar */}
      <div
        data-testid="freecam-status-bar"
        className={`fixed left-1/2 -translate-x-1/2 z-20 pointer-events-auto flex flex-wrap items-center justify-center rounded-full bg-[#0d121c]/95 border border-amber-400/60 shadow-2xl ${
          compactMobile ? 'top-10 gap-1.5 px-2.5 py-1 text-[10px] max-w-[96vw]' : 'top-14 gap-2 px-3.5 py-1.5 text-xs'
        }`}
      >
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <Video className={`${iconCls} text-amber-400`} />
        <span className="font-bold text-amber-300 whitespace-nowrap" title={t(lang, 'freeCamHint')}>
          {compactMobile ? 'FREE CAM' : t(lang, 'freeCamTitle')}
        </span>
        {!compactMobile && (
          <span className="hidden sm:inline text-slate-400 font-mono-num">
            X {freeCam.x.toFixed(1)} · Y {freeCam.y.toFixed(1)} · Z {freeCam.z.toFixed(1)} · {t(lang, 'freeCamFovLabel')} {Math.round(freeCam.fov)}°
          </span>
        )}
        <button
          type="button"
          data-testid="freecam-hide-ui-btn"
          onClick={onToggleHideUi}
          className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
        >
          <EyeOff className="w-3 h-3 text-sky-300" />
          <span>
            {compactMobile
              ? pickLangText(lang, { th: 'ซ่อน UI', en: 'Hide UI', my: 'UI ဝှက်', id: 'Sembunyi UI', km: 'លាក់ UI' })
              : pickLangText(lang, { th: 'ซ่อน UI (H)', en: 'Hide UI (H)', my: 'UI ဝှက် (H)', id: 'Sembunyikan UI (H)', km: 'លាក់ UI (H)' })}
          </span>
        </button>
        <button
          type="button"
          data-testid="exit-freecam-btn"
          onClick={onExitFreeCam}
          aria-label={t(lang, 'freeCamExitBtn')}
          className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600 hover:bg-rose-500 text-[10px] font-bold text-white cursor-pointer whitespace-nowrap"
        >
          <X className="w-3 h-3" />
          <span>{compactMobile ? pickLangText(lang, { th: 'ออก', en: 'Exit', my: 'ထွက်', id: 'Keluar', km: 'ចេញ' }) : t(lang, 'freeCamExitBtn')}</span>
        </button>
      </div>

      {/* Captured Photo Preview & Instant Download Card */}
      {lastPhotoUrl && (
        <div
          data-testid="freecam-photo-preview"
          className={`fixed z-30 pointer-events-auto rounded-xl bg-[#0e131d]/96 border border-amber-400/60 shadow-2xl ${
            compactMobile
              ? 'top-20 right-2 w-48 p-2 space-y-1.5'
              : 'top-28 right-3 sm:right-5 w-64 sm:w-72 p-2.5 space-y-2'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`${compactMobile ? 'text-[10px]' : 'text-xs'} font-bold text-amber-300 flex items-center gap-1`}>
              <Camera className="w-3.5 h-3.5" />
              <span>{pickLangText(lang, { th: 'ถ่ายภาพสำเร็จแล้ว!', en: 'Photo Captured!', my: 'ဓာတ်ပုံရိုက်ပြီး!', id: 'Foto Berhasil Diambil!', km: 'ថតរូបបានជោគជ័យ!' })}</span>
            </span>
            <button
              type="button"
              onClick={onClearPhoto}
              aria-label={pickLangText(lang, { th: 'ปิดพรีวิวรูปถ่าย', en: 'Close photo preview', my: 'ပုံကြည့်ခြင်းပိတ်', id: 'Tutup pratinjau foto', km: 'បិទមើលរូបភាព' })}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <img
            src={lastPhotoUrl}
            alt="Free Cam snapshot"
            className={`w-full object-cover rounded-lg border border-white/15 bg-black ${
              compactMobile ? 'h-24' : 'h-36'
            }`}
          />
          <div className="flex items-center gap-1.5">
            <a
              href={lastPhotoUrl}
              download={`kfw2-freecam-${Date.now()}.png`}
              data-testid="freecam-download-photo-link"
              className={`flex-1 flex items-center justify-center gap-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-[#0b0d11] font-bold cursor-pointer ${
                compactMobile ? 'py-1 px-2 text-[10px]' : 'py-1.5 px-2.5 text-xs'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{pickLangText(lang, { th: 'บันทึกภาพ PNG', en: 'Save PNG', my: 'PNG သိမ်းမည်', id: 'Simpan PNG', km: 'រក្សាទុក PNG' })}</span>
            </a>
            <button
              type="button"
              onClick={onClearPhoto}
              className={`rounded-md bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer ${
                compactMobile ? 'py-1 px-2 text-[10px]' : 'py-1.5 px-2.5 text-xs'
              }`}
            >
              {pickLangText(lang, { th: 'ปิด', en: 'Close', my: 'ပိတ်', id: 'Tutup', km: 'បិទ' })}
            </button>
          </div>
        </div>
      )}

      {/* Bottom Free Cam Flight, Rotation, Zoom & Shutter Control Dock */}
      <div
        data-testid="freecam-hud"
        data-touch-controls={showTouchControls ? '1' : '0'}
        className={`fixed left-1/2 -translate-x-1/2 z-20 pointer-events-auto rounded-xl bg-[#0d111a]/95 border border-white/15 shadow-2xl flex flex-wrap items-center justify-between ${
          compactMobile
            ? 'bottom-1.5 w-[calc(100vw-16px)] px-2 py-1.5 gap-1.5'
            : showTouchControls
              ? 'bottom-2.5 w-[min(940px,calc(100vw-20px))] px-3 py-2.5 gap-2.5'
              : 'bottom-2.5 max-w-[calc(100vw-20px)] px-3 py-2 gap-2.5'
        }`}
      >
        {showTouchControls ? (
          <div data-testid="freecam-touch-controls" className="contents">
            {/* 1) 6-DOF Flight Movement Pad */}
            <div className="flex items-center gap-1">
          {!compactMobile && (
            <span className="hidden lg:inline text-[11px] font-semibold text-slate-400 mr-1">
              {pickLangText(lang, { th: 'บินเคลื่อนที่:', en: 'Fly:', my: 'ပျံ:', id: 'Terbang:', km: 'ហោះ:' })}
            </span>
          )}
          <button
            type="button"
            data-testid="freecam-move-forward"
            onClick={() => onNudge({ forward: 1 }, 0.24)}
            onPointerDown={() => onHoldInput({ forward: 1 })}
            onPointerUp={() => onHoldInput({ forward: 0 })}
            onPointerLeave={() => onHoldInput({ forward: 0 })}
            aria-label={pickLangText(lang, { th: 'บินเดินหน้า', en: 'Fly forward', my: 'ရှေ့ပျံ', id: 'Terbang maju', km: 'ហោះទៅមុខ' })}
            className={`flex items-center gap-1 rounded-md bg-[#182030] hover:bg-[#243048] border border-white/10 font-semibold text-slate-100 cursor-pointer ${moveBtnCls}`}
          >
            <ArrowUp className={`${iconCls} text-emerald-400`} />
            <span>{pickLangText(lang, { th: 'หน้า', en: 'Fwd', my: 'ရှေ့', id: 'Maju', km: 'មុខ' })}</span>
          </button>
          <button
            type="button"
            data-testid="freecam-move-backward"
            onClick={() => onNudge({ forward: -1 }, 0.24)}
            onPointerDown={() => onHoldInput({ forward: -1 })}
            onPointerUp={() => onHoldInput({ forward: 0 })}
            onPointerLeave={() => onHoldInput({ forward: 0 })}
            aria-label={pickLangText(lang, { th: 'บินถอยหลัง', en: 'Fly backward', my: 'နောက်ပျံ', id: 'Terbang mundur', km: 'ហោះថយក្រោយ' })}
            className={`flex items-center gap-1 rounded-md bg-[#182030] hover:bg-[#243048] border border-white/10 font-semibold text-slate-100 cursor-pointer ${moveBtnCls}`}
          >
            <ArrowDown className={`${iconCls} text-emerald-400`} />
            <span>{pickLangText(lang, { th: 'ถอยหลัง', en: 'Back', my: 'နောက်', id: 'Mundur', km: 'ក្រោយ' })}</span>
          </button>
          <button
            type="button"
            data-testid="freecam-move-left"
            onClick={() => onNudge({ right: -1 }, 0.24)}
            onPointerDown={() => onHoldInput({ right: -1 })}
            onPointerUp={() => onHoldInput({ right: 0 })}
            onPointerLeave={() => onHoldInput({ right: 0 })}
            aria-label={pickLangText(lang, { th: 'บินไปทางซ้าย', en: 'Fly left', my: 'ဘယ်ပျံ', id: 'Terbang kiri', km: 'ហោះទៅឆ្វេង' })}
            className={`flex items-center gap-1 rounded-md bg-[#182030] hover:bg-[#243048] border border-white/10 font-semibold text-slate-100 cursor-pointer ${moveBtnCls}`}
          >
            <ArrowLeft className={`${iconCls} text-emerald-400`} />
            <span>{pickLangText(lang, { th: 'ซ้าย', en: 'Left', my: 'ဘယ်', id: 'Kiri', km: 'ឆ្វេង' })}</span>
          </button>
          <button
            type="button"
            data-testid="freecam-move-right"
            onClick={() => onNudge({ right: 1 }, 0.24)}
            onPointerDown={() => onHoldInput({ right: 1 })}
            onPointerUp={() => onHoldInput({ right: 0 })}
            onPointerLeave={() => onHoldInput({ right: 0 })}
            aria-label={pickLangText(lang, { th: 'บินไปทางขวา', en: 'Fly right', my: 'ညာပျံ', id: 'Terbang kanan', km: 'ហោះទៅស្តាំ' })}
            className={`flex items-center gap-1 rounded-md bg-[#182030] hover:bg-[#243048] border border-white/10 font-semibold text-slate-100 cursor-pointer ${moveBtnCls}`}
          >
            <ArrowRight className={`${iconCls} text-emerald-400`} />
            <span>{pickLangText(lang, { th: 'ขวา', en: 'Right', my: 'ညာ', id: 'Kanan', km: 'ស្តាំ' })}</span>
          </button>
          <button
            type="button"
            data-testid="freecam-move-up"
            onClick={() => onNudge({ up: 1 }, 0.24)}
            onPointerDown={() => onHoldInput({ up: 1 })}
            onPointerUp={() => onHoldInput({ up: 0 })}
            onPointerLeave={() => onHoldInput({ up: 0 })}
            aria-label={pickLangText(lang, { th: 'บินขึ้น', en: 'Fly up', my: 'အပေါ်တက်', id: 'Terbang naik', km: 'ហោះឡើង' })}
            className={`flex items-center gap-0.5 rounded-md bg-[#182030] hover:bg-[#243048] border border-white/10 font-semibold text-sky-300 cursor-pointer ${btnCls}`}
          >
            <ChevronUp className={iconCls} />
            <span>{pickLangText(lang, { th: 'ขึ้น', en: 'Up', my: 'တက်', id: 'Naik', km: 'ឡើង' })}</span>
          </button>
          <button
            type="button"
            data-testid="freecam-move-down"
            onClick={() => onNudge({ up: -1 }, 0.24)}
            onPointerDown={() => onHoldInput({ up: -1 })}
            onPointerUp={() => onHoldInput({ up: 0 })}
            onPointerLeave={() => onHoldInput({ up: 0 })}
            aria-label={pickLangText(lang, { th: 'บินลง', en: 'Fly down', my: 'အောက်ဆင်း', id: 'Terbang turun', km: 'ហោះចុះ' })}
            className={`flex items-center gap-0.5 rounded-md bg-[#182030] hover:bg-[#243048] border border-white/10 font-semibold text-sky-300 cursor-pointer ${btnCls}`}
          >
            <ChevronDown className={iconCls} />
            <span>{pickLangText(lang, { th: 'ลง', en: 'Down', my: 'ဆင်း', id: 'Turun', km: 'ចុះ' })}</span>
          </button>
        </div>

        {/* 2) Free Camera Rotation Pad */}
        <div className="flex items-center gap-1">
          {!compactMobile && (
            <span className="hidden xl:inline text-[11px] font-semibold text-slate-400 mr-1">
              {pickLangText(lang, { th: 'หมุนกล้อง:', en: 'Aim:', my: 'ချိန်:', id: 'Arah:', km: 'បង្វិល:' })}
            </span>
          )}
          <button
            type="button"
            data-testid="freecam-rotate-left"
            onClick={() => onNudge({ yawDelta: 0.22 }, 0.05)}
            onPointerDown={() => onHoldInput({ yawRate: 1 })}
            onPointerUp={() => onHoldInput({ yawRate: 0 })}
            onPointerLeave={() => onHoldInput({ yawRate: 0 })}
            aria-label={pickLangText(lang, { th: 'หมุนกล้องซ้าย', en: 'Look left', my: 'ဘယ်ကြည့်', id: 'Lihat kiri', km: 'មើលឆ្វេង' })}
            className={`rounded-md bg-[#182030] hover:bg-[#243048] border border-white/10 text-amber-300 cursor-pointer ${btnCls}`}
          >
            {pickLangText(lang, { th: 'หันซ้าย', en: 'Yaw L', my: 'ဘယ်လှည့်', id: 'Putar Kiri', km: 'បែរឆ្វេង' })}
          </button>
          <button
            type="button"
            data-testid="freecam-rotate-right"
            onClick={() => onNudge({ yawDelta: -0.22 }, 0.05)}
            onPointerDown={() => onHoldInput({ yawRate: -1 })}
            onPointerUp={() => onHoldInput({ yawRate: 0 })}
            onPointerLeave={() => onHoldInput({ yawRate: 0 })}
            aria-label={pickLangText(lang, { th: 'หมุนกล้องขวา', en: 'Look right', my: 'ညာကြည့်', id: 'Lihat kanan', km: 'មើលស្តាំ' })}
            className={`rounded-md bg-[#182030] hover:bg-[#243048] border border-white/10 text-amber-300 cursor-pointer ${btnCls}`}
          >
            {pickLangText(lang, { th: 'หันขวา', en: 'Yaw R', my: 'ညာလှည့်', id: 'Putar Kanan', km: 'បែរស្តាំ' })}
          </button>
          <button
            type="button"
            data-testid="freecam-pitch-up"
            onClick={() => onNudge({ pitchDelta: -0.15 }, 0.05)}
            onPointerDown={() => onHoldInput({ pitchRate: -1 })}
            onPointerUp={() => onHoldInput({ pitchRate: 0 })}
            onPointerLeave={() => onHoldInput({ pitchRate: 0 })}
            aria-label={pickLangText(lang, { th: 'เงยกล้องขึ้น', en: 'Look up', my: 'အပေါ်ကြည့်', id: 'Lihat atas', km: 'ងើយឡើង' })}
            className={`rounded-md bg-[#182030] hover:bg-[#243048] border border-white/10 text-amber-300 cursor-pointer ${btnCls}`}
          >
            {pickLangText(lang, { th: 'เงย', en: 'Up', my: 'အပေါ်', id: 'Atas', km: 'ឡើង' })}
          </button>
            <button
              type="button"
              data-testid="freecam-pitch-down"
              onClick={() => onNudge({ pitchDelta: 0.15 }, 0.05)}
              onPointerDown={() => onHoldInput({ pitchRate: 1 })}
              onPointerUp={() => onHoldInput({ pitchRate: 0 })}
              onPointerLeave={() => onHoldInput({ pitchRate: 0 })}
              aria-label={pickLangText(lang, { th: 'ก้มกล้องลง', en: 'Look down', my: 'အောက်ကြည့်', id: 'Lihat bawah', km: 'ឱនចុះ' })}
              className={`rounded-md bg-[#182030] hover:bg-[#243048] border border-white/10 text-amber-300 cursor-pointer ${btnCls}`}
            >
              {pickLangText(lang, { th: 'ก้ม', en: 'Down', my: 'အောက်', id: 'Bawah', km: 'ចុះ' })}
            </button>
            </div>
          </div>
        ) : (
          <span
            data-testid="freecam-pc-hint"
            className="text-[11px] font-medium text-slate-300 whitespace-nowrap px-1"
          >
            {pickLangText(lang, {
              th: 'WASD บิน · E/Q ขึ้น-ลง · ลากเมาส์หมุน',
              en: 'WASD Fly · E/Q Up/Down · Drag Look',
              my: 'WASD ပျံ · E/Q တက်/ဆင်း · မောက်စ်ဆွဲလှည့်',
              id: 'WASD Terbang · E/Q Naik/Turun · Seret Kamera',
              km: 'WASD ហោះ · E/Q ឡើង/ចុះ · អូសម៉ៅបង្វិល',
            })}
          </span>
        )}

        {/* 3) Zoom In / Out & Speed Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            data-testid="freecam-zoom-in"
            onClick={() => onChangeFov(freeCam.fov - 8)}
            aria-label={pickLangText(lang, { th: 'ซูมเข้า', en: 'Zoom in', my: 'ချဲ့', id: 'Perbesar', km: 'ពង្រីក' })}
            className={`flex items-center gap-1 rounded-md bg-[#182030] hover:bg-[#243048] border border-white/10 font-semibold text-sky-300 cursor-pointer ${btnCls}`}
          >
            <ZoomIn className={iconCls} />
            <span>{compactMobile ? '+' : pickLangText(lang, { th: 'ซูมเข้า', en: 'Zoom+', my: 'ချဲ့+', id: 'Zoom+', km: 'ពង្រីក+' })}</span>
          </button>
          <input
            type="range"
            data-testid="freecam-fov-slider"
            aria-label={t(lang, 'freeCamFovLabel')}
            min={FREE_CAM_FOV_MIN}
            max={FREE_CAM_FOV_MAX}
            step={1}
            value={Math.round(freeCam.fov)}
            onChange={(e) => onChangeFov(Number(e.target.value))}
            className={`${compactMobile ? 'w-14' : 'w-20'} accent-amber-400 cursor-pointer`}
            title={`Zoom ${zoomPercent}% (FOV ${Math.round(freeCam.fov)}°)`}
          />
          <button
            type="button"
            data-testid="freecam-zoom-out"
            onClick={() => onChangeFov(freeCam.fov + 8)}
            aria-label={pickLangText(lang, { th: 'ซูมออก', en: 'Zoom out', my: 'ချုံ့', id: 'Perkecil', km: 'បង្រួម' })}
            className={`flex items-center gap-1 rounded-md bg-[#182030] hover:bg-[#243048] border border-white/10 font-semibold text-sky-300 cursor-pointer ${btnCls}`}
          >
            <ZoomOut className={iconCls} />
            <span>{compactMobile ? '-' : pickLangText(lang, { th: 'ซูมออก', en: 'Zoom-', my: 'ချုံ့-', id: 'Zoom-', km: 'បង្រួម-' })}</span>
          </button>

          <button
            type="button"
            data-testid="freecam-speed-btn"
            onClick={onToggleSpeed}
            title={pickLangText(lang, {
              th: 'ปรับความเร็วการบินฟรีแคม (หรือกด Shift ค้าง)',
              en: 'Toggle flight speed (or hold Shift)',
              my: 'ပျံသန်းနှုန်းပြောင်း (သို့ Shift ဖိထား)',
              id: 'Ubah kecepatan terbang (atau tahan Shift)',
              km: 'ប្តូរល្បឿនហោះ (ឬចុច Shift ឱ្យជាប់)',
            })}
            className={`flex items-center gap-1 rounded-md border font-semibold cursor-pointer ${btnCls} ${
              freeCam.speedMultiplier > 1.5
                ? 'bg-amber-500/25 border-amber-400/60 text-amber-300'
                : 'bg-[#182030] border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <Gauge className={iconCls} />
            <span>{freeCam.speedMultiplier > 1.5 ? '2.5x' : '1x'}</span>
          </button>

          <button
            type="button"
            data-testid="freecam-reset-btn"
            onClick={() => {
              onChangeFov(FREE_CAM_FOV_DEFAULT);
              onResetView();
            }}
            aria-label={pickLangText(lang, { th: 'รีเซ็ตมุมกล้องฟรีแคม', en: 'Reset camera', my: 'ကင်မရာပြန်ချိန်', id: 'Reset kamera', km: 'កំណត់កាមេរ៉ាឡើងវិញ' })}
            className="p-1.5 rounded-md bg-[#182030] hover:bg-[#243048] border border-white/10 text-slate-300 hover:text-white cursor-pointer"
          >
            <RotateCcw className={iconCls} />
          </button>
        </div>

        {/* 4) Primary Action: Capture Photo Button */}
        <button
          type="button"
          data-testid="freecam-capture-btn"
          onClick={triggerCapture}
          className={`flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0b0d11] font-bold shadow-lg cursor-pointer whitespace-nowrap ${
            compactMobile ? 'px-2.5 py-1 text-[10px]' : 'px-3.5 py-1.5 text-xs gap-1.5'
          }`}
        >
          <Camera className={compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          <span>
            {compactMobile
              ? pickLangText(lang, { th: 'ถ่ายรูป', en: 'Photo', my: 'ဓာတ်ပုံ', id: 'Foto', km: 'រូប' })
              : pickLangText(lang, { th: 'ถ่ายรูปบันทึกภาพ', en: 'Capture Photo', my: 'ဓာတ်ပုံရိုက်မည်', id: 'Ambil Foto', km: 'ថតរូបទុក' })}
          </span>
        </button>
      </div>
    </>
  );
};
