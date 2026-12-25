import { expect, test } from "bun:test";

import { Spring } from "./spring";

test("a turn stops counting as motion well before the wheel has come to a stop", () => {
  const wheel = new Spring(0, 130, 15);
  wheel.target = 1;
  let seen = 0;
  let stopped = 0;
  for (let at = 0; !wheel.settled(); at += 1 / 240) {
    wheel.step(1 / 240);
    seen = wheel.moves() ? at : seen;
    stopped = at;
  }
  // Counted for longer, a weak device's quick frames after a turn hide the slow ones in it.
  expect(seen).toBeGreaterThan(0.4);
  expect(seen).toBeLessThan(0.8);
  expect(stopped).toBeGreaterThan(seen + 0.3);
  expect(wheel.value).toBe(1);
});
