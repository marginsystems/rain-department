import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Station D7. The chair back points along local +Z, toward the aisle.
export function seated(scene, play) {
  const body = new T.Group(),
    head = new T.Group();
  body.position.set(0.52, 0.523, 0.92);
  body.rotation.y = 1.03;
  body.visible = false;
  head.position.set(0, 0.581, -0.093);
  body.add(head);
  scene.add(body);
  const suit = 0x262b33,
    cloth = 0x454b51,
    porcelain = 0xb9b5a6,
    dark = 0x151618;
  const pieces = new Map();
  function part(parent, g, color) {
    if (!pieces.has(parent)) pieces.set(parent, []);
    const colors = new Float32Array(g.attributes.position.count * 3),
      c = new T.Color(color);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    pieces.get(parent).push(g);
  }
  function oval(parent, color, x, y, z, w, h, d, tilt = 0) {
    part(
      parent,
      new T.SphereGeometry(1, 24, 18)
        .scale(w, h, d)
        .rotateX(tilt)
        .translate(x, y, z),
      color,
    );
  }
  function limb(a, b, r1, r2, color) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const axis = end.clone().sub(start),
      mid = start.lerp(end, 0.5);
    const q = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      axis.clone().normalize(),
    );
    part(
      body,
      new T.CylinderGeometry(r2, r1, axis.length(), 16)
        .applyQuaternion(q)
        .translate(...mid.toArray()),
      color,
    );
  }
  // Slumped jacket, raised collar, hands hanging over the knees.
  const jacket = new T.LatheGeometry(
    [
      [0, 0],
      [0.142, 0.002],
      [0.17, 0.06],
      [0.151, 0.225],
      [0.19, 0.37],
      [0.206, 0.438],
      [0.185, 0.484],
      [0.078, 0.525],
      [0, 0.526],
    ].map((p) => new T.Vector2(...p)),
    32,
  );
  part(body, jacket.scale(1, 1, 0.61).rotateX(-0.19), suit);
  limb([0, 0.48, -0.09], [0, 0.61, -0.093], 0.064, 0.049, porcelain);
  limb([0, 0.493, -0.09], [0, 0.543, -0.09], 0.088, 0.073, cloth);
  for (const s of [-1, 1]) {
    limb([s * 0.092, 0.067, 0], [s * 0.117, 0.025, -0.379], 0.088, 0.067, suit);
    oval(body, suit, s * 0.117, 0.021, -0.38, 0.068, 0.068, 0.068);
    limb(
      [s * 0.117, 0.02, -0.38],
      [s * 0.135, -0.46, -0.332],
      0.065,
      0.046,
      suit,
    );
    oval(body, dark, s * 0.135, -0.471, -0.395, 0.061, 0.048, 0.124);
    oval(body, suit, s * 0.173, 0.411, -0.085, 0.076, 0.077, 0.082);
    limb(
      [s * 0.181, 0.417, -0.082],
      [s * 0.212, 0.133, -0.135],
      0.067,
      0.052,
      suit,
    );
    oval(body, suit, s * 0.212, 0.133, -0.135, 0.052, 0.053, 0.052);
    limb(
      [s * 0.212, 0.133, -0.135],
      [s * 0.157, 0.109, -0.371],
      0.052,
      0.041,
      suit,
    );
    limb(
      [s * 0.157, 0.109, -0.371],
      [s * 0.148, 0.109, -0.392],
      0.041,
      0.039,
      cloth,
    );
    oval(body, porcelain, s * 0.145, 0.089, -0.428, 0.038, 0.023, 0.058, -0.57);
    for (let j = 0; j < 4; j++)
      limb(
        [s * (0.119 + j * 0.016), 0.072, -0.46],
        [s * (0.115 + j * 0.016), 0.009 + 0.005 * Math.abs(j - 1), -0.473],
        0.008,
        0.006,
        porcelain,
      );
  }
  // Dark occiput and a single blank ceramic face read differently in infrared.
  oval(head, dark, 0, 0.115, 0.006, 0.101, 0.134, 0.108);
  oval(head, porcelain, 0, 0.092, -0.048, 0.092, 0.123, 0.079);
  for (const s of [-1, 1])
    oval(head, porcelain, s * 0.096, 0.085, -0.014, 0.014, 0.033, 0.021);
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.64,
  });
  for (const [parent, shapes] of pieces)
    parent.add(new T.Mesh(mergeGeometries(shapes), material));
  const screen = new T.Vector3();
  let armed = false,
    seen = 0,
    turn,
    angle,
    goneAt;
  return (camera, t, dt, x, z, oldX, oldZ) => {
    if (goneAt !== undefined) return t - goneAt < 0.075 ? 0.08 : 1;
    camera.updateMatrixWorld();
    screen.set(0.44, 1.21, 0.87).project(camera);
    const onScreen =
      screen.z > 0 &&
      screen.z < 1 &&
      Math.abs(screen.x) < 1 &&
      Math.abs(screen.y) < 1;
    const distance = Math.hypot(x - 0.52, z - 0.92);
    if (!armed) {
      if (onScreen || distance < 0.85) return 1;
      armed = body.visible = true;
    }
    // Restrict activation to the unobstructed aisle in front of this station.
    if (turn === undefined) {
      head.rotation.x = 0.22;
      const clear = x > -1.1 && x < 1.34 && z > 1.16 && z < 4.8;
      if (clear && onScreen) {
        seen += dt;
        if (
          seen > 0.18 &&
          distance < 2.25 &&
          distance < Math.hypot(oldX - 0.52, oldZ - 0.92)
        ) {
          turn = t;
          angle =
            Math.PI +
            T.MathUtils.clamp(
              Math.atan2(x - 0.44, z - 0.87) - body.rotation.y,
              -1.48,
              0.8,
            );
        }
      } else seen = 0;
      return 1;
    }
    const age = t - turn;
    const u = T.MathUtils.smoothstep(age, 0, 0.42);
    head.rotation.set(
      0.22 * (1 - u),
      Math.PI * u + (angle - Math.PI) * T.MathUtils.smoothstep(age, 0.39, 0.57),
      -0.21 * u,
      "YXZ",
    );
    if (age < 0.71) return 1;
    body.visible = false;
    goneAt = t;
    play("snap", body.position, 0.62);
    play("breath", body.position, 0.45);
    return 0.08;
  };
}
