import { useEffect, useRef } from "react";

import { markUnable } from "@/features/getting-started/orbit/drawable";
import { useMediaQuery } from "@/lib/use-media-query";

import type { Buddy } from "./buddy";

/** Not a static import: three is large, and the words do not wait for it. */
const loadBuddy = async () => await import("./buddy");

/** Keeps the robot on its canvas. The page is whole without it until its code is there. */
export const useBuddy = (able: boolean) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buddyRef = useRef<Buddy>(null);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");

  useEffect(() => {
    let left = false;
    const start = async () => {
      try {
        const { createBuddy } = await loadBuddy();
        if (!left && canvasRef.current) {
          buddyRef.current = createBuddy({
            canvas: canvasRef.current,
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

  return { buddyRef, canvasRef };
};
