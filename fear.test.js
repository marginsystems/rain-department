import test from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { encounters, visible } from "./fear.js";
import { channel } from "./discharge.js";
test("first left turn gets one crawl even without walking", () => {
  const c = new PerspectiveCamera(75, 1.86, 0.035, 38);
  c.position.set(-0.68, 1.22, 2.96);
  const events = [];
  const tick = encounters((id) => events.push(id));
  assert.equal(tick(c, 1, 0, 0, null).pass, null);
  c.rotation.y = 0.59;
  assert.ok(tick(c, 2, 0, 0, null).inSight);
  c.rotation.y = -0.7;
  assert.equal(tick(c, 2.1, 0, 0, null).pass, null);
  c.rotation.y = 0.59;
  assert.equal(tick(c, 2.2, 0, 0, null).pass, null);
  assert.equal(tick(c, 5, 0, 0, null).pass, null);
  assert.deepEqual(events, ["crawl"]);
});
test("post-call crossing ends when lost, and cannot come back", () => {
  const c = new PerspectiveCamera(75, 1.86, 0.035, 38);
  c.position.set(-0.55, 1.22, 0.83);
  c.rotation.set(-0.46, Math.PI, 0, "YXZ");
  const tick = encounters(() => {});
  assert.ok(tick(c, 5, 2, 0.92, null).inSight);
  c.rotation.y = 0;
  assert.equal(tick(c, 5.1, 2, 1.02, null).inSight, false);
  c.rotation.y = Math.PI;
  assert.equal(tick(c, 5.2, 2, 1.12, null).pass, null);
  assert.equal(tick(c, 7, 2, 2.92, null).pass, null);
  c.rotation.y = 0;
  c.updateMatrixWorld();
  assert.ok(!visible(c, { x: 0, z: -2, angle: 0 }));
});
test("discharge ends at contact even after subdivision", () => {
  const root = new Vector3(0.08, 2.71, 0.34),
    end = new Vector3(-0.1, 1.193, -0.11);
  const pts = channel(root, end, 5, 0.15);
  assert.equal(pts.length, 33);
  assert.deepEqual(pts.at(-1), end);
});
import { Color } from "three";
import { failures } from "./fear.js";
test("an outage recovers during the call without starting another one", () => {
  const f = {
    bulb: { color: new Color(1, 1, 1) },
    light: { intensity: 3.6 },
    color: new Color(1, 1, 1),
  };
  let count = 0;
  const tick = failures([f], () => count++);
  tick(21, true);
  assert.equal(f.light.intensity, 0);
  tick(65, false);
  assert.equal(f.light.intensity, 3.6);
  assert.equal(count, 1);
  assert.ok(f.bulb.color.equals(f.color));
});
