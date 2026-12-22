import type { AlpacaTrade } from "./schema";

// Trades printed at a price that is not the market's (odd lots, average price, next day...).
// Alpaca keeps them out of its bars and latest-trade endpoints, but its stream sends them.
// https://docs.alpaca.markets/us/docs/market-data-faq
const EXCLUDED = new Set("CHIMNPQRUVWZ479");

/** Whether the trade sets the stock's price, by the rules of Alpaca's minute bars. */
export const setsPrice = ({ c, z }: AlpacaTrade) =>
  !(c ?? []).some(
    (flag) =>
      EXCLUDED.has(flag) ||
      // These two mean different things per tape.
      (flag === "B" && z !== "C") ||
      (flag === "G" && z === "C")
  );
