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
