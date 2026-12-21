export interface Point {
  x: number;
  y: number;
}

/** Distance from a point to the corner of the viewport farthest from it. */
export const reachOf = (origin: Point) =>
  Math.hypot(
    Math.max(origin.x, window.innerWidth - origin.x),
    Math.max(origin.y, window.innerHeight - origin.y)
  );

/**
 * One way of uncovering the new theme in a theme change (transition.ts runs it). Nothing
 * shows until `play` is called.
 */
export interface ThemeEffect {
  /** How long it plays, in milliseconds. */
  duration: number;
  /** What `data-theme-fx` on <html> is set to while it plays. */
  name: "cast" | "dissolve";
  /** Drawn over the page while the effect plays. It goes on the page as the theme swaps. */
  overlay?: HTMLCanvasElement;
  /**
   * Starts the effect, with `startedAt` as its time zero on the clock of `performance.now()`.
   * Returns the animations it put on the transition's pictures, for the caller to cancel.
   */
  play: (startedAt: number) => Animation[];
  /** Stops any drawing and takes the overlay off the page. Safe to call more than once. */
  stop: () => void;
}
