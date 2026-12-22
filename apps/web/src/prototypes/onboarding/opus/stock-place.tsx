import { PlusSignIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import type { CSSProperties } from "react";

import { changeOf } from "../data";
import type { Stock } from "../data";
import type { Place } from "./board";

const PRICE = new Intl.NumberFormat("en-US", {
  currency: "USD",
  style: "currency",
});
const CHANGE = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
  signDisplay: "exceptZero",
  style: "percent",
});

const Change = ({ kept, stock }: { kept: boolean; stock: Stock }) => {
  const change = changeOf(stock);
  if (change === null) {
    return null;
  }
  const text = CHANGE.format(change);
  // By the rounded figure: a change that shows as 0.00% has no sign and gets no colour.
  return (
    <span
      className={cn(
        "text-sm tabular-nums lg:text-base dither:text-xs dither:lg:text-sm",
        !kept && text.startsWith("+") && "text-chart-1",
        !kept && text.startsWith("-") && "text-destructive"
      )}
    >
      {text}
    </span>
  );
};

/** Plus on a stock that can be kept, tick on one that is. */
const Mark = ({ kept }: { kept: boolean }) => {
  const layer = "opus-mark col-start-1 row-start-1 size-4.5 lg:size-6";
  return (
    <span aria-hidden="true" className="grid shrink-0 place-items-center">
      <HugeiconsIcon
        icon={PlusSignIcon}
        strokeWidth={2}
        className={cn(
          layer,
          "text-muted-foreground",
          kept && "scale-0 opacity-0"
        )}
      />
      <HugeiconsIcon
        icon={Tick02Icon}
        strokeWidth={3}
        className={cn(layer, !kept && "scale-0 opacity-0")}
      />
    </span>
  );
};

const StockButton = ({
  kept,
  onKeep,
  stock,
}: {
  kept: boolean;
  onKeep: (symbol: string, from: HTMLElement) => void;
  stock: Stock;
}) => (
  <button
    type="button"
    aria-pressed={kept}
    onClick={(event) => {
      onKeep(stock.symbol, event.currentTarget);
    }}
    className={cn(
      "relative grid size-full scroll-my-32 grid-cols-[minmax(0,1fr)_auto_auto] content-between items-center gap-x-2 px-3 py-2 text-left outline-none focus-visible:inset-ring-3 focus-visible:inset-ring-ring lg:grid-cols-[minmax(0,1fr)_auto] lg:grid-rows-[auto_1fr_auto] lg:p-4",
      kept
        ? "opus-kept bg-primary text-primary-foreground focus-visible:inset-ring-primary-foreground"
        : "opus-free bg-card hover:bg-muted"
    )}
  >
    <span className="font-heading text-lg leading-6 font-semibold lg:text-3xl dither:font-normal">
      {stock.symbol}
    </span>
    <span className="col-span-2 justify-self-end min-[22.5rem]:col-span-1 lg:col-start-2 lg:row-start-3">
      <Change kept={kept} stock={stock} />
    </span>
    <span
      className={cn(
        "col-span-2 truncate text-sm leading-5 min-[22.5rem]:col-span-3 lg:col-span-2 lg:row-start-2 lg:mt-1 lg:self-start lg:text-base lg:whitespace-normal dither:text-xs dither:leading-5 dither:lg:text-sm",
        !kept && "text-muted-foreground"
      )}
    >
      {stock.name}
    </span>
    <span className="col-start-3 row-start-2 min-[22.5rem]:row-start-1 lg:col-start-2">
      <Mark kept={kept} />
    </span>
    {stock.price === null ? null : (
      <span className="hidden tabular-nums lg:row-start-3 lg:block dither:lg:text-sm">
        {PRICE.format(stock.price)}
      </span>
    )}
  </button>
);

/** One place on the board, with a stock or empty. */
export const StockPlace = ({
  isKept,
  onKeep,
  order,
  place: { filling, from, stock },
}: {
  isKept: boolean;
  onKeep: (symbol: string, from: HTMLElement) => void;
  /** Its turn among the places that changed together. */
  order: number;
  place: Place;
}) => {
  const style: CSSProperties & Record<"--opus-order", number> = {
    "--opus-order": order,
  };
  return (
    <li className="relative min-h-15.5 overflow-hidden bg-background lg:min-h-36">
      {stock ? (
        <StockButton kept={isKept} stock={stock} onKeep={onKeep} />
      ) : (
        <span className="opus-empty absolute inset-0" />
      )}
      {filling > 0 ? (
        <span
          key={filling}
          aria-hidden="true"
          style={style}
          className={cn(
            "opus-cover pointer-events-none absolute inset-0 px-3 py-2 leading-tight lg:p-4 lg:text-xl dither:font-heading",
            from === null ? "bg-muted" : "bg-accent text-accent-foreground"
          )}
        >
          {from}
        </span>
      ) : null}
    </li>
  );
};
