import { describe, expect, test } from "bun:test";

import { TUNING } from "@/lib/effects/tuning";

import { audition } from "./audition";

const { bailMs, highMs, midMs, take, warm } = TUNING.audition;

/** Auditions a device whose draws take these times, the last of them for every draw after. */
const run = (costs: readonly number[]) => {
  let draws = 0;
  const tier = audition(() => {
    const cost = costs[Math.min(draws, costs.length - 1)] ?? 0;
    draws += 1;
    return cost;
  });
  return { draws, tier };
};

const warmDraws = (cost: number) => Array.from({ length: warm }, () => cost);

describe("an audition", () => {
  test("goes by the quickest of the timed draws", () => {
    expect(run([highMs]).tier).toBe("high");
    expect(run([highMs + 1]).tier).toBe("mid");
    expect(run([midMs]).tier).toBe("mid");
    expect(run([midMs + 1]).tier).toBe("low");
    expect(run([...warmDraws(5), 25, 9, 25, 25]).tier).toBe("high");
  });

  test("holds no slow start against a fast device", () => {
    // A phone's GPU wakes up over its first draws: far over the limit, then fast.
    const { draws, tier } = run([...warmDraws(bailMs * 3), 6]);
    expect(tier).toBe("high");
    expect(draws).toBe(warm + take);
  });

  test("takes one slow draw for a hiccup", () => {
    expect(run([...warmDraws(5), bailMs + 40, 8, 8, 8]).tier).toBe("high");
  });

  test("stops at two slow draws in a row once it times them: that is the device", () => {
    const { draws, tier } = run([bailMs + 40]);
    expect(tier).toBe("low");
    expect(draws).toBe(warm + 2);
  });
});
