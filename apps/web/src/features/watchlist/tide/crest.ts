const WAVES = 24;
const WAVE = 100;

/** The box that the crest is drawn in: stretched over twice the width or more, so it can move. */
export const CREST_BOX = `0 0 ${WAVES * WAVE} 16`;

/** The waterline, up and down along all of the box. The search has the same one. */
export const CREST = `M0 8${Array.from(
  { length: WAVES },
  (_, index) =>
    `Q${(index + 0.25) * WAVE} 1 ${(index + 0.5) * WAVE} 8T${(index + 1) * WAVE} 8`
).join("")}`;
