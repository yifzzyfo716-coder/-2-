import { hasValidImageMagicBytes } from './shopRules.ts';
import type {
  TeamMemberEntry,
  TeamMemberRole,
  TeamModerationAction,
  TeamVisibility,
} from './types.ts';

export const TEAM_CREATION_FEE = 25_900;
export const TEAM_MIN_CAPACITY = 10;
export const TEAM_MAX_CAPACITY = 20;
export const TEAM_MAX_LOGO_FILE_BYTES = 20 * 1024 * 1024; // 20 MB upload ceiling
export const TEAM_MAX_LOGO_ENCODED_BYTES = 600 * 1024; // Compressed 256x256 square payload cap
export const TEAM_TIMEOUT_PRESETS_SEC = [60, 300, 900] as const;

export function clampTeamCapacity(raw: unknown): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return 15;
  return Math.max(TEAM_MIN_CAPACITY, Math.min(TEAM_MAX_CAPACITY, Math.round(num)));
}

export function validateTeamLogoFileSize(
  byteLength: number,
): { ok: true } | { ok: false; reason: string } {
  if (!Number.isFinite(byteLength) || byteLength <= 0) {
    return { ok: false, reason: 'ไฟล์รูปภาพไม่ถูกต้องหรือว่างเปล่า' };
  }
  if (byteLength > TEAM_MAX_LOGO_FILE_BYTES) {
    return { ok: false, reason: 'ขนาดภาพโลโก้ต้องไม่เกิน 20 MB' };
  }
  return { ok: true };
}

export function isSquareAspectRatio(
  width: number,
  height: number,
  toleranceRatio = 0.03,
): boolean {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return false;
  }
  const maxSide = Math.max(width, height);
  return Math.abs(width - height) <= Math.max(2, maxSide * toleranceRatio);
}

export function validateTeamLogoDimensions(
  width: number,
  height: number,
): { ok: true } | { ok: false; reason: string } {
  if (!isSquareAspectRatio(width, height)) {
    return {
      ok: false,
      reason: `โลโก้ต้องมีสัดส่วน 1:1 เท่านั้น (ขนาดภาพของคุณคือ ${Math.round(width)}×${Math.round(height)})`,
    };
  }
  return { ok: true };
}

export function validateTeamLogoDataUrl(
  rawDataUrl: unknown,
):
  | { ok: true; mimeType: 'image/png' | 'image/jpeg' | 'image/webp'; base64Data: string; byteLength: number }
  | { ok: false; reason: string } {
  if (typeof rawDataUrl !== 'string' || !rawDataUrl.trim()) {
    return { ok: false, reason: 'ไม่พบข้อมูลภาพโลโก้' };
  }
  const match = rawDataUrl
    .trim()
    .match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    return { ok: false, reason: 'โลโก้รองรับเฉพาะไฟล์ PNG, JPG หรือ WebP เท่านั้น' };
  }
  const rawMime = match[1].toLowerCase();
  const mimeType: 'image/png' | 'image/jpeg' | 'image/webp' =
    rawMime === 'image/jpg' ? 'image/jpeg' : (rawMime as 'image/png' | 'image/jpeg' | 'image/webp');
  const base64Data = match[2];
  const padding = base64Data.endsWith('==') ? 2 : base64Data.endsWith('=') ? 1 : 0;
  const approxBytes = Math.floor((base64Data.length * 3) / 4) - padding;
  if (approxBytes < 64) {
    return { ok: false, reason: 'ไฟล์ภาพโลโก้ไม่สมบูรณ์' };
  }
  if (approxBytes > TEAM_MAX_LOGO_FILE_BYTES || approxBytes > TEAM_MAX_LOGO_ENCODED_BYTES) {
    return { ok: false, reason: 'ขนาดโลโก้หลังประมวลผลเกินขีดจำกัด กรุณาลองภาพใหม่อีกครั้ง' };
  }

  let decodedBytes: Uint8Array;
  try {
    if (typeof Buffer !== 'undefined') {
      decodedBytes = new Uint8Array(Buffer.from(base64Data, 'base64'));
    } else {
      const bin = atob(base64Data);
      decodedBytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        decodedBytes[i] = bin.charCodeAt(i);
      }
    }
  } catch {
    return { ok: false, reason: 'ข้อมูลรูปภาพโลโก้ไม่ถูกต้อง' };
  }

  if (!hasValidImageMagicBytes(decodedBytes, mimeType)) {
    return { ok: false, reason: 'ไฟล์ภาพที่อัปโหลดไม่ใช่ไฟล์รูปภาพที่ถูกต้อง' };
  }

  return {
    ok: true,
    mimeType,
    base64Data,
    byteLength: approxBytes,
  };
}

