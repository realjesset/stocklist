import { KEPT_KEY, getForced, isEffectTier } from "./forced";
import type { EffectTier } from "./forced";
import { QUALITY, TUNING } from "./tuning";
import type { Quality } from "./tuning";

/*
 * Which tier the 3D scene and the page around it are on. It starts high and steps down on what
 * was measured. Poor hints only have the scene measure before it shows. The theme change
 * grades itself (theme/tier.ts): evidence of the one says little about the other.
 *
 * A tier that the address holds the device to (forced.ts) is never measured against.
 */

/** A step down, as it is remembered. */
export interface Kept {
  /** When it was made, on the clock of `Date.now()`. */
  at: number;
  /** Visits that it was made on, since the device last kept up for all of a hold. */
  falls: number;
  tier: EffectTier;
}

export interface Hints {
  /** 0 where the browser does not tell. */
  cores: number;
  /** In GB. Safari and Firefox do not tell. */
  memory: number | undefined;
}

export interface Start {
  /** What to remember from here on. */
  kept: Kept | undefined;
  suspect: boolean;
  tier: EffectTier;
}

/** The tier, and what is known about how it was come by. */
export interface Grade {
  /** Held by the address: nothing that is measured changes it. */
  forced: boolean;
  /** The device's hints are poor and nothing was measured yet. */
  suspect: boolean;
  tier: EffectTier;
}

const HIGHER: Record<EffectTier, EffectTier> = {
  high: "high",
  low: "mid",
  mid: "high",
};
const LOWER: Record<EffectTier, EffectTier> = {
  high: "mid",
  low: "low",
  mid: "low",
};

const holdOf = (falls: number) =>
  TUNING.keepMs[Math.min(falls, TUNING.keepMs.length) - 1] ?? 0;

/** Reads a remembered step down. Anyone can write to storage, so it may be anything. */
export const parseKept = (saved: string): Kept | undefined => {
  try {
    const value: unknown = JSON.parse(saved);
    if (
      typeof value === "object" &&
      value !== null &&
      "at" in value &&
      typeof value.at === "number" &&
      "tier" in value &&
      isEffectTier(value.tier)
    ) {
      const falls =
        "falls" in value &&
        typeof value.falls === "number" &&
        Number.isSafeInteger(value.falls) &&
        value.falls > 0
          ? value.falls
          : 1;
      return { at: value.at, falls, tier: value.tier };
    }
  } catch {
    // Not JSON: as good as nothing.
  }
  return undefined;
};

/** Where a visit starts when no tier is forced. */
export const chooseStart = (
  kept: Kept | undefined,
  { cores, memory }: Hints,
  now: number
): Start => {
  if (kept) {
    const age = now - kept.at;
    // One from the future was made on a clock that has been set back since.
    if (age >= 0 && age < holdOf(kept.falls)) {
      return { kept, suspect: false, tier: kept.tier };
    }
    // It may have been hot or busy then. The higher tier is remembered in its place, so that
    // a device that keeps up with it goes on to the next one after another hold. The highest is
    // remembered for one as well: only then is it forgotten that there were steps down.
    const tier = HIGHER[kept.tier];
    return {
      kept:
        kept.tier === "high" ? undefined : { at: now, falls: kept.falls, tier },
      suspect: false,
      tier,
    };
  }
  const suspect =
    (memory !== undefined && memory <= TUNING.hints.memoryGb) ||
    (cores > 0 && cores <= TUNING.hints.cores);
  return { kept, suspect, tier: "high" };
};

const keep = (kept: Kept | undefined) => {
  try {
    if (kept) {
      localStorage.setItem(KEPT_KEY, JSON.stringify(kept));
    } else {
      localStorage.removeItem(KEPT_KEY);
    }
  } catch {
    // Storage is blocked: the tier lasts for this page lifetime only.
  }
};

const readKept = () => {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEPT_KEY);
  } catch {
    // Storage is blocked: nothing was remembered either.
  }
  return saved === null ? undefined : parseKept(saved);
};

/**
 * Where a visit starts: on the tier that the device is held to, or else on what its hints and
 * what was remembered let expect.
 */
export const startGrade = (
  forced: EffectTier | undefined,
  { suspect, tier }: Pick<Start, "suspect" | "tier">
): Grade =>
  forced
    ? { forced: true, suspect: false, tier: forced }
    : { forced: false, suspect, tier };

/** What was measured before the first frame says where to start, unless the tier is held. */
export const gradeMeasured = (grade: Grade, tier: EffectTier): Grade =>
  grade.forced ? grade : { forced: false, suspect: false, tier };

/**
 * One tier down, or to the lowest at once if it was severe. The same grade where there is none,
 * or the tier is held.
 */
export const gradeLower = (grade: Grade, severe: boolean): Grade =>
  grade.forced || grade.tier === "low"
    ? grade
    : {
        forced: false,
        suspect: false,
        tier: severe ? "low" : LOWER[grade.tier],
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

let state: Grade | undefined;
/** Steps down of this visit are one fall. */
let hasFallen = false;
const listeners = new Set<() => void>();

const begin = (): Grade => {
  // Before anything remembered is read: the address may ask to forget it.
  const forced = getForced();
  if (forced) {
    return startGrade(forced, { suspect: false, tier: forced });
  }
  const before = readKept();
  const { kept, suspect, tier } = chooseStart(
    before,
    {
      cores: navigator.hardwareConcurrency || 0,
      memory: readDeviceMemory(),
    },
    Date.now()
  );
  if (kept !== before) {
    keep(kept);
  }
  return startGrade(undefined, { suspect, tier });
};

const getState = () => {
  if (!state) {
    state = begin();
    // orbit.css and swipe.css go by it.
    document.documentElement.dataset.effects = state.tier;
  }
  return state;
};

const setState = (next: Grade) => {
  const before = getState();
  state = next;
  if (next.tier === before.tier) {
    return;
  }
  document.documentElement.dataset.effects = next.tier;
  for (const listener of listeners) {
    listener();
  }
};

/**
 * Puts the tier on <html>, where the stylesheets read it. Whoever asks for the tier first does
 * that too; a page calls this before its first paint, so that nothing starts on another tier.
 */
export const showTier = () => {
  getState();
};

export const getTier = (): EffectTier => getState().tier;

export const getQuality = (): Quality => QUALITY[getTier()];

/** Calls `listener` whenever the tier changes. */
export const subscribeTier = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The device's hints are poor and nothing was measured yet: the scene is to audition it. */
export const isSuspect = () => getState().suspect;

/** The address holds the tier: there is nothing to find out, so nothing is to be measured. */
export const isForced = () => getState().forced;

/** What an audition or a software renderer says, before the first frame shows. */
export const reportStart = (tier: EffectTier) => {
  setState(gradeMeasured(getState(), tier));
};

/** Goes down, by one tier or to the lowest, and remembers it for the next visits. */
export const stepDown = (severe: boolean) => {
  const before = getState();
  const next = gradeLower(before, severe);
  if (next === before) {
    return;
  }
  const falls = (readKept()?.falls ?? 0) + (hasFallen ? 0 : 1);
  hasFallen = true;
  keep({ at: Date.now(), falls: Math.max(1, falls), tier: next.tier });
  setState(next);
};
