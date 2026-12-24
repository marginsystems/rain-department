import test from "node:test";
import assert from "node:assert/strict";
import { Scene, PerspectiveCamera } from "three";
import { seated } from "./seated.js";
import { records } from "./records.js";
import { open } from "./floor.js";
test("delayed approach from behind D8 only, head turns once", () => {
  const scene = new Scene(),
    camera = new PerspectiveCamera(),
    events = [];
  const tick = seated(scene, (id) => events.push(id));
  const [body] = scene.children,
    [head] = body.children;
  function frame(age, x, z, oldZ = z) {
    camera.position.set(x, 1.22, z);
    return tick(camera, age, x, z, x, oldZ);
  }
  frame(29, 3.38, 3, 3.1);
  frame(31, 0.52, 3, 3.1);
  frame(32, 3.38, 3);
  frame(33, 3.38, 3, 2.9);
  camera.rotateY(Math.PI);
  frame(34, 3.38, 3, 3.1);
  frame(35, 3.38, 0.13, 0.12);
  assert.equal(body.visible, false);
  camera.rotateY(Math.PI);
  frame(36, 3.38, 3, 3.1);
  assert.equal(body.visible, true);
  frame(36.4, 3.38, 2.5, 2.6);
  frame(36.86, 3.38, 2.1, 2.2);
  assert.ok(head.rotation.y > 3);
  assert.equal(body.rotation.y, 0);
  assert.equal(frame(37.12, 3.38, 2), 0.08);
  assert.equal(body.visible, false);
  frame(40, -2.34, 3, 3.1);
  assert.equal(body.visible, false);
  assert.deepEqual(events, ["snap", "breath"]);
  // Another shift can meet it again, facing forward at first.
  tick.reset();
  assert.equal(head.rotation.y, 0);
  frame(36, 3.38, 3, 3.1);
  assert.equal(body.visible, true);
});
test("file must be taken at Archives and read at D8 from reachable positions", () => {
  const folder = { visible: true, position: { set() {} }, rotation: {} },
    camera = new PerspectiveCamera();
  const visit = records(() => {}, folder);
  assert.equal(open(0, -7.3), false);
  for (const z of [3, 0, -3.7, -6.3]) assert.equal(open(7.38, z), true);
  camera.position.set(0, 1.22, -6.34);
  assert.ok(open(0, -6.34));
  camera.rotateY(Math.PI);
  visit(camera, 1, false, true);
  assert.equal(folder.visible, true);
  camera.rotateY(Math.PI);
  assert.match(visit(camera, 2, false), /TAKE FILE/);
  visit(camera, 3, false, true);
  assert.equal(folder.visible, false);
  camera.position.set(2.8, 1.22, 1.5);
  assert.ok(open(2.8, 1.5));
  assert.match(visit(camera, 4, true), /OPEN FILE/);
  visit(camera, 5, true, true);
  assert.match(visit(camera, 6, true), /MISSING/);
  assert.equal(visit.readAt, 5);
});
test("the way to the file is always in the line, with a direction and a distance", () => {
  const folder = { visible: true, position: { set() {} }, rotation: {} },
    camera = new PerspectiveCamera();
  const visit = records(() => {}, folder);
  camera.position.set(-0.55, 1.22, 0.83);
  assert.match(
    visit(camera, 1, false),
    /^Find file 0614 in Archives {2}\/ {2}(LEFT|RIGHT|TURN AROUND|AHEAD) {2}\d+ M$/,
  );
  assert.equal(visit.near, false);
  // In reach of the cabinet, then a step back: a press still takes the file.
  camera.position.set(0, 1.22, -5.8);
  assert.match(visit(camera, 2, false), /TAKE FILE/);
  camera.position.z = -5.55;
  assert.match(visit(camera, 2.1, false), /TAKE FILE/);
  camera.position.z = -5.2;
  assert.match(visit(camera, 2.2, false), /Archives/);
});

test("arcade vertices already include seat height after Blender Z becomes Three Y", () => {
  const scene = new Scene(),
    camera = new PerspectiveCamera();
  const tick = seated(
    scene,
    () => {},
    () => () => {},
  );
  camera.position.set(3.38, 1.22, 3);
  tick(camera, 31, 3.38, 3, 3.38, 3.1);
  assert.equal(scene.children[0].position.y, 0);
});
