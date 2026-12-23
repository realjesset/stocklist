import { cn } from "cn";

import { figuresOf } from "../holdings";
import type { Holding } from "../holdings";
import { dollarsOf } from "./axes";

/** The price the change is counted from: yesterday's last on a day, the first of a longer range. */
export const baseOf = ({ bars, range, snapshot }: Holding) =>
  range === "1D"
    ? (snapshot?.previousClose ?? null)
    : (bars?.at(0)?.open ?? null);

/** A few prices from the large chart, in a line of text under it. */
export const Facts = ({
  className,
  holding,
}: {
  className?: string;
  holding: Holding;
}) => {
  const { range } = holding;
  const { bars } = figuresOf(holding);
  if (!bars || bars.length === 0) {
    return null;
  }
  const base = baseOf(holding);
  const facts = [
    { name: "Highest", price: Math.max(...bars.map(({ high }) => high)) },
    { name: "Lowest", price: Math.min(...bars.map(({ low }) => low)) },
  ];

  return (
    <dl
      className={cn(
        "flex max-w-full flex-wrap items-baseline gap-x-6 gap-y-1 text-sm",
        className
      )}
    >
      {base !== null && (
        <div className="flex items-baseline gap-2">
          <dt className="flex items-baseline gap-2 text-muted-foreground">
            {/* The same dashes as the line across the chart. */}
            <span
              aria-hidden="true"
              className="w-6 self-center border-t border-dashed border-foreground/45"
            />
            {range === "1D" ? "Previous close" : "Started at"}
          </dt>
          <dd className="font-medium tabular-nums">{dollarsOf(base)}</dd>
        </div>
      )}
      {facts.map(({ name, price }) => (
        <div key={name} className="flex items-baseline gap-2">
          <dt className="text-muted-foreground">{name}</dt>
          <dd className="font-medium tabular-nums">{dollarsOf(price)}</dd>
        </div>
      ))}
    </dl>
  );
};
