import {
  startTransition,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";

/** The strip has come to rest when it has not scrolled for this long. */
const REST_MS = 90;

/**
 * Stocks side by side, one to a page: a swipe to the left goes to the next, and one to the right
 * back. The browser scrolls and snaps, so it is as smooth as any scrolling. Every stock has its
 * place in the strip, and only the open one and its neighbours are drawn.
 */
export const StockPages = ({
  children,
  onSymbol,
  order,
  symbol,
}: {
  children: (symbol: string, isOpen: boolean) => ReactNode;
  /** The strip rests on another stock. */
  onSymbol: (symbol: string) => void;
  order: readonly string[];
  /** The open one, which has to be in the order. */
  symbol: string;
}) => {
  const stripRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number>(undefined);
  const at = order.indexOf(symbol);
  // The one that is mostly in sight. Until the drawer is on its way up, only the open one is drawn.
  const [passing, setPassing] = useState<number>();

  // Before it is painted, so that it opens on the right page. After a swipe it is there already.
  useLayoutEffect(() => {
    const strip = stripRef.current;
    if (strip && Math.round(strip.scrollLeft / strip.clientWidth) !== at) {
      strip.scrollLeft = at * strip.clientWidth;
    }
  }, [at]);

  useEffect(() => {
    startTransition(() => {
      setPassing(at);
    });
  }, [at]);

  // Turned on its side, every page is wider, and the strip has to go along.
  useEffect(() => {
    const strip = stripRef.current;
    const observer = new ResizeObserver(() => {
      if (strip) {
        strip.scrollLeft = at * strip.clientWidth;
      }
    });
    if (strip) {
      observer.observe(strip);
    }
    return () => {
      observer.disconnect();
    };
  }, [at]);

  useEffect(
    () => () => {
      window.clearTimeout(timerRef.current);
    },
    []
  );

  return (
    <div
      ref={stripRef}
      onScroll={({ currentTarget: { clientWidth, scrollLeft } }) => {
        const index = Math.round(scrollLeft / clientWidth);
        startTransition(() => {
          setPassing(index);
        });
        window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          const next = order[index];
          if (next !== undefined && next !== symbol) {
            onSymbol(next);
          }
        }, REST_MS);
      }}
      className="flex min-h-0 flex-1 touch-pan-x snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overflow-y-hidden overscroll-x-contain"
    >
      {order.map((each, index) => (
        <div
          key={each}
          inert={each !== symbol}
          className="flex min-h-0 w-full shrink-0 snap-start snap-always flex-col"
        >
          {(each === symbol ||
            (passing !== undefined && Math.abs(index - passing) <= 1)) &&
            children(each, each === symbol)}
        </div>
      ))}
    </div>
  );
};
