import { useEffect, useState } from "react";
import type { RefObject } from "react";

/*
 * Staged drawing of the stocks: what fills the window comes first, the rest frame by frame, so
 * that the step starts moving at once. Sizes are in rem, which grows with the window on these
 * pages (`data-scale-with-window` in styles.css).
 */

const toRem = (px: number) =>
  px /
  Number(getComputedStyle(document.documentElement).fontSize.replace("px", ""));

/** How wide the window is, in rem. */
export const windowWidth = () => toRem(window.innerWidth);

/**
 * How many sections it takes to fill the window, from the least height each can have, in rem.
 * Rounded up to whole lines of them: one that comes late must not be seen to.
 */
export const fillWindow = (
  heights: readonly number[],
  { above = 0, columns = 1 }: { above?: number; columns?: number }
) => {
  // Never none: there has to be something to move.
  let room = Math.max(1, toRem(window.innerHeight) - above) * columns;
  let count = 0;
  while (room > 0 && count < heights.length) {
    room -= heights[count] ?? 0;
    count += 1;
  }
  return Math.ceil(count / columns) * columns;
};

/**
 * How many sections to draw. Staged, that is what fills the window at first and `batch` more with
 * every frame.
 */
export const useStaged = (
  staged: RefObject<boolean>,
  total: number,
  batch: number,
  first: () => number
) => {
  const [count, setCount] = useState(() => (staged.current ? first() : total));

  useEffect(() => {
    const frame =
      count < total
        ? requestAnimationFrame(() => {
            setCount(count + batch);
          })
        : 0;
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [batch, count, total]);

  return count;
};
