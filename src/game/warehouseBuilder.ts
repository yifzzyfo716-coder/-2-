import { WAREHOUSE_BUILD_ZONE, getCatalogItem } from './catalog';
import type { PlacedSpeaker } from './types';

export const WAREHOUSE_STUDIO_MAX_UNITS = 300;
export const WAREHOUSE_SNAP_STEPS = [0.1, 0.25, 0.5, 1, 2] as const;
export const WAREHOUSE_ANGLE_STEPS_DEG = [15, 22.5, 45, 90] as const;
export const WAREHOUSE_UNDO_MAX_DEPTH = 30;

export function cycleStepValue(values: readonly number[], current: number): number {
  const idx = values.findIndex((v) => Math.abs(v - current) < 1e-4);
  if (idx === -1) return values[0];
  return values[(idx + 1) % values.length];
}

export function formatStudioPrice(amount: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
  return `${safe.toLocaleString()}$`;
}

export function computeStudioTotalValue(speakers: readonly PlacedSpeaker[]): number {
  let total = 0;
  for (const sp of speakers) {
    const meta = getCatalogItem(sp.catalogId);
    if (meta) total += meta.price;
  }
  return Math.round(total);
}

export function cloneSpeakersSnapshot(speakers: readonly PlacedSpeaker[]): PlacedSpeaker[] {
  return speakers.map((sp) => ({
    ...sp,
    ampBands: sp.ampBands ? [...sp.ampBands] : undefined,
  }));
}

export function pushDraftUndoSnapshot(
  stack: readonly PlacedSpeaker[][],
  snapshot: readonly PlacedSpeaker[],
  maxDepth = WAREHOUSE_UNDO_MAX_DEPTH,
): PlacedSpeaker[][] {
  const next = [...stack, cloneSpeakersSnapshot(snapshot)];
  if (next.length > maxDepth) {
    return next.slice(next.length - maxDepth);
  }
  return next;
}

export function popDraftUndoSnapshot(
  stack: readonly PlacedSpeaker[][],
): { nextStack: PlacedSpeaker[][]; restored: PlacedSpeaker[] | null } {
  if (stack.length === 0) {
    return { nextStack: [], restored: null };
  }
  const restored = stack[stack.length - 1];
  return {
    nextStack: stack.slice(0, stack.length - 1),
    restored: cloneSpeakersSnapshot(restored),
  };
}

export function clampWarehousePosition(x: number, y: number, z: number): { x: number; y: number; z: number } {
  const pad = 0.25;
  const cx = Math.max(WAREHOUSE_BUILD_ZONE.minX + pad, Math.min(WAREHOUSE_BUILD_ZONE.maxX - pad, x));
  const cz = Math.max(WAREHOUSE_BUILD_ZONE.minZ + pad, Math.min(WAREHOUSE_BUILD_ZONE.maxZ - pad, z));
  const cy = Math.max(WAREHOUSE_BUILD_ZONE.floorY, Math.min(WAREHOUSE_BUILD_ZONE.floorY + 10, y));
  return {
    x: Number(cx.toFixed(3)),
    y: Number(cy.toFixed(3)),
    z: Number(cz.toFixed(3)),
  };
}

export function duplicateSpeakerInWarehouse(
  source: PlacedSpeaker,
  offsetX: number,
  offsetZ = 0,
  idPrefix = 'draft_',
): PlacedSpeaker {
  const rawX = source.x + offsetX;
  const rawZ = source.z + offsetZ;
  const wrappedX =
    rawX > WAREHOUSE_BUILD_ZONE.maxX - 0.35
      ? source.x - Math.abs(offsetX || 0.8)
      : rawX < WAREHOUSE_BUILD_ZONE.minX + 0.35
        ? source.x + Math.abs(offsetX || 0.8)
        : rawX;
  const clamped = clampWarehousePosition(wrappedX, source.y, rawZ);
  const rand = Math.random().toString(36).slice(2, 7);
  return {
    ...source,
    id: `${idPrefix}${Date.now()}_${rand}`,
    x: clamped.x,
    y: clamped.y,
    z: clamped.z,
    ampBands: source.ampBands ? [...source.ampBands] : undefined,
    isDraftBuild: idPrefix === 'draft_' ? true : source.isDraftBuild,
  };
}

export function applyBatchMoveSpeakers(
  speakers: readonly PlacedSpeaker[],
  ids: ReadonlySet<string>,
  delta: { dx?: number; dy?: number; dz?: number; dRotY?: number },
  clampToWarehouse: boolean,
): PlacedSpeaker[] {
  if (ids.size === 0) return [...speakers];
  return speakers.map((sp) => {
    if (!ids.has(sp.id)) return sp;
    const rawX = sp.x + (delta.dx ?? 0);
    const rawY = sp.y + (delta.dy ?? 0);
    const rawZ = sp.z + (delta.dz ?? 0);
    const pos = clampToWarehouse
      ? clampWarehousePosition(rawX, rawY, rawZ)
      : {
          x: Number(rawX.toFixed(3)),
          y: Number(Math.max(0, rawY).toFixed(3)),
          z: Number(rawZ.toFixed(3)),
        };
    const nextRotY = sp.rotY + (delta.dRotY ?? 0);
    return {
      ...sp,
      x: pos.x,
      y: pos.y,
      z: pos.z,
      rotY: Number(nextRotY.toFixed(4)),
    };
  });
}

export function applyBatchSnapFloor(
  speakers: readonly PlacedSpeaker[],
  ids: ReadonlySet<string>,
  floorY: number,
): PlacedSpeaker[] {
  if (ids.size === 0) return [...speakers];
  const safeY = Number(Math.max(0, floorY).toFixed(3));
  return speakers.map((sp) => (ids.has(sp.id) ? { ...sp, y: safeY } : sp));
}

export function applyBatchResetRotation(
  speakers: readonly PlacedSpeaker[],
  ids: ReadonlySet<string>,
): PlacedSpeaker[] {
  if (ids.size === 0) return [...speakers];
  return speakers.map((sp) => (ids.has(sp.id) ? { ...sp, rotY: 0 } : sp));
}

export function formatCategoryEnglishTag(category: string): string {
  switch (category) {
    case 'sub':
      return 'SUBWOOFER';
    case 'mid':
      return 'MID SPEAKER';
    case 'high':
      return 'HIGH / HORN';
    case 'full_range':
      return 'FULL RANGE';
    case 'amp':
      return 'POWER AMP';
    case 'decorations':
      return 'DECORATION';
    case 'blocks':
      return 'STRUCTURE';
    default:
      return 'ACCESSORY';
  }
}
