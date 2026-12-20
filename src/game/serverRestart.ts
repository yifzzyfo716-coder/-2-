/**
 * Shared Server Restart announcement & maintenance schedule module.
 * Compatible with Node 22 native TypeScript (server.ts) and browser bundle.
 */

export type ServerRestartMinuteMark = 30 | 20 | 15 | 10 | 5 | 1;

export const SERVER_RESTART_MINUTE_MARKS: readonly ServerRestartMinuteMark[] = [
  30, 20, 15, 10, 5, 1,
] as const;

export const SERVER_RESTART_TTS_AUDIO: Record<ServerRestartMinuteMark, string> = {
  30: '/assets/aistudio/Generated_Audio_December_19__2026_-_5_33PM_db84a2fc.wav',
  20: '/assets/aistudio/Generated_Audio_December_19__2026_-_5_33PM__3__b8798c12.wav',
  15: '/assets/aistudio/Generated_Audio_December_19__2026_-_5_33PM__1__64dd2b72.wav',
  10: '/assets/aistudio/Generated_Audio_December_19__2026_-_5_33PM__2__bb123f12.wav',
  5: '/assets/aistudio/Generated_Audio_December_19__2026_-_5_32PM__1__675cf389.wav',
  1: '/assets/aistudio/Generated_Audio_December_19__2026_-_5_32PM_2fd49f5d.wav',
};

export const SERVER_MAINTENANCE_DURATION_MS = 25_000;
export const THAILAND_UTC_OFFSET_MS = 7 * 60 * 60_000; // Asia/Bangkok UTC+7 (no DST)

export interface ScheduledRestartSlot {
  hour: number;
  minute: number;
  label: string;
}

export const THAILAND_RESTART_SCHEDULE_SLOTS: readonly ScheduledRestartSlot[] = [
  { hour: 3, minute: 0, label: '03:00' },
  { hour: 13, minute: 0, label: '13:00' },
  { hour: 15, minute: 0, label: '15:00' },
  { hour: 19, minute: 0, label: '19:00' },
  { hour: 21, minute: 30, label: '21:30' },
  { hour: 22, minute: 0, label: '22:00' },
  { hour: 23, minute: 0, label: '23:00' },
] as const;

export type ServerRestartMode = 'countdown' | 'maintenance';

export interface ServerRestartState {
  cycleId: string;
  mode: ServerRestartMode;
  initialMinutes: ServerRestartMinuteMark;
  targetAt: number;
  scheduledTimeLabel?: string;
  maintenanceEndsAt: number | null;
  announcedMarks: ServerRestartMinuteMark[];
  activeAnnouncementMin: ServerRestartMinuteMark | null;
  activeAnnouncementAt: number | null;
  ttsUrl: string | null;
}

export function getNextThailandRestartSlot(
  nowMs: number,
  excludeCycleId?: string | null,
): { cycleId: string; targetAt: number; slotLabel: string; dateKey: string } {
  const thNow = new Date(nowMs + THAILAND_UTC_OFFSET_MS);
  const baseYear = thNow.getUTCFullYear();
  const baseMonth = thNow.getUTCMonth();
  const baseDay = thNow.getUTCDate();

  for (let dayOffset = 0; dayOffset <= 2; dayOffset++) {
    for (const slot of THAILAND_RESTART_SCHEDULE_SLOTS) {
      const slotUtcMs =
        Date.UTC(baseYear, baseMonth, baseDay + dayOffset, slot.hour, slot.minute, 0, 0) -
        THAILAND_UTC_OFFSET_MS;
      if (slotUtcMs <= nowMs) continue;

      const thDate = new Date(slotUtcMs + THAILAND_UTC_OFFSET_MS);
      const yyyy = thDate.getUTCFullYear();
      const mm = String(thDate.getUTCMonth() + 1).padStart(2, '0');
      const dd = String(thDate.getUTCDate()).padStart(2, '0');
      const dateKey = `${yyyy}-${mm}-${dd}`;
      const slotKey = `${String(slot.hour).padStart(2, '0')}${String(slot.minute).padStart(2, '0')}`;
      const cycleId = `rst_th_${dateKey}_${slotKey}`;
      if (excludeCycleId && cycleId === excludeCycleId) continue;
      return { cycleId, targetAt: slotUtcMs, slotLabel: slot.label, dateKey };
    }
  }

  // Unreachable safeguard: fall back to tomorrow's 03:00 Bangkok time
  const fallbackUtcMs =
    Date.UTC(baseYear, baseMonth, baseDay + 1, 3, 0, 0, 0) - THAILAND_UTC_OFFSET_MS;
  const thDate = new Date(fallbackUtcMs + THAILAND_UTC_OFFSET_MS);
  const dateKey = `${thDate.getUTCFullYear()}-${String(thDate.getUTCMonth() + 1).padStart(2, '0')}-${String(thDate.getUTCDate()).padStart(2, '0')}`;
  return { cycleId: `rst_th_${dateKey}_0300`, targetAt: fallbackUtcMs, slotLabel: '03:00', dateKey };
}

