import type { Mode } from "@/lib/theme/store";

/** The colours of the scene. They are those of the categories in getting started. */
export interface Weather {
  /** Text on the sky and the outlines: at least 7:1 on it. */
  ink: string;
  sea: string;
  sky: string;
  sun: string;
}

const FAIR: Record<Mode, Weather> = {
  light: { ink: "#081440", sea: "#1C30C0", sky: "#74ACFF", sun: "#FFE040" },
  dark: { ink: "#E4ECFF", sea: "#1C30C0", sky: "#081440", sun: "#FFE040" },
};
const SUNSET: Record<Mode, Weather> = {
  light: { ink: "#2C1004", sea: "#6C3CF0", sky: "#FF9C40", sun: "#FFE894" },
  dark: { ink: "#FFE4EC", sea: "#300C68", sky: "#580C40", sun: "#FF9C40" },
};

/** A clear day, unless the list is down on average. */
export const weatherOf = (down: boolean, mode: Mode) =>
  (down ? SUNSET : FAIR)[mode];

let wasDown = false;

/** For what comes up after the watchlist was on, and has no prices of its own to go by. */
export const keepWeather = (down: boolean) => {
  wasDown = down;
};

/** As it last was over the watchlist. Fair before that. */
export const lastWeather = (mode: Mode) => weatherOf(wasDown, mode);
