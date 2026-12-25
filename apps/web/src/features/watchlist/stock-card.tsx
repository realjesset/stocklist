import { StockLogo } from "@/components/stock-logo";
import { useFigures } from "@/features/stock/figures";
import type { Holding } from "@/features/stock/stocks";
import type { ChartKind } from "@/features/stock/view";

import { PriceAndMove, SmallChart } from "./row-parts";

/** The most candles that can be told apart in a chart this small. */
const MOST_CANDLES = 14;

/** A stock in one row: what it is, a small chart of how it went, and what it costs. */
export const StockCard = ({
  kind,
  name,
  near,
  onChoose,
  symbol,
  ...asked
}: Holding & {
  kind: ChartKind;
  near: boolean;
  onChoose: (symbol: string) => void;
}) => {
  const figures = useFigures({ ...asked, symbol });

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={(event) => {
        // Safari does not focus a button that is pressed, and the drawer gives the focus back.
        event.currentTarget.focus();
        onChoose(symbol);
      }}
      className="flex min-h-15.5 w-full items-center gap-3 rounded-[inherit] px-3 py-2.5 text-left outline-hidden transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-muted motion-reduce:transition-none"
    >
      <StockLogo symbol={symbol} className="size-10" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-heading leading-tight font-semibold">
          {symbol}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {name}
        </span>
      </span>
      <SmallChart
        figures={figures}
        kind={kind}
        most={MOST_CANDLES}
        near={near}
        range={asked.range}
        className="w-18 max-[22.5rem]:w-12"
      />
      <PriceAndMove figures={figures} className="min-w-18" />
    </button>
  );
};
