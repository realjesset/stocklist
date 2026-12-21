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

/** One pixel that a colour is painted on and read back from. */
let probe: CanvasRenderingContext2D | null = null;

const getProbe = () => {
  if (!probe) {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    probe = canvas.getContext("2d", { willReadFrequently: true });
  }
  return probe;
};

/** Resolves a CSS colour (the tokens are oklch) to a little-endian RGBA word, fully opaque. */
const pack = (context: CanvasRenderingContext2D, color: string) => {
  // An empty `fillStyle` is ignored, and the colour before it would be read back instead.
  if (color === "") {
    throw new Error("A dither colour token is missing from styles.css");
  }
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;
  return ((255 * 256 + blue) * 256 + green) * 256 + red;
};

const cache: Partial<Record<Mode, DitherColors>> = {};

/**
 * The dither skin's colours in a mode. They are read once, from a hidden element that is put
 * in that theme, so it does not matter which theme the page is in: the theme coming in can be
 * read before it is applied, and later calls cost no style work.
 *
 * Returns nothing where the browser has no canvas to work the colours out on (one that is out
 * of canvas memory hands out no drawing context). What draws with them is decoration, and
 * goes without.
 */
export const ditherColors = (mode: Mode): DitherColors | undefined => {
  const cached = cache[mode];
  if (cached) {
    return cached;
  }
  const context = getProbe();
  if (!context) {
    return undefined;
  }
  const sample = document.createElement("div");
  sample.dataset.skin = "dither";
  sample.classList.toggle("dark", mode === "dark");
  sample.hidden = true;
  document.body.append(sample);
  try {
    const style = getComputedStyle(sample);
    const read = (token: string) =>
      pack(context, style.getPropertyValue(token).trim());
    const colors: DitherColors = {
      accent: read("--dither-accent"),
      bright: read("--dither-bright"),
      deep: read("--dither-deep"),
      ink: read("--foreground"),
      line: read("--dither-line"),
      mid: read("--dither-mid"),
      page: read("--background"),
    };
    cache[mode] = colors;
    return colors;
  } finally {
    sample.remove();
  }
};
