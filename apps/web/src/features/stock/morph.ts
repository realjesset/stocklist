/* How a line gets from one shape to another that has more points, or fewer. */

/** Points that a line has while it bends: more could not be told apart in so short a time. */
const SAMPLES = 60;

/** The height of the line at a share of its way across, between two of its points. */
const levelAt = (levels: readonly number[], share: number) => {
  const place = share * (levels.length - 1);
  const before = levels[Math.floor(place)] ?? 0;
  const after = levels[Math.ceil(place)] ?? before;
  return before + (after - before) * (place % 1);
};

/** The same line through a set number of points. */
export const sample = (levels: readonly number[]) =>
  Array.from({ length: SAMPLES }, (_, index) =>
    levelAt(levels, index / (SAMPLES - 1))
  );

/** A shape between two that have as many points: 0 for the first, and 1 for the second. */
export const mix = (
  from: readonly number[],
  to: readonly number[],
  share: number
) => from.map((level, index) => level + ((to[index] ?? level) - level) * share);

export const easeOut = (share: number) => 1 - (1 - share) ** 3;
