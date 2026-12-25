import "./drawer.css";
import { Drawer } from "@base-ui/react/drawer";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "@tanstack/react-router";
import { cn } from "cn";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";

import { StockNews } from "@/features/news/stock-news";
import { BLANK } from "@/lib/stocks/figures";
import { useEver } from "@/lib/use-ever";
import { useMediaQuery } from "@/lib/use-media-query";
import { getWatchlist, inOrder, useWatchlist } from "@/lib/watchlist/store";

import { ShareButton, WatchButton } from "./actions";
import { ChartChoice, RangeChoice } from "./controls";
import { StockChart, StockName, StockPrice, UnknownStock } from "./detail";
import { Facts } from "./facts";
import { useFigures } from "./figures";
import { StockPages } from "./pages";
import { Incomplete } from "./parts";
import { useStock } from "./stocks";
import type { Holding } from "./stocks";
import { Ticker } from "./ticker";
import { useSheetSwap } from "./use-sheet-swap";
import { useOpenStock, useView } from "./use-view";
import { OPEN_STOCK_ID } from "./view";
import type { View } from "./view";

const Body = ({
  holding,
  isCurrent,
  onView,
  view,
}: {
  holding: Holding;
  isCurrent: boolean;
  onView: (change: Partial<View>) => void;
  view: View;
}) => {
  const { range, symbol } = holding;
  const figures = useFigures(holding);
  const wasCurrent = useEver(isCurrent);

  return (
    <>
      <StockPrice figures={figures} range={range} />
      <div
        className={cn(
          "transition-opacity duration-200 motion-reduce:transition-none",
          // It still shows the range from before, and that takes longer than a moment.
          range !== view.range && "opacity-50 delay-300"
        )}
      >
        <StockChart
          figures={figures}
          kind={view.chart}
          range={range}
          room="narrow"
          className="h-[clamp(14rem,38svh,20rem)]"
        />
      </div>
      <div className="mt-3 flex gap-2">
        <RangeChoice
          value={view.range}
          onChange={(next) => {
            onView({ range: next });
          }}
          className="flex-1"
        />
        <ChartChoice
          value={view.chart}
          onChange={(next) => {
            onView({ chart: next });
          }}
          className="w-21 shrink-0"
        />
      </div>
      <Facts figures={figures} range={range} className="mt-4" />
      <StockNews symbol={symbol} waits={!wasCurrent} className="mt-7" />
    </>
  );
};

/** On a phone on its side, whatever stays in view would take the place of the chart. */
const TALL = "(min-height: 30rem)";

/** A stock in the drawer: the current one, or a neighbour that a swipe leads to. */
const Content = memo(
  ({
    headingRef,
    isCurrent,
    symbol,
  }: {
    headingRef: RefObject<HTMLHeadingElement | null>;
    isCurrent: boolean;
    symbol: string;
  }) => {
    const { onView, view } = useView();
    const { incomplete, onRetry, stock } = useStock(
      symbol,
      view.range,
      isCurrent
    );
    // Where the button is stays as it was on the way in: it does not move from under a finger.
    const wasOn = useMemo(
      () => getWatchlist().symbols.includes(symbol),
      [symbol]
    );
    const isKnown = stock?.isKnown;
    const isTall = useMediaQuery(TALL);
    const isPinned = isTall && !wasOn && isKnown !== false;

    return (
      <>
        <header className="flex items-center gap-2 px-5 pb-3">
          <StockName
            headingRef={isCurrent ? headingRef : undefined}
            id={isCurrent ? OPEN_STOCK_ID : undefined}
            name={stock?.name ?? BLANK}
            symbol={symbol}
            className="flex-1"
          />
          {isKnown !== false && <ShareButton symbol={symbol} />}
          <Drawer.Close
            aria-label="Close"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-muted outline-hidden transition-colors duration-150 hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
          >
            <HugeiconsIcon
              icon={Cancel01Icon}
              strokeWidth={2}
              className="size-5"
            />
          </Drawer.Close>
        </header>
        <Drawer.Content className="min-h-0 flex-1 touch-auto overflow-y-auto overscroll-y-contain px-5 pt-1 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {incomplete && <Incomplete onRetry={onRetry} />}
          {stock && isKnown !== false && (
            <Body
              holding={stock}
              isCurrent={isCurrent}
              onView={onView}
              view={view}
            />
          )}
          {isKnown === false && <UnknownStock symbol={symbol} />}
          {!isPinned && (
            <WatchButton
              isKnown={isKnown}
              symbol={symbol}
              className="mt-6 w-full"
            />
          )}
        </Drawer.Content>
        {isPinned && (
          <footer className="border-t px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <WatchButton
              isKnown={isKnown}
              symbol={symbol}
              className="h-12.5 w-full text-lg"
            />
          </footer>
        )}
      </>
    );
  }
);
Content.displayName = "Content";

