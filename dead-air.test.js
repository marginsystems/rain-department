import test from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Scene, Vector3 } from "three";
import { tape, follower } from "./dead-air.js";

test("the steps follow motion but overshoot a stop only twice", () => {
  const events = [];
  const tick = follower(
    (...event) => {
      events.push(event);
    },
    () => 0,
  );
  tick(0, 0, true);
  tick(1, 3, true);
  assert.equal(events.length, 0);
  tick(2, 1.1, true);
  for (let i = 1; i <= 40; i++) tick(2 + i * 0.1, 0, true);
  assert.equal(events.length, 3);
  assert.ok(events[1][3].pan * events[2][3].pan < 0);
  tick(7, 25, false);
  assert.equal(events.length, 3);
});

test("archive tape records a single visible image, zooms once and clears on replay", () => {
  const scene = new Scene(),
    camera = new PerspectiveCamera(75, 1, 0.035, 38);
  const sounds = [];
  const screen = tape(scene, { value: 0 }, (id) => {
    sounds.push(id);
    return { stop: () => sounds.push("stop " + id) };
  });
  camera.position.set(-0.1, 1.1, 1);
  screen.frame(camera, new Vector3(0, 1, 3), 1);
  assert.equal(screen.update(camera, 1, false), undefined);
  screen.frame(camera, new Vector3(0, 1, -2), 1);
  assert.equal(screen.update(camera, 2, false), screen);
  screen.frame(camera, new Vector3(0, 1, -3), 1);
  assert.equal(screen.update(camera, 3, true), undefined);
  screen.update(camera, 4, true);
  assert.deepEqual(sounds, ["latch", "line"]);
  screen.update(camera, 4.4, false);
  assert.equal(sounds.at(-1), "stop line");
  screen.reset();
  assert.equal(scene.children[0].visible, false);
  assert.equal(scene.children[1].intensity, 0);
  screen.update(camera, 5, true);
  assert.equal(scene.children[0].visible, false);
});
