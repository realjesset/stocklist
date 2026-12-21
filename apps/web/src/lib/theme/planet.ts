import { bayerAt, packRgb, readTokens, toRgb } from "./dither";
import { getEffectTier, subscribeEffectTier } from "./tier";
import type { EffectTier } from "./tier";

/*
 * The dither skin's backdrop: the limb of a planet rising from the bottom right corner, lit
 * from the top left and turning towards the viewer, with dust thinning out above it. It is
 * drawn a few CSS pixels per dot and shaded with an ordered dither between three colours.
 */

/** Radians per millisecond the planet turns. */
const SPIN = 0.00004;
/** How many noise cells span the planet's radius. */
const NOISE_SCALE = 5;
/** Keeps noise coordinates positive, so lattice lookups need no sign handling. */
const NOISE_OFFSET = 64;
const LATTICE = 256;

// Light direction, normalised: from the top left, in front of the screen.
const LIGHT = { x: -0.45, y: -0.65, z: 0.61 };

export const PLANET_TOKEN_NAMES = [
  "--dither-deep",
  "--dither-mid",
  "--dither-bright",
  "--dither-rim",
  "--dither-dust",
] as const;

interface TierConfig {
  dotDivisor: number;
  frameInterval: number;
  minDot: number;
  twoOctaves: boolean;
}

const TIER_CONFIG: Record<EffectTier, TierConfig> = {
  high: {
    dotDivisor: 400,
    frameInterval: 1000 / 15,
    minDot: 4,
    twoOctaves: true,
  },
  low: {
    dotDivisor: 260,
    frameInterval: 1000 / 8,
    minDot: 6,
    twoOctaves: false,
  },
  mid: {
    dotDivisor: 320,
    frameInterval: 1000 / 12,
    minDot: 5,
    twoOctaves: true,
  },
};

/** Fixed pseudo-random values for the noise, one per lattice point. */
const lattice = Float32Array.from({ length: LATTICE * LATTICE }, (_, index) => {
  const value = Math.sin(index * 127.1 + 311.7) * 43_758.5453;
  return value - Math.floor(value);
});

/** Value noise in three dimensions. Coordinates are strictly positive thanks to NOISE_OFFSET. */
const sampleNoise = (x: number, y: number, z: number) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const fx = x - xi;
  const fy = y - yi;
  const fz = z - zi;
  const tx = fx * fx * (3 - 2 * fx);
  const ty = fy * fy * (3 - 2 * fy);
  const tz = fz * fz * (3 - 2 * fz);

  const x0 = xi % LATTICE;
  const x1 = (x0 + 1) % LATTICE;
  const row0 = (yi + zi * 57) % LATTICE;
  const row1 = (row0 + 1) % LATTICE;
  const row2 = (row0 + 57) % LATTICE;
  const row3 = (row0 + 58) % LATTICE;

  const r0 = row0 * LATTICE;
  const r1 = row1 * LATTICE;
  const r2 = row2 * LATTICE;
  const r3 = row3 * LATTICE;

  const l00 = lattice[r0 + x0] ?? 0;
  const s00 = l00 + ((lattice[r0 + x1] ?? 0) - l00) * tx;
  const l01 = lattice[r1 + x0] ?? 0;
  const s01 = l01 + ((lattice[r1 + x1] ?? 0) - l01) * tx;
  const near = s00 + (s01 - s00) * ty;

  const l10 = lattice[r2 + x0] ?? 0;
  const s10 = l10 + ((lattice[r2 + x1] ?? 0) - l10) * tx;
  const l11 = lattice[r3 + x0] ?? 0;
  const s11 = l11 + ((lattice[r3 + x1] ?? 0) - l11) * tx;
  const far = s10 + (s11 - s10) * ty;

  return near + (far - near) * tz;
};

interface Scene {
  cols: number;
  dustCount: number;
  dustPhase: Float32Array;
  dustPixel: Int32Array;
  image: ImageData;
  key: string;
  pixels: Uint32Array;
  rim: Int32Array;
  rows: number;
  surfaceCount: number;
  surfaceLight: Float32Array;
  surfaceNx: Float32Array;
  surfaceNy: Float32Array;
  surfaceNz: Float32Array;
  surfacePixel: Int32Array;
  surfaceThreshold: Float32Array;
}

interface Palette {
  bright: number;
  deep: number;
  dust: number;
  mid: number;
  rim: number;
}

