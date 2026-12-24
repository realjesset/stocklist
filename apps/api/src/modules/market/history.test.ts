import { describe, expect, test } from "bun:test";

import { market } from ".";
import type {
  MarketDataProvider,
  StockHistory,
} from "../../providers/contract";
import { ProviderError } from "../../providers/error";

const AAPL: StockHistory = {
  bars: [
    { close: 341.54, high: 345.62, low: 340.72, open: 345.03, time: 1 },
    { close: 342.43, high: 343.11, low: 340.38, open: 342.47, time: 2 },
  ],
  symbol: "AAPL",
  until: 3,
};

type GetHistory = MarketDataProvider["getHistory"];

const answerWith = (stocks: StockHistory[]) => async () =>
  await Promise.resolve(stocks);
const nothing = async () => await Promise.resolve([]);

/** The API's market routes over a provider that only has a history. */
const serve = (getHistory: GetHistory) => {
  const asked: Parameters<GetHistory>[] = [];
  const provider: MarketDataProvider = {
    getHistory: async (symbols, range) => {
      asked.push([symbols, range]);
      return await getHistory(symbols, range);
    },
    getNews: async () =>
      await Promise.resolve({ articles: [], nextCursor: null }),
    getSnapshots: nothing,
    listStocks: nothing,
    maxLiveSymbols: 0,
    openTradeStream: () => {
      throw new Error("No route here opens a stream");
    },
  };
  const app = market(provider, nothing);
  return {
    asked,
    get: async (query: string) => {
      const response = await app.handle(
        new Request(`http://localhost/history?${query}`)
      );
      const body: unknown = await response.json();
      return { body, status: response.status };
    },
  };
};

describe("GET /history", () => {
  test("answers with the range and the bars of each stock", async () => {
    const { asked, get } = serve(answerWith([AAPL]));

    expect(await get("symbols=AAPL&range=3M")).toEqual({
      body: { range: "3M", stocks: [AAPL] },
      status: 200,
    });
    expect(asked).toEqual([[["AAPL"], "3M"]]);
  });

  test("asks the provider for each symbol once", async () => {
    const { asked, get } = serve(nothing);

    const { body, status } = await get("symbols=AAPL,MSFT,AAPL&range=1W");
    expect({ body, status }).toEqual({
      body: { range: "1W", stocks: [] },
      status: 200,
    });
    expect(asked).toEqual([[["AAPL", "MSFT"], "1W"]]);
  });

  test("turns down a request it cannot read, without asking the provider", async () => {
    const { asked, get } = serve(answerWith([AAPL]));
    const tooMany = Array.from({ length: 201 }, (_, at) => `S${at}`).join(",");
    const queries = [
      "symbols=AAPL&range=2W",
      "range=3M",
      "symbols=aapl&range=3M",
      "symbols=AAPL,&range=3M",
      `symbols=${tooMany}&range=3M`,
    ];

    const answers = await Promise.all(
      queries.map(async (query) => {
        const { status } = await get(query);
        return { query, status };
      })
    );
    expect(answers).toEqual(queries.map((query) => ({ query, status: 422 })));
    expect(asked).toEqual([]);
  });

  test("passes on why the provider failed", async () => {
    const { get } = serve(
      async () =>
        await Promise.reject(
          new ProviderError("rate_limited", "No requests left")
        )
    );

    expect(await get("symbols=AAPL&range=3M")).toEqual({
      body: { code: "rate_limited", message: "No requests left" },
      status: 429,
    });
  });
});
