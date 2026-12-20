export interface CameraDragState {
  active: boolean;
  pointerId: number | null;
  pointerType: string;
  lastX: number;
  lastY: number;
  downX: number;
  downY: number;
  lastActivityMs: number;
}

export function createInitialCameraDragState(): CameraDragState {
  return {
    active: false,
    pointerId: null,
    pointerType: '',
    lastX: 0,
    lastY: 0,
    downX: 0,
    downY: 0,
    lastActivityMs: 0,
  };
}

/**
 * Starts a camera drag cleanly. Recovers automatically if a previous drag went stale
 * (e.g. pointerup happened outside an iframe or browser dropped pointercancel).
 */
export function startCameraDrag(
  state: CameraDragState,
  pointerId: number,
  pointerType: string,
  clientX: number,
  clientY: number,
  nowMs: number,
): CameraDragState {
  const isStale = state.active && nowMs - state.lastActivityMs > 3500;
  // For mouse, a fresh pointerdown always supersedes any stale drag; for touch, ignore 2nd finger unless stale
  if (state.active && !isStale && pointerType === 'touch' && state.pointerId !== pointerId) {
    return state;
  }
  return {
    active: true,
    pointerId,
    pointerType,
    lastX: clientX,
    lastY: clientY,
    downX: clientX,
    downY: clientY,
    lastActivityMs: nowMs,
  };
}

export function moveCameraDrag(
  state: CameraDragState,
  pointerId: number,
  pointerType: string,
  buttons: number,
  clientX: number,
  clientY: number,
  nowMs: number,
): { next: CameraDragState; dx: number; dy: number } {
  if (!state.active || state.pointerId !== pointerId) {
    return { next: state, dx: 0, dy: 0 };
  }
  // If a mouse button was released outside the window/iframe, auto-release cleanly instead of sticking
  if (pointerType === 'mouse' && buttons === 0) {
    return { next: createInitialCameraDragState(), dx: 0, dy: 0 };
  }
  const dx = clientX - state.lastX;
  const dy = clientY - state.lastY;
  return {
    next: {
      ...state,
      lastX: clientX,
      lastY: clientY,
      lastActivityMs: nowMs,
    },
    dx,
    dy,
  };
}

export function endCameraDrag(
  state: CameraDragState,
  pointerId: number | null,
  clientX: number,
  clientY: number,
): { next: CameraDragState; wasActive: boolean; movedDist: number } {
  if (!state.active) {
    return { next: state, wasActive: false, movedDist: 0 };
  }
  if (pointerId !== null && state.pointerId !== pointerId) {
    return { next: state, wasActive: false, movedDist: 0 };
  }
  const movedDist = Math.hypot(clientX - state.downX, clientY - state.downY);
  return {
    next: createInitialCameraDragState(),
    wasActive: true,
    movedDist,
  };
}

export function cancelCameraDrag(
  state: CameraDragState,
  pointerId?: number | null,
): CameraDragState {
  if (!state.active) return state;
  if (pointerId !== undefined && pointerId !== null && state.pointerId !== pointerId) {
    return state;
  }
  return createInitialCameraDragState();
}

export interface JoystickVector {
  knobX: number;
  knobY: number;
  normX: number;
  normY: number;
}

export function computeJoystickVector(
  clientX: number,
  clientY: number,
  centerX: number,
  centerY: number,
  radius: number,
): JoystickVector {
  const safeRadius = Math.max(1, radius);
  let dx = clientX - centerX;
  let dy = clientY - centerY;
  const dist = Math.hypot(dx, dy);
  if (dist > safeRadius) {
    dx = (dx / dist) * safeRadius;
    dy = (dy / dist) * safeRadius;
  }
  return {
    knobX: dx,
    knobY: dy,
    normX: dx / safeRadius,
    normY: dy / safeRadius,
  };
}

export type DeviceMode = 'mobile' | 'tablet' | 'desktop';

export interface ViewportProfile {
  deviceMode: DeviceMode;
  showTouchControls: boolean;
  isCompactMobile: boolean;
  uiScale: number;
}

import type { TouchControlsMode } from './types';

