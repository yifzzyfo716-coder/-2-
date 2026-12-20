import { sanitizeAmpBands } from './catalog';
import type { AmpBand, CableConnection, PlacedSpeaker } from './types';

export interface ServerSpeakerSnapshot extends PlacedSpeaker {
  clientId?: string;
}

export interface ReconcileInitParams {
  localSpeakers: PlacedSpeaker[];
  localCables: CableConnection[];
  serverSpeakers: ServerSpeakerSnapshot[];
  serverCables: CableConnection[];
  clearedSpeakerIds: ReadonlySet<string>;
  roomPlayerCount: number;
  selfClientId: string;
  selfId?: string;
  onlinePlayerIds?: ReadonlySet<string>;
}

export interface ReconcileInitResult {
  speakers: PlacedSpeaker[];
  cables: CableConnection[];
  shouldReplaceServerRoom: boolean;
  missingOnServerSpeakers: PlacedSpeaker[];
  updatedOnServerSpeakers: PlacedSpeaker[];
  missingOnServerCables: CableConnection[];
  staleSelfServerSpeakerIds: string[];
}

function serializeAmpBands(bands: AmpBand[] | undefined, catalogId: string): string {
  if (!Array.isArray(bands)) return 'UNDEF';
  return sanitizeAmpBands(bands, catalogId).join(',');
}

function isStrictlyOwnedLocalSpeaker(
  sp: Pick<PlacedSpeaker, 'ownerId' | 'clientId'>,
  selfClientId: string,
  selfId?: string,
  onlinePlayerIds?: ReadonlySet<string>,
): boolean {
  const spOwner = typeof sp.ownerId === 'string' ? sp.ownerId.trim() : '';
  const spClient = typeof sp.clientId === 'string' ? sp.clientId.trim() : '';
  const cleanSelfId = (selfId || '').trim();
  const cleanSelfClient = (selfClientId || '').trim();

  if (
    onlinePlayerIds &&
    spOwner &&
    spOwner !== 'local' &&
    spOwner !== cleanSelfId &&
    onlinePlayerIds.has(spOwner)
  ) {
    return false;
  }

  if (spClient) {
    return Boolean(cleanSelfClient) && spClient === cleanSelfClient;
  }

  if (!spOwner) return false;
  if (spOwner === 'local') return true;
  return Boolean(cleanSelfId) && cleanSelfId !== 'local' && spOwner === cleanSelfId;
}

function isAuthoritativeRemoteServerSpeaker(
  srv: ServerSpeakerSnapshot,
  selfClientId: string,
  selfId?: string,
): boolean {
  const srvClient = typeof srv.clientId === 'string' ? srv.clientId.trim() : '';
  const srvOwner = typeof srv.ownerId === 'string' ? srv.ownerId.trim() : '';
  const cleanSelfClient = (selfClientId || '').trim();
  const cleanSelfId = (selfId || '').trim();

  if (srvClient && cleanSelfClient && srvClient !== cleanSelfClient) {
    return true;
  }
  if (srvOwner && srvOwner !== 'local' && cleanSelfId && srvOwner !== cleanSelfId) {
    if (!srvClient || !cleanSelfClient || srvClient !== cleanSelfClient) {
      return true;
    }
  }
  return false;
}

function stripSpeakerSnapshot(sp: ServerSpeakerSnapshot): PlacedSpeaker {
  const ampBands = Array.isArray(sp.ampBands) ? sanitizeAmpBands(sp.ampBands, sp.catalogId) : undefined;
  return {
    id: sp.id,
    catalogId: sp.catalogId,
    ownerId: sp.ownerId,
    clientId: sp.clientId,
    x: sp.x,
    y: sp.y,
    z: sp.z,
    rotY: sp.rotY,
    scaleX: sp.scaleX,
    scaleY: sp.scaleY,
    scaleZ: sp.scaleZ,
    customScreenImage: sp.customScreenImage,
    customSignText: sp.customSignText,
    ledSignMode: sp.ledSignMode,
    ...(ampBands !== undefined ? { ampBands } : {}),
  };
}

