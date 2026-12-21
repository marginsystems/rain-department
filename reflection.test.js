import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera, Scene, Vector3 } from "three";
import { reflectionGate } from "./reflection.js";

test("dry views skip the nested office render, looking back restores it immediately", () => {
  const camera = new PerspectiveCamera(75, 1.8, 0.035, 38);
  camera.position.set(0, 1.22, 7);
  const scene = new Scene();
  let calls = 0;
  const mirror = {
    onBeforeRender(renderer, source, eye) {
      assert.equal(source, scene);
      assert.equal(eye, camera);
      assert.equal(source.matrixWorldAutoUpdate, false);
      calls++;
    },
  };
  reflectionGate(mirror);
  function look(z) {
    camera.lookAt(0, 0, z);
    camera.updateMatrixWorld();
    mirror.onBeforeRender(null, scene, camera);
    assert.equal(scene.matrixWorldAutoUpdate, true);
  }
  look(10);
  assert.equal(calls, 0);
  look(0);
  assert.equal(calls, 1);
  look(10);
  assert.equal(calls, 1);
  mirror.forceUpdate = true;
  look(10);
  assert.equal(calls, 2);
});

test("grazing views of the wet boundary retain the full reflection", () => {
  let draws = 0;
  const mirror = {
    onBeforeRender() {
      draws++;
    },
  };
  reflectionGate(mirror);
  const scene = new Scene();
  const camera = new PerspectiveCamera(75, 1.8, 0.035, 38);
  for (let i = 0; i < 32; i++) {
    const angle = (i * Math.PI) / 16;
    const rim = new Vector3(
      (5.228 * Math.cos(angle)) / 0.88,
      0,
      0.64 + (5.228 * Math.sin(angle)) / 1.08,
    );
    camera.position.copy(rim).add(new Vector3(0.7, 1.22, 0.8));
    camera.lookAt(rim);
    camera.rotateY(
      Math.atan(camera.aspect * Math.tan((75 * Math.PI) / 360)) - 0.001,
    );
    camera.updateMatrixWorld();
    assert.ok(Math.abs(rim.clone().project(camera).x) < 1);
    mirror.onBeforeRender(null, scene, camera);
    assert.equal(draws, i + 1);
  }
});
