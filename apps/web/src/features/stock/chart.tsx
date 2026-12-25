import { cn } from "cn";
import { useMemo } from "react";

import type { Bar, Range } from "@/lib/api/queries";
import { toneOf } from "@/lib/stocks/figures";
import type { Move } from "@/lib/stocks/figures";

import { Curve } from "./curve";
import type { Point } from "./figures";
import type { ChartKind } from "./view";

/*
 * A chart without axes, stretched over whatever box it is put in. It is drawn on a square of 100
 * by 100, and lines keep their width: nothing has to be measured.
 */

const SIZE = 100;
/** Kept free above and below, for the width of the line. */
const EDGE = 4;

const FADES: readonly Move[] = [
  { dir: "up", text: "" },
  { dir: "down", text: "" },
  { dir: "flat", text: "" },
];

/** The shading under the lines, which all charts share. Goes on the page once. */
export const ChartDefs = () => (
  <svg aria-hidden="true" width="0" height="0" className="absolute">
    <defs>
      {FADES.map((move) => (
        <linearGradient
          key={move.dir}
          id={`chart-fade-${move.dir}`}
          x1="0"
          x2="0"
          y1="0"
          y2="1"
          className={toneOf(move)}
        >
          <stop offset="0" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      ))}
    </defs>
  </svg>
);

const round = (value: number) => Math.round(value * 100) / 100;

/** Prices to places in the box, the highest at its top. */
const scaleOf = (lows: readonly number[], highs: readonly number[]) => {
  const low = Math.min(...lows);
  const spread = Math.max(...highs) - low;
  return (price: number) =>
    spread === 0
      ? SIZE / 2
      : round(SIZE - EDGE - ((price - low) / spread) * (SIZE - 2 * EDGE));
};

const Line = ({
  bars,
  move,
  range,
}: {
  bars: readonly Bar[];
  move: Move;
  range: Range;
}) => {
  const levels = useMemo(() => {
    const closes = bars.map(({ close }) => close);
    return closes.map(scaleOf(closes, closes));
  }, [bars]);

  return <Curve levels={levels} move={move} range={range} width={1.75} />;
};

/** Puts neighbours together until there are few enough to tell apart. */
export const merge = (
  bars: readonly Point[],
  most: number
): readonly Point[] => {
  const size = Math.ceil(bars.length / most);
  if (size <= 1) {
    return bars;
  }
  return bars.flatMap((first, index) => {
    if (index % size !== 0) {
      return [];
    }
    const group = bars.slice(index, index + size);
    const last = group.at(-1);
    if (last === undefined || last === first) {
      return [first];
    }
    return [
      {
        close: last.close,
        high: Math.max(...group.map(({ high }) => high)),
        low: Math.min(...group.map(({ low }) => low)),
        open: first.open,
        time: first.time,
        until: last.time,
      },
    ];
  });
};

/** Each in the colour of its own bar, whichever way the whole of it went. */
const Candles = ({ bars, most }: { bars: readonly Bar[]; most: number }) => {
  const candles = merge(bars, most);
  const y = scaleOf(
    candles.map(({ low }) => low),
    candles.map(({ high }) => high)
  );
  const step = SIZE / candles.length;
  const half = step * 0.32;
  const draw = (some: readonly { bar: Bar; index: number }[]) => ({
    bodies: some
      .map(({ bar: { close, open }, index }) => {
        const top = y(Math.max(open, close));
        // One that ends where it began is still a line.
        const height = Math.max(1.5, y(Math.min(open, close)) - top);
        const left = round((index + 0.5) * step - half);
        return `M${left} ${top}h${round(half * 2)}v${round(height)}h${-round(half * 2)}z`;
      })
      .join(""),
    wicks: some
      .map(
        ({ bar: { high, low }, index }) =>
          `M${round((index + 0.5) * step)} ${y(high)}V${y(low)}`
      )
      .join(""),
  });
  const placed = candles.map((bar, index) => ({ bar, index }));
  const sides = [
    {
      className: "text-chart-1",
      key: "up",
      ...draw(placed.filter(({ bar }) => bar.close >= bar.open)),
    },
    {
      className: "text-destructive",
      key: "down",
      ...draw(placed.filter(({ bar }) => bar.close < bar.open)),
    },
  ];

  return sides.map(({ bodies, className, key, wicks }) => (
    <g key={key} className={className}>
      <path
        d={wicks}
        stroke="currentColor"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
      <path d={bodies} fill="currentColor" />
    </g>
  ));
};

/** The figures beside it say what it shows, so it is hidden from screen readers. */
export const Chart = ({
  bars,
  className,
  kind,
  most = 24,
  move,
  range,
}: {
  bars: readonly Bar[];
  className?: string;
  kind: ChartKind;
  /** The most candles there is room for. */
  most?: number;
  move: Move;
  /** What the bars cover. */
  range: Range;
}) => (
  <svg
    aria-hidden="true"
    viewBox={`0 0 ${SIZE} ${SIZE}`}
    preserveAspectRatio="none"
    className={cn("block overflow-visible", toneOf(move), className)}
  >
    {kind === "line" ? (
      <Line bars={bars} move={move} range={range} />
    ) : (
      <Candles bars={bars} most={most} />
    )}
  </svg>
);
