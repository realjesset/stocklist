import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useEffect, useRef } from "react";

import { StockLogo } from "@/components/stock-logo";
import { Bar, Wave } from "@/components/waiting";
import { StockNews } from "@/features/news/stock-news";
import { ShareButton, WatchButton } from "@/features/stock/actions";
import { ChartChoice } from "@/features/stock/controls";
import { StockChart, UnknownStock } from "@/features/stock/detail";
import { Facts } from "@/features/stock/facts";
import { useFigures } from "@/features/stock/figures";
import type { Holding } from "@/features/stock/stocks";
import { OPEN_STOCK_ID, RANGE_NAMES } from "@/features/stock/view";
import type { View } from "@/features/stock/view";
import { priceOf, toneOf } from "@/lib/stocks/figures";

/**
 * The stock that was pressed or found: beside the scene, or over the bottom of it. Its chart
 * takes all of it but the start of the news, which shows that there is more.
 */
export const Sheet = ({
  holding,
  onClose,
  onView,
  view,
}: {
  holding: Holding;
  onClose: () => void;
  onView: (change: Partial<View>) => void;
  view: View;
}) => {
  const { isKnown, name, range, symbol } = holding;
  const figures = useFigures(holding);
  const { move, snapshot } = figures;
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Only for a press on a stock, here or in the search: on the way into the page, its own
    // heading has the focus.
    if (document.activeElement?.closest("[data-row], [data-search]")) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }, []);

  return (
    <section
      aria-labelledby={OPEN_STOCK_ID}
      className="tide-sheet fixed z-40 bg-card text-card-foreground"
    >
      {/* As wide as the sheet, so that no outline shows beside it, with a fade for what goes under. */}
      <header className="sticky -top-4 z-10 -mx-4 -mt-4 flex shrink-0 items-center gap-2 bg-card px-4 pt-4 pb-1 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-2 after:bg-linear-to-b after:from-card after:to-transparent lg:-top-6 lg:-mx-6 lg:-mt-6 lg:px-6 lg:pt-6">
        <StockLogo symbol={symbol} className="mr-1 size-12 rounded-full" />
        <div className="min-w-0 flex-1">
          <h2
            ref={headingRef}
            id={OPEN_STOCK_ID}
            tabIndex={-1}
            className="font-heading text-2xl leading-tight font-extrabold tracking-tight outline-hidden"
          >
            {symbol}
          </h2>
          <p className="truncate text-sm text-muted-foreground">{name}</p>
        </div>
        {isKnown !== false && <ShareButton symbol={symbol} />}
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-muted outline-hidden hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <HugeiconsIcon
            icon={Cancel01Icon}
            strokeWidth={2.5}
            className="size-5"
          />
        </button>
      </header>
      <div className="tide-first flex flex-col pt-2">
        {isKnown === false ? (
          <>
            <UnknownStock symbol={symbol} />
            <WatchButton isKnown={isKnown} symbol={symbol} />
          </>
        ) : (
          <>
            <p className="flex flex-wrap items-baseline gap-x-3 tabular-nums lg:mt-2">
              <span className="font-heading text-4xl leading-none font-extrabold tracking-tight lg:text-5xl">
                {snapshot === undefined ? (
                  <Wave>
                    <Bar late className="w-40" />
                  </Wave>
                ) : (
                  priceOf(snapshot)
                )}
              </span>
              {move && snapshot !== null && (
                <span className={cn("text-lg font-bold", toneOf(move))}>
                  {move.text}
                </span>
              )}
              <span className="text-sm text-muted-foreground">
                {RANGE_NAMES[range]}
              </span>
            </p>
            <div className="mt-3 flex gap-2 lg:mt-4">
              <WatchButton
                isKnown={isKnown}
                symbol={symbol}
                className="tide-watch min-w-0 flex-1 rounded-full font-bold"
              />
              <ChartChoice
                value={view.chart}
                onChange={(chart) => {
                  onView({ chart });
                }}
                className="w-21 shrink-0 rounded-full"
              />
            </div>
            <StockChart
              figures={figures}
              kind={view.chart}
              range={range}
              room="narrow"
              className={cn(
                "tide-chart flex-1",
                // It still shows the range from before.
                range !== view.range && "opacity-50"
              )}
            />
            <Facts figures={figures} range={range} className="mt-3" />
          </>
        )}
      </div>
      {isKnown !== false && <StockNews symbol={symbol} className="pt-5" />}
    </section>
  );
};
