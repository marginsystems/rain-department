import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Widths in key units. Leave separate wells for navigation and the number pad.
export function layout() {
  const keys = [];
  function row(y, x, labels) {
    for (const token of labels.split(" ")) {
      const [label, size = "1", height = "1"] = token.split("|");
      if (label)
        keys.push({
          label,
          x: x + size / 2,
          y: y + height / 2,
          w: +size,
          h: +height,
        });
      x += +size;
    }
  }
  row(0, 0, "Esc |1 F1 F2 F3 F4 |0.5 F5 F6 F7 F8 |0.5 F9 F10 F11 F12");
  row(0, 15.4, "Prt Scr Brk");
  row(1.35, 0, "~ 1 2 3 4 5 6 7 8 9 0 - = Backspace|2");
  row(2.35, 0, "Tab|1.5 Q W E R T Y U I O P [ ] \\|1.5");
  row(3.35, 0, "Caps|1.75 A S D F G H J K L ; ' Enter|2.25");
  row(4.35, 0, "Shift|2.25 Z X C V B N M , . / Shift|2.75");
  row(5.35, 0, "Ctrl|1.5 Alt|1.5 Space|9 Alt|1.5 Ctrl|1.5");
  row(1.35, 15.4, "Ins Home PgUp");
  row(2.35, 15.4, "Del End PgDn");
  row(4.35, 16.4, "↑");
  row(5.35, 15.4, "← ↓ →");
  row(1.35, 18.8, "Num / * -");
  row(2.35, 18.8, "7 8 9 +|1|2");
  row(3.35, 18.8, "4 5 6");
  row(4.35, 18.8, "1 2 3 Enter|1|2");
  row(5.35, 18.8, "0|2 .");
  return keys;
}

