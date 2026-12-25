import type { SwipeList } from "./list";

const STORAGE_KEY = "slopwatch-swipe-hint";
/** By then the page is there, and nobody has touched it. */
const AFTER_MS = 1100;

/** Whether it was shown. Where storage is blocked it counts as shown, or it always came up. */
const wasShown = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return true;
  }
};

/**
 * Once per device, to whoever has not touched the list yet: the first card gives a glimpse of
 * what is behind it. Returns what calls it off.
 */
export const offerHint = (swipe: SwipeList) => {
  const controller = new AbortController();
  const stop = () => {
    controller.abort();
  };
  if (wasShown()) {
    return stop;
  }
  const timer = window.setTimeout(() => {
    stop();
    if (!swipe.hint()) {
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, "shown");
    } catch {
      // Full: it comes up again on the next visit.
    }
  }, AFTER_MS);
  controller.signal.addEventListener("abort", () => {
    window.clearTimeout(timer);
  });
  for (const type of ["keydown", "pointerdown", "scroll"]) {
    window.addEventListener(type, stop, { signal: controller.signal });
  }
  return stop;
};
