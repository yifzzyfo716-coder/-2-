import React from 'react';
import { AlertTriangle, RefreshCw, Volume2 } from './Icons';
import {
  SERVER_MAINTENANCE_DURATION_MS,
  formatCountdownClock,
  type ServerRestartState,
} from '../game/serverRestart';
import { pickLangText } from '../game/i18n';
import type { LanguageCode } from '../game/types';

interface ServerRestartOverlayProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  restartState: ServerRestartState;
  nowMs: number;
  announcementToastVisible: boolean;
}

export const ServerRestartOverlay: React.FC<ServerRestartOverlayProps> = ({
  lang = 'th',
  compactMobile = false,
  restartState,
  nowMs,
  announcementToastVisible,
}) => {
  if (restartState.mode === 'maintenance') {
    const endsAt = restartState.maintenanceEndsAt ?? nowMs;
    const remainMs = Math.max(0, endsAt - nowMs);
    const remainSec = Math.ceil(remainMs / 1000);
    const progressPct = Math.max(
      0,
      Math.min(100, ((SERVER_MAINTENANCE_DURATION_MS - remainMs) / SERVER_MAINTENANCE_DURATION_MS) * 100),
    );

    return (
      <div
        data-testid="server-maintenance-overlay"
        className="fixed inset-0 z-40 pointer-events-auto flex items-center justify-center bg-[#090c12]/45 px-4"
      >
        <div className="w-full max-w-md rounded-2xl bg-[#10141c]/95 border border-amber-400/50 shadow-2xl p-6 text-center flex flex-col items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/45 flex items-center justify-center">
            <RefreshCw className="w-6 h-6 text-amber-300 animate-spin" />
          </div>

          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-white tracking-wide">
              {pickLangText(lang, {
                th: 'กำลังบำรุงรักษาเซิร์ฟเวอร์',
                en: 'Server Maintenance',
                my: 'ဆာဗာပြုပြင်ထိန်းသိမ်းနေသည်',
                id: 'Pemeliharaan Server',
                km: 'កំពុងថែទាំម៉ាស៊ីនមេ',
              })}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {pickLangText(lang, {
                th: 'ระบบกำลังรีเซ็ตและดูแลรักษาเซิร์ฟเวอร์ชั่วคราว มุมกล้องจะค้างไว้และยังคงได้ยินเสียงบรรยากาศตามปกติ',
                en: 'The server is temporarily restarting. Camera holds overhead while ambient sound continues.',
                my: 'ဆာဗာကို ခေတ္တပြန်လည်စတင်နေပါသည်။',
                id: 'Server sedang dimulai ulang sementara. Suara lingkungan tetap berjalan.',
                km: 'ម៉ាស៊ីនមេកំពុងចាប់ផ្ដើមឡើងវិញបណ្ដោះអាសន្ន។',
              })}
            </p>
          </div>

          <div className="w-full space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-amber-300">
                {pickLangText(lang, {
                  th: 'กระบวนการบำรุงรักษา',
                  en: 'Maintenance Process',
                  my: 'ပြုပြင်နေစဉ်',
                  id: 'Proses Pemeliharaan',
                  km: 'ដំណើរការថែទាំ',
                })}
              </span>
              <span
                data-testid="server-maintenance-remaining"
                className="font-mono-num tabular-nums text-white"
              >
                {remainSec}s
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#1a202d] overflow-hidden border border-white/10">
              <div
                className="h-full bg-amber-400 transition-all duration-300"
                style={{ width: `${progressPct.toFixed(1)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const remainMs = Math.max(0, restartState.targetAt - nowMs);
  const isUrgent = remainMs <= 5 * 60_000;
  const isCritical = remainMs <= 60_000;
  const activeMin = restartState.activeAnnouncementMin;

  return (
    <div
      data-testid="server-restart-hud"
      className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center gap-1.5 ${
        compactMobile ? 'top-1.5' : 'top-2.5'
      }`}
    >
      {/* Compact Always-Visible Server Restart Countdown Chip */}
      <div
        className={`flex items-center gap-2 rounded-lg border shadow-lg ${
          compactMobile ? 'px-2.5 py-0.5 text-[10px]' : 'px-3 py-1 text-[11.5px]'
        } ${
          isCritical
            ? 'bg-[#2a0f14]/95 border-rose-400/80 text-rose-100'
            : isUrgent
              ? 'bg-[#23190c]/95 border-amber-400/75 text-amber-100'
              : 'bg-[#10141c]/92 border-white/15 text-slate-200'
        }`}
      >
        <AlertTriangle
          className={`shrink-0 ${compactMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} ${
            isCritical ? 'text-rose-400' : isUrgent ? 'text-amber-400' : 'text-sky-400'
          }`}
        />
        <span className="font-bold tracking-wide whitespace-nowrap">SERVER RESTART</span>
        {restartState.scheduledTimeLabel && (
          <span
            data-testid="server-restart-slot-label"
            className="font-mono-num tabular-nums font-semibold text-amber-300/95"
          >
            {restartState.scheduledTimeLabel}
          </span>
        )}
        <span
          data-testid="server-restart-countdown"
          className="font-mono-num tabular-nums font-bold text-white"
        >
          {formatCountdownClock(remainMs)}
        </span>
      </div>

      {/* Temporary Voice Announcement Banner (shows when TTS announces a minute mark) */}
      {announcementToastVisible && activeMin !== null && (
        <div
          data-testid="server-restart-announce-banner"
          className={`flex items-center gap-2 rounded-lg bg-[#10141c]/95 border border-amber-400/70 shadow-xl text-amber-200 font-semibold ${
            compactMobile ? 'px-2.5 py-1 text-[10px]' : 'px-3.5 py-1.5 text-xs'
          }`}
        >
          <Volume2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="whitespace-nowrap">
            {pickLangText(lang, {
              th: `ประกาศ: เซิร์ฟเวอร์จะทำการรีเซ็ตภายใน ${activeMin} นาที`,
              en: `Notice: Server restarting in ${activeMin} minute(s)`,
              my: `ကြေညာချက်: ဆာဗာသည် ${activeMin} မိနစ်အတွင်း ပြန်လည်စတင်မည်`,
              id: `Pengumuman: Server restart dalam ${activeMin} menit`,
              km: `សេចក្ដីជូនដំណឹង: ម៉ាស៊ីនមេនឹងចាប់ផ្ដើមឡើងវិញក្នុង ${activeMin} នាទី`,
            })}
          </span>
        </div>
      )}
    </div>
  );
};
