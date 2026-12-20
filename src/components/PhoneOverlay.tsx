import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Camera,
  ChevronLeft,
  Download,
  Gauge,
  Globe,
  GripHorizontal,
  Image as ImageIcon,
  MessageCircle,
  Send,
  Settings as SettingsIcon,
  Smartphone,
  SwitchCamera,
  Trash2,
  Users,
  Wifi,
  X,
} from './Icons';
import {
  PHONE_WALLPAPERS,
  computeLiveDecibelReadout,
  resolveDraggedPhoneSide,
  type LiveDecibelReadout,
} from '../game/phoneRules';
import { t } from '../game/i18n';
import type {
  AudioMeterSnapshot,
  ChatMessage,
  ChatScope,
  LanguageCode,
  PhoneAppId,
  PhoneCameraFacing,
  PhonePhotoItem,
  PhoneSettings,
  PhoneSide,
  RemotePlayerState,
  ServerOnlinePlayerEntry,
  SpeakerListenZone,
} from '../game/types';

interface PhoneOverlayProps {
  lang: LanguageCode;
  compactMobile: boolean;
  isOpen: boolean;
  activeApp: PhoneAppId;
  cameraFacing: PhoneCameraFacing;
  phoneSettings: PhoneSettings;
  worldTimeFormatted: string;
  selfId: string;
  roomName: string;
  players: RemotePlayerState[];
  onlineDirectory: ServerOnlinePlayerEntry[];
  roomMessages: ChatMessage[];
  globalMessages: ChatMessage[];
  rigSplDb: number;
  listenGain: number;
  listenZone: SpeakerListenZone;
  hasSpeakers: boolean;
  isPlaying: boolean;
  getAudioMeter: () => AudioMeterSnapshot;
  photos: PhonePhotoItem[];
  onClose: () => void;
  onSelectApp: (app: PhoneAppId) => void;
  onChangeCameraFacing: (facing: PhoneCameraFacing) => void;
  onUpdatePhoneSettings: (next: PhoneSettings) => void;
  onSendChat: (text: string, scope: ChatScope) => void;
  onRenderCameraPreview: (canvas: HTMLCanvasElement, facing: PhoneCameraFacing) => boolean;
  onCapturePhoto: (facing: PhoneCameraFacing) => PhonePhotoItem | null;
  onDeletePhoto: (id: string) => void;
}

const ZERO_METER: AudioMeterSnapshot = {
  sub: 0,
  mid: 0,
  high: 0,
  peak: 0,
  kick: 0,
};

