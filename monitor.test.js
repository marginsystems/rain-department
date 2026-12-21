import test from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Scene, Vector3 } from "three";
import { lightning, monitorFlash } from "./discharge.js";

test("only the first visible approach plays the CRT, independent of strikes", () => {
  const scene = new Scene();
  const cues = [];
  const tick = monitorFlash(scene, (...cue) => cues.push(cue));
  const [screen, spill] = scene.children;
  const camera = new PerspectiveCamera(75, 1.8, 0.035, 38);
  camera.position.set(-0.59, 1.22, 2);
  camera.lookAt(screen.position);
  const approach = (t) => tick(t, camera, -0.59, 2, -0.59, 2.1, true);
  tick(0, camera, -0.59, 2, -0.59, 2, true);
  tick(1, camera, -0.59, 2, -0.59, 1.9, true);
  tick(2, camera, -0.59, 2.8, -0.59, 2.9, true);
  camera.rotateY(Math.PI);
  approach(3);
  assert.equal(screen.visible, false);
  assert.equal(cues.length, 0);
  camera.lookAt(screen.position);
  approach(4);
  assert.deepEqual(cues, [["static", screen.position, 0.55]]);
  assert.equal(screen.visible, true);
  assert.ok(spill.intensity > 0);
  // Picking up immediately should still let the phosphor fade to black.
  assert.equal(tick(4.23, camera, -0.59, 2, -0.59, 2, false), true);
  assert.equal(spill.intensity, 0);
  const strike = lightning(
    scene,
    { value: 0 },
    { value: new Vector3() },
    () => {},
  );
  strike(12);
  approach(14);
  assert.equal(cues.length, 1);
  assert.equal(screen.visible, false);
  assert.equal(spill.intensity, 0);
  assert.equal(scene.children.filter((o) => o.isPointLight).length, 1);
});
