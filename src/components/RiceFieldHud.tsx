import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, Coins, Music, Sparkles, Sprout } from './Icons';
import type { LanguageCode, RiceFieldShiftSummary, RiceFieldWorkSnapshot } from '../game/types';
import { RICE_FIELD_ZONE_LAYOUT } from '../game/catalog';
import { t } from '../game/i18n';

interface RiceFieldHudProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  workState: RiceFieldWorkSnapshot;
  summary: RiceFieldShiftSummary | null;
  walletMoney: number;
  drivingVehicle: boolean;
  onHarvest: () => void;
  onCloseSummary: () => void;
}

function formatShiftDuration(sec: number): string {
  const safe = Math.max(1, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const RiceFieldHud: React.FC<RiceFieldHudProps> = ({
  lang = 'th',
  compactMobile = false,
  workState,
  summary,
  walletMoney,
  drivingVehicle,
  onHarvest,
  onCloseSummary,
}) => {
  const [cutPopup, setCutPopup] = useState<{
    seq: number;
    payout: number;
    grade: 'normal' | 'good' | 'perfect';
  } | null>(null);

  useEffect(() => {
    if (!workState.lastCutSeq || !workState.lastCutGrade || workState.lastCutPayout <= 0) return;
    const seq = workState.lastCutSeq;
    setCutPopup({
      seq,
      payout: workState.lastCutPayout,
      grade: workState.lastCutGrade,
    });
    const timer = window.setTimeout(() => {
      setCutPopup((cur) => (cur?.seq === seq ? null : cur));
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [workState.lastCutSeq, workState.lastCutGrade, workState.lastCutPayout]);

  const goodHalfPct = RICE_FIELD_ZONE_LAYOUT.goodWindowHalf * 100;
  const perfectHalfPct = RICE_FIELD_ZONE_LAYOUT.perfectWindowHalf * 100;
  const cursorPct = Math.max(2, Math.min(98, workState.timingCursor * 100));

  const gradeText =
    cutPopup?.grade === 'perfect'
      ? t(lang, 'riceGradePerfect')
      : cutPopup?.grade === 'good'
        ? t(lang, 'riceGradeGood')
        : t(lang, 'riceGradeNormal');

  return (
    <>
      {/* Active Part-Time Rice Field Work Zone HUD */}
      {workState.inZone && (
        <>
          {/* Top-Center Compact Work Zone Banner */}
          <div
            data-testid="rice-zone-hud"
            className={`fixed left-1/2 -translate-x-1/2 z-20 pointer-events-none flex flex-col items-center ${
              compactMobile ? 'top-12 max-w-[92vw]' : 'top-[76px] sm:top-[84px] max-w-[92vw]'
            }`}
          >
            <div
              className={`rounded-xl bg-[#10141c]/94 border border-amber-400/55 shadow-2xl text-slate-100 ${
                compactMobile ? 'px-2.5 py-1.5' : 'px-3.5 py-2'
              }`}
            >
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                <div className="flex items-center gap-1.5">
                  <Sprout className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className={`${compactMobile ? 'text-xs' : 'text-sm'} font-extrabold text-amber-200 tracking-tight`}>
                    {t(lang, 'riceZoneTitle')}
                  </span>
                </div>

                <div className="h-3.5 w-px bg-white/15 hidden sm:block" />

                <div className="flex items-center gap-2.5 font-mono-num text-xs">
                  <span data-testid="rice-session-earned" className="font-extrabold text-emerald-300">
                    {t(lang, 'riceEarnedLabel')}: +${workState.sessionEarnings.toLocaleString()}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span data-testid="rice-harvested-count" className="text-amber-200 font-semibold">
                    {workState.harvestedCount} {t(lang, 'riceSummaryClumps')}
                  </span>
                  {workState.combo >= 2 && (
                    <>
                      <span className="text-slate-400">·</span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/25 border border-amber-400/50 text-amber-200 font-bold text-[11px]">
                        {t(lang, 'riceComboLabel')} x{workState.combo}
                      </span>
                    </>
                  )}
                  <span className="hidden sm:inline text-slate-400">·</span>
                  <span className="hidden sm:inline text-lime-300 font-medium">
                    {t(lang, 'riceRipeLabel')}: {workState.ripeCount}/{workState.totalClumps}
                  </span>
                </div>
              </div>

              {!compactMobile && (
                <div className="mt-1 flex items-center justify-center gap-2 text-[11px] text-slate-300">
                  <Music className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>{t(lang, 'riceMusicPlaying')}</span>
                  <span className="text-slate-500">·</span>
                  <span className="text-slate-400">{t(lang, 'riceZoneSubtitle')}</span>
                </div>
              )}
            </div>

            {/* Rising Payout Feedback on Each Sickle Cut */}
            {cutPopup && (
              <div
                key={cutPopup.seq}
                data-testid="rice-cut-popup"
                className={`mt-2 px-3 py-1 rounded-lg border font-mono-num font-extrabold shadow-xl text-sm flex items-center gap-1.5 ${
                  cutPopup.grade === 'perfect'
                    ? 'bg-amber-400 text-[#1c1303] border-yellow-200'
                    : cutPopup.grade === 'good'
                      ? 'bg-emerald-400 text-[#052e16] border-emerald-200'
                      : 'bg-slate-800 text-amber-200 border-amber-400/50'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{gradeText}</span>
                <span>+${cutPopup.payout.toLocaleString()}</span>
              </div>
            )}
          </div>

          {/* Bottom-Center Timing Rhythm Bar + Harvest Button (hidden while driving) */}
          {!drivingVehicle && (
            <div
              data-testid="rice-harvest-bar"
              className={`fixed left-1/2 -translate-x-1/2 z-20 pointer-events-auto flex flex-col items-center ${
                compactMobile ? 'bottom-20 w-[264px]' : 'bottom-24 w-[340px]'
              }`}
            >
              <div className="w-full rounded-xl bg-[#0f131b]/95 border border-amber-400/50 shadow-2xl px-3.5 py-2.5">
                {workState.nearRipeClump ? (
                  <>
                    {/* Timing Rhythm Track: Normal / Good (amber) / Perfect (gold center) */}
                    <div className="relative h-3.5 w-full rounded-md bg-slate-800 border border-white/15 overflow-hidden">
                      {/* Good Bonus Window */}
                      <div
                        className="absolute top-0 bottom-0 bg-emerald-500/55"
                        style={{
                          left: `${50 - goodHalfPct}%`,
                          width: `${goodHalfPct * 2}%`,
                        }}
                      />
                      {/* Perfect Gold Sweet Spot */}
                      <div
                        className="absolute top-0 bottom-0 bg-amber-400/90 border-x border-yellow-200/80"
                        style={{
                          left: `${50 - perfectHalfPct}%`,
                          width: `${perfectHalfPct * 2}%`,
                        }}
                      />
                      {/* Moving Needle */}
                      <div
                        className="absolute top-0 bottom-0 w-1.5 -ml-[3px] bg-white shadow-[0_0_8px_#ffffff] rounded-sm"
                        style={{ left: `${cursorPct}%` }}
                      />
                    </div>

                    <div className="mt-1 flex items-center justify-between text-[10px] font-mono-num text-slate-400">
                      <span>$800</span>
                      <span className="text-emerald-300 font-semibold">$1,000</span>
                      <span className="text-amber-300 font-extrabold">$1,200</span>
                      <span className="text-emerald-300 font-semibold">$1,000</span>
                      <span>$800</span>
                    </div>

                    <button
                      type="button"
                      data-testid="rice-harvest-btn"
                      disabled={workState.isSwinging}
                      onClick={onHarvest}
                      className="mt-2 w-full min-h-[44px] rounded-lg bg-amber-400 hover:bg-amber-300 active:scale-[0.98] disabled:opacity-60 text-[#1c1303] font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
                    >
                      <Sprout className="w-4 h-4 shrink-0" />
                      <span>{t(lang, 'riceHarvestBtn')}</span>
                    </button>
                  </>
                ) : (
                  <div className="flex items-center justify-center gap-2 py-1 text-xs text-amber-200/95 font-medium text-center">
                    <Sprout className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{t(lang, 'riceNeedCloser')}</span>
                  </div>
                )}

                <p className="mt-1.5 text-[10.5px] text-slate-400 text-center">
                  {t(lang, 'riceHarvestHint')}
                </p>
              </div>
            </div>
          )}
        </>
      )}

      {/* Exit Work Zone Earnings Summary Modal */}
      {summary && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rice-summary-title"
          data-testid="rice-summary-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#111620] border border-amber-400/60 shadow-2xl overflow-hidden text-slate-100">
            {/* Header */}
            <div className="bg-gradient-to-r from-amber-500/25 via-emerald-500/15 to-amber-500/20 border-b border-amber-400/30 px-5 py-4 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center shrink-0">
                <Award className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <h2 id="rice-summary-title" className="text-lg font-extrabold text-amber-200 leading-tight">
                  {t(lang, 'riceSummaryTitle')}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">{t(lang, 'riceSummarySubtitle')}</p>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              {/* Total Shift Payout Hero Card */}
              <div className="rounded-xl bg-emerald-950/55 border border-emerald-400/45 px-4 py-3.5 text-center">
                <p className="text-xs uppercase tracking-wider text-emerald-300/90 font-semibold">
                  {t(lang, 'riceSummaryTotalEarned')}
                </p>
                <p
                  data-testid="rice-summary-total"
                  className="mt-1 text-3xl font-mono-num font-black text-emerald-300 leading-none"
                >
                  +${summary.totalEarnings.toLocaleString()}
                </p>
              </div>

              {/* Shift Breakdown Grid */}
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg bg-slate-900/90 border border-white/10 px-3 py-2.5 flex items-center justify-between">
                  <span className="text-slate-400">{t(lang, 'riceSummaryClumps')}</span>
                  <strong data-testid="rice-summary-clumps" className="font-mono-num text-base text-amber-200">
                    {summary.harvestedCount}
                  </strong>
                </div>

                <div className="rounded-lg bg-slate-900/90 border border-white/10 px-3 py-2.5 flex items-center justify-between">
                  <span className="text-slate-400">{t(lang, 'riceSummaryPerfects')}</span>
                  <strong className="font-mono-num text-base text-yellow-300">
                    {summary.perfectHits}
                  </strong>
                </div>

                <div className="rounded-lg bg-slate-900/90 border border-white/10 px-3 py-2.5 flex items-center justify-between">
                  <span className="text-slate-400">{t(lang, 'riceSummaryMaxCombo')}</span>
                  <strong className="font-mono-num text-base text-sky-300">
                    x{summary.maxCombo}
                  </strong>
                </div>

                <div className="rounded-lg bg-slate-900/90 border border-white/10 px-3 py-2.5 flex items-center justify-between">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {t(lang, 'riceSummaryDuration')}
                  </span>
                  <strong className="font-mono-num text-base text-slate-100">
                    {formatShiftDuration(summary.durationSec)}
                  </strong>
                </div>
              </div>

              {/* Updated Wallet Total */}
              <div className="rounded-lg bg-amber-950/35 border border-amber-400/30 px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-amber-200/90 font-semibold flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-amber-400" />
                  {t(lang, 'riceSummaryWallet')}
                </span>
                <span className="font-mono-num font-extrabold text-base text-amber-300">
                  ${walletMoney.toLocaleString()}
                </span>
              </div>

              <button
                type="button"
                data-testid="rice-summary-close-btn"
                onClick={onCloseSummary}
                className="w-full min-h-[46px] rounded-xl bg-amber-400 hover:bg-amber-300 text-[#1c1303] font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{t(lang, 'riceSummaryCloseBtn')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
