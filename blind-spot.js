import { Vector3 } from "three";
import { open } from "./floor.js";

// The archive aisle has a clear run at shoulder height. A screen projection
// alone also accepts a figure behind the fabric of a partition.
export function clearView(eye, target) {
  const dx = target.x - eye.x,
    dz = target.z - eye.z;
  const steps = Math.ceil(Math.hypot(dx, dz) / 0.08);
  for (let i = 1; i <= steps; i++) {
    if (!open(eye.x + (dx * i) / steps, eye.z + (dz * i) / steps)) return false;
  }
  return true;
}

export function blindSpot() {
  const point = new Vector3(),
    candidate = new Vector3(),
    forward = new Vector3();
  let seen = false,
    goneAt,
    moved = false;
  return (camera, source, age) => {
    if (moved || age > 6.9) return;
    camera.updateMatrixWorld();
    const screen = point.copy(source).project(camera);
    const behind = screen.z > 1 || screen.z < -1;
    if (
      !behind &&
      Math.abs(screen.x) < 0.84 &&
      Math.abs(screen.y) < 0.87 &&
      clearView(camera.position, source)
    )
      seen = true;
    // Insist on a horizontal turn. Looking down at her feet is not enough.
    camera.getWorldDirection(forward);
    const dx = source.x - camera.position.x,
      dz = source.z - camera.position.z;
    const dot = dx * forward.x + dz * forward.z;
    if (!seen || dot > -0.1 || (!behind && Math.abs(screen.x) < 1.45)) {
      goneAt = undefined;
      return;
    }
    goneAt ??= age;
    if (age < 2.1 || age - goneAt < 0.32) return;
    const eye = camera.position;
    if (eye.z > -5.04 || Math.abs(eye.x) > 2.35) return;
    const distance = Math.hypot(source.x - eye.x, source.z - eye.z);
    if (distance < 3.75) return;
    candidate.copy(source).lerp(eye, 1 - 2.38 / distance);
    candidate.y = source.y;
    if (!clearView(eye, candidate)) return;
    moved = true;
    return candidate;
  };
}
