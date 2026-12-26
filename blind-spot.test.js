import test from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { blindSpot, clearView } from "./blind-spot.js";

test("only a second look can reveal the witness closer, in either aisle direction", () => {
  for (const side of [-1, 1]) {
    const move = blindSpot(),
      camera = new PerspectiveCamera(75, 1.9, 0.035, 38);
    const source = new Vector3(side * 5.45, 1.35, -5.69);
    camera.position.set(0, 1.22, -6.2);
    camera.lookAt(-source.x, 1.35, source.z);
    assert.equal(move(camera, source, 2), undefined);
    camera.lookAt(source);
    assert.equal(move(camera, source, 2.2), undefined);
    camera.rotateX(-1.25);
    assert.equal(move(camera, source, 2.5), undefined);
    assert.equal(move(camera, source, 3), undefined);
    camera.lookAt(-source.x, 1.35, source.z);
    assert.equal(move(camera, source, 3.1), undefined);
    assert.equal(move(camera, source, 3.35), undefined);
    const next = move(camera, source, 3.45);
    assert.ok(
      next.distanceTo(camera.position) > 2.3 &&
        next.distanceTo(camera.position) < 2.45,
    );
    assert.equal(move(camera, source, 4), undefined);
  }
});
test("the fabric wall blocks archived frames and relocation", () => {
  const source = new Vector3(5.45, 1.35, -5.69);
  assert.ok(clearView(new Vector3(0, 1, -6), source));
  assert.ok(!clearView(new Vector3(2.86, 1, 1.6), source));
});
