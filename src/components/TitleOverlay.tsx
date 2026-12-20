import React, { useEffect, useState } from 'react';
import {
  Play,
  Settings,
  Award,
  Volume2,
  VolumeX,
  X,
  Monitor,
  Gamepad2,
  Sliders,
  Clock,
  Globe,
  UserCheck,
  Radio,
  Lock,
  Zap,
  Minus,
  Plus,
  Car,
  Sparkles,
  Camera,
  Shirt,
} from './Icons';
import {
  CREDITS_TEAM,
  CUSTOM_BASS_BOOST_MAX_LEVEL,
  DEFAULT_FICTIONAL_WORLD_MINUTES,
  OFFICIAL_DISCORD_INVITE_URL,
  RANK_ICON_PATHS,
  clampCustomBassBoostLevel,
  resolvePlayerRankBadges,
} from '../game/catalog';
import { t } from '../game/i18n';
import {
  classifyResponsiveModalLayout,
  readLiveViewportDimensions,
  type ResponsiveModalLayout,
} from '../game/inputHelpers';
import type {
  GameSettings,
  GraphicsPreset,
  LanguageCode,
  MixerState,
  MobileWalkControlStyle,
  TouchControlsMode,
  WorldTimeMode,
} from '../game/types';
import { LanguageFlagIcon } from './LanguageFlagIcon';

