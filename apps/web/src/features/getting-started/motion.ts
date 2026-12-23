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
 * - `data-unfold`: a list whose `data-row` rows come out from under its heading in a new step.
 * - `data-token="symbol"`: a pick's place on the watchlist.
 */

const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const LEAVE_MS = 140;
const MOVE_MS = 420;
const ROW_GAP_MS = 35;
const APPEAR_MS = 260;
const TAKE_OVER_MS = 220;
/** Lets the headings arrive before the rows come out of them. */
const AFTER_HEADINGS_MS = 240;
const FADE_GAP_MS = 14;
const FLY_MS = 360;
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

const isDrawn = ({ height }: DOMRect) => height > 0;

/** Whether something is drawn and in the window: motion that no one sees still costs. */
const isInSight = (rect: DOMRect) =>
  isDrawn(rect) && rect.bottom > 0 && rect.top < window.innerHeight;

const inSight = (elements: Iterable<HTMLElement>) =>
  [...elements].filter((element) => isInSight(element.getBoundingClientRect()));

const APPEAR = [{ opacity: 0 }, { opacity: 1 }];

export type Places = ReadonlyMap<string, DOMRect>;

/** Where everything that can survive a change is, before the change. */
export const placesIn = (root: HTMLElement): Places => {
  const rects = new Map<string, DOMRect>();
  if (still()) {
    return rects;
  }
  for (const element of root.querySelectorAll<HTMLElement>("[data-flip]")) {
    const rect = element.getBoundingClientRect();
    if (isDrawn(rect)) {
      rects.set(element.dataset.flip ?? "", rect);
    }
  }
  return rects;
};

/**
 * Fades out whatever a step change removes, and resolves when it is gone. It stays gone until
 * the animations this returns are cancelled.
 */
export const leave = async (root: HTMLElement): Promise<Animation[]> => {
  if (still()) {
    return [];
  }
  const fades = inSight(root.querySelectorAll<HTMLElement>("[data-leave]")).map(
    (element) =>
      element.animate([{ opacity: 1 }, { opacity: 0 }], {
        ...fading(LEAVE_MS),
        fill: "forwards",
      })
  );
  await Promise.allSettled(fades.map(async (fade) => await fade.finished));
  return fades;
};

/** Rows slide out from under the heading above them, one after the other. */
const slideOut = (rows: readonly HTMLElement[], wait: number) => {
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

/** Rows that were added to a list come out from under the ones before them. */
export const unfold = (rows: readonly HTMLElement[]) => {
  slideOut(inSight(rows), 0);
};

/** The rows of a list that takes part in a step change. */
export const rowsIn = (list: HTMLElement) => [
  ...list.querySelectorAll<HTMLElement>("[data-row]"),
];

/** Carries what survived from where it was to where it is now, and brings in what is new. */
export const settle = (root: HTMLElement, before: Places) => {
  if (still()) {
    return;
  }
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
  const lists = [...root.querySelectorAll<HTMLElement>("[data-unfold]")].map(
    (list) => inSight(rowsIn(list))
  );
  for (const rows of lists) {
    slideOut(rows, AFTER_HEADINGS_MS);
  }
  let born = 0;
  for (const { element, from, grows, isNew, to } of moves) {
    // A survivor that ends out of sight is still seen leaving.
    if (
      !from ||
      !isDrawn(to) ||
      !(isInSight(to) || (!isNew && isInSight(from)))
    ) {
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

/**
 * What has come takes over from what stood in for it, in the same place. Null when that was not
 * seen yet, or nothing is to move: then it just goes. Otherwise the fade to wait for.
 */
export const takeOver = (waiting: HTMLElement, come: HTMLElement) => {
  const shown = Number(getComputedStyle(waiting).opacity);
  if (still() || shown === 0) {
    return null;
  }
  come.animate(APPEAR, fading(TAKE_OVER_MS));
  return waiting.animate([{ opacity: shown }, { opacity: 0 }], {
    ...fading(TAKE_OVER_MS),
    fill: "forwards",
  });
};

/** Brings back what an earlier step change removed. */
export const comeBack = (root: HTMLElement) => {
  if (still()) {
    return;
  }
  const back = inSight(root.querySelectorAll<HTMLElement>("[data-leave]"));
  for (const [index, element] of back.entries()) {
    element.animate(APPEAR, fading(APPEAR_MS, index * FADE_GAP_MS));
  }
};

/** A copy of what was picked travels to its place on the watchlist. */
export const send = (
  root: HTMLElement,
  source: HTMLElement,
  symbol: string
) => {
  // Only the classic skin draws a watchlist, and only on a large window.
  const target = [
    ...root.querySelectorAll<HTMLElement>(`[data-token="${symbol}"]`),
  ].find((element) => element.getClientRects().length > 0);
  if (!target) {
    return;
  }
  // Its place is the first: a list that was scrolled down would not show it.
  target.scrollIntoView({ behavior: "instant", block: "nearest" });
  if (still()) {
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
  const x = to.left - from.left;
  const y = to.top - from.top;
  const animation = ghost.animate(
    [
      { transform: "none" },
      {
        transform: `translate(${x}px, ${y}px) scale(${Math.min(1, to.height / from.height)})`,
      },
    ],
    { duration: FLY_MS, easing: EASE }
  );
  const land = () => {
    ghost.remove();
  };
  animation.addEventListener("finish", land);
  animation.addEventListener("cancel", land);
  // Its place stays empty until the copy arrives.
  target.animate([{ opacity: 0 }, { opacity: 0 }], { duration: FLY_MS });
};
