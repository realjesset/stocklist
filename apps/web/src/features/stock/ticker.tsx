import { cn } from "cn";
import { memo, useState } from "react";
import type { KeyboardEvent } from "react";

import { StockLogo } from "@/components/stock-logo";
import { useLastTrade } from "@/lib/api/live-prices";
import type { Snapshot } from "@/lib/api/queries";
import { changeOf, toMove, toneOf } from "@/lib/stocks/figures";
import { usePrices } from "@/lib/stocks/prices";

import { withTrade } from "./figures";
import { useMarquee } from "./use-marquee";

/** As many as fill the widest drawer, so that no gap comes by where the set starts again. */
const REPEATED = 10;

/** A stock, and how it did over the last trading day. */
const Item = memo(
  ({
    isCurrent,
    isStop = false,
    onSymbol,
    snapshot,
    symbol,
  }: {
    isCurrent: boolean;
    /** The one that the Tab key goes to. */
    isStop?: boolean;
    onSymbol: (symbol: string) => void;
    snapshot: Snapshot | null | undefined;
    symbol: string;
  }) => {
    // Only the open stock is followed. Of the others, this is the last that was heard, if any.
    const trade = useLastTrade(symbol);
    const change = changeOf(withTrade(symbol, snapshot, trade));
    const move = change === null ? undefined : toMove(change);

    return (
      // It can be pressed over the whole height of the strip. What is in it takes no presses of its
      // own: a mouse would drag the logo along.
      <button
        type="button"
        data-item={symbol}
        aria-current={isCurrent ? "true" : undefined}
        tabIndex={isStop ? 0 : -1}
        // The focus stays where it is until it goes to the new stock.
        onMouseDown={(event) => {
          event.preventDefault();
        }}
        onClick={() => {
          onSymbol(symbol);
        }}
        className="group flex h-full shrink-0 items-center px-1 outline-hidden select-none"
      >
        <span className="pointer-events-none flex h-10 items-center gap-2 rounded-full bg-card pr-3.5 pl-1.5 text-sm text-card-foreground transition-transform duration-150 group-focus-visible:ring-3 group-focus-visible:ring-ring group-active:scale-95 group-aria-current:bg-primary group-aria-current:text-primary-foreground motion-reduce:transition-none orbit:ring-2 orbit:ring-foreground">
          <StockLogo symbol={symbol} className="size-7 rounded-full" />
          <span className="font-heading font-semibold">{symbol}</span>
          {move && (
            <span
              className={cn(
                "text-xs font-medium tabular-nums",
                !isCurrent && toneOf(move)
              )}
            >
              {move.text}
            </span>
          )}
        </span>
      </button>
    );
  }
);
Item.displayName = "Item";

/** The arrow keys go from one to the next. Tab goes past all of them: there can be many. */
const onKeys = (event: KeyboardEvent<HTMLElement>) => {
  const { currentTarget, key } = event;
  const at = document.activeElement;
  const next = {
    ArrowLeft: at?.previousElementSibling,
    ArrowRight: at?.nextElementSibling,
    End: currentTarget.lastElementChild,
    Home: currentTarget.firstElementChild,
  }[key];
  if (next instanceof HTMLElement) {
    event.preventDefault();
    next.focus();
  }
};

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
  const { setRef, viewRef } = useMarquee({ isOn: isMoving, startAt: current });
  const { prices } = usePrices(symbols);
  // The Tab key comes in at the open stock, and leaves from wherever the arrow keys went.
  const [focused, setFocused] = useState<string>();
  const stop =
    symbols.find((symbol) => symbol === (focused ?? current)) ?? symbols[0];

  return (
    <div
      ref={viewRef}
      // Across, a finger drags the strip. Down, it still pulls the drawer.
      data-base-ui-swipe-ignore="x"
      className="absolute inset-x-0 bottom-full h-(--ticker) overflow-x-clip"
    >
      <div className={cn("relative flex h-full w-max", !isMoving && "mx-auto")}>
        <div
          ref={setRef}
          role="toolbar"
          aria-label="Your stocks"
          tabIndex={-1}
          onKeyDown={onKeys}
          onFocus={({ target }) => {
            setFocused(target.dataset.item);
          }}
          onBlur={() => {
            setFocused(undefined);
          }}
          className="flex outline-hidden"
        >
          {symbols.map((symbol) => (
            <Item
              key={symbol}
              isCurrent={symbol === current}
              isStop={symbol === stop}
              onSymbol={onSymbol}
              snapshot={prices.get(symbol)}
              symbol={symbol}
            />
          ))}
        </div>
        {isMoving && (
          <div aria-hidden="true" className="flex">
            {Array.from({ length: REPEATED }, (_, index) => {
              const symbol = symbols[index % symbols.length] ?? "";
              return (
                <Item
                  key={index}
                  isCurrent={symbol === current}
                  onSymbol={onSymbol}
                  snapshot={prices.get(symbol)}
                  symbol={symbol}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
