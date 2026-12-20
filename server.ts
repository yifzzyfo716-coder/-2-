import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';
import {
  SHOP_ITEMS,
  getShopItemById,
  hasValidImageMagicBytes,
  maskThaiPhone,
  parseTrueMoneyGiftInput,
  validateShopAmountInput,
  validateSlipImageDataUrl,
} from './src/game/shopRules.ts';
import {
  TEAM_CREATION_FEE,
  canModerateTarget,
  isMemberChatBlocked,
  validateTeamCreateInput,
} from './src/game/teamRules.ts';
import type {
  SoundTeamDetail,
  SoundTeamSummary,
  TeamBanEntry,
  TeamChatMessage,
  TeamMemberEntry,
  TeamMemberRole,
  TeamModerationAction,
  TeamVisibility,
  CharacterAppearance,
} from './src/game/types.ts';
import { sanitizeCharacterAppearance } from './src/game/characterRules.ts';
import { maskProfanityText } from './src/game/profanityFilter.ts';
import {
  createServerRestartCycle,
  getRestartTtsUrl,
  reconcileServerRestartStateOnLoad,
  stepServerRestartState,
  type ServerRestartState,
} from './src/game/serverRestart.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveServerPort(): number {
  const portFlagIndex = process.argv.indexOf('--port');
  if (portFlagIndex !== -1 && process.argv[portFlagIndex + 1]) {
    const cliPort = Number(process.argv[portFlagIndex + 1]);
    if (Number.isFinite(cliPort) && cliPort > 0) return cliPort;
  }
  return Number(process.env.PORT) || 3000;
}

const PORT = resolveServerPort();
const IS_PROD = process.env.NODE_ENV === 'production';

interface ServerPlayer {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  speed: number;
  isGrounded: boolean;
  speaking: boolean;
  rainbowNameplate?: boolean;
  vipAura?: boolean;
  appearance?: CharacterAppearance;
  holdingPhone?: boolean;
  phoneCameraFacing?: 'back' | 'front';
  room: string;
  lastSeen: number;
}

interface ServerSpeaker {
  id: string;
  ownerId: string;
  clientId?: string;
  catalogId: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  scaleX?: number;
  scaleY?: number;
  scaleZ?: number;
  customScreenImage?: string;
  customSignText?: string;
  ledSignMode?: 'rainbow_scroll' | 'border_blink' | 'rainbow_blink';
  ampBands?: Array<'low' | 'mid' | 'horn' | 'high' | 'mid_high' | 'full_range'>;
}

type ServerAmpBand = 'low' | 'mid' | 'horn' | 'high' | 'mid_high' | 'full_range';
const VALID_SERVER_AMP_BANDS = new Set<ServerAmpBand>(['low', 'mid', 'horn', 'high', 'mid_high', 'full_range']);
const SPLIT_SERVER_AMP_BANDS = new Set<ServerAmpBand>(['mid', 'horn', 'high']);

function sanitizeServerAmpBands(raw: unknown): ServerAmpBand[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  if (raw.length === 0) return [];
  const cleaned = Array.from(
    new Set(raw.filter((b): b is ServerAmpBand => typeof b === 'string' && VALID_SERVER_AMP_BANDS.has(b as ServerAmpBand))),
  );
  if (cleaned.length === 0) return [];
  if (cleaned.length >= 2) {
    const dual = cleaned.filter((b) => SPLIT_SERVER_AMP_BANDS.has(b)).slice(0, 2);
    if (dual.length > 0) return dual;
  }
  return [cleaned[0]];
}

const MAX_SERVER_CINEMA_IMAGE_CHARS = 450_000;
const MAX_SERVER_LED_SIGN_CHARS = 24;

function sanitizeServerLedSignText(raw: unknown): string {
  if (typeof raw !== 'string') return 'ป้ายตัวอักษรไฟวิ่ง';
  const clean = raw.replace(/[\r\n\t]+/g, ' ').trim();
  if (!clean) return 'ป้ายตัวอักษรไฟวิ่ง';
  return clean.slice(0, MAX_SERVER_LED_SIGN_CHARS);
}

function sanitizeServerLedSignMode(raw: unknown): 'rainbow_scroll' | 'border_blink' | 'rainbow_blink' {
  if (raw === 'rainbow_scroll' || raw === 'border_blink' || raw === 'rainbow_blink') return raw;
  return 'rainbow_blink';
}

function sanitizeServerCinemaImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_SERVER_CINEMA_IMAGE_CHARS) return undefined;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^\/assets\/[A-Za-z0-9_.\-/]+\.(png|jpeg|jpg|webp|gif)$/i.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

function finiteOr(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function clampFinite(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function isServerSpeakerOwner(
  sp: ServerSpeaker,
  playerId: string,
  clientId: string,
  activePlayers?: ReadonlyMap<string, ServerPlayer>,
): boolean {
  if (sp.ownerId === playerId) return true;
  if (activePlayers && sp.ownerId && activePlayers.has(sp.ownerId)) {
    // Another currently connected active player owns this cabinet — never override via clientId
    return false;
  }
  if (clientId && sp.clientId && sp.clientId === clientId) return true;
  return false;
}

function removePlayerOwnedSpeakersFromRoom(room: RoomState, ownerPlayerId: string): string[] {
  const removedIds: string[] = [];
  for (const [sid, sp] of room.speakers.entries()) {
    if (sp.ownerId === ownerPlayerId) {
      room.speakers.delete(sid);
      removedIds.push(sid);
    }
  }
  const removedSet = new Set(removedIds);
  for (const [cid, cab] of room.cables.entries()) {
    if (cab.ownerId === ownerPlayerId || removedSet.has(cab.fromId) || removedSet.has(cab.toId)) {
      room.cables.delete(cid);
    }
  }
  return removedIds;
}

interface ServerCable {
  id: string;
  fromId: string;
  toId: string;
  ownerId: string;
}

interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  scope?: 'room' | 'global';
  roomId?: string;
  roomName?: string;
}

interface OnlineDirectoryEntry {
  id: string;
  name: string;
  color: string;
  roomId: string;
  roomName: string;
}

interface ServerMixerState {
  trackId: string;
  customTrackName?: string;
  isPlaying: boolean;
  masterVolume: number;
  bassGain: number;
  midGain: number;
  trebleGain: number;
  subCrossoverHz: number;
  highCrossoverHz: number;
  subBoost: boolean;
  baseSpeakerDB?: number;
  speakerStackMultiplier?: number;
  eqCurveGains?: number[];
}

interface ServerRemoteRigState {
  playerId: string;
  playerName: string;
  mixer: ServerMixerState;
  updatedAt: number;
}

interface CustomServerConfig {
  id: string;
  serverName: string;
  hostIp: string;
  port: number;
  password: string;
  maxPlayers: number;
  description: string;
  ownerName: string;
  isDefault?: boolean;
  createdAt: number;
}

interface RoomState {
  players: Map<string, ServerPlayer>;
  speakers: Map<string, ServerSpeaker>;
  cables: Map<string, ServerCable>;
  rigMixers: Map<string, ServerRemoteRigState>;
  chat: ChatMessage[];
  weather: string;
}

const DEFAULT_ROOM_ID = 'wat-khok-nao-1';
const rooms = new Map<string, RoomState>();
const globalChat: ChatMessage[] = [];
const emptyRoomTimers = new Map<string, ReturnType<typeof setTimeout>>();
const socketToMeta = new Map<WebSocket, { playerId: string; clientId: string; room: string; isAlive: boolean }>();
const playerSockets = new Map<string, WebSocket>();
const serverConfigs = new Map<string, CustomServerConfig>();

serverConfigs.set(DEFAULT_ROOM_ID, {
  id: DEFAULT_ROOM_ID,
  serverName: 'ลานวัดโคกนาว (เซิร์ฟเวอร์หลัก)',
  hostIp: '0.0.0.0',
  port: PORT,
  password: '',
  maxPlayers: 24,
  description: 'ห้องรวมผู้เล่นสาธารณะ ลานวัดโคกนาว - ชายหาด - สวนสาธารณะ',
  ownerName: 'ระบบหลัก',
  isDefault: true,
  createdAt: Date.now(),
});

function sanitizeMixerPayload(raw: any): ServerMixerState {
  const num = (v: unknown, def: number, min: number, max: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def;
  };
  return {
    trackId: typeof raw?.trackId === 'string' && raw.trackId.trim() ? raw.trackId.trim().slice(0, 64) : 'macarena_sound_check',
    customTrackName:
      typeof raw?.customTrackName === 'string' && raw.customTrackName.trim()
        ? raw.customTrackName.trim().slice(0, 80)
        : undefined,
    isPlaying: Boolean(raw?.isPlaying),
    masterVolume: num(raw?.masterVolume, 0.85, 0, 1),
    bassGain: num(raw?.bassGain, 0, -12, 12),
    midGain: num(raw?.midGain, 0, -12, 12),
    trebleGain: num(raw?.trebleGain, 0, -12, 12),
    subCrossoverHz: num(raw?.subCrossoverHz, 110, 50, 220),
    highCrossoverHz: num(raw?.highCrossoverHz, 3400, 1800, 7500),
    subBoost: Boolean(raw?.subBoost),
    baseSpeakerDB: num(raw?.baseSpeakerDB, 15.0, 8.0, 30.0),
    speakerStackMultiplier: num(raw?.speakerStackMultiplier, 3.5, 0.5, 10.0),
    ...(Array.isArray(raw?.eqCurveGains)
      ? {
          eqCurveGains: Array.from({ length: 7 }, (_, i) => num(raw.eqCurveGains[i], 0, -12, 12)),
        }
      : {}),
  };
}

function sanitizeServerCreatePayload(raw: any): { ok: true; cfg: Omit<CustomServerConfig, 'id' | 'createdAt'> } | { ok: false; reason: string } {
  const serverName = String(raw?.serverName ?? '').trim().slice(0, 40);
  if (serverName.length < 2) {
    return { ok: false, reason: 'กรุณาตั้งชื่อ Server อย่างน้อย 2 ตัวอักษร' };
  }
  const hostIp = String(raw?.hostIp ?? '0.0.0.0').trim().slice(0, 64) || '0.0.0.0';
  if (!/^[a-zA-Z0-9.:-]+$/.test(hostIp)) {
    return { ok: false, reason: 'รูปแบบ IP / Host ไม่ถูกต้อง' };
  }
  const parsedPort = Math.round(Number(raw?.port ?? PORT));
  if (!Number.isFinite(parsedPort) || parsedPort < 1024 || parsedPort > 65535) {
    return { ok: false, reason: 'พอร์ทต้องอยู่ระหว่าง 1024 ถึง 65535' };
  }
  const parsedMax = Math.round(Number(raw?.maxPlayers ?? 16));
  const maxPlayers = Math.max(2, Math.min(32, Number.isFinite(parsedMax) ? parsedMax : 16));
  const password = String(raw?.password ?? '').trim().slice(0, 32);
  const description = String(raw?.description ?? '').trim().slice(0, 80);
  const ownerName = String(raw?.ownerName ?? 'Host').trim().slice(0, 24) || 'Host';
  return {
    ok: true,
    cfg: { serverName, hostIp, port: parsedPort, password, maxPlayers, description, ownerName },
  };
}

function toPublicServerSummary(cfg: CustomServerConfig) {
  const room = rooms.get(cfg.id);
  return {
    id: cfg.id,
    serverName: cfg.serverName,
    hostIp: cfg.hostIp,
    port: cfg.port,
    hasPassword: cfg.password.length > 0,
    maxPlayers: cfg.maxPlayers,
    playerCount: room ? room.players.size : 0,
    description: cfg.description,
    ownerName: cfg.ownerName,
    isDefault: Boolean(cfg.isDefault),
    createdAt: cfg.createdAt,
  };
}

function listAllServers() {
  const list = Array.from(serverConfigs.values()).map(toPublicServerSummary);
  // Also surface any ad-hoc active rooms not explicitly in serverConfigs
  for (const [roomId, room] of rooms.entries()) {
    if (!serverConfigs.has(roomId) && room.players.size > 0) {
      list.push({
        id: roomId,
        serverName: roomId,
        hostIp: '0.0.0.0',
        port: PORT,
        hasPassword: false,
        maxPlayers: 24,
        playerCount: room.players.size,
        description: 'ห้องที่สร้างด่วน',
        ownerName: 'ผู้เล่น',
        isDefault: false,
        createdAt: Date.now(),
      });
    }
  }
  return list.sort((a, b) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault)) || b.createdAt - a.createdAt);
}

