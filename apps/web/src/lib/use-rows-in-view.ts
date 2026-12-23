import { useCallback, useMemo, useState } from "react";

/** How far outside the window a row counts as near: about ten rows. */
const NEAR = "600px 0px";

/** The same array until a row comes in or goes out. */
const update = (
  before: readonly string[],
  entries: readonly IntersectionObserverEntry[]
) => {
  const next = new Set(before);
  for (const { isIntersecting, target } of entries) {
    const key = target instanceof HTMLElement ? target.dataset.row : undefined;
    if (key !== undefined) {
      if (isIntersecting) {
        next.add(key);
      } else {
        next.delete(key);
      }
    }
  }
  return next.size === before.length && before.every((key) => next.has(key))
    ? before
    : [...next];
};

const useObserver = (rootMargin: string, first: readonly string[]) => {
  const [keys, setKeys] = useState(first);
  const observer = useMemo(
    () =>
      new IntersectionObserver(
        (entries) => {
          setKeys((before) => update(before, entries));
        },
        { rootMargin }
      ),
    [rootMargin]
  );
  return [keys, observer] as const;
};

const NONE: readonly string[] = [];

/**
 * Which rows of a long list are in the window, and which are in it or near it. A row takes part
 * with `ref={observe}` and its key in `data-row`. `first` are taken to be near until the browser
 * has looked.
 */
export const useRowsInView = (first: readonly string[]) => {
  const [visible, visibleObserver] = useObserver("0px", NONE);
  const [near, nearObserver] = useObserver(NEAR, first);

  const observe = useCallback(
    (row: HTMLElement | null) => {
      if (row) {
        visibleObserver.observe(row);
        nearObserver.observe(row);
      }
      return () => {
        if (row) {
          visibleObserver.unobserve(row);
          nearObserver.unobserve(row);
        }
      };
    },
    [nearObserver, visibleObserver]
  );

  return { near, observe, visible };
};
