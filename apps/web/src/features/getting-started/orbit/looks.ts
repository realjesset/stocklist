import type { CSSProperties } from "react";

import type { Mode } from "@/lib/theme/store";

/** The colours of the page while a category is in front. */
export interface Look {
  /** The tile of a picked category. */
  disc: string;
  /** Text on the page: at least 7:1. */
  ink: string;
  /** Text on `pop`: at least 4.5:1. */
  onPop: string;
  page: string;
  /** The button that picks: at least 3:1 on the page. */
  pop: string;
}

/** The tick of a picked category, on its tile and on the hero: corners around the middle, +Y up. */
export const TICK = [
  [-0.5, 0.02],
  [-0.3, 0.22],
  [-0.1, 0.02],
  [0.32, 0.44],
  [0.52, 0.24],
  [-0.1, -0.38],
] as const;

/** Every tile, in both modes. */
export const TILE = "#FFF4DC";

const LOOKS: Record<string, Record<Mode, Look>> = {
  ai: {
    light: {
      page: "#FF9C40",
      ink: "#2C1004",
      disc: "#2840E0",
      pop: "#1C30C0",
      onPop: "#FFF4DC",
    },
    dark: {
      page: "#742800",
      ink: "#FFE8D0",
      disc: "#5878FF",
      pop: "#FF9C40",
      onPop: "#2C1004",
    },
  },
  chips: {
    light: {
      page: "#34CC8C",
      ink: "#04241C",
      disc: "#C8581C",
      pop: "#1C1464",
      onPop: "#FFF4DC",
    },
    dark: {
      page: "#04402C",
      ink: "#DCFFEC",
      disc: "#F0803C",
      pop: "#34CC8C",
      onPop: "#04241C",
    },
  },
  cybersecurity: {
    light: {
      page: "#FFD41C",
      ink: "#241C04",
      disc: "#201C10",
      pop: "#B00C38",
      onPop: "#FFF4DC",
    },
    dark: {
      page: "#3C3000",
      ink: "#FFF4C4",
      disc: "#F03C54",
      pop: "#FFD41C",
      onPop: "#241C04",
    },
  },
  healthcare: {
    light: {
      page: "#FF8CB4",
      ink: "#30081C",
      disc: "#0C7C54",
      pop: "#086040",
      onPop: "#FFF4DC",
    },
    dark: {
      page: "#580C40",
      ink: "#FFE4EC",
      disc: "#2CD08C",
      pop: "#FF8CB4",
      onPop: "#30081C",
    },
  },
  finance: {
    light: {
      page: "#74ACFF",
      ink: "#081440",
      disc: "#FFE040",
      pop: "#0C1850",
      onPop: "#FFE040",
    },
    dark: {
      page: "#082070",
      ink: "#E4ECFF",
      disc: "#FFE040",
      pop: "#74ACFF",
      onPop: "#081440",
    },
  },
  "everyday-brands": {
    light: {
      page: "#FF8070",
      ink: "#240404",
      disc: "#2840E0",
      pop: "#044C34",
      onPop: "#FFF4DC",
    },
    dark: {
      page: "#74100C",
      ink: "#FFE8E0",
      disc: "#5878FF",
      pop: "#FF8070",
      onPop: "#240404",
    },
  },
  gaming: {
    light: {
      page: "#B4E83C",
      ink: "#142404",
      disc: "#6C3CF0",
      pop: "#C01468",
      onPop: "#FFF4DC",
    },
    dark: {
      page: "#203804",
      ink: "#F0FFD0",
      disc: "#9470FF",
      pop: "#B4E83C",
      onPop: "#142404",
    },
  },
  defense: {
    light: {
      page: "#B09CFF",
      ink: "#140C40",
      disc: "#FFE894",
      pop: "#9C1420",
      onPop: "#FFF4DC",
    },
    dark: {
      page: "#300C68",
      ink: "#ECE4FF",
      disc: "#FFE894",
      pop: "#B09CFF",
      onPop: "#140C40",
    },
  },
  etfs: {
    light: {
      page: "#E4C498",
      ink: "#2C1C08",
      disc: "#E83C2C",
      pop: "#1C30C0",
      onPop: "#FFF4DC",
    },
    dark: {
      page: "#38240C",
      ink: "#FFECD0",
      disc: "#FF5440",
      pop: "#E4C498",
      onPop: "#2C1C08",
    },
  },
  bonds: {
    light: {
      page: "#58CCE8",
      ink: "#042430",
      disc: "#1C2C8C",
      pop: "#8C1440",
      onPop: "#FFF4DC",
    },
    dark: {
      page: "#04384C",
      ink: "#DCF8FF",
      disc: "#FF6C90",
      pop: "#58CCE8",
      onPop: "#042430",
    },
  },
};

/** For a category that came in after the colours were chosen. */
const OTHER: Record<Mode, Look> = {
  light: {
    page: "#E9E1D1",
    ink: "#1B1712",
    disc: "#FF8A5C",
    pop: "#1B1712",
    onPop: "#FFF4DC",
  },
  dark: {
    page: "#2B261E",
    ink: "#F6F1E7",
    disc: "#FF8A5C",
    pop: "#F6F1E7",
    onPop: "#1B1712",
  },
};

export const lookOf = (id: string, mode: Mode): Look =>
  (LOOKS[id] ?? OTHER)[mode];

/** Custom properties that a stylesheet of this skin reads, as a style. */
export const vars = (
  properties: CSSProperties & Record<`--${string}`, number | string>
): CSSProperties => properties;

/** Dresses whatever is inside in the colours. */
export const dress = ({ ink, onPop, page, pop }: Look) =>
  vars({
    "--orbit-ink": ink,
    "--orbit-on-pop": onPop,
    "--orbit-page": page,
    "--orbit-pop": pop,
  });
