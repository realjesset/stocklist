import { useEffect, useRef } from "react";

import { createMonitor, watchMotion } from "./monitor";
import type { Monitor } from "./monitor";
import { getTier, isForced, stepDown, subscribeTier } from "./quality";

/**
 * For a page that moves without a frame loop of its own: steps the tier down when the device
 * does not keep up with what moves on it. Returns what to call when something starts to move,
 * which is then watched for `ms`, and for as long as `isHeld` says that something is held.
 */
export const useMotionWatch = ({
  isHeld,
  ms,
  settleMs,
}: {
  isHeld: () => boolean;
  ms: number;
  settleMs: number;
}) => {
  const monitorRef = useRef<Monitor>(null);
  const stopMotionRef = useRef<() => void>(null);
  const reducedRef = useRef<MediaQueryList>(null);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    // Nothing is watched where there is nothing to find out: on the lowest tier, or a held one.
    if (getTier() !== "low" && !isForced()) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      reducedRef.current = reduced;
      const monitor = createMonitor(stepDown, performance.now());
      monitorRef.current = monitor;
      let width = window.innerWidth;
      const stopMotion = () => {
        stopMotionRef.current?.();
        stopMotionRef.current = null;
      };
      const hold = () => {
        monitor.hold();
      };
      const onReduced = () => {
        if (reduced.matches) {
          stopMotion();
        }
      };
      const unsubscribe = subscribeTier(() => {
        if (getTier() === "low") {
          stopMotion();
          monitorRef.current = null;
        } else {
          monitor.hold();
        }
      });
      const controller = new AbortController();
      document.addEventListener("visibilitychange", hold, {
        signal: controller.signal,
      });
      window.addEventListener(
        "resize",
        () => {
          // A phone's address bar comes and goes with every scroll, and changes the height alone.
          if (window.innerWidth !== width) {
            width = window.innerWidth;
            hold();
          }
        },
        { signal: controller.signal }
      );
      reduced.addEventListener("change", onReduced, {
        signal: controller.signal,
      });
      cleanup = () => {
        unsubscribe();
        controller.abort();
        stopMotion();
        monitorRef.current = null;
        reducedRef.current = null;
      };
    }
    return cleanup;
  }, []);

  return () => {
    if (
      !monitorRef.current ||
      reducedRef.current?.matches === true ||
      getTier() === "low"
    ) {
      return;
    }
    stopMotionRef.current?.();
    stopMotionRef.current = watchMotion(monitorRef.current, {
      isHeld,
      ms,
      settleMs,
    });
  };
};
