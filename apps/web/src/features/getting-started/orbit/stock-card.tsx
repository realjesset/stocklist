import { cn } from "cn";
import { useMemo, useState } from "react";

import type { Bar, Snapshot } from "@/lib/api/queries";
import { moveOf, priceOf, toMove } from "@/lib/stocks/figures";
import type { Move } from "@/lib/stocks/figures";

import { RANGES, changeOver, valuesOf } from "./chart";
import type { Range } from "./chart";
import type { Card } from "./deal";
import { Stamp } from "./frame";
import type { Way } from "./hand";
import { dress, lookOf } from "./looks";
import { useDrag } from "./use-drag";

/** Where a card is: 0 is in front, and behind it are 1 and 2. 3 waits out of sight. */
export type Place = "0" | "1" | "2" | "3" | Way;

/**
 * A company's own logo, or its ticker where there is none in `public/logos`.
 *
 * The files there are copies, made on 2026-12-23 for the stocks the categories held that day:
 * Elbstream's logos (elbstream.com), and Financial Modeling Prep's for ANT, BRK.B, HONA, MNST and
 * SPCX, each drawn onto a tile of 192 pixels. Elbstream's free terms ask for a link back on every
 * page that shows a logo, and for a licence to serve them from one's own domain.
 */
export const Logo = ({
  className,
  symbol,
}: {
  className?: string;
  symbol: string;
}) => {
  const [missing, setMissing] = useState(false);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "swipe-logo grid shrink-0 place-items-center overflow-hidden font-heading font-extrabold",
        className
      )}
    >
      {missing ? (
        symbol.slice(0, 4)
      ) : (
        <img
          src={`/logos/${encodeURIComponent(symbol)}.webp`}
          alt=""
          width={192}
          height={192}
          draggable={false}
          onError={() => {
            setMissing(true);
          }}
          className="size-full"
        />
      )}
    </span>
  );
};

const ARROWS: Record<Move["dir"], string> = { down: "▼", flat: "", up: "▲" };

/** The closes as a line, in a box of 100 by 100 that is stretched to fit. */
const Chart = ({ values }: { values: readonly number[] }) => {
  const low = Math.min(...values);
  const span = Math.max(...values) - low || 1;
  const heightOf = (value: number) => 100 - ((value - low) / span) * 100;
  const line = values
    .map(
      (value, index) =>
        `${((index / (values.length - 1)) * 100).toFixed(2)},${heightOf(value).toFixed(2)}`
    )
    .join(" ");
  const end = heightOf(values.at(-1) ?? low);
  return (
    <div className="swipe-chart absolute inset-x-0 top-[max(24%,3rem)] bottom-[16%] mr-5">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="size-full overflow-visible"
      >
        <polygon
          points={`0,160 ${line} 110,${end} 110,160`}
          fill="currentColor"
          opacity={0.14}
        />
        <polyline
          points={line}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span
        style={{ top: `${end}%` }}
        className="swipe-dot absolute left-full size-3 -translate-1/2 rounded-full bg-current"
      />
    </div>
  );
};

/** Asks again for what did not load. */
const Retry = ({ onRetry }: { onRetry: () => void }) => (
  <button
    type="button"
    onClick={onRetry}
    className="swipe-retry h-9 shrink-0 rounded-full px-4 text-sm font-bold outline-hidden focus-visible:ring-3 focus-visible:ring-(--orbit-ink)/50"
  >
    Try again
  </button>
);

type Bars = readonly Bar[] | "failed" | null | undefined;
type OnRetry = (() => void) | undefined;

/** In the place of the chart: on its way, not to be had, or to be asked for again. */
const NoChart = ({ bars, onRetry }: { bars: Bars; onRetry: OnRetry }) => {
  if (bars === "failed" && onRetry) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-3 text-center text-sm">
        <p>Price history did not load</p>
        <Retry onRetry={onRetry} />
      </div>
    );
  }
  return (
    <p className="absolute inset-0 grid place-items-center text-sm">
      {bars === null ? (
        <span className="swipe-waiting h-1 w-2/3 rounded-full bg-current" />
      ) : (
        "No price history"
      )}
    </p>
  );
};

