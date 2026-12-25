import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import type { RefObject } from "react";

import { offerHint } from "./hint";
import { createSwipeList } from "./list";
import type { SwipeList } from "./list";
import { getRemoved, removeStock, takeBack } from "./removed";

const NONE: ReadonlySet<string> = new Set();
/** By then the page knows by itself which rows are near the window. */
const RETURNED_MS = 1000;

/** Lets the rows of a list be swiped off the watchlist, and brings them back. */
export const useSwipeToRemove = ({
  areaRef,
  headingRef,
  listRef,
  stocks,
}: {
  /** Around the list, and what it is placed in. */
  areaRef: RefObject<HTMLElement | null>;
  headingRef: RefObject<HTMLElement | null>;
  listRef: RefObject<HTMLElement | null>;
  stocks: readonly { name: string; symbol: string }[];
}) => {
  const swipeRef = useRef<SwipeList>(null);
  const [returned, setReturned] = useState(NONE);

  const onRemove = useEffectEvent((symbol: string) => {
    const name = stocks.find((stock) => stock.symbol === symbol)?.name.trim();
    // It may not have loaded yet.
    removeStock({
      name: name === undefined || name === "" ? symbol : name,
      symbol,
    });
  });
  const onEmptied = useEffectEvent(() => {
    headingRef.current?.focus({ preventScroll: true });
  });

  useEffect(() => {
    const area = areaRef.current;
    const list = listRef.current;
    const swipe =
      area &&
      list &&
      createSwipeList({
        area,
        list,
        onEmptied: () => {
          onEmptied();
        },
        onRemove: (symbol) => {
          onRemove(symbol);
        },
      });
    swipeRef.current = swipe;
    const stopHint = swipe && offerHint(swipe);
    return () => {
      stopHint?.();
      swipe?.destroy();
      swipeRef.current = null;
    };
  }, [areaRef, listRef]);

  useEffect(() => {
    const timer =
      returned === NONE
        ? undefined
        : window.setTimeout(() => {
            setReturned(NONE);
          }, RETURNED_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [returned]);

  const onUndo = useCallback(() => {
    const symbols = getRemoved().map(({ symbol }) => symbol);
    swipeRef.current?.restore(symbols, () => {
      // Drawn at once: whether they are near the window is only known a moment later.
      setReturned(new Set(symbols));
      takeBack();
    });
  }, []);

  return { onUndo, returned };
};
