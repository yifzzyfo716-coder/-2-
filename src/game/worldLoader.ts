export type ServerLoadPhase = 'idle' | 'loading_splash' | 'streaming_world' | 'ready';

export type AssetLoadCategoryKey = 'server' | 'fonts' | 'images' | 'audio' | 'world';

export interface AssetCategoryProgress {
  loaded: number;
  total: number;
  done: boolean;
}

export interface ServerLoadState {
  phase: ServerLoadPhase;
  targetServerName: string;
  targetEndpoint: string;
  startedAtMs: number;
  elapsedMs: number;
  streamWaveIndex: number;
  streamWaveTotal: number;
  streamProgress01: number;
  statusDetail: string;
  errorMessage: string | null;
  categories: Record<AssetLoadCategoryKey, AssetCategoryProgress>;
}

export const SERVER_SPLASH_IMAGE_URL = '/assets/aistudio/DDA0C644-039F-4AE3-9A3C-A59BE434C03E_ffb068b4.png';
export const SERVER_LOADING_AUDIO_URL = '/assets/aistudio/Antes_de_Cargar_-_usesuno.com_d2dc8741.mp3';
export const AMBIENT_WIND_AUDIO_URL = '/assets/aistudio/evilmaster-wind-blowing-bamboo-tree-297946_bcde8dff.mp3';

export const WORLD_STREAM_WAVE_COUNT = 7;
export const MIN_SPLASH_VISIBLE_MS = 2800;

export const SERVER_PRELOAD_IMAGE_URLS = [
  SERVER_SPLASH_IMAGE_URL,
  '/assets/aistudio/IMG_0816_8a94f16d.png',
  '/assets/aistudio/IMG_0817_9ca753f0.png',
  '/assets/aistudio/IMG_0818_f20e1233.png',
  '/assets/aistudio/IMG_0819_4b88c011.jpeg',
];

export const SERVER_PRELOAD_AUDIO_URLS = [
  SERVER_LOADING_AUDIO_URL,
  AMBIENT_WIND_AUDIO_URL,
];

export function createInitialServerLoadState(
  targetServerName = '',
  targetEndpoint = '',
  nowMs = Date.now(),
): ServerLoadState {
  return {
    phase: 'idle',
    targetServerName,
    targetEndpoint,
    startedAtMs: nowMs,
    elapsedMs: 0,
    streamWaveIndex: 0,
    streamWaveTotal: WORLD_STREAM_WAVE_COUNT,
    streamProgress01: 0,
    statusDetail: '',
    errorMessage: null,
    categories: {
      server: { loaded: 0, total: 1, done: false },
      fonts: { loaded: 0, total: 1, done: false },
      images: { loaded: 0, total: SERVER_PRELOAD_IMAGE_URLS.length, done: false },
      audio: { loaded: 0, total: SERVER_PRELOAD_AUDIO_URLS.length, done: false },
      world: { loaded: 0, total: WORLD_STREAM_WAVE_COUNT, done: false },
    },
  };
}

/**
 * Formats elapsed load duration cleanly for short (MM:SS) or extended
 * multi-minute / 1-5+ hour loading durations (HH:MM:SS).
 */
export function formatLoadingElapsed(elapsedMs: number): string {
  const safeSec = Math.max(0, Math.floor((Number.isFinite(elapsedMs) ? elapsedMs : 0) / 1000));
  const hours = Math.floor(safeSec / 3600);
  const mins = Math.floor((safeSec % 3600) / 60);
  const secs = safeSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function advanceServerLoadCategory(
  state: ServerLoadState,
  category: AssetLoadCategoryKey,
  loaded: number,
  total?: number,
  done?: boolean,
): ServerLoadState {
  const prevCat = state.categories[category];
  const nextTotal = Math.max(1, total ?? prevCat.total);
  const nextLoaded = Math.max(0, Math.min(nextTotal, loaded));
  const nextDone = done ?? nextLoaded >= nextTotal;
  return {
    ...state,
    categories: {
      ...state.categories,
      [category]: {
        loaded: nextLoaded,
        total: nextTotal,
        done: nextDone,
      },
    },
  };
}

export function computeServerLoadProgress(state: ServerLoadState): number {
  const weights: Record<AssetLoadCategoryKey, number> = {
    server: 0.30,
    fonts: 0.14,
    images: 0.24,
    audio: 0.22,
    world: 0.10,
  };
  let sum = 0;
  (Object.keys(weights) as AssetLoadCategoryKey[]).forEach((key) => {
    const cat = state.categories[key];
    const ratio = cat.total > 0 ? Math.min(1, cat.loaded / cat.total) : cat.done ? 1 : 0;
    sum += weights[key] * (cat.done ? 1 : ratio);
  });
  return Math.max(0, Math.min(1, Number(sum.toFixed(4))));
}

export function computeWorldStreamWaveIndex(progress01: number, totalWaves = WORLD_STREAM_WAVE_COUNT): number {
  const p = Math.max(0, Math.min(1, Number.isFinite(progress01) ? progress01 : 0));
  return Math.max(0, Math.min(totalWaves, Math.round(p * totalWaves)));
}

function preloadImageUrl(url: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve();
      return;
    }
    const img = new Image();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    img.onload = finish;
    img.onerror = finish;
    img.src = url;
    // Allow generous non-blocking safeguard per static image only if decode hangs
    setTimeout(finish, 15000);
  });
}

