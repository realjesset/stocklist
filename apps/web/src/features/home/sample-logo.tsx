import { cn } from "cn";

import { StockLogo } from "@/components/stock-logo";

export const dollars = new Intl.NumberFormat("en-US", {
  currency: "USD",
  style: "currency",
});

/** The company's logo. A joke has no company, and none is asked for. */
export const SampleLogo = ({
  className,
  joke,
  symbol,
}: {
  className?: string;
  joke: boolean;
  symbol: string;
}) =>
  joke ? (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-xl bg-secondary font-heading text-xs font-semibold text-secondary-foreground orbit:rounded-full orbit:bg-[#ffe040] orbit:font-extrabold orbit:text-[#1b1712]",
        className
      )}
    >
      {symbol.slice(0, 4)}
    </span>
  ) : (
    <StockLogo
      symbol={symbol}
      className={cn("orbit:rounded-full", className)}
    />
  );