/**
 * The circle whose arc crosses the viewport: in through the bottom edge, out through the
 * right one. Two points on the arc and the radius fix its centre, below and right of both.
 */
const placePlanet = (cols: number, rows: number) => {
  const wide = cols >= rows;
  const enter = { x: cols * (wide ? 0.38 : 0.02), y: rows };
  const exit = { x: cols, y: rows * (wide ? 0.42 : 0.7) };
  const radius = Math.max(cols, rows);
  const chordX = exit.x - enter.x;
  const chordY = exit.y - enter.y;
  const chord = Math.hypot(chordX, chordY);
  const rise = Math.sqrt(radius * radius - (chord * chord) / 4);
  return {
    radius,
    x: (enter.x + exit.x) / 2 - (chordY / chord) * rise,
    y: (enter.y + exit.y) / 2 + (chordX / chord) * rise,
  };
};

let cachedScene: Scene | undefined;

const getScene = (width: number, height: number, config: TierConfig): Scene => {
  const dot = Math.max(
    config.minDot,
    Math.ceil(Math.max(width, height) / config.dotDivisor)
  );
  const cols = Math.ceil(width / dot);
  const rows = Math.ceil(height / dot);
  const key = `${cols}x${rows}`;
  if (cachedScene?.key === key) {
    return cachedScene;
  }

  const circle = placePlanet(cols, rows);
  const invRadius = 1 / circle.radius;
  const invDustReach = 1 / (Math.max(cols, rows) * 0.07);
  const invGlowReach = 1 / (circle.radius * 0.05);
  const totalPixels = cols * rows;
  const surfacePixelTmp = new Int32Array(totalPixels);
  const surfaceNxTmp = new Float32Array(totalPixels);
  const surfaceNyTmp = new Float32Array(totalPixels);
  const surfaceNzTmp = new Float32Array(totalPixels);
  const surfaceLightTmp = new Float32Array(totalPixels);
  const surfaceThresholdTmp = new Float32Array(totalPixels);
  const rimTmp = new Int32Array(totalPixels);
  const dustPixelTmp = new Int32Array(totalPixels);
  const dustPhaseTmp = new Float32Array(totalPixels);

  let surfaceCount = 0;
  let rimCount = 0;
  let dustCount = 0;

  for (let y = 0; y < rows; y += 1) {
    const ny = (y - circle.y) * invRadius;
    const nySq = ny * ny;
    const rowBase = y * cols;
    for (let x = 0; x < cols; x += 1) {
      const pixel = rowBase + x;
      const nx = (x - circle.x) * invRadius;
      const distSq = nx * nx + nySq;
      const distance = Math.sqrt(distSq);
      /** Dots above the limb; negative inside the planet. */
      const above = (distance - 1) * circle.radius;
      if (above > 0) {
        // Dust: dense at the limb, sparse and then almost gone further out.
        if (Math.random() < 0.5 * Math.exp(-above * invDustReach) + 0.003) {
          dustPixelTmp[dustCount] = pixel;
          dustPhaseTmp[dustCount] = Math.random();
          dustCount += 1;
        }
      } else if (above > -1.5) {
        rimTmp[rimCount] = pixel;
        rimCount += 1;
      } else {
        const nz = Math.sqrt(1 - distSq);
        const sun = Math.max(0, nx * LIGHT.x + ny * LIGHT.y + nz * LIGHT.z);
        // A glow that hugs the limb and fades within a few dots of it.
        const glow = 0.4 * Math.exp(above * invGlowReach);
        surfacePixelTmp[surfaceCount] = pixel;
        surfaceNxTmp[surfaceCount] = nx;
        surfaceNyTmp[surfaceCount] = ny;
        surfaceNzTmp[surfaceCount] = nz;
        surfaceLightTmp[surfaceCount] = sun * 0.5 + glow;
        surfaceThresholdTmp[surfaceCount] = (bayerAt(x, y) + 0.5) / 16;
        surfaceCount += 1;
      }
    }
  }

  const image = new ImageData(cols, rows);
  cachedScene = {
    cols,
    dustCount,
    dustPhase: dustPhaseTmp.slice(0, dustCount),
    dustPixel: dustPixelTmp.slice(0, dustCount),
    image,
    key,
    pixels: new Uint32Array(image.data.buffer),
    rim: rimTmp.slice(0, rimCount),
    rows,
    surfaceCount,
    surfaceLight: surfaceLightTmp.slice(0, surfaceCount),
    surfaceNx: surfaceNxTmp.slice(0, surfaceCount),
    surfaceNy: surfaceNyTmp.slice(0, surfaceCount),
    surfaceNz: surfaceNzTmp.slice(0, surfaceCount),
    surfacePixel: surfacePixelTmp.slice(0, surfaceCount),
    surfaceThreshold: surfaceThresholdTmp.slice(0, surfaceCount),
  };
  return cachedScene;
};

