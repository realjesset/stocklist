import {
  startTransition,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";

/** The strip has come to rest when no finger is on it and it has not scrolled for this long. */
const REST_MS = 90;

/** The page that is mostly in sight. */
const pageOf = ({ clientWidth, scrollLeft }: HTMLElement) =>
  clientWidth === 0 ? undefined : Math.round(scrollLeft / clientWidth);

/** For the keyboard and screen readers, which cannot swipe. It is seen while it has the focus. */
const Turn = ({
  children,
  onSymbol,
  to,
}: {
  children: string;
  onSymbol: (symbol: string) => void;
  to: string | undefined;
}) =>
  to !== undefined && (
    <button
      type="button"
      onClick={() => {
        onSymbol(to);
      }}
      className="sr-only rounded-full bg-foreground text-sm font-medium text-background outline-hidden focus-visible:not-sr-only focus-visible:absolute focus-visible:top-3 focus-visible:left-1/2 focus-visible:z-10 focus-visible:-translate-x-1/2 focus-visible:px-4 focus-visible:py-2 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {`${children}: ${to}`}
    </button>
  );

/**
 * Stocks side by side, one to a page: a swipe to the left goes to the next, and one to the right
 * back. The browser scrolls and snaps, so it is as smooth as any scrolling. Every stock has its
 * place in the strip, and only the current one and its neighbours are drawn.
 */
export const StockPages = ({
  children,
  isOpen,
  onSymbol,
  order,
  symbol,
}: {
  children: (symbol: string, isCurrent: boolean) => ReactNode;
  /** While they go away, a swipe that has not come to rest leads nowhere. */
  isOpen: boolean;
  /** The strip rests on another stock. */
  onSymbol: (symbol: string) => void;
  order: readonly string[];
  /** The current one, which has to be in the order. */
  symbol: string;
}) => {
  const stripRef = useRef<HTMLDivElement>(null);
  const at = order.indexOf(symbol);
  // The one that is mostly in sight. Until the drawer is on its way up, only the current one is
  // drawn.
  const [passing, setPassing] = useState<number>();

  // What counts once it has come to rest is how things are by then.
  const nowRef = useRef({ isOpen, onSymbol, order, symbol });
  useLayoutEffect(() => {
    nowRef.current = { isOpen, onSymbol, order, symbol };
  });
  const isTouchedRef = useRef(false);
  const timerRef = useRef<number>(undefined);
  const waitForRest = () => {
    window.clearTimeout(timerRef.current);
    // A finger that is still on it can go either way, however long it does not move.
    if (isTouchedRef.current) {
      return;
    }
    timerRef.current = window.setTimeout(() => {
      const now = nowRef.current;
      const page = stripRef.current ? pageOf(stripRef.current) : undefined;
      const next = page === undefined ? undefined : now.order[page];
      if (now.isOpen && next !== undefined && next !== now.symbol) {
        now.onSymbol(next);
      }
    }, REST_MS);
  };
  useEffect(
    () => () => {
      window.clearTimeout(timerRef.current);
    },
    []
  );

  // Before it is painted, so that it opens on the right page. After a swipe it is there already.
  const atRef = useRef(at);
  useLayoutEffect(() => {
    atRef.current = at;
    const strip = stripRef.current;
    if (strip && pageOf(strip) !== at) {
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
    let width = strip?.clientWidth;
    const observer = new ResizeObserver(() => {
      if (strip && strip.clientWidth !== width) {
        width = strip.clientWidth;
        strip.scrollLeft = atRef.current * width;
      }
    });
    if (strip) {
      observer.observe(strip);
    }
    return () => {
      observer.disconnect();
    };
  }, []);

  const onTouchStart = ({ target }: { target: EventTarget }) => {
    isTouchedRef.current = true;
    window.clearTimeout(timerRef.current);
    // On what was touched itself: when news comes in its place, the strip hears no more of it.
    const controller = new AbortController();
    const onLetGo = (event: Event) => {
      if (event instanceof TouchEvent && event.touches.length > 0) {
        return;
      }
      controller.abort();
      isTouchedRef.current = false;
      waitForRest();
    };
    const { signal } = controller;
    target.addEventListener("touchend", onLetGo, { signal });
    target.addEventListener("touchcancel", onLetGo, { signal });
  };

  return (
    <>
      <Turn to={order[at - 1]} onSymbol={onSymbol}>
        Previous stock
      </Turn>
      <Turn to={order[at + 1]} onSymbol={onSymbol}>
        Next stock
      </Turn>
      <div
        ref={stripRef}
        // Browsers put what scrolls in the order of the Tab key, and there is nothing to do here.
        tabIndex={-1}
        onScroll={({ currentTarget }) => {
          const page = pageOf(currentTarget);
          startTransition(() => {
            setPassing(page);
          });
          waitForRest();
        }}
        onTouchStart={onTouchStart}
        className="flex min-h-0 flex-1 touch-pan-x snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overflow-y-hidden overscroll-x-contain outline-hidden [&::-webkit-scrollbar]:hidden"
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
    </>
  );
};
