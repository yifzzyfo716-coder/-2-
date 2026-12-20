import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Disc3,
  Flame,
  Music2,
  Pause,
  Play,
  Radio,
  RotateCw,
  Search,
  ShoppingBag,
  SkipBack,
  SkipForward,
  Sliders,
  Upload,
  Volume2,
  Wifi,
  X,
} from './Icons';
import {
  MUSIC_CATEGORY_LABELS,
  MUSIC_TRACKS,
  OFFICIAL_DISCORD_INVITE_URL,
  filterMusicTracksByQueryAndCategory,
} from '../game/catalog';
import { pickLangText, t } from '../game/i18n';
import type { LanguageCode, MixerState, MusicCategory, SpeakerListenZone } from '../game/types';

interface MusicModalProps {
  lang?: LanguageCode;
  compactMobile?: boolean;
  open: boolean;
  mixer: MixerState;
  speakerCount: number;
  listenZone: SpeakerListenZone;
  listenGain: number;
  cameraShakeBlur: boolean;
  onToggleCameraShakeBlur: () => void;
  onToggleSubBoost: () => void;
  onOpenBuildShop: () => void;
  onClose: () => void;
  onOpenMixer: () => void;
  onSelectTrack: (trackId: string) => void;
  onTogglePlay: () => void;
  onUploadFile: (file: File) => void;
  onNextTrack?: (category: MusicCategory | 'all', query: string) => void;
  onPrevTrack?: (category: MusicCategory | 'all', query: string) => void;
  onToggleAutoNext?: () => void;
  onToggleBackgroundMode?: () => void;
}

const CATEGORIES: Array<MusicCategory | 'all'> = [
  'all',
  'christmas',
  'custom',
  'burmese_sound',
  'indo_sound',
  'battle_mix',
  'dance_edm',
  'movie_sound',
  'soundcheck',
  'lukthung',
  'rock_pop',
  'synth',
];

const TABLET_EXIT_MS = 230;

