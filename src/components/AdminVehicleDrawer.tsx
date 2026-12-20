import React, { useState } from 'react';
import { Car, Lock, ShieldAlert, ShieldCheck, X } from './Icons';
import { evaluateAdminVehicleAccess } from '../game/catalog';
import { t } from '../game/i18n';
import type { LanguageCode } from '../game/types';

interface AdminVehicleDrawerProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  open: boolean;
  onClose: () => void;
}

export const AdminVehicleDrawer: React.FC<AdminVehicleDrawerProps> = ({
  lang = 'th',
  compactMobile = false,
  open,
  onClose,
}) => {
  const [adminTestEnabled, setAdminTestEnabled] = useState(false);

  if (!open) return null;

  const access = evaluateAdminVehicleAccess(adminTestEnabled);

  return (
    <aside
      data-testid="admin-vehicle-drawer"
      aria-label={t(lang, 'adminCarTitle')}
      className={`fixed right-2 z-30 max-w-[88vw] pointer-events-auto flex flex-col rounded-lg bg-[#0d1016]/95 border border-white/15 shadow-2xl overflow-hidden ${
        compactMobile ? 'top-11 bottom-24 w-[256px]' : 'right-3 top-16 w-[304px] max-h-[calc(100vh-5rem)]'
      }`}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between bg-[#151922] border-b border-white/10 ${
          compactMobile ? 'px-3 py-2' : 'px-4 py-3'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Car className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-xs font-bold text-white truncate">
              {t(lang, 'adminCarTitle')}
            </h2>
            <p className="text-[11px] text-amber-300/90 truncate">
              {t(lang, 'adminCarNote')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t(lang, 'adminCarClose')}
          className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3.5 space-y-3 overflow-y-auto panel-scroll">
        {/* Test-only disclaimer banner */}
        <div
          data-testid="vehicle-test-only-note"
          className="rounded-md bg-amber-500/12 border border-amber-400/40 px-3 py-2 text-[11px] text-amber-200 flex items-start gap-2"
        >
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-amber-300">{t(lang, 'adminCarTitle')}</p>
            <p className="text-amber-200/90 mt-0.5">{t(lang, 'adminCarNote')}</p>
          </div>
        </div>

        {/* Admin Access Gate Status */}
        <div className="rounded-md bg-[#121620] border border-white/10 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-300 flex items-center gap-1.5 font-semibold">
              {access.isAdmin ? (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              )}
              <span>{access.isAdmin ? 'Admin (Test Mode)' : access.roleLabel}</span>
            </span>
          </div>
          <button
            type="button"
            data-testid="toggle-admin-vehicle-test-btn"
            onClick={() => setAdminTestEnabled((v) => !v)}
            className={`w-full py-1.5 px-2.5 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
              access.isAdmin
                ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300 hover:bg-emerald-500/25'
                : 'bg-[#1a202e] border-white/15 text-slate-200 hover:border-amber-400/50'
            }`}
          >
            {access.isAdmin ? 'Player Mode' : 'Admin Test Mode'}
          </button>
        </div>

        {/* Empty Vehicle Catalog Area */}
        <div
          data-testid="vehicle-empty-state"
          className="rounded-md bg-[#0a0d13] border border-dashed border-white/15 px-3 py-6 text-center space-y-1.5"
        >
          <Car className="w-7 h-7 text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-200">{t(lang, 'adminCarEmpty')}</p>
          <p className="text-[10px] text-amber-300/80">{t(lang, 'adminCarNote')}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 px-3 rounded bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
        >
          {t(lang, 'adminCarClose')}
        </button>
      </div>
    </aside>
  );
};