export const PhoneOverlay: React.FC<PhoneOverlayProps> = ({
  lang,
  compactMobile,
  isOpen,
  activeApp,
  cameraFacing,
  phoneSettings,
  worldTimeFormatted,
  selfId,
  roomName,
  players,
  onlineDirectory,
  roomMessages,
  globalMessages,
  rigSplDb,
  listenGain,
  listenZone,
  hasSpeakers,
  isPlaying,
  getAudioMeter,
  photos,
  onClose,
  onSelectApp,
  onChangeCameraFacing,
  onUpdatePhoneSettings,
  onSendChat,
  onRenderCameraPreview,
  onCapturePhoto,
  onDeletePhoto,
}) => {
  const [chatScope, setChatScope] = useState<ChatScope>('global');
  const [chatDraft, setChatDraft] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Hand/pointer horizontal drag to dock Left or Right smoothly
  const [isDragging, setIsDragging] = useState(false);
  const [dragDeltaX, setDragDeltaX] = useState(0);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    side: PhoneSide;
  } | null>(null);

  // Decibel live meter state
  const [dbReadout, setDbReadout] = useState<LiveDecibelReadout>(() =>
    computeLiveDecibelReadout({
      rigSplDb,
      listenGain,
      listenZone,
      meter: ZERO_METER,
      isPlaying,
      hasSpeakers,
    }),
  );
  const [peakHoldDb, setPeakHoldDb] = useState<number>(39.2);

  // Camera viewfinder canvas & shutter flash
  const cameraCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);

  const activeWallpaper = useMemo(
    () => PHONE_WALLPAPERS.find((w) => w.id === phoneSettings.wallpaperId) ?? PHONE_WALLPAPERS[0],
    [phoneSettings.wallpaperId],
  );

  // Live decibel polling when Home (badge) or Decibel app is open
  useEffect(() => {
    if (!isOpen) return;
    const pollMs = activeApp === 'decibel' ? 55 : 260;
    const updateMeter = () => {
      const snap = getAudioMeter();
      const next = computeLiveDecibelReadout({
        rigSplDb,
        listenGain,
        listenZone,
        meter: snap,
        isPlaying,
        hasSpeakers,
      });
      setDbReadout(next);
      setPeakHoldDb((prev) => (next.splDb > prev ? next.splDb : prev));
    };
    updateMeter();
    const timer = window.setInterval(updateMeter, pollMs);
    return () => window.clearInterval(timer);
  }, [isOpen, activeApp, getAudioMeter, rigSplDb, listenGain, listenZone, isPlaying, hasSpeakers]);

  // Live 3D camera viewfinder feed when Camera app is open
  useEffect(() => {
    if (!isOpen || activeApp !== 'camera') return;
    let cancelled = false;
    const renderFrame = () => {
      if (cancelled || !cameraCanvasRef.current) return;
      onRenderCameraPreview(cameraCanvasRef.current, cameraFacing);
    };
    renderFrame();
    const timer = window.setInterval(renderFrame, 75);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isOpen, activeApp, cameraFacing, onRenderCameraPreview]);

  // Keep chat scrolled to newest message
  const displayedMessages = chatScope === 'global' ? globalMessages : roomMessages;
  useEffect(() => {
    if (isOpen && activeApp === 'messages') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [isOpen, activeApp, chatScope, displayedMessages.length]);

  const handleDragPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      side: phoneSettings.side,
    };
    setIsDragging(true);
    setDragDeltaX(0);
  };

  const handleDragPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current || dragStateRef.current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    setDragDeltaX(e.clientX - dragStateRef.current.startX);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current || dragStateRef.current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture already released
    }
    const nextSide = resolveDraggedPhoneSide(
      e.clientX,
      window.innerWidth || 1280,
      dragStateRef.current.side,
    );
    dragStateRef.current = null;
    setIsDragging(false);
    setDragDeltaX(0);
    if (nextSide !== phoneSettings.side) {
      onUpdatePhoneSettings({ ...phoneSettings, side: nextSide });
    }
  };

  const handleToggleSide = () => {
    onUpdatePhoneSettings({
      ...phoneSettings,
      side: phoneSettings.side === 'left' ? 'right' : 'left',
    });
  };

  const handleSendMessageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatDraft.trim();
    if (!clean) return;
    onSendChat(clean, chatScope);
    setChatDraft('');
  };

  const handleTakePhoto = () => {
    const captured = onCapturePhoto(cameraFacing);
    if (captured) {
      setShutterFlash(true);
      window.setTimeout(() => setShutterFlash(false), 180);
    }
  };

  const selectedPhoto = useMemo(
    () => (selectedPhotoId ? photos.find((p) => p.id === selectedPhotoId) ?? null : null),
    [photos, selectedPhotoId],
  );

  const serverOnlineCount = Math.max(players.length, onlineDirectory.length, 1);

  const frameWidth = compactMobile ? 256 : 292;
  const frameHeight = compactMobile ? 496 : 582;

  const sideClass = phoneSettings.side === 'left' ? 'left-2 sm:left-4' : 'right-2 sm:right-4';
  const translateY = isOpen ? '0px' : '118%';
  const dragScale = phoneSettings.scale;

  const decibelTierLabel =
    dbReadout.tier === 'extreme'
      ? t(lang, 'phoneDbTierExtreme')
      : dbReadout.tier === 'loud'
        ? t(lang, 'phoneDbTierLoud')
        : dbReadout.tier === 'moderate'
          ? t(lang, 'phoneDbTierModerate')
          : t(lang, 'phoneDbTierQuiet');

  const decibelTierColor =
    dbReadout.tier === 'extreme'
      ? 'text-rose-400 border-rose-400/50 bg-rose-500/20'
      : dbReadout.tier === 'loud'
        ? 'text-amber-300 border-amber-400/50 bg-amber-500/20'
        : dbReadout.tier === 'moderate'
          ? 'text-sky-300 border-sky-400/50 bg-sky-500/20'
          : 'text-emerald-300 border-emerald-400/50 bg-emerald-500/20';

  const latestPhoto = photos[0] ?? null;

  return (
    <aside
      data-testid="iphone-overlay"
      data-phone-open={isOpen ? '1' : '0'}
      data-phone-side={phoneSettings.side}
      aria-hidden={!isOpen}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      style={{
        width: `${frameWidth}px`,
        height: `${frameHeight}px`,
        maxHeight: 'calc(100dvh - 5.2rem)',
        transform: `translate3d(${dragDeltaX}px, ${translateY}, 0) scale(${isOpen ? dragScale : dragScale * 0.92})`,
        transformOrigin: phoneSettings.side === 'left' ? 'bottom left' : 'bottom right',
      }}
      className={`fixed bottom-3 sm:bottom-5 ${sideClass} z-40 select-none ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      } ${isDragging ? '' : 'transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'}`}
    >
      {/* Realistic iPhone Side Hardware Buttons */}
      <div className="pointer-events-none absolute -left-[3px] top-[96px] w-[3px] h-6 rounded-l bg-[#7f848d]" />
      <div className="pointer-events-none absolute -left-[3px] top-[134px] w-[3px] h-11 rounded-l bg-[#7f848d]" />
      <div className="pointer-events-none absolute -left-[3px] top-[186px] w-[3px] h-11 rounded-l bg-[#7f848d]" />
      <div className="pointer-events-none absolute -right-[3px] top-[148px] w-[3px] h-16 rounded-r bg-[#7f848d]" />

      {/* Natural Titanium Outer Chassis */}
      <div className="relative w-full h-full rounded-[42px] p-[4px] bg-gradient-to-b from-[#9aa0a9] via-[#5c616a] to-[#343840] shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        {/* Glossy Dark Display Bezel */}
        <div className="relative w-full h-full rounded-[38px] bg-[#040507] p-[7px] flex flex-col overflow-hidden">
          {/* OLED Screen Surface */}
          <div className="relative flex-1 rounded-[31px] overflow-hidden flex flex-col bg-[#080b10]">
            {/* Wallpaper Layer */}
            {activeWallpaper.imageUrl ? (
              <img
                src={activeWallpaper.imageUrl}
                alt="iPhone Wallpaper"
                draggable={false}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
            ) : (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: activeWallpaper.gradientCss }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/15 to-black/60 pointer-events-none" />

            {/* Brightness Dimmer Layer (User Configurable in Settings App) */}
            {phoneSettings.brightness < 0.99 && (
              <div
                className="absolute inset-0 bg-black pointer-events-none z-30"
                style={{ opacity: Math.max(0, 1 - phoneSettings.brightness) * 0.72 }}
              />
            )}

            {/* Top iOS Status Bar + Dynamic Island + Hand-Drag Bezel Handle */}
            <div
              data-testid="phone-drag-handle"
              onPointerDown={handleDragPointerDown}
              onPointerMove={handleDragPointerMove}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
              title={t(lang, 'phoneDragHint')}
              className={`relative z-20 px-4 pt-2 pb-1.5 flex items-center justify-between text-white touch-none ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <span className="text-[11px] font-bold font-mono-num tracking-tight">
                {worldTimeFormatted}
              </span>

              {/* Dynamic Island Pill */}
              <div className="flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-black border border-white/10 shadow-inner min-w-[84px]">
                <GripHorizontal className="w-3.5 h-3.5 text-slate-400" />
                <span className="w-2 h-2 rounded-full bg-[#182238] ring-1 ring-sky-400/40" />
              </div>

              <div className="flex items-center gap-1">
                <Wifi className="w-3 h-3 text-white/90" />
                <span className="text-[9px] font-bold font-mono-num bg-white/90 text-black px-1 rounded-[3px] leading-tight">
                  5G
                </span>
                <button
                  type="button"
                  data-testid="phone-swap-side-btn"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={handleToggleSide}
                  title={t(lang, 'phoneSwapSideBtn')}
                  className="p-1 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                >
                  <ArrowLeftRight className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>

            {/* Active App Content */}
            <div className="relative z-10 flex-1 flex flex-col min-h-0 overflow-hidden">
              {/* HOME SCREEN */}
              {activeApp === 'home' && (
                <div className="flex-1 flex flex-col justify-between px-4 pt-3 pb-3">
                  {/* Top Lock/Home Clock + Live dB Mini Widget */}
                  <div className="text-center space-y-1.5 pt-1">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-slate-200/80 font-semibold">
                      SoundSystem OS
                    </p>
                    <p className="font-mono-num text-4xl font-extrabold text-white tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
                      {worldTimeFormatted}
                    </p>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0b1018]/85 border border-white/15 text-[10.5px] font-mono-num text-slate-100">
                      <Gauge className="w-3 h-3 text-amber-400" />
                      <span>{dbReadout.splDb.toFixed(1)} dB SPL</span>
                      <span className="text-slate-500">·</span>
                      <Globe className="w-3 h-3 text-emerald-400" />
                      <span>{serverOnlineCount}</span>
                    </div>
                  </div>

                  {/* Quick Hint Strip */}
                  <div className="mx-auto px-2.5 py-1 rounded-lg bg-[#0b1018]/80 border border-white/10 text-[10px] text-slate-300 text-center">
                    {t(lang, 'phoneDragHint')}
                  </div>

                  {/* App Icon Grid (Message, Settings, Decibel, Camera, Gallery) */}
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-x-3 gap-y-3.5 justify-items-center">
                      {/* Message */}
                      <button
                        type="button"
                        data-testid="phone-app-messages"
                        onClick={() => onSelectApp('messages')}
                        className="group flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <div className="relative w-13 h-13 rounded-[15px] bg-gradient-to-b from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg border border-white/25 group-hover:scale-105 transition-transform">
                          <MessageCircle className="w-6.5 h-6.5 text-white" />
                          {globalMessages.length + roomMessages.length > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 border border-white text-[9px] font-mono-num font-bold text-white flex items-center justify-center">
                              {Math.min(99, globalMessages.length + roomMessages.length)}
                            </span>
                          )}
                        </div>
                        <span className="text-[10.5px] font-medium text-white drop-shadow">
                          {t(lang, 'phoneAppMessage')}
                        </span>
                      </button>

                      {/* Settings */}
                      <button
                        type="button"
                        data-testid="phone-app-settings"
                        onClick={() => onSelectApp('settings')}
                        className="group flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <div className="w-13 h-13 rounded-[15px] bg-gradient-to-b from-slate-500 to-slate-700 flex items-center justify-center shadow-lg border border-white/25 group-hover:scale-105 transition-transform">
                          <SettingsIcon className="w-6.5 h-6.5 text-white" />
                        </div>
                        <span className="text-[10.5px] font-medium text-white drop-shadow">
                          {t(lang, 'phoneAppSettings')}
                        </span>
                      </button>

                      {/* Decibel */}
                      <button
                        type="button"
                        data-testid="phone-app-decibel"
                        onClick={() => onSelectApp('decibel')}
                        className="group flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <div className="w-13 h-13 rounded-[15px] bg-gradient-to-b from-amber-400 to-orange-600 flex items-center justify-center shadow-lg border border-white/25 group-hover:scale-105 transition-transform">
                          <Gauge className="w-6.5 h-6.5 text-white" />
                        </div>
                        <span className="text-[10.5px] font-medium text-white drop-shadow">
                          {t(lang, 'phoneAppDecibel')}
                        </span>
                      </button>

                      {/* Camera */}
                      <button
                        type="button"
                        data-testid="phone-app-camera"
                        onClick={() => onSelectApp('camera')}
                        className="group flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <div className="w-13 h-13 rounded-[15px] bg-gradient-to-b from-sky-400 to-indigo-600 flex items-center justify-center shadow-lg border border-white/25 group-hover:scale-105 transition-transform">
                          <Camera className="w-6.5 h-6.5 text-white" />
                        </div>
                        <span className="text-[10.5px] font-medium text-white drop-shadow">
                          {t(lang, 'phoneAppCamera')}
                        </span>
                      </button>

                      {/* Gallery */}
                      <button
                        type="button"
                        data-testid="phone-app-gallery"
                        onClick={() => onSelectApp('gallery')}
                        className="group flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <div className="relative w-13 h-13 rounded-[15px] bg-gradient-to-b from-rose-400 via-fuchsia-500 to-violet-600 flex items-center justify-center shadow-lg border border-white/25 group-hover:scale-105 transition-transform">
                          <ImageIcon className="w-6.5 h-6.5 text-white" />
                          {photos.length > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0b1018] border border-white/40 text-[9px] font-mono-num font-bold text-white flex items-center justify-center">
                              {photos.length}
                            </span>
                          )}
                        </div>
                        <span className="text-[10.5px] font-medium text-white drop-shadow">
                          {t(lang, 'phoneAppGallery')}
                        </span>
                      </button>

                      {/* Close / Put Down Phone */}
                      <button
                        type="button"
                        data-testid="phone-home-close-btn"
                        onClick={onClose}
                        className="group flex flex-col items-center gap-1 cursor-pointer"
                      >
                        <div className="w-13 h-13 rounded-[15px] bg-gradient-to-b from-zinc-700 to-zinc-900 flex items-center justify-center shadow-lg border border-white/20 group-hover:scale-105 transition-transform">
                          <X className="w-6 h-6 text-rose-300" />
                        </div>
                        <span className="text-[10.5px] font-medium text-white drop-shadow">
                          {t(lang, 'phonePutDownBtn')}
                        </span>
                      </button>
                    </div>

                    {/* Bottom Dock Bar */}
                    <div className="rounded-[22px] bg-[#0b0f17]/88 border border-white/15 px-3 py-2 flex items-center justify-around">
                      <button
                        type="button"
                        onClick={() => onSelectApp('messages')}
                        aria-label={t(lang, 'phoneAppMessage')}
                        className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white cursor-pointer hover:brightness-110"
                      >
                        <MessageCircle className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectApp('decibel')}
                        aria-label={t(lang, 'phoneAppDecibel')}
                        className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center text-white cursor-pointer hover:brightness-110"
                      >
                        <Gauge className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectApp('camera')}
                        aria-label={t(lang, 'phoneAppCamera')}
                        className="w-10 h-10 rounded-xl bg-sky-500 flex items-center justify-center text-white cursor-pointer hover:brightness-110"
                      >
                        <Camera className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectApp('gallery')}
                        aria-label={t(lang, 'phoneAppGallery')}
                        className="w-10 h-10 rounded-xl bg-fuchsia-500 flex items-center justify-center text-white cursor-pointer hover:brightness-110"
                      >
                        <ImageIcon className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* APP 1: MESSAGE (SERVER-WIDE & ROOM FRIENDS CHAT) */}
              {activeApp === 'messages' && (
                <div className="flex-1 flex flex-col bg-[#0b0f17] min-h-0">
                  <div className="px-3 py-2 bg-[#131924] border-b border-white/10 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectApp('home')}
                      className="flex items-center gap-0.5 text-sky-400 hover:text-sky-300 text-xs font-semibold cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>{t(lang, 'phoneBackHome')}</span>
                    </button>
                    <span className="text-xs font-bold text-white truncate">{t(lang, 'phoneAppMessage')}</span>
                    <span className="text-[10px] font-mono-num text-emerald-400 shrink-0">
                      {chatScope === 'global' ? serverOnlineCount : Math.max(1, players.length)}
                    </span>
                  </div>

                  {/* Scope Tabs: All Server vs Current Room */}
                  <div className="grid grid-cols-2 gap-1 p-1.5 bg-[#0e131c] border-b border-white/10">
                    <button
                      type="button"
                      data-testid="phone-msg-scope-global"
                      onClick={() => setChatScope('global')}
                      className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                        chatScope === 'global'
                          ? 'bg-emerald-500 text-[#04140a]'
                          : 'text-slate-300 hover:bg-white/8'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>{t(lang, 'phoneMsgGlobalTab')}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="phone-msg-scope-room"
                      onClick={() => setChatScope('room')}
                      className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                        chatScope === 'room'
                          ? 'bg-sky-500 text-[#04101c]'
                          : 'text-slate-300 hover:bg-white/8'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>{t(lang, 'phoneMsgRoomTab')}</span>
                    </button>
                  </div>

                  {/* Online Players Strip */}
                  <div className="px-2.5 py-1.5 border-b border-white/8 bg-[#101520] flex items-center gap-1.5 overflow-x-auto panel-scroll shrink-0">
                    {(chatScope === 'global' && onlineDirectory.length > 0
                      ? onlineDirectory
                      : players.map((p) => ({
                          id: p.id,
                          name: p.name,
                          color: p.color,
                          roomId: roomName,
                          roomName,
                        }))
                    ).map((entry) => (
                      <span
                        key={entry.id}
                        title={entry.roomName}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1a2232] border border-white/10 text-[10px] text-slate-200 whitespace-nowrap shrink-0"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: entry.color || '#38bdf8' }}
                        />
                        <span>{entry.name}</span>
                      </span>
                    ))}
                  </div>

                  {/* Messages Feed */}
                  <div className="flex-1 overflow-y-auto panel-scroll px-2.5 py-2 space-y-2">
                    {displayedMessages.length === 0 ? (
                      <p className="text-[11px] text-slate-500 text-center py-8">
                        {t(lang, 'phoneMsgEmpty')}
                      </p>
                    ) : (
                      displayedMessages.map((m) => {
                        const isSelf = m.senderId === selfId;
                        return (
                          <div
                            key={m.id}
                            className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
                          >
                            {!isSelf && (
                              <span className="text-[9.5px] text-slate-400 px-1 mb-0.5">
                                {m.senderName}
                                {chatScope === 'global' && m.roomName ? ` · ${m.roomName}` : ''}
                              </span>
                            )}
                            <div
                              className={`max-w-[85%] px-2.5 py-1.5 rounded-2xl text-[11.5px] leading-snug break-words ${
                                isSelf
                                  ? 'bg-sky-500 text-white rounded-br-sm'
                                  : 'bg-[#1c2331] text-slate-100 border border-white/10 rounded-bl-sm'
                              }`}
                            >
                              {m.text}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Compose Bar */}
                  <form
                    onSubmit={handleSendMessageSubmit}
                    className="p-2 border-t border-white/10 bg-[#121722] flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      data-testid="phone-msg-input"
                      value={chatDraft}
                      onChange={(e) => setChatDraft(e.target.value)}
                      maxLength={200}
                      placeholder={
                        chatScope === 'global'
                          ? t(lang, 'phoneMsgPlaceholderGlobal')
                          : t(lang, 'phoneMsgPlaceholderRoom')
                      }
                      className="flex-1 min-w-0 px-3 py-1.5 rounded-full bg-[#090c12] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                    <button
                      type="submit"
                      data-testid="phone-msg-send-btn"
                      aria-label={t(lang, 'mpSendBtn')}
                      className="w-8 h-8 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#04140a] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              )}

              {/* APP 2: SETTINGS (การตั้งค่ามือถือ) */}
              {activeApp === 'settings' && (
                <div className="flex-1 flex flex-col bg-[#0b0f17] min-h-0">
                  <div className="px-3 py-2 bg-[#131924] border-b border-white/10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onSelectApp('home')}
                      className="flex items-center gap-0.5 text-sky-400 hover:text-sky-300 text-xs font-semibold cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>{t(lang, 'phoneBackHome')}</span>
                    </button>
                    <span className="text-xs font-bold text-white">{t(lang, 'phoneAppSettings')}</span>
                    <span className="w-10" />
                  </div>

                  <div className="flex-1 overflow-y-auto panel-scroll p-3 space-y-3 text-xs">
                    {/* Dock Side Left / Right */}
                    <div className="rounded-xl bg-[#141a26] border border-white/10 p-2.5 space-y-2">
                      <p className="text-[11px] font-semibold text-slate-200">{t(lang, 'phoneSetSideLabel')}</p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(['left', 'right'] as const).map((sideOpt) => (
                          <button
                            key={sideOpt}
                            type="button"
                            data-testid={`phone-side-opt-${sideOpt}`}
                            onClick={() => onUpdatePhoneSettings({ ...phoneSettings, side: sideOpt })}
                            className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer border transition-colors ${
                              phoneSettings.side === sideOpt
                                ? 'bg-amber-500 text-[#0b0d11] border-amber-300'
                                : 'bg-[#0b0f17] text-slate-300 border-white/10 hover:border-white/25'
                            }`}
                          >
                            {sideOpt === 'left' ? t(lang, 'phoneSetSideLeft') : t(lang, 'phoneSetSideRight')}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Screen Brightness */}
                    <div className="rounded-xl bg-[#141a26] border border-white/10 p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-200">{t(lang, 'phoneSetBrightness')}</span>
                        <span className="font-mono-num text-amber-300">
                          {Math.round(phoneSettings.brightness * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={45}
                        max={100}
                        value={Math.round(phoneSettings.brightness * 100)}
                        onChange={(e) =>
                          onUpdatePhoneSettings({
                            ...phoneSettings,
                            brightness: Number(e.target.value) / 100,
                          })
                        }
                        className="w-full studio-fader"
                      />
                    </div>

                    {/* Wallpaper Picker */}
                    <div className="rounded-xl bg-[#141a26] border border-white/10 p-2.5 space-y-2">
                      <p className="text-[11px] font-semibold text-slate-200">{t(lang, 'phoneSetWallpaper')}</p>
                      <div className="grid grid-cols-3 gap-2">
                        {PHONE_WALLPAPERS.map((wp) => {
                          const selected = phoneSettings.wallpaperId === wp.id;
                          return (
                            <button
                              key={wp.id}
                              type="button"
                              onClick={() => onUpdatePhoneSettings({ ...phoneSettings, wallpaperId: wp.id })}
                              className={`relative h-16 rounded-lg overflow-hidden border-2 cursor-pointer transition-transform ${
                                selected ? 'border-amber-400 scale-[1.03]' : 'border-white/15 opacity-80 hover:opacity-100'
                              }`}
                            >
                              {wp.imageUrl ? (
                                <img src={wp.imageUrl} alt={wp.labelEn} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full" style={{ background: wp.gradientCss }} />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Toggles */}
                    <div className="rounded-xl bg-[#141a26] border border-white/10 divide-y divide-white/10">
                      <label className="flex items-center justify-between p-2.5 cursor-pointer">
                        <span className="text-[11px] text-slate-200">{t(lang, 'phoneSet3dHand')}</span>
                        <input
                          type="checkbox"
                          checked={phoneSettings.show3dPhoneInHand}
                          onChange={(e) =>
                            onUpdatePhoneSettings({
                              ...phoneSettings,
                              show3dPhoneInHand: e.target.checked,
                            })
                          }
                          className="accent-emerald-500 w-4 h-4 cursor-pointer"
                        />
                      </label>
                      <label className="flex items-center justify-between p-2.5 cursor-pointer">
                        <span className="text-[11px] text-slate-200">{t(lang, 'phoneSetCamGrid')}</span>
                        <input
                          type="checkbox"
                          checked={phoneSettings.cameraGrid}
                          onChange={(e) =>
                            onUpdatePhoneSettings({
                              ...phoneSettings,
                              cameraGrid: e.target.checked,
                            })
                          }
                          className="accent-emerald-500 w-4 h-4 cursor-pointer"
                        />
                      </label>
                      <label className="flex items-center justify-between p-2.5 cursor-pointer">
                        <span className="text-[11px] text-slate-200">{t(lang, 'phoneSetShutterSfx')}</span>
                        <input
                          type="checkbox"
                          checked={phoneSettings.shutterSound}
                          onChange={(e) =>
                            onUpdatePhoneSettings({
                              ...phoneSettings,
                              shutterSound: e.target.checked,
                            })
                          }
                          className="accent-emerald-500 w-4 h-4 cursor-pointer"
                        />
                      </label>
                    </div>

                    {/* Scale */}
                    <div className="rounded-xl bg-[#141a26] border border-white/10 p-2.5 space-y-2">
                      <p className="text-[11px] font-semibold text-slate-200">{t(lang, 'phoneSetScale')}</p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[0.88, 1, 1.1].map((sc) => (
                          <button
                            key={sc}
                            type="button"
                            onClick={() => onUpdatePhoneSettings({ ...phoneSettings, scale: sc })}
                            className={`py-1 rounded-lg text-[11px] font-mono-num font-semibold cursor-pointer border ${
                              Math.abs(phoneSettings.scale - sc) < 0.03
                                ? 'bg-sky-500 text-[#04101c] border-sky-300'
                                : 'bg-[#0b0f17] text-slate-300 border-white/10'
                            }`}
                          >
                            {Math.round(sc * 100)}%
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* APP 3: DECIBEL METER (เดซิเบลลำโพงสด) */}
              {activeApp === 'decibel' && (
                <div className="flex-1 flex flex-col bg-[#090d14] min-h-0">
                  <div className="px-3 py-2 bg-[#131924] border-b border-white/10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onSelectApp('home')}
                      className="flex items-center gap-0.5 text-sky-400 hover:text-sky-300 text-xs font-semibold cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>{t(lang, 'phoneBackHome')}</span>
                    </button>
                    <span className="text-xs font-bold text-white">{t(lang, 'phoneAppDecibel')}</span>
                    <button
                      type="button"
                      onClick={() => setPeakHoldDb(dbReadout.splDb)}
                      className="text-[10px] text-amber-300 hover:text-amber-200 font-semibold cursor-pointer"
                    >
                      {t(lang, 'phoneDbResetPeak')}
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto panel-scroll p-3.5 flex flex-col justify-between gap-3">
                    {/* Main Digital SPL Display */}
                    <div className="rounded-2xl bg-[#111722] border border-white/12 p-4 text-center space-y-2">
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        SPL · dBA METER
                      </p>
                      <p
                        data-testid="phone-decibel-value"
                        className="font-mono-num text-5xl font-extrabold text-white tracking-tight"
                      >
                        {dbReadout.splDb.toFixed(1)}
                      </p>
                      <p className="text-xs font-mono-num text-amber-400 font-semibold">dB SPL</p>
                      <div className="flex items-center justify-center gap-2 pt-1">
                        <span className={`px-2.5 py-0.5 rounded-full border text-[10.5px] font-bold ${decibelTierColor}`}>
                          {decibelTierLabel}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white/8 border border-white/10 text-[10px] font-mono-num text-slate-300">
                          PEAK {peakHoldDb.toFixed(1)} dB
                        </span>
                      </div>
                    </div>

                    {/* Horizontal Bar Meter */}
                    <div className="rounded-xl bg-[#111722] border border-white/10 p-3 space-y-2">
                      <div className="flex justify-between text-[10px] font-mono-num text-slate-400">
                        <span>35 dB</span>
                        <span>90 dB</span>
                        <span>145+ dB</span>
                      </div>
                      <div className="h-3 rounded-full bg-[#070a0f] border border-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-75"
                          style={{
                            width: `${Math.max(4, Math.min(100, ((dbReadout.splDb - 35) / 115) * 100))}%`,
                            background:
                              dbReadout.splDb >= 118
                                ? 'linear-gradient(90deg, #22c55e 0%, #f59e0b 55%, #ef4444 100%)'
                                : dbReadout.splDb >= 92
                                  ? 'linear-gradient(90deg, #22c55e 0%, #f59e0b 100%)'
                                  : '#22c55e',
                          }}
                        />
                      </div>
                      <p className="text-[10.5px] text-slate-300 flex items-center justify-between pt-1">
                        <span>{t(lang, 'phoneDbListenZone')}</span>
                        <span className="font-mono-num text-sky-300 font-semibold">
                          {listenZone.toUpperCase()} ({Math.round(listenGain * 100)}%)
                        </span>
                      </p>
                    </div>

                    {/* Live Sub / Mid / High Band Levels */}
                    <div className="rounded-xl bg-[#111722] border border-white/10 p-3 space-y-2">
                      {[
                        { label: 'SUB', pct: dbReadout.subPct, color: 'bg-rose-500' },
                        { label: 'MID', pct: dbReadout.midPct, color: 'bg-amber-400' },
                        { label: 'HIGH', pct: dbReadout.highPct, color: 'bg-sky-400' },
                      ].map((band) => (
                        <div key={band.label} className="flex items-center gap-2 text-[10.5px] font-mono-num">
                          <span className="w-9 text-slate-300 font-semibold">{band.label}</span>
                          <div className="flex-1 h-2 rounded-full bg-[#070a0f] overflow-hidden">
                            <div
                              className={`h-full ${band.color} transition-all duration-75`}
                              style={{ width: `${Math.max(3, band.pct)}%` }}
                            />
                          </div>
                          <span className="w-8 text-right text-slate-400">{band.pct}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* APP 4: CAMERA (กล้องหน้า/หลัง เห็นตัวละครถือมือถือถ่ายรูป) */}
              {activeApp === 'camera' && (
                <div className="flex-1 flex flex-col bg-black min-h-0 relative">
                  <div className="px-3 py-2 bg-black/85 border-b border-white/10 flex items-center justify-between z-10">
                    <button
                      type="button"
                      onClick={() => onSelectApp('home')}
                      className="flex items-center gap-0.5 text-amber-400 hover:text-amber-300 text-xs font-semibold cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>{t(lang, 'phoneBackHome')}</span>
                    </button>
                    <span className="text-[11px] font-bold text-white px-2 py-0.5 rounded-full bg-white/10">
                      {cameraFacing === 'front' ? t(lang, 'phoneCamFrontLabel') : t(lang, 'phoneCamBackLabel')}
                    </span>
                    <button
                      type="button"
                      data-testid="phone-camera-flip-btn"
                      onClick={() => onChangeCameraFacing(cameraFacing === 'front' ? 'back' : 'front')}
                      title={t(lang, 'phoneCamFlipBtn')}
                      className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                    >
                      <SwitchCamera className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Live 3D Viewfinder Canvas */}
                  <div className="relative flex-1 bg-[#090c11] overflow-hidden flex items-center justify-center">
                    <canvas
                      ref={cameraCanvasRef}
                      data-testid="phone-camera-viewfinder"
                      width={210}
                      height={280}
                      className="w-full h-full object-cover"
                    />

                    {/* Optional Rule of Thirds Grid */}
                    {phoneSettings.cameraGrid && (
                      <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                        {Array.from({ length: 9 }).map((_, idx) => (
                          <div key={idx} className="border border-white/15" />
                        ))}
                      </div>
                    )}

                    {/* White Shutter Flash */}
                    {shutterFlash && (
                      <div className="pointer-events-none absolute inset-0 bg-white/90 z-20" />
                    )}
                  </div>

                  {/* Camera Controls Footer */}
                  <div className="px-4 py-3 bg-black/95 border-t border-white/10 flex items-center justify-between">
                    {/* Thumbnail jump to Gallery */}
                    <button
                      type="button"
                      data-testid="phone-camera-thumb-btn"
                      onClick={() => {
                        if (latestPhoto) setSelectedPhotoId(latestPhoto.id);
                        onSelectApp('gallery');
                      }}
                      className="w-11 h-11 rounded-lg overflow-hidden border border-white/25 bg-[#161b24] flex items-center justify-center cursor-pointer"
                    >
                      {latestPhoto ? (
                        <img
                          src={latestPhoto.dataUrl}
                          alt="Last Capture"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-slate-400" />
                      )}
                    </button>

                    {/* Shutter Button */}
                    <button
                      type="button"
                      data-testid="phone-camera-shutter-btn"
                      onClick={handleTakePhoto}
                      aria-label={t(lang, 'phoneCamCaptureBtn')}
                      className="w-15 h-15 rounded-full p-1 border-[3px] border-white flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                    >
                      <span className="w-full h-full rounded-full bg-white hover:bg-slate-200 block" />
                    </button>

                    {/* Flip Front/Back Camera */}
                    <button
                      type="button"
                      onClick={() => onChangeCameraFacing(cameraFacing === 'front' ? 'back' : 'front')}
                      aria-label={t(lang, 'phoneCamFlipBtn')}
                      className="w-11 h-11 rounded-full bg-[#1a1f28] hover:bg-[#252c39] border border-white/15 text-white flex items-center justify-center cursor-pointer"
                    >
                      <SwitchCamera className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}

              {/* APP 5: GALLERY (ดูภาพถ่ายทั้งหมด) */}
              {activeApp === 'gallery' && (
                <div className="flex-1 flex flex-col bg-[#0b0f17] min-h-0">
                  <div className="px-3 py-2 bg-[#131924] border-b border-white/10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedPhoto) {
                          setSelectedPhotoId(null);
                        } else {
                          onSelectApp('home');
                        }
                      }}
                      className="flex items-center gap-0.5 text-sky-400 hover:text-sky-300 text-xs font-semibold cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>{selectedPhoto ? t(lang, 'phoneBackHome') : t(lang, 'phoneBackHome')}</span>
                    </button>
                    <span className="text-xs font-bold text-white">
                      {t(lang, 'phoneAppGallery')} ({photos.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectApp('camera')}
                      className="text-sky-400 hover:text-sky-300 cursor-pointer"
                      aria-label={t(lang, 'phoneAppCamera')}
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                  </div>

                  {selectedPhoto ? (
                    <div className="flex-1 flex flex-col bg-black min-h-0">
                      <div className="flex-1 relative flex items-center justify-center overflow-hidden p-2">
                        <img
                          src={selectedPhoto.dataUrl}
                          alt="Captured Scene"
                          className="max-w-full max-h-full rounded-lg object-contain"
                        />
                      </div>
                      <div className="px-3 py-2.5 bg-[#121722] border-t border-white/10 flex items-center justify-between text-xs">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-white">
                            {selectedPhoto.facing === 'front'
                              ? t(lang, 'phoneCamFrontLabel')
                              : t(lang, 'phoneCamBackLabel')}
                          </p>
                          <p className="text-[10px] font-mono-num text-slate-400">
                            {new Date(selectedPhoto.takenAt).toLocaleTimeString()}
                            {typeof selectedPhoto.splDb === 'number' ? ` · ${selectedPhoto.splDb} dB` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <a
                            href={selectedPhoto.dataUrl}
                            download={`sound-system-${selectedPhoto.id}.jpg`}
                            className="p-2 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 hover:bg-sky-500/30"
                            aria-label="Download"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              onDeletePhoto(selectedPhoto.id);
                              setSelectedPhotoId(null);
                            }}
                            aria-label="Delete"
                            className="p-2 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-300 hover:bg-rose-500/30 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : photos.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
                      <Smartphone className="w-10 h-10 text-slate-500" />
                      <p className="text-xs text-slate-400 leading-relaxed">{t(lang, 'phoneGalleryEmpty')}</p>
                      <button
                        type="button"
                        onClick={() => onSelectApp('camera')}
                        className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-[#04101c] text-xs font-bold cursor-pointer"
                      >
                        {t(lang, 'phoneAppCamera')}
                      </button>
                    </div>
                  ) : (
                    <div className="flex-1 overflow-y-auto panel-scroll p-2 grid grid-cols-3 gap-1.5 content-start">
                      {photos.map((photo) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => setSelectedPhotoId(photo.id)}
                          className="relative aspect-[3/4] rounded-lg overflow-hidden border border-white/15 bg-[#121722] cursor-pointer hover:border-amber-400"
                        >
                          <img
                            src={photo.dataUrl}
                            alt="Thumbnail"
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/75 text-[8px] font-mono-num text-white">
                            {photo.facing === 'front' ? 'SELFIE' : 'REAR'}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom iOS Home Indicator Bar */}
            <div className="relative z-20 pt-1.5 pb-2 flex items-center justify-center bg-gradient-to-t from-black/75 to-transparent">
              <button
                type="button"
                data-testid="phone-home-bar"
                onClick={() => {
                  setSelectedPhotoId(null);
                  if (activeApp === 'home') {
                    onClose();
                  } else {
                    onSelectApp('home');
                  }
                }}
                aria-label={t(lang, 'phoneBackHome')}
                className="w-28 h-1.5 rounded-full bg-white/80 hover:bg-white cursor-pointer transition-colors"
              />
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
