import { getTier } from "@/lib/effects/quality";

/*
 * From the first page into the carousel. The robot jumps out of the water and flies along, or
 * goes under where it cannot; the phone goes under. A flower opens from where the robot was
 * until the page has the colour that the carousel opens in. Only then does the page change, so
 * there is no cut to see.
 */

const EASE_IN = "cubic-bezier(0.5, 0, 0.9, 0.5)";
/** Milliseconds after the press: the robot has gone in, or is out of the water. */
const SPLASH_AT = { dive: 430, launch: 170 };
/** The flower opens behind the robot when that has left the water for good. */
const FLOOD_AT = { dive: 430, launch: 300 };
const FLOOD_MS = 460;
const FADE_MS = 200;
/** The flower that turns on the cover is for a next page that takes this long, or longer. */
const WAIT_MS = 300;
const DROPS = 9;
/** The flower's width before it is scaled, in pixels. */
const FLOWER_WIDTH = 160;
/** The least that the flower reaches from its middle, as a share of its width. */
const FLOWER_REACH = 0.37;

const pieces = (root: HTMLElement, name: string) => [
  ...root.querySelectorAll<HTMLElement | SVGElement>(`[data-exit="${name}"]`),
];

const splash = (at: Element, delay: number) => {
  for (let index = 0; index < DROPS; index += 1) {
    const drop = document.createElement("span");
    drop.className = "home-drop";
    at.append(drop);
    const way = (index / (DROPS - 1)) * 2 - 1;
    const x = way * 8;
    const y = -(3 + (1 - Math.abs(way)) * 6 + (index % 2) * 2.5);
    drop.animate(
      [
        { transform: "translate(-50%, 0) scale(0)" },
        {
          easing: EASE_IN,
          offset: 0.45,
          transform: `translate(${x * 0.6}rem, ${y}rem) scale(1.1)`,
        },
        { transform: `translate(${x}rem, 3rem) scale(0.7)` },
      ],
      { delay, duration: 620, easing: "ease-out", fill: "both" }
    );
  }
};

/** What the robot does: under the water, or up in the air and along to the next page. */
export type Exit = "dive" | "launch";

/** Has the page take itself off, until all of it is under the cover. How, is up to the tier. */
const cover = async (
  root: HTMLElement,
  sheet: HTMLElement | SVGElement,
  exit: Exit
) => {
  const [flower] = pieces(root, "flood");
  const [spot] = pieces(root, "spot");
  if (getTier() !== "high" || !flower || !spot) {
    await sheet.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: getTier() === "low" ? 0 : FLOOD_AT[exit],
      duration: FADE_MS,
      fill: "both",
    }).finished;
    return;
  }

  splash(spot, SPLASH_AT[exit]);
  for (const [index, letter] of pieces(root, "letter").entries()) {
    letter.animate(
      [
        { opacity: 1, transform: "none" },
        { offset: 0.5, opacity: 1 },
        { opacity: 0, transform: "translateY(130%) rotate(14deg)" },
      ],
      {
        delay: 120 + index * 22,
        duration: 260,
        easing: EASE_IN,
        fill: "forwards",
      }
    );
  }
  for (const words of pieces(root, "words")) {
    words.animate([{ opacity: 1 }, { opacity: 0 }], {
      delay: 160,
      duration: 180,
      fill: "forwards",
    });
  }
  for (const phone of pieces(root, "phone")) {
    phone.animate(
      [
        { transform: "none" },
        {
          easing: EASE_IN,
          offset: 0.3,
          transform: "translateY(-2rem) rotate(-7deg)",
        },
        { transform: "translate(-8rem, 110svh) rotate(-32deg)" },
      ],
      { delay: 140, duration: 620, easing: "ease-out", fill: "forwards" }
    );
  }

  const from = spot.getBoundingClientRect();
  const furthest = Math.hypot(
    Math.max(from.left, window.innerWidth - from.left),
    Math.max(from.top, window.innerHeight - from.top)
  );
  const scale = furthest / (FLOWER_WIDTH * FLOWER_REACH);
  flower.style.width = `${FLOWER_WIDTH}px`;
  flower.style.left = `${from.left}px`;
  flower.style.top = `${from.top}px`;
  await flower.animate(
    [
      // The same functions as below: without the turn, `scale(0)` cannot be blended and it jumps.
      { transform: "translate(-50%, -50%) rotate(0deg) scale(0)" },
      { transform: `translate(-50%, -50%) rotate(70deg) scale(${scale})` },
    ],
    {
      delay: FLOOD_AT[exit],
      duration: FLOOD_MS,
      easing: "cubic-bezier(0.55, 0, 0.35, 1)",
      fill: "both",
    }
  ).finished;
  sheet.animate([{ opacity: 1 }], { duration: 0, fill: "forwards" });
};

/** Resolves when the page is of one colour. Whoever calls this puts that on `flood`. */
export const leaveHome = async (root: HTMLElement, exit: Exit) => {
  const [sheet] = pieces(root, "cover");
  if (!sheet) {
    return;
  }
  await cover(root, sheet, exit);
  // Seen only once the next page takes a while.
  for (const flower of pieces(root, "wait")) {
    flower.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: WAIT_MS,
      duration: FADE_MS,
      fill: "forwards",
    });
  }
};
