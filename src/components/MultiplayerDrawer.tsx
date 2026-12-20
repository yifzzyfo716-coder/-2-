import React, { useEffect, useState } from 'react';
import {
  X,
  Mic,
  MicOff,
  Send,
  Users,
  Radio,
  Server,
  PlusCircle,
  Lock,
  Unlock,
  RefreshCw,
  Volume2,
  Globe,
} from './Icons';
import {
  RANK_ICON_PATHS,
  resolvePlayerRankBadges,
} from '../game/catalog';
import { t, pickLangText } from '../game/i18n';
import type {
  ChatMessage,
  CreateServerPayload,
  CustomServerSummary,
  LanguageCode,
  PlacedSpeaker,
  RemotePlayerState,
  RemoteRigAudioState,
} from '../game/types';

type DrawerTab = 'room' | 'create' | 'browse';

interface MultiplayerDrawerProps {
  lang?: LanguageCode;
  playerName?: string;
  rainbowNameplate?: boolean;
  vipGoldenAura?: boolean;
  onRenamePlayer?: (name: string) => void;
  compactMobile?: boolean;
  open: boolean;
  onClose: () => void;
  status: 'connecting' | 'connected' | 'reconnecting';
  roomName: string;
  currentServerInfo?: CustomServerSummary | null;
  selfId: string;
  selfClientId?: string;
  players: RemotePlayerState[];
  speakers: PlacedSpeaker[];
  remoteMixers: RemoteRigAudioState[];
  servers: CustomServerSummary[];
  joinError: string | null;
  messages: ChatMessage[];
  micActive: boolean;
  voiceError: string | null;
  onToggleMic: () => void;
  onSendChat: (text: string) => void;
  onRefreshServers: () => void;
  onCreateServer: (payload: CreateServerPayload) => Promise<{ ok: boolean; error?: string }>;
  onJoinServer: (opts: {
    roomId: string;
    password?: string;
    hostIp?: string;
    port?: number;
    playerName?: string;
  }) => void;
  onClearJoinError: () => void;
}

