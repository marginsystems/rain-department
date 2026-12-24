import test from "node:test";
import assert from "node:assert/strict";
import { open } from "./floor.js";
import { guide, turn } from "./guide.js";

const spots = { phone: [-0.55, 0.83], archives: [0, -6.34], d8: [2.8, 1.5] };

test("the hint leads to every goal from anywhere the player can stand", () => {
  for (const [name, goal] of Object.entries(spots)) {
    const way = guide(...goal);
    let tried = 0;
    for (let sx = -7.4; sx <= 7.4; sx += 1.48)
      for (let sz = -6.6; sz <= 7.4; sz += 1.4) {
        if (!open(sx, sz)) continue;
        let x = sx,
          z = sz,
          to = way(x, z);
        assert.ok(to && Number.isFinite(to.metres), `${name} from ${sx},${sz}`);
        tried++;
        // Walk where it points, in short steps, colliding like the player does.
        for (let i = 0; i < 1500 && to.metres > 0.4; i++) {
          const d = Math.hypot(to.x - x, to.z - z) || 1,
            step = Math.min(d, 0.06);
          const nx = x + ((to.x - x) / d) * step,
            nz = z + ((to.z - z) / d) * step;
          if (open(nx, z)) x = nx;
          if (open(x, nz)) z = nz;
          to = way(x, z);
        }
        assert.ok(to.metres <= 0.4, `${name} from ${sx},${sz}: stuck at ${x},${z}`);
      }
    assert.ok(tried > 40, `${tried} starts`);
  }
});

test("a player who slipped between two desks is led out again", () => {
  for (const [name, goal] of Object.entries(spots))
    for (const row of [0, -3.7, 5.6])
      for (const slit of [-4.29, -1.43, 1.43, 4.29]) {
        let x = slit,
          z = row;
        if (!open(x, z)) continue;
        const way = guide(...goal);
        for (let i = 0; i < 2500 && way(x, z).metres > 0.4; i++) {
          const to = way(x, z),
            d = Math.hypot(to.x - x, to.z - z) || 1,
            step = Math.min(d, 0.06);
          const nx = x + ((to.x - x) / d) * step,
            nz = z + ((to.z - z) / d) * step;
          if (open(nx, z)) x = nx;
          if (open(x, nz)) z = nz;
        }
        assert.ok(
          way(x, z).metres <= 0.4,
          `${name} from the slit at ${slit},${row}: stuck at ${x},${z}`,
        );
      }
});

test("the words match the player's own left and right", () => {
  // Facing -Z, as at the start: +X is on the right.
  const facing = { x: 0, z: -1 };
  assert.equal(turn(facing, 0, -3), "AHEAD");
  assert.equal(turn(facing, 3, 0), "RIGHT");
  assert.equal(turn(facing, -3, 0), "LEFT");
  assert.equal(turn(facing, 0.1, 3), "TURN AROUND");
  // At the edge the word does not flicker.
  assert.equal(turn(facing, Math.sin(0.43), -Math.cos(0.43), "AHEAD"), "AHEAD");
  assert.equal(turn(facing, Math.sin(0.43), -Math.cos(0.43), "RIGHT"), "RIGHT");
});
