import React, { useEffect, useState } from 'react';
import { Car, CheckCircle2, Hammer, PackagePlus, Sparkles, Wrench, X } from './Icons';
import { VEHICLE_CATALOG } from '../game/catalog';
import { pickLangText, t } from '../game/i18n';
import type { LanguageCode, VehicleModelId } from '../game/types';

interface VehicleWorkshopModalProps {
  lang?: LanguageCode;
  open: boolean;
  compactMobile?: boolean;
  money: number;
  ownedModels: VehicleModelId[];
  spawnedCount: number;
  vipVehicleDiscountActive?: boolean;
  onBuildAndSpawn: (modelId: VehicleModelId, isFreeRespawn: boolean) => void;
  onOpenGearDock: () => void;
  onClose: () => void;
}

export const VehicleWorkshopModal: React.FC<VehicleWorkshopModalProps> = ({
  lang = 'th',
  open,
  compactMobile = false,
  money,
  ownedModels,
  spawnedCount,
  vipVehicleDiscountActive = false,
  onBuildAndSpawn,
  onOpenGearDock,
  onClose,
}) => {
  const [buildingModel, setBuildingModel] = useState<VehicleModelId | null>(null);
  const [buildProgress, setBuildProgress] = useState<number>(0);

  useEffect(() => {
    if (!open) {
      setBuildingModel(null);
      setBuildProgress(0);
    }
  }, [open]);

  useEffect(() => {
    if (!buildingModel) return;
    const targetItem = VEHICLE_CATALOG.find((v) => v.id === buildingModel);
    const durationMs = Math.max(900, (targetItem?.buildDurationSec ?? 1.6) * 850);
    const start = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setBuildProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        const isFree = ownedModels.includes(buildingModel);
        const built = buildingModel;
        setBuildingModel(null);
        setBuildProgress(0);
        onBuildAndSpawn(built, isFree);
      }
    }, 55);
    return () => window.clearInterval(timer);
  }, [buildingModel, ownedModels, onBuildAndSpawn]);

  if (!open) return null;

  return (
    <div
      data-testid="vehicle-workshop-modal"
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'workshopTitle')}
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/80 ${
        compactMobile ? 'p-2' : 'p-4'
      }`}
    >
      <div
        className={`w-full rounded-2xl bg-[#10131b] border-2 border-red-500/70 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
          compactMobile ? 'max-w-xl' : 'max-w-3xl'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between bg-gradient-to-r from-red-950/90 via-[#1b1218] to-[#121622] border-b border-red-500/40 ${
            compactMobile ? 'px-3 py-2' : 'px-5 py-3.5'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-red-500/20 border border-red-400/60 flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h2 className={`font-display font-bold text-white leading-tight ${compactMobile ? 'text-sm' : 'text-lg'}`}>
                {t(lang, 'workshopTitle')}
              </h2>
              <p className={`${compactMobile ? 'text-[10px]' : 'text-xs'} text-slate-300`}>
                {t(lang, 'workshopDesc')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[10px] text-slate-400">{t(lang, 'hudBudget')}</p>
              <p className="font-mono-num font-bold text-amber-400 text-sm">${money.toLocaleString()}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t(lang, 'workshopCloseBtn')}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className={`overflow-y-auto panel-scroll space-y-3 ${compactMobile ? 'p-3' : 'p-5 space-y-4'}`}>
          {/* Live Assembly Progress Banner */}
          {buildingModel && (
            <div
              data-testid="vehicle-build-progress"
              className="rounded-xl bg-[#18121b] border border-amber-400/70 p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 animate-spin" />
                  {pickLangText(lang, {
                    th: 'กำลังประกอบโครงสร้างตัวถัง เครื่องยนต์ ช่วงล่าง ล้อ TE37...',
                    en: 'Assembling chassis, diesel engine, suspension & TE37 wheels...',
                    my: 'ကိုယ်ထည်၊ အင်ဂျင်၊ ဆိုင်းထိန်းစနစ်နှင့် TE37 ဘီးများ တပ်ဆင်နေသည်...',
                    id: 'Merakit sasis, mesin diesel, suspensi & pelek TE37...',
                    km: 'កំពុងដំឡើងតួរថយន្ត ម៉ាស៊ីន និងកង់ TE37...',
                  })}
                </span>
                <span className="font-mono-num">{buildProgress}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-black/50 overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400 transition-all duration-75"
                  style={{ width: `${buildProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Truck Catalog Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {VEHICLE_CATALOG.map((car) => {
              const isOwned = ownedModels.includes(car.id);
              const effectivePrice = vipVehicleDiscountActive ? Math.round(car.price * 0.65) : car.price;
              const canAfford = isOwned || money >= effectivePrice;
              const isBuildingThis = buildingModel === car.id;
              const carDesc =
                car.id === 'isuzu_dmax_2021_box'
                  ? pickLangText(lang, {
                      th: car.description,
                      en: '2021 Isuzu D-Max racing pickup with low aluminum sound box and open rear bay for subwoofers & realistic turbo diesel.',
                      my: '၂၀၂၁ Isuzu D-Max အလူမီနီယမ် စပီကာသေတ္တာတင်ကား — နောက်ခန်းတွင် ဆပ်ဝူဖာတပ်ဆင်နိုင်ပြီး တာဘိုဒီဇယ်အသံစစ်မှန်သည်',
                      id: 'Pikap balap Isuzu D-Max 2021 dengan boks aluminium ceper, bak terbuka untuk subwoofer, dan suara turbo diesel realistis.',
                      km: 'រថយន្ត Isuzu D-Max 2021 ទូរក្លាសេសំឡេងអាលុយមីញ៉ូម រួមជាមួយទ្វារក្រោយបើកដាក់ធុងសាប់បាស និងសំឡេងម៉ាស៊ីនទួរបូពិតៗ។',
                    })
                  : pickLangText(lang, {
                      th: car.description,
                      en: 'Pearl-white D-Max racing pickup with TE37 wheels, open bed for 18–21" subs, and anchorable steel truss blocks.',
                      my: 'TE37 ဘီးတပ် D-Max ပြိုင်ကား — ၁၈-၂၁ လက်မ ဆပ်ဝူဖာနှင့် သံဘောင်တုံးများ ကားနောက်ခန်းတွင် တပ်ဆင်မောင်းနှင်နိုင်သည်',
                      id: 'D-Max putih mutiara dengan pelek TE37, bak terbuka untuk subwoofer 18–21", dan rangka truss besi yang bisa dijangkarkan.',
                      km: 'រថយន្ត D-Max ពណ៌សគុជខ្យង កង់ TE37 ទ្រុងបើកទូលាយសម្រាប់ដាក់ធុងសាប់បាស 18-21" និងដែកត្រាស់។',
                    });
              return (
                <div
                  key={car.id}
                  data-testid={`vehicle-card-${car.id}`}
                  className="rounded-xl bg-[#161a24] border border-white/15 hover:border-amber-400/60 overflow-hidden flex flex-col justify-between transition-colors shadow-lg"
                >
                  <div>
                    <div className="relative aspect-[16/10] bg-[#0b0d12] overflow-hidden border-b border-white/10">
                      <img
                        src={car.referenceImage}
                        alt={lang === 'th' ? car.thaiName : car.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 border border-white/20 text-[10px] font-bold text-amber-300">
                        {isOwned
                          ? pickLangText(lang, { th: 'เป็นเจ้าของแล้ว · เสกฟรี', en: 'Owned · Free', my: 'ပိုင်ဆိုင်ပြီး · အခမဲ့', id: 'Dimiliki · Gratis', km: 'មានរួចហើយ · ឥតគិតថ្លៃ' })
                          : vipVehicleDiscountActive
                            ? `VIP -$${(car.price - effectivePrice).toLocaleString()} -> $${effectivePrice.toLocaleString()}`
                            : `$${effectivePrice.toLocaleString()}`}
                      </div>
                      {isOwned && (
                        <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-emerald-500/90 text-[#0b0d11] text-[10px] font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          {pickLangText(lang, { th: 'พร้อมใช้', en: 'Ready', my: 'အသင့်ဖြစ်', id: 'Siap', km: 'រួចរាល់' })}
                        </div>
                      )}
                    </div>

                    <div className="p-3 space-y-1.5">
                      <h3 className="font-display font-bold text-white text-sm leading-snug">
                        {lang === 'th' ? car.thaiName : car.name}
                      </h3>
                      <p className="text-[11px] text-slate-300 leading-relaxed">{carDesc}</p>
                      <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-semibold">
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-400/35 text-sky-300">
                          {pickLangText(lang, { th: 'ขับได้จริง (W/A/S/D)', en: 'Drivable (WASD)', my: 'မောင်းနှင်နိုင် (WASD)', id: 'Bisa Dikendarai (WASD)', km: 'បើកបរបានពិត (WASD)' })}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-amber-300">
                          {pickLangText(lang, { th: 'วางเครื่องเสียงยึดสมอท้ายรถ', en: 'Bed Cargo Anchor', my: 'ကားနောက်ခန်း စပီကာတပ်ဆင်', id: 'Jangkar Audio Bak Belakang', km: 'ដាក់ឧបករណ៍សំឡេងលើទ្រុងរថយន្ត' })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-3 pb-3 pt-1">
                    <button
                      type="button"
                      data-testid={`spawn-vehicle-btn-${car.id}`}
                      disabled={!canAfford || Boolean(buildingModel)}
                      onClick={() => setBuildingModel(car.id)}
                      className={`w-full flex items-center justify-center gap-2 rounded-lg py-2 px-3 font-bold text-xs transition-all cursor-pointer ${
                        !canAfford || Boolean(buildingModel)
                          ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          : isOwned
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-[#0b0d11] shadow-lg'
                            : 'bg-amber-500 hover:bg-amber-400 text-[#0b0d11] shadow-lg'
                      }`}
                    >
                      <Car className="w-4 h-4" />
                      <span>
                        {isBuildingThis
                          ? `${buildProgress}%`
                          : isOwned
                            ? `${t(lang, 'workshopAssembleBtn')} (Free)`
                            : `${t(lang, 'workshopAssembleBtn')} ($${effectivePrice.toLocaleString()})`}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Gear Pull Bar for mounting speakers / amps / blocks onto truck */}
          <div className="rounded-xl bg-[#151c26] border border-sky-500/35 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-sky-500/20 border border-sky-400/50 flex items-center justify-center shrink-0">
                <PackagePlus className="w-5 h-5 text-sky-300" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-sky-200">
                  {t(lang, 'dockOpenBar')} ({spawnedCount})
                </p>
                <p className="text-[11px] text-slate-400">
                  {t(lang, 'zoneVehicleSub')}
                </p>
              </div>
            </div>
            <button
              type="button"
              data-testid="workshop-open-gear-dock-btn"
              onClick={() => {
                onClose();
                onOpenGearDock();
              }}
              className="flex items-center gap-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#0b0d11] font-bold text-xs px-3.5 py-2 cursor-pointer whitespace-nowrap"
            >
              <Hammer className="w-4 h-4" />
              <span>{t(lang, 'dockOpenBar')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