const NO_PAGES: readonly string[] = [];

/** The watchlist, when the stock is on it. Any other is by itself. */
const pagesAround = (stock: string) => {
  const { symbols } = getWatchlist();
  return symbols.includes(stock) ? inOrder(symbols) : [stock];
};

/** The stock in the drawer, and those one can swipe to from there. */
const usePages = (stock: string | undefined) => {
  // While it goes down, it still shows the stock that the address no longer has.
  const [shown, setShown] = useState(stock);
  if (stock !== undefined && stock !== shown) {
    setShown(stock);
  }
  // They stay the same while it is open, also when a stock is taken off the watchlist.
  const [order, setOrder] = useState(NO_PAGES);
  const [wasOpen, setWasOpen] = useState(false);
  const isOpen = stock !== undefined;
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
  }
  if (isOpen && (!wasOpen || !order.includes(stock))) {
    setOrder(pagesAround(stock));
  }
  return { isOpen, order, shown };
};

/** The button of the stock in the list under the drawer, if it is there. */
const rowOf = (symbol: string | undefined) =>
  symbol === undefined
    ? null
    : document.querySelector<HTMLElement>(
        `[data-row="${CSS.escape(symbol)}"] button`
      );

/**
 * The open stock on a phone, over whichever page it was opened from. The address says whether it
 * is open, so a link leads to it and the back button closes it.
 */
export const StockDrawer = () => {
  const {
    onView,
    view: { stock },
  } = useView();
  const { close } = useOpenStock();
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { isOpen, order, shown } = usePages(stock);
  const onSymbol = useCallback(
    (next: string) => {
      // Closed meanwhile, it stays closed.
      if (router.latestLocation.search.stock !== undefined) {
        onView({ stock: next });
      }
    },
    [onView, router]
  );
  const { sheetRef, swapTo } = useSheetSwap({ isOpen, onSymbol, shown });

  const { symbols } = useWatchlist();
  const listed = useMemo(() => inOrder(symbols), [symbols]);
  const isTall = useMediaQuery(TALL);
  const hasTicker = isTall && listed.some((symbol) => symbol !== shown);

  // The page that had the focus is out of sight after a swipe.
  const readRef = useRef(stock);
  useEffect(() => {
    if (stock !== undefined && readRef.current !== undefined) {
      headingRef.current?.focus({ preventScroll: true });
    }
    readRef.current = stock;
  }, [stock]);

  return (
    <Drawer.Root
      open={isOpen}
      onOpenChange={(next) => {
        if (!next) {
          close();
        }
      }}
    >
      <Drawer.Portal>
        <Drawer.Backdrop className="stock-drawer-backdrop fixed inset-0 z-60 bg-black" />
        <Drawer.Viewport className="fixed inset-0 z-60 flex items-end justify-center">
          <Drawer.Popup
            aria-labelledby={OPEN_STOCK_ID}
            initialFocus={headingRef}
            // To the row of the stock that is open now: it may not be the one that was pressed.
            finalFocus={() => rowOf(shown) ?? true}
            data-paged={order.length > 1 ? "" : undefined}
            data-ticker={hasTicker ? "" : undefined}
            className="stock-drawer relative flex w-full max-w-160 touch-none flex-col outline-hidden"
          >
            {hasTicker && (
              <Ticker current={shown} onSymbol={swapTo} symbols={listed} />
            )}
            <div
              ref={sheetRef}
              className="stock-drawer-sheet relative flex min-h-0 flex-1 flex-col rounded-t-4xl bg-card text-card-foreground shadow-2xl"
            >
              <span
                aria-hidden="true"
                className="mx-auto mt-2 mb-3 h-1.25 w-9 shrink-0 rounded-full bg-foreground/20"
              />
              {shown !== undefined && (
                <StockPages
                  isOpen={isOpen}
                  order={order}
                  symbol={shown}
                  onSymbol={onSymbol}
                >
                  {(symbol, isCurrent) => (
                    <Content
                      headingRef={headingRef}
                      isCurrent={isCurrent}
                      symbol={symbol}
                    />
                  )}
                </StockPages>
              )}
            </div>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
};
