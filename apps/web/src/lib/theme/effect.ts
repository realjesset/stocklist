export interface Point {
  x: number;
  y: number;
}

/**
 * The size of the area that fixed elements fill: the viewport without a scrollbar that takes
 * up room of its own. The canvases laid over the page are sized to it.
 */
export const viewportSize = () => ({
  height: document.documentElement.clientHeight,
  width: document.documentElement.clientWidth,
});

/**
 * Distance from a point to the corner of the window farthest from it. The window is taken at
 * its largest, scrollbar included, so that a circle of this radius leaves none of it out.
 */
export const reachOf = (origin: Point) => {
  const { height, width } = viewportSize();
  return Math.hypot(
    Math.max(origin.x, Math.max(width, window.innerWidth) - origin.x),
    Math.max(origin.y, Math.max(height, window.innerHeight) - origin.y)
  );
};

/**
 * One way of uncovering the new theme in a theme change (transition.ts runs it). Nothing
 * shows until `play` is called.
 */
export interface ThemeEffect {
  /** How long it plays, in milliseconds. */
  duration: number;
  /** Drawn over the page while the effect plays. It goes on the page as the theme swaps. */
  overlay?: HTMLCanvasElement;
  /**
   * Starts the effect, with `startedAt` as its time zero on the clock of `performance.now()`.
   * `offset` is where the page's top left corner lies in the picture of the page, for what
   * the effect draws on that picture. Returns the animations it put on the transition's
   * pictures, for the caller to cancel.
   */
  play: (startedAt: number, offset: Point) => Animation[];
  /** Stops any drawing and takes the overlay off the page. Safe to call more than once. */
  stop: () => void;
}
