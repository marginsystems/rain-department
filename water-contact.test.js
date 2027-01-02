import test from "node:test";
import assert from "node:assert/strict";
import { footsteps } from "./water-contact.js";
import { readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";

test("floor impacts alternate with gait and stay anchored while the camera moves", () => {
  const steps = footsteps();
  steps.update(0, 0, 0, 0, 0, 0);
  assert.ok(steps.impacts.every((p) => p.w === 0));
  steps.update(1, 0, 1, 0, Math.PI, 1.58);
  const first = steps.impacts[0].clone();
  assert.equal(first.y, -1);
  assert.ok(first.x < 0 && first.w > 0);
  steps.update(1.1, 0, 0.85, 0, Math.PI + 0.3, 1.58);
  assert.equal(steps.impacts[1].w, 0);
  steps.update(1.4, 0, 0.4, 0, 2 * Math.PI, 2.88);
  assert.ok(steps.impacts[1].x > 0 && steps.impacts[1].w > first.w);
  assert.deepEqual(steps.impacts[0], first);
  steps.reset();
  assert.ok(steps.impacts.every((p) => p.w === 0));
});

test("the local carpet maps match the recorded CC0 provider hashes", () => {
  const root = new URL("./carpet/", import.meta.url);
  const info = JSON.parse(readFileSync(new URL("scan.json", root)));
  assert.equal(info.license, "CC0");
  assert.deepEqual(
    info.files.map((f) => f.role),
    ["Diffuse", "nor_gl", "arm"],
  );
  for (const file of info.files) {
    const bytes = readFileSync(new URL(file.path, root));
    assert.deepEqual(file.pixels, [2048, 2048]);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), file.sha256);
  }
});

test("phones get a small copy of every carpet map", () => {
  const sizes = ["Diffuse", "nor_gl", "arm"].map(
    (role) =>
      statSync(new URL("./carpet/phone/" + role + ".jpg", import.meta.url)).size,
  );
  assert.ok(sizes.every((size) => size > 1e5));
  assert.ok(sizes.reduce((sum, size) => sum + size) < 1.5e6);
});
