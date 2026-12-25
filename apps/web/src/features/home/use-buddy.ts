import { useEffect, useRef } from "react";

import { markUnable } from "@/features/getting-started/orbit/drawable";
import { useMediaQuery } from "@/lib/use-media-query";

import type { Buddy } from "./buddy";

/** Not a static import: three is large, and the words do not wait for it. */
const loadBuddy = async () => await import("./buddy");

/**
 * Keeps the robot in the element that `hostRef` is on, which has nothing else in it. The page is
 * whole without it until its code is there.
 */
export const useBuddy = (able: boolean) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const buddyRef = useRef<Buddy>(null);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");

  useEffect(() => {
    let left = false;
    const start = async () => {
      try {
        const { createBuddy } = await loadBuddy();
        if (!left && hostRef.current) {
          buddyRef.current = createBuddy({
            host: hostRef.current,
            onFailed: markUnable,
            still,
          });
        }
      } catch {
        // Its code could not be fetched, or there is no WebGL: the page does without. Whether
        // the carousel can be drawn is found out there.
      }
    };
    if (able) {
      void start();
    }
    return () => {
      left = true;
      buddyRef.current?.dispose();
      buddyRef.current = null;
    };
  }, [able, still]);

  return { buddyRef, hostRef };
};
