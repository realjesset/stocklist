/*
 * The flow's motion, all of it transform and opacity through the Web Animations API, so that
 * nothing is left on an element afterwards and the next tap never waits. The pixel skin moves
 * in hard steps. With reduced motion asked for, none of it runs.
 */

const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const LEAVE_MS = 140;
const MOVE_MS = 380;
const BAR_MS = 320;
const ROW_GAP_MS = 50;
const BODY_LAG_MS = 120;
const BODY_MS = 200;
const FADE_GAP_MS = 14;
const FLIGHT_MS = 360;

const still = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const pixel = () => document.documentElement.dataset.skin === "dither";

const moving = (
  duration: number,
  delay = 0,
  steps = 4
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

/**
 * The transform that puts something drawn at `to` where, and at the size, it was at `from`.
 * The bar of a stock that did not move has no height, and keeps its scale.
 */
const shift = (from: DOMRect, to: DOMRect) =>
  `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width || 1}, ${from.height / to.height || 1})`;

const APPEAR = [{ opacity: 0 }, { opacity: 1 }];

/** Where everything that survives a step change is, before the change. */
export const snapshot = (root: HTMLElement) => {
  const rects = new Map<string, DOMRect>();
  if (still()) {
    return rects;
  }
  for (const element of root.querySelectorAll<HTMLElement>("[data-flip]")) {
    rects.set(element.dataset.flip ?? "", element.getBoundingClientRect());
  }
  return rects;
};

/** Fades out whatever the step change removes, and resolves when it is gone. */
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
export const settle = (
  root: HTMLElement,
  before: ReadonlyMap<string, DOMRect>
) => {
  // Read every place before anything moves.
  const moves = [...root.querySelectorAll<HTMLElement>("[data-flip]")].map(
    (element) => ({
      element,
      from: before.get(element.dataset.flip ?? ""),
      to: element.getBoundingClientRect(),
    })
  );
  for (const { element, from, to } of moves) {
    if (from) {
      // Only the bars change size between the steps; a name keeps its own.
      const start =
        element.dataset.flip?.startsWith("strip") === true
          ? shift(from, to)
          : shift(from, new DOMRect(to.x, to.y, from.width, from.height));
      element.animate(
        [
          { transform: start, transformOrigin: "0 0" },
          { transform: "none", transformOrigin: "0 0" },
        ],
        moving(MOVE_MS, 0, 5)
      );
    }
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
    element.animate(APPEAR, fading(BODY_MS, index * FADE_GAP_MS));
  }
};

/**
 * Deals stock rows out of their category's bars: each row's bar starts on its own bar in the
 * heading and drops to the row, and the rest of the row appears as it lands.
 */
export const deal = (
  section: HTMLElement,
  rows: readonly HTMLElement[],
  wait: number
) => {
  if (still()) {
    return;
  }
  const moves = rows.map((row) => {
    const bar = row.querySelector<HTMLElement>("[data-bar-to]");
    const origin = section.querySelector(
      `[data-bar-from="${bar?.dataset.barTo}"]`
    );
    return {
      bar,
      from: origin?.getBoundingClientRect(),
      rest: row.querySelectorAll("[data-fade]"),
      to: bar?.getBoundingClientRect(),
    };
  });
  for (const [index, { bar, from, rest, to }] of moves.entries()) {
    const delay = wait + index * ROW_GAP_MS;
    if (bar && from && to) {
      // Unseen until its turn: the bar it copies is still on its way to the heading.
      const start = shift(from, to);
      bar.animate(
        [
          { opacity: 0, transform: start },
          { offset: 0.01, opacity: 1, transform: start },
          { opacity: 1, transform: "none" },
        ],
        moving(BAR_MS, delay)
      );
    }
    for (const part of rest) {
      part.animate(APPEAR, fading(BODY_MS, delay + BODY_LAG_MS));
    }
  }
};

/** A picked stock's symbol flies from its row to its place on the watchlist. */
export const fly = (root: HTMLElement, source: HTMLElement, symbol: string) => {
  if (still()) {
    return;
  }
  // The watchlist is drawn twice, for small and for large windows, and one of them is hidden.
  const target = [
    ...root.querySelectorAll<HTMLElement>(`[data-token="${symbol}"]`),
  ].find((element) => element.getClientRects().length > 0);
  if (!target) {
    return;
  }
  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const ghost = document.createElement("span");
  ghost.className = source.className;
  ghost.textContent = symbol;
  ghost.setAttribute("aria-hidden", "true");
  Object.assign(ghost.style, {
    left: `${from.left}px`,
    margin: "0",
    pointerEvents: "none",
    position: "fixed",
    top: `${from.top}px`,
    transformOrigin: "0 0",
    zIndex: "45",
  });
  root.append(ghost);
  const flight = ghost.animate(
    [
      { transform: "none" },
      {
        transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.height / from.height})`,
      },
    ],
    { duration: FLIGHT_MS, easing: pixel() ? "steps(5, end)" : EASE }
  );
  const land = () => {
    ghost.remove();
  };
  flight.addEventListener("finish", land);
  flight.addEventListener("cancel", land);
  // Its place stays empty until the symbol arrives.
  target.animate([{ opacity: 0 }, { opacity: 0 }], { duration: FLIGHT_MS });
};
