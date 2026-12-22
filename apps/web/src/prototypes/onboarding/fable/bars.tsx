import { cn } from "cn";

import type { Stock } from "../data";
import { moveOf } from "./model";
import type { Move } from "./model";

const TONES: Record<Move["dir"], string> = {
  down: "text-destructive",
  flat: "text-muted-foreground",
  up: "text-chart-1",
};

export const toneOf = ({ dir }: Move) => TONES[dir];

const Bar = ({
  from,
  move,
  to,
}: {
  /** Marks the bar that a stock row's own bar starts from. */
  from?: string;
  move: Move;
  /** Marks a stock row's own bar. */
  to?: string;
}) => (
  <span
    data-bar-from={from}
    data-bar-to={to}
    data-dir={move.dir}
    data-level={move.level}
    className={cn("fable-bar", toneOf(move))}
  />
);

/**
 * A category as its stocks: one bar for each, most important first. It is a picture of what
 * the words beside it say, so it is hidden from assistive technology.
 */
export const Strip = ({
  className,
  flip,
  lit,
  scope,
  stocks,
}: {
  className?: string;
  /** The name it keeps across a step change, so that it can be carried over. */
  flip?: string;
  /** With it, the bars of every other stock are drawn in outline. */
  lit?: ReadonlySet<string>;
  /** With it, each bar can be found by the stock row that comes out of it. */
  scope?: string;
  stocks: readonly Stock[];
}) => (
  <span
    aria-hidden="true"
    data-flip={flip}
    className={cn("fable-strip text-muted-foreground", className)}
  >
    {stocks.map((stock) => (
      <span
        key={stock.symbol}
        data-dim={lit && !lit.has(stock.symbol) ? "" : undefined}
        className="fable-cell"
      >
        <Bar
          move={moveOf(stock)}
          from={scope === undefined ? undefined : `${scope}:${stock.symbol}`}
        />
      </span>
    ))}
  </span>
);

/** One stock's bar on a short piece of the line, for its row. */
export const SoloBar = ({ move, to }: { move: Move; to?: string }) => (
  <span aria-hidden="true" className="fable-solo text-muted-foreground">
    <span data-fade="" className="fable-line" />
    <span className="fable-cell">
      <Bar move={move} to={to} />
    </span>
  </span>
);
