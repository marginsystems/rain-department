import { Vector4 } from "three";

// Each foot plants on alternate half cycles of the existing head bob.
// Keep the queue in floor-local coordinates (world X, -world Z).
export function footsteps() {
  const impacts = Array.from({ length: 4 }, () => new Vector4(0, 0, -10, 0));
  let cursor = 0,
    previous;
  return {
    impacts,
    reset() {
      previous = undefined;
      for (const hit of impacts) hit.w = 0;
    },
    update(time, x, z, yaw, phase, speed) {
      const stride = Math.floor((phase + Math.PI / 4) / Math.PI);
      if (stride === previous) return;
      previous = stride;
      if (speed < 0.25) return;
      const side = stride % 2 ? -0.108 : 0.108;
      impacts[cursor].set(
        x + side * Math.cos(yaw),
        -z + side * Math.sin(yaw),
        time,
        Math.min(1.25, speed * 0.57),
      );
      cursor = (cursor + 1) % impacts.length;
    },
  };
}