export const MultiplayerDrawer: React.FC<MultiplayerDrawerProps> = ({
  lang = 'th',
  playerName = 'ช่างเครื่องเสียง',
  rainbowNameplate = false,
  vipGoldenAura = false,
  onRenamePlayer,
  compactMobile = false,
  open,
  onClose,
  status,
  roomName,
  currentServerInfo,
  selfId,
  selfClientId,
  players,
  speakers,
  remoteMixers,
  servers,
  joinError,
  messages,
  micActive,
  voiceError,
  onToggleMic,
  onSendChat,
  onRefreshServers,
  onCreateServer,
  onJoinServer,
  onClearJoinError,
}) => {
  const [tab, setTab] = useState<DrawerTab>('room');
  const [draft, setDraft] = useState('');
  const [nameDraft, setNameDraft] = useState(playerName);

  useEffect(() => {
    setNameDraft(playerName);
  }, [playerName]);

  // Create Server form state
  const [srvName, setSrvName] = useState('');
  const [srvIp, setSrvIp] = useState('0.0.0.0');
  const [srvPort, setSrvPort] = useState('3000');
  const [srvPassword, setSrvPassword] = useState('');
  const [srvMaxPlayers, setSrvMaxPlayers] = useState('16');
  const [srvDesc, setSrvDesc] = useState('');
  const [hostNickname, setHostNickname] = useState('');
  const [createErr, setCreateErr] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Browse / Join Password & Direct Connect state
  const [selectedJoinId, setSelectedJoinId] = useState<string | null>(null);
  const [joinPasswordInput, setJoinPasswordInput] = useState('');
  const [directIp, setDirectIp] = useState('127.0.0.1');
  const [directPort, setDirectPort] = useState('3000');
  const [directRoomId, setDirectRoomId] = useState('wat-khok-nao-1');
  const [directPassword, setDirectPassword] = useState('');

  useEffect(() => {
    if (open && (tab === 'browse' || tab === 'create')) {
      onRefreshServers();
    }
  }, [open, tab, onRefreshServers]);

  if (!open) return null;

  const mixerByPlayer = new Map<string, RemoteRigAudioState>(
    remoteMixers.map((r) => [r.playerId, r]),
  );

  const countSpeakersOwnedBy = (playerId: string) =>
    speakers.filter(
      (s) =>
        s.ownerId === playerId ||
        (playerId === selfId && (s.ownerId === 'local' || Boolean(selfClientId && s.clientId === selfClientId))),
    ).length;

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setDraft('');
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateErr(null);
    onClearJoinError();
    setCreating(true);
    const res = await onCreateServer({
      serverName: srvName,
      hostIp: srvIp,
      port: Number(srvPort) || 3000,
      password: srvPassword,
      maxPlayers: Number(srvMaxPlayers) || 16,
      description: srvDesc,
      ownerName: hostNickname.trim() || undefined,
    });
    setCreating(false);
    if (!res.ok) {
      setCreateErr(
        res.error ||
          pickLangText(lang, {
            th: 'สร้าง Server ไม่สำเร็จ',
            en: 'Failed to create server',
            my: 'ဆာဗာဖန်တီးမှု မအောင်မြင်ပါ',
            id: 'Gagal membuat server',
            km: 'បង្កើតម៉ាស៊ីនមេមិនបានជោគជ័យ',
          }),
      );
      return;
    }
    setTab('room');
    setSrvName('');
    setSrvDesc('');
  };

  const handleDirectConnect = (e: React.FormEvent) => {
    e.preventDefault();
    onClearJoinError();
    onJoinServer({
      roomId: directRoomId.trim() || 'wat-khok-nao-1',
      password: directPassword,
      hostIp: directIp.trim() || '127.0.0.1',
      port: Number(directPort) || 3000,
      playerName: hostNickname.trim() || undefined,
    });
  };

  const activeTitle = currentServerInfo?.serverName || roomName;

  return (
    <aside
      data-testid="multiplayer-drawer"
      aria-label={t(lang, 'mpTitle')}
      className={`fixed right-2 z-30 max-w-[90vw] pointer-events-auto flex flex-col rounded-lg bg-[#0d1016]/96 border border-white/15 shadow-2xl overflow-hidden ${
        compactMobile ? 'top-11 bottom-24 w-[274px]' : 'right-3 top-16 bottom-3 w-[328px]'
      }`}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between bg-[#151922] border-b border-white/10 ${
          compactMobile ? 'px-3 py-2' : 'px-3.5 py-2.5'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Radio className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-xs font-bold text-white truncate" title={t(lang, 'mpTitle')}>
              {activeTitle}
            </h2>
            <p className="text-[10px] text-slate-400 truncate font-mono-num">
              {status === 'connected'
                ? `${currentServerInfo ? `${currentServerInfo.hostIp}:${currentServerInfo.port}` : roomName} · ${players.length}/${currentServerInfo?.maxPlayers ?? 24}`
                : t(lang, 'mpStatusConnecting')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t(lang, 'musicCloseBtn')}
          className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Segmented Tabs */}
      <div className="grid grid-cols-3 bg-[#10141c] border-b border-white/10 p-1 gap-1">
        <button
          type="button"
          data-testid="mp-tab-room"
          onClick={() => setTab('room')}
          className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
            tab === 'room'
              ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users className="w-3.5 h-3.5 shrink-0" />
          <span>{t(lang, 'mpTabPlayers')} & {t(lang, 'mpTabChat')}</span>
        </button>
        <button
          type="button"
          data-testid="mp-tab-create"
          onClick={() => setTab('create')}
          className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
            tab === 'create'
              ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <PlusCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{pickLangText(lang, { th: 'สร้าง Server', en: 'Host Server', my: 'ဆာဗာဖွင့်မည်', id: 'Buat Server', km: 'បង្កើតម៉ាស៊ីនមេ' })}</span>
        </button>
        <button
          type="button"
          data-testid="mp-tab-browse"
          onClick={() => setTab('browse')}
          className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
            tab === 'browse'
              ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Server className="w-3.5 h-3.5 shrink-0" />
          <span>{t(lang, 'mpTabServers')}</span>
        </button>
      </div>

      {/* Error banner if join failed (e.g. wrong password / full) */}
      {joinError && (
        <div
          data-testid="mp-join-error"
          className="mx-2.5 mt-2 rounded bg-rose-500/15 border border-rose-400/50 px-2.5 py-1.5 text-[11px] text-rose-200 flex items-center justify-between gap-2"
        >
          <span>{joinError}</span>
          <button
            type="button"
            onClick={onClearJoinError}
            className="text-rose-300 hover:text-white text-[10px] underline shrink-0 cursor-pointer"
          >
            {pickLangText(lang, { th: 'ปิด', en: 'Close', my: 'ပိတ်', id: 'Tutup', km: 'បិទ' })}
          </button>
        </div>
      )}

      {/* TAB 1: Active Room, Players (with synced Speakers & EQ), Voice & Chat */}
      {tab === 'room' && (
        <>
          <div className="p-2.5 border-b border-white/10 bg-[#121620] space-y-2">
            {/* Local Player Name & Overhead Rank Editor */}
            {onRenamePlayer && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = nameDraft.trim();
                  if (clean) onRenamePlayer(clean);
                }}
                className="space-y-1 bg-[#0a0d13] border border-white/10 rounded p-2"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-semibold text-slate-300 truncate">
                    {t(lang, 'mpMyNameLabel')}
                  </span>
                  <div className="flex items-center gap-1 shrink-0" data-testid="mp-self-rank-badges">
                    {resolvePlayerRankBadges(playerName).badges.map((b) => (
                      <img
                        key={b}
                        src={RANK_ICON_PATHS[b]}
                        alt={b}
                        className={`w-3.5 h-3.5 object-contain bg-transparent drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
                          b === 'crown' ? '' : 'brightness-0 invert'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    data-testid="mp-rename-input"
                    value={nameDraft}
                    maxLength={24}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder={t(lang, 'playerNamePlaceholder')}
                    className="flex-1 min-w-0 px-2 py-1 rounded bg-[#141923] border border-white/15 text-[11px] text-white focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    data-testid="mp-rename-submit"
                    className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-[#0b0d11] text-[10px] font-bold cursor-pointer shrink-0"
                  >
                    {t(lang, 'mpNameUpdateBtn')}
                  </button>
                </div>
              </form>
            )}

            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono-num bg-[#0a0d13] border border-white/10 rounded px-2 py-1">
              <span className="truncate">ID: <strong className="text-slate-200">{roomName}</strong></span>
              <span className="flex items-center gap-1 shrink-0">
                {currentServerInfo?.hasPassword ? (
                  <Lock className="w-3 h-3 text-amber-400" />
                ) : (
                  <Unlock className="w-3 h-3 text-emerald-400" />
                )}
                <span>
                  {currentServerInfo?.hasPassword
                    ? pickLangText(lang, { th: 'มีรหัส', en: 'Locked', my: 'စကားဝှက်ရှိ', id: 'Terkunci', km: 'មានពាក្យសម្ងាត់' })
                    : pickLangText(lang, { th: 'สาธารณะ', en: 'Public', my: 'အများသုံး', id: 'Publik', km: 'សាធារណៈ' })}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleMic}
              className={`w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded text-xs font-bold transition-colors cursor-pointer ${
                micActive
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-[#0b0d11]'
                  : 'bg-[#1c2230] hover:bg-[#252d3e] text-slate-100 border border-white/15'
              }`}
            >
              {micActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
              <span>
                {micActive
                  ? pickLangText(lang, { th: 'กำลังพูด (กดเพื่อปิดไมค์)', en: 'Mic ON (Click to Mute)', my: 'မိုက်ဖွင့်ထား (နှိပ်၍ပိတ်)', id: 'Mik AKTIF (Klik untuk Bisu)', km: 'មីក្រូហ្វូនបើក (ចុចដើម្បីបិទ)' })
                  : pickLangText(lang, { th: 'เปิดไมโครโฟนแชทเสียง (WebRTC)', en: 'Enable Voice Chat (WebRTC)', my: 'အသံမိုက်ဖွင့်မည် (WebRTC)', id: 'Aktifkan Obrolan Suara (WebRTC)', km: 'បើកការជជែកជាសំឡេង (WebRTC)' })}
              </span>
            </button>
            <p className="text-[10px] leading-snug text-slate-400">
              {micActive
                ? pickLangText(lang, {
                    th: 'ขณะเปิดไมค์ มือถือบางรุ่นอาจสลับเป็นระดับเสียงสนทนาชั่วคราว — กดปิดไมค์เพื่อคืนเสียงสื่อทันที',
                    en: 'Phone OS may route volume to Call mode while mic is live; mute mic to restore Media volume.',
                    my: 'မိုက်ဖွင့်ထားစဉ် ဖုန်းအချို့သည် Call အသံသို့ပြောင်းနိုင်သည် — မိုက်ပိတ်ပါက ပြန်ကောင်းမည်',
                    id: 'Sebagian ponsel mengalihkan volume ke mode Panggilan saat mik aktif — matikan mik untuk memulihkan volume media.',
                    km: 'ទូរស័ព្ទខ្លះអាចប្តូរសំឡេងទៅជាការហៅទូរស័ព្ទពេលបើកមីក្រូហ្វូន — បិទមីក្រូហ្វូនដើម្បីស្តារសំឡេងមេឌៀ។',
                  })
                : pickLangText(lang, {
                    th: 'ใช้โหมดไมค์ไม่ตัดเสียงเพลง และคืนระดับเสียงสื่ออัตโนมัติทันทีเมื่อปิดไมค์',
                    en: 'Uses non-call media mic mode and fully releases the mic when muted.',
                    my: 'သီချင်းအသံမဖြတ်ဘဲ မိုက်သုံးနိုင်ပြီး ပိတ်လျှင် အလိုအလျောက်ပြန်ကောင်းမည်',
                    id: 'Menggunakan mode mik media tanpa memotong musik dan otomatis memulihkan suara saat dibisukan.',
                    km: 'ប្រើមុខងារមីក្រូហ្វូនមិនកាត់ភ្លេង ហើយស្តារសំឡេងមេឌៀវិញដោយស្វ័យប្រវត្តិពេលបិទ។',
                  })}
            </p>
            {voiceError && <p className="text-[11px] text-rose-400">{voiceError}</p>}
          </div>

          {/* Active Players & Overhead Rank Badges + Remote Rig EQ Readouts */}
          <div className="px-3 py-2 border-b border-white/10 max-h-40 overflow-y-auto panel-scroll">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 mb-1.5">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>{t(lang, 'mpOnlinePlayersHeader')} ({players.length})</span>
              </span>
              <span className="text-[10px] text-amber-300/80">Rig + EQ</span>
            </div>
            <div className="space-y-1.5">
              {players.map((p) => {
                const spCount = countSpeakersOwnedBy(p.id);
                const rig = mixerByPlayer.get(p.id);
                const isSelf = p.id === selfId;
                const { isCreator, badges: baseBadges } = resolvePlayerRankBadges(p.name);
                const hasRainbow = Boolean(isSelf ? rainbowNameplate : p.rainbowNameplate);
                const hasVipCrown = Boolean(isSelf ? vipGoldenAura : p.vipAura);
                const badges = hasVipCrown && !baseBadges.includes('crown') ? (['crown', ...baseBadges] as const) : baseBadges;
                return (
                  <div
                    key={p.id}
                    data-testid={`mp-player-row-${p.id}`}
                    className={`rounded border px-2 py-1.5 text-xs space-y-0.5 ${
                      isCreator ? 'bg-amber-950/25 border-amber-400/35' : 'bg-[#131823] border-white/8'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-slate-100 font-medium flex items-center gap-1.5 min-w-0">
                        <span
                          className="inline-block w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: p.color }}
                        />
                        <span className="inline-flex items-center gap-0.5 shrink-0" data-testid={`mp-player-badges-${p.id}`}>
                          {badges.map((b) => (
                            <img
                              key={b}
                              src={RANK_ICON_PATHS[b]}
                              alt={b}
                              className={`w-3.5 h-3.5 object-contain bg-transparent drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
                                b === 'crown' ? '' : 'brightness-0 invert'
                              }`}
                            />
                          ))}
                        </span>
                        <span
                          className={`truncate ${
                            hasRainbow
                              ? 'font-extrabold bg-gradient-to-r from-rose-400 via-amber-300 via-emerald-300 to-sky-400 bg-clip-text text-transparent'
                              : isCreator
                                ? 'text-amber-300 font-bold'
                                : ''
                          }`}
                        >
                          {p.name} {isSelf ? pickLangText(lang, { th: '(คุณ)', en: '(You)', my: '(သင်)', id: '(Anda)', km: '(អ្នក)' }) : ''}
                        </span>
                      </span>
                      <span className="text-[10px] font-mono-num text-slate-400 shrink-0">
                        {spCount} {t(lang, 'hudSpeakersUnit')}
                        {p.speaking && <span className="ml-1.5 text-emerald-400 font-semibold">MIC</span>}
                      </span>
                    </div>
                    {!isSelf && rig?.mixer.isPlaying && (
                      <div
                        data-testid={`remote-eq-${p.id}`}
                        className="flex items-center gap-1.5 text-[10px] font-mono-num text-amber-300/95 bg-amber-500/10 border border-amber-400/25 rounded px-1.5 py-0.5"
                      >
                        <Volume2 className="w-3 h-3 shrink-0 text-amber-400" />
                        <span className="truncate">
                          B {rig.mixer.bassGain >= 0 ? '+' : ''}
                          {rig.mixer.bassGain.toFixed(0)} · M {rig.mixer.midGain >= 0 ? '+' : ''}
                          {rig.mixer.midGain.toFixed(0)} · H {rig.mixer.trebleGain >= 0 ? '+' : ''}
                          {rig.mixer.trebleGain.toFixed(0)} dB
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Text Chat Feed */}
          <div className="flex-1 overflow-y-auto panel-scroll p-3 space-y-2">
            {messages.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-5">
                {t(lang, 'mpNoChat')}
              </p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="text-xs leading-relaxed">
                  <span className="font-semibold text-amber-400">{m.senderName}: </span>
                  <span className="text-slate-200 break-words">{m.text}</span>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSubmitChat} className="p-2.5 border-t border-white/10 bg-[#121620] flex gap-1.5">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t(lang, 'mpChatPlaceholder')}
              aria-label={t(lang, 'mpTabChat')}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded bg-[#0a0d12] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              aria-label={t(lang, 'mpSendBtn')}
              className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-[#0b0d11] cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </>
      )}

      {/* TAB 2: Create Own Custom Server */}
      {tab === 'create' && (
        <form
          data-testid="create-server-form"
          onSubmit={handleCreateSubmit}
          className="flex-1 overflow-y-auto panel-scroll p-3 space-y-2.5 text-xs"
        >
          <p className="text-[11px] text-slate-400 leading-relaxed">
            {t(lang, 'mpCreateServerBtn')}
          </p>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">{t(lang, 'mpServerNamePlaceholder')} *</label>
            <input
              type="text"
              required
              data-testid="create-server-name"
              value={srvName}
              onChange={(e) => setSrvName(e.target.value)}
              placeholder={t(lang, 'mpServerNamePlaceholder')}
              maxLength={40}
              className="w-full px-2.5 py-1.5 rounded bg-[#0a0d12] border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">{t(lang, 'mpServerIpPlaceholder')}</label>
              <input
                type="text"
                data-testid="create-server-ip"
                value={srvIp}
                onChange={(e) => setSrvIp(e.target.value)}
                placeholder="0.0.0.0"
                className="w-full px-2.5 py-1.5 rounded bg-[#0a0d12] border border-white/15 text-white font-mono-num focus:outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">{t(lang, 'mpServerPortPlaceholder')}</label>
              <input
                type="number"
                data-testid="create-server-port"
                min={1024}
                max={65535}
                value={srvPort}
                onChange={(e) => setSrvPort(e.target.value)}
                className="w-full px-2 py-1.5 rounded bg-[#0a0d12] border border-white/15 text-white font-mono-num focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">{t(lang, 'mpServerPassPlaceholder')}</label>
              <input
                type="password"
                data-testid="create-server-password"
                value={srvPassword}
                onChange={(e) => setSrvPassword(e.target.value)}
                placeholder={t(lang, 'mpServerPassPlaceholder')}
                maxLength={32}
                className="w-full px-2.5 py-1.5 rounded bg-[#0a0d12] border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">{t(lang, 'mpServerMaxPlaceholder')}</label>
              <input
                type="number"
                data-testid="create-server-max"
                min={2}
                max={32}
                value={srvMaxPlayers}
                onChange={(e) => setSrvMaxPlayers(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-[#0a0d12] border border-white/15 text-white font-mono-num focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">{t(lang, 'playerNameLabel')}</label>
            <input
              type="text"
              value={hostNickname}
              onChange={(e) => setHostNickname(e.target.value)}
              placeholder={playerName}
              maxLength={24}
              className="w-full px-2.5 py-1.5 rounded bg-[#0a0d12] border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">{t(lang, 'mpServerDescPlaceholder')}</label>
            <input
              type="text"
              data-testid="create-server-desc"
              value={srvDesc}
              onChange={(e) => setSrvDesc(e.target.value)}
              placeholder={t(lang, 'mpServerDescPlaceholder')}
              maxLength={80}
              className="w-full px-2.5 py-1.5 rounded bg-[#0a0d12] border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          {createErr && (
            <p className="text-[11px] text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded px-2 py-1">
              {createErr}
            </p>
          )}

          <button
            type="submit"
            disabled={creating}
            data-testid="submit-create-server-btn"
            className="w-full py-2 px-3 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-[#0b0d11] font-bold cursor-pointer whitespace-nowrap"
          >
            {creating ? t(lang, 'mpStatusConnecting') : t(lang, 'mpCreateAndJoinBtn')}
          </button>
        </form>
      )}

      {/* TAB 3: Browse Active Servers */}
      {tab === 'browse' && (
        <div className="flex-1 overflow-y-auto panel-scroll p-3 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t(lang, 'mpTabServers')} ({servers.length})</span>
            </span>
            <button
              type="button"
              onClick={onRefreshServers}
              className="flex items-center gap-1 px-2 py-1 rounded bg-white/8 hover:bg-white/15 text-[11px] text-slate-200 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{pickLangText(lang, { th: 'รีเฟรช', en: 'Refresh', my: 'ပြန်စစ်', id: 'Segarkan', km: 'ផ្ទុកឡើងវិញ' })}</span>
            </button>
          </div>

          <div className="space-y-2" data-testid="server-list">
            {servers.map((srv) => {
              const isCurrent = srv.id === roomName;
              const promptPassword = selectedJoinId === srv.id;
              return (
                <div
                  key={srv.id}
                  data-testid={`server-card-${srv.id}`}
                  className={`rounded-md border p-2.5 space-y-1.5 ${
                    isCurrent
                      ? 'bg-sky-500/12 border-sky-400/50'
                      : 'bg-[#121620] border-white/12'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate flex items-center gap-1.5">
                        {srv.hasPassword ? (
                          <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                        ) : (
                          <Unlock className="w-3 h-3 text-emerald-400 shrink-0" />
                        )}
                        <span className="truncate">{srv.serverName}</span>
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono-num">
                        {srv.hostIp}:{srv.port} · ID: {srv.id}
                      </p>
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-white/8 text-[10px] font-mono-num text-emerald-300 shrink-0">
                      {srv.playerCount}/{srv.maxPlayers}
                    </span>
                  </div>
                  {srv.description && (
                    <p className="text-[11px] text-slate-300 truncate">{srv.description}</p>
                  )}

                  {!isCurrent && !promptPassword && (
                    <button
                      type="button"
                      data-testid={`join-server-btn-${srv.id}`}
                      onClick={() => {
                        onClearJoinError();
                        if (srv.hasPassword) {
                          setSelectedJoinId(srv.id);
                          setJoinPasswordInput('');
                        } else {
                          onJoinServer({
                            roomId: srv.id,
                            hostIp: srv.hostIp,
                            port: srv.port,
                          });
                          setTab('room');
                        }
                      }}
                      className="w-full py-1.5 rounded bg-emerald-600/90 hover:bg-emerald-500 text-white font-semibold text-[11px] cursor-pointer"
                    >
                      {t(lang, 'mpJoinBtn')}
                    </button>
                  )}

                  {!isCurrent && promptPassword && (
                    <div className="flex gap-1.5 pt-1">
                      <input
                        type="password"
                        value={joinPasswordInput}
                        onChange={(e) => setJoinPasswordInput(e.target.value)}
                        placeholder={t(lang, 'mpPasswordPrompt')}
                        className="flex-1 min-w-0 px-2 py-1 rounded bg-[#0a0d12] border border-amber-400/50 text-[11px] text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onClearJoinError();
                          onJoinServer({
                            roomId: srv.id,
                            password: joinPasswordInput,
                            hostIp: srv.hostIp,
                            port: srv.port,
                          });
                        }}
                        className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-[#0b0d11] font-bold text-[11px] cursor-pointer whitespace-nowrap"
                      >
                        {t(lang, 'mpJoinBtn')}
                      </button>
                    </div>
                  )}

                  {isCurrent && (
                    <p className="text-[10px] font-semibold text-sky-300">{t(lang, 'mpJoinedBadge')}</p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Direct IP : Port + Room ID + Password Form */}
          <form
            onSubmit={handleDirectConnect}
            className="rounded-md bg-[#121620] border border-white/12 p-2.5 space-y-2"
          >
            <p className="text-[11px] font-bold text-amber-300">
              {pickLangText(lang, {
                th: 'เชื่อมต่อโดยตรง (Direct IP : Port)',
                en: 'Direct Connect (IP : Port)',
                my: 'တိုက်ရိုက်ချိတ်ဆက်မည် (Direct IP : Port)',
                id: 'Koneksi Langsung (IP : Port)',
                km: 'ភ្ជាប់ដោយផ្ទាល់ (Direct IP : Port)',
              })}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <input
                type="text"
                value={directIp}
                onChange={(e) => setDirectIp(e.target.value)}
                placeholder="IP / Host"
                aria-label="Direct IP"
                className="col-span-2 px-2 py-1 rounded bg-[#0a0d12] border border-white/15 text-[11px] text-white font-mono-num"
              />
              <input
                type="number"
                value={directPort}
                onChange={(e) => setDirectPort(e.target.value)}
                placeholder="Port"
                aria-label="Direct Port"
                className="px-2 py-1 rounded bg-[#0a0d12] border border-white/15 text-[11px] text-white font-mono-num"
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                value={directRoomId}
                onChange={(e) => setDirectRoomId(e.target.value)}
                placeholder={pickLangText(lang, { th: 'ID ห้อง / Server', en: 'Room / Server ID', my: 'အခန်း ID / Server', id: 'ID Ruang / Server', km: 'លេខសម្គាល់បន្ទប់ / Server' })}
                aria-label="Direct Room ID"
                className="px-2 py-1 rounded bg-[#0a0d12] border border-white/15 text-[11px] text-white"
              />
              <input
                type="password"
                value={directPassword}
                onChange={(e) => setDirectPassword(e.target.value)}
                placeholder={pickLangText(lang, { th: 'รหัสผ่าน (ถ้ามี)', en: 'Password (if any)', my: 'စကားဝှက် (ရှိလျှင်)', id: 'Kata Sandi (jika ada)', km: 'ពាក្យសម្ងាត់ (បើមាន)' })}
                aria-label="Direct Password"
                className="px-2 py-1 rounded bg-[#0a0d12] border border-white/15 text-[11px] text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full py-1.5 rounded bg-sky-600/90 hover:bg-sky-500 text-white font-semibold text-[11px] cursor-pointer"
            >
              {pickLangText(lang, {
                th: 'เชื่อมต่อ Direct IP:Port',
                en: 'Connect Direct IP:Port',
                my: 'Direct IP:Port ချိတ်ဆက်မည်',
                id: 'Hubungkan Direct IP:Port',
                km: 'ភ្ជាប់ Direct IP:Port',
              })}
            </button>
          </form>
        </div>
      )}
    </aside>
  );
};
