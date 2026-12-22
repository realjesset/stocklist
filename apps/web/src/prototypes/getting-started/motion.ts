import type { Flight } from "./flow";

/*
 * The flow's motion, all of it transform and opacity through the Web Animations API, so that
 * nothing is left on an element afterwards and the next tap never waits. The pixel skin moves
 * in hard steps. With reduced motion asked for, none of it runs.
 *
 * Markup takes part by data attributes:
 * - `data-flip="key"`: carried from where the same key was before the change. With
 *   `data-flip-size` it also grows or shrinks from its size there.
 * - `data-from="key"`: comes out of the element that had that key before the change.
 * - `data-leave`: fades out before a step change, and back in when the step returns.
 * - `data-token="symbol"`: a pick's place on the watchlist.
 */

const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const LEAVE_MS = 140;
const MOVE_MS = 420;
const ROW_GAP_MS = 35;
const APPEAR_MS = 260;
const FADE_GAP_MS = 14;
const FLY_MS = 360;
const DROP_MS = 520;
const FALL_MS = 440;
/** Later ones start together: a long list must not keep anyone waiting. */
const MAX_STAGGERED = 14;

const still = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const pixel = () => document.documentElement.dataset.skin === "dither";

const moving = (
  duration: number,
  delay = 0,
  steps = 7
): KeyframeAnimationOptions => ({
  delay,
  duration,
  easing: pixel() ? `steps(${steps}, end)` : EASE,
  fill: "backwards",
});

const fading = (duration: number, delay = 0): KeyframeAnimationOptions => ({
  delay,
  duration,
  easing: pixel() ? "steps(3, end)" : "ease-out",
  fill: "backwards",
});

/** The transform that puts something drawn at `to` where, and at the size, it was at `from`. */
const shift = (from: DOMRect, to: DOMRect) =>
  `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width || 1}, ${from.height / to.height || 1})`;

const APPEAR = [{ opacity: 0 }, { opacity: 1 }];

export type Snapshot = ReadonlyMap<string, DOMRect>;

/** Where everything that can survive a change is, before the change. */
export const snapshot = (root: HTMLElement): Snapshot => {
  const rects = new Map<string, DOMRect>();
  if (still()) {
    return rects;
  }
  for (const element of root.querySelectorAll<HTMLElement>("[data-flip]")) {
    rects.set(element.dataset.flip ?? "", element.getBoundingClientRect());
  }
  return rects;
};

/** Fades out whatever a step change removes, and resolves when it is gone. */
export const leave = async (root: HTMLElement) => {
  if (still()) {
    return;
  }
  await Promise.allSettled(
    [...root.querySelectorAll("[data-leave]")].map(
      async (element) =>
        await element.animate([{ opacity: 1 }, { opacity: 0 }], {
          ...fading(LEAVE_MS),
          fill: "forwards",
        }).finished
    )
  );
};

/** Carries what survived from where it was to where it is now. */
export const settle = (root: HTMLElement, before: Snapshot) => {
  // Read every place before anything moves.
  const moves = [
    ...root.querySelectorAll<HTMLElement>("[data-flip], [data-from]"),
  ].map((element) => {
    const { flip = "", flipSize, from: source = "" } = element.dataset;
    const own = before.get(flip);
    return {
      element,
      from: own ?? before.get(source),
      grows: flipSize !== undefined || !own,
      isNew: !own,
      to: element.getBoundingClientRect(),
    };
  });
  let born = 0;
  for (const { element, from, grows, isNew, to } of moves) {
    if (!from) {
      continue;
    }
    const start = grows
      ? shift(from, to)
      : shift(from, new DOMRect(to.x, to.y, from.width, from.height));
    const delay = isNew ? Math.min(born, MAX_STAGGERED) * ROW_GAP_MS : 0;
    born += isNew ? 1 : 0;
    element.animate(
      [
        {
          opacity: isNew ? 0 : 1,
          transform: start,
          transformOrigin: "0 0",
        },
        { offset: 0.15, opacity: 1 },
        { opacity: 1, transform: "none", transformOrigin: "0 0" },
      ],
      moving(MOVE_MS, delay)
    );
  }
};