export function getRestartTtsUrl(minutes: ServerRestartMinuteMark): string {
  return SERVER_RESTART_TTS_AUDIO[minutes];
}

export function pickRandomRestartMinutes(
  previousMinutes?: ServerRestartMinuteMark | null,
  rng: () => number = Math.random,
): ServerRestartMinuteMark {
  const candidates =
    previousMinutes != null
      ? SERVER_RESTART_MINUTE_MARKS.filter((m) => m !== previousMinutes)
      : [...SERVER_RESTART_MINUTE_MARKS];
  const pool = candidates.length > 0 ? candidates : [...SERVER_RESTART_MINUTE_MARKS];
  const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)));
  return pool[idx];
}

export function createServerRestartCycle(
  nowMs: number,
  previousMinutes?: ServerRestartMinuteMark | null,
  rng: () => number = Math.random,
  forcedMinutes?: ServerRestartMinuteMark,
  excludeCycleId?: string | null,
): ServerRestartState {
  if (forcedMinutes !== undefined) {
    const cycleId = `rst_${nowMs}_${forcedMinutes}m`;
    return {
      cycleId,
      mode: 'countdown',
      initialMinutes: forcedMinutes,
      targetAt: nowMs + forcedMinutes * 60_000,
      maintenanceEndsAt: null,
      announcedMarks: [],
      activeAnnouncementMin: null,
      activeAnnouncementAt: null,
      ttsUrl: null,
    };
  }

  void previousMinutes;
  void rng;
  const nextSlot = getNextThailandRestartSlot(nowMs, excludeCycleId);
  return {
    cycleId: nextSlot.cycleId,
    mode: 'countdown',
    initialMinutes: 30,
    targetAt: nextSlot.targetAt,
    scheduledTimeLabel: nextSlot.slotLabel,
    maintenanceEndsAt: null,
    announcedMarks: [],
    activeAnnouncementMin: null,
    activeAnnouncementAt: null,
    ttsUrl: null,
  };
}

/**
 * Returns the minute mark to announce right now, strictly guaranteeing
 * no minute mark is announced more than once in the same restart cycle.
 */
export function resolveNextRestartAnnouncement(
  state: ServerRestartState,
  nowMs: number,
): ServerRestartMinuteMark | null {
  if (state.mode !== 'countdown') return null;
  const remainingMs = state.targetAt - nowMs;
  if (remainingMs <= 0) return null;

  const remainingMinCeil = Math.ceil(remainingMs / 60_000);
  const announced = new Set<number>(state.announcedMarks);

  // Pick the highest eligible minute threshold <= initialMinutes not yet announced
  for (const mark of SERVER_RESTART_MINUTE_MARKS) {
    if (mark > state.initialMinutes) continue;
    if (announced.has(mark)) continue;
    if (remainingMinCeil <= mark) {
      return mark;
    }
  }
  return null;
}