function getOrCreateRoom(roomId: string): RoomState {
  let room = rooms.get(roomId);
  if (!room) {
    room = {
      players: new Map(),
      speakers: new Map(),
      cables: new Map(),
      rigMixers: new Map(),
      chat: [],
      weather: 'sunny',
    };
    rooms.set(roomId, room);
  }
  return room;
}

function sendSafe(ws: WebSocket, payload: unknown): void {
  if (ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // Ignore transient closed/half-open socket errors
  }
}

function broadcastRoom(roomId: string, payload: unknown, excludeId?: string): void {
  const room = rooms.get(roomId);
  if (!room) return;
  const serialized = JSON.stringify(payload);
  for (const playerId of room.players.keys()) {
    if (excludeId && playerId === excludeId) continue;
    const sock = playerSockets.get(playerId);
    if (sock && sock.readyState === WebSocket.OPEN) {
      try {
        sock.send(serialized);
      } catch {
        // Ignore transient write error on disconnecting peer
      }
    }
  }
}

function broadcastAll(payload: unknown, excludeId?: string): void {
  const serialized = JSON.stringify(payload);
  for (const [playerId, sock] of playerSockets.entries()) {
    if (excludeId && playerId === excludeId) continue;
    if (sock && sock.readyState === WebSocket.OPEN) {
      try {
        sock.send(serialized);
      } catch {
        // Ignore transient write error
      }
    }
  }
}

function listOnlineDirectory(): OnlineDirectoryEntry[] {
  const out: OnlineDirectoryEntry[] = [];
  for (const [roomId, room] of rooms.entries()) {
    const cfg = serverConfigs.get(roomId);
    const roomName = cfg?.serverName || roomId;
    for (const p of room.players.values()) {
      out.push({
        id: p.id,
        name: p.name,
        color: p.color,
        roomId,
        roomName,
      });
    }
  }
  return out;
}

const redeemedVouchers = new Set<string>();
const usedSlipHashes = new Set<string>();
const usedTxRefs = new Set<string>();

interface ServerTeamRecord {
  id: string;
  name: string;
  visibility: TeamVisibility;
  passwordSalt: string;
  passwordHash: string;
  discordUrl?: string;
  logoDataUrl?: string;
  maxMembers: number;
  ownerClientId: string;
  ownerName: string;
  createdAt: number;
  members: Map<string, TeamMemberEntry>;
  bannedMembers: Map<string, TeamBanEntry>;
  chat: TeamChatMessage[];
}

const teams = new Map<string, ServerTeamRecord>();
const TEAM_SESSION_SECRET = crypto.randomBytes(32);

function signTeamActorToken(clientId: string): string {
  const mac = crypto.createHmac('sha256', TEAM_SESSION_SECRET).update(clientId).digest('hex');
  return `${clientId}.${mac}`;
}

function verifyTeamActorToken(clientId: string, token: unknown): boolean {
  if (typeof token !== 'string' || !clientId) return false;
  const expected = signTeamActorToken(clientId);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function hashTeamPassword(password: string, salt?: string): { salt: string; hash: string } {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, useSalt, 32).toString('hex');
  return { salt: useSalt, hash };
}

function verifyTeamPassword(password: string, salt: string, expectedHash: string): boolean {
  if (!expectedHash) return true;
  if (!password) return false;
  const candidate = crypto.scryptSync(password, salt, 32);
  const stored = Buffer.from(expectedHash, 'hex');
  if (candidate.length !== stored.length) return false;
  return crypto.timingSafeEqual(candidate, stored);
}

