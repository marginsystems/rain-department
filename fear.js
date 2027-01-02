import { REMIX } from "./remix.config.js";
import { Vector3, MathUtils } from "three";
import { open } from "./floor.js";
const probe = new Vector3(),
  projected = new Vector3(),
  lookDir = new Vector3();
export function visible(camera, p) {
  const eye = camera.position;
  for (const distance of [-0.6, 0, 0.49]) {
    probe.set(
      p.x + distance * Math.cos(p.angle),
      0.48,
      p.z - distance * Math.sin(p.angle),
    );
    projected.copy(probe).project(camera);
    if (
      projected.z < 0 ||
      projected.z >= 1 ||
      Math.abs(projected.x) > 0.99 ||
      Math.abs(projected.y) > 0.98
    )
      continue;
    const steps = Math.ceil(eye.distanceTo(probe) / 0.1);
    let clear = true;
    for (let j = 1; j < steps; j++)
      if (
        !open(
          MathUtils.lerp(eye.x, probe.x, j / steps),
          MathUtils.lerp(eye.z, probe.z, j / steps),
        )
      ) {
        clear = false;
        break;
      }
    if (clear) return true;
  }
  return false;
}
export const crossingDuration = REMIX.crawler.crossingSeconds;
const { firstFlicker, nextFlicker, flickerSeconds } = REMIX.power;
export function encounters(play) {
  let left = 0,
    used = false,
    seen = false,
    gone = false,
    watching = false;
  return (camera, t, stage, elapsed, passing) => {
    camera.updateMatrixWorld();
    const pos = camera.position;
    if (
      !used &&
      stage === 0 &&
      Math.hypot(pos.x + 0.68, pos.z - 2.96) < 0.56 &&
      camera.getWorldDirection(lookDir).x < -0.34
    ) {
      left = t;
      used = true;
    }
    let p = passing;
    if (stage === 0 && used && t - left < 0.68) {
      const d = (t - left) * REMIX.crawler.firstSpeed;
      p = {
        x: -2.53 - d,
        z: 1.83,
        angle: Math.PI,
        distance: d,
        strength: 1 - MathUtils.smoothstep(d, 1.84, 2.56),
      };
    }
    if (stage === 2 && elapsed < crossingDuration) {
      const d = elapsed * REMIX.crawler.crossingSpeed;
      p = {
        x: -4.45 + d,
        z: 4.32,
        angle: 0,
        distance: d,
        strength: 1 - MathUtils.smoothstep(d, 8.4, 9.12),
        glance: Math.exp(-((d - 4.2) ** 2) * 3),
      };
    }
    if (!p) {
      gone = seen = false;
    }
    const inSight = !!p && !gone && visible(camera, p);
    if (seen && !inSight && p) gone = true;
    if (inSight && !watching) play("crawl", p, 0.66);
    watching = inSight;
    seen ||= inSight;
    return { pass: gone ? null : p, inSight };
  };
}
export function failures(fixtures, play, now = 0) {
  let next = now + firstFlicker[0] + Math.random() * firstFlicker[1],
    restore = 0,
    broken;
  return (t, enabled) => {
    if (broken && t >= restore) {
      broken.bulb.color.copy(broken.color);
      broken.light.intensity = broken.base;
      broken = null;
    }
    if (!enabled || t < next || !fixtures.length) return;
    next = t + nextFlicker[0] + Math.random() * nextFlicker[1];
    broken = fixtures[Math.floor(Math.random() * fixtures.length)];
    restore = t + flickerSeconds[0] + Math.random() * flickerSeconds[1];
    broken.base = broken.light.intensity;
    broken.light.intensity = 0;
    broken.bulb.color.setHex(0x25272a);
    play("snap", broken.light.position, 0.73);
  };
}
