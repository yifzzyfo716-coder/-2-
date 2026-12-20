import type {
  CableConnection,
  CharacterAppearance,
  ChatMessage,
  ChatScope,
  CreateServerPayload,
  CreateTeamPayload,
  CustomServerSummary,
  MixerState,
  PhoneCameraFacing,
  PlacedSpeaker,
  RemotePlayerState,
  RemoteRigAudioState,
  ServerOnlinePlayerEntry,
  SoundTeamDetail,
  SoundTeamSummary,
  TeamChatMessage,
  TeamModerationAction,
} from './types';
import { loadCharacterAppearance, sanitizeCharacterAppearance } from './characterRules';
import { maskProfanityText } from './profanityFilter';
import type { ServerRestartMinuteMark, ServerRestartState } from './serverRestart';

export interface MultiplayerCallbacks {
  onStatus: (status: 'connecting' | 'connected' | 'reconnecting') => void;
  onInit: (data: {
    selfId: string;
    room: string;
    serverInfo?: CustomServerSummary;
    players: RemotePlayerState[];
    speakers: PlacedSpeaker[];
    cables: CableConnection[];
    rigMixers?: RemoteRigAudioState[];
    chat: ChatMessage[];
    globalChat?: ChatMessage[];
    onlineDirectory?: ServerOnlinePlayerEntry[];
    weather: string;
    teams?: SoundTeamSummary[];
    teamActorToken?: string;
    serverRestart?: ServerRestartState;
  }) => void;
  onPlayerJoined: (player: RemotePlayerState) => void;
  onPlayerMoved: (data: {
    id: string;
    x: number;
    y: number;
    z: number;
    rotY: number;
    speed: number;
    isGrounded: boolean;
  }) => void;
  onPlayerLeft: (playerId: string) => void;
  onPlayerSpeaking: (playerId: string, speaking: boolean) => void;
  onPlayerPhone?: (playerId: string, holdingPhone: boolean, facing: PhoneCameraFacing) => void;
  onPlayerRenamed?: (playerId: string, name: string) => void;
  onPlayerCosmeticsUpdated?: (playerId: string, rainbowNameplate: boolean, vipAura: boolean) => void;
  onPlayerAppearanceUpdated?: (playerId: string, appearance: CharacterAppearance) => void;
  onSpeakerAdded: (speaker: PlacedSpeaker) => void;
  onSpeakerUpdated: (speaker: PlacedSpeaker) => void;
  onSpeakerRemoved: (id: string) => void;
  onSpeakersCleared: (ids: string[]) => void;
  onSpeakerError?: (err: { code: string; message: string }) => void;
  onCableAdded: (cable: CableConnection) => void;
  onRemoteMixerUpdated?: (rig: RemoteRigAudioState) => void;
  onRemoteMixerRemoved?: (playerId: string) => void;
  onServerList?: (servers: CustomServerSummary[]) => void;
  onOnlineDirectory?: (players: ServerOnlinePlayerEntry[]) => void;
  onJoinError?: (err: { code: string; message: string }) => void;
  onChatMessage: (msg: ChatMessage) => void;
  onGlobalChatMessage?: (msg: ChatMessage) => void;
  onWeatherChanged: (weather: string) => void;
  onVoiceError?: (msg: string) => void;
  onTeamsList?: (teams: SoundTeamSummary[]) => void;
  onTeamUpdated?: (teamId: string) => void;
  onTeamChatMessage?: (teamId: string, message: TeamChatMessage) => void;
  onTeamDisbanded?: (teamId: string) => void;
  onServerRestartState?: (state: ServerRestartState) => void;
  onServerRestartAnnounce?: (payload: {
    cycleId: string;
    minutes: ServerRestartMinuteMark;
    ttsUrl: string;
    remainingMs: number;
  }) => void;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

const CLIENT_ID_STORAGE_KEY = 'kfw2_client_id_v1';
const TAB_CLIENT_ID_SESSION_KEY = 'kfw2_tab_client_id_v1';
const TAB_LOCK_TOKEN_SESSION_KEY = 'kfw2_tab_lock_token_v1';
const ACTIVE_CLIENT_TABS_STORAGE_KEY = 'kfw2_active_client_tabs_v1';
const TAB_LOCK_TTL_MS = 12_000;

let inMemoryTabLockToken: string | null = null;
let inMemoryClientId: string | null = null;

function generateFreshClientId(): string {
  return `cli_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function getOrCreateTabLockToken(): string {
  if (inMemoryTabLockToken) return inMemoryTabLockToken;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const existing = window.sessionStorage.getItem(TAB_LOCK_TOKEN_SESSION_KEY);
      if (existing && existing.trim()) {
        inMemoryTabLockToken = existing.trim().slice(0, 48);
        return inMemoryTabLockToken;
      }
      const token = `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      window.sessionStorage.setItem(TAB_LOCK_TOKEN_SESSION_KEY, token);
      inMemoryTabLockToken = token;
      return token;
    }
  } catch {
    // Ignore storage access restriction
  }
  inMemoryTabLockToken = `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  return inMemoryTabLockToken;
}

function readActiveTabClaims(now = Date.now()): Record<string, { token: string; ts: number }> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(ACTIVE_CLIENT_TABS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, { token?: unknown; ts?: unknown }>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: Record<string, { token: string; ts: number }> = {};
    for (const [cid, val] of Object.entries(parsed)) {
      if (!val || typeof val.token !== 'string' || typeof val.ts !== 'number') continue;
      if (now - val.ts < TAB_LOCK_TTL_MS) {
        clean[cid] = { token: val.token, ts: val.ts };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function touchActiveClientTabLease(clientId: string): void {
  if (!clientId) return;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const now = Date.now();
    const token = getOrCreateTabLockToken();
    const claims = readActiveTabClaims(now);
    claims[clientId] = { token, ts: now };
    window.localStorage.setItem(ACTIVE_CLIENT_TABS_STORAGE_KEY, JSON.stringify(claims));
  } catch {
    // Ignore storage access restriction
  }
}

export function releaseActiveClientTabLease(clientId: string): void {
  if (!clientId) return;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const token = getOrCreateTabLockToken();
    const claims = readActiveTabClaims();
    if (claims[clientId]?.token === token) {
      delete claims[clientId];
      window.localStorage.setItem(ACTIVE_CLIENT_TABS_STORAGE_KEY, JSON.stringify(claims));
    }
  } catch {
    // Ignore storage access restriction
  }
}

export function isSecondaryBrowserTabClient(clientId: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const primary = window.localStorage.getItem(CLIENT_ID_STORAGE_KEY)?.trim();
    return Boolean(primary && clientId && primary !== clientId);
  } catch {
    return false;
  }
}

export function getPersistentClientId(): string {
  if (inMemoryClientId) {
    touchActiveClientTabLease(inMemoryClientId);
    return inMemoryClientId;
  }
  const fallback = generateFreshClientId();
  try {
    if (typeof window !== 'undefined') {
      const tabToken = getOrCreateTabLockToken();
      try {
        if (window.sessionStorage) {
          const sessionExisting = window.sessionStorage.getItem(TAB_CLIENT_ID_SESSION_KEY);
          if (sessionExisting && sessionExisting.trim()) {
            const clean = sessionExisting.trim().slice(0, 48);
            inMemoryClientId = clean;
            touchActiveClientTabLease(clean);
            return clean;
          }
        }
      } catch {
        // sessionStorage may be blocked in Android WebView / strict privacy contexts
      }
      if (window.localStorage) {
        const existing = window.localStorage.getItem(CLIENT_ID_STORAGE_KEY)?.trim().slice(0, 48);
        const claims = readActiveTabClaims();
        const activeClaim = existing ? claims[existing] : undefined;
        let chosen: string;
        if (!existing) {
          chosen = fallback;
          window.localStorage.setItem(CLIENT_ID_STORAGE_KEY, chosen);
        } else if (activeClaim && activeClaim.token !== tabToken) {
          // Another live tab in this browser already owns the primary clientId — isolate this second tab!
          chosen = fallback;
        } else {
          chosen = existing;
        }
        try {
          if (window.sessionStorage) {
            window.sessionStorage.setItem(TAB_CLIENT_ID_SESSION_KEY, chosen);
          }
        } catch {
          // Ignore sessionStorage restriction
        }
        inMemoryClientId = chosen;
        touchActiveClientTabLease(chosen);
        return chosen;
      }
    }
  } catch {
    // Ignore storage access restriction
  }
  inMemoryClientId = fallback;
  return fallback;
}

export function buildMediaFriendlyMicConstraints(): MediaStreamConstraints {
  return {
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      channelCount: 1,
    },
    video: false,
  };
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private disposed = false;
  private selfId = '';
  private clientId = getPersistentClientId();
  private playerName = `Crew_${Math.floor(100 + Math.random() * 899)}`;
  private roomId = 'wat-khok-nao-1';
  private roomPassword = '';
  private customWsEndpoint: string | null = null;
  private lastMoveEmit = 0;
  private pendingMoveTimer: number | null = null;
  private latestMovePose: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    speed: number;
    isGrounded: boolean;
  } | null = null;
  private lastSentMovePose: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    speed: number;
    isGrounded: boolean;
  } | null = null;
  private reconnectAttempts = 0;
  private visibilityListenerBound = false;
  private lastMixerEmit = 0;
  private pendingMixerTimer: number | null = null;
  private latestMixerToSend: MixerState | null = null;
  private lastSentPlayFlag: boolean | null = null;
  private lastSentTrackId: string | null = null;
  private pendingClearedIds = new Set<string>();
  private pendingClearRoomIfSolo = false;
  private rainbowNameplate = false;
  private vipAura = false;
  private characterAppearance: CharacterAppearance = loadCharacterAppearance();
  private teamActorToken = '';
  private initWaiters = new Set<{
    expectedRoom?: string;
    resolve: () => void;
    reject: (err: Error) => void;
  }>();

  // Real WebRTC Voice Chat state
  private localStream: MediaStream | null = null;
  private peers = new Map<string, RTCPeerConnection>();
  private remoteAudios = new Map<string, HTMLAudioElement>();
  private micEnabled = false;
  private voiceVolume = 0.9;
  private micAudioCtx: AudioContext | null = null;
  private micAnalyser: AnalyserNode | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micTimeData: Float32Array | null = null;
  private leaseHeartbeatTimer: number | null = null;
  private onUnloadReleaseLease = () => {
    releaseActiveClientTabLease(this.clientId);
  };

  constructor(private cb: MultiplayerCallbacks) {}

  public getClientId(): string {
    return this.clientId;
  }

  /**
   * Waits cleanly until the server sends `init` for the requested room.
   * Deliberately has NO short client-side timeout so extended server connections
   * or long asset-streaming waits (1 min .. 5+ hours) never abort prematurely.
   */
  public waitForRoomInit(expectedRoomId?: string): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.initWaiters.add({
        expectedRoom: expectedRoomId ? expectedRoomId.trim() : undefined,
        resolve,
        reject,
      });
    });
  }

  public cancelPendingJoinWaiters(reason = 'Connection cancelled'): void {
    const err = new Error(reason);
    for (const w of Array.from(this.initWaiters)) {
      this.initWaiters.delete(w);
      w.reject(err);
    }
  }

  public connect(name?: string, room?: string): void {
    if (name) this.playerName = name;
    if (room) this.roomId = room;
    this.disposed = false;
    touchActiveClientTabLease(this.clientId);
    if (typeof window !== 'undefined') {
      if (this.leaseHeartbeatTimer === null) {
        this.leaseHeartbeatTimer = window.setInterval(() => {
          touchActiveClientTabLease(this.clientId);
        }, 4000);
      }
      window.addEventListener('beforeunload', this.onUnloadReleaseLease);
      window.addEventListener('pagehide', this.onUnloadReleaseLease);
    }
    this.openSocket();
  }

  public getSelfId(): string {
    return this.selfId;
  }

  public getPlayerName(): string {
    return this.playerName;
  }

  public setPlayerName(name: string): void {
    const clean = name.trim().slice(0, 24);
    if (clean) {
      this.playerName = clean;
    }
  }

  public renamePlayer(name: string): void {
    const clean = name.trim().slice(0, 24);
    if (!clean) return;
    this.playerName = clean;
    this.send({ type: 'player:rename', name: clean });
  }

  public sendCosmetics(rainbowNameplate: boolean, vipAura: boolean): void {
    this.rainbowNameplate = Boolean(rainbowNameplate);
    this.vipAura = Boolean(vipAura);
    this.send({
      type: 'player:cosmetics',
      rainbowNameplate: this.rainbowNameplate,
      vipAura: this.vipAura,
    });
  }

  public sendAppearance(appearance: CharacterAppearance): void {
    const clean = sanitizeCharacterAppearance(appearance);
    this.characterAppearance = clean;
    this.send({
      type: 'player:appearance',
      appearance: clean,
    });
  }

  public getCurrentWsEndpoint(): string {
    if (this.customWsEndpoint) return this.customWsEndpoint;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  private resolveWsUrlForTarget(hostIp?: string, port?: number): string {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const defaultUrl = `${proto}//${window.location.host}/ws`;
    if (!hostIp) return defaultUrl;
    const cleanHost = hostIp.trim();
    if (!cleanHost || cleanHost === '0.0.0.0') return defaultUrl;
    const currentHost = window.location.hostname;
    const currentPort = Number(window.location.port || (window.location.protocol === 'https:' ? 443 : 80));
    const targetPort = port || currentPort;
    const isLocalSameHost =
      (cleanHost === '127.0.0.1' || cleanHost === 'localhost' || cleanHost === currentHost) &&
      targetPort === currentPort;
    if (isLocalSameHost) return defaultUrl;
    // Only open an external WebSocket when host is explicitly another host/port
    if (cleanHost !== currentHost && cleanHost !== '127.0.0.1' && cleanHost !== 'localhost') {
      return `${proto}//${cleanHost}:${targetPort}/ws`;
    }
    return defaultUrl;
  }

  private onVisibilityWake = () => {
    if (this.disposed || typeof document === 'undefined') return;
    if (document.visibilityState === 'visible') {
      if (!this.ws || this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
        this.reconnectAttempts = 0;
        this.openSocket();
      }
    }
  };

  private openSocket(forceReplace = false): void {
    if (this.disposed) return;
    if (!this.visibilityListenerBound && typeof document !== 'undefined') {
      this.visibilityListenerBound = true;
      document.addEventListener('visibilitychange', this.onVisibilityWake);
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (forceReplace && this.ws) {
      const old = this.ws;
      this.ws = null;
      old.onclose = null;
      old.onerror = null;
      old.close();
    }
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.cb.onStatus(this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting');

    const wsUrl = this.customWsEndpoint || `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        if (this.ws !== ws || this.disposed) return;
        this.reconnectAttempts = 0;
        this.cb.onStatus('connected');
        const clearedIds = Array.from(this.pendingClearedIds);
        const clearRoomIfSolo = this.pendingClearRoomIfSolo;
        this.pendingClearedIds.clear();
        this.pendingClearRoomIfSolo = false;
        const pose = this.latestMovePose;
        this.send({
          type: 'join',
          name: this.playerName,
          room: this.roomId,
          password: this.roomPassword,
          clientId: this.clientId,
          rainbowNameplate: this.rainbowNameplate,
          vipAura: this.vipAura,
          appearance: this.characterAppearance,
          clearedIds,
          clearRoomIfSolo,
          ...(pose ? { x: pose.x, y: pose.y, z: pose.z, rotY: pose.rotY, speed: pose.speed, isGrounded: pose.isGrounded } : {}),
        });
      };

      ws.onmessage = (ev) => {
        let msg: any;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }
        this.handleMessage(msg);
      };

      ws.onclose = () => {
        if (this.ws !== ws) return;
        this.ws = null;
        if (this.disposed) return;
        this.reconnectAttempts += 1;
        this.cb.onStatus('reconnecting');
        const delayMs = Math.min(5000, 1000 + Math.min(4, this.reconnectAttempts) * 900);
        this.reconnectTimer = window.setTimeout(() => {
          this.reconnectTimer = null;
          this.openSocket();
        }, delayMs);
      };

      ws.onerror = () => {
        // onclose handles reconnect
      };
    } catch {
      this.reconnectAttempts += 1;
      this.cb.onStatus('reconnecting');
      const delayMs = Math.min(5000, 1200 + Math.min(4, this.reconnectAttempts) * 900);
      this.reconnectTimer = window.setTimeout(() => {
        this.reconnectTimer = null;
        this.openSocket();
      }, delayMs);
    }
  }

  private send(payload: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private handleMessage(msg: any): void {
    switch (msg.type) {
      case 'init': {
        this.selfId = msg.selfId;
        this.roomId = msg.room || this.roomId;
        if (typeof msg.teamActorToken === 'string' && msg.teamActorToken.trim()) {
          this.teamActorToken = msg.teamActorToken.trim();
        }
        if (Array.isArray(msg.teams)) {
          this.cb.onTeamsList?.(msg.teams);
        }
        if (msg.serverRestart && typeof msg.serverRestart === 'object') {
          this.cb.onServerRestartState?.(msg.serverRestart as ServerRestartState);
        }
        this.cb.onInit(msg);
        for (const w of Array.from(this.initWaiters)) {
          if (!w.expectedRoom || w.expectedRoom === this.roomId) {
            this.initWaiters.delete(w);
            w.resolve();
          }
        }
        break;
      }
      case 'join:error': {
        const errMsg = String(msg.message || 'ไม่สามารถเข้าสู่เซิร์ฟเวอร์ได้');
        this.cb.onJoinError?.({
          code: String(msg.code || 'JOIN_ERROR'),
          message: errMsg,
        });
        for (const w of Array.from(this.initWaiters)) {
          this.initWaiters.delete(w);
          w.reject(new Error(errMsg));
        }
        break;
      }
      case 'player:joined':
        this.cb.onPlayerJoined(msg.player);
        if (this.localStream && msg.player?.id && msg.player.id !== this.selfId) {
          this.initiateVoicePeer(msg.player.id);
        }
        break;
      case 'player:moved':
        this.cb.onPlayerMoved(msg);
        break;
      case 'player:left':
        this.closeVoicePeer(msg.playerId);
        this.cb.onPlayerLeft(msg.playerId);
        break;
      case 'player:speaking':
        this.cb.onPlayerSpeaking(msg.id, Boolean(msg.speaking));
        break;
      case 'player:phone':
        if (msg.id) {
          this.cb.onPlayerPhone?.(
            String(msg.id),
            Boolean(msg.holdingPhone),
            msg.phoneCameraFacing === 'front' ? 'front' : 'back',
          );
        }
        break;
      case 'player:renamed':
        if (msg.id && typeof msg.name === 'string') {
          this.cb.onPlayerRenamed?.(String(msg.id), msg.name);
        }
        break;
      case 'player:cosmetics_updated':
        if (msg.id) {
          this.cb.onPlayerCosmeticsUpdated?.(
            String(msg.id),
            Boolean(msg.rainbowNameplate),
            Boolean(msg.vipAura),
          );
        }
        break;
      case 'player:appearance_updated':
        if (msg.id && msg.appearance) {
          this.cb.onPlayerAppearanceUpdated?.(
            String(msg.id),
            sanitizeCharacterAppearance(msg.appearance),
          );
        }
        break;
      case 'speaker:added':
        this.cb.onSpeakerAdded(msg.speaker);
        break;
      case 'speaker:updated':
        this.cb.onSpeakerUpdated(msg.speaker);
        break;
      case 'speaker:removed':
        this.cb.onSpeakerRemoved(msg.id);
        break;
      case 'speakers:cleared':
        if (Array.isArray(msg.ids)) {
          this.cb.onSpeakersCleared(msg.ids);
        }
        break;
      case 'speaker:error':
        this.cb.onSpeakerError?.({
          code: String(msg.code || 'SPEAKER_ERROR'),
          message: String(msg.message || 'ไม่สามารถแก้ไขอุปกรณ์ของผู้เล่นอื่นได้'),
        });
        break;
      case 'cable:added':
        this.cb.onCableAdded(msg.cable);
        break;
      case 'rig:mixer_updated':
        if (msg.rig) {
          this.cb.onRemoteMixerUpdated?.(msg.rig);
        }
        break;
      case 'rig:mixer_removed':
        if (msg.playerId) {
          this.cb.onRemoteMixerRemoved?.(String(msg.playerId));
        }
        break;
      case 'server:list':
        if (Array.isArray(msg.servers)) {
          this.cb.onServerList?.(msg.servers);
        }
        break;
      case 'server:created':
        if (Array.isArray(msg.servers)) {
          this.cb.onServerList?.(msg.servers);
        }
        break;
      case 'server:directory':
        if (Array.isArray(msg.players)) {
          this.cb.onOnlineDirectory?.(msg.players);
        }
        break;
      case 'chat:message':
        this.cb.onChatMessage(msg.message);
        break;
      case 'chat:global_message':
        this.cb.onGlobalChatMessage?.(msg.message);
        break;
      case 'weather:changed':
        this.cb.onWeatherChanged(msg.weather);
        break;
      case 'rtc:signal':
        this.handleRtcSignal(msg.fromId, msg.signal);
        break;
      case 'team:list':
        if (Array.isArray(msg.teams)) {
          this.cb.onTeamsList?.(msg.teams);
        }
        break;
      case 'team:updated':
        if (typeof msg.teamId === 'string') {
          this.cb.onTeamUpdated?.(msg.teamId);
        }
        break;
      case 'team:chat_message':
        if (typeof msg.teamId === 'string' && msg.message) {
          this.cb.onTeamChatMessage?.(msg.teamId, msg.message);
        }
        break;
      case 'team:disbanded':
        if (typeof msg.teamId === 'string') {
          this.cb.onTeamDisbanded?.(msg.teamId);
        }
        break;
      case 'server:restart_state':
        if (msg.state && typeof msg.state === 'object') {
          this.cb.onServerRestartState?.(msg.state as ServerRestartState);
        }
        break;
      case 'server:restart_announce':
        if (
          typeof msg.cycleId === 'string' &&
          typeof msg.minutes === 'number' &&
          typeof msg.ttsUrl === 'string'
        ) {
          this.cb.onServerRestartAnnounce?.({
            cycleId: msg.cycleId,
            minutes: msg.minutes as ServerRestartMinuteMark,
            ttsUrl: msg.ttsUrl,
            remainingMs: Number(msg.remainingMs) || 0,
          });
        }
        break;
      default:
        break;
    }
  }

  public async fetchTeams(): Promise<SoundTeamSummary[]> {
    try {
      const res = await fetch('/api/teams');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.teams)) {
          this.cb.onTeamsList?.(data.teams);
          return data.teams;
        }
      }
    } catch {
      // Ignore network hiccup
    }
    return [];
  }

  public async fetchTeamDetail(
    teamId: string,
  ): Promise<{ ok: boolean; team?: SoundTeamDetail; isBanned?: boolean; error?: string }> {
    try {
      const cleanId = teamId.trim().toUpperCase();
      const res = await fetch(`/api/teams/${encodeURIComponent(cleanId)}?clientId=${encodeURIComponent(this.clientId)}`);
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'ไม่พบข้อมูลทีม' };
      }
      return { ok: true, team: data.team, isBanned: Boolean(data.isBanned) };
    } catch {
      return { ok: false, error: 'ไม่สามารถโหลดข้อมูลทีมได้' };
    }
  }

  public async createTeam(
    payload: Omit<CreateTeamPayload, 'ownerClientId' | 'ownerName'> & { ownerName?: string },
  ): Promise<{ ok: boolean; team?: SoundTeamDetail; teams?: SoundTeamSummary[]; error?: string }> {
    try {
      const res = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          ownerClientId: this.clientId,
          ownerName: payload.ownerName || this.playerName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'สร้างทีมไม่สำเร็จ' };
      }
      if (typeof data.actorToken === 'string') {
        this.teamActorToken = data.actorToken;
      }
      if (Array.isArray(data.teams)) {
        this.cb.onTeamsList?.(data.teams);
      }
      return { ok: true, team: data.team, teams: data.teams };
    } catch {
      return { ok: false, error: 'ไม่สามารถติดต่อเซิร์ฟเวอร์เพื่อสร้างทีมได้' };
    }
  }

  public async joinTeam(
    teamId: string,
    password = '',
  ): Promise<{ ok: boolean; team?: SoundTeamDetail; teams?: SoundTeamSummary[]; error?: string }> {
    try {
      const cleanId = teamId.trim().toUpperCase();
      const res = await fetch(`/api/teams/${encodeURIComponent(cleanId)}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: this.clientId,
          name: this.playerName,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'ไม่สามารถเข้าร่วมทีมได้' };
      }
      if (typeof data.actorToken === 'string') {
        this.teamActorToken = data.actorToken;
      }
      if (Array.isArray(data.teams)) {
        this.cb.onTeamsList?.(data.teams);
      }
      return { ok: true, team: data.team, teams: data.teams };
    } catch {
      return { ok: false, error: 'ไม่สามารถติดต่อเซิร์ฟเวอร์ได้' };
    }
  }

  public async leaveTeam(teamId: string): Promise<{ ok: boolean; disbanded?: boolean; error?: string }> {
    try {
      const cleanId = teamId.trim().toUpperCase();
      const res = await fetch(`/api/teams/${encodeURIComponent(cleanId)}/leave`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.teamActorToken ? { 'x-team-actor-token': this.teamActorToken } : {}),
        },
        body: JSON.stringify({
          clientId: this.clientId,
          actorToken: this.teamActorToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'ไม่สามารถออกจากทีมได้' };
      }
      if (Array.isArray(data.teams)) {
        this.cb.onTeamsList?.(data.teams);
      }
      return { ok: true, disbanded: Boolean(data.disbanded) };
    } catch {
      return { ok: false, error: 'ไม่สามารถติดต่อเซิร์ฟเวอร์ได้' };
    }
  }

  public async moderateTeamMember(
    teamId: string,
    targetClientId: string,
    action: TeamModerationAction,
    durationSec?: number,
  ): Promise<{ ok: boolean; team?: SoundTeamDetail; error?: string }> {
    try {
      const cleanId = teamId.trim().toUpperCase();
      const res = await fetch(`/api/teams/${encodeURIComponent(cleanId)}/moderate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.teamActorToken ? { 'x-team-actor-token': this.teamActorToken } : {}),
        },
        body: JSON.stringify({
          actorClientId: this.clientId,
          targetClientId,
          action,
          durationSec,
          actorToken: this.teamActorToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'ดำเนินการไม่สำเร็จ' };
      }
      if (Array.isArray(data.teams)) {
        this.cb.onTeamsList?.(data.teams);
      }
      return { ok: true, team: data.team };
    } catch {
      return { ok: false, error: 'ไม่สามารถติดต่อเซิร์ฟเวอร์ได้' };
    }
  }

  public async sendTeamChat(
    teamId: string,
    text: string,
  ): Promise<{ ok: boolean; message?: TeamChatMessage; team?: SoundTeamDetail; error?: string }> {
    try {
      const cleanId = teamId.trim().toUpperCase();
      const res = await fetch(`/api/teams/${encodeURIComponent(cleanId)}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.teamActorToken ? { 'x-team-actor-token': this.teamActorToken } : {}),
        },
        body: JSON.stringify({
          clientId: this.clientId,
          text,
          actorToken: this.teamActorToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'ส่งข้อความไม่สำเร็จ' };
      }
      return { ok: true, message: data.message, team: data.team };
    } catch {
      return { ok: false, error: 'ไม่สามารถส่งข้อความได้' };
    }
  }

  public async disbandTeam(teamId: string): Promise<{ ok: boolean; error?: string }> {
    try {
      const cleanId = teamId.trim().toUpperCase();
      const res = await fetch(`/api/teams/${encodeURIComponent(cleanId)}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(this.teamActorToken ? { 'x-team-actor-token': this.teamActorToken } : {}),
        },
        body: JSON.stringify({
          clientId: this.clientId,
          actorToken: this.teamActorToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'ยุบทีมไม่สำเร็จ' };
      }
      if (Array.isArray(data.teams)) {
        this.cb.onTeamsList?.(data.teams);
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'ไม่สามารถติดต่อเซิร์ฟเวอร์ได้' };
    }
  }

  public async fetchServers(): Promise<CustomServerSummary[]> {
    try {
      const res = await fetch('/api/servers');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.servers)) {
          this.cb.onServerList?.(data.servers);
          return data.servers;
        }
      }
    } catch {
      // fallback to WS request
    }
    this.send({ type: 'server:list' });
    return [];
  }

  public async createCustomServer(
    payload: CreateServerPayload,
  ): Promise<{ ok: boolean; server?: CustomServerSummary; servers?: CustomServerSummary[]; error?: string }> {
    try {
      const res = await fetch('/api/servers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          ownerName: payload.ownerName || this.playerName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'สร้าง Server ไม่สำเร็จ' };
      }
      if (Array.isArray(data.servers)) {
        this.cb.onServerList?.(data.servers);
      }
      return { ok: true, server: data.server, servers: data.servers };
    } catch {
      return { ok: false, error: 'ไม่สามารถติดต่อเซิร์ฟเวอร์หลักได้' };
    }
  }

  public switchServer(opts: {
    roomId: string;
    password?: string;
    playerName?: string;
    hostIp?: string;
    port?: number;
    serverConfig?: CreateServerPayload;
  }): void {
    const cleanRoom = (opts.roomId || 'wat-khok-nao-1').trim().slice(0, 32);
    if (opts.playerName) {
      this.setPlayerName(opts.playerName);
    }
    this.roomId = cleanRoom;
    this.roomPassword = opts.password ?? '';

    const targetUrl = this.resolveWsUrlForTarget(opts.hostIp, opts.port);
    const currentUrl = this.getCurrentWsEndpoint();
    if (targetUrl !== currentUrl) {
      this.customWsEndpoint = targetUrl;
      this.openSocket(true);
      return;
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({
        type: 'join',
        name: this.playerName,
        room: this.roomId,
        password: this.roomPassword,
        clientId: this.clientId,
        rainbowNameplate: this.rainbowNameplate,
        vipAura: this.vipAura,
        appearance: this.characterAppearance,
        serverConfig: opts.serverConfig,
      });
    } else {
      this.openSocket(true);
    }
  }

  public sendMove(
    x: number,
    y: number,
    z: number,
    rotY: number,
    speed: number,
    isGrounded: boolean,
    force = false,
  ): void {
    const pose = { x, y, z, rotY, speed, isGrounded };
    this.latestMovePose = pose;
    const prev = this.lastSentMovePose;
    const now = performance.now();
    const groundedChanged = !prev || prev.isGrounded !== isGrounded;
    const movedOrTurned =
      !prev ||
      Math.abs(x - prev.x) > 0.008 ||
      Math.abs(y - prev.y) > 0.008 ||
      Math.abs(z - prev.z) > 0.008 ||
      Math.abs(rotY - prev.rotY) > 0.015 ||
      Math.abs(speed - prev.speed) > 0.12 ||
      (prev.speed > 0.05 && speed <= 0.05);

    if (!force && !groundedChanged && !movedOrTurned && now - this.lastMoveEmit < 2000) {
      return;
    }

    if (force || groundedChanged || now - this.lastMoveEmit >= 50) {
      if (this.pendingMoveTimer !== null) {
        window.clearTimeout(this.pendingMoveTimer);
        this.pendingMoveTimer = null;
      }
      this.lastMoveEmit = now;
      this.lastSentMovePose = pose;
      this.send({ type: 'player:move', x, y, z, rotY, speed, isGrounded });
      return;
    }

    if (this.pendingMoveTimer === null) {
      this.pendingMoveTimer = window.setTimeout(() => {
        this.pendingMoveTimer = null;
        if (this.latestMovePose) {
          this.lastMoveEmit = performance.now();
          this.lastSentMovePose = this.latestMovePose;
          this.send({ type: 'player:move', ...this.latestMovePose });
        }
      }, 65);
    }
  }

  public sendMixerState(mixer: MixerState, immediate = false): void {
    this.latestMixerToSend = mixer;
    const stateChangeImmediate =
      immediate ||
      this.lastSentPlayFlag !== mixer.isPlaying ||
      this.lastSentTrackId !== mixer.trackId;
    const now = performance.now();
    if (stateChangeImmediate || now - this.lastMixerEmit >= 85) {
      if (this.pendingMixerTimer !== null) {
        window.clearTimeout(this.pendingMixerTimer);
        this.pendingMixerTimer = null;
      }
      this.lastMixerEmit = now;
      this.lastSentPlayFlag = mixer.isPlaying;
      this.lastSentTrackId = mixer.trackId;
      this.send({ type: 'rig:mixer_sync', mixer });
      return;
    }
    if (this.pendingMixerTimer === null) {
      this.pendingMixerTimer = window.setTimeout(() => {
        this.pendingMixerTimer = null;
        if (this.latestMixerToSend) {
          this.lastMixerEmit = performance.now();
          this.lastSentPlayFlag = this.latestMixerToSend.isPlaying;
          this.lastSentTrackId = this.latestMixerToSend.trackId;
          this.send({ type: 'rig:mixer_sync', mixer: this.latestMixerToSend });
        }
      }, 90);
    }
  }

  public sendSpeakerAdd(speaker: PlacedSpeaker): void {
    this.pendingClearedIds.delete(speaker.id);
    this.send({ type: 'speaker:add', speaker });
  }

  public sendSpeakerUpdate(speaker: PlacedSpeaker): void {
    const payload =
      speaker.catalogId === 'deco_outdoor_cinema_screen'
        ? { ...speaker, customScreenImage: speaker.customScreenImage ?? null }
        : speaker.catalogId === 'deco_led_marquee_sign'
          ? {
              ...speaker,
              customSignText: speaker.customSignText ?? null,
              ledSignMode: speaker.ledSignMode ?? null,
            }
          : speaker;
    this.send({ type: 'speaker:update', speaker: payload });
  }

  public sendSpeakerRemove(id: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({ type: 'speaker:remove', id });
    } else {
      this.pendingClearedIds.add(id);
    }
  }

  public sendSpeakersClear(ids: string[], clearRoomIfSolo = true): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({ type: 'speakers:clear', ids, clearRoomIfSolo });
    } else {
      for (const id of ids) this.pendingClearedIds.add(id);
      if (clearRoomIfSolo) this.pendingClearRoomIfSolo = true;
    }
  }

  public sendSpeakersReplaceRoom(speakers: PlacedSpeaker[], cables: CableConnection[]): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({ type: 'speakers:replace_room', speakers, cables });
    }
  }

  public sendCableAdd(cable: CableConnection): void {
    this.send({ type: 'cable:add', cable });
  }

  public sendChat(text: string, scope: ChatScope = 'room'): void {
    const clean = maskProfanityText(text);
    if (!clean.trim()) return;
    this.send({ type: 'chat:send', text: clean, scope });
  }

  public sendPhoneState(holdingPhone: boolean, phoneCameraFacing: PhoneCameraFacing): void {
    this.send({ type: 'player:phone', holdingPhone, phoneCameraFacing });
  }

  public sendWeather(weather: string): void {
    this.send({ type: 'weather:set', weather });
  }

  public setVoiceVolume(vol: number): void {
    this.voiceVolume = Math.max(0, Math.min(1, vol));
    for (const audio of this.remoteAudios.values()) {
      audio.volume = this.voiceVolume;
    }
  }

  // Real WebRTC Voice Chat
  public async toggleMicrophone(remotePlayerIds: string[]): Promise<boolean> {
    if (this.micEnabled) {
      this.micEnabled = false;
      for (const pc of this.peers.values()) {
        for (const sender of pc.getSenders()) {
          if (sender.track && sender.track.kind === 'audio') {
            sender.replaceTrack(null).catch(() => {});
          }
        }
      }
      if (this.localStream) {
        this.localStream.getAudioTracks().forEach((t) => {
          t.enabled = false;
          t.stop();
        });
        this.localStream = null;
      }
      this.teardownMicAnalyser();
      this.send({ type: 'player:speaking', speaking: false });
      return false;
    }

    try {
      if (!this.localStream) {
        if (!navigator.mediaDevices?.getUserMedia) {
          this.cb.onVoiceError?.('เบราว์เซอร์ไม่รองรับไมโครโฟน');
          return false;
        }
        try {
          this.localStream = await navigator.mediaDevices.getUserMedia(buildMediaFriendlyMicConstraints());
        } catch {
          this.localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        }
      }
      const audioTrack = this.localStream.getAudioTracks()[0] ?? null;
      this.localStream.getAudioTracks().forEach((t) => {
        t.enabled = true;
      });
      if (audioTrack) {
        for (const pc of this.peers.values()) {
          const existingSender = pc
            .getSenders()
            .find((s) => s.track === null || s.track?.kind === 'audio');
          if (existingSender) {
            existingSender.replaceTrack(audioTrack).catch(() => {});
          } else {
            pc.addTrack(audioTrack, this.localStream);
          }
        }
      }
      this.attachMicAnalyser(this.localStream);
      this.micEnabled = true;
      this.send({ type: 'player:speaking', speaking: true });

      for (const peerId of remotePlayerIds) {
        if (peerId !== this.selfId && !this.peers.has(peerId)) {
          await this.initiateVoicePeer(peerId);
        }
      }
      return true;
    } catch {
      this.cb.onVoiceError?.('ไม่สามารถเข้าถึงไมโครโฟนได้ กรุณาอนุญาตสิทธิ์ไมค์');
      return false;
    }
  }

  private attachMicAnalyser(stream: MediaStream): void {
    try {
      this.teardownMicAnalyser();
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.35;
      src.connect(analyser);
      this.micAudioCtx = ctx;
      this.micSource = src;
      this.micAnalyser = analyser;
      this.micTimeData = new Float32Array(analyser.fftSize);
    } catch {
      this.teardownMicAnalyser();
    }
  }

  private teardownMicAnalyser(): void {
    try {
      this.micSource?.disconnect();
    } catch {
      // ignore
    }
    this.micSource = null;
    this.micAnalyser = null;
    this.micTimeData = null;
    if (this.micAudioCtx) {
      this.micAudioCtx.close().catch(() => {});
      this.micAudioCtx = null;
    }
  }

  public getMicInputLevel(): number {
    if (!this.micEnabled || !this.micAnalyser || !this.micTimeData) return 0;
    try {
      this.micAnalyser.getFloatTimeDomainData(this.micTimeData as Float32Array<ArrayBuffer>);
      let sumSq = 0;
      for (let i = 0; i < this.micTimeData.length; i++) {
        const s = this.micTimeData[i];
        sumSq += s * s;
      }
      const rms = Math.sqrt(sumSq / this.micTimeData.length);
      return Math.max(0, Math.min(1, rms * 3.8));
    } catch {
      return 0;
    }
  }

  private createPeerConnection(peerId: string): RTCPeerConnection {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    this.peers.set(peerId, pc);

    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        pc.addTrack(track, this.localStream);
      }
    }

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        this.send({ type: 'rtc:signal', targetId: peerId, signal: { candidate: ev.candidate } });
      }
    };

    pc.ontrack = (ev) => {
      let audio = this.remoteAudios.get(peerId);
      if (!audio) {
        audio = new Audio();
        audio.autoplay = true;
        audio.volume = this.voiceVolume;
        this.remoteAudios.set(peerId, audio);
      }
      audio.srcObject = ev.streams[0];
      audio.play().catch(() => {});
    };

    return pc;
  }

  private async initiateVoicePeer(peerId: string): Promise<void> {
    try {
      const pc = this.createPeerConnection(peerId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      this.send({ type: 'rtc:signal', targetId: peerId, signal: { sdp: pc.localDescription } });
    } catch {
      // Ignore signaling race
    }
  }

  private async handleRtcSignal(fromId: string, signal: any): Promise<void> {
    try {
      let pc = this.peers.get(fromId);
      if (!pc) pc = this.createPeerConnection(fromId);

      if (signal.sdp) {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        if (signal.sdp.type === 'offer') {
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          this.send({ type: 'rtc:signal', targetId: fromId, signal: { sdp: pc.localDescription } });
        }
      } else if (signal.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
      }
    } catch {
      // Ignore transient ICE error
    }
  }

  private closeVoicePeer(peerId: string): void {
    const pc = this.peers.get(peerId);
    if (pc) {
      pc.close();
      this.peers.delete(peerId);
    }
    const audio = this.remoteAudios.get(peerId);
    if (audio) {
      audio.pause();
      audio.srcObject = null;
      this.remoteAudios.delete(peerId);
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.cancelPendingJoinWaiters('Multiplayer disposed');
    if (this.leaseHeartbeatTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.leaseHeartbeatTimer);
      this.leaseHeartbeatTimer = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('beforeunload', this.onUnloadReleaseLease);
      window.removeEventListener('pagehide', this.onUnloadReleaseLease);
    }
    releaseActiveClientTabLease(this.clientId);
    if (this.visibilityListenerBound && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityWake);
      this.visibilityListenerBound = false;
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pendingMoveTimer !== null) {
      window.clearTimeout(this.pendingMoveTimer);
      this.pendingMoveTimer = null;
    }
    if (this.pendingMixerTimer !== null) {
      window.clearTimeout(this.pendingMixerTimer);
      this.pendingMixerTimer = null;
    }
    for (const id of Array.from(this.peers.keys())) {
      this.closeVoicePeer(id);
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    this.teardownMicAnalyser();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