export interface HardwareInputCapabilities {
  hasFinePointer: boolean;
  canHover: boolean;
  hasAnyFinePointer: boolean;
  hasAnyHover: boolean;
  hasTouch: boolean;
  seenMouseEvent: boolean;
  seenKeyboardEvent: boolean;
  lastInputType: 'mouse_keyboard' | 'touch' | null;
  isMobileDevice?: boolean;
}

export function detectIsMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { userAgentData?: { mobile?: boolean } };
  if (nav.userAgentData?.mobile === true) return true;
  const ua = navigator.userAgent || '';
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|; wv\)/i.test(ua)) {
    return true;
  }
  // iPadOS Safari defaults to Macintosh UA while reporting multi-touch points
  if (/Macintosh/i.test(ua) && (navigator.maxTouchPoints ?? 0) > 1) {
    return true;
  }
  return false;
}

/**
 * Determines whether a hardware mouse & keyboard setup is connected and active.
 * - True immediately on desktop PCs and touchscreen laptops whose primary pointer supports fine hover.
 * - On real mobile devices (Android/iOS/WebView) with touchscreens, keeps touch walk controls active
 *   until genuine external mouse + keyboard events arrive, and immediately restores touch controls on tap.
 * - False on pure touch devices (smartphones/tablets) or when switching back to touch on a coarse primary pointer.
 */
export function detectDesktopMouseKeyboard(caps: HardwareInputCapabilities): boolean {
  if (caps.isMobileDevice && caps.hasTouch) {
    if (caps.lastInputType !== 'mouse_keyboard') {
      return false;
    }
    return caps.seenMouseEvent && caps.seenKeyboardEvent;
  }
  if (caps.hasFinePointer && caps.canHover) {
    return true;
  }
  if (caps.lastInputType === 'touch') {
    return false;
  }
  if (caps.seenMouseEvent && caps.seenKeyboardEvent) {
    return true;
  }
  if (caps.hasAnyFinePointer && caps.hasAnyHover && (caps.seenMouseEvent || caps.seenKeyboardEvent)) {
    return true;
  }
  return false;
}

export function readBrowserHardwareCapabilities(
  prev?: Partial<HardwareInputCapabilities>,
): HardwareInputCapabilities {
  if (typeof window === 'undefined') {
    return {
      hasFinePointer: true,
      canHover: true,
      hasAnyFinePointer: true,
      hasAnyHover: true,
      hasTouch: false,
      seenMouseEvent: prev?.seenMouseEvent ?? false,
      seenKeyboardEvent: prev?.seenKeyboardEvent ?? false,
      lastInputType: prev?.lastInputType ?? null,
      isMobileDevice: false,
    };
  }
  const mm = typeof window.matchMedia === 'function' ? window.matchMedia.bind(window) : null;
  return {
    hasFinePointer: mm ? mm('(pointer: fine)').matches : false,
    canHover: mm ? mm('(hover: hover)').matches : false,
    hasAnyFinePointer: mm ? mm('(any-pointer: fine)').matches : false,
    hasAnyHover: mm ? mm('(any-hover: hover)').matches : false,
    hasTouch: 'ontouchstart' in window || (navigator.maxTouchPoints ?? 0) > 0,
    seenMouseEvent: prev?.seenMouseEvent ?? false,
    seenKeyboardEvent: prev?.seenKeyboardEvent ?? false,
    lastInputType: prev?.lastInputType ?? null,
    isMobileDevice: detectIsMobileBrowser(),
  };
}