export function sanitizeDiscordInviteUrl(
  rawUrl: unknown,
): { ok: true; url: string | undefined } | { ok: false; reason: string } {
  if (rawUrl === undefined || rawUrl === null) {
    return { ok: true, url: undefined };
  }
  if (typeof rawUrl !== 'string') {
    return { ok: false, reason: 'รูปแบบลิงก์ Discord ไม่ถูกต้อง' };
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: true, url: undefined };
  }
  const withScheme = /^(discord\.gg|discord\.com|www\.discord\.com)\//i.test(trimmed)
    ? `https://${trimmed}`
    : trimmed;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return { ok: false, reason: 'รูปแบบลิงก์ Discord ไม่ถูกต้อง (ตัวอย่าง: https://discord.gg/xxxxxx)' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, reason: 'ลิงก์ Discord ต้องขึ้นต้นด้วย https://' };
  }

  const host = parsed.hostname.toLowerCase();
  const isDiscordHost =
    host === 'discord.gg' ||
    host === 'www.discord.gg' ||
    host === 'discord.com' ||
    host === 'www.discord.com' ||
    host === 'discordapp.com' ||
    host === 'www.discordapp.com';
  if (!isDiscordHost) {
    return { ok: false, reason: 'กรุณาวางลิงก์เชิญกลุ่ม Discord (discord.gg หรือ discord.com) เท่านั้น' };
  }

  return { ok: true, url: parsed.toString().slice(0, 220) };
}

export function validateTeamCreateInput(input: {
  name: unknown;
  password?: unknown;
  discordUrl?: unknown;
  visibility?: unknown;
  logoDataUrl?: unknown;
  maxMembers?: unknown;
}):
  | {
      ok: true;
      data: {
        name: string;
        password: string;
        discordUrl?: string;
        visibility: TeamVisibility;
        logoDataUrl?: string;
        maxMembers: number;
      };
    }
  | { ok: false; reason: string } {
  const cleanName = typeof input.name === 'string' ? input.name.replace(/[\r\n\t]+/g, ' ').trim() : '';
  if (cleanName.length < 2 || cleanName.length > 32) {
    return { ok: false, reason: 'ชื่อทีมต้องมีอย่างน้อย 2 ตัวอักษร และไม่เกิน 32 ตัวอักษร' };
  }

  const visibility: TeamVisibility = input.visibility === 'private' ? 'private' : 'public';
  const cleanPassword = typeof input.password === 'string' ? input.password.trim().slice(0, 48) : '';

  if (visibility === 'private' && cleanPassword.length < 4) {
    return { ok: false, reason: 'ทีมส่วนตัวต้องตั้งรหัสผ่านอย่างน้อย 4 ตัวอักษร' };
  }
  if (cleanPassword.length > 0 && cleanPassword.length < 4) {
    return { ok: false, reason: 'รหัสผ่านทีมต้องมีอย่างน้อย 4 ตัวอักษร (หรือเว้นว่างไว้)' };
  }

  const discordCheck = sanitizeDiscordInviteUrl(input.discordUrl);
  if (!discordCheck.ok) {
    return { ok: false, reason: discordCheck.reason };
  }

  const rawNumMembers = Number(input.maxMembers);
  if (
    !Number.isFinite(rawNumMembers) ||
    rawNumMembers < TEAM_MIN_CAPACITY ||
    rawNumMembers > TEAM_MAX_CAPACITY
  ) {
    return { ok: false, reason: 'จำนวนสมาชิกต่อทีมต้องอยู่ระหว่าง 10 ถึง 20 คน' };
  }
  const maxMembers = Math.round(rawNumMembers);

  let cleanLogo: string | undefined;
  if (typeof input.logoDataUrl === 'string' && input.logoDataUrl.trim()) {
    const logoCheck = validateTeamLogoDataUrl(input.logoDataUrl);
    if (!logoCheck.ok) {
      return { ok: false, reason: logoCheck.reason };
    }
    cleanLogo = input.logoDataUrl.trim();
  }

  return {
    ok: true,
    data: {
      name: cleanName,
      password: cleanPassword,
      discordUrl: discordCheck.url,
      visibility,
      logoDataUrl: cleanLogo,
      maxMembers,
    },
  };
}