const packPalette = (tokens: readonly string[]): Palette => {
  const [deep = "", mid = "", bright = "", rim = "", dust = ""] = tokens;
  return {
    bright: packRgb(toRgb(bright)),
    deep: packRgb(toRgb(deep)),
    dust: packRgb(toRgb(dust)),
    mid: packRgb(toRgb(mid)),
    rim: packRgb(toRgb(rim)),
  };
};

// Cached per mode ("light" / "dark") so switching modes never forces a synchronous style flush.
const paletteCache = new Map<string, Palette>();

const readPalette = (): Palette => {
  const mode = document.documentElement.classList.contains("dark")
    ? "dark"
    : "light";
  const cached = paletteCache.get(mode);
  if (cached) {
    return cached;
  }
  const palette = packPalette(
    readTokens(document.documentElement, PLANET_TOKEN_NAMES)
  );
  paletteCache.set(mode, palette);
  return palette;
};

/** Caches a mode's planet palette from tokens already read during idle warmup. */
export const primePlanetPalette = (
  mode: "dark" | "light",
  tokens: readonly string[]
) => {
  if (!paletteCache.has(mode)) {
    paletteCache.set(mode, packPalette(tokens));
  }
};

/** Pre-builds the planet geometry during idle time so the first switch into dither never stalls. */
export const warmPlanetScene = () => {
  getScene(window.innerWidth, window.innerHeight, TIER_CONFIG[getEffectTier()]);
};

const paint = (
  scene: Scene,
  palette: Palette,
  time: number,
  twoOctaves: boolean
) => {
  const {
    dustCount,
    dustPhase,
    dustPixel,
    pixels,
    rim,
    surfaceCount,
    surfaceLight,
    surfaceNx,
    surfaceNy,
    surfaceNz,
    surfacePixel,
    surfaceThreshold,
  } = scene;
  const { bright, deep, dust, mid, rim: rimColor } = palette;

  // Turn the surface about the horizontal axis, so that it comes over the limb towards the
  // viewer. Noise is sampled at the turned point: the texture moves, the lighting stays.
  const cos = Math.cos(time * SPIN);
  const sin = Math.sin(time * SPIN);
  for (let i = 0; i < surfaceCount; i += 1) {
    const nx = surfaceNx[i] ?? 0;
    const ny = surfaceNy[i] ?? 0;
    const nz = surfaceNz[i] ?? 0;
    const x = nx * NOISE_SCALE + NOISE_OFFSET;
    const y = (ny * cos - nz * sin) * NOISE_SCALE + NOISE_OFFSET;
    const z = (ny * sin + nz * cos) * NOISE_SCALE + NOISE_OFFSET;
    const texture = twoOctaves
      ? sampleNoise(x, y, z) * 0.65 + sampleNoise(x * 3, y * 3, z * 3) * 0.35
      : sampleNoise(x, y, z);
    const value = (surfaceLight[i] ?? 0) + texture * 0.7 - 0.15;
    let scaled = 0;
    if (value >= 0.9995) {
      scaled = 1.999;
    } else if (value > 0) {
      scaled = value * 2;
    }
    const base = scaled >= 1 ? 1 : 0;
    const step = base + (scaled - base > (surfaceThreshold[i] ?? 0) ? 1 : 0);
    let color = bright;
    if (step === 0) {
      color = deep;
    } else if (step === 1) {
      color = mid;
    }
    pixels[surfacePixel[i] ?? 0] = color;
  }

  for (const pixel of rim) {
    pixels[pixel] = rimColor;
  }

  const dustTime = time * 0.0009;
  for (let i = 0; i < dustCount; i += 1) {
    const beat = (dustTime + (dustPhase[i] ?? 0) * 9) % 1;
    pixels[dustPixel[i] ?? 0] = beat < 0.82 ? dust : 0;
  }
};