export const MusicModal: React.FC<MusicModalProps> = ({
  lang = 'th',
  compactMobile = false,
  open,
  mixer,
  speakerCount,
  listenZone,
  listenGain,
  cameraShakeBlur,
  onToggleCameraShakeBlur,
  onToggleSubBoost,
  onOpenBuildShop,
  onClose,
  onOpenMixer,
  onSelectTrack,
  onTogglePlay,
  onUploadFile,
  onNextTrack,
  onPrevTrack,
  onToggleAutoNext,
  onToggleBackgroundMode,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeCategory, setActiveCategory] = useState<MusicCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [shouldRender, setShouldRender] = useState(open);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setShouldRender(true);
      setIsClosing(false);
      return;
    }
    if (shouldRender) {
      setIsClosing(true);
      const timer = window.setTimeout(() => {
        setShouldRender(false);
        setIsClosing(false);
      }, TABLET_EXIT_MS);
      return () => window.clearTimeout(timer);
    }
  }, [open, shouldRender]);

  const filteredTracks = useMemo(
    () => filterMusicTracksByQueryAndCategory(MUSIC_TRACKS, activeCategory, searchQuery),
    [activeCategory, searchQuery],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<MusicCategory | 'all', number> = {
      all: MUSIC_TRACKS.length,
      christmas: 0,
      custom: 0,
      burmese_sound: 0,
      indo_sound: 0,
      battle_mix: 0,
      dance_edm: 0,
      movie_sound: 0,
      soundcheck: 0,
      lukthung: 0,
      rock_pop: 0,
      synth: 0,
    };
    for (const track of MUSIC_TRACKS) {
      counts[track.category] = (counts[track.category] ?? 0) + 1;
    }
    return counts;
  }, []);

  if (!shouldRender) return null;

  const currentTrack =
    mixer.trackId === 'custom'
      ? {
          id: 'custom',
          title:
            mixer.customTrackName ||
            pickLangText(lang, {
              th: 'ไฟล์เสียงอัปโหลดเอง',
              en: 'Uploaded Audio File',
              my: 'ကိုယ်တိုင်တင်ထားသော အသံဖိုင်',
              id: 'File Audio Unggahan',
              km: 'ឯកសារសំឡេងដែលបានបង្ហោះ',
            }),
          artist: pickLangText(lang, {
            th: 'ไฟล์จากเครื่องผู้เล่น',
            en: 'Local Device File',
            my: 'စက်ထဲမှဖိုင်',
            id: 'File Perangkat Lokal',
            km: 'ឯកសារពីឧបករណ៍',
          }),
          bpm: 0,
        }
      : MUSIC_TRACKS.find((tr) => tr.id === mixer.trackId) ?? MUSIC_TRACKS[0];

  const zoneLabel =
    listenZone === 'front'
      ? t(lang, 'hudZoneFront')
      : listenZone === 'side'
        ? t(lang, 'hudZoneSide')
        : listenZone === 'behind'
          ? t(lang, 'hudZoneBehind')
          : t(lang, 'hudZoneQuiet');

  return (
    <div
      data-testid="music-modal"
      data-tablet-state={isClosing ? 'closing' : 'open'}
      className={`fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/75 p-2 sm:p-4 overflow-hidden ${
        isClosing ? 'tablet-backdrop-close' : 'tablet-backdrop-open'
      }`}
      onClick={onClose}
    >
      {/* Digital Audio Tablet Outer Bezel */}
      <div
        className={`relative w-full ${
          compactMobile
            ? 'max-w-[740px] max-h-[94dvh] rounded-[20px] p-1.5'
            : 'max-w-[880px] max-h-[90dvh] rounded-[28px] p-2.5 sm:p-3'
        } bg-gradient-to-b from-[#242b38] via-[#151a24] to-[#0e121a] border border-slate-500/45 shadow-[0_28px_80px_rgba(0,0,0,0.88)] flex flex-col ${
          isClosing ? 'tablet-sheet-close' : 'tablet-sheet-open'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Tablet Hardware Bezel Bar (Camera Dot + Status) */}
        <div className="flex items-center justify-between px-3 pb-1.5 pt-0.5 text-[10px] text-slate-400 select-none">
          <div className="flex items-center gap-2 font-mono-num">
            <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
              <Disc3 className={`w-3 h-3 ${mixer.isPlaying ? 'animate-spin' : ''}`} />
              <span>SOUND LIBRARY TAB</span>
            </span>
            <span className="hidden sm:inline text-slate-500">·</span>
            <span className="hidden sm:inline text-slate-400">{zoneLabel}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#090c12] border border-slate-500/60 flex items-center justify-center">
              <span className="w-1 h-1 rounded-full bg-sky-400/70" />
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
          </div>
          <div className="flex items-center gap-2 font-mono-num">
            <Wifi className="w-3 h-3 text-emerald-400" />
            <span className="text-slate-300">{Math.round(listenGain * 100)}%</span>
          </div>
        </div>

        {/* Inner Dark OLED Tablet Screen */}
        <div
          className={`flex-1 min-h-0 flex flex-col bg-[#0b0f17] border border-white/10 overflow-hidden ${
            compactMobile ? 'rounded-[14px]' : 'rounded-[20px]'
          }`}
        >
          {/* Screen Header */}
          <div
            className={`flex items-center justify-between border-b border-white/10 bg-[#101624] shrink-0 ${
              compactMobile ? 'px-3 py-2 gap-2' : 'px-4 sm:px-5 py-3 gap-3'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`${
                  compactMobile ? 'w-8 h-8' : 'w-10 h-10'
                } rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0`}
              >
                <Music2 className={`${compactMobile ? 'w-4 h-4' : 'w-5 h-5'} text-amber-400`} />
              </div>
              <div className="min-w-0">
                <h2
                  className={`font-display ${
                    compactMobile ? 'text-sm' : 'text-base sm:text-lg'
                  } font-bold text-slate-100 leading-tight truncate`}
                >
                  {t(lang, 'musicModalTitle')}
                </h2>
                <p className="text-[11px] text-slate-400 truncate">
                  {t(lang, 'musicLibrarySubtitle')} · {MUSIC_TRACKS.length}{' '}
                  {pickLangText(lang, { th: 'เพลง', en: 'tracks', my: 'ပုဒ်', id: 'lagu', km: 'បទ' })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-testid="music-open-mixer"
                onClick={onOpenMixer}
                className={`flex items-center gap-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 font-semibold transition-colors cursor-pointer ${
                  compactMobile ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-xs'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{t(lang, 'dockEqBtn')}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label={t(lang, 'musicCloseBtn')}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 border border-white/10 text-slate-300 hover:text-rose-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* No-Speaker Warning Banner */}
          {speakerCount === 0 && (
            <div
              data-testid="music-no-speakers-warning"
              className="mx-3 sm:mx-4 mt-2.5 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-400/45 flex flex-wrap items-center justify-between gap-2 shrink-0"
            >
              <div className="flex items-center gap-2 text-xs text-rose-100 min-w-0">
                <Volume2 className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="truncate">{t(lang, 'toastNoSpeakersToPlay')}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBuildShop();
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0b0d11] text-xs font-bold cursor-pointer shrink-0"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{t(lang, 'dockGoShopBtn')}</span>
              </button>
            </div>
          )}

          {/* Search Input + Upload MP3 Toolbar */}
          <div
            className={`flex flex-wrap items-center gap-2 border-b border-white/10 bg-[#0d121c] shrink-0 ${
              compactMobile ? 'px-3 py-2' : 'px-4 sm:px-5 py-2.5'
            }`}
          >
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                data-testid="music-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(lang, 'musicSearchPlaceholder')}
                className={`w-full rounded-xl bg-[#151c2b] border border-slate-600/45 focus:border-amber-400 focus:outline-none text-slate-100 placeholder:text-slate-500 pl-9 pr-8 ${
                  compactMobile ? 'py-1.5 text-xs' : 'py-2 text-xs sm:text-sm'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  data-testid="music-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <span className="text-[11px] font-mono-num text-slate-400 px-2 py-1 rounded-lg bg-[#141a26] border border-white/10">
              {filteredTracks.length} / {MUSIC_TRACKS.length}
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadFile(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`flex items-center gap-1.5 rounded-xl bg-[#192234] hover:bg-[#232f47] border border-sky-400/35 text-sky-200 font-semibold transition-colors cursor-pointer shrink-0 ${
                compactMobile ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
              }`}
            >
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              <span>{t(lang, 'musicUploadBtn')}</span>
            </button>
          </div>

          {/* Category Switcher Tabs */}
          <div
            className={`flex items-center gap-1.5 overflow-x-auto ${
              compactMobile ? '' : 'sm:flex-wrap sm:overflow-visible'
            } panel-scroll border-b border-white/10 bg-[#0c1019] shrink-0 ${
              compactMobile ? 'px-3 py-1.5' : 'px-4 sm:px-5 py-2'
            }`}
          >
            {CATEGORIES.map((cat) => {
              const info = MUSIC_CATEGORY_LABELS[cat];
              const isActive = activeCategory === cat;
              const catLabel = info[lang] ?? info.en;
              return (
                <button
                  key={cat}
                  type="button"
                  data-testid={`music-cat-${cat}`}
                  onClick={() => setActiveCategory(cat)}
                  className={`flex items-center gap-1.5 rounded-lg border whitespace-nowrap font-semibold transition-all cursor-pointer shrink-0 ${
                    compactMobile ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
                  } ${
                    isActive
                      ? 'bg-amber-500 text-[#0b0d11] border-amber-300 shadow-[0_0_16px_rgba(245,158,11,0.3)]'
                      : 'bg-[#141a26] hover:bg-[#1c2436] text-slate-300 border-white/10'
                  }`}
                >
                  <span>{catLabel}</span>
                  <span
                    className={`font-mono-num text-[10px] px-1.5 py-0.2 rounded ${
                      isActive ? 'bg-black/20 text-[#0b0d11]' : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {categoryCounts[cat]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Music Library List / Grid */}
          <div
            className={`flex-1 min-h-0 overflow-y-auto panel-scroll ${
              compactMobile ? 'p-2.5' : 'p-3.5 sm:p-4'
            }`}
          >
            {filteredTracks.length === 0 ? (
              <div
                data-testid="music-search-empty"
                className="flex flex-col items-center justify-center py-10 text-center gap-2 text-slate-400"
              >
                <Search className="w-8 h-8 text-slate-600" />
                <p className="text-sm font-semibold text-slate-300">{t(lang, 'musicSearchEmpty')}</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('all');
                  }}
                  className="mt-1 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-semibold cursor-pointer"
                >
                  {pickLangText(lang, {
                    th: 'แสดงเพลงทั้งหมด',
                    en: 'Show All Tracks',
                    my: 'သီချင်းအားလုံးပြ',
                    id: 'Tampilkan Semua Lagu',
                    km: 'បង្ហាញបទចម្រៀងទាំងអស់',
                  })}
                </button>
              </div>
            ) : activeCategory === 'all' ? (
              <div className="space-y-4">
                {CATEGORIES.filter((cat): cat is MusicCategory => cat !== 'all').map((cat) => {
                  const sectionTracks = filteredTracks.filter((tr) => tr.category === cat);
                  if (sectionTracks.length === 0) return null;
                  const sectionMeta = MUSIC_CATEGORY_LABELS[cat];
                  const sectionTitle = sectionMeta[lang] ?? sectionMeta.en;
                  return (
                    <section key={cat} data-testid={`music-section-${cat}`} className="space-y-2">
                      <div className="flex items-center justify-between gap-2 px-1 pb-1 border-b border-white/10">
                        <div className="min-w-0">
                          <h3
                            className={`text-xs sm:text-sm font-bold truncate ${
                              cat === 'custom' ? 'text-indigo-300' : 'text-amber-300'
                            }`}
                          >
                            {sectionTitle}
                          </h3>
                          {lang === 'th' && (
                            <p className="text-[10px] text-slate-400 truncate">{sectionMeta.desc}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {cat === 'custom' && (
                            <a
                              href={OFFICIAL_DISCORD_INVITE_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2 py-0.5 rounded-md bg-[#5865F2]/25 hover:bg-[#5865F2]/40 border border-[#5865F2]/60 text-[10px] font-bold text-indigo-200 transition-colors"
                            >
                              Discord · Nyxx_sound61
                            </a>
                          )}
                          <span className="font-mono-num text-[10px] px-2 py-0.5 rounded-md bg-[#141a26] border border-white/10 text-slate-300 shrink-0">
                            {sectionTracks.length}{' '}
                            {pickLangText(lang, { th: 'เพลง', en: 'tracks', my: 'ပုဒ်', id: 'lagu', km: 'បទ' })}
                          </span>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {sectionTracks.map((track, idx) => {
                          const isSelected = mixer.trackId === track.id;
                          const isTrackPlaying = isSelected && mixer.isPlaying;
                          const catInfo = MUSIC_CATEGORY_LABELS[track.category];
                          const catName = catInfo[lang] ?? catInfo.en;

                          return (
                            <button
                              key={track.id}
                              type="button"
                              data-testid={`music-track-${track.id}`}
                              onClick={() => onSelectTrack(track.id)}
                              className={`group text-left rounded-xl border transition-all flex items-center gap-3 cursor-pointer ${
                                compactMobile ? 'p-2' : 'p-2.5 sm:p-3'
                              } ${
                                isSelected
                                  ? 'bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-[#141a26] border-amber-400/70 shadow-[0_0_20px_rgba(245,158,11,0.14)]'
                                  : 'bg-[#121824] hover:bg-[#192233] border-white/10 hover:border-slate-500/50'
                              }`}
                            >
                              <div
                                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                                  isTrackPlaying
                                    ? 'bg-amber-500 border-amber-300 text-[#0b0d11]'
                                    : isSelected
                                      ? 'bg-amber-500/25 border-amber-400/50 text-amber-300'
                                      : 'bg-[#0b0f17] border-white/10 text-slate-400 group-hover:text-amber-300 group-hover:border-amber-400/40'
                                }`}
                              >
                                {isTrackPlaying ? (
                                  <Volume2 className="w-4 h-4 animate-pulse" />
                                ) : (
                                  <Play className="w-4 h-4 translate-x-[1px]" />
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-mono-num text-slate-500">
                                    {String(idx + 1).padStart(2, '0')}
                                  </span>
                                  <p
                                    className={`text-xs sm:text-[13px] font-bold truncate ${
                                      isSelected ? 'text-amber-300' : 'text-slate-100'
                                    }`}
                                  >
                                    {track.title}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 mt-0.5 text-[10px] sm:text-[11px] text-slate-400">
                                  <span className="truncate">{track.artist}</span>
                                  <span className="text-slate-600">•</span>
                                  <span className="text-sky-300/90 shrink-0">{catName}</span>
                                </div>
                              </div>

                              <div className="flex flex-col items-end gap-1 shrink-0">
                                <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-[#0a0e16] border border-white/10 text-slate-300">
                                  {track.bpm} BPM
                                </span>
                                {isTrackPlaying && (
                                  <span className="text-[9px] font-bold text-emerald-300 uppercase tracking-wider">
                                    ● LIVE
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            ) : (
              <section data-testid={`music-section-${activeCategory}`} className="space-y-3">
                {activeCategory === 'custom' && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-indigo-950/50 border border-[#5865F2]/55">
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-bold text-indigo-200 truncate">
                        {MUSIC_CATEGORY_LABELS.custom[lang] ?? MUSIC_CATEGORY_LABELS.custom.en}
                      </h3>
                      <p className="text-[11px] text-indigo-200/80 truncate">
                        {MUSIC_CATEGORY_LABELS.custom.desc}
                      </p>
                    </div>
                    <a
                      href={OFFICIAL_DISCORD_INVITE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-md bg-[#5865F2] hover:bg-[#6975ff] text-white text-[11px] font-bold shrink-0 transition-colors"
                    >
                      Discord · Nyxx_sound61
                    </a>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {filteredTracks.map((track, idx) => {
                  const isSelected = mixer.trackId === track.id;
                  const isTrackPlaying = isSelected && mixer.isPlaying;
                  const catInfo = MUSIC_CATEGORY_LABELS[track.category];
                  const catName = catInfo[lang] ?? catInfo.en;

                  return (
                    <button
                      key={track.id}
                      type="button"
                      data-testid={`music-track-${track.id}`}
                      onClick={() => onSelectTrack(track.id)}
                      className={`group text-left rounded-xl border transition-all flex items-center gap-3 cursor-pointer ${
                        compactMobile ? 'p-2' : 'p-2.5 sm:p-3'
                      } ${
                        isSelected
                          ? 'bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-[#141a26] border-amber-400/70 shadow-[0_0_20px_rgba(245,158,11,0.14)]'
                          : 'bg-[#121824] hover:bg-[#192233] border-white/10 hover:border-slate-500/50'
                      }`}
                    >
                      {/* Play Icon / Index */}
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                          isTrackPlaying
                            ? 'bg-amber-500 border-amber-300 text-[#0b0d11]'
                            : isSelected
                              ? 'bg-amber-500/25 border-amber-400/50 text-amber-300'
                              : 'bg-[#0b0f17] border-white/10 text-slate-400 group-hover:text-amber-300 group-hover:border-amber-400/40'
                        }`}
                      >
                        {isTrackPlaying ? (
                          <Volume2 className="w-4 h-4 animate-pulse" />
                        ) : (
                          <Play className="w-4 h-4 translate-x-[1px]" />
                        )}
                      </div>

                      {/* Track Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono-num text-slate-500">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <p
                            className={`text-xs sm:text-[13px] font-bold truncate ${
                              isSelected ? 'text-amber-300' : 'text-slate-100'
                            }`}
                          >
                            {track.title}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-[10px] sm:text-[11px] text-slate-400">
                          <span className="truncate">{track.artist}</span>
                          <span className="text-slate-600">•</span>
                          <span className="text-sky-300/90 shrink-0">{catName}</span>
                        </div>
                      </div>

                      {/* BPM & Playing Pill */}
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-[#0a0e16] border border-white/10 text-slate-300">
                          {track.bpm} BPM
                        </span>
                        {isTrackPlaying && (
                          <span className="text-[9px] font-bold text-emerald-300 uppercase tracking-wider">
                            ● LIVE
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
                </div>
              </section>
            )}
          </div>

          {/* Bottom Tablet Now Playing Transport Dock */}
          <div
            className={`border-t border-white/10 bg-[#101624] shrink-0 flex flex-wrap items-center justify-between gap-2 ${
              compactMobile ? 'px-3 py-2' : 'px-4 sm:px-5 py-3'
            }`}
          >
            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
              <button
                type="button"
                data-testid="music-prev-track"
                onClick={() => onPrevTrack?.(activeCategory, searchQuery)}
                title={t(lang, 'musicPrevBtn')}
                aria-label={t(lang, 'musicPrevBtn')}
                className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#171f2e] hover:bg-[#222c42] border border-white/10 text-slate-200 transition-colors cursor-pointer shrink-0"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                type="button"
                data-testid="music-toggle-play"
                onClick={onTogglePlay}
                className={`flex items-center gap-1.5 rounded-xl font-bold transition-all cursor-pointer shrink-0 ${
                  compactMobile ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-sm'
                } ${
                  mixer.isPlaying
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-[#0b0d11] shadow-[0_0_16px_rgba(16,185,129,0.35)]'
                    : 'bg-amber-500 hover:bg-amber-400 text-[#0b0d11]'
                }`}
              >
                {mixer.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{mixer.isPlaying ? t(lang, 'musicPauseBtn') : t(lang, 'musicPlayBtn')}</span>
              </button>

              <button
                type="button"
                data-testid="music-next-track"
                onClick={() => onNextTrack?.(activeCategory, searchQuery)}
                title={t(lang, 'musicNextBtn')}
                aria-label={t(lang, 'musicNextBtn')}
                className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#171f2e] hover:bg-[#222c42] border border-white/10 text-slate-200 transition-colors cursor-pointer shrink-0"
              >
                <SkipForward className="w-4 h-4" />
              </button>

              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-100 truncate">{currentTrack.title}</p>
                <p className="text-[10px] text-slate-400 truncate">
                  {currentTrack.artist}
                  {currentTrack.bpm > 0 ? ` · ${currentTrack.bpm} BPM` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 flex-wrap sm:flex-nowrap">
              <button
                type="button"
                data-testid="music-bgm-toggle"
                onClick={onToggleBackgroundMode}
                title={t(lang, 'musicBackgroundTooltip')}
                className={`flex items-center gap-1 rounded-lg border font-bold transition-colors cursor-pointer ${
                  compactMobile ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs'
                } ${
                  mixer.backgroundMode !== false
                    ? 'bg-sky-600/30 text-sky-200 border-sky-400/60 shadow-[0_0_10px_rgba(56,189,248,0.3)]'
                    : 'bg-[#171f2e] text-slate-400 border-white/10'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{t(lang, 'musicBackgroundMode')}</span>
              </button>

              <button
                type="button"
                data-testid="music-auto-next-toggle"
                onClick={onToggleAutoNext}
                title={t(lang, 'musicAutoNextTooltip')}
                className={`flex items-center gap-1 rounded-lg border font-bold transition-colors cursor-pointer ${
                  compactMobile ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs'
                } ${
                  mixer.autoNextTrack !== false
                    ? 'bg-emerald-600/30 text-emerald-200 border-emerald-400/60 shadow-[0_0_10px_rgba(52,211,153,0.3)]'
                    : 'bg-[#171f2e] text-slate-400 border-white/10'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{t(lang, 'musicAutoNext')}</span>
              </button>

              <button
                type="button"
                data-testid="music-sub-boost-toggle"
                onClick={onToggleSubBoost}
                className={`flex items-center gap-1 rounded-lg border font-bold transition-colors cursor-pointer ${
                  compactMobile ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs'
                } ${
                  mixer.subBoost
                    ? 'bg-rose-600 text-white border-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.4)]'
                    : 'bg-[#171f2e] hover:bg-[#222c42] text-slate-300 border-white/10'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>{t(lang, 'mixerSubBoostBtn')}</span>
              </button>

              <button
                type="button"
                data-testid="music-cam-shake-toggle"
                onClick={onToggleCameraShakeBlur}
                className={`flex items-center gap-1 rounded-lg border font-semibold transition-colors cursor-pointer ${
                  compactMobile ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs'
                } ${
                  cameraShakeBlur
                    ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                    : 'bg-[#171f2e] text-slate-400 border-white/10'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t(lang, 'hudCamShake')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Tablet Home Indicator Bar */}
        <div className="flex items-center justify-center pt-1.5 pb-0.5">
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'musicCloseBtn')}
            className="w-24 h-1 rounded-full bg-slate-500/60 hover:bg-amber-400/80 transition-colors cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};
