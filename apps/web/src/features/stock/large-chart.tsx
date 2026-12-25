import { cn } from "cn";
import { memo, useCallback, useMemo, useRef, useState } from "react";

import type { Range } from "@/lib/api/queries";
import { toneOf } from "@/lib/stocks/figures";
import type { Move } from "@/lib/stocks/figures";

import { WITHIN_A_DAY, priceLines, readingOf, timeLabels } from "./axes";
import { merge } from "./chart";
import { Curve } from "./curve";
import type { Point } from "./figures";
import { useHoldToRead } from "./use-hold-to-read";
import type { ChartKind } from "./view";

/*
 * One stock's chart with prices up the side and times along the bottom. The drawing is on a
 * square of 100 by 100 stretched over its box, as in the small charts, and everything written is
 * placed over it in percentages: nothing has to be measured.
 */

const SIZE = 100;
/** Kept free above and below the prices. */
const EDGE = 6;

/**
 * What there is room for in a pane beside the list, and in a drawer on a phone. `candles` and
 * `labels` are the most of each. A label that starts further along than `lastLabel` would run out
 * of the chart, or into the place of the times where that is named beside them.
 */
const ROOM = {
  narrow: { candles: 48, labels: 4, lastLabel: 86, lastLabelBeforePlace: 74 },
  wide: { candles: 96, labels: 7, lastLabel: 93, lastLabelBeforePlace: 88 },
};

const round = (value: number) => Math.round(value * 100) / 100;

/** Where everything goes on the square, as numbers from 0 to 100. */
interface Geometry {
  /** The dashed lines at round prices. */
  lines: readonly { price: number; text: string }[];
  /** What is drawn: the bars, or fewer of them put together. */
  points: readonly Point[];
  /** Where a bar begins, for the label under it. */
  startX: (index: number) => number;
  x: (index: number) => number;
  y: (price: number) => number;
}

const geometryOf = (
  bars: readonly Point[],
  kind: ChartKind,
  base: number | null,
  candles: number
): Geometry => {
  const points = kind === "candles" ? merge(bars, candles) : bars;
  const count = points.length;
  const along = base === null ? [] : [base];
  const low = Math.min(
    ...points.map((bar) => (kind === "candles" ? bar.low : bar.close)),
    ...along
  );
  const high = Math.max(
    ...points.map((bar) => (kind === "candles" ? bar.high : bar.close)),
    ...along
  );
  const y = (price: number) =>
    high === low
      ? SIZE / 2
      : round(SIZE - EDGE - ((price - low) / (high - low)) * (SIZE - 2 * EDGE));
  // Evenly, not by time: nights and weekends have no bars.
  const lineX = (index: number) =>
    count === 1 ? SIZE / 2 : round((index / (count - 1)) * SIZE);
  const candleX = (index: number) => round(((index + 0.5) / count) * SIZE);
  return {
    lines: priceLines(low, high),
    points,
    startX: (index: number) =>
      kind === "candles" ? round((index / count) * SIZE) : lineX(index),
    x: kind === "candles" ? candleX : lineX,
    y,
  };
};

/**
 * Each in the colour of its own bar, whichever way the whole of it went. They are drawn again only
 * when the bars change, not for every move of the pointer.
 */
const Candles = memo(({ geometry }: { geometry: Geometry }) => {
  const { points, x, y } = geometry;
  const half = (SIZE / points.length) * 0.3;
  const placed = points.map((bar, index) => ({ bar, index }));
  const sides = [
    {
      className: "text-chart-1",
      key: "up",
      some: placed.filter(({ bar }) => bar.close >= bar.open),
    },
    {
      className: "text-destructive",
      key: "down",
      some: placed.filter(({ bar }) => bar.close < bar.open),
    },
  ];

  return sides.map(({ className, key, some }) => (
    <g key={key} className={className}>
      <path
        d={some
          .map(({ bar, index }) => `M${x(index)} ${y(bar.high)}V${y(bar.low)}`)
          .join("")}
        stroke="currentColor"
        strokeWidth="1.25"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={some
          .map(({ bar: { close, open }, index }) => {
            const top = y(Math.max(open, close));
            // One that ends where it began is still a line.
            const height = Math.max(0.4, y(Math.min(open, close)) - top);
            return `M${round(x(index) - half)} ${top}h${round(half * 2)}v${round(height)}h${-round(half * 2)}z`;
          })
          .join("")}
        fill="currentColor"
      />
    </g>
  ));
});
Candles.displayName = "Candles";

/** What is pointed at, written above the chart at the same place across. */
const Reading = ({
  bar,
  kind,
  left,
  range,
}: {
  bar: Point;
  kind: ChartKind;
  left: number;
  range: Range;
}) => {
  const { figures, when } = readingOf(bar, kind, range);

  return (
    <p
      // Moved by as much of its own width as it is across: it ends where the chart does.
      style={{ left: `${left}%`, transform: `translateX(-${left}%)` }}
      className="pointer-events-none absolute bottom-1 flex w-max max-w-full flex-wrap gap-x-3 rounded-md bg-foreground px-2.5 py-1 text-xs whitespace-nowrap text-background tabular-nums lg:@sm:text-sm"
    >
      <span className="opacity-70">{when}</span>
      {figures.map(({ name, text }) => (
        <span key={name} className="font-medium">
          {name && <span className="font-normal opacity-70">{name} </span>}
          {text}
        </span>
      ))}
    </p>
  );
};