export function stepServerRestartState(
  current: ServerRestartState,
  nowMs: number,
  rng: () => number = Math.random,
): {
  next: ServerRestartState;
  announcedMinute: ServerRestartMinuteMark | null;
  enteredMaintenance: boolean;
  recoveredFromMaintenance: boolean;
} {
  if (current.mode === 'maintenance') {
    const endsAt = current.maintenanceEndsAt ?? nowMs;
    if (nowMs >= endsAt) {
      const fresh = current.cycleId.startsWith('rst_th_')
        ? createServerRestartCycle(nowMs, current.initialMinutes, rng, undefined, current.cycleId)
        : {
            ...createServerRestartCycle(
              nowMs,
              current.initialMinutes,
              rng,
              pickRandomRestartMinutes(current.initialMinutes, rng),
            ),
          };
      const firstMark = resolveNextRestartAnnouncement(fresh, nowMs);
      if (firstMark !== null) {
        return {
          next: {
            ...fresh,
            announcedMarks: [firstMark],
            activeAnnouncementMin: firstMark,
            activeAnnouncementAt: nowMs,
            ttsUrl: getRestartTtsUrl(firstMark),
          },
          announcedMinute: firstMark,
          enteredMaintenance: false,
          recoveredFromMaintenance: true,
        };
      }
      return {
        next: fresh,
        announcedMinute: null,
        enteredMaintenance: false,
        recoveredFromMaintenance: true,
      };
    }
    return {
      next: current,
      announcedMinute: null,
      enteredMaintenance: false,
      recoveredFromMaintenance: false,
    };
  }

  // Countdown reached zero -> transition to Server Maintenance Mode
  if (nowMs >= current.targetAt) {
    return {
      next: {
        ...current,
        mode: 'maintenance',
        maintenanceEndsAt: nowMs + SERVER_MAINTENANCE_DURATION_MS,
        activeAnnouncementMin: null,
        activeAnnouncementAt: nowMs,
        ttsUrl: null,
      },
      announcedMinute: null,
      enteredMaintenance: true,
      recoveredFromMaintenance: false,
    };
  }

  const nextMark = resolveNextRestartAnnouncement(current, nowMs);
  if (nextMark !== null) {
    return {
      next: {
        ...current,
        announcedMarks: [...current.announcedMarks, nextMark],
        activeAnnouncementMin: nextMark,
        activeAnnouncementAt: nowMs,
        ttsUrl: getRestartTtsUrl(nextMark),
      },
      announcedMinute: nextMark,
      enteredMaintenance: false,
      recoveredFromMaintenance: false,
    };
  }

  return {
    next: current,
    announcedMinute: null,
    enteredMaintenance: false,
    recoveredFromMaintenance: false,
  };
}