interface TitleOverlayProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  playerName: string;
  rainbowNameplate?: boolean;
  vipGoldenAura?: boolean;
  onChangePlayerName: (name: string) => void;
  onPlay: () => void;
  onOpenSettings: () => void;
  onOpenWardrobe?: () => void;
  onOpenCredits: () => void;
  muted: boolean;
  onToggleMute: () => void;
  savedSummary?: { money: number; speakerCount: number; inventoryCount: number } | null;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  lang = 'th',
  compactMobile = false,
  playerName,
  rainbowNameplate = false,
  vipGoldenAura = false,
  onChangePlayerName,
  onPlay,
  onOpenSettings,
  onOpenWardrobe,
  onOpenCredits,
  muted,
  onToggleMute,
  savedSummary,
}) => {
  const [nameDraft, setNameDraft] = useState(playerName);
  useEffect(() => {
    setNameDraft(playerName);
  }, [playerName]);

  const { isCreator, badges: baseBadges } = resolvePlayerRankBadges(playerName);
  const badges = vipGoldenAura && !baseBadges.includes('crown') ? (['crown', ...baseBadges] as const) : baseBadges;

  const handleApplyName = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nameDraft.trim();
    if (clean) onChangePlayerName(clean);
  };

  return (
    <div
      className={`fixed inset-0 z-20 pointer-events-none flex flex-col justify-between gap-2 ${
        compactMobile ? 'p-2.5' : 'p-4 sm:p-6 md:p-8'
      }`}
    >
      {/* Top-right quiet BGM mute control */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? t(lang, 'menuBgmUnmute') : t(lang, 'menuBgmMute')}
          className={`pointer-events-auto flex items-center gap-1.5 rounded-md bg-[#0d1016]/90 border border-white/15 font-medium text-slate-200 hover:bg-[#1a202c] hover:border-amber-500/60 transition-colors cursor-pointer ${
            compactMobile ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs'
          }`}
        >
          {muted ? (
            <VolumeX className={`${compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-slate-400`} />
          ) : (
            <Volume2 className={`${compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-amber-400`} />
          )}
          <span className="whitespace-nowrap">Tense Minor Key</span>
        </button>
      </div>

      {/* Left-third negative-space Title Lockup & Menu Buttons */}
      <div className={`${compactMobile ? 'max-w-xs' : 'max-w-md'} pointer-events-auto my-auto`}>
        <div className={compactMobile ? 'mb-2' : 'mb-3 sm:mb-5'}>
          <img
            src="/assets/aistudio/image_483410af.png"
            alt="เครื่องไฟวัยรุ่น 2"
            className={`${
              compactMobile ? 'w-[136px]' : 'w-[220px] sm:w-[300px] md:w-[340px]'
            } max-w-full h-auto drop-shadow-[0_10px_24px_rgba(0,0,0,0.88)]`}
          />
          <p
            className={`font-display font-bold text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${
              compactMobile ? 'mt-0.5 text-[10px] tracking-[0.06em]' : 'mt-1.5 text-xs sm:text-sm tracking-[0.12em]'
            }`}
          >
            {t(lang, 'titleSubtitle')}
          </p>
        </div>

        {/* 3 Clean Game Menu Actions: PLAY / SETTING / CREDIT */}
        <div className={`flex flex-col ${compactMobile ? 'gap-1.5 w-48' : 'gap-2 sm:gap-2.5 w-60 sm:w-64'}`}>
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className={`flex items-center justify-between rounded-md bg-amber-500 hover:bg-amber-400 active:translate-y-[1px] text-[#0b0d11] font-display font-bold tracking-wide shadow-[0_6px_22px_rgba(245,158,11,0.38)] transition-all cursor-pointer ${
              compactMobile ? 'px-3.5 py-1.5 text-sm' : 'px-5 py-2.5 sm:px-6 sm:py-3 text-base sm:text-lg'
            }`}
          >
            <span className={`flex items-center ${compactMobile ? 'gap-2' : 'gap-2.5 sm:gap-3'}`}>
              <Play className={`${compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4 sm:w-5 sm:h-5'} fill-current`} />
              <span>{savedSummary ? t(lang, 'menuContinue') : t(lang, 'menuPlay')}</span>
            </span>
            <span className={`${compactMobile ? 'text-[10px]' : 'text-xs'} font-mono-num opacity-80`}>ENTER</span>
          </button>

          {savedSummary && (
            <p
              data-testid="title-autoload-badge"
              className={`rounded-md bg-emerald-950/85 border border-emerald-500/45 font-mono-num text-emerald-200 leading-tight ${
                compactMobile ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'
              }`}
            >
              {t(lang, 'autoloadBadge')}: ${savedSummary.money.toLocaleString()} · {savedSummary.speakerCount}{' '}
              {t(lang, 'hudSpeakersUnit')} · {savedSummary.inventoryCount}
            </p>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className={`flex items-center rounded-md bg-[#0e1118]/92 hover:bg-[#191f2c] border border-white/15 hover:border-amber-400/50 text-slate-100 font-display font-semibold tracking-wide transition-colors cursor-pointer ${
              compactMobile ? 'gap-2 px-3.5 py-1.5 text-xs' : 'gap-2.5 sm:gap-3 px-5 py-2 sm:px-6 sm:py-2.5 text-sm sm:text-base'
            }`}
          >
            <Settings className={`${compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4 sm:w-5 sm:h-5'} text-slate-300`} />
            <span>{t(lang, 'menuSetting')}</span>
          </button>

          {onOpenWardrobe && (
            <button
              type="button"
              data-testid="title-wardrobe-btn"
              onClick={onOpenWardrobe}
              className={`flex items-center rounded-md bg-[#0e1118]/92 hover:bg-[#191f2c] border border-white/15 hover:border-amber-400/50 text-slate-100 font-display font-semibold tracking-wide transition-colors cursor-pointer ${
                compactMobile ? 'gap-2 px-3.5 py-1.5 text-xs' : 'gap-2.5 sm:gap-3 px-5 py-2 sm:px-6 sm:py-2.5 text-sm sm:text-base'
              }`}
            >
              <Shirt className={`${compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4 sm:w-5 sm:h-5'} text-pink-400`} />
              <span>{t(lang, 'menuWardrobe')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCredits}
            className={`flex items-center rounded-md bg-[#0e1118]/92 hover:bg-[#191f2c] border border-white/15 hover:border-amber-400/50 text-slate-100 font-display font-semibold tracking-wide transition-colors cursor-pointer ${
              compactMobile ? 'gap-2 px-3.5 py-1.5 text-xs' : 'gap-2.5 sm:gap-3 px-5 py-2 sm:px-6 sm:py-2.5 text-sm sm:text-base'
            }`}
          >
            <Award className={`${compactMobile ? 'w-3.5 h-3.5' : 'w-4 h-4 sm:w-5 sm:h-5'} text-amber-400`} />
            <span>{t(lang, 'menuCredit')}</span>
          </button>

          {/* Compact Player Name & Overhead Rank Badge Card */}
          <form
            onSubmit={handleApplyName}
            className={`rounded-md bg-[#0e1118]/92 border ${
              isCreator ? 'border-amber-400/65' : 'border-white/15'
            } ${compactMobile ? 'p-2 space-y-1' : 'p-2.5 space-y-1.5'}`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span
                className={`text-[10px] font-semibold truncate ${
                  rainbowNameplate
                    ? 'bg-gradient-to-r from-rose-400 via-amber-300 via-emerald-300 to-sky-400 bg-clip-text text-transparent font-bold'
                    : 'text-slate-300'
                }`}
              >
                {rainbowNameplate ? `${playerName} ✨` : t(lang, 'playerNameLabel')}
              </span>
              <div className="flex items-center gap-1 shrink-0" data-testid="title-rank-badges">
                {badges.map((b) => (
                  <img
                    key={b}
                    src={RANK_ICON_PATHS[b]}
                    alt={b}
                    className={`w-4 h-4 object-contain bg-transparent drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
                      b === 'crown' ? '' : 'brightness-0 invert'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <input
                type="text"
                data-testid="title-player-name-input"
                maxLength={24}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder={t(lang, 'playerNamePlaceholder')}
                className={`flex-1 min-w-0 px-2 py-1 rounded bg-[#070a10] border text-xs text-white focus:outline-none focus:border-amber-400 ${
                  rainbowNameplate ? 'border-pink-400/50' : 'border-white/15'
                }`}
              />
              <button
                type="submit"
                data-testid="title-player-name-apply"
                className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-[#0b0d11] text-[11px] font-bold cursor-pointer shrink-0"
              >
                {t(lang, 'playerNameApplyBtn')}
              </button>
            </div>
            <p className={`text-[10px] leading-tight ${isCreator ? 'text-amber-300 font-semibold' : 'text-sky-300'}`}>
              {isCreator ? t(lang, 'creatorBadgeLabel') : t(lang, 'playerMicBadgeLabel')}
            </p>
          </form>
        </div>
      </div>

      {/* Bottom bar: Official Discord join card locked to bottom-left + control hints */}
      <div
        className={`flex items-end justify-between gap-2.5 text-slate-100 ${
          compactMobile ? 'text-[10px] flex-wrap' : 'text-[11px] sm:text-xs flex-wrap md:flex-nowrap'
        }`}
      >
        <a
          data-testid="title-discord-join-btn"
          href={OFFICIAL_DISCORD_INVITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${t(lang, 'titleDiscordJoinTitle')} — Discord`}
          className={`pointer-events-auto group flex items-center rounded-md bg-[#0b0f1c]/95 hover:bg-[#141b33] border border-[#5865F2]/65 hover:border-[#7984ff] shadow-[0_6px_20px_rgba(88,101,242,0.32)] transition-all cursor-pointer shrink-0 ${
            compactMobile ? 'gap-2 px-2.5 py-1.5 max-w-[285px]' : 'gap-2.5 px-3 py-2 max-w-[380px] sm:max-w-[430px]'
          }`}
        >
          <span
            className={`flex items-center justify-center rounded bg-[#5865F2] group-hover:bg-[#6975ff] text-white shrink-0 shadow-[0_2px_10px_rgba(88,101,242,0.5)] transition-colors ${
              compactMobile ? 'w-7 h-7' : 'w-9 h-9'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
              className={compactMobile ? 'w-4 h-4' : 'w-5 h-5'}
            >
              <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
            </svg>
          </span>
          <span className="min-w-0 flex flex-col">
            <span
              className={`font-display font-bold text-white group-hover:text-indigo-200 leading-tight truncate ${
                compactMobile ? 'text-[11px]' : 'text-xs sm:text-[13px]'
              }`}
            >
              {t(lang, 'titleDiscordJoinTitle')}
            </span>
            <span
              className={`text-amber-300/95 leading-snug ${
                compactMobile ? 'text-[9px] truncate' : 'text-[10px] sm:text-[11px]'
              }`}
            >
              {t(lang, 'titleDiscordDmReport')}
            </span>
          </span>
        </a>

        <div className="flex items-center justify-end gap-2 flex-wrap min-w-0 ml-auto">
          <p className="font-mono-num tracking-wide truncate bg-[#0b0d11]/75 border border-white/10 rounded px-2.5 py-1 max-w-full">
            {t(lang, 'titleControlsHint')}
          </p>
          {!compactMobile && (
            <p className="hidden lg:block text-amber-300 font-mono-num shrink-0 bg-[#0b0d11]/75 border border-white/10 rounded px-2.5 py-1">
              {t(lang, 'titleStartingHint')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

interface CreditsModalProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  onClose: () => void;
}

export const CreditsModal: React.FC<CreditsModalProps> = ({ lang = 'th', compactMobile = false, onClose }) => {
  return (
    <div
      data-testid="credits-modal"
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/75 modal-backdrop-enter ${compactMobile ? 'p-2' : 'p-4'}`}
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'creditsTitle')}
    >
      <div className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-lg bg-[#11151d] border border-white/15 shadow-2xl overflow-hidden modal-slide-up-center">
        <div
          className={`flex items-center justify-between border-b border-white/10 ${
            compactMobile ? 'px-4 py-2.5' : 'px-6 py-4'
          }`}
        >
          <div>
            <h2 className={`font-display font-bold text-white ${compactMobile ? 'text-base' : 'text-xl'}`}>
              {t(lang, 'creditsTitle')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Tense Minor Key — usesuno.com</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'creditsBackBtn')}
            className="p-2 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          className={`grid grid-cols-2 overflow-y-auto panel-scroll ${
            compactMobile ? 'p-3 gap-2.5' : 'p-6 sm:grid-cols-4 gap-4'
          }`}
        >
          {CREDITS_TEAM.map((member, idx) => (
            <div
              key={member.name}
              style={{ animationDelay: `${idx * 75}ms` }}
              className={`flex flex-col items-center text-center rounded-md bg-[#181d28] border border-white/10 modal-card-slide-up ${
                compactMobile ? 'p-2.5' : 'p-4'
              }`}
            >
              <div
                className={`rounded-full overflow-hidden border-2 bg-[#0d1016] shrink-0 ${
                  compactMobile ? 'w-14 h-14 mb-2' : 'w-20 h-20 mb-3'
                }`}
                style={{ borderColor: member.accent }}
              >
                <img
                  src={member.avatar}
                  alt={member.fullLabel}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className={`${compactMobile ? 'text-[10px]' : 'text-[11px]'} text-slate-400 font-medium leading-snug`}>
                {member.role}
              </p>
              {member.badgeImage && (
                <img
                  src={member.badgeImage}
                  alt={member.badgeAlt || member.name}
                  className={`${
                    compactMobile ? 'h-9 mt-1' : 'h-12 mt-1.5'
                  } w-auto max-w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)]`}
                />
              )}
              <p
                className={`font-display font-bold text-white mt-auto pt-1.5 break-words ${
                  compactMobile ? 'text-xs' : 'text-sm'
                }`}
              >
                {member.name}
              </p>
            </div>
          ))}
        </div>

        <div
          className={`border-t border-white/10 flex justify-end ${
            compactMobile ? 'px-4 py-2.5' : 'px-6 py-4'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className={`rounded-md bg-amber-500 hover:bg-amber-400 text-[#0b0d11] font-semibold transition-colors cursor-pointer ${
              compactMobile ? 'px-4 py-1.5 text-xs' : 'px-5 py-2 text-sm'
            }`}
          >
            {t(lang, 'creditsBackBtn')}
          </button>
        </div>
      </div>
    </div>
  );
};

interface SettingsModalProps {
  lang?: LanguageCode;
  onChangeLanguage?: (lang: LanguageCode) => void;
  playerName?: string;
  onChangePlayerName?: (name: string) => void;
  worldTimeFormatted?: string;
  thaiTimeFormatted?: string;
  compactMobile?: boolean;
  modalLayout?: ResponsiveModalLayout;
  graphicsLocked?: boolean;
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  mixer?: MixerState;
  onToggleSubBoost?: () => void;
  onChangeCustomBassBoostLevel?: (nextLevel: number) => void;
  onLockedCustomBassBoostAttempt?: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  lang = 'th',
  onChangeLanguage,
  playerName = 'ช่างเครื่องเสียง',
  onChangePlayerName,
  worldTimeFormatted = '10:00',
  thaiTimeFormatted = '00:00',
  compactMobile = false,
  modalLayout,
  graphicsLocked = false,
  settings,
  onChange,
  mixer,
  onToggleSubBoost,
  onChangeCustomBassBoostLevel,
  onLockedCustomBassBoostAttempt,
  onClose,
}) => {
  const [tab, setTab] = useState<'graphics' | 'audio' | 'controls' | 'time'>('graphics');
  const [nameDraft, setNameDraft] = useState(playerName);
  const [fallbackLayout, setFallbackLayout] = useState<ResponsiveModalLayout>(() => {
    const dims = readLiveViewportDimensions();
    return classifyResponsiveModalLayout(dims.width, dims.height);
  });

  useEffect(() => {
    if (modalLayout) return;
    const sync = () => {
      const dims = readLiveViewportDimensions();
      setFallbackLayout(classifyResponsiveModalLayout(dims.width, dims.height));
    };
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    window.visualViewport?.addEventListener('resize', sync);
    sync();
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      window.visualViewport?.removeEventListener('resize', sync);
    };
  }, [modalLayout]);

  const activeLayout = modalLayout ?? fallbackLayout;
  const isMobileUi = activeLayout.tier === 'mobile' || compactMobile;
  const isTabletUi = !isMobileUi && activeLayout.tier === 'tablet';
  const isShortLandscapeUi = isMobileUi && activeLayout.isShortLandscape;
  const modalCardWidthClass = isShortLandscapeUi
    ? 'max-w-[500px]'
    : isMobileUi
      ? 'max-w-[348px]'
      : isTabletUi
        ? 'max-w-[510px]'
        : 'max-w-xl';

  const subBoostActive = Boolean(mixer?.subBoost);
  const customBassUnlocked = Boolean(mixer?.customBassBoostUnlocked);
  const customBassLevel = clampCustomBassBoostLevel(mixer?.customBassBoostLevel ?? 0, customBassUnlocked);

  useEffect(() => {
    setNameDraft(playerName);
  }, [playerName]);

  const worldTimeMode: WorldTimeMode = settings.worldTimeMode ?? 'auto_fictional';
  const manualWorldMinutes = settings.manualWorldTimeMinutes ?? DEFAULT_FICTIONAL_WORLD_MINUTES;
  const formatHhMm = (mins: number) => {
    const norm = ((Math.round(mins) % 1440) + 1440) % 1440;
    return `${String(Math.floor(norm / 60)).padStart(2, '0')}:${String(norm % 60).padStart(2, '0')}`;
  };

  const { isCreator, badges } = resolvePlayerRankBadges(playerName);

  const applyPreset = (preset: GraphicsPreset) => {
    if (graphicsLocked) return;
    const map: Record<GraphicsPreset, { res: number; shadows: boolean; grass: number; glare: boolean }> = {
      low: { res: 0.65, shadows: false, grass: 0.3, glare: false },
      medium: { res: 0.85, shadows: true, grass: 0.6, glare: true },
      high: { res: 1.0, shadows: true, grass: 0.85, glare: true },
      ultra: { res: 1.0, shadows: true, grass: 1.0, glare: true },
      max: { res: 1.0, shadows: true, grass: 1.0, glare: true },
    };
    const p = map[preset];
    onChange({
      ...settings,
      graphics: {
        preset,
        resolutionScale: p.res,
        shadows: p.shadows,
        grassDensity: p.grass,
        sunGlare: p.glare,
        antiLagOptimizer: preset === 'max' && !isMobileUi ? false : (settings.graphics.antiLagOptimizer ?? true),
        cameraShakeBlur: settings.graphics.cameraShakeBlur ?? true,
      },
    });
  };

  return (
    <div
      data-testid="settings-modal"
      data-ui-tier={activeLayout.tier}
      data-short-landscape={isShortLandscapeUi ? '1' : '0'}
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/75 modal-backdrop-enter ${
        isMobileUi ? 'p-1.5' : isTabletUi ? 'p-3' : 'p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'settingsTitle')}
    >
      <div
        data-testid="settings-modal-card"
        className={`w-full ${modalCardWidthClass} max-h-[92dvh] flex flex-col rounded-lg bg-[#11151d] border border-white/15 shadow-2xl overflow-hidden modal-slide-up-center transition-[max-width] duration-150`}
      >
        <div
          className={`flex items-center justify-between border-b border-white/10 shrink-0 ${
            isMobileUi ? 'px-3 py-2' : isTabletUi ? 'px-4 py-3' : 'px-6 py-4'
          }`}
        >
          <h2 className={`font-display font-bold text-white ${isMobileUi ? 'text-sm' : isTabletUi ? 'text-lg' : 'text-xl'}`}>
            {t(lang, 'settingsTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'settingsSaveClose')}
            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className={isMobileUi ? 'w-4 h-4' : 'w-5 h-5'} />
          </button>
        </div>

        {/* Submenu tabs: Screen/Graphics, Audio, Controls, Time & Language */}
        <div
          className={`flex border-b border-white/10 bg-[#0d1016] gap-1 overflow-x-auto panel-scroll shrink-0 ${
            isMobileUi ? 'px-2 pt-1' : 'px-4 pt-2 gap-2'
          }`}
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'graphics'}
            onClick={() => setTab('graphics')}
            className={`flex items-center gap-1 font-medium rounded-t-md border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              isMobileUi ? 'px-2 py-1 text-[11px]' : isTabletUi ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-sm'
            } ${
              tab === 'graphics'
                ? 'border-amber-500 text-amber-400 bg-[#151a24]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Monitor className={isMobileUi ? 'w-3 h-3' : 'w-4 h-4'} />
            <span>{t(lang, 'settingsTabGraphics')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'audio'}
            onClick={() => setTab('audio')}
            className={`flex items-center gap-1 font-medium rounded-t-md border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              isMobileUi ? 'px-2 py-1 text-[11px]' : isTabletUi ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-sm'
            } ${
              tab === 'audio'
                ? 'border-amber-500 text-amber-400 bg-[#151a24]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className={isMobileUi ? 'w-3 h-3' : 'w-4 h-4'} />
            <span>{t(lang, 'settingsTabAudio')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'controls'}
            onClick={() => setTab('controls')}
            className={`flex items-center gap-1 font-medium rounded-t-md border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              isMobileUi ? 'px-2 py-1 text-[11px]' : isTabletUi ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-sm'
            } ${
              tab === 'controls'
                ? 'border-amber-500 text-amber-400 bg-[#151a24]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Gamepad2 className={isMobileUi ? 'w-3 h-3' : 'w-4 h-4'} />
            <span>{t(lang, 'settingsTabControls')}</span>
          </button>
          <button
            type="button"
            role="tab"
            data-testid="settings-tab-time"
            aria-selected={tab === 'time'}
            onClick={() => setTab('time')}
            className={`flex items-center gap-1 font-medium rounded-t-md border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              isMobileUi ? 'px-2 py-1 text-[11px]' : isTabletUi ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-sm'
            } ${
              tab === 'time'
                ? 'border-amber-500 text-amber-400 bg-[#151a24]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className={isMobileUi ? 'w-3 h-3' : 'w-4 h-4'} />
            <span>{t(lang, 'settingsTabTime')}</span>
          </button>
        </div>

        <div
          className={`overflow-y-auto panel-scroll flex-1 min-h-0 ${
            isMobileUi ? 'p-2.5 space-y-2.5' : isTabletUi ? 'p-4 space-y-3.5' : 'p-5 space-y-4'
          }`}
        >
          {/* Always-Visible Quick Controls, Bass Boost & Custom Bass Boost (0/10) */}
          <div
            data-testid="settings-quick-panel"
            className="rounded-lg bg-[#161c28] border border-amber-500/30 p-3 space-y-2.5"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
              {t(lang, 'settingsQuickPanelTitle')}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {/* Mute All Audio (ปิดเสียง) */}
              <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#0e131d] border border-white/10 cursor-pointer">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <VolumeX className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>{t(lang, 'settingsMuteAll')}</span>
                </span>
                <input
                  type="checkbox"
                  data-testid="settings-mute-all-toggle"
                  checked={settings.audio.muted}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      audio: { ...settings.audio, muted: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-rose-500 shrink-0"
                />
              </label>

              {/* Mute Vehicle Audio (ปิดเสียงรถ) */}
              <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#0e131d] border border-white/10 cursor-pointer">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <Car className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>{t(lang, 'settingsMuteVehicle')}</span>
                </span>
                <input
                  type="checkbox"
                  data-testid="settings-mute-vehicle-toggle"
                  checked={Boolean(settings.audio.vehicleMuted)}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      audio: { ...settings.audio, vehicleMuted: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-sky-500 shrink-0"
                />
              </label>

              {/* Camera Shake Toggle (ปิดกล้องสั่นได้) */}
              <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#0e131d] border border-amber-500/30 cursor-pointer">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                  <Camera className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{t(lang, 'settingsCameraShakeTitle')}</span>
                </span>
                <input
                  type="checkbox"
                  data-testid="settings-camera-shake-toggle"
                  checked={settings.graphics.cameraShakeBlur}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      graphics: { ...settings.graphics, cameraShakeBlur: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-amber-500 shrink-0"
                />
              </label>

              {/* Potato / Low Graphics Toggle (เปิดภาพกาก ได้) */}
              <label
                title={t(lang, 'settingsPotatoModeDesc')}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#0e131d] border border-emerald-500/30 cursor-pointer"
              >
                <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{t(lang, 'settingsPotatoModeTitle')}</span>
                </span>
                <input
                  type="checkbox"
                  data-testid="settings-potato-mode-toggle"
                  checked={Boolean(settings.graphics.potatoMode)}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      graphics: { ...settings.graphics, potatoMode: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-emerald-500 shrink-0"
                />
              </label>
            </div>

            {/* Bass Boost + Custom Bass Boost (0/10, locked for non-buyers) */}
            <div className="grid grid-cols-1 gap-2 pt-0.5">
              <button
                type="button"
                data-testid="settings-bass-boost-btn"
                aria-pressed={subBoostActive}
                onClick={() => onToggleSubBoost?.()}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-md border text-xs font-bold transition-colors cursor-pointer ${
                  subBoostActive
                    ? 'bg-emerald-500 text-[#0b0d11] border-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                    : 'bg-[#0e131d] text-slate-200 border-white/15 hover:border-emerald-400/60'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Zap className={`w-4 h-4 shrink-0 ${subBoostActive ? 'text-[#0b0d11]' : 'text-emerald-400'}`} />
                  <span>{t(lang, 'settingsBassBoostToggle')}</span>
                </span>
                <span className="font-mono-num px-1.5 py-0.5 rounded bg-black/25 text-[11px]">
                  {subBoostActive ? t(lang, 'hudOn') : t(lang, 'hudOff')}
                </span>
              </button>

              <div
                data-testid="custom-bass-boost-card"
                data-unlocked={customBassUnlocked ? '1' : '0'}
                onClick={() => {
                  if (!customBassUnlocked) {
                    onLockedCustomBassBoostAttempt?.();
                  }
                }}
                className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-md border transition-colors ${
                  customBassUnlocked
                    ? 'bg-[#0e131d] border-amber-400/55'
                    : 'bg-[#0b0e16] border-rose-500/35 opacity-90'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {!customBassUnlocked && (
                      <Lock
                        data-testid="custom-bass-boost-lock-badge"
                        className="w-3.5 h-3.5 text-rose-400 shrink-0"
                      />
                    )}
                    <p className="text-xs font-bold text-amber-300 leading-snug">
                      {t(lang, 'settingsCustomBassBoostTitle')}
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                    {customBassUnlocked
                      ? t(lang, 'settingsCustomBassBoostUnlocked')
                      : t(lang, 'settingsCustomBassBoostLocked')}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    data-testid="custom-bass-boost-minus-btn"
                    disabled={!customBassUnlocked || customBassLevel <= 0}
                    aria-label="Custom Bass Boost -"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!customBassUnlocked) {
                        onLockedCustomBassBoostAttempt?.();
                        return;
                      }
                      onChangeCustomBassBoostLevel?.(Math.max(0, customBassLevel - 1));
                    }}
                    className={`w-7 h-7 rounded border flex items-center justify-center font-bold transition-colors ${
                      !customBassUnlocked || customBassLevel <= 0
                        ? 'bg-slate-800/80 border-white/10 text-slate-500 cursor-not-allowed'
                        : 'bg-[#1a2232] hover:bg-[#243047] border-amber-400/50 text-amber-300 cursor-pointer'
                    }`}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>

                  <span
                    data-testid="custom-bass-boost-value"
                    className={`min-w-[42px] text-center font-mono-num text-xs font-bold px-1.5 py-1 rounded border ${
                      customBassUnlocked
                        ? 'bg-[#080b11] border-amber-400/45 text-amber-300'
                        : 'bg-[#080b11] border-white/10 text-slate-500'
                    }`}
                  >
                    {customBassLevel}/{CUSTOM_BASS_BOOST_MAX_LEVEL}
                  </span>

                  <button
                    type="button"
                    data-testid="custom-bass-boost-plus-btn"
                    disabled={!customBassUnlocked || customBassLevel >= CUSTOM_BASS_BOOST_MAX_LEVEL}
                    aria-label="Custom Bass Boost +"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!customBassUnlocked) {
                        onLockedCustomBassBoostAttempt?.();
                        return;
                      }
                      onChangeCustomBassBoostLevel?.(Math.min(CUSTOM_BASS_BOOST_MAX_LEVEL, customBassLevel + 1));
                    }}
                    className={`w-7 h-7 rounded border flex items-center justify-center font-bold transition-colors ${
                      !customBassUnlocked || customBassLevel >= CUSTOM_BASS_BOOST_MAX_LEVEL
                        ? 'bg-slate-800/80 border-white/10 text-slate-500 cursor-not-allowed'
                        : 'bg-[#1a2232] hover:bg-[#243047] border-amber-400/50 text-amber-300 cursor-pointer'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {tab === 'graphics' && (
            <>
              {graphicsLocked && (
                <div
                  data-testid="graphics-locked-notice"
                  className="flex items-center justify-between gap-2.5 rounded-lg bg-rose-950/60 border border-rose-500/45 px-3.5 py-2.5 text-xs text-rose-100"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Lock className="w-4 h-4 text-rose-300 shrink-0" />
                    <span className="font-semibold leading-snug">{t(lang, 'graphicsLockedBanner')}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-rose-500/25 border border-rose-400/40 font-mono-num font-bold uppercase text-[11px] shrink-0">
                    {settings.graphics.preset}
                  </span>
                </div>
              )}

              <div>
                <p className={`${isMobileUi ? 'text-[11px] mb-1.5' : 'text-xs mb-2'} font-medium text-slate-300`}>
                  {t(lang, 'settingsGraphicPresetLabel')}
                </p>
                <div className={`grid grid-cols-5 ${isMobileUi ? 'gap-1' : 'gap-2'}`}>
                  {(['low', 'medium', 'high', 'ultra', 'max'] as GraphicsPreset[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      data-testid={`settings-graphics-preset-${p}`}
                      disabled={graphicsLocked}
                      onClick={() => applyPreset(p)}
                      className={`rounded-md font-semibold uppercase tracking-wider border transition-colors ${
                        isMobileUi ? 'py-1.5 px-1 text-[10px]' : 'py-2 px-2.5 text-xs'
                      } ${
                        graphicsLocked ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                      } ${
                        settings.graphics.preset === p
                          ? 'bg-amber-500 text-[#0b0d11] border-amber-400'
                          : 'bg-[#181d28] text-slate-300 border-white/10 hover:border-white/25'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className={`space-y-2 ${graphicsLocked ? 'opacity-60' : ''}`}>
                <div className="flex justify-between text-sm">
                  <label htmlFor="res-scale" className="text-slate-200">
                    {t(lang, 'settingsResolutionLabel')}
                  </label>
                  <span className="font-mono-num text-amber-400">
                    {Math.round(settings.graphics.resolutionScale * 100)}%
                  </span>
                </div>
                <input
                  id="res-scale"
                  type="range"
                  min={0.5}
                  max={1.0}
                  step={0.05}
                  disabled={graphicsLocked}
                  value={settings.graphics.resolutionScale}
                  onChange={(e) => {
                    if (graphicsLocked) return;
                    onChange({
                      ...settings,
                      graphics: { ...settings.graphics, resolutionScale: parseFloat(e.target.value) },
                    });
                  }}
                  className={`w-full studio-fader ${graphicsLocked ? 'cursor-not-allowed' : ''}`}
                />
              </div>

              <div className={`space-y-2 ${graphicsLocked ? 'opacity-60' : ''}`}>
                <div className="flex justify-between text-sm">
                  <label htmlFor="grass-density" className="text-slate-200">
                    {t(lang, 'settingsGrassDensityLabel')}
                  </label>
                  <span className="font-mono-num text-amber-400">
                    {Math.round(settings.graphics.grassDensity * 100)}%
                  </span>
                </div>
                <input
                  id="grass-density"
                  type="range"
                  min={0.25}
                  max={1.0}
                  step={0.05}
                  disabled={graphicsLocked}
                  value={settings.graphics.grassDensity}
                  onChange={(e) => {
                    if (graphicsLocked) return;
                    onChange({
                      ...settings,
                      graphics: { ...settings.graphics, grassDensity: parseFloat(e.target.value) },
                    });
                  }}
                  className={`w-full studio-fader ${graphicsLocked ? 'cursor-not-allowed' : ''}`}
                />
              </div>

              <div className={`grid grid-cols-2 gap-3 pt-1 ${graphicsLocked ? 'opacity-60' : ''}`}>
                <label className={`flex items-center justify-between p-3 rounded-md bg-[#181d28] border border-white/10 ${graphicsLocked ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                  <span className="text-sm text-slate-200">{t(lang, 'settingsShadowsLabel')}</span>
                  <input
                    type="checkbox"
                    disabled={graphicsLocked}
                    checked={settings.graphics.shadows}
                    onChange={(e) => {
                      if (graphicsLocked) return;
                      onChange({
                        ...settings,
                        graphics: { ...settings.graphics, shadows: e.target.checked },
                      });
                    }}
                    className="w-4 h-4 accent-amber-500"
                  />
                </label>

                <label className={`flex items-center justify-between p-3 rounded-md bg-[#181d28] border border-white/10 ${graphicsLocked ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                  <span className="text-sm text-slate-200">{t(lang, 'settingsSunGlareLabel')}</span>
                  <input
                    type="checkbox"
                    disabled={graphicsLocked}
                    checked={settings.graphics.sunGlare}
                    onChange={(e) => {
                      if (graphicsLocked) return;
                      onChange({
                        ...settings,
                        graphics: { ...settings.graphics, sunGlare: e.target.checked },
                      });
                    }}
                    className="w-4 h-4 accent-amber-500"
                  />
                </label>
              </div>

              <label className={`flex items-center justify-between p-3.5 rounded-md bg-emerald-950/50 border border-emerald-500/40 ${graphicsLocked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}>
                <div className="pr-3">
                  <p className="text-sm font-semibold text-emerald-300 flex items-center gap-1.5 flex-wrap">
                    <span>{t(lang, 'settingsAntiLagTitle')}</span>
                    {isMobileUi && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold uppercase text-emerald-200">
                        Mobile Boost
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    {t(lang, 'settingsAntiLagDesc')}
                  </p>
                </div>
                <input
                  type="checkbox"
                  data-testid="anti-lag-optimizer-toggle"
                  disabled={graphicsLocked}
                  checked={settings.graphics.antiLagOptimizer}
                  onChange={(e) => {
                    if (graphicsLocked) return;
                    onChange({
                      ...settings,
                      graphics: { ...settings.graphics, antiLagOptimizer: e.target.checked },
                    });
                  }}
                  className="w-4 h-4 accent-emerald-500 shrink-0"
                />
              </label>
            </>
          )}

          {tab === 'audio' && (
            <>
              {[
                { key: 'masterVolume' as const, label: t(lang, 'settingsMasterVol') },
                { key: 'bgmVolume' as const, label: t(lang, 'settingsBgmVol') },
                { key: 'rigVolume' as const, label: t(lang, 'settingsRigVol') },
                { key: 'voiceVolume' as const, label: t(lang, 'settingsVoiceVol') },
              ].map((row) => (
                <div key={row.key} className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <label htmlFor={`aud-${row.key}`} className="text-slate-200">
                      {row.label}
                    </label>
                    <span className="font-mono-num text-amber-400">
                      {Math.round(settings.audio[row.key] * 100)}%
                    </span>
                  </div>
                  <input
                    id={`aud-${row.key}`}
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={settings.audio[row.key]}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        audio: { ...settings.audio, [row.key]: parseFloat(e.target.value) },
                      })
                    }
                    className="w-full studio-fader"
                  />
                </div>
              ))}
            </>
          )}

          {tab === 'controls' && (
            <>
              <div className="rounded-md bg-[#161c28] border border-amber-500/30 p-3 space-y-2.5">
                <div>
                  <p className="text-xs font-bold text-amber-300">
                    {t(lang, 'settingsTouchControlsModeLabel')}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 mt-1.5">
                    {([
                      { id: 'auto' as TouchControlsMode, label: t(lang, 'settingsTouchModeAuto') },
                      { id: 'always' as TouchControlsMode, label: t(lang, 'settingsTouchModeAlways') },
                      { id: 'off' as TouchControlsMode, label: t(lang, 'settingsTouchModeOff') },
                    ]).map((opt) => {
                      const active = (settings.controls.touchControlsMode ?? 'auto') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`settings-touch-mode-${opt.id}`}
                          onClick={() =>
                            onChange({
                              ...settings,
                              controls: { ...settings.controls, touchControlsMode: opt.id },
                            })
                          }
                          className={`rounded-md py-1.5 px-2 text-[11px] font-bold border cursor-pointer transition-colors ${
                            active
                              ? 'bg-amber-500 text-[#0b0d11] border-amber-300'
                              : 'bg-[#0e121a] text-slate-300 border-white/10 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-200">
                    {t(lang, 'settingsWalkStyleLabel')}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 mt-1.5">
                    {([
                      { id: 'joystick' as MobileWalkControlStyle, label: t(lang, 'settingsWalkStyleJoystick') },
                      { id: 'dpad' as MobileWalkControlStyle, label: t(lang, 'settingsWalkStyleDpad') },
                    ]).map((opt) => {
                      const active = (settings.controls.mobileWalkControlStyle ?? 'joystick') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`settings-walk-style-${opt.id}`}
                          onClick={() =>
                            onChange({
                              ...settings,
                              controls: { ...settings.controls, mobileWalkControlStyle: opt.id },
                            })
                          }
                          className={`rounded-md py-1.5 px-2 text-[11px] font-bold border cursor-pointer transition-colors ${
                            active
                              ? 'bg-emerald-500 text-[#0b0d11] border-emerald-300'
                              : 'bg-[#0e121a] text-slate-300 border-white/10 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <label htmlFor="mouse-sens" className="text-slate-200">
                    {t(lang, 'settingsMouseSens')}
                  </label>
                  <span className="font-mono-num text-amber-400">
                    {settings.controls.mouseSensitivity.toFixed(1)}x
                  </span>
                </div>
                <input
                  id="mouse-sens"
                  type="range"
                  min={0.3}
                  max={2.0}
                  step={0.1}
                  value={settings.controls.mouseSensitivity}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      controls: { ...settings.controls, mouseSensitivity: parseFloat(e.target.value) },
                    })
                  }
                  className="w-full studio-fader"
                />
              </div>

              <label className="flex items-center justify-between p-3 rounded-md bg-[#181d28] border border-white/10 cursor-pointer">
                <span className="text-sm text-slate-200">{t(lang, 'settingsInvertY')}</span>
                <input
                  type="checkbox"
                  checked={settings.controls.invertY}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      controls: { ...settings.controls, invertY: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-amber-500"
                />
              </label>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { field: 'keyForward' as const, label: t(lang, 'settingsKeyForward'), opts: ['KeyW', 'ArrowUp', 'KeyI'] },
                  { field: 'keyBackward' as const, label: t(lang, 'settingsKeyBackward'), opts: ['KeyS', 'ArrowDown', 'KeyK'] },
                  { field: 'keyLeft' as const, label: t(lang, 'settingsKeyLeft'), opts: ['KeyA', 'ArrowLeft', 'KeyJ'] },
                  { field: 'keyRight' as const, label: t(lang, 'settingsKeyRight'), opts: ['KeyD', 'ArrowRight', 'KeyL'] },
                  { field: 'keyJump' as const, label: t(lang, 'settingsKeyJump'), opts: ['Space', 'KeyE', 'KeyQ'] },
                  { field: 'keyVoice' as const, label: t(lang, 'settingsKeyVoice'), opts: ['KeyV', 'KeyT', 'KeyB'] },
                ].map((k) => (
                  <div key={k.field} className="flex items-center justify-between p-2.5 rounded-md bg-[#181d28] border border-white/10">
                    <label htmlFor={`bind-${k.field}`} className="text-slate-300">
                      {k.label}
                    </label>
                    <select
                      id={`bind-${k.field}`}
                      value={settings.controls[k.field]}
                      onChange={(e) =>
                        onChange({
                          ...settings,
                          controls: { ...settings.controls, [k.field]: e.target.value },
                        })
                      }
                      className="bg-[#0d1016] text-amber-400 font-mono-num px-2 py-1 rounded border border-white/15"
                    >
                      {k.opts.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt.replace('Key', '')}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'time' && (
            <>
              {/* App Language Switcher */}
              <div className={`rounded-md bg-[#161c28] border border-white/10 ${isMobileUi ? 'p-2.5 space-y-1.5' : 'p-3.5 space-y-2.5'}`}>
                <div className="flex items-center gap-1.5">
                  <Globe className={`${isMobileUi ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-sky-400`} />
                  <p className={`${isMobileUi ? 'text-xs' : 'text-sm'} font-bold text-white`}>
                    {t(lang, 'settingsLanguageLabel')}
                  </p>
                </div>
                <div className={`grid ${isMobileUi ? 'grid-cols-2 gap-1.5' : 'grid-cols-2 sm:grid-cols-3 gap-2'}`}>
                  <button
                    type="button"
                    data-testid="settings-lang-th"
                    onClick={() => onChangeLanguage?.('th')}
                    className={`flex items-center justify-center rounded-md font-bold border cursor-pointer transition-colors ${
                      isMobileUi ? 'gap-1 py-1.5 px-1.5 text-[10px]' : 'gap-2 py-2 px-3 text-xs'
                    } ${
                      lang === 'th'
                        ? 'bg-amber-500 text-[#0b0d11] border-amber-400'
                        : 'bg-[#0e121a] text-slate-300 border-white/10 hover:text-white'
                    }`}
                  >
                    <LanguageFlagIcon
                      lang="th"
                      className={`${isMobileUi ? 'w-4 h-2.5' : 'w-5 h-3.5'} rounded-[2px] shrink-0 border border-black/25`}
                    />
                    <span className="truncate">{isMobileUi ? 'ไทย' : 'ภาษาไทย (TH)'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="settings-lang-en"
                    onClick={() => onChangeLanguage?.('en')}
                    className={`flex items-center justify-center rounded-md font-bold border cursor-pointer transition-colors ${
                      isMobileUi ? 'gap-1 py-1.5 px-1.5 text-[10px]' : 'gap-2 py-2 px-3 text-xs'
                    } ${
                      lang === 'en'
                        ? 'bg-sky-500 text-[#0b0d11] border-sky-400'
                        : 'bg-[#0e121a] text-slate-300 border-white/10 hover:text-white'
                    }`}
                  >
                    <LanguageFlagIcon
                      lang="en"
                      className={`${isMobileUi ? 'w-4 h-2.5' : 'w-5 h-3.5'} rounded-[2px] shrink-0 border border-black/25`}
                    />
                    <span className="truncate">{isMobileUi ? 'EN' : 'English (EN)'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="settings-lang-my"
                    onClick={() => onChangeLanguage?.('my')}
                    className={`flex items-center justify-center rounded-md font-bold border cursor-pointer transition-colors ${
                      isMobileUi ? 'gap-1 py-1.5 px-1.5 text-[10px]' : 'gap-2 py-2 px-3 text-xs'
                    } ${
                      lang === 'my'
                        ? 'bg-emerald-500 text-[#0b0d11] border-emerald-400'
                        : 'bg-[#0e121a] text-slate-300 border-white/10 hover:text-white'
                    }`}
                  >
                    <LanguageFlagIcon
                      lang="my"
                      className={`${isMobileUi ? 'w-4 h-2.5' : 'w-5 h-3.5'} rounded-[2px] shrink-0 border border-black/25`}
                    />
                    <span className="truncate">{isMobileUi ? 'မြန်မာ' : 'မြန်မာ (MY)'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="settings-lang-id"
                    onClick={() => onChangeLanguage?.('id')}
                    className={`flex items-center justify-center rounded-md font-bold border cursor-pointer transition-colors ${
                      isMobileUi ? 'gap-1 py-1.5 px-1.5 text-[10px]' : 'gap-2 py-2 px-3 text-xs'
                    } ${
                      lang === 'id'
                        ? 'bg-rose-500 text-[#0b0d11] border-rose-400'
                        : 'bg-[#0e121a] text-slate-300 border-white/10 hover:text-white'
                    }`}
                  >
                    <LanguageFlagIcon
                      lang="id"
                      className={`${isMobileUi ? 'w-4 h-2.5' : 'w-5 h-3.5'} rounded-[2px] shrink-0 border border-black/25`}
                    />
                    <span className="truncate">{isMobileUi ? 'ID' : 'Indonesia (ID)'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="settings-lang-km"
                    onClick={() => onChangeLanguage?.('km')}
                    className={`flex items-center justify-center rounded-md font-bold border cursor-pointer transition-colors ${
                      isMobileUi ? 'col-span-2 gap-1 py-1.5 px-1.5 text-[10px]' : 'gap-2 py-2 px-3 text-xs'
                    } ${
                      lang === 'km'
                        ? 'bg-indigo-500 text-white border-indigo-400'
                        : 'bg-[#0e121a] text-slate-300 border-white/10 hover:text-white'
                    }`}
                  >
                    <LanguageFlagIcon
                      lang="km"
                      className={`${isMobileUi ? 'w-4 h-2.5' : 'w-5 h-3.5'} rounded-[2px] shrink-0 border border-black/25`}
                    />
                    <span className="truncate">{isMobileUi ? 'ខ្មែរ (KM)' : 'ភាសាខ្មែរ (KM)'}</span>
                  </button>
                </div>
              </div>

              {/* Player Name & Rank Badge Preview */}
              {onChangePlayerName && (
                <div className="p-3.5 rounded-md bg-[#161c28] border border-white/10 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-amber-400 shrink-0" />
                      <p className="text-sm font-bold text-white">{t(lang, 'settingsPlayerNameTitle')}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      {badges.map((b) => (
                        <img
                          key={b}
                          src={RANK_ICON_PATHS[b]}
                          alt={b}
                          className="w-5 h-5 rounded-full bg-white p-0.5 object-contain border border-amber-400"
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400">{t(lang, 'settingsPlayerNameHint')}</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      data-testid="settings-player-name-input"
                      maxLength={24}
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      placeholder={t(lang, 'playerNamePlaceholder')}
                      className="flex-1 min-w-0 px-3 py-1.5 rounded bg-[#0c1018] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      data-testid="settings-player-name-apply"
                      onClick={() => {
                        const clean = nameDraft.trim();
                        if (clean) onChangePlayerName(clean);
                      }}
                      className="px-3.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-[#0b0d11] text-xs font-bold cursor-pointer"
                    >
                      {t(lang, 'playerNameApplyBtn')}
                    </button>
                  </div>
                  <p className={`text-[11px] font-semibold ${isCreator ? 'text-amber-300' : 'text-sky-300'}`}>
                    {isCreator ? t(lang, 'creatorBadgeLabel') : t(lang, 'playerMicBadgeLabel')}
                  </p>
                </div>
              )}

              {/* Decoupled Fictional World Time Mode */}
              <div className="p-3.5 rounded-md bg-[#161c28] border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                    <p className="text-sm font-bold text-white">{t(lang, 'settingsWorldTimeTitle')}</p>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-amber-300 bg-[#0c1018] px-2 py-0.5 rounded border border-amber-400/35">
                    {worldTimeFormatted}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">{t(lang, 'settingsWorldTimeDesc')}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'auto_fictional' as const, label: t(lang, 'settingsWorldTimeAutoFictional') },
                      { id: 'real_thailand' as const, label: t(lang, 'settingsWorldTimeRealThai') },
                      { id: 'manual' as const, label: t(lang, 'settingsWorldTimeManual') },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`world-time-mode-${opt.id}`}
                      onClick={() =>
                        onChange({
                          ...settings,
                          worldTimeMode: opt.id,
                          manualWorldTimeMinutes: manualWorldMinutes,
                        })
                      }
                      className={`py-2 px-2.5 rounded-md text-[11px] font-semibold border cursor-pointer transition-colors ${
                        worldTimeMode === opt.id
                          ? 'bg-amber-500 text-[#0b0d11] border-amber-400 font-bold'
                          : 'bg-[#0e121a] text-slate-300 border-white/10 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {worldTimeMode === 'manual' && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-xs">
                      <label htmlFor="manual-world-mins" className="text-slate-200">
                        {t(lang, 'settingsManualHourLabel')}
                      </label>
                      <span className="font-mono-num text-amber-400 font-bold">
                        {formatHhMm(manualWorldMinutes)}
                      </span>
                    </div>
                    <input
                      id="manual-world-mins"
                      data-testid="manual-world-time-slider"
                      type="range"
                      min={0}
                      max={1435}
                      step={15}
                      value={manualWorldMinutes}
                      onChange={(e) =>
                        onChange({
                          ...settings,
                          worldTimeMode: 'manual',
                          manualWorldTimeMinutes: parseInt(e.target.value, 10),
                        })
                      }
                      className="w-full studio-fader"
                    />
                  </div>
                )}
              </div>

              {/* Real Thailand Time Read-Only Info Card for PA Tower */}
              <div className="p-3.5 rounded-md bg-sky-950/35 border border-sky-400/35 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Radio className="w-4 h-4 text-sky-400 shrink-0" />
                    <p className="text-sm font-bold text-sky-200">{t(lang, 'settingsThaiAnthemClockTitle')}</p>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-sky-300 bg-[#0b1019] px-2 py-0.5 rounded border border-sky-400/40">
                    {thaiTimeFormatted} (UTC+7)
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {t(lang, 'settingsThaiAnthemClockDesc')}
                </p>
              </div>
            </>
          )}
        </div>

        <div
          className={`border-t border-white/10 flex justify-end shrink-0 ${
            isMobileUi ? 'px-3 py-2' : isTabletUi ? 'px-4 py-3' : 'px-6 py-4'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className={`rounded-md bg-amber-500 hover:bg-amber-400 text-[#0b0d11] font-semibold transition-colors cursor-pointer ${
              isMobileUi ? 'px-3.5 py-1.5 text-xs' : 'px-5 py-2 text-sm'
            }`}
          >
            {t(lang, 'settingsSaveClose')}
          </button>
        </div>
      </div>
    </div>
  );
};
