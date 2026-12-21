/*
 * Picks an effect tier for the device so full effects run on capable hardware and lighter
 * versions of the same effects run on weaker phones or slower browsers. Starts from static
 * hardware hints and steps down when the frames of a theme change run late.
 */

export type EffectTier = "high" | "mid" | "low";

const STORAGE_KEY = "stocklist-theme-tier";

const TIER_RANK: Record<EffectTier, number> = {
  high: 2,
  low: 0,
  mid: 1,
};

/** The frame interval of a 60 Hz display: the shortest one the budgets are worked out from. */
const FRAME_60HZ_MS = 1000 / 60;
/** No display is slower than this. A longer frame while idle is the device, not its screen. */
const MAX_REFRESH_MS = 1000 / 24;
/** Idle frames timed to learn the display's interval. */
const REFRESH_SAMPLES = 10;

// The budgets, as multiples of the display's frame interval: 28, 24 and 40 ms at 60 Hz.
/** A frame longer than this is late. */
const LATE_FRAME = 1.7;
/** An average frame longer than this steps the tier down. */
const MAX_AVG_FRAME = 1.45;
/** An average frame longer than this skips from high straight to low: the next tap is smooth. */
const SEVERE_AVG_FRAME = 2.4;
/**
 * The share of late frames that steps the tier down: one in seven. A few stray ones, from a
 * garbage collection or another program, do not.
 */
const MAX_LATE_RATIO = 0.15;
/** Frames have to add up to this long to be judged at all. */
const MIN_SAMPLED_MS = 300;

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

  if (
    (memory !== undefined && memory <= 2) ||
    (cores > 0 && cores <= 2) ||
    (cores > 0 && cores <= 4 && memory !== undefined && memory <= 4 && dpr >= 2)
  ) {
    return "low";
  }

  // A core count of four on its own decides nothing: Safari reports four on every iPhone,
  // the fastest included, and has no `deviceMemory`. Such a device starts on the full effect
  // and steps down if its frames run late.
  if (memory !== undefined && memory <= 4) {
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

/** The display's frame interval. A 60 Hz screen is assumed until it has been measured. */
let refreshInterval = FRAME_60HZ_MS;

/**
 * Times a few frames while the page is idle to learn the display's own frame interval. Where
 * the browser caps frames to save power (Safari does, at 30 a second, in Low Power Mode),
 * every frame of a theme change is that long however light the effect is, and stepping the
 * tier down would only make it look worse.
 */
export const measureRefreshInterval = () => {
  const deltas: number[] = [];
  let prev = 0;
  const tick = (now: number) => {
    if (prev !== 0) {
      deltas.push(now - prev);
    }
    prev = now;
    if (deltas.length < REFRESH_SAMPLES) {
      requestAnimationFrame(tick);
      return;
    }
    // The third shortest: the display shows in the fastest frames, and one or two come early.
    deltas.sort((a, b) => a - b);
    refreshInterval = Math.min(MAX_REFRESH_MS, deltas[2] ?? FRAME_60HZ_MS);
  };
  requestAnimationFrame(tick);
};

/**
 * Judges the frame intervals of one theme change against the display's own interval. Steps
 * down one tier when frames ran late, or straight from high to low when they ran very late.
 */
const reportTransitionFrames = (deltas: readonly number[]) => {
  const tier = getEffectTier();
  if (tier === "low") {
    return;
  }

  // A faster display gets no stricter budget: 60 frames a second is smooth on any of them.
  const frame = Math.max(FRAME_60HZ_MS, refreshInterval);
  let total = 0;
  let late = 0;
  for (const delta of deltas) {
    total += delta;
    if (delta > frame * LATE_FRAME) {
      late += 1;
    }
  }
  // Too little to go by. A device so slow that it drew only a few frames is still judged:
  // those few frames add up to the whole length of the effect.
  if (total < MIN_SAMPLED_MS) {
    return;
  }

  const avg = total / deltas.length;
  if (tier === "high" && avg > frame * SEVERE_AVG_FRAME) {
    setTier("low");
    return;
  }
  if (late / deltas.length >= MAX_LATE_RATIO || avg > frame * MAX_AVG_FRAME) {
    setTier(tier === "high" ? "mid" : "low");
  }
};

export interface FrameSampler {
  /** Stops sampling without judging the frames: for a change that did not run to its end. */
  cancel: () => void;
  /** Stops sampling and judges the frames. */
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
 * Times the frames of a theme change. It is started once the change is on screen, so the
 * frame in which the browser takes its pictures of the page is left out.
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
    if (prev !== 0) {
      deltas.push(now - prev);
    }
    prev = now;
    frameId = requestAnimationFrame(tick);
  };

  const stop = () => {
    active = false;
    cancelAnimationFrame(frameId);
    document.removeEventListener("visibilitychange", stop);
  };

  frameId = requestAnimationFrame(tick);
  // A tab that is hidden or shown part of the way gets no frames, or slow ones, for reasons
  // that have nothing to do with the device.
  document.addEventListener("visibilitychange", stop);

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