export function formatTeamJoinUrl(origin: string, teamId: string): string {
  const cleanOrigin = (origin || 'https://kfw2.app').replace(/\/+$/, '');
  return `${cleanOrigin}/?team=${encodeURIComponent(teamId.trim().toUpperCase())}`;
}

export function parseTeamIdFromInput(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const url = new URL(trimmed);
      const q = url.searchParams.get('team');
      if (q) return q.trim().toUpperCase().slice(0, 24);
    }
  } catch {
    // Fallback to raw ID parse
  }
  const paramMatch = trimmed.match(/[?&]team=([A-Za-z0-9_-]{4,24})/i);
  if (paramMatch) return paramMatch[1].toUpperCase();
  return trimmed.replace(/[^A-Za-z0-9_-]/g, '').toUpperCase().slice(0, 24);
}

export function canModerateTarget(
  actorRole: TeamMemberRole | null | undefined,
  targetRole: TeamMemberRole | null | undefined,
  action: TeamModerationAction,
  isSelf = false,
): boolean {
  if (!actorRole || isSelf) return false;
  if (action === 'unban') {
    return actorRole === 'owner' || actorRole === 'admin';
  }
  if (!targetRole) return false;
  if (action === 'promote_admin' || action === 'demote_admin') {
    return actorRole === 'owner' && targetRole !== 'owner';
  }
  if (actorRole === 'owner') {
    return targetRole === 'admin' || targetRole === 'member';
  }
  if (actorRole === 'admin') {
    return targetRole === 'member';
  }
  return false;
}

export function isMemberChatBlocked(
  member: Pick<TeamMemberEntry, 'timedOutUntil' | 'suspendedUntil'> | null | undefined,
  now = Date.now(),
): { blocked: boolean; reason?: 'timed_out' | 'suspended'; remainingSec?: number } {
  if (!member) return { blocked: false };
  if (typeof member.suspendedUntil === 'number' && member.suspendedUntil > now) {
    return {
      blocked: true,
      reason: 'suspended',
      remainingSec: Math.ceil((member.suspendedUntil - now) / 1000),
    };
  }
  if (typeof member.timedOutUntil === 'number' && member.timedOutUntil > now) {
    return {
      blocked: true,
      reason: 'timed_out',
      remainingSec: Math.ceil((member.timedOutUntil - now) / 1000),
    };
  }
  return { blocked: false };
}

export function formatRemainingDurationLabel(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  if (s >= 86400) return `${Math.ceil(s / 86400)}d`;
  if (s >= 3600) return `${Math.ceil(s / 3600)}h`;
  if (s >= 60) {
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${mins}m ${String(rem).padStart(2, '0')}s`;
  }
  return `${s}s`;
}
