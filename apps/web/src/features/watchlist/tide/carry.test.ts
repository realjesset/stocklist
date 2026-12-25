import { describe, expect, test } from "bun:test";

import type { View } from "@/features/stock/view";

import { carriedBack } from "./carry";

const before: View = { chart: "line", range: "1D" };

describe("carriedBack", () => {
  test("keeps the range chosen beside an open stock when going back closes it", () => {
    // Opened on 1D, set to 1Y beside the chart, then closed: the step back still says 1D.
    const open: View = { ...before, range: "1Y", stock: "AAPL" };

    expect(carriedBack(open, before)).toEqual({ chart: "line", range: "1Y" });
  });

  test("keeps the kind of chart as well", () => {
    const open: View = { ...before, chart: "candles", stock: "AAPL" };

    expect(carriedBack(open, before)).toEqual({
      chart: "candles",
      range: "1D",
    });
  });

  test("leaves a stock alone that closes as it was opened", () => {
    expect(carriedBack({ ...before, stock: "AAPL" }, before)).toBeUndefined();
  });

  test("leaves another range alone while no stock was open, or one still is", () => {
    const later: View = { ...before, range: "1Y" };

    expect(carriedBack(before, later)).toBeUndefined();
    expect(
      carriedBack({ ...before, stock: "AAPL" }, { ...later, stock: "AAPL" })
    ).toBeUndefined();
    expect(
      carriedBack({ ...before, stock: "AAPL" }, { ...later, stock: "MSFT" })
    ).toBeUndefined();
  });
});
