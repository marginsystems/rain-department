import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { layout } from "./peripherals.js";
import { pickup, release } from "./pickup.js";

test("101 keys fit the print atlas without overlapping the tall keypad keys", () => {
  const keys = layout();
  assert.equal(keys.length, 101);
  for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ")
    assert.equal(keys.filter((k) => k.label === letter).length, 1);
  for (const [i, a] of keys.entries()) {
    for (const b of keys.slice(i + 1))
      assert.ok(
        Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 0.001 ||
          Math.abs(a.y - b.y) >= (a.h + b.h) / 2 - 0.001,
      );
  }
});

test("left hand arrives from the left, maintains grip through slam and withdraws", (t) => {
  const ctx = new Proxy({}, { get: () => () => {} });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => delete globalThis.document);
  const scene = new T.Scene(),
    receiver = new T.Group(),
    sounds = [];
  receiver.position.set(-0.674, 0.91, 0.135);
  const rest = receiver.position.clone();
  scene.add(receiver);
  const tick = pickup(scene, receiver, (id) => sounds.push(id));
  const hand = scene.children.find((o) => o.isGroup && o !== receiver);
  tick(0.39);
  assert.ok(hand.position.x < rest.x - 0.1);
  assert.ok(receiver.position.equals(rest));
  tick(0.68);
  const index = hand.children[4].geometry.attributes.position;
  const thumb = hand.children[5].geometry.attributes.position;
  assert.ok(thumb.getZ(16) > 0 && thumb.getX(16) < 0);
  assert.ok(index.getX(112) > 0.028 && index.getY(112) < 0);
  for (let frame = 41; frame <= 213; frame++) {
    tick(frame / 60);
    assert.ok(hand.position.distanceTo(receiver.position) < 1e-6);
    assert.ok(hand.quaternion.angleTo(receiver.quaternion) < 1e-6);
  }
  tick(3.56);
  assert.ok(receiver.position.equals(rest));
  tick(release);
  assert.equal(hand.visible, false);
  assert.deepEqual(sounds, ["lift", "line", "slam"]);
});

test("the upper and lower sleeve stay joined through every pickup frame", (t) => {
  const ctx = new Proxy({}, { get: () => () => {} });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => delete globalThis.document);
  const scene = new T.Scene(),
    receiver = new T.Group();
  receiver.position.set(-0.674, 0.91, 0.135);
  scene.add(receiver);
  const tick = pickup(scene, receiver, () => {});
  const [, hand, lower, upper, joint, shoulder] = scene.children;
  for (let i = 0; i < 120; i++) {
    const time = i / 30;
    const eye = new T.Vector3(-0.39, 1.22, 1.37).lerp(
      new T.Vector3(-0.55, 1.22, 0.83),
      T.MathUtils.smoothstep(time, 0, 0.49),
    );
    tick(time, eye);
    const end = (m, z) => m.localToWorld(new T.Vector3(0, 0, z));
    assert.ok(end(lower, -0.5).distanceTo(joint.position) < 0.0001);
    assert.ok(end(upper, 0.5).distanceTo(joint.position) < 0.0001);
    assert.ok(end(upper, -0.5).distanceTo(shoulder.position) < 0.0001);
    assert.ok(
      end(lower, 0.5).distanceTo(
        hand.localToWorld(new T.Vector3(-0.087, 0.036, 0.041)),
      ) < 0.0001,
    );
    assert.equal(upper.visible, time < release);
  }
});