/** Brings back what an earlier step change removed. */
export const comeBack = (root: HTMLElement) => {
  if (still()) {
    return;
  }
  for (const [index, element] of [
    ...root.querySelectorAll("[data-leave]"),
  ].entries()) {
    element.animate(APPEAR, fading(APPEAR_MS, index * FADE_GAP_MS));
  }
};

/** Rows slide out from under the heading above them, one after the other. */
export const unfold = (rows: readonly HTMLElement[], wait: number) => {
  if (still()) {
    return;
  }
  for (const [index, row] of rows.entries()) {
    const lift = Math.min(index + 1, 4) * -0.75;
    row.animate(
      [
        { opacity: 0, transform: `translateY(${lift}rem)` },
        { opacity: 1, transform: "none" },
      ],
      moving(APPEAR_MS, wait + index * ROW_GAP_MS, 4)
    );
  }
};

/** Blocks fall into place from above the top of `well`, the lowest first. */
export const fall = (well: HTMLElement, blocks: readonly HTMLElement[]) => {
  if (still()) {
    return;
  }
  const { top } = well.getBoundingClientRect();
  const drops = blocks.map((block) => {
    const { bottom } = block.getBoundingClientRect();
    return { block, height: bottom - top };
  });
  for (const [index, { block, height }] of drops.entries()) {
    block.animate(
      [
        {
          easing: "steps(9, end)",
          opacity: 1,
          transform: `translateY(${-height}px)`,
        },
        { offset: 0.8, transform: "translateY(0.25rem)" },
        { transform: "none" },
      ],
      {
        delay: Math.min(index, MAX_STAGGERED) * ROW_GAP_MS,
        duration: FALL_MS,
        fill: "backwards",
      }
    );
  }
};

const flightOf = (from: DOMRect, to: DOMRect, flight: Flight) => {
  const x = to.left - from.left;
  const y = to.top - from.top;
  const landed = `translate(${x}px, ${y}px) scale(${Math.min(1, to.height / from.height)})`;
  if (flight === "fly") {
    return [{ transform: "none" }, { transform: landed }];
  }
  // Pushed off its shelf, straight down, and only then across.
  return [
    { easing: "steps(2, end)", transform: "none" },
    {
      easing: "steps(7, end)",
      offset: 0.2,
      transform: "translateY(-0.375rem) rotate(-6deg)",
    },
    {
      easing: "steps(3, end)",
      offset: 0.8,
      transform: `translateY(${y}px) rotate(8deg)`,
    },
    { transform: landed },
  ];
};

/** A copy of what was picked travels to its place on the watchlist. */
export const send = (
  root: HTMLElement,
  source: HTMLElement,
  symbol: string,
  flight: Flight
) => {
  if (still()) {
    return;
  }
  // The watchlist can be drawn twice, for small and for large windows, with one of them hidden.
  const target = [
    ...root.querySelectorAll<HTMLElement>(`[data-token="${symbol}"]`),
  ].find((element) => element.getClientRects().length > 0);
  if (!target) {
    return;
  }
  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const ghost = source.cloneNode(true);
  if (!(ghost instanceof HTMLElement)) {
    return;
  }
  ghost.setAttribute("aria-hidden", "true");
  Object.assign(ghost.style, {
    height: `${from.height}px`,
    left: `${from.left}px`,
    margin: "0",
    pointerEvents: "none",
    position: "fixed",
    top: `${from.top}px`,
    transformOrigin: "0 0",
    visibility: "visible",
    width: `${from.width}px`,
    zIndex: "45",
  });
  root.append(ghost);
  const duration = flight === "drop" ? DROP_MS : FLY_MS;
  const animation = ghost.animate(flightOf(from, to, flight), {
    duration,
    easing: pixel() ? "steps(6, end)" : EASE,
  });
  const land = () => {
    ghost.remove();
  };
  animation.addEventListener("finish", land);
  animation.addEventListener("cancel", land);
  // Its place stays empty until the copy arrives.
  target.animate([{ opacity: 0 }, { opacity: 0 }], { duration });
};
