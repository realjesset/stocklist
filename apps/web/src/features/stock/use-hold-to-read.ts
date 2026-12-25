import { useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { buzz } from "@/lib/motion";

/** A finger that rests for this long reads the chart. */
const HOLD_MS = 220;
/** Moved further than this before that, it scrolls or turns the page. */
const SLOP = 8;

/**
 * Reads the chart under a pointer. A mouse or a pen reads by being there. A finger also scrolls
 * and turns pages, so it has to rest on the chart first. From there it reads, until it lets go.
 */
export const useHoldToRead = (
  areaRef: RefObject<HTMLElement | null>,
  /** Where it is across the window, or null when it is gone. */
  onPoint: (x: number | null) => void
) => {
  // It changes when a trade adds a point, and a finger that is down has to stay on the chart.
  const onPointRef = useRef(onPoint);
  useLayoutEffect(() => {
    onPointRef.current = onPoint;
  }, [onPoint]);

  useEffect(() => {
    const area = areaRef.current;
    const controller = new AbortController();
    const { signal } = controller;
    let isReading = false;
    let timer: number | undefined;
    /** Where a finger came down, until it moves away from there. */
    let start: { x: number; y: number } | undefined;

    area?.addEventListener(
      "pointerdown",
      ({ clientX, clientY, isPrimary, pointerType }) => {
        if (pointerType !== "touch" || !isPrimary) {
          return;
        }
        start = { x: clientX, y: clientY };
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          isReading = true;
          buzz(8);
          onPointRef.current(clientX);
        }, HOLD_MS);
      },
      { signal }
    );
    area?.addEventListener(
      "pointermove",
      ({ clientX, clientY, isPrimary, pointerType }) => {
        if (!isPrimary) {
          return;
        }
        if (pointerType !== "touch" || isReading) {
          onPointRef.current(clientX);
        } else if (
          start &&
          Math.hypot(clientX - start.x, clientY - start.y) > SLOP
        ) {
          window.clearTimeout(timer);
          start = undefined;
        }
      },
      { signal }
    );
    const onGone = ({ isPrimary }: PointerEvent) => {
      if (isPrimary) {
        window.clearTimeout(timer);
        isReading = false;
        start = undefined;
        onPointRef.current(null);
      }
    };
    area?.addEventListener("pointerup", onGone, { signal });
    area?.addEventListener("pointercancel", onGone, { signal });
    area?.addEventListener("pointerleave", onGone, { signal });
    // Resting there is not for a menu.
    area?.addEventListener(
      "contextmenu",
      (event) => {
        if (start) {
          event.preventDefault();
        }
      },
      { signal }
    );
    // While it reads, the finger moves nothing else. The drawer listens on the document, and this
    // has to come before that. It is there all the time: Safari does not let a listener that is
    // added during a touch keep that touch from scrolling.
    window.addEventListener(
      "touchmove",
      (event) => {
        if (isReading && event.cancelable) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      { capture: true, passive: false, signal }
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [areaRef]);
};