function sameSpeakerList(a: PlacedSpeaker[], b: ServerSpeakerSnapshot[]): boolean {
  if (a.length !== b.length) return false;
  const mapB = new Map(b.map((s) => [s.id, s]));
  for (const sp of a) {
    const other = mapB.get(sp.id);
    if (!other) return false;
    if (
      other.catalogId !== sp.catalogId ||
      Math.abs(other.x - sp.x) > 1e-4 ||
      Math.abs(other.y - sp.y) > 1e-4 ||
      Math.abs(other.z - sp.z) > 1e-4 ||
      Math.abs(other.rotY - sp.rotY) > 1e-4 ||
      (other.customScreenImage ?? '') !== (sp.customScreenImage ?? '') ||
      (other.customSignText ?? '') !== (sp.customSignText ?? '') ||
      (other.ledSignMode ?? '') !== (sp.ledSignMode ?? '') ||
      serializeAmpBands(other.ampBands, other.catalogId) !== serializeAmpBands(sp.ampBands, sp.catalogId)
    ) {
      return false;
    }
  }
  return true;
}

function sameCableList(a: CableConnection[], b: CableConnection[]): boolean {
  if (a.length !== b.length) return false;
  const idsB = new Set(b.map((c) => c.id));
  for (const cab of a) {
    if (!idsB.has(cab.id)) return false;
  }
  return true;
}

/**
 * Reconciles local authoritative speakers/cables with an incoming WebSocket `init` snapshot.
 *
 * - Local speakers are ALWAYS strictly filtered to items owned by this client (`selfClientId`/`selfId`),
 *   so another player's cabinets from an earlier connection can NEVER be copied, claimed, or re-uploaded.
 * - Solo room (`roomPlayerCount <= 1`): Local owned state ALWAYS wins so cleared/reset cabinets from
 *   earlier server memory NEVER resurrect on reconnect or page reload.
 * - Multiplayer room (`roomPlayerCount > 1`): Keeps owned local state (deferring any ID collision to
 *   an active remote server owner), merges only active remote players' cabinets that were neither locally
 *   cleared nor orphaned from our own previous connection (`clientId === selfClientId`).
 */
