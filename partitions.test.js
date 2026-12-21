import test from "node:test";
import assert from "node:assert/strict";
import { partitions } from "./partitions.js";

test("partition variants keep the same footprint and the D7 bake receiver", () => {
  const finishes = ["slate", "olive", "blue"];
  const used = new Set();
  for (let number = 0; number < 15; number++) {
    const parts = [];
    const add = (...args) => parts.push(args);
    const receiver = (cloth, key) => {
      assert.equal(key, "partition");
      assert.ok(finishes.includes(cloth));
      used.add(cloth);
      return cloth;
    };
    partitions(
      {
        soft: add,
        box: add,
        ball: add,
        steel: "metal",
        black: "trim",
        receiver,
        finishes,
      },
      "D" + number,
    );
    const [back, side] = parts;
    assert.equal(back[6], side[6]);
    assert.ok(Math.abs(back[2] + back[5] / 2 + 0.43) < 1e-6);
    for (const [x, y, z, w, h, d] of parts) {
      assert.ok([x, y, z, w, h, d].every(Number.isFinite));
      assert.ok(Math.abs(x) + w / 2 < 1.22);
      assert.ok(z - d / 2 > -0.52 && z + d / 2 < 0.96);
      assert.ok(z + d / 2 < -0.4 || x + w / 2 < -1.12);
    }
  }
  assert.equal(used.size, 3);
});
