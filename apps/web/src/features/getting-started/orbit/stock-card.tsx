import { cn } from "cn";
import { useMemo, useState } from "react";

import { logoOf } from "@/components/stock-logo";
import type { Snapshot, StockHistory } from "@/lib/api/queries";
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
 * Where a logo is looked for, in turn: the copy in `public/logos`, then where the watchlist
 * gets its logos (components/stock-logo.tsx). The lists change overnight, and a pick can be in
 * none of them: such a stock has no copy.
 */
const SOURCES = [
  (symbol: string) => `/logos/${encodeURIComponent(symbol)}.webp`,
  logoOf,
];

interface LogoProps {
  className?: string;
  symbol: string;
}

const CompanyLogo = ({ className, symbol }: LogoProps) => {
  /** How many of the sources had none. */
  const [missing, setMissing] = useState(0);
  const source = SOURCES[missing]?.(symbol);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "swipe-logo grid shrink-0 place-items-center overflow-hidden font-heading font-extrabold",
        className
      )}
    >
      {source === undefined ? (
        symbol.slice(0, 4)
      ) : (
        <img
          src={source}
          alt=""
          width={192}
          height={192}
          draggable={false}
          onError={() => {
            setMissing((count) => count + 1);
          }}
          className="size-full"
        />
      )}
    </span>
  );
};

/**
 * A company's own logo, or its ticker where there is none to be had. Another symbol starts
 * over: that one may have a logo.
 *
 * The files in `public/logos` are copies, made on 2026-12-23 for the stocks the categories held
 * that day: Elbstream's logos (elbstream.com), and Financial Modeling Prep's for ANT, BRK.B,
 * HONA, MNST and SPCX, each drawn onto a tile of 192 pixels. Elbstream's free terms ask for a
 * link back on every page that shows a logo, and for a licence to serve them from one's own
 * domain.
 */
export const Logo = ({ className, symbol }: LogoProps) => (
  <CompanyLogo key={symbol} symbol={symbol} className={className} />
);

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

type History = StockHistory | "failed" | null | undefined;

/** In the place of the chart: on its way, not to be had, or to be asked for again. */
const NoChart = ({
  history,
  onRetry,
}: {
  history: History;
  onRetry: () => void;
}) => {
  if (history === "failed") {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-3 text-center text-sm">
        <p>Price history did not load</p>
        <Retry onRetry={onRetry} />
      </div>
    );
  }
  return (
    <p className="absolute inset-0 grid place-items-center text-sm">
      {history === null ? (
        <span className="swipe-waiting h-1 w-2/3 rounded-full bg-current" />
      ) : (
        "No price history"
      )}
    </p>
  );
};

export const StockCard = ({
  card: { category, stock },
  history,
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
  unpriced,
  zIndex,
}: {
  card: Card;
  /** Its bars by the day. Null while they load, and undefined when there are none. */
  history: History;
  onDecide: (way: Way) => void;
  onDragEnd?: () => void;
  onDragStart?: () => void;
  /** How far it is dragged to a side: from -1 for left to 1 for right. */
  onLean: (lean: number) => void;
  onRange: (range: Range) => void;
  /** Asks again for the prices and the bars that did not load. */
  onRetry: () => void;
  place: Place;
  range: Range;
  snapshot: Snapshot | null | undefined;
  /** It rocks once, to show that it can be swiped. */
  teaches: boolean;
  /** The prices did not load. A stock that has none for another reason is not asked for again. */
  unpriced: boolean;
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
      history === null || history === undefined || history === "failed"
        ? []
        : valuesOf(history, snapshot, range),
    [history, range, snapshot]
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
        {snapshot === null && unpriced && history !== "failed" && (
          <Retry onRetry={onRetry} />
        )}
      </div>
      {/* Isolated: its text lies over the chart, but under the stamps. */}
      <div className="swipe-panel relative isolate min-h-0 flex-1 overflow-hidden">
        {change === null ? (
          <NoChart history={history} onRetry={onRetry} />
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
