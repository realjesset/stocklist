import { cn } from "cn";
import { memo } from "react";

import { StockLogo } from "@/components/stock-logo";
import { useLivePrices } from "@/lib/api/live-prices";
import { changeOf, toMove, toneOf } from "@/lib/stocks/figures";
import type { Move } from "@/lib/stocks/figures";
import { usePrices } from "@/lib/stocks/prices";

import { withTrade } from "./figures";
import { useMarquee } from "./use-marquee";

/** As many as fill the widest drawer, so that no gap comes by where the set starts again. */
const REPEATED = 8;

const NO_SYMBOLS: readonly string[] = [];

const Item = memo(
  ({
    dir,
    isCopy = false,
    isCurrent,
    onSymbol,
    symbol,
    text,
  }: {
    dir: Move["dir"] | undefined;
    /** It is there a second time, which only those who see it should know. */
    isCopy?: boolean;
    isCurrent: boolean;
    onSymbol: (symbol: string) => void;
    symbol: string;
    /** How it did over the last trading day. Undefined without a price. */
    text: string | undefined;
  }) => (
    <li data-item={symbol} className="shrink-0">
      {/* It can be pressed over the whole height of the strip. What is in it takes no presses of
          its own: a mouse would drag the logo along. */}
      <button
        type="button"
        aria-current={isCurrent ? "true" : undefined}
        tabIndex={isCopy ? -1 : undefined}
        onClick={() => {
          onSymbol(symbol);
        }}
        className="group flex h-14 items-center px-1 outline-hidden select-none"
      >
        <span className="pointer-events-none flex h-10 items-center gap-2 rounded-full bg-card pr-3.5 pl-1.5 text-sm text-card-foreground transition-transform duration-150 group-focus-visible:ring-3 group-focus-visible:ring-ring group-active:scale-95 group-aria-current:bg-primary group-aria-current:text-primary-foreground motion-reduce:transition-none orbit:ring-2 orbit:ring-foreground">
          <StockLogo symbol={symbol} className="size-7 rounded-full" />
          <span className="font-heading font-semibold">{symbol}</span>
          {text !== undefined && dir && (
            <span
              className={cn(
                "text-xs font-medium tabular-nums",
                !isCurrent && toneOf({ dir, text })
              )}
            >
              {text}
            </span>
          )}
        </span>
      </button>
    </li>
  )
);
Item.displayName = "Item";

/** The watchlist running by, to go from the open stock to any other. */
export const Ticker = ({
  current,
  onSymbol,
  symbols,
}: {
  current: string | undefined;
  /** The same function throughout. */
  onSymbol: (symbol: string) => void;
  symbols: readonly string[];
}) => {
  const isMoving = symbols.length > 1;
  const { setRef, windowRef } = useMarquee({
    isOn: isMoving,
    startAt: current,
  });
  const { prices } = usePrices(symbols);
  // It follows none itself, as they only pass by. What was heard of them is as new as elsewhere.
  const trades = useLivePrices(NO_SYMBOLS);

  const itemOf = (symbol: string) => {
    const change = changeOf(
      withTrade(symbol, prices.get(symbol), trades.get(symbol))
    );
    const move = change === null ? undefined : toMove(change);
    return {
      dir: move?.dir,
      isCurrent: symbol === current,
      onSymbol,
      symbol,
      text: move?.text,
    };
  };

  return (
    <div
      ref={windowRef}
      // Across, a finger drags the strip. Down, it still pulls the drawer.
      data-base-ui-swipe-ignore="x"
      className="stock-ticker absolute inset-x-0 bottom-full h-14 overflow-x-clip"
    >
      <div className={cn("relative flex w-max", !isMoving && "mx-auto")}>
        <ul ref={setRef} aria-label="Your stocks" className="flex">
          {symbols.map((symbol) => (
            <Item key={symbol} {...itemOf(symbol)} />
          ))}
        </ul>
        {isMoving && (
          <ul aria-hidden="true" className="flex">
            {Array.from({ length: REPEATED }, (_, index) => {
              const symbol = symbols[index % symbols.length] ?? "";
              return <Item key={index} isCopy {...itemOf(symbol)} />;
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
