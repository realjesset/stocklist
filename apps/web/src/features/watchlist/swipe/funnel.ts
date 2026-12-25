/*
 * The shape a card is bent into on its way into the button: as high as it was until close to
 * the button, and from there narrower and narrower. It is a function of `progress` alone, from 0
 * with the card where it was to 1 with all of it gone.
 */

/** The share of the way in which the funnel forms. */
const FORMING = 0.3;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export interface Funnel {
  /** How far to the left the card starts. */
  gap: number;
  height: number;
  /** The middle of the button, where the card ends. */
  mouth: number;
  /** How high the funnel is there. */
  neck: number;
  /** How far before the button it starts. */
  reach: number;
}

const formedAt = (progress: number) =>
  1 - (1 - Math.min(1, progress / FORMING)) ** 3;

/** How far to the left the card is. It goes in faster and faster. */
export const gapAt = ({ gap, mouth }: Funnel, progress: number) =>
  gap - (mouth + gap) * progress ** 2;

/** How high the card is at `x`. */
export const heightAt = (
  { height, mouth, neck, reach }: Funnel,
  progress: number,
  x: number
) => {
  const near = clamp((x - mouth + reach) / reach);
  const narrow = near * near * (3 - 2 * near);
  return height - (height - neck) * formedAt(progress) * narrow;
};

/** How high all of it is, for a card that is squeezed and not bent. */
export const squeezeAt = (height: number, squeezed: number, progress: number) =>
  height - (height - squeezed) * formedAt(progress);

/**
 * The CSS matrix for a box that goes from `x` on, `width` wide and `height` high, and is to be
 * `left` high on its left side and `right` high on its right one. Its middle stays level.
 */
export const taper = (
  x: number,
  width: number,
  height: number,
  left: number,
  right: number
) => {
  // As a wall that is further away on its lower side: everything on it is divided by its depth.
  const depth = left / right;
  const scale = left / height;
  const middle = height / 2;
  const lean = (depth - 1) / width;
  return `matrix3d(${[
    depth + x * lean,
    middle * lean,
    0,
    lean,
    0,
    scale,
    0,
    0,
    0,
    0,
    1,
    0,
    x,
    middle - left / 2,
    0,
    1,
  ].join(",")})`;
};
