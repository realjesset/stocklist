import { cn } from "cn";

import { StockNews } from "@/features/news/stock-news";
import { useSettled } from "@/lib/use-settled";

import { ShareButton, WatchButton } from "./actions";
import { ChartChoice, RangeChoice } from "./controls";
import { StockChart, StockName, StockPrice, UnknownStock } from "./detail";
import { Facts } from "./facts";
import { useFigures } from "./figures";
import { Incomplete } from "./parts";
import type { Holding } from "./stocks";
import { OPEN_CHART_ID, OPEN_STOCK_ID } from "./view";
import type { View } from "./view";

/** The arrow keys go through the list. A stock that is only passed is not worth its news. */
const REST_MS = 250;

/** Another stock starts at its chart. The pane itself stays, with the focus that is in it. */
const toTop = (content: HTMLElement | null) => {
  content?.parentElement?.scrollTo({ top: 0 });
};

/**
 * The open stock beside the list, on a large window. It is as high as the window and scrolls by
 * itself: the chart takes all but the start of the news, which shows that there is more.
 */
export const StockPane = ({
  className,
  holding,
  incomplete,
  onRetry,
  onView,
  view,
}: {
  className?: string;
  holding: Holding;
  incomplete: boolean;
  onRetry: () => void;
  onView: (change: Partial<View>) => void;
  view: View;
}) => {
  const { isKnown, name, range, symbol } = holding;
  const figures = useFigures(holding);
  const isPassed = useSettled(symbol, REST_MS) !== symbol;

  return (
    <section
      aria-labelledby={OPEN_STOCK_ID}
      className={cn(
        "no-scrollbar h-svh overflow-y-auto overscroll-y-none",
        className
      )}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-6 bg-card px-10 pt-6 pb-2 max-xl:px-6">
        <StockName id={OPEN_STOCK_ID} name={name} symbol={symbol} />
        {isKnown !== false && (
          <div className="flex shrink-0 gap-2">
            <RangeChoice
              value={view.range}
              onChange={(next) => {
                onView({ range: next });
              }}
              className="w-88 max-xl:w-72"
            />
            <ChartChoice
              value={view.chart}
              onChange={(next) => {
                onView({ chart: next });
              }}
              className="w-21 shrink-0"
            />
          </div>
        )}
      </div>
      {isKnown === false ? (
        <div className="px-10 max-xl:px-6">
          <UnknownStock symbol={symbol} />
          <WatchButton isKnown={isKnown} symbol={symbol} />
        </div>
      ) : (
        <div
          key={symbol}
          ref={toTop}
          className="animate-in px-10 pb-24 duration-200 fade-in motion-reduce:animate-none max-xl:px-6"
        >
          {/* All but 5.5rem above it and 8rem of news below it. */}
          <div className="flex h-[calc(100svh-13.5rem)] min-h-88 flex-col">
            <div className="flex items-end justify-between gap-4 pt-4">
              <StockPrice figures={figures} range={range} />
              <div className="flex shrink-0 gap-2">
                <ShareButton symbol={symbol} />
                <WatchButton isKnown={isKnown} symbol={symbol} />
              </div>
            </div>
            <div
              className={cn(
                "flex min-h-0 flex-1 flex-col transition-opacity duration-200 motion-reduce:transition-none",
                // It still shows the range from before, and that takes longer than a moment.
                range !== view.range && "opacity-50 delay-300"
              )}
            >
              <StockChart
                id={OPEN_CHART_ID}
                figures={figures}
                kind={view.chart}
                range={range}
                room="wide"
                className="flex-1"
              />
              <Facts figures={figures} range={range} className="mt-3" />
            </div>
            {incomplete && <Incomplete onRetry={onRetry} />}
          </div>
          {/* As wide as reads well, and clear of the theme switcher in the corner. */}
          <StockNews
            symbol={symbol}
            waits={isPassed}
            className="max-w-[min(45rem,calc(100%-6rem))] pt-8"
          />
        </div>
      )}
    </section>
  );
};