function generateTeamId(): string {
  for (let i = 0; i < 8; i++) {
    const code = `TM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    if (!teams.has(code)) return code;
  }
  return `TM-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

function isClientOnlineAnywhere(clientId: string): boolean {
  for (const meta of socketToMeta.values()) {
    if (meta.clientId === clientId) return true;
  }
  return false;
}

function toPublicTeamSummary(team: ServerTeamRecord): SoundTeamSummary {
  return {
    id: team.id,
    name: team.name,
    visibility: team.visibility,
    hasPassword: Boolean(team.passwordHash),
    discordUrl: team.discordUrl,
    logoDataUrl: team.logoDataUrl,
    maxMembers: team.maxMembers,
    memberCount: team.members.size,
    ownerClientId: team.ownerClientId,
    ownerName: team.ownerName,
    createdAt: team.createdAt,
    inviteCode: team.id,
  };
}

function toTeamDetail(team: ServerTeamRecord, viewerClientId?: string): SoundTeamDetail {
  const summary = toPublicTeamSummary(team);
  const viewerMember = viewerClientId ? team.members.get(viewerClientId) : undefined;
  const isMember = Boolean(viewerMember);
  const isMod = viewerMember?.role === 'owner' || viewerMember?.role === 'admin';
  const hidePrivateDetails = team.visibility === 'private' && !isMember;

  if (hidePrivateDetails) {
    return {
      ...summary,
      members: [],
      bannedMembers: [],
      chat: [],
      requiresJoin: true,
    };
  }

  const roleOrder: Record<TeamMemberRole, number> = { owner: 0, admin: 1, member: 2 };
  const members = Array.from(team.members.values())
    .map((m) => ({
      ...m,
      isOnline: isClientOnlineAnywhere(m.clientId),
    }))
    .sort((a, b) => roleOrder[a.role] - roleOrder[b.role] || a.joinedAt - b.joinedAt);

  return {
    ...summary,
    members,
    bannedMembers: isMod ? Array.from(team.bannedMembers.values()) : [],
    chat: team.chat.slice(-80),
    requiresJoin: false,
  };
}

function listAllTeams(): SoundTeamSummary[] {
  return Array.from(teams.values())
    .map(toPublicTeamSummary)
    .sort((a, b) => b.memberCount - a.memberCount || b.createdAt - a.createdAt);
}

function broadcastTeamsUpdated(teamId?: string): void {
  broadcastAll({ type: 'team:list', teams: listAllTeams() });
  if (teamId) {
    broadcastAll({ type: 'team:updated', teamId });
  }
}

function appendTeamSystemMessage(team: ServerTeamRecord, text: string): TeamChatMessage {
  const sysMsg: TeamChatMessage = {
    id: `tmsg_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    teamId: team.id,
    senderClientId: 'system',
    senderName: 'ระบบทีม',
    senderRole: 'owner',
    text: text.slice(0, 240),
    timestamp: Date.now(),
    isSystem: true,
  };
  team.chat.push(sysMsg);
  if (team.chat.length > 120) team.chat.shift();
  return sysMsg;
}

function resolveTrueMoneyReceiverPhone(): string {
  const raw = String(process.env.TRUEMONEY_RECEIVER_PHONE || '').replace(/\D+/g, '');
  return /^0[689]\d{8}$/.test(raw) ? raw : '';
}

async function callTrueMoneyJson(
  url: string,
  init: RequestInit,
): Promise<{ ok: boolean; status: number; data: any }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const resp = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; KruengFaiStore/1.0)',
        ...(init.headers || {}),
      },
    });
    const text = await resp.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    return { ok: resp.ok, status: resp.status, data };
  } finally {
    clearTimeout(timeout);
  }
}

async function inspectSlipWithGemini(
  base64Data: string,
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp',
): Promise<{
  checked: boolean;
  isTrueMoneySlip: boolean;
  amountBaht: number;
  transactionRef: string;
  reason: string;
}> {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return {
      checked: false,
      isTrueMoneySlip: true,
      amountBaht: 0,
      transactionRef: '',
      reason: '',
    };
  }
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: [
      {
        inlineData: {
          mimeType,
          data: base64Data,
        },
      },
      {
        text: 'ตรวจสอบภาพสลิปนี้ว่าเป็นสลิปหรือหน้าจอยืนยันการโอนเงิน/ส่งซองของขวัญ TrueMoney Wallet จริงหรือไม่ อ่านยอดเงินบาท (amountBaht) และเลขอ้างอิงรายการ (transactionRef) จากภาพอย่างแม่นยำ',
      },
    ],
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isTrueMoneySlip: { type: Type.BOOLEAN },
          amountBaht: { type: Type.NUMBER },
          transactionRef: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ['isTrueMoneySlip', 'amountBaht', 'transactionRef', 'reason'],
      },
    },
  });
  const rawText = response.text || '{}';
  const parsed = JSON.parse(rawText) as {
    isTrueMoneySlip?: boolean;
    amountBaht?: number;
    transactionRef?: string;
    reason?: string;
  };
  return {
    checked: true,
    isTrueMoneySlip: Boolean(parsed.isTrueMoneySlip),
    amountBaht: Number(parsed.amountBaht) || 0,
    transactionRef: String(parsed.transactionRef || '').trim().slice(0, 80),
    reason: String(parsed.reason || '').trim().slice(0, 180),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '7mb' }));

  app.get('/api/health', (_req, res) => {
    let totalPlayers = 0;
    for (const r of rooms.values()) totalPlayers += r.players.size;
    res.json({
      status: 'ok',
      rooms: rooms.size,
      servers: serverConfigs.size,
      players: totalPlayers,
      uptime: Math.floor(process.uptime()),
    });
  });

  app.get('/api/shop/config', (_req, res) => {
    const receiverPhone = resolveTrueMoneyReceiverPhone();
    res.json({
      receiverConfigured: Boolean(receiverPhone),
      receiverMasked: receiverPhone ? maskThaiPhone(receiverPhone) : '',
      slipAnalyzerReady: Boolean(String(process.env.GEMINI_API_KEY || '').trim()),
      items: SHOP_ITEMS,
    });
  });

  app.post('/api/shop/verify-truemoney', async (req, res) => {
    const body = req.body ?? {};
    const item = getShopItemById(typeof body.productId === 'string' ? body.productId.trim() : '');
    if (!item) {
      res.status(400).json({ ok: false, error: 'ไม่พบสินค้าที่เลือกในระบบร้านค้า' });
      return;
    }

    const amountCheck = validateShopAmountInput(body.declaredAmount, item.priceBaht);
    if (!amountCheck.ok) {
      res.status(400).json({ ok: false, error: amountCheck.reason });
      return;
    }

    const voucherCheck = parseTrueMoneyGiftInput(body.giftLinkOrCode);
    if (!voucherCheck.ok) {
      res.status(400).json({ ok: false, error: voucherCheck.reason });
      return;
    }

    const slipCheck = validateSlipImageDataUrl(body.slipImageDataUrl);
    if (!slipCheck.ok) {
      res.status(400).json({ ok: false, error: slipCheck.reason });
      return;
    }

    const slipBuffer = Buffer.from(slipCheck.base64Data, 'base64');
    if (slipBuffer.length < 2048 || !hasValidImageMagicBytes(slipBuffer, slipCheck.mimeType)) {
      res.status(400).json({ ok: false, error: 'ไฟล์สลิปไม่ใช่รูปภาพ PNG, JPG หรือ WebP ที่สมบูรณ์' });
      return;
    }

    const slipHash = crypto.createHash('sha256').update(slipBuffer).digest('hex');
    if (redeemedVouchers.has(voucherCheck.voucherId)) {
      res.status(409).json({ ok: false, error: 'ซองของขวัญ TrueMoney นี้ถูกใช้ชำระเงินไปแล้ว' });
      return;
    }
    if (usedSlipHashes.has(slipHash)) {
      res.status(409).json({ ok: false, error: 'สลิป TrueMoney ฉบับนี้ถูกใช้ชำระเงินไปแล้ว' });
      return;
    }

    const receiverPhone = resolveTrueMoneyReceiverPhone();
    if (!receiverPhone) {
      res.status(503).json({
        ok: false,
        error: 'ระบบยังไม่ได้ตั้งค่าหมายเลขบัญชี TrueMoney Wallet ปลายทาง (TRUEMONEY_RECEIVER_PHONE) กรุณาติดต่อผู้ดูแลเซิร์ฟเวอร์',
      });
      return;
    }

    // Reserve entries temporarily during async network verification; roll back if any step fails
    redeemedVouchers.add(voucherCheck.voucherId);
    usedSlipHashes.add(slipHash);
    let reservedTxRef = '';

    const rollbackReservation = () => {
      redeemedVouchers.delete(voucherCheck.voucherId);
      usedSlipHashes.delete(slipHash);
      if (reservedTxRef) usedTxRefs.delete(reservedTxRef);
    };

    try {
      const verifyUrl = `https://gift.truemoney.com/campaign/vouchers/${encodeURIComponent(voucherCheck.voucherId)}/verify?mobile=${encodeURIComponent(receiverPhone)}`;
      const verifyRes = await callTrueMoneyJson(verifyUrl, { method: 'GET' });
      const verifyCode = String(verifyRes.data?.status?.code || '');
      if (!verifyRes.ok || verifyCode !== 'SUCCESS') {
        rollbackReservation();
        res.status(400).json({
          ok: false,
          error: `ตรวจสอบซอง TrueMoney ไม่ผ่าน (${verifyCode || `HTTP ${verifyRes.status}`}) กรุณาตรวจสอบลิงก์ซองและสถานะซอง`,
        });
        return;
      }

      const voucherInfo = verifyRes.data?.data?.voucher;
      const voucherStatus = String(voucherInfo?.status || '').toLowerCase();
      const memberCount = Number(voucherInfo?.member ?? 0);
      if (voucherStatus && voucherStatus !== 'active') {
        rollbackReservation();
        res.status(400).json({ ok: false, error: 'ซองของขวัญ TrueMoney นี้ไม่สามารถรับเงินได้แล้ว' });
        return;
      }
      if (Number.isFinite(memberCount) && memberCount > 1) {
        rollbackReservation();
        res.status(400).json({ ok: false, error: 'กรุณาตั้งค่าซองของขวัญ TrueMoney สำหรับผู้รับ 1 คนเท่านั้น' });
        return;
      }

      const redeemUrl = `https://gift.truemoney.com/campaign/vouchers/${encodeURIComponent(voucherCheck.voucherId)}/redeem`;
      const redeemRes = await callTrueMoneyJson(redeemUrl, {
        method: 'POST',
        body: JSON.stringify({
          mobile: receiverPhone,
          voucher_hash: voucherCheck.voucherId,
        }),
      });
      const redeemCode = String(redeemRes.data?.status?.code || '');
      if (!redeemRes.ok || redeemCode !== 'SUCCESS') {
        rollbackReservation();
        res.status(400).json({
          ok: false,
          error: `ไม่สามารถรับเงินจากซอง TrueMoney ได้ (${redeemCode || `HTTP ${redeemRes.status}`})`,
        });
        return;
      }

      const redeemedAmountBaht = Number(
        redeemRes.data?.data?.my_ticket?.amount_baht ??
          redeemRes.data?.data?.voucher?.redeemed_amount_baht ??
          redeemRes.data?.data?.voucher?.amount_baht ??
          0,
      );
      if (!Number.isFinite(redeemedAmountBaht) || redeemedAmountBaht < item.priceBaht) {
        rollbackReservation();
        res.status(400).json({
          ok: false,
          error: `ยอดเงินจริงในซอง (฿${Number.isFinite(redeemedAmountBaht) ? redeemedAmountBaht : 0}) น้อยกว่าราคาสินค้า (฿${item.priceBaht.toLocaleString()})`,
        });
        return;
      }

      const slipAnalysis = await inspectSlipWithGemini(slipCheck.base64Data, slipCheck.mimeType);
      if (slipAnalysis.checked) {
        if (!slipAnalysis.isTrueMoneySlip) {
          rollbackReservation();
          res.status(400).json({
            ok: false,
            error: slipAnalysis.reason || 'ภาพที่แนบไม่พบข้อมูลสลิปหรือหลักฐานการทำรายการ TrueMoney Wallet',
          });
          return;
        }
        if (slipAnalysis.amountBaht > 0 && slipAnalysis.amountBaht < item.priceBaht) {
          rollbackReservation();
          res.status(400).json({
            ok: false,
            error: `ยอดเงินในสลิป (฿${slipAnalysis.amountBaht}) น้อยกว่าราคาสินค้า (฿${item.priceBaht.toLocaleString()})`,
          });
          return;
        }
        if (slipAnalysis.transactionRef) {
          const normRef = slipAnalysis.transactionRef.toUpperCase();
          if (usedTxRefs.has(normRef)) {
            rollbackReservation();
            res.status(409).json({
              ok: false,
              error: 'เลขอ้างอิงสลิปนี้ถูกใช้งานไปแล้ว กรุณาแนบสลิปของรายการใหม่',
            });
            return;
          }
          reservedTxRef = normRef;
          usedTxRefs.add(normRef);
        }
      }

      const orderId = `TM_${Date.now().toString(36).toUpperCase()}_${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      res.json({
        ok: true,
        receipt: {
          orderId,
          itemId: item.id,
          itemName: item.name,
          amountBaht: redeemedAmountBaht,
          voucherId: voucherCheck.voucherId,
          verifiedAt: Date.now(),
          txRef: reservedTxRef || undefined,
        },
        item: {
          id: item.id,
          name: item.name,
          grantMoney: item.grantMoney ?? 0,
        },
      });
    } catch (err) {
      rollbackReservation();
      console.error('[Shop] TrueMoney verification error:', err);
      res.status(502).json({
        ok: false,
        error: 'เกิดข้อผิดพลาดในการเชื่อมต่อระบบตรวจสอบซอง TrueMoney กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  app.get('/api/servers', (_req, res) => {
    res.json({ servers: listAllServers() });
  });

  app.post('/api/servers', (req, res) => {
    const parsed = sanitizeServerCreatePayload(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.reason });
      return;
    }
    const slugBase = parsed.cfg.serverName
      .toLowerCase()
      .replace(/[^a-z0-9ก-๙]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 16) || 'srv';
    const id = typeof req.body?.id === 'string' && req.body.id.trim()
      ? req.body.id.trim().slice(0, 32)
      : `${slugBase}-${Date.now().toString(36).slice(-4)}`;

    const cfg: CustomServerConfig = {
      id,
      ...parsed.cfg,
      createdAt: Date.now(),
    };
    serverConfigs.set(id, cfg);
    getOrCreateRoom(id);
    const summary = toPublicServerSummary(cfg);
    res.status(201).json({ server: summary, servers: listAllServers() });
  });

  // Sound System Teams / Clans API
  app.get('/api/teams', (_req, res) => {
    res.json({ teams: listAllTeams() });
  });

  app.get('/api/teams/:id', (req, res) => {
    const teamId = String(req.params.id || '').trim().toUpperCase();
    const team = teams.get(teamId);
    if (!team) {
      res.status(404).json({ ok: false, error: 'ไม่พบทีมที่ค้นหา' });
      return;
    }
    const viewerClientId = typeof req.query.clientId === 'string' ? req.query.clientId.trim().slice(0, 48) : undefined;
    const isBanned = Boolean(viewerClientId && team.bannedMembers.has(viewerClientId));
    res.json({
      ok: true,
      team: toTeamDetail(team, viewerClientId),
      isBanned,
    });
  });

  app.post('/api/teams', (req, res) => {
    const body = req.body ?? {};
    const ownerClientId = typeof body.ownerClientId === 'string' ? body.ownerClientId.trim().slice(0, 48) : '';
    const ownerName =
      typeof body.ownerName === 'string' && body.ownerName.trim()
        ? body.ownerName.trim().slice(0, 24)
        : 'หัวหน้าทีม';
    if (!ownerClientId) {
      res.status(400).json({ ok: false, error: 'ไม่พบรหัสผู้สร้างทีม' });
      return;
    }
    const paidFee = Number(body.paidFee ?? 0);
    if (!Number.isFinite(paidFee) || paidFee < TEAM_CREATION_FEE) {
      res.status(400).json({
        ok: false,
        error: `ต้องชำระค่าสร้างทีม ฿${TEAM_CREATION_FEE.toLocaleString()}`,
      });
      return;
    }
    const parsed = validateTeamCreateInput({
      name: body.name,
      password: body.password,
      discordUrl: body.discordUrl,
      visibility: body.visibility,
      logoDataUrl: body.logoDataUrl,
      maxMembers: body.maxMembers,
    });
    if (!parsed.ok) {
      res.status(400).json({ ok: false, error: parsed.reason });
      return;
    }

    const id = generateTeamId();
    const pwdInfo = parsed.data.password
      ? hashTeamPassword(parsed.data.password)
      : { salt: '', hash: '' };

    const ownerEntry: TeamMemberEntry = {
      clientId: ownerClientId,
      name: ownerName,
      role: 'owner',
      joinedAt: Date.now(),
      timedOutUntil: null,
      suspendedUntil: null,
      isOnline: true,
    };

    const record: ServerTeamRecord = {
      id,
      name: parsed.data.name,
      visibility: parsed.data.visibility,
      passwordSalt: pwdInfo.salt,
      passwordHash: pwdInfo.hash,
      discordUrl: parsed.data.discordUrl,
      logoDataUrl: parsed.data.logoDataUrl,
      maxMembers: parsed.data.maxMembers,
      ownerClientId,
      ownerName,
      createdAt: Date.now(),
      members: new Map([[ownerClientId, ownerEntry]]),
      bannedMembers: new Map(),
      chat: [],
    };
    appendTeamSystemMessage(record, `${ownerName} ได้ก่อตั้งทีม "${record.name}" (รับสูงสุด ${record.maxMembers} คน)`);
    teams.set(id, record);
    broadcastTeamsUpdated(id);

    res.status(201).json({
      ok: true,
      team: toTeamDetail(record, ownerClientId),
      teams: listAllTeams(),
      actorToken: signTeamActorToken(ownerClientId),
    });
  });

  app.post('/api/teams/:id/join', (req, res) => {
    const teamId = String(req.params.id || '').trim().toUpperCase();
    const team = teams.get(teamId);
    if (!team) {
      res.status(404).json({ ok: false, error: 'ไม่พบทีมหรือทีมถูกยุบไปแล้ว' });
      return;
    }
    const body = req.body ?? {};
    const clientId = typeof body.clientId === 'string' ? body.clientId.trim().slice(0, 48) : '';
    const memberName =
      typeof body.name === 'string' && body.name.trim()
        ? body.name.trim().slice(0, 24)
        : 'สมาชิก';
    if (!clientId) {
      res.status(400).json({ ok: false, error: 'ไม่พบรหัสผู้เล่น' });
      return;
    }
    if (team.bannedMembers.has(clientId)) {
      res.status(403).json({ ok: false, error: 'คุณถูกแบนออกจากทีมนี้แล้ว ไม่สามารถเข้าร่วมได้' });
      return;
    }

    const existing = team.members.get(clientId);
    if (!existing) {
      if (team.members.size >= team.maxMembers) {
        res.status(409).json({
          ok: false,
          error: `ทีม "${team.name}" มีสมาชิกเต็มแล้ว (${team.members.size}/${team.maxMembers})`,
        });
        return;
      }
      if (team.passwordHash) {
        const pwd = typeof body.password === 'string' ? body.password.trim() : '';
        if (!verifyTeamPassword(pwd, team.passwordSalt, team.passwordHash)) {
          res.status(401).json({ ok: false, error: 'รหัสผ่านทีมไม่ถูกต้อง กรุณาลองใหม่' });
          return;
        }
      }
      team.members.set(clientId, {
        clientId,
        name: memberName,
        role: 'member',
        joinedAt: Date.now(),
        timedOutUntil: null,
        suspendedUntil: null,
        isOnline: true,
      });
      const sysMsg = appendTeamSystemMessage(team, `${memberName} เข้าร่วมทีมแล้ว`);
      broadcastAll({ type: 'team:chat_message', teamId, message: sysMsg });
    } else {
      existing.name = memberName;
    }

    broadcastTeamsUpdated(teamId);
    res.json({
      ok: true,
      team: toTeamDetail(team, clientId),
      teams: listAllTeams(),
      actorToken: signTeamActorToken(clientId),
    });
  });

  app.post('/api/teams/:id/leave', (req, res) => {
    const teamId = String(req.params.id || '').trim().toUpperCase();
    const team = teams.get(teamId);
    if (!team) {
      res.status(404).json({ ok: false, error: 'ไม่พบทีม' });
      return;
    }
    const body = req.body ?? {};
    const clientId = typeof body.clientId === 'string' ? body.clientId.trim().slice(0, 48) : '';
    const headerToken = req.headers['x-team-actor-token'] ?? body.actorToken;
    if (!verifyTeamActorToken(clientId, headerToken)) {
      res.status(401).json({ ok: false, error: 'ยืนยันตัวตนผู้เล่นไม่สำเร็จ' });
      return;
    }
    const existing = team.members.get(clientId);
    if (!existing) {
      res.status(404).json({ ok: false, error: 'คุณไม่ได้อยู่ในทีมนี้' });
      return;
    }
    team.members.delete(clientId);
    if (team.members.size === 0) {
      teams.delete(teamId);
      broadcastAll({ type: 'team:disbanded', teamId });
      broadcastTeamsUpdated();
      res.json({ ok: true, disbanded: true, teams: listAllTeams() });
      return;
    }
    if (existing.role === 'owner') {
      const remaining = Array.from(team.members.values()).sort(
        (a, b) => (a.role === 'admin' ? 0 : 1) - (b.role === 'admin' ? 0 : 1) || a.joinedAt - b.joinedAt,
      );
      const nextOwner = remaining[0];
      nextOwner.role = 'owner';
      team.ownerClientId = nextOwner.clientId;
      team.ownerName = nextOwner.name;
      const sysMsg = appendTeamSystemMessage(team, `${nextOwner.name} รับตำแหน่งเจ้าของกลุ่มต่อจาก ${existing.name}`);
      broadcastAll({ type: 'team:chat_message', teamId, message: sysMsg });
    } else {
      const sysMsg = appendTeamSystemMessage(team, `${existing.name} ออกจากทีมแล้ว`);
      broadcastAll({ type: 'team:chat_message', teamId, message: sysMsg });
    }
    broadcastTeamsUpdated(teamId);
    res.json({ ok: true, disbanded: false, teams: listAllTeams() });
  });

  app.post('/api/teams/:id/moderate', (req, res) => {
    const teamId = String(req.params.id || '').trim().toUpperCase();
    const team = teams.get(teamId);
    if (!team) {
      res.status(404).json({ ok: false, error: 'ไม่พบทีม' });
      return;
    }
    const body = req.body ?? {};
    const actorClientId = typeof body.actorClientId === 'string' ? body.actorClientId.trim().slice(0, 48) : '';
    const targetClientId = typeof body.targetClientId === 'string' ? body.targetClientId.trim().slice(0, 48) : '';
    const action = body.action as TeamModerationAction;
    const headerToken = req.headers['x-team-actor-token'] ?? body.actorToken;
    if (!verifyTeamActorToken(actorClientId, headerToken)) {
      res.status(401).json({ ok: false, error: 'ไม่มีสิทธิ์ดำเนินการ (โทเค็นไม่ถูกต้อง)' });
      return;
    }
    const actor = team.members.get(actorClientId);
    if (!actor) {
      res.status(403).json({ ok: false, error: 'คุณไม่ได้เป็นสมาชิกของทีมนี้' });
      return;
    }

    const target = team.members.get(targetClientId);
    const allowed = canModerateTarget(
      actor.role,
      target?.role ?? null,
      action,
      targetClientId === actorClientId,
    );
    if (!allowed) {
      res.status(403).json({ ok: false, error: 'บทบาทของคุณไม่มีสิทธิ์จัดการสมาชิกคนนี้' });
      return;
    }

    const now = Date.now();
    let auditText = '';

    switch (action) {
      case 'timeout': {
        if (!target) break;
        const durationSec = Math.max(30, Math.min(86_400, Math.round(Number(body.durationSec) || 300)));
        target.timedOutUntil = now + durationSec * 1000;
        auditText = `${actor.name} ตั้งหมดเวลาพิมพ์แชทให้ ${target.name} (${Math.round(durationSec / 60)} นาที)`;
        break;
      }
      case 'untimeout': {
        if (!target) break;
        target.timedOutUntil = null;
        auditText = `${actor.name} ยกเลิกสถานะหมดเวลาของ ${target.name}`;
        break;
      }
      case 'suspend': {
        if (!target) break;
        const durationSec = Math.max(60, Math.min(604_800, Math.round(Number(body.durationSec) || 86_400)));
        target.suspendedUntil = now + durationSec * 1000;
        auditText = `${actor.name} ระงับการใช้งานของ ${target.name}`;
        break;
      }
      case 'unsuspend': {
        if (!target) break;
        target.suspendedUntil = null;
        auditText = `${actor.name} ปลดระงับให้ ${target.name} แล้ว`;
        break;
      }
      case 'ban': {
        if (!target) break;
        team.members.delete(targetClientId);
        team.bannedMembers.set(targetClientId, {
          clientId: targetClientId,
          name: target.name,
          bannedAt: now,
          bannedBy: actor.name,
        });
        auditText = `${actor.name} แบน ${target.name} ออกจากทีม`;
        break;
      }
      case 'unban': {
        const banned = team.bannedMembers.get(targetClientId);
        if (!banned) {
          res.status(404).json({ ok: false, error: 'ไม่พบรายชื่อผู้ถูกแบน' });
          return;
        }
        team.bannedMembers.delete(targetClientId);
        auditText = `${actor.name} ปลดแบนให้ ${banned.name} แล้ว`;
        break;
      }
      case 'promote_admin': {
        if (!target) break;
        target.role = 'admin';
        auditText = `${actor.name} แต่งตั้ง ${target.name} เป็นแอดมินทีม`;
        break;
      }
      case 'demote_admin': {
        if (!target) break;
        target.role = 'member';
        auditText = `${actor.name} ปลด ${target.name} ออกจากตำแหน่งแอดมิน`;
        break;
      }
      default: {
        res.status(400).json({ ok: false, error: 'คำสั่งจัดการสมาชิกไม่ถูกต้อง' });
        return;
      }
    }

    if (auditText) {
      const sysMsg = appendTeamSystemMessage(team, auditText);
      broadcastAll({ type: 'team:chat_message', teamId, message: sysMsg });
    }
    broadcastTeamsUpdated(teamId);
    res.json({ ok: true, team: toTeamDetail(team, actorClientId), teams: listAllTeams() });
  });

  app.post('/api/teams/:id/chat', (req, res) => {
    const teamId = String(req.params.id || '').trim().toUpperCase();
    const team = teams.get(teamId);
    if (!team) {
      res.status(404).json({ ok: false, error: 'ไม่พบทีม' });
      return;
    }
    const body = req.body ?? {};
    const clientId = typeof body.clientId === 'string' ? body.clientId.trim().slice(0, 48) : '';
    const headerToken = req.headers['x-team-actor-token'] ?? body.actorToken;
    if (!verifyTeamActorToken(clientId, headerToken)) {
      res.status(401).json({ ok: false, error: 'ยืนยันตัวตนไม่สำเร็จ' });
      return;
    }
    const member = team.members.get(clientId);
    if (!member) {
      res.status(403).json({ ok: false, error: 'ต้องเข้าร่วมทีมก่อนจึงจะพิมพ์แชทได้' });
      return;
    }
    const blockState = isMemberChatBlocked(member, Date.now());
    if (blockState.blocked) {
      res.status(403).json({
        ok: false,
        reason: blockState.reason,
        remainingSec: blockState.remainingSec,
        error:
          blockState.reason === 'suspended'
            ? 'บัญชีของคุณถูกระงับชั่วคราวในทีมนี้'
            : `คุณติดสถานะหมดเวลาพิมพ์แชท (เหลือ ${blockState.remainingSec ?? 0} วินาที)`,
      });
      return;
    }
    const rawCleanText = typeof body.text === 'string' ? body.text.replace(/[\r\n]+/g, ' ').trim().slice(0, 240) : '';
    const cleanText = maskProfanityText(rawCleanText);
    if (!cleanText) {
      res.status(400).json({ ok: false, error: 'กรุณาพิมพ์ข้อความก่อนส่ง' });
      return;
    }
    const chatMsg: TeamChatMessage = {
      id: `tmsg_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      teamId,
      senderClientId: clientId,
      senderName: member.name,
      senderRole: member.role,
      text: cleanText,
      timestamp: Date.now(),
    };
    team.chat.push(chatMsg);
    if (team.chat.length > 120) team.chat.shift();
    broadcastAll({ type: 'team:chat_message', teamId, message: chatMsg });
    broadcastAll({ type: 'team:updated', teamId });
    res.json({ ok: true, message: chatMsg, team: toTeamDetail(team, clientId) });
  });

  app.delete('/api/teams/:id', (req, res) => {
    const teamId = String(req.params.id || '').trim().toUpperCase();
    const team = teams.get(teamId);
    if (!team) {
      res.status(404).json({ ok: false, error: 'ไม่พบทีม' });
      return;
    }
    const body = req.body ?? {};
    const clientId = typeof body.clientId === 'string' ? body.clientId.trim().slice(0, 48) : '';
    const headerToken = req.headers['x-team-actor-token'] ?? body.actorToken;
    if (!verifyTeamActorToken(clientId, headerToken)) {
      res.status(401).json({ ok: false, error: 'ยืนยันตัวตนไม่สำเร็จ' });
      return;
    }
    const actor = team.members.get(clientId);
    if (!actor || actor.role !== 'owner') {
      res.status(403).json({ ok: false, error: 'เฉพาะเจ้าของทีมเท่านั้นที่ยุบทีมได้' });
      return;
    }
    teams.delete(teamId);
    broadcastAll({ type: 'team:disbanded', teamId });
    broadcastTeamsUpdated();
    res.json({ ok: true, teams: listAllTeams() });
  });

  const restartStateFile = path.resolve(__dirname, '.data', 'server-restart-state.json');
  const loadPersistedRestartState = (): ServerRestartState => {
    const now = Date.now();
    try {
      if (fs.existsSync(restartStateFile)) {
        const raw = JSON.parse(fs.readFileSync(restartStateFile, 'utf8'));
        return reconcileServerRestartStateOnLoad(raw, now);
      }
    } catch {
      // fall through to fresh cycle
    }
    return createServerRestartCycle(now);
  };
  const savePersistedRestartState = (state: ServerRestartState): void => {
    try {
      fs.mkdirSync(path.dirname(restartStateFile), { recursive: true });
      fs.writeFileSync(restartStateFile, JSON.stringify(state), 'utf8');
    } catch {
      // ignore read-only disk environments safely
    }
  };
  let restartState: ServerRestartState = loadPersistedRestartState();
  savePersistedRestartState(restartState);
  app.get('/api/server-restart', (_req, res) => {
    res.json({ ok: true, state: restartState });
  });

  const publicDir = path.resolve(__dirname, 'public');
  const distDir = path.resolve(__dirname, 'dist');
  const distIndexHtml = path.join(distDir, 'index.html');
  app.use(express.static(publicDir));

  if (IS_PROD || (process.env.USE_VITE_DEV_MIDDLEWARE !== 'true' && fs.existsSync(distIndexHtml))) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(distIndexHtml);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);
  server.on('error', (err) => {
    console.error('[SoundSystem2] HTTP server error:', err);
  });

  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 2 * 1024 * 1024,
  });
  wss.on('error', (err) => {
    console.error('[SoundSystem2] WebSocketServer error:', err);
  });

  wss.on('connection', (ws: WebSocket) => {
    const playerId = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    let currentRoomId = 'wat-khok-nao-1';
    const colors = ['#f59e0b', '#38bdf8', '#22c55e', '#f43f5e', '#a855f7', '#eab308'];
    const assignedColor = colors[Math.floor(Math.random() * colors.length)];

    socketToMeta.set(ws, { playerId, clientId: playerId, room: currentRoomId, isAlive: true });
    playerSockets.set(playerId, ws);

    ws.on('error', () => {
      // Prevent unhandled socket errors from crashing the server process
    });

    ws.on('pong', () => {
      const meta = socketToMeta.get(ws);
      if (meta) meta.isAlive = true;
    });

    ws.on('message', (raw) => {
      let msg: any;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      const meta = socketToMeta.get(ws);
      if (!meta) return;

      switch (msg.type) {
        case 'join': {
          const roomName = typeof msg.room === 'string' && msg.room.trim() ? msg.room.trim().slice(0, 32) : DEFAULT_ROOM_ID;
          const playerName = typeof msg.name === 'string' && msg.name.trim() ? msg.name.trim().slice(0, 24) : `Crew_${playerId.slice(-4)}`;
          const clientId =
            typeof msg.clientId === 'string' && msg.clientId.trim()
              ? msg.clientId.trim().slice(0, 48)
              : playerId;

          // If caller included a custom server config and room config doesn't exist yet, register it cleanly
          if (msg.serverConfig && !serverConfigs.has(roomName)) {
            const parsedCfg = sanitizeServerCreatePayload(msg.serverConfig);
            if (parsedCfg.ok) {
              serverConfigs.set(roomName, {
                id: roomName,
                ...parsedCfg.cfg,
                ownerName: playerName,
                createdAt: Date.now(),
              });
            }
          }

          const targetCfg = serverConfigs.get(roomName);
          const targetRoomExisting = rooms.get(roomName);
          if (targetCfg) {
            if (targetCfg.password && String(msg.password ?? '') !== targetCfg.password) {
              sendSafe(ws, {
                type: 'join:error',
                code: 'WRONG_PASSWORD',
                message: 'รหัสผ่านเซิร์ฟเวอร์ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง',
              });
              return;
            }
            const alreadyInside = Boolean(targetRoomExisting?.players.has(playerId));
            if (!alreadyInside && targetRoomExisting && targetRoomExisting.players.size >= targetCfg.maxPlayers) {
              sendSafe(ws, {
                type: 'join:error',
                code: 'ROOM_FULL',
                message: `เซิร์ฟเวอร์ "${targetCfg.serverName}" เต็มแล้ว (${targetCfg.maxPlayers}/${targetCfg.maxPlayers})`,
              });
              return;
            }
          }

          const pendingTimer = emptyRoomTimers.get(roomName);
          if (pendingTimer) {
            clearTimeout(pendingTimer);
            emptyRoomTimers.delete(roomName);
          }

          // Leave old room if switching
          const oldRoom = rooms.get(currentRoomId);
          if (oldRoom && oldRoom.players.has(playerId)) {
            oldRoom.players.delete(playerId);
            if (oldRoom.rigMixers.delete(playerId)) {
              broadcastRoom(currentRoomId, { type: 'rig:mixer_removed', playerId });
            }
            broadcastRoom(currentRoomId, { type: 'player:left', playerId });
          }

          currentRoomId = roomName;
          meta.room = roomName;
          meta.clientId = clientId;
          const room = getOrCreateRoom(roomName);

          // Apply any offline clear/reset requests BEFORE building initial sync snapshot (strictly owner-checked!)
          if (msg.clearRoomIfSolo && room.players.size === 0) {
            room.speakers.clear();
            room.cables.clear();
          } else if (Array.isArray(msg.clearedIds) && msg.clearedIds.length > 0) {
            const removedOwned = new Set<string>();
            for (const rawId of msg.clearedIds) {
              const sid = String(rawId);
              const existing = room.speakers.get(sid);
              if (existing && isServerSpeakerOwner(existing, playerId, clientId, room.players)) {
                room.speakers.delete(sid);
                removedOwned.add(sid);
              }
            }
            if (removedOwned.size > 0) {
              for (const [cid, cable] of room.cables.entries()) {
                if (removedOwned.has(cable.fromId) || removedOwned.has(cable.toId)) {
                  room.cables.delete(cid);
                }
              }
              if (room.players.size > 0) {
                broadcastRoom(roomName, { type: 'speakers:cleared', ids: Array.from(removedOwned) }, playerId);
              }
            }
          }

          // Clean up any zombie (non-OPEN) player entries OR stale half-open prior sockets of the SAME clientId
          // (e.g. mobile APK / browser quick exit + re-enter before TCP heartbeat timeout)
          for (const [otherId] of Array.from(room.players.entries())) {
            if (otherId === playerId) continue;
            const otherSock = playerSockets.get(otherId);
            const otherMeta = otherSock ? socketToMeta.get(otherSock) : undefined;
            const isDeadSocket =
              !otherSock || otherSock.readyState === WebSocket.CLOSED || otherSock.readyState === WebSocket.CLOSING;
            const isSameClientReconnect =
              Boolean(clientId && otherMeta?.clientId && otherMeta.clientId === clientId && otherMeta.room === roomName);

            if (isDeadSocket || isSameClientReconnect) {
              room.players.delete(otherId);
              playerSockets.delete(otherId);
              if (otherSock) {
                socketToMeta.delete(otherSock);
                if (isSameClientReconnect && otherSock.readyState === WebSocket.OPEN) {
                  try {
                    otherSock.terminate();
                  } catch {
                    // Ignore already-closing socket
                  }
                }
              }
              const orphanIds = removePlayerOwnedSpeakersFromRoom(room, otherId);
              if (orphanIds.length > 0 && room.players.size > 0) {
                broadcastRoom(roomName, { type: 'speakers:cleared', ids: orphanIds }, playerId);
              }
              if (room.rigMixers.delete(otherId)) {
                broadcastRoom(roomName, { type: 'rig:mixer_removed', playerId: otherId }, playerId);
              }
              broadcastRoom(roomName, { type: 'player:left', playerId: otherId }, playerId);
            }
          }

          const player: ServerPlayer = {
            id: playerId,
            name: playerName,
            color: assignedColor,
            x: clampFinite(msg.x, -475, 850, 128),
            y: clampFinite(msg.y, -5, 60, 0),
            z: clampFinite(msg.z, -475, 475, 125),
            rotY: clampFinite(msg.rotY, -1000, 1000, Math.PI),
            speed: clampFinite(msg.speed, 0, 30, 0),
            isGrounded: msg.isGrounded === undefined ? true : Boolean(msg.isGrounded),
            speaking: false,
            rainbowNameplate: Boolean(msg.rainbowNameplate),
            vipAura: Boolean(msg.vipAura),
            appearance: msg.appearance ? sanitizeCharacterAppearance(msg.appearance) : undefined,
            holdingPhone: Boolean(msg.holdingPhone),
            phoneCameraFacing: msg.phoneCameraFacing === 'front' ? 'front' : 'back',
            room: roomName,
            lastSeen: Date.now(),
          };
          room.players.set(playerId, player);

          // Send authoritative initial sync including remote mixers, global chat & directory
          sendSafe(ws, {
            type: 'init',
            selfId: playerId,
            room: roomName,
            serverInfo: targetCfg ? toPublicServerSummary(targetCfg) : undefined,
            players: Array.from(room.players.values()),
            speakers: Array.from(room.speakers.values()),
            cables: Array.from(room.cables.values()),
            rigMixers: Array.from(room.rigMixers.values()),
            chat: room.chat.slice(-40),
            globalChat: globalChat.slice(-60),
            onlineDirectory: listOnlineDirectory(),
            weather: room.weather,
            teams: listAllTeams(),
            teamActorToken: signTeamActorToken(clientId),
            serverRestart: restartState,
          });

          broadcastRoom(roomName, { type: 'player:joined', player }, playerId);
          broadcastAll({ type: 'server:directory', players: listOnlineDirectory() });
          break;
        }

        case 'player:move': {
          const room = rooms.get(currentRoomId);
          if (!room) return;
          const p = room.players.get(playerId);
          if (!p) return;
          p.x = clampFinite(msg.x, -475, 850, p.x);
          p.y = clampFinite(msg.y, -5, 60, p.y);
          p.z = clampFinite(msg.z, -475, 475, p.z);
          p.rotY = clampFinite(msg.rotY, -1000, 1000, p.rotY);
          p.speed = clampFinite(msg.speed, 0, 30, 0);
          p.isGrounded = msg.isGrounded === undefined ? true : Boolean(msg.isGrounded);
          p.lastSeen = Date.now();
          broadcastRoom(
            currentRoomId,
            {
              type: 'player:moved',
              id: playerId,
              x: p.x,
              y: p.y,
              z: p.z,
              rotY: p.rotY,
              speed: p.speed,
              isGrounded: p.isGrounded,
            },
            playerId,
          );
          break;
        }

        case 'player:speaking': {
          const room = rooms.get(currentRoomId);
          if (!room) return;
          const p = room.players.get(playerId);
          if (!p) return;
          p.speaking = Boolean(msg.speaking);
          broadcastRoom(currentRoomId, {
            type: 'player:speaking',
            id: playerId,
            speaking: p.speaking,
          });
          break;
        }

        case 'player:rename': {
          const room = rooms.get(currentRoomId);
          if (!room) return;
          const p = room.players.get(playerId);
          if (!p) return;
          const cleanName = String(msg.name || '').trim().slice(0, 24);
          if (!cleanName) return;
          p.name = cleanName;
          broadcastRoom(currentRoomId, {
            type: 'player:renamed',
            id: playerId,
            name: cleanName,
          });
          broadcastAll({ type: 'server:directory', players: listOnlineDirectory() });
          break;
        }

        case 'player:cosmetics': {
          const room = rooms.get(currentRoomId);
          if (!room) return;
          const p = room.players.get(playerId);
          if (!p) return;
          p.rainbowNameplate = Boolean(msg.rainbowNameplate);
          p.vipAura = Boolean(msg.vipAura);
          broadcastRoom(currentRoomId, {
            type: 'player:cosmetics_updated',
            id: playerId,
            rainbowNameplate: p.rainbowNameplate,
            vipAura: p.vipAura,
          });
          break;
        }

        case 'player:appearance': {
          const room = rooms.get(currentRoomId);
          if (!room) return;
          const p = room.players.get(playerId);
          if (!p) return;
          const cleanAppearance = sanitizeCharacterAppearance(msg.appearance);
          p.appearance = cleanAppearance;
          broadcastRoom(
            currentRoomId,
            {
              type: 'player:appearance_updated',
              id: playerId,
              appearance: cleanAppearance,
            },
            playerId,
          );
          break;
        }

        case 'player:phone': {
          const room = rooms.get(currentRoomId);
          if (!room) return;
          const p = room.players.get(playerId);
          if (!p) return;
          p.holdingPhone = Boolean(msg.holdingPhone);
          p.phoneCameraFacing = msg.phoneCameraFacing === 'front' ? 'front' : 'back';
          broadcastRoom(
            currentRoomId,
            {
              type: 'player:phone',
              id: playerId,
              holdingPhone: p.holdingPhone,
              phoneCameraFacing: p.phoneCameraFacing,
            },
            playerId,
          );
          break;
        }

        case 'speaker:add': {
          const room = rooms.get(currentRoomId);
          if (!room || !msg.speaker?.id) return;
          if (room.speakers.size > 240) return; // Server stability guard
          const speakerId = String(msg.speaker.id);
          if (room.speakers.has(speakerId)) return; // Idempotent & anti-hijack guard
          const rawClientId = typeof msg.speaker.clientId === 'string' ? msg.speaker.clientId.trim() : '';
          const rawOwnerId = typeof msg.speaker.ownerId === 'string' ? msg.speaker.ownerId.trim() : '';
          if (rawClientId && meta.clientId && rawClientId !== meta.clientId) {
            // Never allow one client to copy or re-upload another player's speaker as its own
            return;
          }
          if (
            rawOwnerId &&
            rawOwnerId !== 'local' &&
            rawOwnerId !== playerId &&
            (!rawClientId || rawClientId !== meta.clientId)
          ) {
            // Reject foreign session ownerId unless explicitly authenticated by matching persistent clientId
            return;
          }
          const catalogId = String(msg.speaker.catalogId);
          const speaker: ServerSpeaker = {
            id: speakerId,
            ownerId: playerId,
            clientId: meta.clientId,
            catalogId,
            x: Number(msg.speaker.x) || 0,
            y: Number(msg.speaker.y) || 0,
            z: Number(msg.speaker.z) || 0,
            rotY: Number(msg.speaker.rotY) || 0,
            scaleX: typeof msg.speaker.scaleX === 'number' && Number.isFinite(msg.speaker.scaleX) ? msg.speaker.scaleX : undefined,
            scaleY: typeof msg.speaker.scaleY === 'number' && Number.isFinite(msg.speaker.scaleY) ? msg.speaker.scaleY : undefined,
            scaleZ: typeof msg.speaker.scaleZ === 'number' && Number.isFinite(msg.speaker.scaleZ) ? msg.speaker.scaleZ : undefined,
            customScreenImage:
              catalogId === 'deco_outdoor_cinema_screen'
                ? sanitizeServerCinemaImageUrl(msg.speaker.customScreenImage)
                : undefined,
            customSignText:
              catalogId === 'deco_led_marquee_sign'
                ? sanitizeServerLedSignText(msg.speaker.customSignText)
                : undefined,
            ledSignMode:
              catalogId === 'deco_led_marquee_sign'
                ? sanitizeServerLedSignMode(msg.speaker.ledSignMode)
                : undefined,
            ampBands:
              catalogId.startsWith('amp_') || Array.isArray(msg.speaker.ampBands)
                ? sanitizeServerAmpBands(msg.speaker.ampBands)
                : undefined,
          };
          room.speakers.set(speaker.id, speaker);
          broadcastRoom(currentRoomId, { type: 'speaker:added', speaker }, playerId);
          break;
        }

        case 'speaker:update': {
          const room = rooms.get(currentRoomId);
          if (!room || !msg.speaker?.id) return;
          const existing = room.speakers.get(msg.speaker.id);
          if (!existing) return;
          if (!isServerSpeakerOwner(existing, playerId, meta.clientId, room.players)) {
            sendSafe(ws, {
              type: 'speaker:error',
              code: 'NOT_OWNER',
              message:
                existing.catalogId === 'deco_outdoor_cinema_screen'
                  ? 'เฉพาะเจ้าของจอหนังกลางแปลงเท่านั้นที่เปลี่ยนภาพหรือแก้ไขได้'
                  : 'เฉพาะเจ้าของอุปกรณ์เท่านั้นที่แก้ไขได้',
            });
            return;
          }
          existing.x = clampFinite(msg.speaker.x, -475, 850, existing.x);
          existing.y = clampFinite(msg.speaker.y, -5, 60, existing.y);
          existing.z = clampFinite(msg.speaker.z, -475, 475, existing.z);
          existing.rotY = finiteOr(msg.speaker.rotY, existing.rotY);
          if (typeof msg.speaker.scaleX === 'number' && Number.isFinite(msg.speaker.scaleX)) {
            existing.scaleX = msg.speaker.scaleX;
          }
          if (typeof msg.speaker.scaleY === 'number' && Number.isFinite(msg.speaker.scaleY)) {
            existing.scaleY = msg.speaker.scaleY;
          }
          if (typeof msg.speaker.scaleZ === 'number' && Number.isFinite(msg.speaker.scaleZ)) {
            existing.scaleZ = msg.speaker.scaleZ;
          }
          if (existing.catalogId === 'deco_outdoor_cinema_screen' && 'customScreenImage' in msg.speaker) {
            existing.customScreenImage = sanitizeServerCinemaImageUrl(msg.speaker.customScreenImage);
          }
          if (existing.catalogId === 'deco_led_marquee_sign') {
            if ('customSignText' in msg.speaker) {
              existing.customSignText = sanitizeServerLedSignText(msg.speaker.customSignText);
            }
            if ('ledSignMode' in msg.speaker) {
              existing.ledSignMode = sanitizeServerLedSignMode(msg.speaker.ledSignMode);
            }
          }
          if ('ampBands' in msg.speaker) {
            existing.ampBands = sanitizeServerAmpBands(msg.speaker.ampBands);
          }
          broadcastRoom(currentRoomId, { type: 'speaker:updated', speaker: existing }, playerId);
          break;
        }

        case 'speaker:remove': {
          const room = rooms.get(currentRoomId);
          if (!room || !msg.id) return;
          const existing = room.speakers.get(msg.id);
          if (!existing) return;
          if (!isServerSpeakerOwner(existing, playerId, meta.clientId, room.players)) {
            sendSafe(ws, {
              type: 'speaker:error',
              code: 'NOT_OWNER',
              message: 'เฉพาะเจ้าของอุปกรณ์เท่านั้นที่เก็บหรือขายคืนได้',
            });
            return;
          }
          room.speakers.delete(msg.id);
          for (const [cid, cable] of room.cables.entries()) {
            if (cable.fromId === msg.id || cable.toId === msg.id) {
              room.cables.delete(cid);
            }
          }
          broadcastRoom(currentRoomId, { type: 'speaker:removed', id: msg.id }, playerId);
          break;
        }

        case 'speakers:clear': {
          const room = rooms.get(currentRoomId);
          if (!room) return;
          const removedIds = new Set<string>();
          if (msg.clearRoomIfSolo && room.players.size <= 1) {
            for (const sid of room.speakers.keys()) removedIds.add(sid);
            room.speakers.clear();
            room.cables.clear();
          } else {
            const hasExplicitIds = Array.isArray(msg.ids) && msg.ids.length > 0;
            if (hasExplicitIds) {
              for (const rawId of msg.ids) {
                const sid = String(rawId);
                const existing = room.speakers.get(sid);
                if (existing && isServerSpeakerOwner(existing, playerId, meta.clientId, room.players)) {
                  room.speakers.delete(sid);
                  removedIds.add(sid);
                }
              }
            } else {
              for (const [sid, sp] of room.speakers.entries()) {
                if (isServerSpeakerOwner(sp, playerId, meta.clientId, room.players)) {
                  room.speakers.delete(sid);
                  removedIds.add(sid);
                }
              }
            }
            for (const [cid, cable] of room.cables.entries()) {
              if (
                removedIds.has(cable.fromId) ||
                removedIds.has(cable.toId) ||
                (!hasExplicitIds && cable.ownerId === playerId)
              ) {
                room.cables.delete(cid);
              }
            }
          }
          if (removedIds.size > 0) {
            broadcastRoom(currentRoomId, { type: 'speakers:cleared', ids: Array.from(removedIds) }, playerId);
          }
          break;
        }

        case 'speakers:replace_room': {
          const room = rooms.get(currentRoomId);
          if (!room) return;
          const incomingSpeakers = Array.isArray(msg.speakers) ? msg.speakers.slice(0, 240) : [];
          const incomingCables = Array.isArray(msg.cables) ? msg.cables.slice(0, 480) : [];

          if (room.players.size <= 1) {
            room.speakers.clear();
            room.cables.clear();
            for (const rawSp of incomingSpeakers) {
              if (!rawSp?.id || !rawSp?.catalogId) continue;
              const rawClientId = typeof rawSp.clientId === 'string' ? rawSp.clientId.trim() : '';
              const rawOwnerId = typeof rawSp.ownerId === 'string' ? rawSp.ownerId.trim() : '';
              if (rawClientId && meta.clientId && rawClientId !== meta.clientId) {
                // Never allow one client to claim another player's saved/leaked speaker as its own
                continue;
              }
              if (
                rawOwnerId &&
                rawOwnerId !== 'local' &&
                rawOwnerId !== playerId &&
                (!rawClientId || rawClientId !== meta.clientId)
              ) {
                continue;
              }
              const catalogId = String(rawSp.catalogId);
              room.speakers.set(String(rawSp.id), {
                id: String(rawSp.id),
                ownerId: playerId,
                clientId: meta.clientId,
                catalogId,
                x: Number(rawSp.x) || 0,
                y: Number(rawSp.y) || 0,
                z: Number(rawSp.z) || 0,
                rotY: Number(rawSp.rotY) || 0,
                scaleX: typeof rawSp.scaleX === 'number' && Number.isFinite(rawSp.scaleX) ? rawSp.scaleX : undefined,
                scaleY: typeof rawSp.scaleY === 'number' && Number.isFinite(rawSp.scaleY) ? rawSp.scaleY : undefined,
                scaleZ: typeof rawSp.scaleZ === 'number' && Number.isFinite(rawSp.scaleZ) ? rawSp.scaleZ : undefined,
                customScreenImage:
                  catalogId === 'deco_outdoor_cinema_screen'
                    ? sanitizeServerCinemaImageUrl(rawSp.customScreenImage)
                    : undefined,
                customSignText:
                  catalogId === 'deco_led_marquee_sign'
                    ? sanitizeServerLedSignText(rawSp.customSignText)
                    : undefined,
                ledSignMode:
                  catalogId === 'deco_led_marquee_sign'
                    ? sanitizeServerLedSignMode(rawSp.ledSignMode)
                    : undefined,
                ampBands:
                  catalogId.startsWith('amp_') || Array.isArray(rawSp.ampBands)
                    ? sanitizeServerAmpBands(rawSp.ampBands)
                    : undefined,
              });
            }
            for (const rawCab of incomingCables) {
              if (!rawCab?.id || !rawCab?.fromId || !rawCab?.toId) continue;
              if (!room.speakers.has(String(rawCab.fromId)) || !room.speakers.has(String(rawCab.toId))) continue;
              room.cables.set(String(rawCab.id), {
                id: String(rawCab.id),
                fromId: String(rawCab.fromId),
                toId: String(rawCab.toId),
                ownerId: playerId,
              });
            }
          } else {
            // Multiplayer room: replace only this client's speakers
            const removedIds: string[] = [];
            for (const [sid, sp] of room.speakers.entries()) {
              if (isServerSpeakerOwner(sp, playerId, meta.clientId, room.players)) {
                room.speakers.delete(sid);
                removedIds.push(sid);
              }
            }
            const removedSet = new Set(removedIds);
            for (const [cid, cable] of room.cables.entries()) {
              if (removedSet.has(cable.fromId) || removedSet.has(cable.toId) || cable.ownerId === playerId) {
                room.cables.delete(cid);
              }
            }
            if (removedIds.length > 0) {
              broadcastRoom(currentRoomId, { type: 'speakers:cleared', ids: removedIds }, playerId);
            }
            for (const rawSp of incomingSpeakers) {
              if (!rawSp?.id || !rawSp?.catalogId || room.speakers.size > 240) continue;
              const rawClientId = typeof rawSp.clientId === 'string' ? rawSp.clientId.trim() : '';
              const rawOwnerId = typeof rawSp.ownerId === 'string' ? rawSp.ownerId.trim() : '';
              if (rawClientId && meta.clientId && rawClientId !== meta.clientId) {
                continue;
              }
              if (
                rawOwnerId &&
                rawOwnerId !== 'local' &&
                rawOwnerId !== playerId &&
                (!rawClientId || rawClientId !== meta.clientId)
              ) {
                continue;
              }
              const existingForeign = room.speakers.get(String(rawSp.id));
              if (existingForeign && !isServerSpeakerOwner(existingForeign, playerId, meta.clientId, room.players)) {
                continue;
              }
              const catalogId = String(rawSp.catalogId);
              const sp: ServerSpeaker = {
                id: String(rawSp.id),
                ownerId: playerId,
                clientId: meta.clientId,
                catalogId,
                x: clampFinite(rawSp.x, -475, 850, 0),
                y: clampFinite(rawSp.y, -5, 60, 0),
                z: clampFinite(rawSp.z, -475, 475, 0),
                rotY: finiteOr(rawSp.rotY, 0),
                scaleX: typeof rawSp.scaleX === 'number' && Number.isFinite(rawSp.scaleX) ? rawSp.scaleX : undefined,
                scaleY: typeof rawSp.scaleY === 'number' && Number.isFinite(rawSp.scaleY) ? rawSp.scaleY : undefined,
                scaleZ: typeof rawSp.scaleZ === 'number' && Number.isFinite(rawSp.scaleZ) ? rawSp.scaleZ : undefined,
                customScreenImage:
                  catalogId === 'deco_outdoor_cinema_screen'
                    ? sanitizeServerCinemaImageUrl(rawSp.customScreenImage)
                    : undefined,
                customSignText:
                  catalogId === 'deco_led_marquee_sign'
                    ? sanitizeServerLedSignText(rawSp.customSignText)
                    : undefined,
                ledSignMode:
                  catalogId === 'deco_led_marquee_sign'
                    ? sanitizeServerLedSignMode(rawSp.ledSignMode)
                    : undefined,
                ampBands:
                  catalogId.startsWith('amp_') || Array.isArray(rawSp.ampBands)
                    ? sanitizeServerAmpBands(rawSp.ampBands)
                    : undefined,
              };
              room.speakers.set(sp.id, sp);
              broadcastRoom(currentRoomId, { type: 'speaker:added', speaker: sp }, playerId);
            }
            for (const rawCab of incomingCables) {
              if (!rawCab?.id || !rawCab?.fromId || !rawCab?.toId) continue;
              if (!room.speakers.has(String(rawCab.fromId)) || !room.speakers.has(String(rawCab.toId))) continue;
              const cab: ServerCable = {
                id: String(rawCab.id),
                fromId: String(rawCab.fromId),
                toId: String(rawCab.toId),
                ownerId: playerId,
              };
              room.cables.set(cab.id, cab);
              broadcastRoom(currentRoomId, { type: 'cable:added', cable: cab }, playerId);
            }
          }
          break;
        }

        case 'cable:add': {
          const room = rooms.get(currentRoomId);
          if (!room || !msg.cable?.id) return;
          if (room.cables.has(msg.cable.id)) return;
          const fromSp = room.speakers.get(String(msg.cable.fromId));
          const toSp = room.speakers.get(String(msg.cable.toId));
          if (!fromSp || !toSp) return;
          if (
            !isServerSpeakerOwner(fromSp, playerId, meta.clientId, room.players) ||
            !isServerSpeakerOwner(toSp, playerId, meta.clientId, room.players)
          ) {
            return;
          }
          const cable: ServerCable = {
            id: String(msg.cable.id),
            fromId: String(msg.cable.fromId),
            toId: String(msg.cable.toId),
            ownerId: playerId,
          };
          room.cables.set(cable.id, cable);
          broadcastRoom(currentRoomId, { type: 'cable:added', cable }, playerId);
          break;
        }

        case 'chat:send': {
          const room = rooms.get(currentRoomId);
          if (!room || typeof msg.text !== 'string') return;
          const rawClean = msg.text.trim().slice(0, 200);
          const clean = maskProfanityText(rawClean);
          if (!clean) return;
          const sender = room.players.get(playerId);
          const scope = msg.scope === 'global' ? 'global' : 'room';
          const cfg = serverConfigs.get(currentRoomId);
          const chatMsg: ChatMessage = {
            id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            senderId: playerId,
            senderName: sender?.name || 'Crew',
            text: clean,
            timestamp: Date.now(),
            scope,
            roomId: currentRoomId,
            roomName: cfg?.serverName || currentRoomId,
          };
          if (scope === 'global') {
            globalChat.push(chatMsg);
            if (globalChat.length > 100) globalChat.shift();
            broadcastAll({ type: 'chat:global_message', message: chatMsg });
          } else {
            room.chat.push(chatMsg);
            if (room.chat.length > 80) room.chat.shift();
            broadcastRoom(currentRoomId, { type: 'chat:message', message: chatMsg });
          }
          break;
        }

        case 'weather:set': {
          const room = rooms.get(currentRoomId);
          if (!room || typeof msg.weather !== 'string') return;
          room.weather = msg.weather;
          broadcastRoom(currentRoomId, { type: 'weather:changed', weather: room.weather }, playerId);
          break;
        }

        case 'rig:mixer_sync': {
          const room = rooms.get(currentRoomId);
          if (!room) return;
          const player = room.players.get(playerId);
          if (!player) return;
          const rigState: ServerRemoteRigState = {
            playerId,
            playerName: player.name,
            mixer: sanitizeMixerPayload(msg.mixer),
            updatedAt: Date.now(),
          };
          room.rigMixers.set(playerId, rigState);
          broadcastRoom(currentRoomId, { type: 'rig:mixer_updated', rig: rigState }, playerId);
          break;
        }

        case 'server:list': {
          sendSafe(ws, { type: 'server:list', servers: listAllServers() });
          break;
        }

        case 'server:create': {
          const parsedCfg = sanitizeServerCreatePayload(msg.config);
          if (!parsedCfg.ok) {
            sendSafe(ws, { type: 'join:error', code: 'INVALID_SERVER', message: parsedCfg.reason });
            return;
          }
          const slugBase = parsedCfg.cfg.serverName
            .toLowerCase()
            .replace(/[^a-z0-9ก-๙]+/gi, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 16) || 'srv';
          const serverId = typeof msg.config?.id === 'string' && msg.config.id.trim()
            ? msg.config.id.trim().slice(0, 32)
            : `${slugBase}-${Date.now().toString(36).slice(-4)}`;
          const cfg: CustomServerConfig = {
            id: serverId,
            ...parsedCfg.cfg,
            createdAt: Date.now(),
          };
          serverConfigs.set(serverId, cfg);
          getOrCreateRoom(serverId);
          sendSafe(ws, { type: 'server:created', server: toPublicServerSummary(cfg), servers: listAllServers() });
          break;
        }

        // WebRTC Voice Chat signaling relay
        case 'rtc:signal': {
          const targetId = String(msg.targetId || '');
          const targetSock = playerSockets.get(targetId);
          if (targetSock && targetSock.readyState === WebSocket.OPEN) {
            sendSafe(targetSock, {
              type: 'rtc:signal',
              fromId: playerId,
              signal: msg.signal,
            });
          }
          break;
        }

        default:
          break;
      }
    });

    ws.on('close', () => {
      const meta = socketToMeta.get(ws);
      socketToMeta.delete(ws);
      playerSockets.delete(playerId);
      if (meta) {
        const room = rooms.get(meta.room);
        if (room) {
          room.players.delete(playerId);
          const removedIds = removePlayerOwnedSpeakersFromRoom(room, playerId);
          if (removedIds.length > 0 && room.players.size > 0) {
            broadcastRoom(meta.room, { type: 'speakers:cleared', ids: removedIds });
          }
          if (room.rigMixers.delete(playerId)) {
            broadcastRoom(meta.room, { type: 'rig:mixer_removed', playerId });
          }
          broadcastRoom(meta.room, { type: 'player:left', playerId });
          broadcastAll({ type: 'server:directory', players: listOnlineDirectory() });
          if (room.players.size === 0) {
            const isCustomServer = serverConfigs.has(meta.room) && meta.room !== DEFAULT_ROOM_ID;
            if (room.speakers.size === 0 && !isCustomServer) {
              rooms.delete(meta.room);
            } else if (!emptyRoomTimers.has(meta.room)) {
              const roomKey = meta.room;
              const retentionMs = isCustomServer ? 30 * 60_000 : 10_000;
              const timer = setTimeout(() => {
                emptyRoomTimers.delete(roomKey);
                const r = rooms.get(roomKey);
                if (r && r.players.size === 0) {
                  rooms.delete(roomKey);
                  if (roomKey !== DEFAULT_ROOM_ID) {
                    serverConfigs.delete(roomKey);
                  }
                }
              }, retentionMs);
              emptyRoomTimers.set(roomKey, timer);
            }
          }
        }
      }
    });
  });

  // Heartbeat interval to drop dead sockets cleanly and keep server stable
  const heartbeat = setInterval(() => {
    for (const [ws, meta] of socketToMeta.entries()) {
      if (!meta.isAlive) {
        ws.terminate();
        continue;
      }
      meta.isAlive = false;
      ws.ping();
    }
  }, 25000);

  const restartTimer = setInterval(() => {
    const now = Date.now();
    const stepped = stepServerRestartState(restartState, now);
    restartState = stepped.next;
    if (stepped.announcedMinute !== null) {
      broadcastAll({
        type: 'server:restart_announce',
        cycleId: restartState.cycleId,
        minutes: stepped.announcedMinute,
        ttsUrl: getRestartTtsUrl(stepped.announcedMinute),
        remainingMs: Math.max(0, restartState.targetAt - now),
      });
    }
    if (stepped.announcedMinute !== null || stepped.enteredMaintenance || stepped.recoveredFromMaintenance) {
      savePersistedRestartState(restartState);
      broadcastAll({
        type: 'server:restart_state',
        state: restartState,
      });
    }
  }, 1000);

  wss.on('close', () => {
    clearInterval(heartbeat);
    clearInterval(restartTimer);
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[SoundSystem2] Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
