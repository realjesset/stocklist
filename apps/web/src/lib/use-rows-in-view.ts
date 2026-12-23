import { useCallback, useEffect, useRef, useState } from "react";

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

const without = (before: readonly string[], key: string | undefined) =>
  key !== undefined && before.includes(key)
    ? before.filter((held) => held !== key)
    : before;

const watch = (
  rootMargin: string,
  onChange: (change: (before: readonly string[]) => readonly string[]) => void
) =>
  new IntersectionObserver(
    (entries) => {
      onChange((before) => update(before, entries));
    },
    { rootMargin }
  );

const NONE: readonly string[] = [];

/**
 * Which rows of a long list are in the window, and which are in it or near it. A row takes part
 * with `ref={observe}` and its key in `data-row`. `first` are taken to be near until the browser
 * has looked. Of the window, `covered` pixels at the top hide what is under them.
 */
export const useRowsInView = (first: readonly string[], covered: number) => {
  const [near, setNear] = useState(first);
  const [visible, setVisible] = useState(NONE);
  // The rows on the page. They are there before the observers are.
  const rowsRef = useRef<Set<HTMLElement>>(undefined);
  const observersRef = useRef<readonly IntersectionObserver[]>([]);

  useEffect(() => {
    const observers = [
      watch(NEAR, setNear),
      watch(`-${covered}px 0px 0px`, setVisible),
    ];
    observersRef.current = observers;
    for (const observer of observers) {
      for (const row of rowsRef.current ?? []) {
        observer.observe(row);
      }
    }
    return () => {
      observersRef.current = [];
      for (const observer of observers) {
        observer.disconnect();
      }
    };
  }, [covered]);

  const observe = useCallback((row: HTMLElement | null) => {
    if (row) {
      rowsRef.current ??= new Set();
      rowsRef.current.add(row);
      for (const observer of observersRef.current) {
        observer.observe(row);
      }
    }
    return () => {
      if (row) {
        rowsRef.current?.delete(row);
        for (const observer of observersRef.current) {
          observer.unobserve(row);
        }
        // Nothing is heard of a row that is no longer observed.
        const key = row.dataset.row;
        setNear((before) => without(before, key));
        setVisible((before) => without(before, key));
      }
    };
  }, []);

  return { near, observe, visible };
};
