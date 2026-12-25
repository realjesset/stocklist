import { cn } from "cn";
import { memo, useMemo } from "react";

import { StockLogo } from "@/components/stock-logo";
import { moveOver } from "@/features/stock/figures";
import type { Stock } from "@/lib/api/queries";
import { BLANK, changeOf, priceOf, toneOf } from "@/lib/stocks/figures";
import { usePrices } from "@/lib/stocks/prices";
import { useSettled } from "@/lib/use-settled";

/** The arrow keys go through the list. A stock that is only passed is not worth its price. */
const REST_MS = 150;

/** What it costs and how its day went. The line is there before they are. */
const Price = ({ symbol }: { symbol: string }) => {
  const settled = useSettled(symbol, REST_MS);
  const symbols = useMemo(() => [settled], [settled]);
  const { prices } = usePrices(symbols);
  const snapshot = settled === symbol ? prices.get(symbol) : undefined;
  const move = snapshot ? moveOver(changeOf(snapshot)) : undefined;

  return (
    <p className="mt-2 flex h-6 items-baseline justify-center gap-2 font-bold tabular-nums">
      {snapshot === undefined ? BLANK : priceOf(snapshot)}
      {move && <span className={toneOf(move)}>{move.text}</span>}
    </p>
  );
};

/** The stock that is highlighted in the list, in a bubble of its own. Nothing found is one too. */
export const Hero = memo(
  ({
    isOn,
    isReady,
    noRoom,
    onChoose,
    onToggle,
    stock,
  }: {
    isOn: boolean;
    /** The list is that of the text in the field: the stock can be pressed. */
    isReady: boolean;
    noRoom: boolean;
    onChoose: (stock: Stock) => void;
    onToggle: (stock: Stock) => void;
    stock: Stock | undefined;
  }) => {
    const toAdd = noRoom ? "Watchlist is full" : "Add to watchlist";

    return (
      <div className="flex min-h-0 flex-col items-center justify-center overflow-y-auto px-2 pt-10 pb-4">
        {/* Another stock comes in a bubble of its own. */}
        <div
          key={stock?.symbol}
          className="dive-hero flex w-full flex-col items-center"
        >
          <div className="dive-bubble relative grid size-60 shrink-0 place-items-center rounded-full [@media(height<44rem)]:size-40">
            {stock ? (
              <StockLogo
                symbol={stock.symbol}
                className="dive-logo size-[72%] rounded-full"
              />
            ) : (
              <span
                aria-hidden="true"
                className="font-heading text-8xl font-extrabold"
              >
                ?
              </span>
            )}
          </div>
          {stock && (
            <div className="dive-card relative -mt-8 w-full max-w-72 rounded-3xl px-5 py-4 text-center">
              <p className="font-heading text-4xl leading-none font-extrabold tracking-tight">
                {stock.symbol}
              </p>
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                {stock.name}
              </p>
              <Price symbol={stock.symbol} />
            </div>
          )}
        </div>
        {stock && (
          <div className="mt-6 flex w-full max-w-72 flex-col gap-3">
            <button
              type="button"
              disabled={!isReady || (noRoom && !isOn)}
              title={isOn ? "Take it off your watchlist" : undefined}
              onClick={() => {
                onToggle(stock);
              }}
              className={cn(
                "dive-press h-12 rounded-full font-bold outline-hidden",
                !isOn && "dive-press-first"
              )}
            >
              {isOn ? "On your watchlist" : toAdd}
            </button>
            <button
              type="button"
              disabled={!isReady}
              onClick={() => {
                onChoose(stock);
              }}
              className="dive-press h-12 rounded-full font-bold outline-hidden"
            >
              Open chart and news
            </button>
          </div>
        )}
      </div>
    );
  }
);
Hero.displayName = "Hero";
