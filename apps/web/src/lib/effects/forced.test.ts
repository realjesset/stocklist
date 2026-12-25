import { describe, expect, test } from "bun:test";

import { resolveForced } from "./forced";
import type { EffectTier } from "./forced";
import { gradeLower, gradeMeasured, startGrade } from "./quality";

const TIERS: readonly EffectTier[] = ["high", "mid", "low"];

describe("what the address asks for", () => {
  test("holds, and is remembered for the session", () => {
    for (const tier of TIERS) {
      expect(resolveForced(tier, null)).toEqual({ forced: tier, save: tier });
    }
  });

  test("goes before what the session remembers", () => {
    expect(resolveForced("low", "high")).toEqual({
      forced: "low",
      save: "low",
    });
  });

  test("still holds on the pages after it, where the address no longer says so", () => {
    expect(resolveForced(null, "mid")).toEqual({
      forced: "mid",
      save: undefined,
    });
  });

  test("is let go of with auto", () => {
    expect(resolveForced("auto", "low")).toEqual({
      forced: undefined,
      save: null,
    });
  });

  test("is nothing when it is no tier, nor is what the session holds then", () => {
    for (const asked of ["", "HIGH", "best", "0"]) {
      expect(resolveForced(asked, null).forced).toBeUndefined();
      expect(resolveForced(asked, "mid").forced).toBe("mid");
    }
    expect(resolveForced(null, "best").forced).toBeUndefined();
    expect(resolveForced(null, null)).toEqual({
      forced: undefined,
      save: undefined,
    });
  });
});

describe("a tier that is held", () => {
  test("is where the visit starts, whatever the device lets expect", () => {
    for (const tier of TIERS) {
      expect(startGrade(tier, { suspect: true, tier: "high" })).toEqual({
        forced: true,
        suspect: false,
        tier,
      });
    }
  });

  test("stays when the device is slow, and when it was measured before it showed", () => {
    for (const tier of TIERS) {
      const held = startGrade(tier, { suspect: false, tier: "high" });
      expect(gradeLower(held, false)).toBe(held);
      expect(gradeLower(held, true)).toBe(held);
      for (const measured of TIERS) {
        expect(gradeMeasured(held, measured)).toBe(held);
      }
    }
  });
});

describe("a tier that is not held", () => {
  test("starts where the device lets expect, a suspect to be measured", () => {
    expect(startGrade(undefined, { suspect: true, tier: "high" })).toEqual({
      forced: false,
      suspect: true,
      tier: "high",
    });
  });

  test("is what was measured before the first frame, and no suspect after that", () => {
    const start = startGrade(undefined, { suspect: true, tier: "high" });
    expect(gradeMeasured(start, "high")).toEqual({
      forced: false,
      suspect: false,
      tier: "high",
    });
    expect(gradeMeasured(start, "low").tier).toBe("low");
  });

  test("steps down one tier at a time, and not below the lowest", () => {
    const high = startGrade(undefined, { suspect: false, tier: "high" });
    const mid = gradeLower(high, false);
    const low = gradeLower(mid, false);
    expect([mid.tier, low.tier]).toEqual(["mid", "low"]);
    expect(gradeLower(low, false)).toBe(low);
  });

  test("steps down to the lowest at once when it was severe", () => {
    const high = startGrade(undefined, { suspect: false, tier: "high" });
    expect(gradeLower(high, true).tier).toBe("low");
  });
});
