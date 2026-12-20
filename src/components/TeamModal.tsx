import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Ban,
  Check,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  Globe,
  Lock,
  LogOut,
  PlusCircle,
  QrCode,
  RefreshCw,
  Search,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  UserX,
  Users,
  X,
} from './Icons';
import { pickLangText } from '../game/i18n';
import {
  TEAM_CREATION_FEE,
  TEAM_MAX_CAPACITY,
  TEAM_MIN_CAPACITY,
  TEAM_TIMEOUT_PRESETS_SEC,
  canModerateTarget,
  clampTeamCapacity,
  formatRemainingDurationLabel,
  formatTeamJoinUrl,
  isMemberChatBlocked,
  isSquareAspectRatio,
  parseTeamIdFromInput,
  sanitizeDiscordInviteUrl,
  validateTeamCreateInput,
  validateTeamLogoDataUrl,
  validateTeamLogoDimensions,
  validateTeamLogoFileSize,
} from '../game/teamRules';
import type {
  CreateTeamPayload,
  LanguageCode,
  SoundTeamDetail,
  SoundTeamSummary,
  TeamChatMessage,
  TeamMemberRole,
  TeamModerationAction,
  TeamVisibility,
} from '../game/types';

type TeamTab = 'directory' | 'create' | 'detail';
type VisibilityFilter = 'all' | TeamVisibility;

interface PendingNonSquareLogo {
  fileName: string;
  width: number;
  height: number;
  objectUrl: string;
  imgElement: HTMLImageElement;
}

interface TeamModalProps {
  lang: LanguageCode;
  open: boolean;
  compactMobile?: boolean;
  onClose: () => void;
  money: number;
  playerName: string;
  selfClientId: string;
  teams: SoundTeamSummary[];
  activeTeamId: string | null;
  detailRefreshNonce: number;
  latestChatEvent?: { teamId: string; message: TeamChatMessage; seq: number } | null;
  initialTeamId?: string | null;
  onConsumeInitialTeamId?: () => void;
  onSetActiveTeamId: (teamId: string | null) => void;
  onDeductMoney: (amount: number) => void;
  onNotice: (message: string) => void;
  onFetchTeams: () => Promise<SoundTeamSummary[]>;
  onFetchTeamDetail: (
    teamId: string,
  ) => Promise<{ ok: boolean; team?: SoundTeamDetail; isBanned?: boolean; error?: string }>;
  onCreateTeam: (
    payload: Omit<CreateTeamPayload, 'ownerClientId' | 'ownerName'> & { ownerName?: string },
  ) => Promise<{ ok: boolean; team?: SoundTeamDetail; teams?: SoundTeamSummary[]; error?: string }>;
  onJoinTeam: (
    teamId: string,
    password?: string,
  ) => Promise<{ ok: boolean; team?: SoundTeamDetail; teams?: SoundTeamSummary[]; error?: string }>;
  onLeaveTeam: (
    teamId: string,
  ) => Promise<{ ok: boolean; disbanded?: boolean; error?: string }>;
  onModerateMember: (
    teamId: string,
    targetClientId: string,
    action: TeamModerationAction,
    durationSec?: number,
  ) => Promise<{ ok: boolean; team?: SoundTeamDetail; error?: string }>;
  onSendTeamChat: (
    teamId: string,
    text: string,
  ) => Promise<{ ok: boolean; message?: TeamChatMessage; team?: SoundTeamDetail; error?: string }>;
  onDisbandTeam: (teamId: string) => Promise<{ ok: boolean; error?: string }>;
}

function renderImageToSquareDataUrl(img: HTMLImageElement, size = 256): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable');
  }
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const side = Math.min(srcW, srcH);
  const sx = Math.max(0, Math.floor((srcW - side) / 2));
  const sy = Math.max(0, Math.floor((srcH - side) / 2));
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
  const webp = canvas.toDataURL('image/webp', 0.88);
  if (webp.startsWith('data:image/webp')) {
    return webp;
  }
  return canvas.toDataURL('image/png');
}

function TeamCrestAvatar({
  logoDataUrl,
  name,
  sizeClass = 'w-12 h-12',
}: {
  logoDataUrl?: string;
  name: string;
  sizeClass?: string;
}) {
  if (logoDataUrl) {
    return (
      <img
        src={logoDataUrl}
        alt={name}
        className={`${sizeClass} rounded-lg object-cover border border-white/15 bg-[#0c1018] shrink-0`}
      />
    );
  }
  const letter = (name.trim().charAt(0) || 'T').toUpperCase();
  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} rounded-lg border border-amber-400/35 bg-gradient-to-br from-[#1b2232] to-[#0f131c] flex items-center justify-center shrink-0 relative overflow-hidden`}
    >
      <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full opacity-25">
        <rect x="4" y="4" width="32" height="32" rx="6" fill="none" stroke="#fbbf24" strokeWidth="1.5" />
        <circle cx="20" cy="20" r="10" fill="none" stroke="#38bdf8" strokeWidth="1.2" />
      </svg>
      <span className="font-display font-bold text-amber-300 text-lg relative z-10">{letter}</span>
    </div>
  );
}

