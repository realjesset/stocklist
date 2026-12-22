// 4x4 Bayer matrix, row by row.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** The densest level the matrix can show: at 0 no dot is on, at 16 all of them are. */
export const BAYER_LEVELS = 16;

/** The level a dot at (x, y) switches on after: it is on at every level above this value. */
export const bayerAt = (x: number, y: number) =>
  BAYER[(y % 4) * 4 + (x % 4)] ?? 0;
