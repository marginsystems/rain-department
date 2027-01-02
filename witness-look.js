import * as T from "three";
import { bindGrain, grain } from "./surface.js";

const { sin, cos, PI } = Math;
const smooth = T.MathUtils.smoothstep;

// The baked clip has no material groups. In its last pose the arms are down,
// so the neck cut can be classified without losing the hands against the face.
function body(data) {
  const [n, count] = new Uint32Array(data.buffer, 0, 2);
  const indices = new Uint32Array(data.buffer, 8, count);
  const pose = (frame) =>
    new Float32Array(data.buffer, 8 + 4 * count + frame * n * 12, n * 3);
  const down = pose(5),
    rest = pose(0);
  const visible = [];
  const limb = (v) => {
    const y = rest[3 * v + 1],
      x = Math.abs(rest[3 * v]),
      z = rest[3 * v + 2];
    return (
      y < 0.34 ||
      (down[3 * v + 1] < 1.12 &&
        (down[3 * v + 1] < 0.83 || Math.abs(down[3 * v]) > 0.123) &&
        y > 0.97 &&
        (z > 0.168 || x > 0.155))
    );
  };
  for (let i = 0; i < count; i += 3) {
    const tri = indices.subarray(i, i + 3);
    if (tri.every(limb)) visible.push(...tri);
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(visible);
  geo.setAttribute("position", new T.BufferAttribute(rest, 3));
  geo.computeVertexNormals();

  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      ...bindGrain(geo, rest),
      color: 0x635d57,
      roughness: 0.93,
      normalScale: new T.Vector2(0.3, 0.3),
      side: T.DoubleSide,
    }),
  );
}

// The baked actor straightens while lowering her hands. Move the elbows
// out from the ribs, compensating for the original spine motion so the
// wrists clear the front of the dress and hang beside the skirt.
function fallingArms(skin, data) {
  const [n, count] = new Uint32Array(data.buffer, 0, 2);
  const g = skin.geometry;
  const rest = g.attributes.position;
  const points = Array.from(new Set(g.index.array));
  // The thumb crosses the centreline in the crying pose. Assign sides
  // only in the relaxed pose, where hands are well separated.
  const down = new Float32Array(data.buffer, 8 + 4 * count + 5 * n * 12, n * 3);
  const phases = [0, 0.08, 0.25, 0.5, 0.75, 1];
  const frames = phases.map((u, k) => {
    const src = new Float32Array(
      data.buffer,
      8 + 4 * count + k * n * 12,
      n * 3,
    );
    const dst = rest.clone();
    for (const i of points) {
      const side = Math.sign(down[i * 3]);
      const spread = smooth(u, 0, 0.72);
      const hang = 1 - smooth(src[3 * i + 1], 0.58, 1.01);
      // Pronate through the forearm, around the wrist, instead of
      // presenting both palms edge-on. Keep the elbows within the cuffs.
      const twist =
        -side *
        (side > 0 ? 0.65 : 0.42) *
        smooth(u, 0.64, 1) *
        (1 - smooth(down[3 * i + 1], 0.67, 0.97));
      const x = src[i * 3] - side * 0.116,
        z = src[i * 3 + 2] - 0.105;
      const curl =
        smooth(u, 0.67, 1) * (1 - smooth(down[i * 3 + 1], 0.52, 0.635));
      dst.setXYZ(
        i,
        side * (0.116 + spread * (0.05 + 0.133 * hang) - 0.007 * curl) +
          x * cos(twist) +
          z * sin(twist),
        src[3 * i + 1] + 0.035 * u + 0.011 * curl,
        0.105 +
          z * cos(twist) -
          x * sin(twist) +
          0.12 * u -
          0.17 * sin(PI * u) * smooth(rest.getY(i), 1.14, 1.53),
      );
    }
    return dst.array;
  });
  const coords = rest.clone();
  g.setAttribute("position", coords);
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0.2), 1);
  const leftPoints = [],
    rightPoints = [];
  for (const i of points) {
    const side = Math.sign(down[i * 3]);
    if (side < 0) leftPoints.push(i);
    else if (side > 0) rightPoints.push(i);
  }
  let l, r;
  return (left, right) => {
    if (l === left && r === right) return;
    l = left;
    r = right;
    for (const [t, sidePoints] of [
      [left, leftPoints],
      [right, rightPoints],
    ]) {
      const b = phases.findIndex((p, j) => j > 0 && p >= t);
      const a = b - 1,
        weight = (t - phases[a]) / (phases[b] - phases[a]);
      for (const i of sidePoints) {
        for (let j = i * 3; j < i * 3 + 3; j++)
          coords.array[j] = T.MathUtils.lerp(
            frames[a][j],
            frames[b][j],
            weight,
          );
      }
    }
    coords.needsUpdate = true;
    g.computeVertexNormals();
  };
}