export function peripherals({ canvas, shape, box, soft, tube, ivory, black }) {
  const keys = layout(),
    geo = new T.BufferGeometry(),
    xyz = [],
    uv = [],
    idx = [];
  // The atlas includes the plastic on each top, so the print cannot z-fight.
  const map = canvas(2048, 1024, (c) => {
    c.fillStyle = "#ece7d3";
    c.fillRect(0, 0, 2048, 1024);
    c.textAlign = "center";
    c.textBaseline = "middle";
    keys.forEach(({ label, w, h }, i) => {
      const x = (i % 16) * 128,
        y = Math.floor(i / 16) * 128;
      const mod =
        (label.length > 1 && label !== "Space") || "←↑↓→".includes(label);
      c.fillStyle = label === "Esc" ? "#b67d69" : mod ? "#b3b4ad" : "#ece7d3";
      c.fillRect(x, y, 128, 128);
      if (label === "Space") return;
      c.fillStyle = "#18191b";
      c.font = "bold " + Math.min(75, (142 * w) / label.length) + "px Arial";
      c.save();
      c.translate(x + 64, y + 65);
      c.scale(1 / w, 1 / h);
      c.fillText(label, 0, 0, 98 * w);
      c.restore();
    });
  });
  keys.forEach(({ x, y, w, h }, i) => {
    const cx = (x - 11.4) * 0.02,
      cz = (y - 3.175) * 0.022;
    const ring = [
      [-0.86, -1],
      [-1, -0.86],
      [-1, 0.86],
      [-0.86, 1],
      [0.86, 1],
      [1, 0.86],
      [1, -0.86],
      [0.86, -1],
    ];
    const base = xyz.length / 3;
    for (const [level, inset] of [
      [0, 0],
      [0.01, 0.0016],
      [0.0115, 0.0028],
    ]) {
      for (const [a, b] of ring) {
        xyz.push(
          cx + a * (w * 0.01 - 0.0008 - inset),
          level,
          cz + b * (h * 0.011 - 0.001 - inset),
        );
        const span = level === 0.0115 ? 55 : 62;
        uv.push(
          ((i % 16) * 128 + (64 + span * a)) / 2048,
          1 - (Math.floor(i / 16) * 128 + (64 + span * b)) / 1024,
        );
      }
    }
    for (let j = 0; j < 16; j++) {
      const a = base + j,
        b = j % 8 === 7 ? a - 7 : a + 1;
      idx.push(a, b, b + 8, a, b + 8, a + 8);
    }
    for (let j = 1; j < 7; j++)
      idx.push(base + 16, base + 16 + j, base + 17 + j);
  });
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const caps = new T.MeshStandardMaterial({
    map,
    color: 0x999998,
    roughness: 0.93,
  });
  // Rounded, high rear palm support, pinched waist and lower nose.
  const shell = new T.SphereGeometry(1, 40, 28);
  const body = shell.attributes.position;
  for (let i = 0; i < body.count; i++) {
    const round = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.64);
    const u = round(body.getZ(i));
    const y = round(body.getY(i));
    body.setXYZ(
      i,
      round(body.getX(i)) * (0.034 + 0.004 * u - 0.003 * Math.cos(5 * u + 1)),
      y < 0 ? 0.016 * y : y * (0.024 + 0.006 * u - 0.005 * u * u),
      0.061 * u,
    );
  }
  shell.computeVertexNormals();
  const button = new RoundedBoxGeometry(0.032, 0.009, 0.052, 3, 0.004);
  function contour(g, offset) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + offset,
        y = p.getY(i),
        z = p.getZ(i) - 0.031;
      const u = z / 0.06;
      p.setXYZ(
        i,
        x * (0.93 + 0.06 * u - 0.092 * Math.cos(4 * u + 0.6) - 0.18 * u ** 6),
        y + (0.006 - 0.012 * (u - 0.18) ** 2 - 0.004 * (x / 0.036) ** 2),
        z,
      );
    }
    g.computeVertexNormals();
    return g;
  }

  const buttons = [-0.0178, 0.0178].map((x) => contour(button.clone(), x));
  const mouseButtons = mergeGeometries(buttons, false);
  for (const g of buttons) g.dispose();
  button.dispose();
  const mouseBlackParts = [
    new RoundedBoxGeometry(0.22, 0.004, 0.26, 1, 0.002).translate(
      0.3,
      0.761,
      0.23,
    ),
    new RoundedBoxGeometry(0.055, 0.01, 0.093, 1, 0.005).translate(
      0.282,
      0.768,
      0.246,
    ),
    new RoundedBoxGeometry(0.012, 0.009, 0.029, 1, 0.004).translate(
      0.282,
      0.803,
      0.218,
    ),
  ];
  const mouseBlack = mergeGeometries(mouseBlackParts, false);
  for (const part of mouseBlackParts) part.dispose();
  const wheel = new T.CylinderGeometry(0.009, 0.009, 0.008, 32).rotateZ(
    Math.PI / 2,
  );
  return (alternate) => {
    for (const [x, w] of [
      [-0.168, 0.302],
      [0.018, 0.062],
      [0.096, 0.082],
    ])
      box(x, 0.792, 0.269, w, 0.002, 0.143, black);
    shape(geo, -0.09, 0.793, 0.269, 1, 1, 1, caps);
    for (let i = 0; i < 3; i++)
      box(
        0.073 + i * 0.019,
        0.794,
        0.208,
        0.008,
        0.003,
        0.003,
        i ? black : 0x548967,
      );
    if (alternate) return;
    shape(mouseBlack, 0, 0, 0, 1, 1, 1, black);
    shape(shell, 0.282, 0.788, 0.246, 1, 1, 1, ivory);
    shape(mouseButtons, 0.282, 0.805, 0.246, 1, 1, 1, ivory);
    shape(wheel, 0.282, 0.807, 0.218, 1, 1, 1, black);
    tube(0.282, 0.78, 0.184, 0.0046, 0.019, 0.0046, black, 0, Math.PI / 2);
  };
}
