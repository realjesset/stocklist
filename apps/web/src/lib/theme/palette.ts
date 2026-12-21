import type { Mode } from "./store";

/*
 * The dither skin's colours for the code that draws with them on a canvas: the backdrop and
 * the dissolve. Each is one word of an `ImageData`, ready to be written into its pixels.
 */

export interface DitherColors {
  /** The amber accent. */
  accent: number;
  /** The lime highlight. */
  bright: number;
  /** The darkest green. In dark mode it is the page colour itself. */
  deep: number;
  /** The text colour. */
  ink: number;
  /** For fine lines: it stands out from the page in both modes, dark on light, pale on dark. */
  line: number;
  /** The middle green. */
  mid: number;
  /** The page background. */
  page: number;
}

let probe: CanvasRenderingContext2D | null = null;

/** Resolves a CSS colour (the tokens are oklch) to a little-endian RGBA word, fully opaque. */
const pack = (color: string) => {
  // An empty `fillStyle` is ignored, and the colour before it would be read back instead.
  if (color === "") {
    throw new Error("A dither colour token is missing from styles.css");
  }
  if (!probe) {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    probe = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!probe) {
    throw new Error("2D canvas is unavailable");
  }
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = probe.getImageData(0, 0, 1, 1).data;
  return ((255 * 256 + blue) * 256 + green) * 256 + red;
};

const cache: Partial<Record<Mode, DitherColors>> = {};

/**
 * The dither skin's colours in a mode. They are read once, from a hidden element that is put
 * in that theme, so it does not matter which theme the page is in: the theme coming in can be
 * read before it is applied, and later calls cost no style work.
 */
export const ditherColors = (mode: Mode): DitherColors => {
  const cached = cache[mode];
  if (cached) {
    return cached;
  }
  const sample = document.createElement("div");
  sample.dataset.skin = "dither";
  sample.classList.toggle("dark", mode === "dark");
  sample.hidden = true;
  document.body.append(sample);
  const style = getComputedStyle(sample);
  const read = (token: string) => pack(style.getPropertyValue(token).trim());
  const colors: DitherColors = {
    accent: read("--dither-accent"),
    bright: read("--dither-bright"),
    deep: read("--dither-deep"),
    ink: read("--foreground"),
    line: read("--dither-line"),
    mid: read("--dither-mid"),
    page: read("--background"),
  };
  sample.remove();
  cache[mode] = colors;
  return colors;
};
