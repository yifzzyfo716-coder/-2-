import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  INTRO_HOLD_BEFORE_VOICE_MS,
  INTRO_VIDEO_URL,
  INTRO_VOICE_FALLBACK_MS,
  INTRO_WELCOME_VOICE_URL,
  getNextIntroVideoStage,
  type IntroVideoStage,
} from '../game/catalog';

export { INTRO_VIDEO_URL, INTRO_WELCOME_VOICE_URL };

interface IntroVideoOverlayProps {
  onFinished: () => void;
}

export const IntroVideoOverlay: React.FC<IntroVideoOverlayProps> = ({ onFinished }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const stageRef = useRef<IntroVideoStage>('playing_video');
  const doneRef = useRef(false);
  const playRequestedRef = useRef(false);
  const holdTimerRef = useRef<number | null>(null);
  const voiceFallbackTimerRef = useRef<number | null>(null);
  const voiceCeilingTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  const [stage, setStage] = useState<IntroVideoStage>('playing_video');
  const [fadingOut, setFadingOut] = useState(false);

  const updateStage = useCallback((next: IntroVideoStage) => {
    stageRef.current = next;
    setStage(next);
  }, []);

  const clearPhaseTimers = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (voiceFallbackTimerRef.current !== null) {
      window.clearTimeout(voiceFallbackTimerRef.current);
      voiceFallbackTimerRef.current = null;
    }
    if (voiceCeilingTimerRef.current !== null) {
      window.clearTimeout(voiceCeilingTimerRef.current);
      voiceCeilingTimerRef.current = null;
    }
  }, []);

  const beginFadeOut = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    clearPhaseTimers();
    updateStage('fading');
    setFadingOut(true);
    fadeTimerRef.current = window.setTimeout(() => {
      onFinished();
    }, 680);
  }, [clearPhaseTimers, onFinished, updateStage]);

  const startWelcomeVoice = useCallback(() => {
    if (doneRef.current || stageRef.current !== 'holding') return;
    const nextStage = getNextIntroVideoStage(stageRef.current, 'hold_elapsed');
    if (nextStage === 'done') {
      beginFadeOut();
      return;
    }
    updateStage(nextStage);

    const voice = voiceAudioRef.current ?? new Audio(INTRO_WELCOME_VOICE_URL);
    voiceAudioRef.current = voice;
    voice.preload = 'auto';
    voice.volume = 1;

    const finishAfterVoice = () => {
      if (doneRef.current) return;
      beginFadeOut();
    };

    voice.onended = finishAfterVoice;
    voice.onerror = () => {
      window.setTimeout(finishAfterVoice, 350);
    };

    // Ceiling timeout if browser never dispatches `ended` after starting playback
    voiceCeilingTimerRef.current = window.setTimeout(finishAfterVoice, 7000);

    void voice
      .play()
      .then(() => {
        if (voiceFallbackTimerRef.current !== null) {
          window.clearTimeout(voiceFallbackTimerRef.current);
          voiceFallbackTimerRef.current = null;
        }
      })
      .catch(() => {
        // Autoplay blocked before first gesture: keep frame visible for welcome window, then fade out,
        // or play immediately if user clicks/presses a key during speaking stage.
        if (doneRef.current) return;
        voiceFallbackTimerRef.current = window.setTimeout(finishAfterVoice, INTRO_VOICE_FALLBACK_MS);
      });
  }, [beginFadeOut, updateStage]);

  const handleVideoEnded = useCallback(() => {
    if (doneRef.current || stageRef.current !== 'playing_video') return;
    const video = videoRef.current;
    if (video && !video.paused) {
      video.pause();
    }
    const nextStage = getNextIntroVideoStage(stageRef.current, 'video_ended');
    if (nextStage === 'done') {
      beginFadeOut();
      return;
    }
    updateStage(nextStage);

    // Preload welcome voice cleanly while holding the final video frame
    if (!voiceAudioRef.current) {
      const preloadVoice = new Audio(INTRO_WELCOME_VOICE_URL);
      preloadVoice.preload = 'auto';
      voiceAudioRef.current = preloadVoice;
    }

    holdTimerRef.current = window.setTimeout(() => {
      startWelcomeVoice();
    }, INTRO_HOLD_BEFORE_VOICE_MS);
  }, [beginFadeOut, startWelcomeVoice, updateStage]);

  const handleUserGesture = useCallback(() => {
    if (doneRef.current) return;
    const video = videoRef.current;
    if (stageRef.current === 'playing_video' && video) {
      video.defaultMuted = false;
      video.muted = false;
      video.volume = 1;
      if (video.paused) {
        void video.play().catch(() => {});
      }
    }
    if (stageRef.current === 'speaking' && voiceAudioRef.current && voiceAudioRef.current.paused) {
      void voiceAudioRef.current
        .play()
        .then(() => {
          if (voiceFallbackTimerRef.current !== null) {
            window.clearTimeout(voiceFallbackTimerRef.current);
            voiceFallbackTimerRef.current = null;
          }
        })
        .catch(() => {});
    }
  }, []);

  const startReadyPlayback = useCallback(async () => {
    const video = videoRef.current;
    if (!video || doneRef.current || playRequestedRef.current || stageRef.current !== 'playing_video') return;
    playRequestedRef.current = true;

    video.playsInline = true;
    video.defaultMuted = false;
    video.muted = false;
    video.volume = 1;

    try {
      await video.play();
    } catch {
      if (doneRef.current) return;
      video.muted = true;
      try {
        await video.play();
      } catch {
        // Safety ceiling handles unplayable codec
      }
    }
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.playsInline = true;
    video.defaultMuted = false;
    video.muted = false;
    video.volume = 1;

    if (video.readyState >= 2) {
      void startReadyPlayback();
    }

    const onReadyToPlay = () => {
      void startReadyPlayback();
    };
    video.addEventListener('canplaythrough', onReadyToPlay, { once: true });
    video.addEventListener('canplay', onReadyToPlay, { once: true });

    window.addEventListener('pointerdown', handleUserGesture);
    window.addEventListener('touchstart', handleUserGesture);
    window.addEventListener('keydown', handleUserGesture);
    window.addEventListener('click', handleUserGesture);

    const readyFallbackTimer = window.setTimeout(() => {
      void startReadyPlayback();
    }, 900);

    // Overall safety ceiling so video + hold + 2.5s welcome voice can complete comfortably without hanging
    const safetyTimer = window.setTimeout(() => {
      beginFadeOut();
    }, 26000);

    return () => {
      video.removeEventListener('canplaythrough', onReadyToPlay);
      video.removeEventListener('canplay', onReadyToPlay);
      window.removeEventListener('pointerdown', handleUserGesture);
      window.removeEventListener('touchstart', handleUserGesture);
      window.removeEventListener('keydown', handleUserGesture);
      window.removeEventListener('click', handleUserGesture);
      window.clearTimeout(readyFallbackTimer);
      window.clearTimeout(safetyTimer);
      clearPhaseTimers();
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
      if (voiceAudioRef.current) {
        voiceAudioRef.current.onended = null;
        voiceAudioRef.current.onerror = null;
        voiceAudioRef.current.pause();
        voiceAudioRef.current.src = '';
        voiceAudioRef.current = null;
      }
    };
  }, [beginFadeOut, clearPhaseTimers, handleUserGesture, startReadyPlayback]);

  return (
    <div
      data-testid="intro-video-overlay"
      data-stage={stage}
      data-fading={fadingOut ? '1' : '0'}
      onPointerDown={handleUserGesture}
      className={`fixed inset-0 z-[70] bg-black flex items-center justify-center transition-opacity duration-700 ease-out select-none ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <video
        ref={videoRef}
        data-testid="intro-video-player"
        src={INTRO_VIDEO_URL}
        autoPlay
        playsInline
        preload="auto"
        onEnded={handleVideoEnded}
        onError={beginFadeOut}
        className="w-full h-full object-contain bg-black pointer-events-none"
      />
    </div>
  );
};

