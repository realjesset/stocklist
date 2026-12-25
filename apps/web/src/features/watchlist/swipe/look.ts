import type { EffectTier } from "@/lib/effects/forced";
import { getTier, isSuspect } from "@/lib/effects/quality";
import { getThemeState } from "@/lib/theme/store";
import type { Skin } from "@/lib/theme/store";

/* How taking a stock off the list moves, in either skin. Lengths are in pixels, times in ms. */

/** How hard a spring pulls, and how soon it stops swinging. */
interface Pull {
  damping: number;
  stiffness: number;
}

export interface Look {
  /** The button as it swallows: from its own size to nothing. */
  gulp: { frames: Keyframe[]; ms: number };
  /** The button as it opens its mouth. */
  mouth: Pull;
  /** How high the narrow end of the funnel is. */
  neck: number;
  /** The card on its way to open or closed. */
  place: Pull;
  /** How long the card takes into the button, or out of it. */
  pour: number;
  /** How far before the button the funnel starts. */
  reach: number;
  /** The rows that close up. Each sets off `lag` after the one above it. */
  rows: { easing: string; lag: number; ms: number };
  /** How much larger the button is with its mouth open. */
  swell: number;
}

const LOOKS: Record<Skin, Look> = {
  classic: {
    gulp: {
      frames: [
        { transform: "scale(1)" },
        { offset: 0.3, transform: "scale(1.16, 0.86)" },
        { offset: 0.55, transform: "scale(0.94, 1.06)" },
        { transform: "scale(0)" },
      ],
      ms: 220,
    },
    mouth: { damping: 30, stiffness: 700 },
    neck: 12,
    place: { damping: 36, stiffness: 420 },
    pour: 240,
    reach: 150,
    rows: { easing: "cubic-bezier(0.45, 0, 0.15, 1)", lag: 12, ms: 340 },
    swell: 0.16,
  },
  orbit: {
    gulp: {
      frames: [
        { transform: "scale(1)" },
        { offset: 0.25, transform: "scale(1.3, 0.74)" },
        { offset: 0.5, transform: "scale(0.88, 1.16)" },
        { offset: 0.68, transform: "scale(1.06, 0.96)" },
        { transform: "scale(0)" },
      ],
      ms: 300,
    },
    mouth: { damping: 18, stiffness: 600 },
    neck: 14,
    place: { damping: 24, stiffness: 360 },
    pour: 280,
    reach: 170,
    rows: { easing: "cubic-bezier(0.45, 0, 0.3, 1.3)", lag: 18, ms: 420 },
    swell: 0.26,
  },
};

/** For a device that is slow to draw: together, and over sooner. */
const QUICK_ROWS: Look["rows"] = {
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  lag: 0,
  ms: 220,
};

/** The mouth shuts this many times as hard as it opens, and swings that much less. */
export const SNAP = { damping: 2, stiffness: 3 };

/** What takes the same time in either skin, in ms. */
export const TIMES = {
  /** A row that goes or comes with less motion. */
  fade: 150,
  /** The button as it comes up to give a card back. */
  pop: 160,
  trayIn: 120,
  trayOut: 160,
};

export const getLook = () => LOOKS[getThemeState().applied.skin];

export const getRowsLook = () =>
  getTier() === "low" ? QUICK_ROWS : getLook().rows;

const STRIPS: Record<EffectTier, number> = { high: 12, low: 1, mid: 6 };

/**
 * Into how many strips the card is cut to bend it. A single one is only squeezed. Nothing here
 * measures a device: one that is said to be weak gets fewer to begin with.
 */
export const getStrips = () => STRIPS[isSuspect() ? "mid" : getTier()];

export const isCalm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Felt, where the browser can. Safari cannot. */
export const buzz = (ms: number) => {
  if ("vibrate" in navigator) {
    navigator.vibrate(ms);
  }
};