// Active theme transitions pause the planet's spin loop so it does not compete with them.
// Each caller holds its own token; overlapping transitions keep the planet paused until all end.
const pauseTokens = new Set<symbol>();
const pauseListeners = new Set<() => void>();

/** Suspends the planet's animation loop while a transition plays. Call the returned fn to resume. */
export const pausePlanet = () => {
  const token = Symbol("planet-pause");
  const wasPaused = pauseTokens.size > 0;
  pauseTokens.add(token);
  if (!wasPaused) {
    for (const listener of pauseListeners) {
      listener();
    }
  }
  let released = false;
  return () => {
    if (released) {
      return;
    }
    released = true;
    pauseTokens.delete(token);
    if (pauseTokens.size === 0) {
      for (const listener of pauseListeners) {
        listener();
      }
    }
  };
};

/**
 * Draws the planet on the canvas until the returned function is called. Its colours are the
 * document's `--dither-*` tokens, read again whenever the theme on <html> changes.
 */
export const startPlanet = (canvas: HTMLCanvasElement) => {
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("2D canvas is unavailable");
  }
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let config = TIER_CONFIG[getEffectTier()];
  let palette = readPalette();
  let scene: Scene | undefined;
  let frameId = 0;
  let paintedAt = -config.frameInterval;
  let lastTime = 0;

  const render = (time: number) => {
    scene ??= getScene(window.innerWidth, window.innerHeight, config);
    if (canvas.width !== scene.cols || canvas.height !== scene.rows) {
      canvas.width = scene.cols;
      canvas.height = scene.rows;
    }
    paint(scene, palette, time, config.twoOctaves);
    context.putImageData(scene.image, 0, 0);
    lastTime = time;
  };

  const stopLoop = () => {
    if (frameId !== 0) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
  };

  // Draws one frame on the next animation frame without starting the continuous loop: keeps the
  // initial tap/capture frame clear while ensuring the planet is ready before a transition reveals it.
  const paintOnceSoon = () => {
    stopLoop();
    frameId = requestAnimationFrame((time) => {
      frameId = 0;
      render(still ? 0 : lastTime || time);
    });
  };

  const frame = (time: number) => {
    if (pauseTokens.size > 0) {
      frameId = 0;
      return;
    }
    if (time - paintedAt >= config.frameInterval) {
      paintedAt = time;
      render(time);
    }
    frameId = requestAnimationFrame(frame);
  };

  const startLoop = () => {
    if (still || pauseTokens.size > 0 || frameId !== 0) {
      return;
    }
    frameId = requestAnimationFrame(frame);
  };

  const onPauseChange = () => {
    if (pauseTokens.size > 0) {
      stopLoop();
    } else {
      // Wait one full interval after transition teardown before spinning again so the
      // resumed paint never lands on the teardown frame.
      paintedAt = performance.now();
      startLoop();
    }
  };

  const onTierChange = () => {
    config = TIER_CONFIG[getEffectTier()];
    scene = undefined;
    if (still) {
      render(0);
    } else if (pauseTokens.size > 0) {
      paintOnceSoon();
    }
  };

  const onResize = () => {
    scene = undefined;
    if (still) {
      render(0);
    } else if (pauseTokens.size > 0) {
      paintOnceSoon();
    }
  };

  const themeWatch = new MutationObserver(() => {
    // Switching away from dither triggers this microtask before React unmounts the backdrop;
    // bail out so we never force a synchronous style read for a canvas that is hiding.
    if (document.documentElement.dataset.skin !== "dither") {
      return;
    }
    palette = readPalette();
    if (still) {
      render(0);
    } else if (pauseTokens.size > 0) {
      paintOnceSoon();
    }
  });
  themeWatch.observe(document.documentElement, {
    attributeFilter: ["class", "data-skin"],
  });

  pauseListeners.add(onPauseChange);
  const stopTierWatch = subscribeEffectTier(onTierChange);
  window.addEventListener("resize", onResize);

  if (still) {
    render(0);
  } else if (pauseTokens.size > 0) {
    paintOnceSoon();
  } else {
    startLoop();
  }

  return () => {
    stopLoop();
    pauseListeners.delete(onPauseChange);
    stopTierWatch();
    themeWatch.disconnect();
    window.removeEventListener("resize", onResize);
    // Release the backing store while the classic skin is active.
    canvas.width = 0;
    canvas.height = 0;
  };
};
