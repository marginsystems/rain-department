import test from "node:test";
import assert from "node:assert/strict";
import { Scene, PerspectiveCamera } from "three";
import { office } from "./office.js";
import { encounters, crossingDuration } from "./fear.js";

test("power cut extinguishes even distant luminous panels and all office lights", (t) => {
  const ctx = new Proxy(
    { createRadialGradient: () => ({ addColorStop() {} }) },
    { get: (o, k) => o[k] ?? (() => {}) },
  );
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => delete globalThis.document);
  const scene = new Scene();
  const { fixtures, cutPower, restorePower } = office(scene, {}, { value: 0 }, { value: 0 });
  const lights = scene.children.filter((o) => o.isPointLight);
  const panels = scene.children.filter(
    (o) => o.material?.isMeshBasicMaterial && o.material.color.r > 2,
  );
  assert.ok(fixtures.length >= 3 && panels.length > fixtures.length);
  assert.ok(lights.every((l) => l.intensity > 0));
  cutPower();
  assert.ok(lights.every((l) => l.intensity === 0));
  assert.ok(panels.every((o) => o.material.color.r < 0.02));
  // Another shift starts with the lights on, as bright as before.
  restorePower();
  assert.ok(lights.every((l) => l.intensity > 0));
  assert.ok(panels.every((o) => o.material.color.r > 2));
});
test("the scripted pass expires and a different peripheral pass can occur in darkness", () => {
  const c = new PerspectiveCamera(75, 1.8, 0.035, 38);
  c.position.set(-0.55, 1.22, 0.83);
  c.rotation.set(-0.46, Math.PI, 0, "YXZ");
  const tick = encounters(() => {});
  assert.ok(tick(c, 4, 2, 0.92, null).inSight);
  assert.equal(tick(c, 6, 2, crossingDuration, null).pass, null);
  assert.equal(tick(c, 10, 3, 4, null).pass, null);
  const p = { x: -1.6, z: 2.7, angle: 0 };
  assert.equal(tick(c, 16, 3, 10, p).pass, p);
});
