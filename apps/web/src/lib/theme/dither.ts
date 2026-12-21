// 4x4 Bayer matrix, row by row.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** The densest level the matrix can show: at 0 no dot is on, at 16 all of them are. */
export const BAYER_LEVELS = 16;

/** The level a dot at (x, y) switches on after: it is on at every level above this value. */
export const bayerAt = (x: number, y: number) =>
  BAYER[(y % 4) * 4 + (x % 4)] ?? 0;

export type Rgb = readonly [red: number, green: number, blue: number];

let probe: CanvasRenderingContext2D | null = null;
const rgbCache = new Map<string, Rgb>();

/** Resolves any CSS colour (the tokens are oklch) to 8-bit sRGB, cached by colour string. */
export const toRgb = (color: string): Rgb => {
  const cached = rgbCache.get(color);
  if (cached) {
    return cached;
  }
  probe ??= document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  if (!probe) {
    throw new Error("2D canvas is unavailable");
  }
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = probe.getImageData(0, 0, 1, 1).data;
  const rgb: Rgb = [red, green, blue];
  rgbCache.set(color, rgb);
  return rgb;
};

/** Packs an sRGB triple into one little-endian RGBA word, the layout of `ImageData`. */
export const packRgb = ([red, green, blue]: Rgb) =>
  ((255 * 256 + blue) * 256 + green) * 256 + red;

/** Reads custom properties from an element, in the order asked for. */
export const readTokens = (element: Element, names: readonly string[]) => {
  const style = getComputedStyle(element);
  return names.map((name) => style.getPropertyValue(name).trim());
};
