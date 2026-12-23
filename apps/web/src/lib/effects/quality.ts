import { isEffectTier, readDeviceMemory } from "@/lib/theme/tier";
import type { EffectTier } from "@/lib/theme/tier";

import { QUALITY, TUNING } from "./tuning";
import type { Quality } from "./tuning";

/*
 * Which tier the 3D scene and the page around it are on. It starts high and steps down on what
 * was measured. Poor hints only have the scene measure before it shows. The theme change
 * grades itself (theme/tier.ts): evidence of the one says little about the other.
 *
 * `?effects=high|mid|low` holds a tier for the session, to look at it on any device, and
 * `?effects=auto` goes back to measuring from the start.
 */

/** A step down, as it is remembered. */
export interface Kept {
  /** When it was made, on the clock of `Date.now()`. */
  at: number;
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

const KEPT_KEY = "stocklist-effects";
const FORCED_KEY = "stocklist-effects-forced";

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
      return { at: value.at, tier: value.tier };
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
    if (age >= 0 && age < TUNING.keepMs) {
      return { kept, suspect: false, tier: kept.tier };
    }
    // It may have been hot or busy then. The higher tier is remembered in its place, so that
    // a device that keeps up with it goes on to the next one an hour later.
    const tier = HIGHER[kept.tier];
    return {
      kept: tier === "high" ? undefined : { at: now, tier },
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
 * What the address asks for, or else asked for when the page was loaded. The router has mostly
 * moved on by now, without the query, but the browser keeps the first address.
 */
const readAsked = () => {
  const [load] = performance.getEntriesByType("navigation");
  const current = new URL(window.location.href);
  const first = new URL(load?.name ?? current);
  return (
    current.searchParams.get("effects") ?? first.searchParams.get("effects")
  );
};

const readForced = (): EffectTier | undefined => {
  const asked = readAsked();
  if (asked === "auto") {
    keep(undefined);
  }
  try {
    if (asked === "auto") {
      sessionStorage.removeItem(FORCED_KEY);
    } else if (isEffectTier(asked)) {
      sessionStorage.setItem(FORCED_KEY, asked);
    }
    const saved = sessionStorage.getItem(FORCED_KEY);
    return isEffectTier(saved) ? saved : undefined;
  } catch {
    // Storage is blocked: it lasts for this page lifetime only.
    return isEffectTier(asked) ? asked : undefined;
  }
};

interface State {
  forced: boolean;
  suspect: boolean;
  tier: EffectTier;
}

let state: State | undefined;
const listeners = new Set<() => void>();

const begin = (): State => {
  const forced = readForced();
  if (forced) {
    return { forced: true, suspect: false, tier: forced };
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
  return { forced: false, suspect, tier };
};

const getState = () => {
  if (!state) {
    state = begin();
    // orbit.css and swipe.css go by it.
    document.documentElement.dataset.effects = state.tier;
  }
  return state;
};

const setTier = (tier: EffectTier) => {
  const before = getState();
  state = { forced: false, suspect: false, tier };
  if (tier === before.tier) {
    return;
  }
  document.documentElement.dataset.effects = tier;
  for (const listener of listeners) {
    listener();
  }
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

/** What an audition or a software renderer says, before the first frame shows. */
export const reportStart = (tier: EffectTier) => {
  if (!getState().forced) {
    setTier(tier);
  }
};

/** Goes one tier down, and remembers it for the next visits. */
export const stepDown = () => {
  const { forced, tier } = getState();
  if (forced || tier === "low") {
    return;
  }
  const next = LOWER[tier];
  keep({ at: Date.now(), tier: next });
  setTier(next);
};