// Rows follow the forward pitch of the spine. Damp fabric gathers at the
// shoulder yoke and hangs from the hips with a dark tide mark at the hem.
function gown() {
  const profile = new T.CatmullRomCurve3(
    [
      [0.245, 0.193, 0.01],
      [0.23, 0.18, 0.009],
      [0.216, 0.174, 0.01],
      [0.209, 0.179, 0.01],
      [0.21, 0.177, 0.016],
      [0.196, 0.168, 0.024],
      [0.163, 0.142, 0.067],
      [0.176, 0.142, 0.096],
      [0.197, 0.141, 0.129],
      [0.214, 0.137, 0.152],
      [0.077, 0.091, 0.195],
    ].map((p) => new T.Vector3(...p)),
  );
  const g = new T.PlaneGeometry(1, 1, 128, 84);
  const pos = g.attributes.position,
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const u = g.attributes.uv.getX(i),
      v = g.attributes.uv.getY(i);
    const a = u * 2 * PI,
      p = profile.getPoint(v);
    const fold = sin(19 * a + 0.7 * sin(7 * a + v * 4) + 0.4 * sin(12 * v + a));
    const ridge = sin(9 * a + 2 * v) + 0.4 * sin(32 * a - v * 4);
    const wet = 1 - smooth(v + 0.04 * ridge + 0.018 * fold, 0.02, 0.24);
    const r =
      (0.009 * fold + 0.011 * ridge + 0.004 * sin(43 * v + sin(a * 7) * 1.2)) *
      (1 - 0.7 * v);
    const y =
      0.072 +
      1.353 * v +
      (1 - smooth(v, 0, 0.2)) * (0.022 * ridge + 0.016 * fold);
    pos.setXYZ(i, (p.x + r) * sin(a), y, (p.y + r) * cos(a) + p.z);
    const c =
      (0.59 +
        0.105 * fold +
        0.061 * ridge -
        0.11 * sin(4 * a + v) +
        0.076 * sin(17 * a + sin(31 * v) + sin(6 * a))) *
      (1 - 0.81 * wet);
    colors.push(c, c * 0.985, c * 0.89);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      ...grain(true),
      color: 0xc7c2ac,
      vertexColors: true,
      side: T.DoubleSide,
      normalScale: new T.Vector2(0.65, 0.65),
      roughness: 0.94,
    }),
  );
}

