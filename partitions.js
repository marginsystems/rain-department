import { REMIX } from "./remix.config.js";
import { MeshStandardMaterial } from "three";

// Keep wear independent of the random sequence used for papers and desk props.
// Paint it once onto the cloth so it filters with the weave at a distance.
export function partitionFinishes(canvas, fibers) {
  return REMIX.office.partitionColors.map((color, style) => {
    let seed = 4763 + style * 473;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const map = canvas(1024, 1024, (c) => {
      for (let y = 0; y < 2; y++)
        for (let x = 0; x < 2; x++) {
          c.save();
          c.translate(512 * x + 256, 512 * y + 256);
          c.scale(random() < 0.5 ? -1 : 1, random() < 0.5 ? -1 : 1);
          c.drawImage(fibers.image, -256, -256);
          c.restore();
        }
      // Alternating warp threads and shallow compression at the binding.
      for (let x = 0; x < 1024; x += 3) {
        c.fillStyle = x % 2 ? "#27211911" : "#fffbec0e";
        c.fillRect(x, 0, 1, 1024);
      }
      for (let i = 0; i < 4; i++) {
        c.fillStyle = "#211c160d";
        for (let j = 0; j < 12; j++) c.fillRect(0, 0, 1024, 1 + j * j * 0.12);
        c.translate(1024, 0);
        c.rotate(Math.PI / 2);
      }
      // Light patch left by a removed notice and a pair of tack holes.
      if (style !== 0) {
        c.save();
        c.translate(190 + random() * 600, 140 + random() * 140);
        c.rotate((random() - 0.5) * 0.1);
        c.fillStyle = "#e6dec30e";
        c.fillRect(-57, 0, 114, 151);
        for (const x of [-48, 48]) {
          c.fillStyle = "#17151299";
          c.fillRect(x, 7, 2, 2);
        }
        c.restore();
      }
      for (let i = 0; i < 24; i++) {
        const x = random() * 1024,
          y = 550 + random() * 438;
        c.save();
        c.translate(x, y);
        c.rotate((random() - 0.5) * 0.23);
        for (let j = 0; j < 16; j++) {
          c.fillStyle = j % 4 ? "#251e190c" : "#f6eed716";
          c.fillRect(random() * 31, random() * 7, random() * 85, random() * 2);
        }
        c.restore();
      }
      // Uneven moisture wicking above the base channel.
      c.fillStyle = "#191c1c09";
      c.fillRect(0, 960, 1024, 64);
      for (let x = 0; x < 1024; x += 3) {
        const h = 54 + 11 * Math.sin(0.04 * x + style) + random() * 17;
        c.fillStyle = "#25282816";
        c.fillRect(x, 1024 - h, 3, h);
      }
    });
    return new MeshStandardMaterial({ color, map, roughness: 0.94 });
  });
}

// Shared dimensions keep the profiles instanced across the entire office.
export function partitions(
  { box, soft, ball, steel, black, receiver, finishes },
  id,
) {
  const number = Number(id.slice(1));
  const style = [0, 1, 0, 2, 2, 1, 0, 0, 2, 1, 2, 0, 1, 1, 2][number] ?? 0;
  const cloth = finishes[style];
  soft(0, 1, -0.46, 2.37, 2, 0.06, receiver(cloth, "partition"), 0.009);
  soft(-1.17, 1, 0.23, 0.06, 2, 1.39, cloth, 0.009);

  // Rolled aluminium caps over a dark gasket, with separate end returns.
  soft(0, 2, -0.46, 2.39, 0.031, 0.076, steel, 0.007);
  soft(-1.17, 2, 0.244, 0.076, 0.031, 1.33, steel, 0.007);
  soft(-1.17, 1.007, 0.93, 0.075, 2.014, 0.043, steel, 0.008);
  soft(1.181, 0.995, -0.46, 0.03, 1.987, 0.074, steel, 0.006);
  soft(-1.17, 1.008, -0.46, 0.082, 2.016, 0.081, steel, 0.006);
  box(0, 1.982, -0.46, 2.365, 0.006, 0.067, black);
  box(-1.17, 1.982, 0.244, 0.067, 0.006, 1.33, black);

  // Slightly proud skirting, narrow reveal, and exposed fasteners at the aisle.
  box(0, 0.066, -0.46, 2.365, 0.099, 0.072, steel);
  box(-1.17, 0.066, 0.244, 0.072, 0.099, 1.33, steel);
  box(0, 0.122, -0.46, 2.359, 0.013, 0.065, black);
  box(-1.17, 0.122, 0.244, 0.065, 0.013, 1.33, black);
  // Small nicks in the exposed edge of the upright, near chair-arm height.
  for (let i = 0; i < number % 4; i++) {
    const y = 0.62 + 0.021 * ((number * 13 + i * 7) % 12);
    box(
      -1.195,
      y,
      0.9516,
      0.012 + 0.004 * i,
      0.002,
      0.0016,
      black,
      0,
      0,
      0.07 * i,
    );
  }
  for (const y of [0.18, 1.84]) {
    ball(-1.17, y, 0.951, 0.006, 0.006, 0.002, black);
    ball(1.196, y, -0.46, 0.002, 0.006, 0.006, black);
  }
  for (let i = -1; i <= 1; i++)
    box(0.58 * i, 1, -0.425, 0.012, 1.96, 0.01, steel);
  for (const x of [-0.58, 0.58])
    box(x, 1.05, -0.491, 0.013, 1.86, 0.006, steel);
  // Some units have a retrofitted accessory track or replacement rub strip.
  if (style !== 0) {
    const height = style === 1 ? 1.34 : 0.79;
    box(0, height, -0.496, 2.35, 0.043, 0.012, steel);
    box(0, height, -0.503, 2.345, 0.009, 0.004, black);
    box(-1.206, height, 0.244, 0.012, 0.043, 1.33, steel);
    box(-1.213, height, 0.244, 0.004, 0.009, 1.325, black);
  }
}
