import { getRowsLook } from "./look";

/* Rows that go to a new place in the list, because one of them has left or come back. */

/** Rows after this many set off together: nobody waits for the last. */
const MOST_LAGS = 5;
const MOVING = "row-place";

type Places = ReadonlyMap<Element, DOMRect>;

/** Where they are seen now, those that are still moving included. */
export const placesOf = (list: Element): Places =>
  new Map(
    [...list.children].map((row) => [row, row.getBoundingClientRect()] as const)
  );

const isSeen = ({ bottom, top }: DOMRect) =>
  bottom > 0 && top < window.innerHeight;

/** Moves them from where they were to where they are: one layout, and transforms from there. */
export const moveFrom = (before: Places) => {
  const { easing, lag, ms } = getRowsLook();
  const rows = [...before].filter(([row]) => row.isConnected);
  for (const [row] of rows) {
    for (const animation of row.getAnimations()) {
      if (animation.id === MOVING) {
        animation.cancel();
      }
    }
  }
  const moves = rows
    .map(([row, was]) => ({ is: row.getBoundingClientRect(), row, was }))
    .filter(
      ({ is, was }) =>
        (Math.abs(was.left - is.left) >= 0.5 ||
          Math.abs(was.top - is.top) >= 0.5) &&
        (isSeen(is) || isSeen(was))
    );
  for (const [index, { is, row, was }] of moves.entries()) {
    row.animate(
      [
        {
          transform: `translate(${was.left - is.left}px, ${was.top - is.top}px)`,
        },
        { transform: "none" },
      ],
      {
        delay: Math.min(index, MOST_LAGS) * lag,
        duration: ms,
        easing,
        fill: "backwards",
        id: MOVING,
      }
    );
  }
};
