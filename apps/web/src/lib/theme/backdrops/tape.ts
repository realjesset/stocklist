import { dotOn, hash } from "./shared";
import type { Backdrop } from "./shared";

const GLYPH_COLS = 3;
const GLYPH_ROWS = 5;
/** Dots per pixel of a glyph. */
const SCALE = 2;
/** Dots from the top of one line of tape to the top of the next. */
const LINE = GLYPH_ROWS * SCALE + 5;

// A 3x5 pixel font: each glyph row by row, `1` for a pixel that is on. `^` and `v` are the
// up and down arrows.
const FONT: Record<string, string> = {
  "%": "101001010100101",
  ".": "000000000000010",
  "0": "111101101101111",
  "1": "010110010010111",
  "2": "110001010100111",
  "3": "110001010001110",
  "4": "101101111001001",
  "5": "111100110001110",
  "6": "011100111101111",
  "7": "111001010010010",
  "8": "111101111101111",
  "9": "111101111001110",
  A: "010101111101101",
  B: "110101110101110",
  C: "011100100100011",
  D: "110101101101110",
  E: "111100110100111",
  F: "111100110100100",
  G: "011100101101011",
  H: "101101111101101",
  I: "111010010010111",
  J: "001001001101010",
  K: "101101110101101",
  L: "100100100100111",
  M: "101111111101101",
  N: "110101101101101",
  O: "010101101101010",
  P: "110101110100100",
  Q: "010101101111011",
  R: "110101110101101",
  S: "011100010001110",
  T: "111010010010010",
  U: "101101101101111",
  V: "101101101101010",
  W: "101101111111101",
  X: "101101010101101",
  Y: "101101010010010",
  Z: "111001010100111",
  "^": "000010111000000",
  v: "000000111010000",
};

// Made-up symbols: the tape is decoration, and real ones would read as real quotes.
const SYMBOLS = [
  "STKL",
  "SRWA",
  "LIME",
  "PXL",
  "DTHR",
  "BULL",
  "MOSS",
  "FERN",
  "MINT",
  "SAGE",
  "KIWI",
  "PINE",
];

const ROSE = 1;
const FELL = 2;

interface Tape {
  /** How much of the line's dots are on: all at the bottom of the page, fewer above. */
  density: number;
  /** One cell per glyph pixel, row by row: 0 for nothing, else `ROSE` or `FELL`. */
  ink: Uint8Array;
  /** Dots per millisecond, negative for a line that runs to the right. */
  speed: number;
  /** The row its glyphs start on. */
  top: number;
  /** Glyph pixels in one pass of the tape. */
  width: number;
}

/** Writes one line of quotes, each line with its own order and its own numbers. */
const writeInk = (line: number) => {
  const quotes = SYMBOLS.map((_, place) => {
    const symbol = SYMBOLS[(place + line * 5) % SYMBOLS.length] ?? "";
    const seed = line * 31 + place;
    const fell = hash(seed) < 0.38;
    const change = (0.1 + hash(seed + 0.5) * 4.8).toFixed(2);
    return { fell, text: `${symbol} ${fell ? "v" : "^"}${change}%   ` };
  });

  let width = 0;
  for (const { text } of quotes) {
    width += text.length * (GLYPH_COLS + 1);
  }
  const ink = new Uint8Array(width * GLYPH_ROWS);
  let pen = 0;
  for (const { fell, text } of quotes) {
    for (const char of text) {
      const bits = FONT[char] ?? "";
      for (let bit = 0; bit < bits.length; bit += 1) {
        if (bits[bit] === "1") {
          const row = Math.floor(bit / GLYPH_COLS);
          ink[row * width + pen + (bit % GLYPH_COLS)] = fell ? FELL : ROSE;
        }
      }
      pen += GLYPH_COLS + 1;
    }
  }
  return { ink, width };
};

/**
 * Lines of ticker tape running across the bottom of the page, every other one the other way:
 * a symbol and its change, green for a rise and amber for a fall. The higher a line is, the
 * more of its dots are left out, down to a little under half: any fewer and it cannot be read.
 */
export const tape: Backdrop = ({ cols, rows }) => {
  const count = Math.floor((rows * (cols >= rows ? 0.4 : 0.3)) / LINE);
  const tapes: Tape[] = Array.from({ length: count }, (_, line) => ({
    ...writeInk(line),
    density: 1 - (line / count) * 0.6,
    speed: (0.005 + hash(line + 0.25) * 0.004) * (line % 2 === 0 ? 1 : -1),
    top: rows - 3 - GLYPH_ROWS * SCALE - line * LINE,
  }));

  return (pixels, palette, time) => {
    for (const { density, ink, speed, top, width } of tapes) {
      const span = width * SCALE;
      const travel = Math.floor(time * speed);
      for (let y = 0; y < GLYPH_ROWS * SCALE; y += 1) {
        const row = (top + y) * cols;
        const inkRow = Math.floor(y / SCALE) * width;
        for (let x = 0; x < cols; x += 1) {
          // Where this dot is along the tape, wrapped: the tape has no end.
          const at = (((x + travel) % span) + span) % span;
          const tone = ink[inkRow + Math.floor(at / SCALE)] ?? 0;
          if (tone !== 0 && dotOn(x, top + y, density)) {
            pixels[row + x] = tone === ROSE ? palette.mid : palette.accent;
          }
        }
      }
    }
  };
};
