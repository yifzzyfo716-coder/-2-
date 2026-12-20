import React, { useEffect, useRef, useState } from 'react';
import {
  Aperture,
  Camera,
  Clock,
  Cloud,
  CloudRain,
  CloudSun,
  Eye,
  MapPin,
  Menu,
  Mic,
  MicOff,
  Moon,
  Pause,
  Radio,
  Save,
  Settings,
  Shield,
  Smartphone,
  Sun,
  Sunset,
  Users,
  Volume2,
  X,
} from './Icons';
import type { ActiveWeather, LanguageCode, SpeakerListenZone, WeatherMode } from '../game/types';
import {
  formatCountdownMmSs,
  getChristmasHolidayState,
  getThailandTimeInfo,
  type ChristmasHolidayPhase,
} from '../game/catalog';
import { pickLangText, t } from '../game/i18n';

interface TopHudProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  money: number;
  moneyGainEvent?: { id: number; amount: number } | null;
  passiveIncomeCountdownSec: number;
  totalWatts: number;
  ampTotalWatts?: number;
  loudnessGain?: number;
  splDb?: number;
  speakerCount: number;
  cableCount: number;
  listenZone: SpeakerListenZone;
  listenGain: number;
  cameraShakeBlur: boolean;
  onToggleCameraShakeBlur: () => void;
  freeCamActive: boolean;
  onToggleFreeCam: () => void;
  weatherMode: WeatherMode;
  activeWeather: ActiveWeather;
  onChangeWeather: (mode: WeatherMode) => void;
  onlineCount: number;
  mpStatus: 'connecting' | 'connected' | 'reconnecting';
  micActive: boolean;
  onToggleMic: () => void;
  onToggleMultiplayer: () => void;
  onTeleport: (
    area:
      | 'park'
      | 'warehouse'
      | 'carwarehouse'
      | 'ricefield'
      | 'bridge'
      | 'temple'
      | 'village'
      | 'beach'
      | 'shop'
      | 'restaurant',
  ) => void;
  worldTimeFormatted?: string;
  gameTimeFormatted?: string;
  paAnthemActive?: boolean;
  holidayPhase?: ChristmasHolidayPhase;
  onTriggerAnthem?: () => void;
  onInspectFace: () => void;
  phoneOpen?: boolean;
  onTogglePhone?: () => void;
  teamOpen?: boolean;
  hasActiveTeam?: boolean;
  onOpenTeam?: () => void;
  onOpenSaveLoad: () => void;
  onOpenSettings: () => void;
  onPause: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  lang = 'th',
  compactMobile = false,
  money,
  moneyGainEvent = null,
  passiveIncomeCountdownSec,
  totalWatts,
  ampTotalWatts = 0,
  loudnessGain = 0,
  splDb = 0,
  speakerCount,
  cableCount,
  listenZone,
  listenGain,
  cameraShakeBlur,
  onToggleCameraShakeBlur,
  freeCamActive,
  onToggleFreeCam,
  weatherMode,
  activeWeather,
  onChangeWeather,
  onlineCount,
  mpStatus,
  micActive,
  onToggleMic,
  onToggleMultiplayer,
  onTeleport,
  worldTimeFormatted = '10:00',
  gameTimeFormatted = getThailandTimeInfo().formattedHhMm,
  paAnthemActive = false,
  holidayPhase = getChristmasHolidayState().phase,
  onTriggerAnthem,
  onInspectFace,
  phoneOpen = false,
  onTogglePhone,
  teamOpen = false,
  hasActiveTeam = false,
  onOpenTeam,
  onOpenSaveLoad,
  onOpenSettings,
  onPause,
}) => {
  const pct = Math.round(listenGain * 100);
  const zoneLabel =
    listenZone === 'front'
      ? `${t(lang, 'hudZoneFront')} (${pct}%)`
      : listenZone === 'side'
        ? `${t(lang, 'hudZoneSide')} (${pct}%)`
        : listenZone === 'behind'
          ? `${t(lang, 'hudZoneBehind')} (${pct}%)`
          : t(lang, 'hudZoneQuiet');

  const weatherOptions: Array<{ value: WeatherMode; label: string }> = [
    { value: 'auto', label: t(lang, 'weatherAuto') },
    { value: 'sunny', label: t(lang, 'weatherSunny') },
    { value: 'overcast', label: t(lang, 'weatherOvercast') },
    { value: 'rain', label: t(lang, 'weatherRain') },
    { value: 'sunset', label: t(lang, 'weatherSunset') },
    { value: 'night', label: t(lang, 'weatherNight') },
  ];

  const teleportTargets: Array<{
    key:
      | 'park'
      | 'warehouse'
      | 'carwarehouse'
      | 'ricefield'
      | 'bridge'
      | 'temple'
      | 'village'
      | 'beach'
      | 'shop'
      | 'restaurant';
    label: string;
    testId: string;
    colorClass: string;
  }> = [
    { key: 'park', label: t(lang, 'hudTpPark'), testId: 'teleport-park-btn', colorClass: 'text-emerald-300' },
    { key: 'warehouse', label: t(lang, 'hudTpWarehouse'), testId: 'teleport-warehouse-btn', colorClass: 'text-slate-100' },
    { key: 'carwarehouse', label: t(lang, 'hudTpCarWarehouse'), testId: 'teleport-carwarehouse-btn', colorClass: 'text-rose-300' },
    { key: 'ricefield', label: t(lang, 'hudTpRiceField'), testId: 'teleport-ricefield-btn', colorClass: 'text-yellow-300' },
    { key: 'bridge', label: t(lang, 'hudTpBridge'), testId: 'teleport-bridge-btn', colorClass: 'text-sky-300' },
    { key: 'temple', label: t(lang, 'hudTpTemple'), testId: 'teleport-temple-btn', colorClass: 'text-slate-200' },
    { key: 'village', label: t(lang, 'hudTpVillage'), testId: 'teleport-village-btn', colorClass: 'text-lime-300' },
    { key: 'beach', label: t(lang, 'hudTpBeach'), testId: 'teleport-beach-btn', colorClass: 'text-cyan-200' },
    { key: 'shop', label: t(lang, 'hudTpShop'), testId: 'teleport-shop-btn', colorClass: 'text-amber-300' },
    { key: 'restaurant', label: t(lang, 'hudTpRestaurant'), testId: 'teleport-restaurant-btn', colorClass: 'text-orange-300' },
  ];

  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const [activeMoneyAnim, setActiveMoneyAnim] = useState<{ id: number; amount: number } | null>(null);
  const prevMoneyRef = useRef<number>(money);
  const animCounterRef = useRef<number>(0);

  useEffect(() => {
    const prev = prevMoneyRef.current;
    prevMoneyRef.current = money;
    if (money > prev) {
      animCounterRef.current += 1;
      const evt = { id: animCounterRef.current, amount: money - prev };
      setActiveMoneyAnim(evt);
      const timer = window.setTimeout(() => {
        setActiveMoneyAnim((cur) => (cur?.id === evt.id ? null : cur));
      }, 1700);
      return () => window.clearTimeout(timer);
    }
  }, [money]);

  useEffect(() => {
    if (!moneyGainEvent) return;
    setActiveMoneyAnim(moneyGainEvent);
    const timer = window.setTimeout(() => {
      setActiveMoneyAnim((cur) => (cur?.id === moneyGainEvent.id ? null : cur));
    }, 1700);
    return () => window.clearTimeout(timer);
  }, [moneyGainEvent]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const currentWeatherOption =
    weatherOptions.find((w) => w.value === weatherMode) ?? weatherOptions[0];

  const WeatherIcon =
    activeWeather === 'rain'
      ? CloudRain
      : activeWeather === 'night'
        ? Moon
        : activeWeather === 'sunset'
          ? Sunset
          : activeWeather === 'overcast'
            ? Cloud
            : Sun;

  const hasLiveStatusDot = micActive || freeCamActive || phoneOpen || teamOpen;

  return (
    <div
      data-testid="top-hud"
      className={`fixed z-30 pointer-events-none flex items-start justify-between ${
        compactMobile ? 'top-1.5 left-1.5 right-1.5 gap-1.5' : 'top-2 sm:top-3 left-2 sm:left-3 right-2 sm:right-3 gap-2'
      }`}
    >
      {/* Left Compact Telemetry Cluster (leaves center completely clear for SERVER RESTART chip) */}
      <div
        className={`pointer-events-auto flex items-center rounded-lg bg-[#0d1016]/94 border border-white/15 shadow-lg shrink-0 ${
          compactMobile ? 'gap-1 px-1.5 py-1' : 'gap-1.5 px-2 py-1'
        }`}
      >
        <div className={`flex items-center ${compactMobile ? 'gap-1' : 'gap-1.5'}`}>
          <div className="relative">
            <p
              key={activeMoneyAnim ? `pop-${activeMoneyAnim.id}` : 'steady'}
              data-testid="money-readout"
              className={`font-mono-num font-bold text-amber-400 leading-none ${
                activeMoneyAnim ? 'money-readout-pop' : ''
              } ${compactMobile ? 'text-xs' : 'text-sm sm:text-[15px]'}`}
            >
              ${money.toLocaleString()}
            </p>
            {activeMoneyAnim && (
              <span
                key={`float-${activeMoneyAnim.id}`}
                data-testid="money-gain-anim"
                className="money-gain-float pointer-events-none absolute left-0 top-full mt-1 z-50 px-1.5 py-0.5 rounded bg-emerald-500/90 border border-emerald-200/70 text-[#052e16] font-mono-num font-extrabold text-[11px] shadow-lg whitespace-nowrap"
              >
                +${activeMoneyAnim.amount.toLocaleString()}
              </span>
            )}
          </div>

          <span
            data-testid="passive-income-timer"
            title={t(lang, 'hudIncomeTooltip')}
            className={`rounded border font-mono-num font-bold whitespace-nowrap transition-all ${
              activeMoneyAnim
                ? 'bg-emerald-400/35 border-emerald-300 text-emerald-100 shadow-[0_0_12px_rgba(52,211,153,0.6)] scale-105'
                : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
            } ${compactMobile ? 'px-1 py-0.5 text-[9px]' : 'px-1.5 py-0.5 text-[10px]'}`}
          >
            +$20k ({formatCountdownMmSs(passiveIncomeCountdownSec)})
          </span>

          {/* Fictional In-Game World Clock */}
          <span
            data-testid="world-clock-badge"
            title={t(lang, 'hudWorldClockTooltip')}
            className={`flex items-center gap-1 rounded border border-amber-400/35 bg-amber-950/40 text-amber-200 font-mono-num font-semibold whitespace-nowrap ${
              compactMobile ? 'px-1 py-0.5 text-[9px]' : 'px-1.5 py-0.5 text-[10px]'
            }`}
          >
            <Clock className="w-2.5 h-2.5 shrink-0 text-amber-300" />
            <span>{worldTimeFormatted}</span>
          </span>

          {/* Real Thailand Time Clock (Anthem Trigger) */}
          <button
            type="button"
            data-testid="game-clock-badge"
            onClick={onTriggerAnthem}
            title={t(lang, 'hudThaiClockTooltip')}
            className={`flex items-center gap-1 rounded border font-mono-num font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              compactMobile ? 'px-1 py-0.5 text-[9px]' : 'px-1.5 py-0.5 text-[10px]'
            } ${
              paAnthemActive
                ? 'bg-rose-500/25 border-rose-400/70 text-rose-200 hover:bg-rose-500/35'
                : 'bg-slate-800/90 border-white/15 text-sky-300 hover:border-sky-400/60'
            }`}
          >
            <Radio className="w-2.5 h-2.5 shrink-0" />
            <span>{gameTimeFormatted}</span>
          </button>

          {holidayPhase !== 'off' && (
            <span
              data-testid="holiday-festival-badge"
              className={`hidden lg:inline-flex items-center gap-1 rounded border font-semibold whitespace-nowrap ${
                compactMobile ? 'px-1 py-0.5 text-[9px]' : 'px-1.5 py-0.5 text-[10px]'
              } ${
                holidayPhase === 'christmas_day'
                  ? 'bg-rose-500/25 border-rose-400/60 text-rose-100'
                  : holidayPhase === 'christmas_eve'
                    ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-100'
                    : 'bg-sky-500/20 border-sky-300/50 text-sky-100'
              }`}
            >
              <span>❄</span>
              <span>
                {t(
                  lang,
                  holidayPhase === 'christmas_day'
                    ? 'hudHolidayDay'
                    : holidayPhase === 'christmas_eve'
                      ? 'hudHolidayEve'
                      : 'hudHolidayFestival',
                )}
              </span>
            </span>
          )}
        </div>

        <div className={`${compactMobile ? 'h-3.5' : 'h-4'} w-px bg-white/10`} />

        <div
          className={`text-slate-300 flex items-center font-mono-num ${
            compactMobile ? 'text-[10px] gap-1' : 'text-[11px] gap-1.5'
          }`}
        >
          <span data-testid="speaker-count" className="whitespace-nowrap">
            <strong className="text-white">{speakerCount}</strong> {t(lang, 'hudSpeakersUnit')}
          </span>
        </div>
      </div>

      {/* Right Cluster: Clean 3-Line Hamburger Menu housing all navigation & action buttons */}
      <div ref={menuContainerRef} className="pointer-events-auto relative shrink-0">
        <button
          type="button"
          data-testid="top-hud-menu-btn"
          aria-label={pickLangText(lang, {
            th: 'เมนูเครื่องมือ',
            en: 'Tools Menu',
            my: 'ကိရိယာမီနူး',
            id: 'Menu Alat',
            km: 'ម៉ឺនុយឧបករណ៍',
          })}
          aria-expanded={menuOpen}
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            setMenuOpen((prev) => !prev);
          }}
          className={`relative flex items-center gap-1.5 rounded-lg border shadow-lg font-semibold transition-colors cursor-pointer ${
            compactMobile ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
          } ${
            menuOpen
              ? 'bg-amber-400 text-[#0b0d11] border-amber-300'
              : 'bg-[#0d1016]/94 text-slate-100 border-white/20 hover:border-amber-400/70'
          }`}
        >
          {menuOpen ? (
            <X className={compactMobile ? 'w-4 h-4' : 'w-4.5 h-4.5'} />
          ) : (
            <Menu className={compactMobile ? 'w-4 h-4' : 'w-4.5 h-4.5'} />
          )}
          <span className="hidden sm:inline whitespace-nowrap">
            {pickLangText(lang, {
              th: 'เมนู',
              en: 'Menu',
              my: 'မီနူး',
              id: 'Menu',
              km: 'ម៉ឺនុយ',
            })}
          </span>
          {!menuOpen && hasLiveStatusDot && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0d1016]" />
          )}
        </button>

        {menuOpen && (
          <div
            data-testid="top-hud-menu-panel"
            className="absolute right-0 mt-2 w-[300px] sm:w-[328px] max-h-[82vh] overflow-y-auto rounded-xl bg-[#0e121a]/98 border border-white/18 shadow-2xl p-3 flex flex-col gap-3 z-50"
          >
            {/* Quick Rig Telemetry Summary */}
            <div className="rounded-lg bg-[#151a25] border border-white/10 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono-num">
              <div className="flex items-center gap-2 text-slate-300">
                <span data-testid="cable-count">
                  <strong className="text-sky-400">{cableCount}</strong> {t(lang, 'hudCablesUnit')}
                </span>
                <span className="text-slate-600">·</span>
                <span>
                  <strong className="text-white">{totalWatts.toLocaleString()}</strong>W
                </span>
                {ampTotalWatts > 0 && (
                  <>
                    <span className="text-slate-600">·</span>
                    <span
                      data-testid="amp-power-boost-badge"
                      title={`${t(lang, 'hudAmpTooltip')} ${ampTotalWatts.toLocaleString()}W · x${loudnessGain.toFixed(2)} · ${splDb} dB`}
                      className="text-emerald-300 font-semibold"
                    >
                      ⚡{ampTotalWatts.toLocaleString()}W (x{loudnessGain.toFixed(2)})
                    </span>
                  </>
                )}
              </div>
              <span
                data-testid="listen-zone-badge"
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9.5px] font-semibold ${
                  listenZone === 'front'
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                    : listenZone === 'side'
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                      : listenZone === 'behind'
                        ? 'bg-slate-800 border-white/15 text-slate-300'
                        : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                }`}
              >
                <Volume2 className="w-2.5 h-2.5 shrink-0" />
                <span>{zoneLabel}</span>
              </span>
            </div>

            {/* Social & Tools Actions */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
                {pickLangText(lang, {
                  th: 'สังคม & เครื่องมือ',
                  en: 'Social & Tools',
                  my: 'လူမှုနှင့်ကိရိယာများ',
                  id: 'Sosial & Alat',
                  km: 'សង្គម និងឧបករណ៍',
                })}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onToggleMic();
                  }}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    micActive
                      ? 'bg-emerald-500 text-[#0b0d11] border-emerald-400'
                      : 'bg-[#171c27] text-slate-100 border-white/12 hover:border-amber-400/60'
                  }`}
                >
                  {micActive ? <Mic className="w-3.5 h-3.5 shrink-0" /> : <MicOff className="w-3.5 h-3.5 shrink-0" />}
                  <span className="truncate">{t(lang, 'hudMicTitle')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleMultiplayer();
                  }}
                  className="flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg border bg-[#171c27] text-slate-100 border-white/12 hover:border-sky-400/60 text-xs font-semibold cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Users className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span className="truncate">{mpStatus === 'connected' ? t(lang, 'hudOnline') : t(lang, 'hudConnecting')}</span>
                  </span>
                  <span className="font-mono-num text-[11px] text-sky-300 font-bold">{onlineCount}</span>
                </button>

                {onTogglePhone && (
                  <button
                    type="button"
                    data-testid="toggle-phone-btn"
                    onClick={() => {
                      setMenuOpen(false);
                      onTogglePhone();
                    }}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      phoneOpen
                        ? 'bg-sky-500 text-[#04101c] border-sky-300'
                        : 'bg-[#171c27] text-sky-300 border-white/12 hover:border-sky-400/60'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t(lang, 'hudPhoneBtn')}</span>
                  </button>
                )}

                {onOpenTeam && (
                  <button
                    type="button"
                    data-testid="open-team-btn"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenTeam();
                    }}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      teamOpen
                        ? 'bg-amber-400 text-[#0b0d11] border-amber-300'
                        : hasActiveTeam
                          ? 'bg-[#171c27] text-amber-300 border-amber-400/55 hover:border-amber-300'
                          : 'bg-[#171c27] text-amber-300 border-white/12 hover:border-amber-400/60'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t(lang, 'hudTeamBtn')}</span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="open-save-load-btn"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSaveLoad();
                  }}
                  className="col-span-2 flex items-center justify-center gap-2 px-2.5 py-2 rounded-lg border bg-[#14201c] border-emerald-500/40 hover:border-emerald-400 text-emerald-300 text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Save className="w-3.5 h-3.5 shrink-0" />
                  <span>{t(lang, 'hudSaveLoad')}</span>
                </button>
              </div>
            </div>

            {/* Camera & View Controls */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
                {pickLangText(lang, {
                  th: 'กล้อง & มุมมอง',
                  en: 'Camera & View',
                  my: 'ကင်မရာနှင့်မြင်ကွင်း',
                  id: 'Kamera & Tampilan',
                  km: 'កាមេរ៉ា និងទិដ្ឋភាព',
                })}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-testid="toggle-freecam-btn"
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleFreeCam();
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    freeCamActive
                      ? 'bg-sky-500 text-[#0b0d11] border-sky-300'
                      : 'bg-[#171c27] text-sky-300 border-sky-400/40 hover:bg-sky-500/15'
                  }`}
                >
                  <Aperture className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{freeCamActive ? t(lang, 'hudFreeCamOn') : t(lang, 'hudFreeCam')}</span>
                </button>

                <button
                  type="button"
                  data-testid="toggle-camera-shake-btn"
                  onClick={onToggleCameraShakeBlur}
                  className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    cameraShakeBlur
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                      : 'bg-[#171c27] border-white/12 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {t(lang, 'hudCamShake')}: {cameraShakeBlur ? t(lang, 'hudOn') : t(lang, 'hudOff')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onInspectFace();
                  }}
                  className="col-span-2 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border bg-[#171c27] border-white/12 hover:border-amber-400/60 text-amber-300 text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>{t(lang, 'hudInspectFace')}</span>
                </button>
              </div>
            </div>

            {/* Weather Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  {weatherMode === 'auto' ? (
                    <CloudSun className="w-3 h-3 text-amber-400" />
                  ) : (
                    <WeatherIcon className="w-3 h-3 text-amber-400" />
                  )}
                  <span>
                    {pickLangText(lang, {
                      th: 'สภาพอากาศ',
                      en: 'Weather',
                      my: 'ရာသီဥတု',
                      id: 'Cuaca',
                      km: 'អាកាសធាតុ',
                    })}
                  </span>
                </p>
                <span className="text-[10px] text-amber-300 font-semibold">{currentWeatherOption.label}</span>
              </div>
              <div data-testid="weather-dropdown-menu" className="grid grid-cols-3 gap-1">
                {weatherOptions.map((w) => {
                  const selected = weatherMode === w.value;
                  return (
                    <button
                      key={w.value}
                      type="button"
                      data-testid={`weather-option-${w.value}`}
                      onClick={() => {
                        onChangeWeather(w.value);
                      }}
                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors truncate ${
                        selected
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-[#171c27] border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {w.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Teleport Destinations (2-column compact grid) */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 px-0.5">
                <MapPin className="w-3 h-3 text-amber-400" />
                <span>{t(lang, 'hudWarpSelect')}</span>
              </p>
              <div className="grid grid-cols-2 gap-1">
                {teleportTargets.map((tp) => (
                  <button
                    key={tp.key}
                    type="button"
                    data-testid={tp.testId}
                    onClick={() => {
                      setMenuOpen(false);
                      onTeleport(tp.key);
                    }}
                    className={`text-left px-2.5 py-1.5 rounded-lg bg-[#171c27] border border-white/10 hover:border-amber-400/50 hover:bg-white/8 text-[11.5px] font-semibold cursor-pointer transition-colors truncate ${tp.colorClass}`}
                  >
                    {tp.label}
                  </button>
                ))}
              </div>
            </div>

            {/* System Controls */}
            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenSettings();
                }}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#171c27] border border-white/15 hover:border-amber-400/60 text-slate-100 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Settings className="w-3.5 h-3.5 shrink-0" />
                <span>{t(lang, 'hudSettings')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onPause();
                }}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#171c27] border border-white/15 hover:border-amber-400/60 text-slate-100 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Pause className="w-3.5 h-3.5 shrink-0" />
                <span>{t(lang, 'hudPause')}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
