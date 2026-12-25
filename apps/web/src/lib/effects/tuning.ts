import type { EffectTier } from "./forced";

/*
 * Every number that decides how much of an effect a device gets, and when it gets less.
 */

/** What a tier draws. */
export interface Quality {
  clearcoat: boolean;
  /** Crumbs of each of the three kinds of confetti. */
  confetti: number;
  /** The longest step in seconds that one frame may move things by. */
  longestFrame: number;
  /** Most pixels the canvas may have. */
  maxPixels: number;
  maxRatio: number;
  /** Nothing moves by itself: drawing stops once everything has settled. */
  rests: boolean;
}

export const QUALITY: Record<EffectTier, Quality> = {
  high: {
    clearcoat: true,
    confetti: 22,
    longestFrame: 1 / 30,
    maxPixels: Infinity,
    maxRatio: 2,
    rests: false,
  },
  low: {
    clearcoat: false,
    confetti: 8,
    // Longer, so that a device this slow drops frames and does not play in slow motion.
    longestFrame: 1 / 12,
    maxPixels: 1_000_000,
    maxRatio: 1.25,
    rests: true,
  },
  mid: {
    clearcoat: true,
    confetti: 14,
    longestFrame: 1 / 30,
    maxPixels: 2_500_000,
    maxRatio: 1.5,
    rests: false,
  },
};

export const TUNING = {
  /** Drawing the scene a few times before it shows, on a device whose hints are poor. */
  audition: {
    /** A draw longer than this ends it: there is no need to see more. */
    bailMs: 60,
    /** The quickest draw is no longer than this: high. */
    highMs: 14,
    /** No longer than this: mid. Anything slower is low. */
    midMs: 30,
    /** Draws that are timed, after the warm ones. */
    take: 4,
    /** Draws that upload things and wake the GPU, and are not timed. */
    warm: 3,
  },
  /** The display's frame interval. */
  display: {
    /** No display is slower than this: a longer frame is the device. */
    ceilingMs: 1000 / 24,
    /** The median frame is under this share of the known interval: a cap was lifted. */
    fasterShare: 0.8,
    /** Of a 60 Hz display. A faster one is held to no more: 60 frames a second is smooth. */
    floorMs: 1000 / 60,
  },
  /** Hints that make a device a suspect. They never decide more than that. */
  hints: {
    cores: 2,
    memoryGb: 4,
  },
  /**
   * For this long a step down is kept. After it, a visit tries one tier higher. The first can be
   * a device that was hot or busy. One that steps down again is weak, and does not have to run
   * slowly every hour to show it.
   */
  keepMs: [60 * 60_000, 24 * 60 * 60_000],
  /** Leaving out the drawing for a moment, to see whether that was what took so long. */
  probe: {
    /** Frames for what was already drawn to leave the GPU. They are not timed. */
    drain: 2,
    /** The median is under this many intervals: the frames came fast without the drawing. */
    fast: 1.25,
    /** Unclear ones after which a round is given up. */
    maxUnclear: 2,
    retryMs: 10_000,
    /** The middle samples are within this share of each other: a display, not a busy device. */
    steady: 0.15,
    take: 5,
  },
  /** Steps there are to take, from high to low. After those nothing is left to find out. */
  steps: 2,
  /**
   * The theme change, which grades itself on its own frames (theme/tier.ts). Its budgets are
   * multiples of the display's frame interval: 28, 24 and 40 ms at 60 Hz.
   */
  theme: {
    /** A frame of more intervals than this is late. */
    lateFrame: 1.7,
    /**
     * Changes in a row that have to run late for the tier to step down. One alone can be the
     * page's doing, not the device's: fonts arriving, or a cap on the display that began since
     * it was last measured.
     */
    lateRuns: 2,
    /**
     * A change with this share of late frames ran late: three in twenty. A few stray ones, from
     * a garbage collection or another program, do not make it so.
     */
    lateShare: 0.15,
    /** Frames have to add up to this long to be judged at all. */
    minSampledMs: 300,
    /** Idle frames timed to learn the display's interval. */
    refreshSamples: 10,
    /** An average frame longer than this steps straight down to low: the next tap is smooth. */
    severeAverage: 2.4,
    /** So long as this share of its frames ran late. One stall makes a long average by itself. */
    severeShare: 0.5,
    /** A change whose average frame is longer than this ran late. */
    slowAverage: 1.45,
  },
  /** What makes a second of frames slow. The averages are in display intervals. */
  window: {
    /** No frame counts for more: one stall is one late frame. */
    clampMs: 100,
    /** Nothing is judged this long at first: things load, compile and arrive. */
    graceMs: 3000,
    /** Nor this long after a resize, a return to the tab or a change of tier. */
    holdMs: 1000,
    /** A frame of more intervals than this is late. */
    lateFrame: 1.7,
    lateShare: 0.3,
    /** Unless they are severely slow: at most 100 ms each, a second holds ten or more. */
    minFrames: 20,
    ms: 1000,
    severeAverage: 2.4,
    severeShare: 0.5,
    /** Severe ones in a row that call for a probe. */
    severeWindows: 2,
    slowAverage: 1.45,
    /** Slow ones in a row that call for a probe. */
    slowWindows: 3,
  },
};
