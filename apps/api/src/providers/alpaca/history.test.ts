import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  spyOn,
  test,
} from "bun:test";

import { getHistory } from "./history";

/*
 * The history as Alpaca's plugin reads it, with Alpaca itself stood in for. What it keeps, it
 * keeps for as long as the tests run: every test asks for symbols of its own.
 */

interface AlpacaPage {
  bars: Record<
    string,
    { c: number; h: number; l: number; o: number; t: string }[]
  >;
  next_page_token: string | null;
}

const bar = (day: string, close: number) => ({
  c: close,
  h: close + 1,
  l: close - 1,
  o: close - 0.5,
  t: `${day}T05:00:00Z`,
});

/** The requests for bars that reached Alpaca, as their queries. */
let asked: URLSearchParams[] = [];
let answer: (query: URLSearchParams) => AlpacaPage = () => ({
  bars: {},
  next_page_token: null,
});

const fetching = spyOn(globalThis, "fetch");

/** Alpaca's keys as they were: the other tests in this process get them back. */
const keys = {
  id: Bun.env.ALPACA_API_KEY_ID,
  secret: Bun.env.ALPACA_API_SECRET_KEY,
};

/** A `fetch` that answers every address by itself. */
const answering = (respond: (url: URL) => Response): typeof fetch =>
  Object.assign(
    async (input: string | URL | Request) =>
      await Promise.resolve(
        respond(new URL(input instanceof Request ? input.url : input))
      ),
    {
      preconnect: () => {
        // Nothing here connects ahead.
      },
    }
  );

beforeEach(() => {
  asked = [];
  Bun.env.ALPACA_API_KEY_ID = "key";
  Bun.env.ALPACA_API_SECRET_KEY = "secret";
  fetching.mockImplementation(
    answering((url) => {
      if (url.pathname === "/v2/calendar") {
        return Response.json([]);
      }
      asked.push(url.searchParams);
      return Response.json(answer(url.searchParams));
    })
  );
});

afterEach(() => {
  fetching.mockReset();
});

afterAll(() => {
  fetching.mockRestore();
  if (keys.id === undefined) {
    delete Bun.env.ALPACA_API_KEY_ID;
  } else {
    Bun.env.ALPACA_API_KEY_ID = keys.id;
  }
  if (keys.secret === undefined) {
    delete Bun.env.ALPACA_API_SECRET_KEY;
  } else {
    Bun.env.ALPACA_API_SECRET_KEY = keys.secret;
  }
});

/** Two days of bars for every symbol that is asked for. */
const twoDaysEach = (query: URLSearchParams): AlpacaPage => ({
  bars: Object.fromEntries(
    (query.get("symbols") ?? "")
      .split(",")
      .map((symbol) => [
        symbol,
        [bar("2026-12-22", 100), bar("2026-12-23", 101)],
      ])
  ),
  next_page_token: null,
});

describe("the history of three months", () => {
  test("is daily bars with their times, oldest first", async () => {
    answer = twoDaysEach;
    const before = Date.now();

    const [history] = await getHistory(["DAY1"], "3M");

    expect(history?.symbol).toBe("DAY1");
    expect(history?.bars).toEqual([
      {
        close: 100,
        high: 101,
        low: 99,
        open: 99.5,
        time: Date.parse("2026-12-22T05:00:00Z"),
      },
      {
        close: 101,
        high: 102,
        low: 100,
        open: 100.5,
        time: Date.parse("2026-12-23T05:00:00Z"),
      },
    ]);
    // The free plan's prices end a quarter of an hour ago, and so do the bars.
    expect(history?.until).toBeLessThan(before - 15 * 60_000);
    expect(asked.map((query) => query.get("timeframe"))).toEqual(["1Day"]);
  });

  test("is kept: Alpaca is asked once, and later only for symbols that are new", async () => {
    answer = twoDaysEach;

    await getHistory(["KEPT1", "KEPT2"], "3M");
    const again = await getHistory(["KEPT2", "KEPT3"], "3M");

    expect(again.map(({ symbol }) => symbol)).toEqual(["KEPT2", "KEPT3"]);
    expect(asked.map((query) => query.get("symbols"))).toEqual([
      "KEPT1,KEPT2",
      "KEPT3",
    ]);
  });

  test("is kept for each range by itself", async () => {
    answer = twoDaysEach;

    await getHistory(["RANGE1"], "3M");
    await getHistory(["RANGE1"], "1M");
    await getHistory(["RANGE1"], "3M");

    expect(asked).toHaveLength(2);
  });

  test("is read to the last page", async () => {
    answer = (query) =>
      query.get("page_token") === "more"
        ? { bars: { PAGE1: [bar("2026-12-23", 101)] }, next_page_token: null }
        : {
            bars: { PAGE1: [bar("2026-12-22", 100)] },
            next_page_token: "more",
          };

    const [history] = await getHistory(["PAGE1"], "3M");

    expect(history?.bars.map(({ close }) => close)).toEqual([100, 101]);
    expect(asked.map((query) => query.get("page_token"))).toEqual([
      null,
      "more",
    ]);
  });

  test("leaves out a symbol without bars, and does not ask for it again", async () => {
    const some: AlpacaPage = {
      bars: { NONE1: [], SOME1: [bar("2026-12-23", 101)] },
      next_page_token: null,
    };
    const none: AlpacaPage = { bars: {}, next_page_token: null };
    answer = (query) =>
      query.get("symbols")?.includes("SOME1") === true ? some : none;

    const first = await getHistory(["SOME1", "NONE1", "NONE2"], "3M");
    const second = await getHistory(["NONE1", "NONE2"], "3M");

    expect(first.map(({ symbol }) => symbol)).toEqual(["SOME1"]);
    expect(second).toEqual([]);
    expect(asked).toHaveLength(1);
  });

  test("is not kept when Alpaca fails", async () => {
    fetching.mockImplementationOnce(
      answering(() => new Response("Too many", { status: 429 }))
    );
    answer = twoDaysEach;

    await expect(getHistory(["FAIL1"], "3M")).rejects.toMatchObject({
      code: "rate_limited",
    });
    const [history] = await getHistory(["FAIL1"], "3M");
    expect(history?.bars).toHaveLength(2);
  });
});
