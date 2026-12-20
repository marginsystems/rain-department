import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export function office(scene) {
  let seed = 832;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function canvas(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"));
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  function surface(kind) {
    const map = canvas(512, 512, (c) => {
      c.fillStyle = "#ddd";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 55000; i++) {
        let x = rand() * 512,
          y = rand() * 512;
        c.fillStyle = rand() < 0.5 ? "#ffffff70" : "#15100945";
        c.fillRect(x, y, 1 + rand() * 2, kind === 1 ? rand() * 13 : 2);
        if (kind === 2 && i % 50 === 0) {
          c.fillStyle = "#50281560";
          c.fillRect(x, y, 2, rand() * 6);
        }
      }
      if (kind === 2) {
        for (let i = 0; i < 180; i++) {
          const x = rand() * 512,
            y = rand() * 512;
          c.fillStyle = "#39241123";
          c.fillRect(x, y, rand() * 2, rand() * 145);
          c.fillStyle = "#4f240e63";
          c.fillRect(x, y, rand() * 4, rand() * 6);
        }
      }
      if (kind === 1) {
        c.fillStyle = "#0003";
        for (let i = 0; i < 512; i += 3) c.fillRect(0, i, 512, 1);
      }
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return map;
  }
  const maps = [surface(0), surface(1), surface(2)];
  const mats = new Map(),
    batches = new Map();
  function mat(color, kind = 0) {
    const key = color + ":" + kind;
    if (!mats.has(key))
      mats.set(
        key,
        new T.MeshStandardMaterial({
          color,
          map: maps[kind],
          roughness: kind === 2 ? 0.38 : 0.83,
          metalness: kind === 2 ? 0.24 : 0,
        }),
      );
    return mats.get(key);
  }
  const lit = (color) => new T.MeshBasicMaterial({ color });
  const unit = new T.BoxGeometry(),
    round = new T.SphereGeometry(1, 12, 8),
    rod = new T.CylinderGeometry(1, 1, 1, 14);
  let ox = 0,
    oz = 0;
  function shape(g, x, y, z, w, h, d, m, ry = 0, rx = 0, rz = 0) {
    if (typeof m === "number") m = mat(m);
    const o = new T.Object3D();
    o.position.set(x + ox, y, z + oz);
    o.scale.set(w, h, d);
    o.rotation.set(rx, ry, rz, "YXZ");
    o.updateMatrix();
    const key = g.uuid + m.uuid;
    if (!batches.has(key)) batches.set(key, { g, m, a: [] });
    batches.get(key).a.push(o.matrix);
  }
  const box = (...a) => shape(unit, ...a),
    ball = (...a) => shape(round, ...a),
    tube = (...a) => shape(rod, ...a);
  const bevels = new Map();
  function soft(x, y, z, w, h, d, m, r = 0.02, ...rot) {
    const k = [w, h, d, r].join();
    if (!bevels.has(k)) bevels.set(k, new RoundedBoxGeometry(w, h, d, 1, r));
    shape(bevels.get(k), x, y, z, 1, 1, 1, m, ...rot);
  }
  const black = 0x17191b,
    steel = mat(0x858989, 2),
    ivory = mat(0xc2bfa9, 2),
    cloth = mat(0x424c56, 1),
    navy = mat(0x293b54, 1);
  function print(x, y, z, w, h, title, paper = false, angle = 0) {
    const map = canvas(384, Math.round((384 * h) / w), (c) => {
      const H = c.canvas.height;
      c.fillStyle = paper ? "#d9d5bd" : "#172027";
      c.fillRect(0, 0, 384, H);
      c.fillStyle = paper ? "#252521" : "#eee";
      c.font = "bold " + (paper ? 24 : Math.min(70, H * 0.66)) + "px monospace";
      c.textAlign = "center";
      c.fillText(title, 192, paper ? 55 : H * 0.72, 350);
      if (paper) {
        for (let i = 83; i < H - 25; i += 15)
          for (let j = 23; j < 334; j += 75)
            c.fillRect(j, i, rand() * 58 + 9, rand() * 3 + 1);
        c.strokeStyle = "#7d281fb0";
        c.lineWidth = 4;
        c.rotate(-0.18);
        c.strokeRect(99, H * 0.8, 148, 39);
        c.fillStyle = c.strokeStyle;
        c.fillText("REDACTED", 174, H * 0.8 + 28);
      }
    });
    box(x, y, z, w, h, 0.004, new T.MeshStandardMaterial({ map }), 0, 0, angle);
  }
  function cabinet(x, z, n, w) {
    let H = n * 0.319;
    box(x, H / 2, z, w, H, 0.61, steel);
    for (let i = 0; i < n; i++) {
      let y = 0.16 + i * 0.319;
      soft(x, y, z + 0.32, w - 0.012, 0.309, 0.033, ivory, 0.005);
      box(x, y + 0.065, z + 0.343, 0.137, 0.051, 0.014, steel);
      box(x, y + 0.065, z + 0.351, 0.118, 0.036, 0.002, 0xb8b393);
      for (let s of [-1, 1])
        box(x + s * 0.084, y - 0.006, z + 0.36, 0.019, 0.024, 0.05, steel);
      tube(x, y - 0.006, z + 0.385, 0.012, 0.18, 0.012, steel, 0, 0, 1.57);
      ball(x - 0.144, y, z + 0.34, 0.013, 0.013, 0.006, black);
    }
  }
  const contact = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: canvas(128, 128, (c) => {
      const grad = c.createRadialGradient(64, 64, 4, 64, 64, 64);
      grad.addColorStop(0, "#000f");
      grad.addColorStop(0.56, "#000b");
      grad.addColorStop(1, "#0000");
      c.fillStyle = grad;
      c.fillRect(0, 0, 128, 128);
    }),
  });
  function station(x, z, id) {
    for (const [u, v, w, d] of [
      [-0.59, 0.14, 0.54, 0.44],
      [-0.1, -0.119, 0.77, 0.55],
      [-0.09, 0.264, 0.76, 0.265],
      [0.74, 0.15, 0.61, 0.36],
      [-0.95, -0.09, 0.46, 0.48],
      [0.85, -0.23, 0.52, 0.46],
    ]) {
      const shadow = new T.Mesh(new T.PlaneGeometry(w, d), contact);
      shadow.position.set(u + x, 0.759, v + z);
      shadow.rotation.x = -Math.PI / 2;
      scene.add(shadow);
    }

    ox = x;
    oz = z;
    box(0, 1, -0.46, 2.37, 2, 0.06, cloth);
    box(0, 2, -0.46, 2.39, 0.031, 0.076, steel);
    box(-1.17, 1, 0.23, 0.06, 2, 1.39, cloth);
    box(-1.17, 2, 0.23, 0.076, 0.031, 1.39, steel);
    box(-1.17, 1, 0.93, 0.075, 2, 0.026, steel);
    for (let i = -1; i <= 1; i++)
      box(0.58 * i, 1, -0.425, 0.012, 1.96, 0.01, steel);
    print(-0.96, 1.913, -0.411, 0.32, 0.097, id + " | OPS");
    for (let i of [-3, -2, 1, 2, 3]) {
      let px = i * 0.29 + rand() * 0.062,
        py = 1.56 + rand() * 0.18;
      print(
        px,
        py,
        -0.406,
        0.214,
        0.3,
        ["INTERNAL", "INCIDENT LOG", "TRANSFER"][Math.floor(rand() * 3)],
        true,
        rand() * 0.29 - 0.145,
      );
      ball(px, py + 0.126, -0.394, 0.01, 0.01, 0.009, 0x752917);
    }
    soft(0, 0.726, 0, 2.29, 0.064, 0.835, mat(0x737e7b, 2), 0.012);
    cabinet(-0.885, 0.015, 2, 0.466);
    box(0.99, 0.35, 0, 0.063, 0.7, 0.74, steel);
    // swivel base, case, inset CRT glass
    tube(-0.1, 0.79, -0.109, 0.164, 0.065, 0.164, ivory);
    soft(-0.1, 1.018, -0.186, 0.405, 0.35, 0.38, ivory, 0.032);
    soft(-0.1, 1.035, 0.003, 0.377, 0.275, 0.022, black, 0.01);
    soft(-0.1, 1.035, 0.014, 0.353, 0.251, 0.017, mat(0x10151d, 2), 0.008);
    for (let j = 0; j < 5; j++)
      box(0.013 + j * 0.013, 0.884, 0.008, 0.009, 0.012, 0.009, steel);
    box(0.072, 0.885, 0.011, 0.009, 0.005, 0.006, lit(0xfe7127));
    for (let j = 0; j < 12; j++)
      box(-0.298, 1.076, -0.105 - j * 0.014, 0.011, 0.097, 0.005, black);
    soft(-0.09, 0.776, 0.269, 0.48, 0.032, 0.165, ivory, 0.01);
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 17; k++)
        box(
          -0.303 + k * 0.0265,
          0.798,
          0.215 + j * 0.026,
          0.023,
          0.015,
          0.022,
          j === 0 || k > 13 ? steel : 0xe3deca,
        );
    box(0.3, 0.761, 0.23, 0.22, 0.004, 0.26, black);
    ball(0.282, 0.782, 0.246, 0.036, 0.026, 0.059, ivory);
    for (let i = 0; i < 4; i++) {
      box(0.924 - i * 0.064, 0.92, -0.238, 0.06, 0.32, 0.249, black);
      box(0.924 - i * 0.064, 0.944, -0.111, 0.04, 0.155, 0.006, 0xd5cbbb);
      box(0.924 - i * 0.064, 0.876, -0.105, 0.03, 0.009, 0.005, steel);
    }
    for (let i = 0; i < 8; i++)
      box(
        0.737,
        0.765 + 0.008 * i,
        0.155,
        0.31,
        0.007,
        0.214,
        i % 3 ? 0xd0cec1 : 0x826543,
        rand() * 0.19,
      );
    // phone
    soft(-0.59, 0.807, 0.134, 0.257, 0.095, 0.24, ivory, 0.017, 0, 0.17);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        box(
          -0.578 + j * 0.034,
          0.864 - i * 0.005,
          0.095 + i * 0.034,
          0.028,
          0.013,
          0.026,
          black,
        );
    soft(-0.674, 0.91, 0.135, 0.057, 0.045, 0.265, ivory, 0.022);
    for (let i of [-1, 1])
      soft(-0.674, 0.879, 0.135 + i * 0.099, 0.077, 0.07, 0.078, ivory, 0.02);
    for (let i = 0; i < 27; i++) {
      const a = i / 26;
      ball(
        -0.686 - 0.074 * Math.sin(a * 3.14),
        0.904 - 0.131 * Math.sin(a * 2.05),
        0.029 - 0.22 * a,
        0.013,
        0.009,
        0.008,
        black,
      );
    }
    for (let i = 0; i < 18; i++)
      box(
        -0.958,
        0.764 + i * 0.005,
        -0.095,
        0.253,
        0.004,
        0.31,
        i % 5 ? 0xc7c3a8 : black,
        rand() * 0.12,
      );
    // chair
    const cx = 0.52,
      cz = 0.92;
    tube(cx, 0.243, cz, 0.036, 0.38, 0.036, black);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      box(
        cx + 0.15 * Math.sin(a),
        0.105,
        cz + 0.15 * Math.cos(a),
        0.04,
        0.045,
        0.33,
        black,
        a,
        0.13,
      );
      ball(
        cx + 0.298 * Math.sin(a),
        0.041,
        cz + 0.298 * Math.cos(a),
        0.035,
        0.04,
        0.04,
        black,
      );
    }
    soft(cx, 0.472, cz, 0.49, 0.102, 0.47, navy, 0.048, 1.03);
    soft(
      cx + 0.211,
      0.783,
      cz + 0.13,
      0.482,
      0.505,
      0.111,
      navy,
      0.055,
      1.03,
      0.13,
    );
    box(cx + 0.27, 0.614, cz + 0.17, 0.075, 0.39, 0.049, black, 1.03);
  }
  for (let z of [0, -3.7, 5.6])
    for (let i = -2; i <= 2; i++)
      station(i * 2.86, z, "D" + (7 + i + (z === 0 ? 0 : z > 0 ? 5 : -5)));
  ox = oz = 0;
  for (const x of [-2.4, -1.78, 1.78, 2.4]) cabinet(x, 3.44, 5, 0.61);
  cabinet(1.389, 0.008, 5, 0.435);
  for (let i = 0; i < 3; i++)
    box(
      1.386,
      1.62 + i * 0.039,
      0,
      0.335,
      0.038,
      0.381,
      i % 2 ? black : 0xbeb795,
      i * 0.11,
    );
  for (let s of [-1, 1]) {
    box(0, 2, s * 8, 17, 4, 0.14, 0x6b7878);
    box(s * 8, 2, 0, 0.14, 4, 16, 0x687275);
    for (let z = -7; z < 8; z += 2) {
      box(s * 7.91, 2, z, 0.05, 1.95, 1.85, black);
      for (let j = 0; j < 23; j++)
        box(
          s * 7.87,
          1.06 + j * 0.084,
          z,
          0.08,
          0.024,
          1.84,
          steel,
          0,
          0,
          0.43,
        );
    }
  }
  const glow = lit(new T.Color(2.5, 3, 3.7));
  for (let i = -8; i < 8; i++)
    for (let j = -8; j < 8; j++) {
      box(i + 0.5, 3.87, j + 0.5, 0.993, 0.08, 0.993, 0x444745);
      if (i % 4 === -3 || (i % 4 === 2 && j !== 0))
        if (j % 4 === 0) {
          let x = i + 0.5,
            z = j + 0.5;
          box(x, 3.8, z, 0.85, 0.06, 0.55, steel);
          box(x, 3.765, z, 0.8, 0.02, 0.5, glow);
          for (let k = -5; k <= 5; k++)
            box(x + k * 0.067, 3.74, z, 0.014, 0.046, 0.516, steel);
          box(x, 3.74, z, 0.816, 0.05, 0.012, steel);
          const light = new T.PointLight(0xc6e6ff, 1.67, 5);
          light.position.set(x, 3.5, z);
          if (Math.abs(x) < 3 && Math.abs(z) < 5) scene.add(light);
        }
    }
  for (const { g, m, a } of batches.values()) {
    const mesh = new T.InstancedMesh(g, m, a.length);
    a.forEach((v, i) => mesh.setMatrixAt(i, v));
    mesh.castShadow = mesh.receiveShadow = !m.isMeshBasicMaterial;
    scene.add(mesh);
  }
}
