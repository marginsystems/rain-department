import { Vector3 } from "three";
import { open } from "./floor.js";

// Test the full corridor again after strafing, including the space behind
// the head at spawn so the crawler's legs don't appear through a partition.
function lane(eye, dx, dz, length) {
  for (let s = 0.07; s <= length; s += 0.07)
    if (!open(eye.x + s * dx, eye.z + s * dz)) return false;
  return true;
}

export function hunt(play, random = Math.random) {
  const view = new Vector3(),
    target = new Vector3();
  let next = Infinity,
    pass,
    caughtUntil = 0,
    age = 0,
    sound,
    lastPose;
  function watched(camera, x, z) {
    target.set(x, 0.57, z).project(camera);
    return (
      target.z < 1 &&
      target.z > -1 &&
      Math.abs(target.x) < 0.95 &&
      Math.abs(target.y) < 0.97
    );
  }
  function clear(t) {
    sound?.stop();
    pass = null;
    next = t + 9 + random() * 12;
  }
  return {
    arm(t, delay = 6) {
      next = t + delay;
    },
    update(camera, t, dt) {
      if (caughtUntil) {
        if (t < caughtUntil) {
          const fall = 2.4 - (caughtUntil - t);
          return { dead: true, fall, attacker: fall < 0.86 ? lastPose : null };
        }
        lastPose = undefined;
        caughtUntil = 0;
        return { respawn: true };
      }
      if (t < next) return {};
      const eye = camera.position;
      camera.updateMatrixWorld();
      if (!pass) {
        camera.getWorldDirection(view);
        const yaw = Math.atan2(view.x, view.z);
        const side = random() < 0.5 ? 1 : -1;
        for (const offset of [0.54, -0.54, 0.28, -0.28, 0, 0.78, -0.78]) {
          const dx = Math.sin(yaw + offset * side),
            dz = Math.cos(yaw + offset * side);
          for (const d of [5.6, 4.6, 3.6]) {
            const x = eye.x + dx * d,
              z = eye.z + dz * d;
            if (!watched(camera, x, z) || !lane(eye, dx, dz, d + 0.78))
              continue;
            pass = { x, z, distance: 0, strength: 1, glance: 1 };
            age = 0;
            sound = play("crawl", pass, 0.85);
            break;
          }
          if (pass) break;
        }
        if (!pass) {
          next = t + 0.22;
          return {};
        }
      }
      const x = pass.x - eye.x,
        z = pass.z - eye.z,
        d = Math.hypot(x, z);
      if (!watched(camera, pass.x, pass.z) || !lane(eye, x / d, z / d, d)) {
        clear(t);
        return { escaped: true };
      }
      age += dt;
      const step = dt * Math.min(4.4, 0.52 + 0.58 * age * age);
      if (d - step <= 1.24) {
        lastPose = { ...pass, angle: Math.atan2(z, -x), glance: 0 };
        clear(t);
        caughtUntil = t + 2.4;
        play("impact", null, 0.9);
        return { dead: true, fall: 0, attacker: lastPose };
      }
      pass.angle = Math.atan2(z, -x);
      // The initial sideways glance snaps forward as the crawl accelerates.
      pass.glance = 1 - Math.min(1, Math.max(0, (age - 0.5) * 7));
      pass.x -= (x / d) * step;
      pass.z -= (z / d) * step;
      pass.distance += step;
      sound?.track?.(target.set(pass.x, 0.45, pass.z));
      return { pass, pressure: Math.min(1, age / 3), warn: age > 0.48 };
    },
  };
}
