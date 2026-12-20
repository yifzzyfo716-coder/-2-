import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  RotateCw,
  Smartphone,
  Zap,
} from './Icons';
import { t, pickLangText } from '../game/i18n';
import { computeDpadVector, computeJoystickVector } from '../game/inputHelpers';
import type { LanguageCode, MobileWalkControlStyle } from '../game/types';

interface MobileControlsProps {
  lang?: LanguageCode;
  visible: boolean;
  compact?: boolean;
  sprinting: boolean;
  walkStyle?: MobileWalkControlStyle;
  onChangeWalkStyle?: (style: MobileWalkControlStyle) => void;
  onJoystickMove: (x: number, y: number) => void;
  onJump: () => void;
  onToggleSprint: () => void;
}

type DpadDir = 'up' | 'down' | 'left' | 'right';

export const MobileControls: React.FC<MobileControlsProps> = ({
  lang = 'th',
  visible,
  compact = false,
  sprinting,
  walkStyle = 'joystick',
  onChangeWalkStyle,
  onJoystickMove,
  onJump,
  onToggleSprint,
}) => {
  const joyRadius = compact ? 34 : 48;
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const sprintPointerHandledRef = useRef<boolean>(false);
  const jumpPointerHandledRef = useRef<boolean>(false);
  const dpadPointersRef = useRef<Map<number, DpadDir>>(new Map());
  const onJoystickMoveRef = useRef(onJoystickMove);
  onJoystickMoveRef.current = onJoystickMove;

  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [stickNorm, setStickNorm] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const [dpadPressed, setDpadPressed] = useState<{
    up: boolean;
    down: boolean;
    left: boolean;
    right: boolean;
  }>({ up: false, down: false, left: false, right: false });
  const [jumpPressed, setJumpPressed] = useState(false);

  const updateStick = useCallback(
    (clientX: number, clientY: number) => {
      const el = baseRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vec = computeJoystickVector(
        clientX,
        clientY,
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
        joyRadius,
      );
      setKnobOffset({ x: vec.knobX, y: vec.knobY });
      setStickNorm({ x: vec.normX, y: vec.normY });
      onJoystickMoveRef.current(vec.normX, vec.normY);
    },
    [joyRadius],
  );

  const syncDpadState = useCallback(() => {
    const next = { up: false, down: false, left: false, right: false };
    for (const dir of dpadPointersRef.current.values()) {
      next[dir] = true;
    }
    setDpadPressed(next);
    const vec = computeDpadVector(next);
    onJoystickMoveRef.current(vec.normX, vec.normY);
  }, []);

  const resetAllWalkInput = useCallback(() => {
    pointerIdRef.current = null;
    dpadPointersRef.current.clear();
    setStickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    setStickNorm({ x: 0, y: 0 });
    setDpadPressed({ up: false, down: false, left: false, right: false });
    onJoystickMoveRef.current(0, 0);
  }, []);

  // Track joystick & D-pad pointers globally on window so thumb dragging outside or inside iframes never drops
  useEffect(() => {
    if (!visible) {
      resetAllWalkInput();
      return;
    }

    const handleWindowPointerMove = (e: PointerEvent) => {
      if (pointerIdRef.current !== null && pointerIdRef.current === e.pointerId) {
        updateStick(e.clientX, e.clientY);
      }
    };

    const handleWindowPointerEnd = (e: PointerEvent) => {
      if (pointerIdRef.current !== null && pointerIdRef.current === e.pointerId) {
        pointerIdRef.current = null;
        setStickActive(false);
        setKnobOffset({ x: 0, y: 0 });
        setStickNorm({ x: 0, y: 0 });
        onJoystickMoveRef.current(0, 0);
      }
      if (dpadPointersRef.current.has(e.pointerId)) {
        dpadPointersRef.current.delete(e.pointerId);
        syncDpadState();
      }
    };

    const handleVisibilityOrBlur = () => {
      if (pointerIdRef.current !== null || dpadPointersRef.current.size > 0) {
        resetAllWalkInput();
      }
    };

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerEnd);
    window.addEventListener('pointercancel', handleWindowPointerEnd);
    window.addEventListener('touchcancel', handleVisibilityOrBlur);
    window.addEventListener('blur', handleVisibilityOrBlur);
    document.addEventListener('visibilitychange', handleVisibilityOrBlur);
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerEnd);
      window.removeEventListener('pointercancel', handleWindowPointerEnd);
      window.removeEventListener('touchcancel', handleVisibilityOrBlur);
      window.removeEventListener('blur', handleVisibilityOrBlur);
      document.removeEventListener('visibilitychange', handleVisibilityOrBlur);
    };
  }, [visible, updateStick, syncDpadState, resetAllWalkInput]);

  useEffect(() => {
    resetAllWalkInput();
  }, [walkStyle, resetAllWalkInput]);

  // Prevent mobile browsers from scrolling/cancelling touch gestures started on the joystick pad
  useEffect(() => {
    const el = baseRef.current;
    if (!el || !visible || walkStyle !== 'joystick') return;
    const preventTouchScroll = (e: TouchEvent) => {
      e.preventDefault();
    };
    el.addEventListener('touchmove', preventTouchScroll, { passive: false });
    return () => {
      el.removeEventListener('touchmove', preventTouchScroll);
    };
  }, [visible, walkStyle]);

  const fireJump = useCallback(() => {
    setJumpPressed(true);
    onJump();
    window.setTimeout(() => setJumpPressed(false), 160);
  }, [onJump]);

  const toggleSprint = useCallback(() => {
    onToggleSprint();
  }, [onToggleSprint]);

  const handleDpadDown = (dir: DpadDir) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dpadPointersRef.current.set(e.pointerId, dir);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Window listeners handle release smoothly
    }
    syncDpadState();
  };

  const handleDpadUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (dpadPointersRef.current.has(e.pointerId)) {
      dpadPointersRef.current.delete(e.pointerId);
      syncDpadState();
    }
  };

  if (!visible) return null;

  const walkLabel = t(lang, 'mobileWalkLabel');
  const nextStyle: MobileWalkControlStyle = walkStyle === 'dpad' ? 'joystick' : 'dpad';

  return (
    <div
      data-testid="mobile-controls-layer"
      className="fixed inset-x-0 bottom-0 z-30 pointer-events-none select-none touch-none"
    >
      {/* Compact Style Switch Chip right above Walk Pad (Joystick <-> 4-Way D-Pad) */}
      {onChangeWalkStyle && (
        <button
          type="button"
          data-testid="mobile-walk-style-toggle"
          onPointerDown={(e) => {
            e.stopPropagation();
          }}
          onClick={(e) => {
            e.stopPropagation();
            onChangeWalkStyle(nextStyle);
          }}
          aria-label={t(lang, 'settingsWalkStyleLabel')}
          className={`pointer-events-auto fixed rounded-full bg-[#0d1016]/85 border border-white/25 text-slate-200 hover:border-amber-400/70 hover:text-amber-300 font-bold shadow-lg cursor-pointer touch-none flex items-center gap-1 ${
            compact
              ? 'left-2.5 bottom-[110px] px-2 py-0.5 text-[9px]'
              : 'left-4 bottom-[148px] px-2.5 py-1 text-[10px]'
          }`}
        >
          <span>{walkStyle === 'dpad' ? t(lang, 'mobileWalkModeDpad') : t(lang, 'mobileWalkModeStick')}</span>
          <span className="text-amber-400">⇄</span>
        </button>
      )}

      {walkStyle === 'dpad' ? (
        /* Left 4-Way Directional Walk D-Pad Buttons */
        <div
          data-testid="mobile-dpad"
          aria-label={walkLabel}
          className={`pointer-events-auto fixed touch-none grid grid-cols-3 grid-rows-3 gap-1 ${
            compact ? 'left-2.5 bottom-2.5 w-[104px] h-[104px]' : 'left-4 bottom-4 w-[136px] h-[136px]'
          }`}
        >
          <div />
          <button
            type="button"
            data-testid="mobile-dpad-up"
            aria-label={t(lang, 'settingsKeyForward')}
            onPointerDown={handleDpadDown('up')}
            onPointerUp={handleDpadUp}
            onPointerCancel={handleDpadUp}
            className={`rounded-lg border-2 flex items-center justify-center shadow-lg touch-none cursor-pointer transition-transform ${
              dpadPressed.up
                ? 'bg-amber-400 border-white text-[#0b0d11] scale-95'
                : 'bg-[#0d1016]/88 border-white/30 text-white active:scale-95'
            }`}
          >
            <ArrowUp className={compact ? 'w-4 h-4 stroke-[2.6]' : 'w-5 h-5 stroke-[2.6]'} />
          </button>
          <div />

          <button
            type="button"
            data-testid="mobile-dpad-left"
            aria-label={t(lang, 'settingsKeyLeft')}
            onPointerDown={handleDpadDown('left')}
            onPointerUp={handleDpadUp}
            onPointerCancel={handleDpadUp}
            className={`rounded-lg border-2 flex items-center justify-center shadow-lg touch-none cursor-pointer transition-transform ${
              dpadPressed.left
                ? 'bg-amber-400 border-white text-[#0b0d11] scale-95'
                : 'bg-[#0d1016]/88 border-white/30 text-white active:scale-95'
            }`}
          >
            <ArrowLeft className={compact ? 'w-4 h-4 stroke-[2.6]' : 'w-5 h-5 stroke-[2.6]'} />
          </button>

          <div className="rounded-lg bg-[#141a26]/85 border border-amber-400/40 flex items-center justify-center pointer-events-none">
            <span className={`${compact ? 'text-[9px]' : 'text-[10px]'} font-extrabold text-amber-300 leading-none`}>
              {walkLabel}
            </span>
          </div>

          <button
            type="button"
            data-testid="mobile-dpad-right"
            aria-label={t(lang, 'settingsKeyRight')}
            onPointerDown={handleDpadDown('right')}
            onPointerUp={handleDpadUp}
            onPointerCancel={handleDpadUp}
            className={`rounded-lg border-2 flex items-center justify-center shadow-lg touch-none cursor-pointer transition-transform ${
              dpadPressed.right
                ? 'bg-amber-400 border-white text-[#0b0d11] scale-95'
                : 'bg-[#0d1016]/88 border-white/30 text-white active:scale-95'
            }`}
          >
            <ArrowRight className={compact ? 'w-4 h-4 stroke-[2.6]' : 'w-5 h-5 stroke-[2.6]'} />
          </button>

          <div />
          <button
            type="button"
            data-testid="mobile-dpad-down"
            aria-label={t(lang, 'settingsKeyBackward')}
            onPointerDown={handleDpadDown('down')}
            onPointerUp={handleDpadUp}
            onPointerCancel={handleDpadUp}
            className={`rounded-lg border-2 flex items-center justify-center shadow-lg touch-none cursor-pointer transition-transform ${
              dpadPressed.down
                ? 'bg-amber-400 border-white text-[#0b0d11] scale-95'
                : 'bg-[#0d1016]/88 border-white/30 text-white active:scale-95'
            }`}
          >
            <ArrowDown className={compact ? 'w-4 h-4 stroke-[2.6]' : 'w-5 h-5 stroke-[2.6]'} />
          </button>
          <div />
        </div>
      ) : (
        /* Left Virtual Analog Joystick + Directional Arrow Guides & Walk Label */
        <div
          ref={baseRef}
          role="slider"
          aria-valuenow={Math.round(Math.hypot(knobOffset.x, knobOffset.y))}
          data-testid="mobile-joystick"
          aria-label={walkLabel}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            pointerIdRef.current = e.pointerId;
            setStickActive(true);
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Window listeners track seamlessly even if pointer capture is rejected
            }
            updateStick(e.clientX, e.clientY);
          }}
          className={`pointer-events-auto fixed rounded-full border-2 shadow-2xl flex items-center justify-center touch-none cursor-grab active:cursor-grabbing ${
            compact ? 'left-2.5 bottom-2.5 w-24 h-24' : 'left-4 bottom-4 w-32 h-32'
          } ${
            stickActive
              ? 'bg-[#121826]/90 border-amber-400/80'
              : 'bg-[#0d1016]/85 border-white/30'
          }`}
        >
          {/* Crosshair ring guides */}
          <div
            className={`${compact ? 'w-14 h-14' : 'w-20 h-20'} rounded-full border border-white/15 pointer-events-none`}
          />

          {/* Clear directional arrow cues so players immediately recognize walk controls & can tap or drag */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 leading-none font-bold ${
              compact ? 'text-[10px]' : 'text-xs'
            } ${stickNorm.y < -0.25 ? 'text-amber-300' : 'text-slate-300/80'}`}
          >
            ▲
          </span>
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 leading-none font-bold ${
              compact ? 'text-[10px]' : 'text-xs'
            } ${stickNorm.y > 0.25 ? 'text-amber-300' : 'text-slate-300/80'}`}
          >
            ▼
          </span>
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2 leading-none font-bold ${
              compact ? 'text-[10px]' : 'text-xs'
            } ${stickNorm.x < -0.25 ? 'text-amber-300' : 'text-slate-300/80'}`}
          >
            ◀
          </span>
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 leading-none font-bold ${
              compact ? 'text-[10px]' : 'text-xs'
            } ${stickNorm.x > 0.25 ? 'text-amber-300' : 'text-slate-300/80'}`}
          >
            ▶
          </span>

          {/* Movable analog thumb knob with clear "Walk" label */}
          <div
            className={`absolute ${compact ? 'w-9 h-9' : 'w-12 h-12'} rounded-full border-2 shadow-lg pointer-events-none flex items-center justify-center ${
              stickActive
                ? 'bg-amber-400 border-white scale-105'
                : 'bg-amber-500/95 border-amber-200'
            }`}
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          >
            <span
              className={`${compact ? 'text-[9px]' : 'text-[11px]'} font-display font-extrabold text-[#0b0d11] leading-none`}
            >
              {walkLabel}
            </span>
          </div>
        </div>
      )}

      {/* Right Action Cluster: Sprint & Jump Buttons */}
      <div
        className={`pointer-events-auto fixed flex items-end touch-none ${
          compact ? 'right-2.5 bottom-2.5 gap-1.5' : 'right-4 bottom-4 gap-2.5'
        }`}
      >
        <button
          type="button"
          data-testid="mobile-sprint-btn"
          aria-label={t(lang, 'mobileSprint')}
          aria-pressed={sprinting}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            sprintPointerHandledRef.current = true;
            window.setTimeout(() => {
              sprintPointerHandledRef.current = false;
            }, 450);
            toggleSprint();
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (sprintPointerHandledRef.current) {
              sprintPointerHandledRef.current = false;
              return;
            }
            toggleSprint();
          }}
          className={`${compact ? 'w-11 h-11' : 'w-14 h-14'} rounded-full border-2 flex flex-col items-center justify-center shadow-xl active:scale-95 transition-transform cursor-pointer touch-none ${
            sprinting
              ? 'bg-emerald-500 text-[#0b0d11] border-emerald-200'
              : 'bg-[#0d1016]/85 text-slate-200 border-white/25'
          }`}
        >
          <Zap className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          <span className={`${compact ? 'text-[9px]' : 'text-[10px]'} font-bold leading-none mt-0.5`}>
            {t(lang, 'mobileSprint')}
          </span>
        </button>

        <button
          type="button"
          data-testid="mobile-jump-btn"
          aria-label={t(lang, 'mobileJump')}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            jumpPointerHandledRef.current = true;
            window.setTimeout(() => {
              jumpPointerHandledRef.current = false;
            }, 450);
            fireJump();
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (jumpPointerHandledRef.current) {
              jumpPointerHandledRef.current = false;
              return;
            }
            fireJump();
          }}
          className={`${
            compact ? 'w-14 h-14' : 'w-20 h-20'
          } rounded-full border-2 text-[#0b0d11] shadow-2xl flex flex-col items-center justify-center transition-transform cursor-pointer touch-none ${
            jumpPressed
              ? 'bg-amber-300 border-white scale-95'
              : 'bg-amber-500/95 active:bg-amber-400 active:scale-95 border-amber-200'
          }`}
        >
          <ArrowUp className={compact ? 'w-5 h-5 stroke-[2.6]' : 'w-7 h-7 stroke-[2.6]'} />
          <span className={`${compact ? 'text-[10px]' : 'text-xs'} font-display font-bold leading-none mt-0.5`}>
            {t(lang, 'mobileJump')}
          </span>
        </button>
      </div>
    </div>
  );
};

