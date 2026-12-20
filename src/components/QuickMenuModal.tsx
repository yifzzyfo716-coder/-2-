import React, { useState } from 'react';
import { Flag, Home, Pause, Save, Send, Settings, Shield, Users, X } from './Icons';
import { t } from '../game/i18n';
import type { LanguageCode } from '../game/types';

export type ReportCategory = 'bug' | 'audio' | 'graphics' | 'player';

interface QuickMenuModalProps {
  lang: LanguageCode;
  open: boolean;
  compactMobile?: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  onOpenSaveLoad: () => void;
  onOpenMultiplayer: () => void;
  onOpenTeam?: () => void;
  onPause: () => void;
  onReturnTitle: () => void;
  onSubmitReport: (category: ReportCategory, details: string) => void;
}

export const QuickMenuModal: React.FC<QuickMenuModalProps> = ({
  lang,
  open,
  compactMobile = false,
  onClose,
  onOpenSettings,
  onOpenSaveLoad,
  onOpenMultiplayer,
  onOpenTeam,
  onPause,
  onReturnTitle,
  onSubmitReport,
}) => {
  const [category, setCategory] = useState<ReportCategory>('bug');
  const [details, setDetails] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitReport(category, details.trim());
    setDetails('');
    onClose();
  };

  return (
    <div
      data-testid="quick-menu-modal"
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'quickMenuTitle')}
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/75 modal-backdrop-enter ${
        compactMobile ? 'p-2' : 'p-4'
      }`}
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-xl bg-[#11151d] border border-amber-400/40 shadow-2xl overflow-hidden modal-slide-up-center">
        <div
          className={`flex items-center justify-between border-b border-white/10 bg-[#151b27] ${
            compactMobile ? 'px-4 py-2.5' : 'px-5 py-3.5'
          }`}
        >
          <div>
            <h2 className={`font-display font-bold text-white ${compactMobile ? 'text-sm' : 'text-lg'}`}>
              {t(lang, 'quickMenuTitle')}
            </h2>
            <p className="text-[11px] text-slate-300 mt-0.5">{t(lang, 'quickMenuSubtitle')}</p>
          </div>
          <button
            type="button"
            data-testid="quick-menu-close-btn"
            onClick={onClose}
            aria-label={t(lang, 'quickMenuCloseBtn')}
            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className={`overflow-y-auto panel-scroll ${compactMobile ? 'p-3 space-y-3' : 'p-5 space-y-4'}`}>
          {/* Report Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl bg-[#161c28] border border-rose-500/35 p-3.5 space-y-2.5"
          >
            <div className="flex items-center gap-2 text-rose-300 font-bold text-xs">
              <Flag className="w-4 h-4 shrink-0" />
              <span>{t(lang, 'quickMenuReportTitle')}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'bug', label: t(lang, 'quickMenuReportCatBug') },
                  { id: 'audio', label: t(lang, 'quickMenuReportCatAudio') },
                  { id: 'graphics', label: t(lang, 'quickMenuReportCatGraphics') },
                  { id: 'player', label: t(lang, 'quickMenuReportCatPlayer') },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.id)}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                    category === item.id
                      ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                      : 'bg-[#0e131c] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <textarea
              data-testid="quick-report-textarea"
              rows={2}
              maxLength={300}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={t(lang, 'quickMenuReportPlaceholder')}
              className="w-full rounded-lg bg-[#0c1017] border border-white/15 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-rose-400 resize-none"
            />

            <button
              type="submit"
              data-testid="quick-report-submit-btn"
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{t(lang, 'quickMenuReportSendBtn')}</span>
            </button>
          </form>

          {/* Settings & Other Actions */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-300">{t(lang, 'quickMenuActionsTitle')}</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="quick-menu-settings-btn"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-[#1a202d] hover:bg-[#232b3b] border border-white/15 text-xs font-semibold text-slate-100 cursor-pointer"
              >
                <Settings className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{t(lang, 'hudSettings')}</span>
              </button>

              <button
                type="button"
                data-testid="quick-menu-saveload-btn"
                onClick={() => {
                  onClose();
                  onOpenSaveLoad();
                }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-[#1a202d] hover:bg-[#232b3b] border border-white/15 text-xs font-semibold text-slate-100 cursor-pointer"
              >
                <Save className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{t(lang, 'hudSaveLoad')}</span>
              </button>

              <button
                type="button"
                data-testid="quick-menu-multiplayer-btn"
                onClick={() => {
                  onClose();
                  onOpenMultiplayer();
                }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-[#1a202d] hover:bg-[#232b3b] border border-white/15 text-xs font-semibold text-slate-100 cursor-pointer"
              >
                <Users className="w-4 h-4 text-sky-400 shrink-0" />
                <span>{t(lang, 'mpTabPlayers')}</span>
              </button>

              <button
                type="button"
                data-testid="quick-menu-pause-btn"
                onClick={() => {
                  onClose();
                  onPause();
                }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-[#1a202d] hover:bg-[#232b3b] border border-white/15 text-xs font-semibold text-slate-100 cursor-pointer"
              >
                <Pause className="w-4 h-4 text-purple-400 shrink-0" />
                <span>{t(lang, 'hudPause')}</span>
              </button>
              {onOpenTeam && (
                <button
                  type="button"
                  data-testid="quick-menu-team-btn"
                  onClick={() => {
                    onClose();
                    onOpenTeam();
                  }}
                  className="col-span-2 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#1a202d] hover:bg-[#232b3b] border border-amber-400/35 text-xs font-semibold text-amber-200 cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{t(lang, 'hudTeamBtn')}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              data-testid="quick-menu-title-btn"
              onClick={() => {
                onClose();
                onReturnTitle();
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#151923] hover:bg-rose-950/60 border border-white/10 text-xs font-medium text-slate-300 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{t(lang, 'pauseReturnTitle')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
