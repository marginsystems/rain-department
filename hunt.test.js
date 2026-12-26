import test from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Object3D } from "three";
import { records } from "./records.js";
import { hunt } from "./hunt.js";

function run() {
  const camera = new PerspectiveCamera(75, 16 / 9, 0.035, 38);
  const events = [];
  const play = (id) => {
    events.push(id);
  };
  const hunter = hunt(play, () => 0.5);
  const route = records(play, new Object3D(), (step, t) => {
    if (step === 2) hunter.arm(t);
  });
  const tick = (t) => hunter.update(camera, t, 0.05);
  camera.position.set(0, 1.22, -6);
  route(camera, 0, false, true);
  camera.rotation.y = Math.PI / 2;
  assert.deepEqual(tick(15), {});
  camera.position.set(2.86, 1.22, 1.68);
  camera.rotation.y = 0;
  route(camera, 16, false, true);
  camera.rotation.y = Math.PI / 2;
  assert.deepEqual(tick(21), {});
  return { tick, camera, events };
}
test("D8 enables pursuit and breaking gaze removes the crawler even if the player looks right back", () => {
  const { tick, camera, events } = run();
  const start = tick(22).pass.x;
  assert.ok(tick(22.05).pass.x > start);
  camera.rotation.y = -Math.PI / 2;
  assert.ok(tick(22.1).escaped);
  camera.rotation.y = Math.PI / 2;
  assert.deepEqual(tick(22.15), {});
  assert.ok(tick(44).pass);
  assert.ok(!events.includes("impact"));
});
test("continuous gaze escalates to one catch then a protected checkpoint", () => {
  const { tick, events } = run();
  let warned = false;
  for (let i = 0; i < 100; i++) {
    const state = tick(22 + i * 0.05);
    if (state.dead) break;
    assert.ok(state.pass);
    warned ||= state.warn;
  }
  assert.ok(warned);
  assert.equal(events.filter((x) => x === "impact").length, 1);
  assert.ok(tick(30).respawn);
  assert.deepEqual(tick(31), {});
});
test("the D8 partition blocks spawns until the player looks into the aisle", () => {
  const { tick, camera } = run();
  camera.rotation.y = 0;
  assert.deepEqual(tick(22), {});
  camera.rotation.y = Math.PI / 2;
  assert.ok(tick(22.3).pass);
});

test("catch holds the last physical pose only until the feed cuts", () => {
  const { tick } = run();
  let t = 22;
  while (t < 28 && !tick(t).dead) t += 0.05;
  const fallen = tick(t + 0.42);
  assert.ok(fallen.attacker);
  assert.equal(fallen.attacker.glance, 0);
  assert.ok(!fallen.pass);
  assert.equal(tick(t + 0.9).attacker, null);
  assert.ok(tick(t + 2.5).respawn);
});
