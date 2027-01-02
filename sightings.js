import { REMIX } from "./remix.config.js";
import { Vector3, MathUtils } from "three";

const { firstGlimpse, nextGlimpse, glimpseSpeed } = REMIX.crawler;

// Clear corridors between rows, plus the two side aisles. Reserve room for
// the extended hands and trailing feet on both ends of each short run.
function routes(open) {
  const paths = [];
  function lane(x, z, dx, dz) {
    for (let i = -12; i <= 12; i++) {
      const cx = x + i * 0.5 * dx,
        cz = z + i * 0.5 * dz;
      let clear = true;
      for (let j = -14; j <= 14; j++) {
        if (!open(cx + dx * j * 0.2, cz + dz * j * 0.2)) {
          clear = false;
          break;
        }
      }
      if (clear) paths.push({ x: cx, z: cz, dx, dz });
    }
  }
  for (const z of [-6.1, -2.05, -1.1, 1.63, 2.55, 4.46, 7.29]) lane(0, z, 1, 0);
  for (const x of [-7.37, 7.37]) lane(x, 0, 0, 1);
  return paths;
}

export function sightings(open, random = Math.random) {
  const paths = routes(open);
  const screen = new Vector3(),
    forward = new Vector3();
  let remaining = firstGlimpse[0] + random() * firstGlimpse[1],
    active = null,
    retry = 0;
  function select(camera) {
    const eye = camera.position;
    const options = [];
    for (const path of paths) {
      const { x, z, dx, dz } = path;
      const distance = Math.hypot(x - eye.x, z - eye.z);
      if (distance < 2.25 || distance > 6.5) continue;
      screen.set(x, 0.55, z).project(camera);
      const side = Math.sign(screen.x);
      if (
        screen.z > 1 ||
        screen.z < 0 ||
        Math.abs(screen.x) < 0.52 ||
        Math.abs(screen.x) > 0.81 ||
        Math.abs(screen.y) > 0.84
      )
        continue;
      // Test the sightline against the same padded obstacles used by walking.
      let blocked = false;
      for (let i = 0.2; i < distance; i += 0.18) {
        if (
          !open(
            MathUtils.lerp(eye.x, x, i / distance),
            MathUtils.lerp(eye.z, z, i / distance),
          )
        ) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      const direction =
        screen.set(x + 0.6 * dx, 0.55, z + 0.6 * dz).project(camera).x * side >
        screen.set(x - 0.6 * dx, 0.55, z - 0.6 * dz).project(camera).x * side
          ? 1
          : -1;
      options.push({
        x,
        z,
        dx: direction * dx,
        dz: direction * dz,
        side,
        heading: camera.getWorldDirection(new Vector3()).setY(0).normalize(),
        age: 0,
      });
    }
    return options[Math.floor(random() * options.length)];
  }
  return (camera, dt, travel, exploring) => {
    if (!exploring) {
      active = null;
      return null;
    }
    retry -= dt;
    if (!active) {
      remaining -= travel;
      if (travel < 0.002 || remaining > 0 || retry > 0) return null;
      camera.updateMatrixWorld();
      active = select(camera);
      retry = 0.19;
      if (!active) return null;
      remaining = nextGlimpse[0] + random() * nextGlimpse[1];
    }
    const { x, z, dx, dz, side } = active;
    active.age += dt;
    const d = active.age * glimpseSpeed;
    const px = x + dx * d,
      pz = z + dz * d;
    camera.updateMatrixWorld();
    screen.set(px, 0.53, pz).project(camera);
    camera.getWorldDirection(forward).setY(0).normalize();
    const toward =
      side * (active.heading.x * forward.z - active.heading.z * forward.x);
    // Kill the entire sighting (including its reflection) before it can be
    // centered. Turning back cannot resurrect it.
    if (
      toward > 0.14 ||
      d > 1.54 ||
      screen.z > 1 ||
      screen.x * side < 0.42 ||
      Math.abs(screen.x) > 1.42 ||
      Math.hypot(px - camera.position.x, pz - camera.position.z) < 1.8
    ) {
      active = null;
      return null;
    }
    return {
      x: px,
      z: pz,
      angle: Math.atan2(-dz, dx),
      distance: d,
      strength:
        MathUtils.smoothstep(d, 0, 0.27) *
        (1 - MathUtils.smoothstep(d, 1, 1.54)),
    };
  };
}
