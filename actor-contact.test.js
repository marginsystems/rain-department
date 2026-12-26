import test from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import {
  crawlerContact,
  trackContacts,
  witnessContact,
} from "./actor-contact.js";

const feet = () => Array.from({ length: 6 }, () => new Vector3());

test("planted contacts follow the same vertices across the stride", () => {
  const points = feet();
  // The palm passes behind the local origin on the second frame.
  const poses = new Int16Array([
    9000, 0, 1700, -8100, 0, -1200, -500, 1800, 1800, -6500, 200, -1200,
  ]);
  const track = trackContacts(poses, 2, 2, points);
  track([0.425, 0.09, 0.175, -0.73, 0.01, -0.12]);
  assert.equal(points[5].x, 0.425);
  assert.equal(points[0].x, -0.73);
  track([-0.05, 0.18, 0.18, -0.65, 0.02, -0.12]);
  assert.equal(points[5].x, -0.05);
  assert.equal(points[5].y, 0.18);
});

test("contact fades with lift and disappearance, and respects blocked floor", () => {
  const body = new Group();
  body.position.z = 1.75;
  const points = feet();
  const update = crawlerContact(body, points);
  const [mesh] = body.children;
  assert.equal(mesh.count, 7);
  const shade = mesh.geometry.attributes.shade.array;
  points[1].y = 0.18;
  points[2].z = -1.3;
  update(1);
  assert.ok(shade[1] > 0);
  assert.equal(shade[2], 0);
  assert.equal(shade[3], 0);
  body.rotation.y = Math.PI / 2;
  update(1);
  assert.ok(shade[3] > 0);
  update(0);
  assert.ok(shade.every((s) => s === 0));
});

test("witness contacts stay on the figure and do not write depth", () => {
  const figure = new Group();
  witnessContact(figure);
  assert.equal(figure.children.length, 1);
  const [shadow] = figure.children;
  assert.equal(shadow.count, 3);
  assert.equal(shadow.material.depthWrite, false);
  assert.ok(shadow.geometry.attributes.shade.array.every((v) => v > 0));
});