function RoleIcon({ role }: { role: TeamMemberRole }) {
  if (role === 'owner') {
    return (
      <span title="เจ้าของกลุ่ม (Owner)" className="inline-flex items-center text-amber-400 shrink-0">
        <Crown className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (role === 'admin') {
    return (
      <span title="แอดมิน (Admin)" className="inline-flex items-center text-sky-400 shrink-0">
        <ShieldCheck className="w-3.5 h-3.5" />
      </span>
    );
  }
  return null;
}

export const TeamModal: React.FC<TeamModalProps> = ({
  lang,
  open,
  compactMobile = false,
  onClose,
  money,
  playerName,
  selfClientId,
  teams,
  activeTeamId,
  detailRefreshNonce,
  latestChatEvent = null,
  initialTeamId = null,
  onConsumeInitialTeamId,
  onSetActiveTeamId,
  onDeductMoney,
  onNotice,
  onFetchTeams,
  onFetchTeamDetail,
  onCreateTeam,
  onJoinTeam,
  onLeaveTeam,
  onModerateMember,
  onSendTeamChat,
  onDisbandTeam,
}) => {
  const [tab, setTab] = useState<TeamTab>('directory');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>('all');
  const [quickJoinInput, setQuickJoinInput] = useState('');

  // Create team form state
  const [teamNameInput, setTeamNameInput] = useState('');
  const [teamVisibility, setTeamVisibility] = useState<TeamVisibility>('public');
  const [teamPasswordInput, setTeamPasswordInput] = useState('');
  const [discordUrlInput, setDiscordUrlInput] = useState('');
  const [maxMembersInput, setMaxMembersInput] = useState<number>(15);
  const [logoDataUrl, setLogoDataUrl] = useState<string>('');
  const [logoError, setLogoError] = useState<string | null>(null);
  const [pendingCropLogo, setPendingCropLogo] = useState<PendingNonSquareLogo | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Selected detail dashboard state
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(activeTeamId);
  const [teamDetail, setTeamDetail] = useState<SoundTeamDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [isBannedFromDetail, setIsBannedFromDetail] = useState(false);
  const [joinPasswordInput, setJoinPasswordInput] = useState('');
  const [joiningTeam, setJoiningTeam] = useState(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<'id' | 'link' | null>(null);
  const [timeoutSecSelection, setTimeoutSecSelection] = useState<number>(300);
  const [moderatingClientId, setModeratingClientId] = useState<string | null>(null);
  const [showBannedList, setShowBannedList] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [confirmDisband, setConfirmDisband] = useState(false);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const labels = useMemo(
    () => ({
      title: pickLangText(lang, {
        th: 'ทีม / ตระกูลเครื่องเสียง',
        en: 'Sound System Teams & Clans',
        my: 'အသံစနစ် အဖွဲ့ / မျိုးနွယ်စု',
        id: 'Tim / Klan Audio',
        km: 'ក្រុម / ត្រកូលប្រព័ន្ធសំឡេង',
      }),
      subtitle: pickLangText(lang, {
        th: 'สร้างทีมตระกูล · แชร์ ID / QR Code · จัดการสมาชิกและแชทกลุ่ม',
        en: 'Create crew clans · Share Team ID / QR · Moderate roster & live chat',
        my: 'အဖွဲ့ဖွဲ့ပါ · ID / QR မျှဝေပါ · အဖွဲ့ဝင်များနှင့် စကားပြောခန်း စီမံပါ',
        id: 'Buat klan tim · Bagikan ID / QR · Kelola anggota & obrolan langsung',
        km: 'បង្កើតក្រុម · ចែករំលែក ID / QR · គ្រប់គ្រងសមាជិក និងជជែកផ្ទាល់',
      }),
      tabDirectory: pickLangText(lang, {
        th: 'แดชบอร์ดกลุ่มทั้งหมด',
        en: 'All Teams',
        my: 'အဖွဲ့အားလုံး',
        id: 'Semua Tim',
        km: 'ក្រុមទាំងអស់',
      }),
      tabCreate: pickLangText(lang, {
        th: `สร้างทีม (฿${TEAM_CREATION_FEE.toLocaleString()})`,
        en: `Create Team (฿${TEAM_CREATION_FEE.toLocaleString()})`,
        my: `အဖွဲ့ဖွဲ့ရန် (฿${TEAM_CREATION_FEE.toLocaleString()})`,
        id: `Buat Tim (฿${TEAM_CREATION_FEE.toLocaleString()})`,
        km: `បង្កើតក្រុម (฿${TEAM_CREATION_FEE.toLocaleString()})`,
      }),
      tabDetail: pickLangText(lang, {
        th: 'รายละเอียดกลุ่ม',
        en: 'Team Details',
        my: 'အဖွဲ့အသေးစိတ်',
        id: 'Detail Tim',
        km: 'ព័ត៌មានលម្អិតក្រុម',
      }),
    }),
    [lang],
  );

  const loadTeamDetail = useCallback(
    async (teamId: string) => {
      setDetailLoading(true);
      setDetailError(null);
      const res = await onFetchTeamDetail(teamId);
      setDetailLoading(false);
      if (!res.ok || !res.team) {
        setTeamDetail(null);
        setDetailError(res.error || 'ไม่พบข้อมูลทีมนี้');
        setIsBannedFromDetail(Boolean(res.isBanned));
        return;
      }
      setTeamDetail(res.team);
      setIsBannedFromDetail(Boolean(res.isBanned));
      setConfirmDisband(false);
    },
    [onFetchTeamDetail],
  );

  const openTeamDetail = useCallback(
    (teamId: string) => {
      const cleanId = teamId.trim().toUpperCase();
      setSelectedTeamId(cleanId);
      setJoinPasswordInput('');
      setDetailError(null);
      setTab('detail');
      void loadTeamDetail(cleanId);
    },
    [loadTeamDetail],
  );

  // Sync on modal open
  useEffect(() => {
    if (!open) return;
    void onFetchTeams();
    if (initialTeamId) {
      const clean = parseTeamIdFromInput(initialTeamId);
      onConsumeInitialTeamId?.();
      if (clean) {
        openTeamDetail(clean);
        return;
      }
    }
    if (tab === 'detail' && selectedTeamId) {
      void loadTeamDetail(selectedTeamId);
    } else if (activeTeamId && !selectedTeamId) {
      setSelectedTeamId(activeTeamId);
    }
  }, [
    open,
    initialTeamId,
    onConsumeInitialTeamId,
    onFetchTeams,
    openTeamDetail,
    tab,
    selectedTeamId,
    activeTeamId,
    loadTeamDetail,
  ]);

  // Refresh selected team detail when server broadcasts team:updated
  useEffect(() => {
    if (!open || tab !== 'detail' || !selectedTeamId) return;
    void loadTeamDetail(selectedTeamId);
  }, [open, tab, selectedTeamId, detailRefreshNonce, loadTeamDetail]);

  // Append live WS chat message instantly for smooth realtime feel
  useEffect(() => {
    if (!latestChatEvent || !teamDetail || latestChatEvent.teamId !== teamDetail.id) return;
    setTeamDetail((prev) => {
      if (!prev || prev.id !== latestChatEvent.teamId) return prev;
      if (prev.chat.some((m) => m.id === latestChatEvent.message.id)) return prev;
      return {
        ...prev,
        chat: [...prev.chat.slice(-99), latestChatEvent.message],
      };
    });
  }, [latestChatEvent, teamDetail?.id]);

  // Countdown tick every second when viewing details
  useEffect(() => {
    if (!open || tab !== 'detail') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open, tab]);

  // Generate QR code whenever selected team changes
  useEffect(() => {
    if (!open || tab !== 'detail' || !teamDetail) {
      setQrCodeDataUrl('');
      return;
    }
    let cancelled = false;
    const joinUrl = formatTeamJoinUrl(
      typeof window !== 'undefined' ? window.location.origin : 'https://kfw2.app',
      teamDetail.id,
    );
    QRCode.toDataURL(joinUrl, {
      width: 200,
      margin: 1,
      color: {
        dark: '#0b0f17',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrCodeDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrCodeDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [open, tab, teamDetail?.id]);

  // Auto-scroll chat feed
  useEffect(() => {
    if (tab === 'detail') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [tab, teamDetail?.chat.length]);

  // Cleanup pending object URL on unmount or logo clear
  useEffect(() => {
    return () => {
      if (pendingCropLogo?.objectUrl) {
        URL.revokeObjectURL(pendingCropLogo.objectUrl);
      }
    };
  }, [pendingCropLogo]);

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teams.filter((team) => {
      if (visibilityFilter !== 'all' && team.visibility !== visibilityFilter) return false;
      if (!q) return true;
      return (
        team.name.toLowerCase().includes(q) ||
        team.id.toLowerCase().includes(q) ||
        team.ownerName.toLowerCase().includes(q)
      );
    });
  }, [teams, searchQuery, visibilityFilter]);

  const clearPendingCrop = useCallback(() => {
    setPendingCropLogo((prev) => {
      if (prev?.objectUrl) URL.revokeObjectURL(prev.objectUrl);
      return null;
    });
  }, []);

  const handleSelectLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setLogoError(null);
    clearPendingCrop();

    const sizeCheck = validateTeamLogoFileSize(file.size);
    if (!sizeCheck.ok) {
      setLogoError(sizeCheck.reason);
      return;
    }

    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      setLogoError('รองรับเฉพาะไฟล์ภาพ PNG, JPG หรือ WebP เท่านั้น');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (!isSquareAspectRatio(w, h)) {
        const dimCheck = validateTeamLogoDimensions(w, h);
        setLogoError(dimCheck.ok ? null : dimCheck.reason);
        setPendingCropLogo({
          fileName: file.name,
          width: w,
          height: h,
          objectUrl,
          imgElement: img,
        });
        return;
      }
      try {
        const encoded = renderImageToSquareDataUrl(img, 256);
        URL.revokeObjectURL(objectUrl);
        const check = validateTeamLogoDataUrl(encoded);
        if (!check.ok) {
          setLogoError(check.reason);
          return;
        }
        setLogoDataUrl(encoded);
      } catch {
        URL.revokeObjectURL(objectUrl);
        setLogoError('ไม่สามารถประมวลผลภาพโลโก้ได้');
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setLogoError('ไม่สามารถอ่านไฟล์ภาพนี้ได้ กรุณาเลือกไฟล์ใหม่');
    };
    img.src = objectUrl;
  };

  const handleAutoCropSquareLogo = () => {
    if (!pendingCropLogo) return;
    try {
      const encoded = renderImageToSquareDataUrl(pendingCropLogo.imgElement, 256);
      const check = validateTeamLogoDataUrl(encoded);
      if (!check.ok) {
        setLogoError(check.reason);
        return;
      }
      setLogoDataUrl(encoded);
      setLogoError(null);
      clearPendingCrop();
    } catch {
      setLogoError('ไม่สามารถครอปภาพอัตโนมัติได้');
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (money < TEAM_CREATION_FEE) {
      setCreateError(
        `เงินของคุณไม่พอสำหรับสร้างทีม (ต้องใช้ ฿${TEAM_CREATION_FEE.toLocaleString()} แต่คุณมี ฿${money.toLocaleString()})`,
      );
      return;
    }

    if (pendingCropLogo && !logoDataUrl) {
      setCreateError('โลโก้ยังไม่ใช่สัดส่วน 1:1 กรุณากด "ครอป 1:1 อัตโนมัติ" หรือเลือกภาพจัตุรัสใหม่');
      return;
    }

    const validated = validateTeamCreateInput({
      name: teamNameInput,
      password: teamPasswordInput,
      discordUrl: discordUrlInput,
      visibility: teamVisibility,
      logoDataUrl: logoDataUrl || undefined,
      maxMembers: maxMembersInput,
    });
    if (!validated.ok) {
      setCreateError(validated.reason);
      return;
    }

    setCreating(true);
    const res = await onCreateTeam({
      name: validated.data.name,
      password: validated.data.password,
      discordUrl: validated.data.discordUrl,
      visibility: validated.data.visibility,
      logoDataUrl: validated.data.logoDataUrl,
      maxMembers: validated.data.maxMembers,
      ownerName: playerName,
      paidFee: TEAM_CREATION_FEE,
    });
    setCreating(false);

    if (!res.ok || !res.team) {
      setCreateError(res.error || 'สร้างทีมไม่สำเร็จ');
      return;
    }

    onDeductMoney(TEAM_CREATION_FEE);
    onSetActiveTeamId(res.team.id);
    onNotice(
      `สร้างทีม "${res.team.name}" สำเร็จ! หักค่าสร้างกลุ่ม ฿${TEAM_CREATION_FEE.toLocaleString()}`,
    );

    setTeamNameInput('');
    setTeamPasswordInput('');
    setDiscordUrlInput('');
    setLogoDataUrl('');
    clearPendingCrop();
    setSelectedTeamId(res.team.id);
    setTeamDetail(res.team);
    setTab('detail');
  };

  const handleJoinSelectedTeam = async (password = joinPasswordInput) => {
    if (!teamDetail) return;
    setJoiningTeam(true);
    setDetailError(null);
    const res = await onJoinTeam(teamDetail.id, password);
    setJoiningTeam(false);
    if (!res.ok || !res.team) {
      setDetailError(res.error || 'ไม่สามารถเข้าร่วมทีมได้');
      return;
    }
    onSetActiveTeamId(res.team.id);
    setTeamDetail(res.team);
    setJoinPasswordInput('');
    onNotice(`เข้าร่วมทีม "${res.team.name}" เรียบร้อยแล้ว`);
  };

  const handleQuickJoinLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedId = parseTeamIdFromInput(quickJoinInput);
    if (!parsedId) return;
    setQuickJoinInput('');
    openTeamDetail(parsedId);
  };

  const handleLeaveSelectedTeam = async () => {
    if (!teamDetail) return;
    const res = await onLeaveTeam(teamDetail.id);
    if (!res.ok) {
      setDetailError(res.error || 'ไม่สามารถออกจากทีมได้');
      return;
    }
    if (activeTeamId === teamDetail.id) {
      onSetActiveTeamId(null);
    }
    onNotice(res.disbanded ? `ยุบทีม "${teamDetail.name}" เรียบร้อยแล้ว` : `ออกจากทีม "${teamDetail.name}" แล้ว`);
    if (res.disbanded) {
      setTeamDetail(null);
      setSelectedTeamId(null);
      setTab('directory');
    } else {
      void loadTeamDetail(teamDetail.id);
    }
  };

  const handleDisbandSelectedTeam = async () => {
    if (!teamDetail) return;
    const res = await onDisbandTeam(teamDetail.id);
    if (!res.ok) {
      setDetailError(res.error || 'ยุบทีมไม่สำเร็จ');
      return;
    }
    if (activeTeamId === teamDetail.id) {
      onSetActiveTeamId(null);
    }
    onNotice(`ยุบทีม "${teamDetail.name}" ถาวรเรียบร้อยแล้ว`);
    setTeamDetail(null);
    setSelectedTeamId(null);
    setTab('directory');
  };

  const handleModerate = async (
    targetClientId: string,
    action: TeamModerationAction,
    durationSec?: number,
  ) => {
    if (!teamDetail) return;
    setModeratingClientId(targetClientId);
    setDetailError(null);
    const res = await onModerateMember(teamDetail.id, targetClientId, action, durationSec);
    setModeratingClientId(null);
    if (!res.ok) {
      setDetailError(res.error || 'ดำเนินการไม่สำเร็จ');
      return;
    }
    if (res.team) {
      setTeamDetail(res.team);
    } else {
      void loadTeamDetail(teamDetail.id);
    }
  };

  const handleSendChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamDetail || sendingChat) return;
    const clean = chatInput.trim();
    if (!clean) return;
    setSendingChat(true);
    setDetailError(null);
    const res = await onSendTeamChat(teamDetail.id, clean);
    setSendingChat(false);
    if (!res.ok) {
      setDetailError(res.error || 'ส่งข้อความไม่สำเร็จ');
      return;
    }
    setChatInput('');
    if (res.team) {
      setTeamDetail(res.team);
    }
  };

  const handleCopy = async (mode: 'id' | 'link', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(mode);
      window.setTimeout(() => setCopiedKey((c) => (c === mode ? null : c)), 1800);
    } catch {
      onNotice(value);
    }
  };

  if (!open) return null;

  const selfMember = teamDetail?.members.find((m) => m.clientId === selfClientId) ?? null;
  const selfRole = selfMember?.role ?? null;
  const selfChatBlock = isMemberChatBlocked(selfMember, nowMs);
  const isOwnerOrAdmin = selfRole === 'owner' || selfRole === 'admin';
  const sortedMembers = [...(teamDetail?.members ?? [])].sort((a, b) => {
    const rank = { owner: 0, admin: 1, member: 2 };
    if (rank[a.role] !== rank[b.role]) return rank[a.role] - rank[b.role];
    return a.joinedAt - b.joinedAt;
  });
  const detailJoinUrl = teamDetail
    ? formatTeamJoinUrl(typeof window !== 'undefined' ? window.location.origin : 'https://kfw2.app', teamDetail.id)
    : '';
  const safeDiscordPreview = sanitizeDiscordInviteUrl(discordUrlInput);
  const canAffordCreation = money >= TEAM_CREATION_FEE;

  return (
    <div
      data-testid="team-modal"
      role="dialog"
      aria-modal="true"
      aria-label={labels.title}
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm modal-backdrop-enter ${
        compactMobile ? 'p-1.5' : 'p-4'
      }`}
    >
      <div
        className={`w-full max-w-5xl max-h-[92vh] flex flex-col rounded-xl bg-[#11151d] border border-amber-400/35 shadow-2xl overflow-hidden modal-slide-up-center`}
      >
        {/* Top Header */}
        <div
          className={`flex items-center justify-between border-b border-white/10 bg-[#151b27] shrink-0 ${
            compactMobile ? 'px-3 py-2.5' : 'px-5 py-3.5'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className={`font-display font-bold text-white truncate ${compactMobile ? 'text-sm' : 'text-lg'}`}>
                {labels.title}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">{labels.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right hidden sm:block">
              <p className="text-[10px] uppercase tracking-wider text-slate-400">งบประมาณของคุณ</p>
              <p className="font-mono-num text-sm font-bold text-amber-300">฿{money.toLocaleString()}</p>
            </div>
            <button
              type="button"
              data-testid="team-modal-close-btn"
              onClick={onClose}
              aria-label="Close Team Modal"
              className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-white/10 bg-[#0d1016] shrink-0 overflow-x-auto">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="team-tab-directory"
              onClick={() => setTab('directory')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                tab === 'directory'
                  ? 'bg-amber-500 text-[#0b0d11]'
                  : 'bg-[#171c26] text-slate-300 hover:text-white border border-white/10'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{labels.tabDirectory}</span>
              <span className="font-mono-num opacity-80">({teams.length})</span>
            </button>

            <button
              type="button"
              data-testid="team-tab-create"
              onClick={() => setTab('create')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                tab === 'create'
                  ? 'bg-emerald-500 text-[#051a0f]'
                  : 'bg-[#171c26] text-emerald-300 hover:bg-emerald-500/15 border border-emerald-500/30'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{labels.tabCreate}</span>
            </button>

            {(selectedTeamId || activeTeamId) && (
              <button
                type="button"
                data-testid="team-tab-detail"
                onClick={() => {
                  const target = selectedTeamId || activeTeamId;
                  if (target) openTeamDetail(target);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  tab === 'detail'
                    ? 'bg-sky-500 text-[#04121e]'
                    : 'bg-[#171c26] text-sky-300 hover:bg-sky-500/15 border border-sky-500/30'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>{labels.tabDetail}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              void onFetchTeams();
              if (tab === 'detail' && selectedTeamId) void loadTeamDetail(selectedTeamId);
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#171c26] hover:bg-[#1f2634] border border-white/10 text-xs text-slate-300 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">รีเฟรช</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto panel-scroll p-4">
          {/* TAB 1: DIRECTORY */}
          {tab === 'directory' && (
            <div className="space-y-4">
              {/* Quick Lookup by ID or QR Link + Search */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <div className="lg:col-span-7 flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      data-testid="team-search-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ค้นหาชื่อทีม, ชื่อหัวหน้าทีม หรือ ID กลุ่ม (เช่น TM-...)..."
                      className="w-full rounded-lg bg-[#0c1017] border border-white/15 pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div className="flex items-center gap-1 bg-[#0c1017] border border-white/15 rounded-lg p-1 shrink-0">
                    {(
                      [
                        { id: 'all', label: 'ทั้งหมด' },
                        { id: 'public', label: 'สาธารณะ' },
                        { id: 'private', label: 'ส่วนตัว' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setVisibilityFilter(opt.id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                          visibilityFilter === opt.id
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleQuickJoinLookup} className="lg:col-span-5 flex gap-2">
                  <input
                    type="text"
                    data-testid="team-quick-id-input"
                    value={quickJoinInput}
                    onChange={(e) => setQuickJoinInput(e.target.value)}
                    placeholder="วาง ID กลุ่ม (TM-XXXXXX) หรือลิงก์ QR โค้ด..."
                    className="flex-1 rounded-lg bg-[#0c1017] border border-sky-400/30 px-3 py-2 text-xs font-mono-num text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="submit"
                    data-testid="team-quick-id-btn"
                    className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#04121e] text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    ค้นหาด้วย ID
                  </button>
                </form>
              </div>

              {/* Directory Grid */}
              {filteredTeams.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#0d1119] p-8 text-center space-y-3">
                  <Users className="w-10 h-10 text-slate-500 mx-auto" />
                  <div>
                    <p className="text-sm font-semibold text-slate-200">
                      {teams.length === 0 ? 'ยังไม่มีทีมตระกูลเครื่องเสียงในเซิร์ฟเวอร์' : 'ไม่พบทีมที่ตรงกับการค้นหา'}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      สร้างทีมแรกของคุณได้ทันที (ค่าสร้าง ฿{TEAM_CREATION_FEE.toLocaleString()}) หรือกรอก ID กลุ่มที่เพื่อนแชร์ให้
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('create')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#041b0e] text-xs font-bold cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>สร้างทีมตระกูลเลย</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredTeams.map((team) => {
                    const isMine = team.id === activeTeamId;
                    const isFull = team.memberCount >= team.maxMembers;
                    return (
                      <div
                        key={team.id}
                        data-testid={`team-card-${team.id}`}
                        className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                          isMine
                            ? 'bg-[#151e2c] border-amber-400/50'
                            : 'bg-[#151a24] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <TeamCrestAvatar logoDataUrl={team.logoDataUrl} name={team.name} sizeClass="w-12 h-12" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              {team.visibility === 'private' ? (
                                <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              ) : (
                                <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              )}
                              <h3 className="text-sm font-bold text-white truncate">{team.name}</h3>
                            </div>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5 font-mono-num">
                              ID: <span className="text-sky-300 font-semibold">{team.id}</span> ·{' '}
                              {team.visibility === 'private' ? 'ส่วนตัว' : 'สาธารณะ'} ·{' '}
                              <span className="text-slate-200 font-semibold">
                                {team.memberCount}/{team.maxMembers} คน
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5 flex items-center gap-1">
                              <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                              <span className="truncate">{team.ownerName}</span>
                              {isMine && <span className="text-amber-300 font-semibold">· ทีมของคุณ</span>}
                              {isFull && <span className="text-rose-300 font-semibold">· เต็มแล้ว</span>}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col gap-1.5 shrink-0">
                          <button
                            type="button"
                            data-testid={`team-view-detail-btn-${team.id}`}
                            onClick={() => openTeamDetail(team.id)}
                            className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            ดูรายละเอียด
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CREATE TEAM */}
          {tab === 'create' && (
            <form onSubmit={handleCreateSubmit} className="max-w-3xl mx-auto space-y-4">
              <div className="rounded-xl bg-[#151b27] border border-white/10 p-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Team Name */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      ชื่อทีมตระกูล <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      data-testid="create-team-name-input"
                      maxLength={32}
                      value={teamNameInput}
                      onChange={(e) => setTeamNameInput(e.target.value)}
                      placeholder="เช่น ตระกูลเบสหนัก อุดร ซาวด์"
                      className="w-full rounded-lg bg-[#0c1017] border border-white/15 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">ความยาว 2–32 ตัวอักษร</p>
                  </div>

                  {/* Visibility: Private or Public */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      การตั้งค่ากลุ่ม (ส่วนตัว / สาธารณะ)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-testid="create-team-public-btn"
                        onClick={() => setTeamVisibility('public')}
                        className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                          teamVisibility === 'public'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-[#0c1017] border-white/15 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>สาธารณะ</span>
                      </button>
                      <button
                        type="button"
                        data-testid="create-team-private-btn"
                        onClick={() => setTeamVisibility('private')}
                        className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                          teamVisibility === 'private'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-[#0c1017] border-white/15 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>ส่วนตัว</span>
                      </button>
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      ตั้งรหัสผ่าน {teamVisibility === 'private' ? <span className="text-rose-400">* (บังคับ)</span> : '(ไม่บังคับ)'}
                    </label>
                    <input
                      type="password"
                      data-testid="create-team-password-input"
                      maxLength={48}
                      value={teamPasswordInput}
                      onChange={(e) => setTeamPasswordInput(e.target.value)}
                      placeholder={
                        teamVisibility === 'private'
                          ? 'ตั้งรหัสผ่านอย่างน้อย 4 ตัวอักษร'
                          : 'เว้นว่างได้ หรือตั้งรหัสเพิ่มเติม'
                      }
                      className="w-full rounded-lg bg-[#0c1017] border border-white/15 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  {/* Discord Invite Link (Optional) */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      วางลิงค์กลุ่ม Discord <span className="text-slate-400 font-normal">(ไม่บังคับ)</span>
                    </label>
                    <input
                      type="url"
                      data-testid="create-team-discord-input"
                      maxLength={220}
                      value={discordUrlInput}
                      onChange={(e) => setDiscordUrlInput(e.target.value)}
                      placeholder="https://discord.gg/..."
                      className="w-full rounded-lg bg-[#0c1017] border border-white/15 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                    />
                    {discordUrlInput.trim() && !safeDiscordPreview.ok && (
                      <p className="text-[10px] text-rose-400 mt-1">{safeDiscordPreview.reason}</p>
                    )}
                  </div>
                </div>

                {/* Member Capacity (10-20) */}
                <div className="rounded-lg bg-[#0d1118] border border-white/10 p-3">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="text-xs font-semibold text-slate-200">
                      เข้ากลุ่มได้กี่คน? ({TEAM_MIN_CAPACITY}–{TEAM_MAX_CAPACITY} คน)
                    </label>
                    <div className="flex items-center gap-2 font-mono-num">
                      <button
                        type="button"
                        onClick={() => setMaxMembersInput((v) => clampTeamCapacity(v - 1))}
                        className="w-7 h-7 rounded bg-[#18202e] border border-white/15 text-slate-200 hover:bg-[#222c3f] cursor-pointer font-bold"
                      >
                        -
                      </button>
                      <span data-testid="create-team-capacity-value" className="text-sm font-bold text-amber-300 w-14 text-center">
                        {maxMembersInput} คน
                      </span>
                      <button
                        type="button"
                        onClick={() => setMaxMembersInput((v) => clampTeamCapacity(v + 1))}
                        className="w-7 h-7 rounded bg-[#18202e] border border-white/15 text-slate-200 hover:bg-[#222c3f] cursor-pointer font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    data-testid="create-team-capacity-slider"
                    min={TEAM_MIN_CAPACITY}
                    max={TEAM_MAX_CAPACITY}
                    step={1}
                    value={maxMembersInput}
                    onChange={(e) => setMaxMembersInput(clampTeamCapacity(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                {/* Logo Upload (1:1, max 20 MB) */}
                <div className="rounded-lg bg-[#0d1118] border border-white/10 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <p className="text-xs font-semibold text-slate-200">
                        อัพโหลด โลโก้ทีม (สัดส่วน 1:1 จัตุรัส · ขนาดไฟล์ไม่เกิน 20 MB)
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        รองรับ PNG, JPG, WebP — หากภาพไม่เป็น 1:1 สามารถกดครอป 1:1 อัตโนมัติได้ทันที
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        data-testid="create-team-logo-input"
                        onChange={handleSelectLogoFile}
                        className="hidden"
                      />
                      <button
                        type="button"
                        data-testid="create-team-logo-btn"
                        onClick={() => logoInputRef.current?.click()}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#192130] hover:bg-[#232d40] border border-white/15 text-xs font-semibold text-slate-100 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-amber-400" />
                        <span>เลือกภาพโลโก้ 1:1</span>
                      </button>
                      {logoDataUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setLogoDataUrl('');
                            setLogoError(null);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs text-rose-200 cursor-pointer"
                        >
                          ลบภาพ
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <TeamCrestAvatar
                      logoDataUrl={logoDataUrl || pendingCropLogo?.objectUrl}
                      name={teamNameInput || 'AEK'}
                      sizeClass="w-16 h-16"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      {logoError && (
                        <p data-testid="create-team-logo-error" className="text-xs text-rose-300 font-medium">
                          {logoError}
                        </p>
                      )}
                      {pendingCropLogo && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] text-amber-300 font-mono-num">
                            ขนาดภาพเดิม: {pendingCropLogo.width}×{pendingCropLogo.height}
                          </span>
                          <button
                            type="button"
                            onClick={handleAutoCropSquareLogo}
                            className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-[#0b0d11] text-[11px] font-bold cursor-pointer"
                          >
                            ครอป 1:1 อัตโนมัติ
                          </button>
                        </div>
                      )}
                      {logoDataUrl && !pendingCropLogo && (
                        <p className="text-xs text-emerald-300 font-medium">
                          พร้อมใช้งาน — โลโก้สัดส่วน 1:1 (256×256)
                        </p>
                      )}
                      {!logoDataUrl && !pendingCropLogo && !logoError && (
                        <p className="text-[11px] text-slate-400">
                          หากไม่อัปโหลด ระบบจะใช้ตราตระกูลเริ่มต้นให้อัตโนมัติ
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {createError && (
                  <div
                    data-testid="create-team-error"
                    className="rounded-lg bg-rose-950/60 border border-rose-500/40 px-3 py-2 text-xs text-rose-200"
                  >
                    {createError}
                  </div>
                )}

                {/* Creation Cost & Submit Footer */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/10">
                  <div>
                    <p className="text-xs text-slate-300">
                      ค่าใช้จ่ายในการสร้างกลุ่มตระกูล:{' '}
                      <span className="font-mono-num font-bold text-amber-300">
                        ฿{TEAM_CREATION_FEE.toLocaleString()}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                      งบประมาณปัจจุบันของคุณ: ฿{money.toLocaleString()}{' '}
                      {!canAffordCreation && (
                        <span className="text-rose-400 font-semibold">
                          (ขาดอีก ฿{(TEAM_CREATION_FEE - money).toLocaleString()})
                        </span>
                      )}
                    </p>
                  </div>

                  <button
                    type="submit"
                    data-testid="create-team-submit-btn"
                    disabled={creating || !canAffordCreation}
                    className={`px-5 py-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                      creating || !canAffordCreation
                        ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-[#051a0f] cursor-pointer shadow-lg'
                    }`}
                  >
                    {creating
                      ? 'กำลังสร้างกลุ่ม...'
                      : `ยืนยันสร้างทีม (จ่าย ฿${TEAM_CREATION_FEE.toLocaleString()})`}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* TAB 3: TEAM DETAIL DASHBOARD (YOUR TEAM OR OTHER PLAYERS' TEAMS) */}
          {tab === 'detail' && (
            <div className="space-y-4">
              {detailLoading && !teamDetail && (
                <div className="rounded-xl border border-white/10 bg-[#0d1119] p-8 text-center text-xs text-slate-300">
                  กำลังโหลดรายละเอียดทีม...
                </div>
              )}

              {detailError && (
                <div
                  data-testid="team-detail-error"
                  className="rounded-lg bg-rose-950/60 border border-rose-500/40 px-3 py-2 text-xs text-rose-200 flex items-center justify-between gap-2"
                >
                  <span>{detailError}</span>
                  <button
                    type="button"
                    onClick={() => setDetailError(null)}
                    className="text-rose-300 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {teamDetail && (
                <>
                  {/* Top Overview + QR Code & ID Card */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    {/* Left: Team Identity & Actions */}
                    <div className="lg:col-span-8 rounded-xl bg-[#151b27] border border-white/10 p-4 flex flex-col justify-between gap-4">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <TeamCrestAvatar
                            logoDataUrl={teamDetail.logoDataUrl}
                            name={teamDetail.name}
                            sizeClass="w-16 h-16"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 data-testid="team-detail-name" className="font-display font-bold text-lg text-white">
                                {teamDetail.name}
                              </h3>
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-300">
                                {teamDetail.visibility === 'private' ? (
                                  <>
                                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                                    <span>ส่วนตัว</span>
                                  </>
                                ) : (
                                  <>
                                    <Globe className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>สาธารณะ</span>
                                  </>
                                )}
                              </span>
                            </div>

                            <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5 flex-wrap">
                              <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              <span>เจ้าของกลุ่ม: {teamDetail.ownerName}</span>
                              <span className="text-slate-600">·</span>
                              <span className="font-mono-num">
                                สมาชิก {teamDetail.memberCount}/{teamDetail.maxMembers} คน
                              </span>
                            </p>

                            {teamDetail.discordUrl && (
                              <a
                                href={teamDetail.discordUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                data-testid="team-detail-discord-link"
                                className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-lg bg-[#5865F2]/20 hover:bg-[#5865F2]/30 border border-[#5865F2]/50 text-xs font-semibold text-indigo-200 transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>เข้ากลุ่ม Discord ของทีม</span>
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {selfMember ? (
                            <>
                              {selfRole === 'owner' ? (
                                confirmDisband ? (
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      data-testid="team-confirm-disband-btn"
                                      onClick={handleDisbandSelectedTeam}
                                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                                    >
                                      ยืนยันยุบทีม
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDisband(false)}
                                      className="px-2.5 py-1.5 rounded-lg bg-[#1c2230] text-slate-300 text-xs cursor-pointer"
                                    >
                                      ยกเลิก
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    data-testid="team-disband-btn"
                                    onClick={() => setConfirmDisband(true)}
                                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-xs font-semibold cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>ยุบทีม</span>
                                  </button>
                                )
                              ) : (
                                <button
                                  type="button"
                                  data-testid="team-leave-btn"
                                  onClick={handleLeaveSelectedTeam}
                                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-xs font-semibold cursor-pointer"
                                >
                                  <LogOut className="w-3.5 h-3.5" />
                                  <span>ออกจากทีม</span>
                                </button>
                              )}
                            </>
                          ) : !teamDetail.requiresJoin && !isBannedFromDetail ? (
                            <button
                              type="button"
                              data-testid="team-join-public-btn"
                              disabled={joiningTeam || teamDetail.memberCount >= teamDetail.maxMembers}
                              onClick={() => void handleJoinSelectedTeam('')}
                              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 disabled:text-slate-400 text-[#051a0f] text-xs font-bold cursor-pointer"
                            >
                              {joiningTeam
                                ? 'กำลังเข้าร่วม...'
                                : teamDetail.memberCount >= teamDetail.maxMembers
                                  ? 'สมาชิกเต็มแล้ว'
                                  : 'เข้าร่วมทีมนี้'}
                            </button>
                          ) : null}
                        </div>
                      </div>

                      {/* Private Team Password Join Gate or Banned Notice */}
                      {isBannedFromDetail && !selfMember && (
                        <div className="rounded-lg bg-rose-950/50 border border-rose-500/40 p-3 text-xs text-rose-200 flex items-center gap-2">
                          <Ban className="w-4 h-4 shrink-0" />
                          <span>คุณถูกแบนจากกลุ่มนี้ ไม่สามารถเข้าร่วมหรือดูแชทได้จนกว่าแอดมินจะปลดแบน</span>
                        </div>
                      )}

                      {teamDetail.requiresJoin && !selfMember && !isBannedFromDetail && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleJoinSelectedTeam(joinPasswordInput);
                          }}
                          className="rounded-lg bg-[#0d1118] border border-amber-400/35 p-3 space-y-2"
                        >
                          <p className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5" />
                            <span>กลุ่มส่วนตัว — กรอกรหัสผ่านเพื่อเข้าดูรายชื่อสมาชิกและแชททีม</span>
                          </p>
                          <div className="flex gap-2">
                            <input
                              type="password"
                              data-testid="team-join-password-input"
                              value={joinPasswordInput}
                              onChange={(e) => setJoinPasswordInput(e.target.value)}
                              placeholder="รหัสผ่านกลุ่ม..."
                              className="flex-1 rounded-lg bg-[#090c12] border border-white/15 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                            />
                            <button
                              type="submit"
                              data-testid="team-join-private-btn"
                              disabled={joiningTeam}
                              className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0b0d11] text-xs font-bold cursor-pointer"
                            >
                              {joiningTeam ? 'กำลังตรวจ...' : 'เข้าร่วม'}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>

                    {/* Right: Team ID + Scannable QR Code */}
                    <div className="lg:col-span-4 rounded-xl bg-[#151b27] border border-white/10 p-4 flex flex-col items-center justify-between gap-2.5">
                      <div className="w-full flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                          <QrCode className="w-3.5 h-3.5 text-sky-400" />
                          <span>ID กลุ่ม & คิวอาร์โค้ด</span>
                        </span>
                        <span data-testid="team-detail-id" className="font-mono-num text-xs font-bold text-sky-300">
                          {teamDetail.id}
                        </span>
                      </div>

                      {qrCodeDataUrl ? (
                        <img
                          src={qrCodeDataUrl}
                          alt={`QR ${teamDetail.id}`}
                          data-testid="team-detail-qr-img"
                          className="w-32 h-32 rounded-lg bg-white p-1.5 border border-white/20"
                        />
                      ) : (
                        <div className="w-32 h-32 rounded-lg bg-[#0c1017] border border-white/10 flex items-center justify-center text-[11px] text-slate-500">
                          QR Loading...
                        </div>
                      )}

                      <div className="w-full grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          data-testid="team-copy-id-btn"
                          onClick={() => void handleCopy('id', teamDetail.id)}
                          className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-[#0e131c] hover:bg-[#1a2231] border border-white/15 text-[11px] font-semibold text-slate-200 cursor-pointer"
                        >
                          {copiedKey === 'id' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-amber-400" />
                          )}
                          <span>{copiedKey === 'id' ? 'คัดลอกแล้ว' : 'คัดลอก ID'}</span>
                        </button>
                        <button
                          type="button"
                          data-testid="team-copy-link-btn"
                          onClick={() => void handleCopy('link', detailJoinUrl)}
                          className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-[#0e131c] hover:bg-[#1a2231] border border-white/15 text-[11px] font-semibold text-slate-200 cursor-pointer"
                        >
                          {copiedKey === 'link' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <QrCode className="w-3.5 h-3.5 text-sky-400" />
                          )}
                          <span>{copiedKey === 'link' ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Roster & Live Team Chat */}
                  {!teamDetail.requiresJoin && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                      {/* Left 7 cols: Member Roster + Moderation Controls */}
                      <div className="lg:col-span-7 rounded-xl bg-[#151b27] border border-white/10 p-4 flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-bold text-white flex items-center gap-2">
                              <Users className="w-4 h-4 text-sky-400" />
                              <span>รายชื่อผู้เข้า ({teamDetail.members.length}/{teamDetail.maxMembers})</span>
                            </h4>
                            <p className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                              <span className="inline-flex items-center gap-1">
                                <Crown className="w-3 h-3 text-amber-400" /> เจ้าของกลุ่ม
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <ShieldCheck className="w-3 h-3 text-sky-400" /> แอดมิน
                              </span>
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {isOwnerOrAdmin && (
                              <div className="flex items-center gap-1 text-[11px]">
                                <span className="text-slate-400">หมดเวลา:</span>
                                <select
                                  aria-label="Timeout duration"
                                  value={timeoutSecSelection}
                                  onChange={(e) => setTimeoutSecSelection(Number(e.target.value))}
                                  className="rounded bg-[#0c1017] border border-white/15 px-2 py-1 text-slate-200 font-mono-num"
                                >
                                  {TEAM_TIMEOUT_PRESETS_SEC.map((sec) => (
                                    <option key={sec} value={sec}>
                                      {sec >= 60 ? `${sec / 60} นาที` : `${sec} วินาที`}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            {isOwnerOrAdmin && teamDetail.bannedMembers.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setShowBannedList((v) => !v)}
                                className="px-2.5 py-1 rounded bg-rose-500/15 border border-rose-400/35 text-rose-200 text-[11px] font-semibold cursor-pointer font-mono-num"
                              >
                                ผู้ถูกแบน ({teamDetail.bannedMembers.length})
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Banned Members Drawer for Owner / Admin */}
                        {isOwnerOrAdmin && showBannedList && teamDetail.bannedMembers.length > 0 && (
                          <div className="rounded-lg bg-rose-950/30 border border-rose-500/35 p-2.5 space-y-1.5">
                            <p className="text-[11px] font-semibold text-rose-200">รายชื่อผู้ถูกแบน</p>
                            {teamDetail.bannedMembers.map((ban) => (
                              <div
                                key={ban.clientId}
                                className="flex items-center justify-between gap-2 text-xs bg-[#0d1016] rounded px-2.5 py-1.5 border border-white/10"
                              >
                                <span className="text-slate-200 truncate">{ban.name}</span>
                                <button
                                  type="button"
                                  disabled={moderatingClientId === ban.clientId}
                                  onClick={() => void handleModerate(ban.clientId, 'unban')}
                                  className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold cursor-pointer"
                                >
                                  ปลดแบน
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Roster List */}
                        <div className="space-y-2 max-h-[340px] overflow-y-auto panel-scroll pr-1">
                          {sortedMembers.map((member) => {
                            const isSelf = member.clientId === selfClientId;
                            const block = isMemberChatBlocked(member, nowMs);
                            const isTimedOut = Boolean(member.timedOutUntil && member.timedOutUntil > nowMs);
                            const isSuspended = Boolean(member.suspendedUntil && member.suspendedUntil > nowMs);
                            const canTimeout = canModerateTarget(
                              selfRole,
                              member.role,
                              isTimedOut ? 'untimeout' : 'timeout',
                              isSelf,
                            );
                            const canSuspend = canModerateTarget(
                              selfRole,
                              member.role,
                              isSuspended ? 'unsuspend' : 'suspend',
                              isSelf,
                            );
                            const canBan = canModerateTarget(selfRole, member.role, 'ban', isSelf);
                            const canPromote =
                              member.role === 'member' &&
                              canModerateTarget(selfRole, member.role, 'promote_admin', isSelf);
                            const canDemote =
                              member.role === 'admin' &&
                              canModerateTarget(selfRole, member.role, 'demote_admin', isSelf);

                            return (
                              <div
                                key={member.clientId}
                                data-testid={`team-member-row-${member.clientId}`}
                                className={`rounded-lg border p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                                  isSelf
                                    ? 'bg-[#192232] border-sky-400/35'
                                    : 'bg-[#0e121a] border-white/10'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <RoleIcon role={member.role} />
                                    <span className="text-xs font-bold text-white truncate">
                                      {member.name}
                                    </span>
                                    {isSelf && <span className="text-[11px] text-sky-300">(คุณ)</span>}
                                  </div>
                                  <p className="text-[11px] text-slate-400 mt-0.5 font-mono-num">
                                    <span>
                                      {member.role === 'owner'
                                        ? 'เจ้าของกลุ่ม'
                                        : member.role === 'admin'
                                          ? 'แอดมิน'
                                          : 'สมาชิก'}
                                    </span>
                                    <span> · </span>
                                    <span className={member.isOnline ? 'text-emerald-400' : 'text-slate-500'}>
                                      {member.isOnline ? 'ออนไลน์' : 'ออฟไลน์'}
                                    </span>
                                    {block.blocked && block.remainingSec && (
                                      <>
                                        <span> · </span>
                                        <span className="text-amber-300 font-semibold">
                                          {block.reason === 'suspended' ? 'ถูกระงับ' : 'หมดเวลา'}{' '}
                                          {formatRemainingDurationLabel(block.remainingSec)}
                                        </span>
                                      </>
                                    )}
                                  </p>
                                </div>

                                {/* Moderation Buttons for Owner & Admin */}
                                {(canTimeout || canSuspend || canBan || canPromote || canDemote) && (
                                  <div className="flex flex-wrap items-center gap-1 shrink-0">
                                    {canPromote && (
                                      <button
                                        type="button"
                                        disabled={moderatingClientId === member.clientId}
                                        onClick={() => void handleModerate(member.clientId, 'promote_admin')}
                                        className="px-2 py-1 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-200 text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                                      >
                                        <ShieldCheck className="w-3 h-3" />
                                        <span>ตั้งแอดมิน</span>
                                      </button>
                                    )}
                                    {canDemote && (
                                      <button
                                        type="button"
                                        disabled={moderatingClientId === member.clientId}
                                        onClick={() => void handleModerate(member.clientId, 'demote_admin')}
                                        className="px-2 py-1 rounded bg-slate-700/60 hover:bg-slate-700 border border-white/15 text-slate-200 text-[11px] font-semibold cursor-pointer"
                                      >
                                        ปลดแอดมิน
                                      </button>
                                    )}

                                    {canTimeout && (
                                      <button
                                        type="button"
                                        data-testid={`team-timeout-btn-${member.clientId}`}
                                        disabled={moderatingClientId === member.clientId}
                                        onClick={() =>
                                          void handleModerate(
                                            member.clientId,
                                            isTimedOut ? 'untimeout' : 'timeout',
                                            isTimedOut ? undefined : timeoutSecSelection,
                                          )
                                        }
                                        className={`px-2 py-1 rounded border text-[11px] font-semibold cursor-pointer flex items-center gap-1 ${
                                          isTimedOut
                                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                                            : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/40 text-amber-200'
                                        }`}
                                      >
                                        <Clock className="w-3 h-3" />
                                        <span>{isTimedOut ? 'ปลดหมดเวลา' : 'หมดเวลา'}</span>
                                      </button>
                                    )}

                                    {canSuspend && (
                                      <button
                                        type="button"
                                        data-testid={`team-suspend-btn-${member.clientId}`}
                                        disabled={moderatingClientId === member.clientId}
                                        onClick={() =>
                                          void handleModerate(
                                            member.clientId,
                                            isSuspended ? 'unsuspend' : 'suspend',
                                          )
                                        }
                                        className={`px-2 py-1 rounded border text-[11px] font-semibold cursor-pointer flex items-center gap-1 ${
                                          isSuspended
                                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                                            : 'bg-orange-500/15 hover:bg-orange-500/25 border-orange-400/40 text-orange-200'
                                        }`}
                                      >
                                        {isSuspended ? (
                                          <Unlock className="w-3 h-3" />
                                        ) : (
                                          <ShieldAlert className="w-3 h-3" />
                                        )}
                                        <span>{isSuspended ? 'ปลดระงับ' : 'ระงับ'}</span>
                                      </button>
                                    )}

                                    {canBan && (
                                      <button
                                        type="button"
                                        data-testid={`team-ban-btn-${member.clientId}`}
                                        disabled={moderatingClientId === member.clientId}
                                        onClick={() => void handleModerate(member.clientId, 'ban')}
                                        className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/45 text-rose-200 text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                                      >
                                        <UserX className="w-3 h-3" />
                                        <span>แบน</span>
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right 5 cols: Live Team Chat */}
                      <div className="lg:col-span-5 rounded-xl bg-[#151b27] border border-white/10 p-4 flex flex-col h-[410px]">
                        <div className="flex items-center justify-between pb-2.5 border-b border-white/10 shrink-0">
                          <h4 className="text-sm font-bold text-white">แชททีม ({teamDetail.chat.length})</h4>
                          <span className="text-[11px] text-slate-400">ซิงก์แบบเรียลไทม์</span>
                        </div>

                        <div
                          data-testid="team-chat-feed"
                          className="flex-1 overflow-y-auto panel-scroll py-2.5 space-y-2 pr-1"
                        >
                          {teamDetail.chat.length === 0 ? (
                            <p className="text-xs text-slate-500 text-center py-8">
                              ยังไม่มีข้อความในแชททีม — เริ่มพิมพ์ทักทายเพื่อนได้เลย
                            </p>
                          ) : (
                            teamDetail.chat.map((msg) => (
                              <div
                                key={msg.id}
                                className={`rounded-lg px-2.5 py-2 text-xs ${
                                  msg.isSystem
                                    ? 'bg-[#0c1119] border border-amber-400/20 text-amber-200/90'
                                    : msg.senderClientId === selfClientId
                                      ? 'bg-sky-500/15 border border-sky-400/30 text-slate-100'
                                      : 'bg-[#0e121a] border border-white/10 text-slate-200'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 mb-0.5">
                                  <span className="inline-flex items-center gap-1 font-bold text-[11px]">
                                    <RoleIcon role={msg.senderRole} />
                                    <span>{msg.senderName}</span>
                                  </span>
                                  <span className="text-[10px] text-slate-500 font-mono-num">
                                    {new Date(msg.timestamp).toLocaleTimeString([], {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                </div>
                                <p className="break-words leading-relaxed">{msg.text}</p>
                              </div>
                            ))
                          )}
                          <div ref={chatEndRef} />
                        </div>

                        {/* Chat Composer */}
                        {selfMember ? (
                          selfChatBlock.blocked ? (
                            <div
                              data-testid="team-chat-blocked-banner"
                              className="mt-2 rounded-lg bg-amber-950/50 border border-amber-400/40 px-3 py-2 text-[11px] text-amber-200"
                            >
                              {selfChatBlock.reason === 'suspended'
                                ? `คุณถูกระงับการใช้งานแชทชั่วคราว (เหลือ ${formatRemainingDurationLabel(
                                    selfChatBlock.remainingSec || 0,
                                  )})`
                                : `คุณถูกหมดเวลาพิมพ์แชท (เหลือ ${formatRemainingDurationLabel(
                                    selfChatBlock.remainingSec || 0,
                                  )})`}
                            </div>
                          ) : (
                            <form onSubmit={handleSendChatSubmit} className="mt-2 flex gap-2 shrink-0">
                              <input
                                type="text"
                                data-testid="team-chat-input"
                                maxLength={240}
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                placeholder="พิมพ์ข้อความในแชททีม..."
                                className="flex-1 rounded-lg bg-[#0c1017] border border-white/15 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                              />
                              <button
                                type="submit"
                                data-testid="team-chat-send-btn"
                                disabled={sendingChat || !chatInput.trim()}
                                className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-700 disabled:text-slate-400 text-[#04121e] text-xs font-bold cursor-pointer flex items-center gap-1"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>ส่ง</span>
                              </button>
                            </form>
                          )
                        ) : (
                          <p className="mt-2 text-[11px] text-slate-400 text-center">
                            กด &ldquo;เข้าร่วมทีมนี้&rdquo; ด้านบนเพื่อพิมพ์ข้อความในแชทกลุ่ม
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
