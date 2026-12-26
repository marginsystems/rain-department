import test from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Scene, Vector3 } from "three";
import { tape } from "./dead-air.js";
import { endingSignal, endDuration } from "./extension.js";
import { levelMeter, extensionTone } from "./callback-audio.js";

test("the two terminals share illumination and the dead line answers once per shift", () => {
  const scene = new Scene(),
    camera = new PerspectiveCamera(),
    events = [];
  const recording = tape(scene, { value: 0 }, (id) => {
    events.push(id);
  });
  const [replay, light, screen] = scene.children;
  for (let run = 1; run <= 2; run++) {
    recording.update(camera, 1, false, 1);
    assert.equal(screen.position.x, 2.76);
    assert.ok(screen.visible && !replay.visible && light.intensity > 0);
    recording.update(camera, 6, false, 6);
    assert.ok(!screen.visible && light.intensity === 0);
    for (let i = 0; i < 135; i++) {
      const age = i / 30;
      recording.update(camera, 10 + age, false, undefined, age);
      if (age === 1) {
        assert.equal(screen.position.x, -0.1);
        assert.equal(screen.material.uniforms.page.value, 1);
        assert.ok(screen.visible && !replay.visible && light.intensity > 0);
      }
    }
    assert.ok(!screen.visible && light.intensity === 0);
    assert.deepEqual(events.slice(-3), ["extension", "latch", "line"]);
    assert.equal(events.length, 3 * run);
    recording.reset();
  }
  assert.equal(endingSignal(0.5), 0);
  assert.equal(endingSignal(1.3), 1);
  assert.equal(endingSignal(endDuration), 0);
});
test("a blocked witness does not poison the one-shot replay", () => {
  const camera = new PerspectiveCamera(75, 1.8, 0.035, 38),
    subject = new Vector3(5.45, 1.04, -5.69);
  const rec = tape(new Scene(), { value: 0 }, () => {});
  camera.position.set(2.8, 1.22, 1.4);
  camera.lookAt(subject);
  rec.frame(camera, subject, 1.84, true);
  assert.equal(rec.update(camera, 0, false), undefined);
  camera.position.set(0, 1.22, -6.2);
  camera.lookAt(subject);
  rec.frame(camera, subject, 1.84, true);
  assert.equal(rec.update(camera, 1, false), rec);
});
test("extension has two bounded ring pulses and a quiet relay gap", () => {
  for (const rate of [44100, 48000]) {
    const samples = new Float32Array(0.8 * rate);
    extensionTone(samples, rate);
    const peak = (a, b) =>
      samples
        .slice(a * rate, b * rate)
        .reduce((p, v) => Math.max(p, Math.abs(v)), 0);
    assert.ok(peak(0, 0.8) < 0.08);
    assert.ok(peak(0, 0.3) > 0.045 && peak(0.5, 0.7) > 0.045);
    assert.equal(peak(0.35, 0.48), 0);
    assert.equal(peak(0.78, 0.8), 0);
  }
});
test("the meter is driven by output, decays and reads zero in silence", () => {
  let amplitude = 0;
  const meter = levelMeter({
    createAnalyser: () => ({
      getFloatTimeDomainData: (data) => data.fill(amplitude),
    }),
  });
  assert.equal(meter.read(0), 0);
  amplitude = 0.4;
  const peak = meter.read(0.1);
  assert.ok(peak >= 5);
  amplitude = 0;
  assert.equal(meter.read(0.11), peak);
  assert.equal(meter.read(0.2), peak - 1);
  for (let i = 3; i < 12; i++) meter.read(i * 0.1);
  assert.equal(meter.read(1.3), 0);
});

test("punch-in on the archive shot keeps the woman's head on screen", () => {
  const scene = new Scene(),
    camera = new PerspectiveCamera(75, 1.8, 0.035, 38);
  camera.position.set(0, 1.22, -6.24);
  const target = new Vector3(5.45, 1.04, -5.69);
  camera.lookAt(target);
  const rec = tape(scene, { value: 0 }, () => {});
  rec.frame(camera, target, 1.84, true);
  const focus = scene.children[0].children[0].material.uniforms.focus.value;
  const crown = target.clone().setY(1.66).project(camera);
  const y = (0.5 + 0.5 * crown.y - rec.center.y) / rec.size.y;
  assert.ok(Math.abs(y - focus.y) < 0.24);
});