export function reconcileInitSpeakersAndCables(params: ReconcileInitParams): ReconcileInitResult {
  const {
    localSpeakers,
    localCables,
    serverSpeakers,
    serverCables,
    clearedSpeakerIds,
    roomPlayerCount,
    selfClientId,
    selfId,
    onlinePlayerIds,
  } = params;

  const serverById = new Map(serverSpeakers.map((s) => [s.id, s]));

  // Strictly keep ONLY speakers actually owned by this client; never copy or re-upload foreign speakers.
  // In multiplayer rooms, if the server already has this speaker ID owned by another player, the server wins.
  const ownedLocalSpeakers = localSpeakers.filter((sp) => {
    if (!isStrictlyOwnedLocalSpeaker(sp, selfClientId, selfId, onlinePlayerIds)) {
      return false;
    }
    if (roomPlayerCount > 1) {
      const srv = serverById.get(sp.id);
      if (srv && isAuthoritativeRemoteServerSpeaker(srv, selfClientId, selfId)) {
        return false;
      }
    }
    return true;
  });

  const ownedLocalIds = new Set(ownedLocalSpeakers.map((s) => s.id));
  const ownedLocalCables = localCables.filter(
    (c) => ownedLocalIds.has(c.fromId) && ownedLocalIds.has(c.toId),
  );

  if (roomPlayerCount <= 1) {
    const matchesServer =
      sameSpeakerList(ownedLocalSpeakers, serverSpeakers) &&
      sameCableList(ownedLocalCables, serverCables);
    return {
      speakers: ownedLocalSpeakers,
      cables: ownedLocalCables,
      shouldReplaceServerRoom: !matchesServer,
      missingOnServerSpeakers: [],
      updatedOnServerSpeakers: [],
      missingOnServerCables: [],
      staleSelfServerSpeakerIds: [],
    };
  }

  const serverIds = new Set(serverSpeakers.map((s) => s.id));
  const mergedSpeakers: PlacedSpeaker[] = [...ownedLocalSpeakers];
  const staleSelfServerSpeakerIds: string[] = [];

  for (const sp of serverSpeakers) {
    if (ownedLocalIds.has(sp.id)) continue;
    if (selfClientId && sp.clientId && sp.clientId === selfClientId) {
      // Previously created by this same browser profile, then cleared/sold/reset locally
      staleSelfServerSpeakerIds.push(sp.id);
      continue;
    }
    if (clearedSpeakerIds.has(sp.id)) {
      // Only treat clearedSpeakerIds as stale-self when it's not owned by another active player
      if (!isAuthoritativeRemoteServerSpeaker(sp, selfClientId, selfId)) {
        staleSelfServerSpeakerIds.push(sp.id);
        continue;
      }
    }
    mergedSpeakers.push(stripSpeakerSnapshot(sp));
  }

  const validSpeakerIds = new Set(mergedSpeakers.map((s) => s.id));
  const localCableIds = new Set(ownedLocalCables.map((c) => c.id));
  const serverCableIds = new Set(serverCables.map((c) => c.id));
  const mergedCables: CableConnection[] = [...ownedLocalCables];

  for (const cab of serverCables) {
    if (localCableIds.has(cab.id)) continue;
    if (!validSpeakerIds.has(cab.fromId) || !validSpeakerIds.has(cab.toId)) continue;
    mergedCables.push(cab);
  }

  const missingOnServerSpeakers = ownedLocalSpeakers.filter((sp) => !serverIds.has(sp.id));
  const updatedOnServerSpeakers = ownedLocalSpeakers.filter((sp) => {
    const srv = serverById.get(sp.id);
    if (!srv) return false;
    if (!selfClientId || sp.clientId !== selfClientId) return false;
    if (isAuthoritativeRemoteServerSpeaker(srv, selfClientId, selfId)) return false;
    return (
      serializeAmpBands(sp.ampBands, sp.catalogId) !== serializeAmpBands(srv.ampBands, srv.catalogId) ||
      (sp.customScreenImage ?? '') !== (srv.customScreenImage ?? '') ||
      (sp.customSignText ?? '') !== (srv.customSignText ?? '') ||
      (sp.ledSignMode ?? '') !== (srv.ledSignMode ?? '')
    );
  });
  const missingOnServerCables = ownedLocalCables.filter((cab) => !serverCableIds.has(cab.id));

  return {
    speakers: mergedSpeakers,
    cables: mergedCables,
    shouldReplaceServerRoom: false,
    missingOnServerSpeakers,
    updatedOnServerSpeakers,
    missingOnServerCables,
    staleSelfServerSpeakerIds,
  };
}

/**
 * Guards an incoming real-time `speaker:added` event against self-echoes and duplicates.
 */
export function shouldAcceptRemoteSpeakerAdd(
  existingSpeakers: PlacedSpeaker[],
  incoming: ServerSpeakerSnapshot | null | undefined,
  clearedSpeakerIds: ReadonlySet<string>,
  selfClientId?: string,
): boolean {
  if (!incoming || !incoming.id) return false;
  if (selfClientId && incoming.clientId && incoming.clientId === selfClientId) return false;
  if (clearedSpeakerIds.has(incoming.id)) {
    // Only suppress if it has no foreign clientId (i.e. legacy self tombstone)
    if (!incoming.clientId || (selfClientId && incoming.clientId === selfClientId)) {
      return false;
    }
  }
  if (existingSpeakers.some((s) => s.id === incoming.id)) return false;
  return true;
}
