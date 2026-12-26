import test from "node:test";
import assert from "node:assert/strict";
import { performanceAt, repriseAt, cryEnds, screamAt } from "./witness-beat.js";

test("both recorded cries finish before the held silence", () => {
  assert.ok(4.206 / 0.94 < repriseAt);
  assert.ok(repriseAt + (4.206 - 1.81) / 1.04 <= cryEnds + 0.01);
  assert.ok(screamAt - cryEnds > 0.9);
});
test("shoulders freeze, then lift before the ends of the hair catch up", () => {
  for (const fps of [24, 30, 60, 120]) {
    for (let i = 0; i < 10 * fps; i++) {
      const age = i / fps;
      const { recoil, tremor, lag } = performanceAt(age);
      assert.ok(lag <= recoil && lag >= 0 && recoil <= 1);
      if (age >= cryEnds) assert.ok(Math.abs(tremor) < 1e-8);
      if (age < screamAt) assert.equal(recoil, 0);
      if (age > screamAt + 0.45) assert.equal(lag, 1);
    }
  }
});
