import { useCallback, useLayoutEffect, useRef } from "react";

import { isCalm } from "@/lib/motion";

const DOWN = { duration: 200, easing: "cubic-bezier(0.4, 0, 1, 1)" };
/** As the drawer itself comes up (drawer.css). */
const UP = { duration: 400, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
const BELOW = "translateY(100%)";

interface Swap {
  /** Takes the sheet down, and keeps it there. */
  animation: Animation;
  /** Set once it is out of sight: the stock that is still on it, until the other one is. */
  down?: { with: string | undefined };
  /** The stock to come up with. */
  to: string;
}

/**
 * Puts another stock in the drawer as if it were another drawer: the sheet goes down with the old
 * one and comes up with the new. The new one is drawn while the sheet is out of sight, so what
 * that takes is not seen.
 */
export const useSheetSwap = ({
  isOpen,
  onSymbol,
  shown,
}: {
  isOpen: boolean;
  onSymbol: (symbol: string) => void;
  /** The stock on the sheet. */
  shown: string | undefined;
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  /** There is one from when the sheet goes down until it comes up again. */
  const swapRef = useRef<Swap>(null);
  const nowRef = useRef({ isOpen, onSymbol, shown });
  useLayoutEffect(() => {
    nowRef.current = { isOpen, onSymbol, shown };
  });

  const comeUp = useCallback(() => {
    sheetRef.current?.animate({ transform: [BELOW, "none"] }, UP);
    swapRef.current?.animation.cancel();
    swapRef.current = null;
  }, []);

  // Whichever stock it is by now: a sheet that is down has nothing else to come up for.
  useLayoutEffect(() => {
    const down = swapRef.current?.down;
    if (down && down.with !== shown) {
      comeUp();
    }
  }, [comeUp, shown]);

  // Closed on its way down and opened again, it is in its place. Gone for good, it waits no more.
  useLayoutEffect(() => {
    if (isOpen) {
      swapRef.current?.animation.cancel();
      swapRef.current = null;
    }
  }, [isOpen]);
  useLayoutEffect(
    () => () => {
      swapRef.current = null;
    },
    []
  );

  const swapTo = useCallback(
    (to: string) => {
      const now = nowRef.current;
      const sheet = sheetRef.current;
      if (!now.isOpen || !sheet) {
        return;
      }
      if (swapRef.current) {
        // Another one was pressed on the way down. Once it is down, the first is about to come up.
        if (!swapRef.current.down) {
          swapRef.current.to = to;
        }
        return;
      }
      if (to === now.shown) {
        return;
      }
      if (isCalm()) {
        now.onSymbol(to);
        return;
      }
      const animation = sheet.animate(
        { transform: BELOW },
        { ...DOWN, fill: "forwards" }
      );
      const swap: Swap = { animation, to };
      swapRef.current = swap;
      animation.addEventListener("finish", () => {
        const {
          isOpen: isStillOpen,
          onSymbol: show,
          shown: old,
        } = nowRef.current;
        if (swapRef.current !== swap || !isStillOpen) {
          return;
        }
        swap.down = { with: old };
        if (swap.to === old) {
          comeUp();
        } else {
          show(swap.to);
        }
      });
    },
    [comeUp]
  );

  return { sheetRef, swapTo };
};