function preloadAudioHeaders(url: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof fetch === 'undefined') {
      resolve();
      return;
    }
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => {
      ctrl?.abort();
      resolve();
    }, 20000);
    fetch(url, { cache: 'force-cache', signal: ctrl?.signal })
      .then((res) => res.arrayBuffer())
      .catch(() => undefined)
      .finally(() => {
        clearTimeout(timer);
        resolve();
      });
  });
}

function waitFontsReady(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) {
    return Promise.resolve();
  }
  return Promise.race([
    document.fonts.ready.then(() => undefined).catch(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, 12000)),
  ]);
}

export interface ServerLoadPipelineOptions {
  targetServerName: string;
  targetEndpoint: string;
  waitForServerHandshake: () => Promise<void>;
  onStateChange: (state: ServerLoadState) => void;
  signal?: AbortSignal;
  minSplashMs?: number;
}

/**
 * Coordinates indefinite-duration Server Connect + Asset Loading:
 * - Waits without premature timeout for WebSocket server init handshake (1m..5h+ tolerant)
 * - Concurrently loads fonts, splash/world images, audio buffers, and initial world prep
 * - Ensures the full-screen splash image stays visible long enough for clean transition
 */
export async function runServerConnectAndAssetLoadPipeline(
  opts: ServerLoadPipelineOptions,
): Promise<{ ok: boolean; cancelled: boolean; state: ServerLoadState }> {
  const startedAt = Date.now();
  let state: ServerLoadState = {
    ...createInitialServerLoadState(opts.targetServerName, opts.targetEndpoint, startedAt),
    phase: 'loading_splash',
  };
  const emit = (next: ServerLoadState) => {
    state = {
      ...next,
      elapsedMs: Math.max(0, Date.now() - startedAt),
    };
    opts.onStateChange(state);
  };
  emit(state);

  const isCancelled = () => Boolean(opts.signal?.aborted);

  const serverPromise = opts.waitForServerHandshake().then(() => {
    if (!isCancelled()) {
      emit(advanceServerLoadCategory(state, 'server', 1, 1, true));
    }
  });

  const fontsPromise = waitFontsReady().then(() => {
    if (!isCancelled()) {
      emit(advanceServerLoadCategory(state, 'fonts', 1, 1, true));
    }
  });

  const imagesPromise = (async () => {
    let loadedCount = 0;
    for (const url of SERVER_PRELOAD_IMAGE_URLS) {
      if (isCancelled()) return;
      await preloadImageUrl(url);
      loadedCount += 1;
      if (!isCancelled()) {
        emit(
          advanceServerLoadCategory(
            state,
            'images',
            loadedCount,
            SERVER_PRELOAD_IMAGE_URLS.length,
            loadedCount >= SERVER_PRELOAD_IMAGE_URLS.length,
          ),
        );
      }
    }
  })();

  const audioPromise = (async () => {
    let loadedCount = 0;
    for (const url of SERVER_PRELOAD_AUDIO_URLS) {
      if (isCancelled()) return;
      await preloadAudioHeaders(url);
      loadedCount += 1;
      if (!isCancelled()) {
        emit(
          advanceServerLoadCategory(
            state,
            'audio',
            loadedCount,
            SERVER_PRELOAD_AUDIO_URLS.length,
            loadedCount >= SERVER_PRELOAD_AUDIO_URLS.length,
          ),
        );
      }
    }
  })();

  // World wave-0 geometry preparation mark
  emit(advanceServerLoadCategory(state, 'world', 1, WORLD_STREAM_WAVE_COUNT, false));

  const abortPromise = opts.signal
    ? new Promise<'aborted'>((resolve) => {
        if (opts.signal?.aborted) {
          resolve('aborted');
          return;
        }
        opts.signal?.addEventListener('abort', () => resolve('aborted'), { once: true });
      })
    : null;

  try {
    const loadAll = Promise.all([serverPromise, fontsPromise, imagesPromise, audioPromise]).then(() => 'done' as const);
    const outcome = abortPromise ? await Promise.race([loadAll, abortPromise]) : await loadAll;
    if (outcome === 'aborted' || isCancelled()) {
      return { ok: false, cancelled: true, state };
    }
  } catch (err) {
    if (isCancelled()) {
      return { ok: false, cancelled: true, state };
    }
    const msg = err instanceof Error ? err.message : 'Connection interrupted';
    emit({ ...state, errorMessage: msg });
    return { ok: false, cancelled: isCancelled(), state };
  }

  if (isCancelled()) {
    return { ok: false, cancelled: true, state };
  }

  const minMs = opts.minSplashMs ?? MIN_SPLASH_VISIBLE_MS;
  const elapsed = Date.now() - startedAt;
  if (elapsed < minMs) {
    await new Promise<void>((resolve) => {
      const t = setTimeout(resolve, minMs - elapsed);
      opts.signal?.addEventListener(
        'abort',
        () => {
          clearTimeout(t);
          resolve();
        },
        { once: true },
      );
    });
  }

  if (isCancelled()) {
    return { ok: false, cancelled: true, state };
  }

  emit({
    ...state,
    phase: 'streaming_world',
  });

  return { ok: true, cancelled: false, state };
}
