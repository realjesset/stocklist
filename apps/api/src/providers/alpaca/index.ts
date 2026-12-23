import type { MarketDataPlugin } from "../contract";
import { getHistory, getNews, getSnapshots, listStocks } from "./rest";
import { openTradeStream } from "./stream";

/** US stocks from Alpaca's free Basic plan. Live prices are trades on the IEX exchange only. */
export const alpaca: MarketDataPlugin = () => ({
  maxLiveSymbols: 30,
  listStocks,
  getHistory,
  getSnapshots,
  getNews,
  openTradeStream,
});
