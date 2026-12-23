import { afterEach, describe, expect, setSystemTime, test } from "bun:test";

import { keepEachInMemory } from "./keep-each-in-memory";

const MINUTE_MS = 60_000;
const START = new Date("2026-12-23T15:00:00Z");

/** A loader that answers every key with its own name in capitals, and remembers what it was asked. */
const createLoader = () => {
  const asked: (readonly string[])[] = [];
  const load = async (keys: readonly string[]) => {
    asked.push(keys);
    return await Promise.resolve(
      new Map(keys.map((key) => [key, key.toUpperCase()]))
    );
  };
  return { asked, load };
};

afterEach(() => {
  setSystemTime();
});

describe("what is kept", () => {
  test("is not loaded again, and only the keys that are new are", async () => {
    const { asked, load } = createLoader();
    const read = keepEachInMemory(load, { freshMs: MINUTE_MS, most: 10 });

    expect(await read(["a", "b"])).toEqual(
      new Map([
        ["a", "A"],
        ["b", "B"],
      ])
    );
    expect(await read(["b", "c"])).toEqual(
      new Map([
        ["b", "B"],
        ["c", "C"],
      ])
    );
    expect(asked).toEqual([["a", "b"], ["c"]]);
  });

  test("is loaded again once it is no longer fresh, and not before", async () => {
    setSystemTime(START);
    const { asked, load } = createLoader();
    const read = keepEachInMemory(load, { freshMs: 5 * MINUTE_MS, most: 10 });

    await read(["a"]);
    setSystemTime(new Date(START.getTime() + 5 * MINUTE_MS - 1));
    await read(["a"]);
    expect(asked).toHaveLength(1);

    setSystemTime(new Date(START.getTime() + 5 * MINUTE_MS));
    await read(["a"]);
    expect(asked).toEqual([["a"], ["a"]]);
  });

  test("includes that there is nothing for a key", async () => {
    const asked: (readonly string[])[] = [];
    const read = keepEachInMemory(
      async (keys) => {
        asked.push(keys);
        return await Promise.resolve(new Map([["a", "A"]]));
      },
      { freshMs: MINUTE_MS, most: 10 }
    );

    expect(await read(["a", "nothing"])).toEqual(new Map([["a", "A"]]));
    expect(await read(["nothing"])).toEqual(new Map());
    expect(asked).toEqual([["a", "nothing"]]);
  });

  test("is at most as many keys as it may be, the oldest going first", async () => {
    const { asked, load } = createLoader();
    const read = keepEachInMemory(load, { freshMs: MINUTE_MS, most: 2 });

    await read(["a"]);
    await read(["b"]);
    await read(["c"]);
    await read(["b", "c"]);
    expect(asked).toEqual([["a"], ["b"], ["c"]]);

    await read(["a"]);
    expect(asked.at(-1)).toEqual(["a"]);
  });
});

describe("a load that is under way", () => {
  test("is shared by the calls that arrive during it", async () => {
    const asked: (readonly string[])[] = [];
    const answers = Promise.withResolvers<ReadonlyMap<string, string>>();
    const read = keepEachInMemory(
      async (keys) => {
        asked.push(keys);
        return await answers.promise;
      },
      { freshMs: MINUTE_MS, most: 10 }
    );

    const first = read(["a"]);
    const second = read(["a"]);
    answers.resolve(new Map([["a", "A"]]));

    expect(await first).toEqual(new Map([["a", "A"]]));
    expect(await second).toEqual(new Map([["a", "A"]]));
    expect(asked).toEqual([["a"]]);
  });

  test("fails every call that waits for it, and is not kept", async () => {
    let failing = true;
    const asked: (readonly string[])[] = [];
    const read = keepEachInMemory(
      async (keys) => {
        asked.push(keys);
        return failing
          ? await Promise.reject(new Error("No answer"))
          : await Promise.resolve(new Map(keys.map((key) => [key, "A"])));
      },
      { freshMs: MINUTE_MS, most: 10 }
    );

    const outcomes = await Promise.allSettled([read(["a"]), read(["a"])]);
    expect(outcomes.map(({ status }) => status)).toEqual([
      "rejected",
      "rejected",
    ]);
    expect(asked).toHaveLength(1);

    failing = false;
    expect(await read(["a"])).toEqual(new Map([["a", "A"]]));
    expect(asked).toHaveLength(2);
  });

  test("takes nothing else with it when it fails", async () => {
    const read = keepEachInMemory(
      async (keys) =>
        keys.includes("bad")
          ? await Promise.reject(new Error("No answer"))
          : await Promise.resolve(new Map(keys.map((key) => [key, "A"]))),
      { freshMs: MINUTE_MS, most: 10 }
    );

    await read(["a"]);
    await expect(read(["a", "bad"])).rejects.toThrow("No answer");
    expect(await read(["a"])).toEqual(new Map([["a", "A"]]));
  });
});
