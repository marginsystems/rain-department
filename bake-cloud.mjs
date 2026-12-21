// Two interleaved fields: optical density and light transmitted through the
// cloud toward a bank of skylight. Voxel axes follow Three.js X, Y, Z.
import { writeFileSync } from "node:fs";
const W = 288,
  H = 96;
const bytes = new Uint8Array(W * H * W * 2);
const index = (x, y, z) => 2 * (x + W * (y + H * z));
function hash(x, y, z) {
  let h =
    Math.imul(x, 1597334677) ^
    Math.imul(y, 3812015801) ^
    Math.imul(z, 2798796415);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
function noise(x, y, z) {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z);
  const a = smooth(x - i),
    b = smooth(y - j),
    c = smooth(z - k);
  const slice = (l) =>
    mix(
      mix(hash(i, j, l), hash(i + 1, j, l), a),
      mix(hash(i, j + 1, l), hash(i + 1, j + 1, l), a),
      b,
    );
  return mix(slice(k), slice(k + 1), c);
}
const sat = (x) => Math.max(0, Math.min(x, 1));
for (let z = 0; z < W; z++)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const u = (x - 144) / 48,
        v = (y - 48) / 48,
        w = (z - 144) / 48;
      const radius = Math.hypot(u, w * 1.09);
      const p = u + 0.53 * noise(u * 1.7, v, w * 1.7),
        q = w + 0.53 * noise(w * 2, v, u * 2);
      let n = 0,
        f = 1.86,
        a = 0.51;
      for (let k = 0; k < 6; k++) {
        const m = noise(12 + p * f, 7 + v * f, 5 + q * f);
        n += a * (0.8 * m + 0.2 * (1 - Math.abs(2 * m - 1)));
        f *= 2.04;
        a *= 0.55;
      }
      const bottom =
        0.46 +
        0.36 * v -
        0.061 * radius * radius -
        0.32 * Math.exp(-9 * ((u + 0.24) ** 2 + (w + 0.23) ** 2)) -
        0.29 * Math.exp(-8 * ((u - 0.81) ** 2 + (w - 0.46) ** 2));
      const d =
        sat((n + bottom - 1.025) * 5) *
        smooth(sat((1 - Math.abs(v)) * 6)) *
        smooth(sat((2.9 - radius) * 2));
      bytes[index(x, y, z)] = Math.round(255 * d);
    }
for (let z = 0; z < W; z++)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = index(x, y, z);
      if (!bytes[i]) continue;
      const a = x - 132,
        b = y - 53,
        c = z - 133;
      const d = x - 183,
        e = y - 56,
        f = z - 166;
      function light(a, b, c) {
        const dist = Math.hypot(a, b, c);
        const steps = Math.min(44, Math.ceil(dist * 0.65));
        let optical = 0;
        for (let j = 1; j < steps; j++) {
          const t = j / steps;
          optical +=
            bytes[
              index(
                Math.round(x - a * t),
                Math.round(y - b * t),
                Math.round(z - c * t),
              )
            ] / 255;
        }
        return Math.exp(
          -dist * (0.039 + (0.139 * optical) / Math.max(steps, 1)),
        );
      }
      bytes[i + 1] = Math.round(
        255 * Math.min(1, light(a, b, c) + light(d, e, f) * 0.89),
      );
    }
writeFileSync("anvil.bin", bytes);