export function shouldIgnoreKeyboardEventForInputDetection(
  targetTagName?: string | null,
  isContentEditable?: boolean,
  key?: string,
  code?: string,
  isComposing?: boolean,
): boolean {
  if (isComposing || !code || key === 'Unidentified' || key === 'Process') {
    return true;
  }
  if (isContentEditable) return true;
  const tag = (targetTagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  return false;
}

export function resolveEffectiveShowTouchControls(
  profileShowTouchControls: boolean,
  mode: TouchControlsMode = 'auto',
): boolean {
  if (mode === 'always') return true;
  if (mode === 'off') return false;
  return profileShowTouchControls;
}

export function computeDpadVector(pressed: {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}): { normX: number; normY: number } {
  const x = (pressed.right ? 1 : 0) - (pressed.left ? 1 : 0);
  const y = (pressed.down ? 1 : 0) - (pressed.up ? 1 : 0);
  if (x === 0 && y === 0) return { normX: 0, normY: 0 };
  const len = Math.hypot(x, y);
  return { normX: x / len, normY: y / len };
}

export function shouldShowFreeCamTouchControls(
  freeCamActive: boolean,
  showTouchControls: boolean,
): boolean {
  return freeCamActive && showTouchControls;
}

/**
 * Classifies the active viewport into 'mobile' (smartphones, typically <= 540px short edge
 * or < 768px width), 'tablet' (mid-size screens >= 768px with > 540px short edge), or 'desktop'.
 * When a hardware mouse & keyboard are connected (`hasMouseKeyboard = true`), virtual touch
 * controls (on-screen joystick, jump, sprint, vehicle touch pedals, and FreeCam touch pads) are always hidden.
 */
export function classifyViewportDevice(
  width: number,
  height: number,
  hasTouch: boolean,
  hasMouseKeyboard = false,
  isMobileDevice = false,
): ViewportProfile {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const minDim = Math.min(safeW, safeH);
  const isCompactWindow = minDim <= 540 || safeW < 768;

  if (hasMouseKeyboard) {
    return {
      deviceMode: 'desktop',
      showTouchControls: false,
      isCompactMobile: isCompactWindow,
      uiScale: isCompactWindow ? (minDim <= 380 ? 0.85 : 0.9) : 1,
    };
  }

  // Smartphones (portrait or landscape, e.g. 667x375, 844x390, 932x430)
  if (isCompactWindow) {
    return {
      deviceMode: 'mobile',
      showTouchControls: true,
      isCompactMobile: true,
      uiScale: minDim <= 380 ? 0.8 : 0.85,
    };
  }

  // Tablets & mobile browsers in "Desktop Site" mode (e.g. iPad 768x1024, 1024x768, 1280x800, or Android tablet > 1366)
  if (hasTouch && (safeW <= 1366 || isMobileDevice)) {
    return {
      deviceMode: 'tablet',
      showTouchControls: true,
      isCompactMobile: false,
      uiScale: 1,
    };
  }

  // Desktop / Large PC screens
  return {
    deviceMode: 'desktop',
    showTouchControls: false,
    isCompactMobile: false,
    uiScale: 1,
  };
}

export type ResponsiveModalTier = 'mobile' | 'tablet' | 'desktop';

export interface ResponsiveModalLayout {
  tier: ResponsiveModalTier;
  isShortLandscape: boolean;
  width: number;
  height: number;
}

/**
 * Pure viewport-size classifier for Language, Graphics, and Settings UI dialogs.
 * Responds strictly to live screen/window dimensions (independent of mouse/keyboard presence)
 * so Android APK phones (both narrow portrait and short landscape), tablets, and desktop PCs
 * immediately size dialogs appropriately on open, resize, or rotation.
 */
export function classifyResponsiveModalLayout(
  width: number,
  height: number,
): ResponsiveModalLayout {
  const safeW = Math.max(1, Math.round(Number.isFinite(width) ? width : 1280));
  const safeH = Math.max(1, Math.round(Number.isFinite(height) ? height : 720));
  const minDim = Math.min(safeW, safeH);
  const isShortLandscape = safeW > safeH && safeH <= 520;

  if (safeW <= 640 || minDim <= 520) {
    return {
      tier: 'mobile',
      isShortLandscape,
      width: safeW,
      height: safeH,
    };
  }

  if (safeW <= 1080 || (safeH <= 740 && safeW <= 1200)) {
    return {
      tier: 'tablet',
      isShortLandscape: false,
      width: safeW,
      height: safeH,
    };
  }

  return {
    tier: 'desktop',
    isShortLandscape: false,
    width: safeW,
    height: safeH,
  };
}

export function readLiveViewportDimensions(): { width: number; height: number } {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 720 };
  }
  const vv = window.visualViewport;
  const width = vv && vv.width > 0 ? Math.min(window.innerWidth || vv.width, vv.width) : window.innerWidth;
  const height = vv && vv.height > 0 ? Math.min(window.innerHeight || vv.height, vv.height) : window.innerHeight;
  return {
    width: Math.max(1, Math.round(width || 1280)),
    height: Math.max(1, Math.round(height || 720)),
  };
}


