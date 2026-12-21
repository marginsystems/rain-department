import test from "node:test";
import assert from "node:assert/strict";
import { Scene, PerspectiveCamera } from "three";
import { seated } from "./seated.js";
test("D7 appears offscreen, turns only its head on approach, then vanishes once", () => {
  const scene = new Scene(),
    camera = new PerspectiveCamera(75, 1.8, 0.035, 38),
    events = [];
  const tick = seated(scene, (id) => events.push(id));
  const [body] = scene.children,
    [head] = body.children;
  body.traverse((o) => {
    if (o.geometry)
      assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
  });
  const pose = body.quaternion.clone();
  camera.position.set(0.9, 1.22, 2.5);
  const frame = (t, oldZ = 2.5) => tick(camera, t, 0.1, 0.9, 2.5, 0.9, oldZ);
  camera.lookAt(0.44, 1.21, 0.87);
  frame(0);
  assert.equal(body.visible, false);
  camera.rotateY(Math.PI);
  frame(0.1);
  assert.equal(body.visible, true);
  camera.lookAt(0.44, 1.21, 0.87);
  frame(0.2);
  frame(0.3);
  frame(0.4);
  assert.equal(head.rotation.y, 0);
  frame(0.5, 2.6);
  frame(0.9);
  assert.ok(head.rotation.y > 3);
  assert.ok(body.quaternion.equals(pose));
  assert.equal(frame(1.23), 0.08);
  assert.equal(body.visible, false);
  assert.equal(frame(2, 2.6), 1);
  assert.deepEqual(events, ["snap", "breath"]);
});