export const StockCard = ({
  bars,
  card: { category, stock },
  onDecide,
  onDragEnd,
  onDragStart,
  onLean,
  onRange,
  onRetry,
  place,
  range,
  snapshot,
  teaches,
  zIndex,
}: {
  /** By the day, oldest first. Null while they load, and undefined when there are none. */
  bars: Bars;
  card: Card;
  onDecide: (way: Way) => void;
  onDragEnd?: () => void;
  onDragStart?: () => void;
  /** How far it is dragged to a side: from -1 for left to 1 for right. */
  onLean: (lean: number) => void;
  onRange: (range: Range) => void;
  /** Asks again for the prices or the bars that did not load. Undefined when all of them did. */
  onRetry: OnRetry;
  place: Place;
  range: Range;
  snapshot: Snapshot | null | undefined;
  /** It rocks once, to show that it can be swiped. */
  teaches: boolean;
  zIndex: number;
}) => {
  const drag = useDrag({
    enabled: place === "0",
    onDecide,
    onEnd: onDragEnd,
    onLean,
    onStart: onDragStart,
  });

  const day = moveOf(snapshot);
  const values = useMemo(
    () =>
      bars === null || bars === undefined || bars === "failed"
        ? []
        : valuesOf(bars, snapshot, range),
    [bars, range, snapshot]
  );
  const change = changeOver(values);

  return (
    <article
      aria-label={stock.name}
      inert={place !== "0"}
      data-place={place}
      data-teaches={teaches ? "" : undefined}
      // Cream in both modes, like the tiles of the first step: so are the colours on it.
      style={{ ...dress(lookOf(category.id, "light")), zIndex }}
      {...drag}
      className="swipe-card absolute flex flex-col"
    >
      <header className="flex items-center gap-3">
        <Logo
          symbol={stock.symbol}
          className="swipe-face size-14 rounded-[1.125rem] text-sm"
        />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-heading text-xl leading-tight font-extrabold tracking-tight">
            {stock.name}
          </h2>
          <p className="truncate text-sm">
            {stock.symbol} · {category.name}
          </p>
        </div>
      </header>
      <div className="swipe-figures flex flex-wrap items-end justify-between gap-x-2 gap-y-1">
        <p className="font-heading text-[clamp(1.25rem,9cqw,2.5rem)] leading-none font-extrabold tracking-tight tabular-nums">
          {priceOf(snapshot)}
        </p>
        {snapshot && (
          <p
            data-dir={day.dir}
            className="swipe-move mb-0.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap tabular-nums @min-[24rem]:text-sm"
          >
            <span aria-hidden="true">{ARROWS[day.dir]}</span> {day.text}
            {snapshot.previousClose !== null && " 1D"}
          </p>
        )}
        {/* Without a price, in the place of its change. One asks for all that is missing. */}
        {snapshot === null && onRetry && bars !== "failed" && (
          <Retry onRetry={onRetry} />
        )}
      </div>
      {/* Isolated: its text lies over the chart, but under the stamps. */}
      <div className="swipe-panel relative isolate min-h-0 flex-1 overflow-hidden">
        {change === null ? (
          <NoChart bars={bars} onRetry={onRetry} />
        ) : (
          <>
            <p className="absolute top-3 left-4 z-1 text-sm tabular-nums">
              <span className="font-bold">{toMove(change).text}</span>{" "}
              {range.name}
            </p>
            <Chart key={range.label} values={values} />
          </>
        )}
      </div>
      <fieldset
        aria-label="Chart range"
        className="swipe-ranges grid min-w-0 grid-cols-3 rounded-full p-1"
      >
        {RANGES.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-label={option.name}
            aria-pressed={option === range}
            onClick={() => {
              onRange(option);
            }}
            className="h-9 rounded-full text-sm font-bold outline-hidden focus-visible:ring-3 focus-visible:ring-(--orbit-ink)/50"
          >
            {option.label}
          </button>
        ))}
      </fieldset>
      <span aria-hidden="true" data-way="right" className="swipe-stamp">
        <Stamp mark="tick" />
      </span>
      <span aria-hidden="true" data-way="left" className="swipe-stamp">
        <Stamp mark="cross" />
      </span>
    </article>
  );
};