export const LargeChart = ({
  bars,
  base,
  className,
  id,
  kind,
  move,
  range,
  room,
}: {
  bars: readonly Point[];
  /** The price the change is counted from, drawn as a dashed line. */
  base: number | null;
  className?: string;
  /** Of what the keyboard reads the chart with. */
  id?: string | undefined;
  kind: ChartKind;
  move: Move;
  range: Range;
  room: keyof typeof ROOM;
}) => {
  const most = ROOM[room];
  const geometry = useMemo(
    () => geometryOf(bars, kind, base, most.candles),
    [bars, base, kind, most]
  );
  const { lines, points, startX, x, y } = geometry;
  const levels = useMemo(
    () => points.map(({ close }) => y(close)),
    [points, y]
  );
  const [pointed, setPointed] = useState<number | null>(null);
  const last = points.length - 1;
  // What was pointed at in a longer chart may not be in this one.
  const at = pointed !== null && pointed <= last ? pointed : null;
  const shown = points[at ?? last];
  const named = WITHIN_A_DAY.includes(range);
  const lastLabel = named ? most.lastLabelBeforePlace : most.lastLabel;
  const labels = useMemo(
    () => timeLabels(points, range, most.labels),
    [most, points, range]
  ).filter(({ start }) => startX(start) <= lastLabel);

  const areaRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLSpanElement>(null);
  const onPoint = useCallback(
    (clientX: number | null) => {
      if (clientX === null || !areaRef.current) {
        setPointed(null);
        return;
      }
      const { left, width } = areaRef.current.getBoundingClientRect();
      const across = (clientX - left) / width;
      const index =
        kind === "candles"
          ? Math.floor(across * points.length)
          : Math.round(across * last);
      setPointed(Math.min(last, Math.max(0, index)));
    },
    [kind, last, points.length]
  );
  useHoldToRead(areaRef, onPoint);
  const reading = shown ? readingOf(shown, kind, range) : undefined;

  return (
    <div className={cn("@container flex min-h-0 flex-col", className)}>
      {/* In a large window by the chart's own width: the first page has a phone drawn in one. */}
      <div className="relative h-11 shrink-0 max-[22.5rem]:h-15 lg:@max-xs:h-15 lg:@sm:mr-16 lg:@sm:h-9">
        {at !== null && shown && (
          <Reading bar={shown} kind={kind} left={x(at)} range={range} />
        )}
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1 rounded-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
          {lines.map(({ price }) => (
            <span
              key={price}
              style={{ top: `${y(price)}%` }}
              className="absolute inset-x-0 border-t border-dashed border-foreground/15"
            />
          ))}
          {base !== null && (
            <span
              style={{ top: `${y(base)}%` }}
              className="absolute inset-x-0 border-t border-dashed border-foreground/45"
            />
          )}
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            preserveAspectRatio="none"
            className={cn(
              "absolute inset-0 size-full transition-colors duration-250 motion-reduce:transition-none",
              toneOf(move)
            )}
          >
            {kind === "line" ? (
              <Curve
                endRef={endRef}
                levels={levels}
                move={move}
                range={range}
                width={2}
              />
            ) : (
              <Candles geometry={geometry} />
            )}
          </svg>
          {at !== null && (
            <span
              style={{ left: `${x(at)}%` }}
              className="absolute inset-y-0 w-px bg-foreground/35"
            />
          )}
          {kind === "line" && shown && (
            <span
              // The line moves it while it bends, unless it is where someone points.
              ref={at === null ? endRef : undefined}
              style={{
                left: `${x(at ?? last)}%`,
                top: `${y(shown.close)}%`,
              }}
              className={cn(
                "absolute size-2.5 -translate-1/2 rounded-full bg-current ring-3 ring-card",
                toneOf(move)
              )}
            />
          )}
          {/* Unseen: the keyboard and screen readers read a point with it, by the arrow keys. */}
          <input
            id={id}
            type="range"
            min={0}
            max={last}
            value={at ?? last}
            aria-label="A point on the chart"
            aria-valuetext={
              reading &&
              [
                reading.when,
                ...reading.figures.map(({ name, text }) =>
                  `${name} ${text}`.trim()
                ),
              ].join(", ")
            }
            onChange={({ target }) => {
              setPointed(target.valueAsNumber);
            }}
            onBlur={() => {
              setPointed(null);
            }}
            // Whoever comes to it from further down gets to see the price above it too. With more than
            // there is above it, the page would move as well.
            className="absolute inset-0 m-0 size-full scroll-mt-48 opacity-0"
          />
          {/* Over all of it, for a pointer. An input would keep a finger from scrolling sideways. */}
          <div
            ref={areaRef}
            className="absolute inset-0 cursor-crosshair select-none [-webkit-touch-callout:none]"
          />
        </div>
        <div
          aria-hidden="true"
          className="relative w-16 shrink-0 text-xs text-muted-foreground tabular-nums"
        >
          {lines.map(({ price, text }) => (
            <span
              key={price}
              style={{ top: `${y(price)}%` }}
              className="absolute right-0 -translate-y-1/2"
            >
              {text}
            </span>
          ))}
        </div>
      </div>
      <div className="relative h-7 shrink-0 text-xs text-muted-foreground">
        <div aria-hidden="true" className="absolute inset-0 right-16">
          {labels.map(({ start, text }) => (
            <span
              key={start}
              style={{ left: `${startX(start)}%` }}
              className="absolute bottom-0 whitespace-nowrap"
            >
              {text}
            </span>
          ))}
        </div>
        {named && <p className="absolute right-0 bottom-0">New York time</p>}
      </div>
    </div>
  );
};
