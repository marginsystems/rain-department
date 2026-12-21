import { storage } from "./records.js";
export function open(x, z) {
  if (storage(x, z)) return false;
  if (Math.abs(Math.abs(x) - 2.09) < 0.82 && Math.abs(z - 3.44) < 0.53)
    return false;

  if (
    Math.abs(x) > 7.57 ||
    Math.abs(z) > 7.5 ||
    (x > 1 && x < 1.84 && Math.abs(z) < 0.58)
  )
    return false;
  for (const row of [0, -3.7, 5.6])
    for (let i = -2; i <= 2; i++) {
      let dx = x - i * 2.86,
        dz = z - row;
      if (
        (Math.abs(dx) < 1.38 && dz > -0.65 && dz < 0.62) ||
        (Math.abs(dx + 1.17) < 0.21 && dz > -0.6 && dz < 1.12) ||
        Math.hypot(dx - 0.52, dz - 0.92) < 0.5
      )
        return false;
    }
  return true;
}
