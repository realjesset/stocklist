/*
 * The tiers of effects there are, and the one that the address can hold a device to:
 * `?effects=high|mid|low` holds a tier for the session, to look at it on any device, and
 * `?effects=auto` lets go of it and of everything that was remembered about the device.
 */

export type EffectTier = "high" | "mid" | "low";

export const isEffectTier = (value: unknown): value is EffectTier =>
  value === "high" || value === "mid" || value === "low";

const FORCED_KEY = "stocklist-effects-forced";
/** Where a step down of the scene is remembered for the next visits (quality.ts). */
export const KEPT_KEY = "stocklist-effects";
/** Where the session keeps a step down of the theme change (theme/tier.ts). */
export const THEME_TIER_KEY = "stocklist-theme-tier";

/**
 * The tier that holds: what the address asks for, or else what it asked for earlier in the
 * session. `save` is what the session is to remember from here on: null for nothing any more,
 * and undefined for what it has.
 */
export const resolveForced = (
  asked: string | null,
  saved: string | null
): { forced: EffectTier | undefined; save: EffectTier | null | undefined } => {
  if (asked === "auto") {
    return { forced: undefined, save: null };
  }
  if (isEffectTier(asked)) {
    return { forced: asked, save: asked };
  }
  return { forced: isEffectTier(saved) ? saved : undefined, save: undefined };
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

let read: { forced: EffectTier | undefined } | undefined;

/**
 * Read once, and by whoever asks first: the theme switcher on any page, or the scene. That is
 * also where `auto` is carried out, so that it does not wait for the page that the remembered
 * tier is for.
 */
const getRead = () => {
  if (read) {
    return read;
  }
  const asked = readAsked();
  let saved: string | null = null;
  try {
    saved = sessionStorage.getItem(FORCED_KEY);
  } catch {
    // Storage is blocked: nothing was held before either.
  }
  const { forced, save } = resolveForced(asked, saved);
  try {
    if (save === null) {
      sessionStorage.removeItem(FORCED_KEY);
      sessionStorage.removeItem(THEME_TIER_KEY);
      localStorage.removeItem(KEPT_KEY);
    } else if (save !== undefined) {
      sessionStorage.setItem(FORCED_KEY, save);
    }
  } catch {
    // Storage is blocked: it lasts for this page lifetime only.
  }
  read = { forced };
  return read;
};

/** The tier the device is held to, whatever it can do. Undefined when it is graded. */
export const getForced = () => getRead().forced;
