import "./drawer.css";
import { Drawer } from "@base-ui/react/drawer";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useMemo, useRef, useState } from "react";
import type { RefObject } from "react";

import { StockNews } from "@/features/news/stock-news";
import { BLANK } from "@/lib/stocks/figures";
import { useMediaQuery } from "@/lib/use-media-query";
import { getWatchlist } from "@/lib/watchlist/store";

import { ShareButton, WatchButton } from "./actions";
import { ChartChoice, RangeChoice } from "./controls";
import { StockChart, StockName, StockPrice, UnknownStock } from "./detail";
import { Facts } from "./facts";
import { useFigures } from "./figures";
import { Incomplete } from "./parts";
import { useStock } from "./stocks";
import type { Holding } from "./stocks";
import { useOpenStock, useView } from "./use-view";
import type { View } from "./view";

const Body = ({
  holding,
  onView,
  view,
}: {
  holding: Holding;
  onView: (change: Partial<View>) => void;
  view: View;
}) => {
  const { range, symbol } = holding;
  const figures = useFigures(holding);

  return (
    <>
      <StockPrice figures={figures} range={range} />
      <div
        className={cn(
          "transition-opacity duration-200 motion-reduce:transition-none",
          // It still shows the range from before.
          range !== view.range && "opacity-50"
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
      <StockNews symbol={symbol} className="mt-7" />
    </>
  );
};

/** On a phone on its side, a button that stays in view would take the place of the chart. */
const TALL = "(min-height: 30rem)";

/** What is in the drawer, for as long as it is the same stock. */
const Content = ({
  headingRef,
  symbol,
}: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  symbol: string;
}) => {
  const { onView, view } = useView();
  const { incomplete, onRetry, stock } = useStock(symbol, view.range);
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
        <Drawer.Title
          render={
            <div className="min-w-0 flex-1">
              <StockName
                headingRef={headingRef}
                name={stock?.name ?? BLANK}
                symbol={symbol}
              />
            </div>
          }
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
      <Drawer.Content className="min-h-0 flex-1 touch-auto overflow-y-auto overscroll-contain px-5 pt-1 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        {incomplete && <Incomplete onRetry={onRetry} />}
        {stock && isKnown !== false && (
          <Body holding={stock} onView={onView} view={view} />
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
};

/**
 * The open stock on a phone, over whichever page it was opened from. The address says whether it
 * is open, so a link leads to it and the back button closes it.
 */
export const StockDrawer = () => {
  const { stock } = useView().view;
  const { close } = useOpenStock();
  const headingRef = useRef<HTMLHeadingElement>(null);
  // While it goes down, it still shows the stock that the address no longer has.
  const [shown, setShown] = useState(stock);
  if (stock !== undefined && stock !== shown) {
    setShown(stock);
  }

  return (
    <Drawer.Root
      open={stock !== undefined}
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
            initialFocus={headingRef}
            className="stock-drawer flex w-full max-w-160 touch-none flex-col rounded-t-4xl bg-card text-card-foreground shadow-2xl outline-hidden"
          >
            <span
              aria-hidden="true"
              className="mx-auto mt-2 mb-3 h-1.25 w-9 shrink-0 rounded-full bg-foreground/20"
            />
            {shown !== undefined && (
              <Content key={shown} headingRef={headingRef} symbol={shown} />
            )}
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
};
