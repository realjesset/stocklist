import { cn } from "cn";
import { useState } from "react";

import type { Snapshot } from "@/lib/api/queries";

import { moveOf, priceOf, toMove } from "../model";
import type { Move } from "../model";
import type { Card } from "./deal";
import { Stamp } from "./frame";
import { dress, lookOf } from "./looks";
import { useDrag } from "./use-drag";

/** Left turns a stock down, right picks it. */
export type Way = "left" | "right";

/** Where a card is: 0 is in front, and behind it are 1 and 2. 3 waits out of sight. */
export type Place = "0" | "1" | "2" | "3" | Way;

/** How far back the chart goes, in trading days. */
export const RANGES = [
  { days: 5, label: "1W", name: "past week" },
  { days: 21, label: "1M", name: "past month" },
  { days: 63, label: "3M", name: "past 3 months" },
] as const;
export type Range = (typeof RANGES)[number];

/** A company's own logo, or its ticker where there is none in `public/logos`. */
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

/** What the chart is of: the last closes, up to the price of now. */
const valuesOf = (
  closes: readonly number[],
  snapshot: Snapshot | null | undefined,
  { days }: Range
) => [...closes.slice(-days), ...(snapshot ? [snapshot.price] : [])];

export const StockCard = ({
  card: { category, stock },
  closes,
  onDecide,
  onDragEnd,
  onDragStart,
  onLean,
  onRange,
  place,
  range,
  snapshot,
  teaches,
  zIndex,
}: {
  card: Card;
  /** Null while they load, and undefined when there are none. */
  closes: readonly number[] | null | undefined;
  onDecide: (way: Way) => void;
  onDragEnd?: () => void;
  onDragStart?: () => void;
  /** How far it is dragged to a side: from -1 for left to 1 for right. */
  onLean: (lean: number) => void;
  onRange: (range: Range) => void;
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
  const values = closes ? valuesOf(closes, snapshot, range) : [];
  const [first] = values;
  const last = values.at(-1);
  const change =
    first !== undefined && last !== undefined && values.length > 1
      ? toMove(last / first - 1)
      : null;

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
      </div>
      {/* Isolated: its text lies over the chart, but under the stamps. */}
      <div className="swipe-panel relative isolate min-h-0 flex-1 overflow-hidden">
        {change ? (
          <>
            <p className="absolute top-3 left-4 z-1 text-sm tabular-nums">
              <span className="font-bold">{change.text}</span> {range.name}
            </p>
            <Chart key={range.label} values={values} />
          </>
        ) : (
          <p className="absolute inset-0 grid place-items-center text-sm">
            {closes === null ? (
              <span className="swipe-waiting h-1 w-2/3 rounded-full bg-current" />
            ) : (
              "No price history"
            )}
          </p>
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
