/*
 * Picks an effect tier for the device so full effects run on capable hardware and lighter
 * versions of the same effects run on weaker phones or slower browsers. Starts from static
 * hardware hints and steps down when live frames during any transition miss budget.
 */

export type EffectTier = "high" | "mid" | "low";

const STORAGE_KEY = "stocklist-theme-tier";

const TIER_RANK: Record<EffectTier, number> = {
  high: 2,
  low: 0,
  mid: 1,
};

/** Frame gap (ms) considered a dropped frame during an active animation (below ~36 fps). */
const SLOW_FRAME_MS = 28;
/** Gaps longer than this usually come from a backgrounded tab, not rendering load. */
const IGNORE_GAP_MS = 250;
/** Low enough that a 12-15 fps run over ~700 ms still produces enough samples to step down. */
const MIN_SAMPLES = 5;
const MAX_SLOW_FRAMES = 3;
const MAX_SLOW_RATIO = 0.3;
const MAX_AVG_FRAME_MS = 24;
/** Severe lag (~25 fps or worse) skips straight from high to low so the next tap is smooth. */
const SEVERE_AVG_FRAME_MS = 40;
const SEVERE_SLOW_RATIO = 0.6;

const isEffectTier = (value: unknown): value is EffectTier =>
  value === "high" || value === "mid" || value === "low";

const readSessionTier = (): EffectTier | undefined => {
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    return isEffectTier(saved) ? saved : undefined;
  } catch {
    return undefined;
  }
};

const saveSessionTier = (tier: EffectTier) => {
  try {
    sessionStorage.setItem(STORAGE_KEY, tier);
  } catch {
    // Storage is blocked: the stepped-down tier lasts for this page lifetime only.
  }
};

const readDeviceMemory = (): number | undefined => {
  if (
    "deviceMemory" in navigator &&
    typeof navigator.deviceMemory === "number"
  ) {
    return navigator.deviceMemory;
  }
  return undefined;
};

const detectInitialTier = (): EffectTier => {
  const cores = navigator.hardwareConcurrency || 0;
  const memory = readDeviceMemory();
  const dpr = window.devicePixelRatio || 1;
  const area = window.innerWidth * window.innerHeight;

  if (
    (memory !== undefined && memory <= 2) ||
    (cores > 0 && cores <= 2) ||
    (cores > 0 && cores <= 4 && memory !== undefined && memory <= 4 && dpr >= 2)
  ) {
    return "low";
  }

  // A core count of four on its own decides nothing: Safari reports four on every iPhone,
  // the fastest included, and has no `deviceMemory`. Such a device starts on the full effect
  // and `reportTransitionFrames` steps it down if its frames run late.
  if ((memory !== undefined && memory <= 4) || (dpr >= 3 && area > 450_000)) {
    return "mid";
  }

  return "high";
};

let currentTier: EffectTier | undefined;
const listeners = new Set<() => void>();

export const getEffectTier = (): EffectTier => {
  if (!currentTier) {
    const detected = detectInitialTier();
    const saved = readSessionTier();
    currentTier =
      saved && TIER_RANK[saved] < TIER_RANK[detected] ? saved : detected;
  }
  return currentTier;
};

export const subscribeEffectTier = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const setTier = (next: EffectTier) => {
  if (currentTier === next) {
    return;
  }
  currentTier = next;
  saveSessionTier(next);
  for (const listener of listeners) {
    listener();
  }
};

/**
 * Evaluates frame intervals recorded during a transition (excluding the initial view-transition
 * capture frame). Steps down one tier on moderate jank, or straight to low on severe lag.
 */
const reportTransitionFrames = (deltas: readonly number[]) => {
  const tier = getEffectTier();
  if (tier === "low") {
    return;
  }

  let count = 0;
  let slow = 0;
  let total = 0;
  for (const delta of deltas) {
    if (delta > 0 && delta < IGNORE_GAP_MS) {
      count += 1;
      total += delta;
      if (delta > SLOW_FRAME_MS) {
        slow += 1;
      }
    }
  }

  if (count < MIN_SAMPLES) {
    return;
  }

  const avg = total / count;
  const slowRatio = slow / count;

  if (
    tier === "high" &&
    (avg > SEVERE_AVG_FRAME_MS || slowRatio >= SEVERE_SLOW_RATIO)
  ) {
    setTier("low");
    return;
  }

  if (
    slow >= MAX_SLOW_FRAMES ||
    slowRatio >= MAX_SLOW_RATIO ||
    avg > MAX_AVG_FRAME_MS
  ) {
    setTier(tier === "high" ? "mid" : "low");
  }
};

export interface FrameSampler {
  /** Cancels sampling without reporting (for interrupted transitions). */
  cancel: () => void;
  /** Stops sampling and evaluates the collected intervals. */
  finish: () => void;
}

const NOOP_SAMPLER: FrameSampler = {
  cancel: () => {
    // Already at the lowest tier, so no frame sampling is needed.
  },
  finish: () => {
    // Already at the lowest tier, so no frame sampling is needed.
  },
};

/**
 * Lightweight rAF sampler that times the frames of a transition. Starts after
 * `transition.ready`, so the initial snapshot capture frame is excluded.
 */
export const startFrameSampler = (): FrameSampler => {
  if (getEffectTier() === "low") {
    return NOOP_SAMPLER;
  }

  const deltas: number[] = [];
  let prev = 0;
  let frameId = 0;
  let active = true;

  const tick = (now: number) => {
    if (!active) {
      return;
    }
    if (prev !== 0) {
      deltas.push(now - prev);
    }
    prev = now;
    frameId = requestAnimationFrame(tick);
  };

  frameId = requestAnimationFrame(tick);

  const stop = () => {
    active = false;
    if (frameId !== 0) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
  };

  return {
    cancel: stop,
    finish: () => {
      if (!active) {
        return;
      }
      stop();
      reportTransitionFrames(deltas);
    },
  };
};
