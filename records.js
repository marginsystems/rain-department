import { Vector3 } from "three";

// The rear storage lines stop short of both side aisles.
export function storage(x, z) {
  return z < -6.83 && Math.abs(x) < 6.77;
}

export function records(play, folder) {
  const facing = new Vector3();
  const stops = [
    {
      x: 0,
      z: -7.19,
      hint: "Find file 0614 beside the water cooler",
      prompt: "TAKE FILE 0614",
    },
    {
      x: 2.86,
      z: 0.36,
      hint: "Return file 0614 to desk D8",
      prompt: "OPEN FILE 0614",
    },
  ];
  let index = 0,
    readAt;
  return (camera, t, touch, action = false) => {
    const spot = stops[index];
    if (!spot)
      return t - readAt < 6
        ? "UNIT 0614   /   REPORTED MISSING   /   01:27"
        : "";
    const dx = spot.x - camera.position.x,
      dz = spot.z - camera.position.z;
    camera.getWorldDirection(facing);
    const d = Math.hypot(dx, dz);
    const near = d < 1.46 && dz < 0 && facing.x * dx + facing.z * dz > 0.52 * d;
    if (near && action) {
      play(index ? "slam" : "lift", spot, 0.29);
      folder.visible = index === 1;
      if (folder.visible) {
        folder.position.set(3.59, 0.849, 0.155);
        folder.rotation.y = -0.21;
      }
      if (++index === 2) {
        readAt = t;
        play("breath", null, 0.6);
      }
      return "";
    }
    if (near) return (touch ? "USE" : "[ E ]") + "  " + spot.prompt;
    // Wide cubicle banks have continuous backs. Lead the player around an end.
    const eye = camera.position;
    const outside = Math.abs(eye.x) > 7.13;
    if (!index && eye.z > -4.42)
      return outside
        ? "Follow the side aisle toward D2  /  ARCHIVES"
        : "Reach the side aisle  /  ARCHIVES beyond D2";
    if (index && eye.z < 0.61)
      return outside
        ? "Follow the side aisle to D9  /  D8"
        : "Carry 0614 around the row via the side aisle";
    const bearing = Math.atan2(
      facing.z * dx - facing.x * dz,
      facing.x * dx + facing.z * dz,
    );
    const cue =
      Math.abs(bearing) > 2.42
        ? "TURN AROUND"
        : Math.abs(bearing) < 0.34
          ? "AHEAD"
          : bearing > 0
            ? "LEFT"
            : "RIGHT";
    return spot.hint + "  /  " + cue;
  };
}

export function archives({ box, soft, tube, steel, black, ivory, mat, sign }) {
  const carton = mat(0x967d59, 1),
    enamel = mat(0x415354, 2);
  for (const x of [-5.6, -3.68, -1.76, 1.98, 3.9, 5.82]) {
    for (const side of [-1, 1]) {
      box(x + 0.88 * side, 1.23, -7.56, 0.045, 2.46, 0.54, enamel);
      for (let i = 0; i < 14; i++)
        box(
          x + 0.88 * side,
          0.23 + 0.154 * i,
          -7.286,
          0.014,
          0.046,
          0.006,
          black,
        );
    }
    for (let i = 0; i < 5; i++) {
      const y = 0.14 + i * 0.51;
      box(x, y, -7.56, 1.78, 0.047, 0.56, steel);
      for (let k = -1; k <= 1; k++) {
        const n = Math.floor(Math.abs(x * 31)) + k + i * 7;
        if (n % 5 === 0) continue;
        const u = x + k * 0.55,
          z = -7.55 + 0.024 * (n % 3);
        box(u, y + 0.21, z, 0.49, 0.37, 0.42, n % 3 ? carton : ivory);
        box(u, y + 0.398, z, 0.506, 0.058, 0.44, n % 3 ? carton : ivory);
        box(u, y + 0.295, z + 0.211, 0.143, 0.044, 0.006, black);
        box(u, y + 0.17, z + 0.212, 0.204, 0.09, 0.005, ivory);
        for (let j = 0; j < 3; j++)
          box(
            u - 0.014 * j,
            y + 0.192 - j * 0.019,
            z + 0.216,
            0.137 - 0.028 * j,
            0.006,
            0.002,
            black,
          );
      }
    }
  }
  sign(0, 2.19, -7.84, 1.55, 0.32, "RECORDS   /   0614");
  soft(0, 0.51, -7.55, 0.65, 1.02, 0.55, enamel, 0.014);
  for (let i = 0; i < 3; i++) {
    const y = 0.19 + 0.32 * i;
    soft(0, y, -7.26, 0.61, 0.293, 0.043, steel, 0.009);
    box(0, y, -7.227, 0.215, 0.057, 0.038, black);
    box(0, y + 0.025, -7.21, 0.21, 0.021, 0.021, ivory);
  }
  sign(0, 1.28, -7.83, 0.62, 0.14, "0614");
  // Water cooler with a ribbed carboy, recessed tap bay and slotted drip tray.
  const x = 0.62,
    z = -7.54,
    blue = mat(0x37688a, 2);
  soft(x, 0.53, z, 0.438, 1.06, 0.427, ivory, 0.03);
  soft(x, 0.045, z, 0.451, 0.087, 0.44, black, 0.018);
  soft(x, 0.76, z + 0.21, 0.348, 0.345, 0.04, enamel, 0.018);
  for (const side of [-1, 1]) {
    tube(x + 0.085 * side, 0.828, z + 0.257, 0.022, 0.113, 0.022, steel);
    soft(
      x + 0.085 * side,
      0.88,
      z + 0.275,
      0.062,
      0.038,
      0.11,
      side > 0 ? blue : 0xb93a29,
      0.009,
    );
  }
  box(x, 0.596, z + 0.26, 0.38, 0.034, 0.145, steel);
  for (let i = -6; i <= 6; i++)
    box(x + i * 0.026, 0.614, z + 0.265, 0.011, 0.003, 0.105, black);
  for (let j = 0; j < 8; j++)
    box(x, 0.18 + j * 0.023, z + 0.214, 0.26, 0.008, 0.004, black);
  tube(x, 1.073, z, 0.125, 0.045, 0.125, black);
  tube(x, 1.13, z, 0.077, 0.133, 0.077, blue);
  tube(x, 1.36, z, 0.162, 0.396, 0.162, blue);
  for (const h of [1.185, 1.229, 1.469, 1.51, 1.55])
    tube(x, h, z, 0.171, 0.025, 0.171, blue);
  sign(x, 1.36, z + 0.163, 0.18, 0.077, "SPRING");
}
