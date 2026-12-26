import test from "node:test";
import assert from "node:assert/strict";
import {
  performanceAt,
  repriseAt,
  cryEnds,
  screamAt,
  firstCry,
  secondCry,
  inhaleAt,
  scream,
} from "./witness-beat.js";

test("both recorded cries finish before the held silence", () => {
  assert.ok(4.206 / firstCry.rate < repriseAt);
  assert.ok(
    repriseAt + (4.206 - secondCry.offset) / secondCry.rate <= cryEnds + 0.01,
  );
  assert.ok(
    inhaleAt - cryEnds > 0.6 &&
      screamAt - inhaleAt > 2.45 &&
      scream.fadeIn >= 0.3,
  );
});
test("shoulders freeze, then lift before the ends of the hair catch up", () => {
  for (const fps of [24, 30, 60, 120]) {
    for (let i = 0; i < 15 * fps; i++) {
      const age = i / fps;
      const { recoil, tremor, lag } = performanceAt(age);
      assert.ok(lag <= recoil && lag >= 0 && recoil <= 1);
      if (age >= cryEnds) assert.ok(Math.abs(tremor) < 1e-8);
      if (age < screamAt) assert.equal(recoil, 0);
      if (age > screamAt + 0.54) assert.equal(lag, 1);
    }
  }
});

test("hands fall separately and both stay down through the held breath", () => {
  assert.equal(performanceAt(4).dropLeft, 0);
  assert.ok(performanceAt(6).dropLeft > 0.3);
  assert.equal(performanceAt(6).dropRight, 0);
  for (const age of [inhaleAt, screamAt, screamAt + 1]) {
    assert.equal(performanceAt(age).dropLeft, 1);
    assert.equal(performanceAt(age).dropRight, 1);
  }
});