// Overlapping tapered locks, batched in one draw. Only the ends trail the
// head, so there is no gap at the crown when she straightens.
function locks() {
  const points = [],
    uv = [],
    indices = [],
    colors = [];
  let seed = 3871;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const rows = 30,
    columns = 5;
  for (let i = 0; i < 138; i++) {
    const a = (i * 2 * PI) / 138,
      start = points.length / 3;
    const length =
      0.47 + rand() * 0.24 + 0.095 * cos(a * 3) + 0.052 * sin(9 * a);
    const width = i % 3 === 0 ? 0.016 : 0.13 + rand() * 0.12;
    const wave = rand() * 6,
      tint = 0.34 + 0.66 * rand(),
      shell = 0.009 * rand();
    for (let j = 0; j <= rows; j++) {
      const v = j / rows,
        f = smooth(v, 0.68, 1),
        h = (Math.min(1, v / 0.34) * PI) / 2;
      for (let k = 0; k <= columns; k++) {
        const u = k / columns,
          theta =
            a +
            (u - 0.5) * width * (1 - 0.98 * f) +
            0.07 * v * sin(wave + 5 * v);
        const r = sin(h) * (0.105 + shell + 0.004 * sin(PI * u) + 0.024 * v);
        const drop = Math.max(0, (v - 0.34) / 0.66);
        const x =
          r * sin(theta) +
          drop *
            (0.014 * sin(wave + 6 * v) - 0.014 + 0.022 * sin(11 * v + 4 * a));
        const y = 0.154 * cos(h) - length * drop;
        const z =
          (r + 0.027 * sin(h)) * cos(theta) +
          (0.061 + 0.024 * sin(a * 5 + 10 * v)) * drop +
          0.016 * sin(v * 7 + wave) * drop;
        points.push(x, y, z);
        uv.push(u * 0.075, v);
        const c = tint * (0.56 + 0.44 * sin(u * PI)) * (1 - 0.55 * f);
        colors.push(c, c, c);
        if (k && j) {
          const b = points.length / 3 - 1;
          indices.push(
            b - columns - 2,
            b - 1,
            b,
            b - columns - 2,
            b,
            b - columns - 1,
          );
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return new T.Mesh(
    geo,
    new T.MeshPhysicalMaterial({
      ...grain(),
      color: 0x211e1b,
      vertexColors: true,
      roughness: 0.61,
      normalScale: new T.Vector2(0.14, 0.05),
      specularIntensity: 0.15,
      side: T.DoubleSide,
    }),
  );
}

export function apparition(data) {
  const root = new T.Group(),
    spine = new T.Group(),
    head = new T.Group();
  root.add(spine);
  spine.position.y = 0.92;
  const skin = body(data),
    cloth = gown();
  // Bend above the waist while leaving both soles planted.
  const lower = skin.clone();
  lower.geometry = skin.geometry.clone();
  for (const [mesh, upper] of [
    [skin, true],
    [lower, false],
  ]) {
    const g = mesh.geometry,
      idx = g.index.array,
      keep = [];
    for (let i = 0; i < idx.length; i += 3) {
      const tri = idx.subarray(i, i + 3);
      if (g.attributes.position.getY(tri[0]) > 0.92 === upper)
        keep.push(...tri);
    }
    g.setIndex(keep);
  }
  lower.material = skin.material.clone();
  lower.material.color.setHex(0x302925);
  // Short, loose sleeves cover the seam where each arm enters the yoke.
  const sleeveMaterial = cloth.material.clone();
  sleeveMaterial.vertexColors = false;
  sleeveMaterial.color.setHex(0xa49e89);
  for (const side of [-1, 1]) {
    const sleeve = new T.Mesh(
      new T.CylinderGeometry(0.063, 0.085, 0.31, 40, 20, false),
      sleeveMaterial,
    );
    sleeve.position.set(side * 0.177, 0.263, 0.186);
    sleeve.rotation.set(-0.36, 0, side * 0.235);
    const pos = sleeve.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const r =
        1 +
        0.1 * sin(9 * Math.atan2(pos.getX(i), pos.getZ(i)) + pos.getY(i) * 5);
      pos.setXYZ(
        i,
        pos.getX(i) * r - side * 0.042 * smooth(pos.getY(i), 0.06, 0.156),
        pos.getY(i) + (r - 1) * 0.11,
        pos.getZ(i) * r,
      );
    }
    sleeve.geometry.computeVertexNormals();
    spine.add(sleeve);
  }
  root.add(lower, cloth);
  const rest = cloth.geometry.attributes.position;
  const lifted = rest.clone();
  for (let i = 0; i < rest.count; i++) {
    const y = rest.getY(i) - 0.92,
      z = rest.getZ(i);
    const a = -0.31 * smooth(y, -0.22, 0.19);
    lifted.setY(i, 0.92 + y * cos(a) - z * sin(a));
    lifted.setZ(i, y * sin(a) + z * cos(a));
  }
  const target = cloth.geometry.clone();
  target.setAttribute("position", lifted);
  target.computeVertexNormals();
  cloth.geometry.morphAttributes.position = [lifted];
  cloth.geometry.morphAttributes.normal = [target.attributes.normal];
  cloth.updateMorphTargets();
  spine.add(skin, head);
  skin.position.y = -0.92;
  head.position.set(-0.008, 0.584, 0.259);
  const skull = new T.Mesh(new T.SphereGeometry(1, 32, 24), skin.material);
  skull.scale.set(0.092, 0.135, 0.108);
  skull.material = skin.material.clone();
  skull.material.color.setHex(0x211e1b);
  const hair = locks();
  head.add(skull, hair);
  const lowerHands = fallingArms(skin, data);
  root.userData.pose = ({ tremor, recoil, lag, dropLeft, dropRight, bow }) => {
    lowerHands(dropLeft, dropRight);
    head.position.y = 0.584 - 0.095 * bow * (1 - recoil);
    head.position.z = 0.259 + 0.082 * bow * (1 - recoil);
    head.rotation.y = 0.22 * bow - 0.39 * recoil;
    cloth.morphTargetInfluences[0] = recoil - tremor / 0.31;
    spine.rotation.x = tremor - 0.31 * recoil;
    head.rotation.z = -0.095 - 0.18 * bow + 0.61 * recoil + tremor;
    hair.rotation.x = 0.26 * lag;
    hair.rotation.z = 0.14 * bow - 0.57 * lag;
  };
  return root;
}
