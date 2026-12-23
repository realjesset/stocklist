import { describe, expect, test } from "bun:test";

import { chooseStart, parseKept } from "./quality";

const MINUTE = 60_000;
const NOW = 1_800_000_000_000;

describe("the hints", () => {
  test("a good device starts high, and so does one that tells nothing", () => {
    for (const hints of [
      { cores: 8, memory: 8 },
      { cores: 4, memory: undefined },
      { cores: 0, memory: undefined },
    ]) {
      const { suspect, tier } = chooseStart(undefined, hints, NOW);
      expect({ suspect, tier }).toEqual({ suspect: false, tier: "high" });
    }
  });

  test("poor ones make a suspect, which starts high as well", () => {
    for (const hints of [
      { cores: 8, memory: 4 },
      { cores: 2, memory: undefined },
      { cores: 1, memory: 0.25 },
    ]) {
      const { suspect, tier } = chooseStart(undefined, hints, NOW);
      expect({ suspect, tier }).toEqual({ suspect: true, tier: "high" });
    }
  });
});

describe("a remembered step down", () => {
  const hints = { cores: 2, memory: 2 };

  test("holds for an hour, whatever the hints", () => {
    const kept = { at: NOW - 59 * MINUTE, tier: "low" } as const;
    expect(chooseStart(kept, hints, NOW)).toEqual({
      kept,
      suspect: false,
      tier: "low",
    });
  });

  test("then climbs one tier at a time, an hour each", () => {
    const first = chooseStart(
      { at: NOW - 61 * MINUTE, tier: "low" },
      hints,
      NOW
    );
    expect(first.tier).toBe("mid");
    expect(chooseStart(first.kept, hints, NOW + 30 * MINUTE).tier).toBe("mid");
    const second = chooseStart(first.kept, hints, NOW + 61 * MINUTE);
    expect(second.tier).toBe("high");
    expect(second.kept).toBeUndefined();
  });

  test("does not hold for ever when the clock was set back", () => {
    const kept = { at: NOW + 600 * MINUTE, tier: "low" } as const;
    expect(chooseStart(kept, hints, NOW).tier).toBe("mid");
  });

  test("is read only if it is one", () => {
    expect(parseKept('{"tier":"mid","at":5}')).toEqual({ at: 5, tier: "mid" });
    for (const saved of [
      "",
      "low",
      "null",
      "3",
      '{"tier":"mid"}',
      '{"tier":"best","at":5}',
      '{"tier":"low","at":"5"}',
    ]) {
      expect(parseKept(saved)).toBeUndefined();
    }
  });
});
