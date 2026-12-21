import { fillDots, hash, noise } from "./shared";
import type { Backdrop } from "./shared";

/** The shortest side a tile may have, in dots. */
const MIN_SIDE = 7;
/** How fast tiles change, in noise cells per millisecond: one new value every three seconds. */
const SPEED = 0.00035;

interface Tile {
  /** A stock that fell: amber, where the others are green. */
  fell: boolean;
  height: number;
  left: number;
  seed: number;
  top: number;
  /** How strongly it shows, from 0 to 1: strongest in the bottom right corner. */
  weight: number;
  width: number;
}

/**
 * A market map: tiles of all sizes, one per stock, packed into the bottom right corner and
 * thinning out towards the page's content. Each tile's shade follows its own price as it
 * drifts: green tiles brighten to lime as they rise, amber ones fill in as they fall.
 */
export const heatmap: Backdrop = (grid) => {
  const { cols, rows } = grid;
  const wide = cols >= rows;
  /** Tiles with a longer side than this are always cut again. */
  const big = Math.max(cols, rows) * 0.16;
  const tiles: Tile[] = [];
  let seed = 0;
  // The same rolls for the same grid, so that the map does not reshuffle on a resize back.
  const roll = () => {
    seed += 1;
    return hash(seed);
  };

  const weightAt = (x: number, y: number) => {
    const reach = wide
      ? (x / cols) * 0.9 + (y / rows) * 1.3 - 1.25
      : (x / cols) * 0.5 + (y / rows) * 1.6 - 1.45;
    return Math.min(1, reach / 0.55);
  };

  /** Cuts a rectangle in two, and each half again, until the pieces are tile-sized. */
  const cut = (left: number, top: number, width: number, height: number) => {
    // Nothing shows this far from the corner: its nearest point is already off.
    if (weightAt(left + width, top + height) <= 0) {
      return;
    }
    const long = Math.max(width, height);
    if (long < MIN_SIDE * 2 || (long < big && roll() < 0.3)) {
      const weight = weightAt(left + width / 2, top + height / 2);
      if (weight > 0) {
        tiles.push({
          fell: roll() < 0.27,
          height,
          left,
          seed,
          top,
          weight,
          width,
        });
      }
      return;
    }
    const at = Math.round(long * (0.35 + roll() * 0.3));
    if (width >= height) {
      cut(left, top, at, height);
      cut(left + at, top, width - at, height);
    } else {
      cut(left, top, width, at);
      cut(left, top + at, width, height - at);
    }
  };
  cut(0, 0, cols, rows);

  return (pixels, palette, time) => {
    const beat = time * SPEED;
    for (const tile of tiles) {
      // One dot short each way: the gap between tiles.
      const width = tile.width - 1;
      const height = tile.height - 1;
      const level = tile.weight * (0.3 + 0.7 * noise(beat + tile.seed * 7.3));
      if (tile.fell) {
        fillDots(
          pixels,
          grid,
          tile.left,
          tile.top,
          width,
          height,
          palette.accent,
          level
        );
      } else {
        // Green up to half way, then lime dots over solid green.
        fillDots(
          pixels,
          grid,
          tile.left,
          tile.top,
          width,
          height,
          palette.mid,
          level * 2
        );
        fillDots(
          pixels,
          grid,
          tile.left,
          tile.top,
          width,
          height,
          palette.bright,
          level * 2 - 1
        );
      }
    }
  };
};
