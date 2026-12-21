import { test } from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { open } from "./floor.js";
import { sightings } from "./sightings.js";

function setup(random = () => 0) {
  const c = new PerspectiveCamera(64, 2, 0.035, 38);
  c.position.set(-0.14, 1.38, 4.45);
  c.rotation.order = "YXZ";
  const update = sightings(open, random);
  return {
    c,
    tick: (distance = 0, exploring = true) =>
      update(c, 1 / 60, distance, exploring),
  };
}
test("waits for real travel, expires in under half a second and has a walking cooldown", () => {
  const { tick } = setup();
  for (let i = 0; i < 600; i++) assert.equal(tick(), null);
  assert.equal(tick(1.95), null);
  assert.ok(tick(0.1));
  for (let i = 0; i < 30; i++) tick();
  assert.equal(tick(8), null);
  assert.ok(tick(1.1));
});
for (const n of [0, 0.999]) {
  test(
    "a glance erases a peripheral pass, even after turning back, sample " + n,
    () => {
      const { tick, c } = setup(() => n);
      const pass = tick(5);
      assert.ok(pass);
      const point = new Vector3(pass.x, 0.53, pass.z).project(c);
      assert.ok(Math.abs(point.x) > 0.5 && Math.abs(point.x) < 0.9);
      c.rotation.y = -Math.sign(point.x) * 0.17;
      assert.equal(tick(), null);
      c.rotation.y = 0;
      assert.equal(tick(), null);
    },
  );
}
test("scripted scene takes priority and idle time cannot restart a cancelled pass", () => {
  const { tick } = setup();
  assert.ok(tick(5));
  assert.equal(tick(0, false), null);
  assert.equal(tick(), null);
});
test("routes do not cross furniture or start behind a wall", () => {
  const c = new PerspectiveCamera(64, 2, 0.035, 38);
  c.position.set(0, 1.38, 4.45);
  const blocked = sightings(
    (x, z) => z < 3.8 || z > 4,
    () => 0,
  );
  assert.equal(blocked(c, 0.016, 8, true), null);
  for (let i = 0; i < 24; i++) {
    c.rotation.y = (i * Math.PI) / 12;
    const step = sightings(open, () => 0.5);
    for (let j = 0; j < 28; j++) {
      const p = step(c, 1 / 60, j === 0 ? 6 : 0, true);
      if (p)
        for (const offset of [-1.2, 0, 1.1])
          assert.ok(
            open(
              p.x + Math.cos(p.angle) * offset,
              p.z - Math.sin(p.angle) * offset,
            ),
          );
    }
  }
});