interface PortraitLockOverlayProps {
  lang?: LanguageCode;
  visible: boolean;
}

export const PortraitLockOverlay: React.FC<PortraitLockOverlayProps> = ({ lang = 'th', visible }) => {
  if (!visible) return null;

  const requestLandscape = async () => {
    try {
      const docEl = document.documentElement;
      if (docEl.requestFullscreen && !document.fullscreenElement) {
        await docEl.requestFullscreen();
      }
      const orient = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
      if (orient?.lock) {
        await orient.lock('landscape');
      }
    } catch {
      // Orientation lock API may require user rotation on iOS Safari
    }
  };

  return (
    <div
      data-testid="portrait-lock"
      role="alertdialog"
      aria-modal="true"
      aria-label={pickLangText(lang, {
        th: 'กรุณาหมุนหน้าจอเป็นแนวนอน',
        en: 'Please rotate screen to landscape',
        my: 'ဖုန်းမျက်နှာပြင်ကို အလျားလိုက်လှည့်ပါ',
        id: 'Silakan putar layar ke mode lanskap',
        km: 'សូមបង្វិលអេក្រង់ទៅជាផ្តេក',
      })}
      className="fixed inset-0 z-50 bg-[#0b0d11] text-white flex flex-col items-center justify-center p-6 text-center select-none"
    >
      <div className="w-20 h-20 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center mb-5">
        <div className="relative">
          <Smartphone className="w-10 h-10 text-amber-400 rotate-90" />
          <RotateCw className="w-5 h-5 text-white absolute -top-2 -right-2" />
        </div>
      </div>
      <h1 className="font-display text-2xl font-bold text-white">
        {pickLangText(lang, {
          th: 'กรุณาหมุนหน้าจอเป็นแนวนอน',
          en: 'Please Rotate to Landscape',
          my: 'အလျားလိုက်မြင်ကွင်းသို့ လှည့်ပါ',
          id: 'Putar Layar ke Lanskap',
          km: 'សូមបង្វិលទៅទម្រង់ផ្តេក',
        })}
      </h1>
      <p className="text-sm text-slate-300 mt-2 max-w-xs leading-relaxed">
        {pickLangText(lang, {
          th: 'เกมเครื่องไฟวัยรุ่น 2 รองรับการเล่นในแนวนอนเท่านั้น (Landscape Mode) ไม่สามารถเล่นแนวตั้งได้',
          en: 'This 3D Sound System simulator requires Landscape Mode on mobile.',
          my: 'ဤ 3D အသံစနစ်ဂိမ်းသည် မိုဘိုင်းတွင် အလျားလိုက်မုဒ် (Landscape Mode) ဖြင့်သာ ကစားနိုင်သည်',
          id: 'Simulator Sound System 3D ini memerlukan Mode Lanskap di ponsel.',
          km: 'ហ្គេមប្រព័ន្ធសំឡេង 3D នេះតម្រូវឱ្យលេងក្នុងទម្រង់ផ្តេក (Landscape) លើទូរស័ព្ទ។',
        })}
      </p>
      <button
        type="button"
        onClick={requestLandscape}
        className="mt-6 px-5 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#0b0d11] font-display font-bold text-sm cursor-pointer"
      >
        {pickLangText(lang, {
          th: 'ล็อกจอแนวนอนเต็มหน้าจอ',
          en: 'Lock Landscape Fullscreen',
          my: 'အလျားလိုက် မျက်နှာပြင်အပြည့်ထားမည်',
          id: 'Kunci Layar Penuh Lanskap',
          km: 'ចាក់សោអេក្រង់ពេញទម្រង់ផ្តេក',
        })}
      </button>
    </div>
  );
};
