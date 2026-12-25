import { describe, expect, test } from "bun:test";

import { readingOf } from "./axes";
import { merge } from "./chart";

const bar = (day: string, close: number) => ({
  close,
  high: close + 1,
  low: close - 1,
  open: close,
  time: Date.parse(`${day}T15:00:00Z`),
});

const OCTOBER = bar("2026-10-01", 340);
const NOVEMBER = bar("2026-11-02", 354);
const DECEMBER = bar("2026-12-01", 344.7);

describe("a candle that stands for several bars", () => {
  const [first = OCTOBER, second = OCTOBER] = merge(
    [OCTOBER, NOVEMBER, DECEMBER],
    2
  );

  test("is read out with the first and the last of them", () => {
    const { figures, when } = readingOf(first, "candles", "5Y");
    expect(when).toMatch(/^October\s–\sNovember 2026$/u);
    expect(figures.at(-1)).toEqual({ name: "Close", text: "$354.00" });
  });

  test("goes from the first open to the last close", () => {
    expect(first).toMatchObject({ close: 354, high: 355, low: 339, open: 340 });
  });

  test("is the bar itself when it is left over alone", () => {
    expect(second).toBe(DECEMBER);
    expect(readingOf(second, "candles", "5Y").when).toBe("December 2026");
  });
});

test("the last trade keeps its own words among candles that are put together", () => {
  const trade = { ...bar("2026-12-24", 345), isLastTrade: true };
  const [, last = OCTOBER] = merge([OCTOBER, NOVEMBER, trade], 2);
  expect(readingOf(last, "candles", "5Y").when).toStartWith("Last trade");
});
