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
        "grid shrink-0 place-items-center rounded-full bg-[#ffe040] font-heading text-xs font-extrabold text-[#1b1712]",
        className
      )}
    >
      {symbol.slice(0, 4)}
    </span>
  ) : (
    <StockLogo symbol={symbol} className={cn("rounded-full", className)} />
  );