export function formatCountdownMmSs(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatCountdownClock(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  if (totalSec >= 3600) {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return formatCountdownMmSs(remainingMs);
}

export const SERVER_RESTART_STORAGE_KEY = 'kfw2_server_restart_state_v1';
export const SERVER_RESTART_ANNOUNCED_KEY = 'kfw2_server_restart_last_tts_v1';

const VALID_MINUTE_MARKS = new Set<number>(SERVER_RESTART_MINUTE_MARKS);

export function sanitizeServerRestartState(raw: unknown): ServerRestartState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const cycleId = typeof obj.cycleId === 'string' && obj.cycleId.trim() ? obj.cycleId.trim() : null;
  const mode: ServerRestartMode | null =
    obj.mode === 'countdown' || obj.mode === 'maintenance' ? obj.mode : null;
  const initialMinutesNum = Number(obj.initialMinutes);
  const targetAt = Number(obj.targetAt);
  if (!cycleId || !mode || !VALID_MINUTE_MARKS.has(initialMinutesNum) || !Number.isFinite(targetAt) || targetAt <= 0) {
    return null;
  }

  const maintenanceEndsAt =
    obj.maintenanceEndsAt === null || obj.maintenanceEndsAt === undefined
      ? null
      : Number.isFinite(Number(obj.maintenanceEndsAt))
        ? Number(obj.maintenanceEndsAt)
        : null;

  const announcedMarks: ServerRestartMinuteMark[] = Array.isArray(obj.announcedMarks)
    ? Array.from(
        new Set(
          obj.announcedMarks
            .map((m) => Number(m))
            .filter((m): m is ServerRestartMinuteMark => VALID_MINUTE_MARKS.has(m)),
        ),
      )
    : [];

  const activeMinNum = obj.activeAnnouncementMin == null ? null : Number(obj.activeAnnouncementMin);
  const activeAnnouncementMin: ServerRestartMinuteMark | null =
    activeMinNum !== null && VALID_MINUTE_MARKS.has(activeMinNum)
      ? (activeMinNum as ServerRestartMinuteMark)
      : null;

  const activeAnnouncementAt =
    obj.activeAnnouncementAt == null
      ? null
      : Number.isFinite(Number(obj.activeAnnouncementAt))
        ? Number(obj.activeAnnouncementAt)
        : null;

  const ttsUrl =
    typeof obj.ttsUrl === 'string' && obj.ttsUrl.startsWith('/assets/')
      ? obj.ttsUrl
      : activeAnnouncementMin !== null
        ? getRestartTtsUrl(activeAnnouncementMin)
        : null;

  const scheduledTimeLabel =
    typeof obj.scheduledTimeLabel === 'string' && /^\d{2}:\d{2}$/.test(obj.scheduledTimeLabel)
      ? obj.scheduledTimeLabel
      : undefined;

  return {
    cycleId,
    mode,
    initialMinutes: initialMinutesNum as ServerRestartMinuteMark,
    targetAt,
    ...(scheduledTimeLabel ? { scheduledTimeLabel } : {}),
    maintenanceEndsAt,
    announcedMarks,
    activeAnnouncementMin,
    activeAnnouncementAt,
    ttsUrl,
  };
}

/**
 * Restores a persisted restart cycle against wall-clock `nowMs`.
 * Players who close and reopen the browser/app cannot reset or dodge an active countdown:
 * - If still in countdown, keeps the exact remaining time and marks any skipped thresholds as passed.
 * - If the countdown elapsed while away within the maintenance window, jumps straight into maintenance.
 * - If maintenance already finished while away, starts a fresh non-repeating cycle.
 */
export function reconcileServerRestartStateOnLoad(
  rawSaved: unknown,
  nowMs: number,
  rng: () => number = Math.random,
): ServerRestartState {
  const saved = sanitizeServerRestartState(rawSaved);
  if (!saved) {
    return createServerRestartCycle(nowMs, null, rng);
  }

  // Upgrade any legacy non-Thailand-schedule random cycle to the authoritative daily schedule
  if (!saved.cycleId.startsWith('rst_th_')) {
    return createServerRestartCycle(nowMs, saved.initialMinutes, rng);
  }

  if (saved.mode === 'countdown') {
    if (nowMs >= saved.targetAt) {
      const expectedMaintEnd = saved.targetAt + SERVER_MAINTENANCE_DURATION_MS;
      if (nowMs < expectedMaintEnd) {
        return {
          ...saved,
          mode: 'maintenance',
          maintenanceEndsAt: expectedMaintEnd,
          activeAnnouncementMin: null,
          activeAnnouncementAt: saved.targetAt,
          ttsUrl: null,
        };
      }
      return createServerRestartCycle(nowMs, saved.initialMinutes, rng, undefined, saved.cycleId);
    }

    // Mark any intermediate marks that already passed while the player was away so we don't spam-play them
    const remainMinCeil = Math.ceil((saved.targetAt - nowMs) / 60_000);
    const mergedMarks = new Set<ServerRestartMinuteMark>(saved.announcedMarks);
    for (const mark of SERVER_RESTART_MINUTE_MARKS) {
      if (mark <= saved.initialMinutes && remainMinCeil < mark) {
        mergedMarks.add(mark);
      }
    }
    return {
      ...saved,
      announcedMarks: Array.from(mergedMarks),
    };
  }

  // saved.mode === 'maintenance'
  const endsAt = saved.maintenanceEndsAt ?? saved.targetAt + SERVER_MAINTENANCE_DURATION_MS;
  if (nowMs >= endsAt) {
    return createServerRestartCycle(nowMs, saved.initialMinutes, rng, undefined, saved.cycleId);
  }
  return {
    ...saved,
    maintenanceEndsAt: endsAt,
  };
}

export function loadClientRestartState(nowMs: number = Date.now()): ServerRestartState {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(SERVER_RESTART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return reconcileServerRestartStateOnLoad(parsed, nowMs);
      }
    }
  } catch {
    // ignore storage errors
  }
  const fresh = createServerRestartCycle(nowMs);
  saveClientRestartState(fresh);
  return fresh;
}

export function saveClientRestartState(state: ServerRestartState): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SERVER_RESTART_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore quota/privacy errors
  }
}

export function loadLastPlayedRestartAnnouncementKey(): string {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(SERVER_RESTART_ANNOUNCED_KEY) ?? '';
    }
  } catch {
    // ignore
  }
  return '';
}

export function saveLastPlayedRestartAnnouncementKey(key: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SERVER_RESTART_ANNOUNCED_KEY, key);
    }
  } catch {
    // ignore
  }
}
