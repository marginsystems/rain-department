// Offline diffuse visibility and irradiance for the floor and D7 surfaces.
import { mkdirSync, writeFileSync } from "node:fs";
import * as T from "three";
import { MeshBVH } from "three-mesh-bvh";
import { PNG } from "pngjs";
import { office } from "./office.js";

// Reuse the exact instance transforms and consume the same deterministic random
// stream without rasterizing labels. Only opaque triangles enter the BVH.
const context = new Proxy(
  { createRadialGradient: () => ({ addColorStop() {} }) },
  { get: (o, k) => o[k] ?? (() => {}) },
);
globalThis.document = { createElement: () => ({ getContext: () => context }) };
const scene = new T.Scene();
office(scene);
const triangles = [],
  colors = [];
const mat = new T.Matrix4(),
  p = new T.Vector3();
for (const obj of scene.children) {
  if (!obj.isInstancedMesh || !obj.castShadow) continue;
  const g = obj.geometry;
  for (let j = 0; j < obj.count; j++) {
    obj.getMatrixAt(j, mat);
    const c = obj.material.color;
    colors.push(
      ...Array((g.index?.count ?? g.attributes.position.count) / 3).fill(
        c.getHex(T.LinearSRGBColorSpace),
      ),
    );
    for (let i = 0; i < (g.index?.count ?? g.attributes.position.count); i++) {
      p.fromBufferAttribute(
        g.attributes.position,
        g.index ? g.index.getX(i) : i,
      ).applyMatrix4(mat);
      triangles.push(p.x, p.y, p.z);
    }
  }
}
const geom = new T.BufferGeometry();
geom.setAttribute("position", new T.Float32BufferAttribute(triangles, 3));
const bvh = new MeshBVH(geom);
const ray = new T.Ray();
const lamps = scene.children
  .filter((o) => o.isPointLight)
  .map((o) => o.position);
lamps.push(new T.Vector3(-0.23, 2.86, 0.75));
if (process.argv.includes("--cycles")) {
  mkdirSync("private", { recursive: true });
  writeFileSync(
    "private/triangles.bin",
    new Uint8Array(new Float32Array(triangles).buffer),
  );
  writeFileSync(
    "private/colors.bin",
    new Uint8Array(new Uint32Array(colors).buffer),
  );
  writeFileSync("private/lights.json", JSON.stringify(lamps));
  process.exit(0);
}
// Millimeter receiver heights across the entire rain footprint. The first
// surface seen from the ceiling catches the streak and emits its splash.
if (!process.argv[2] || process.argv[2] === "rain") {
  const hits = new Uint16Array(512 * 384);
  ray.direction.set(0, -1, 0);
  for (let j = 0; j < 384; j++)
    for (let i = 0; i < 512; i++) {
      ray.origin.set(
        2.36 * ((i + 0.5) / 512 - 0.5),
        3.5,
        (1.69 * (j + 0.5)) / 384 - 0.38,
      );
      const h = bvh.raycastFirst(ray, T.DoubleSide, 0.0001, 3.5);
      hits[j * 512 + i] = h ? Math.round(h.point.y * 1000) : 0;
    }
  writeFileSync("rain.bin", new Uint8Array(hits.buffer));
}
const golden = Math.PI * (3 - Math.sqrt(5));
function bake(name, w, h, normal, point, samples) {
  if (process.argv[2] && process.argv[2] !== name) return;
  const png = new PNG({ width: w, height: h });
  const dirs = Array.from({ length: samples }, (_, i) => {
    const a = i * golden,
      r = Math.sqrt((i + 0.5) / samples);
    const v = new T.Vector3(
      r * Math.cos(a),
      Math.sqrt(1 - r * r),
      r * Math.sin(a),
    );
    return normal.y ? v : v.set(v.x, v.z, v.y);
  });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w,
        v = 1 - (y + 0.5) / h;
      point(ray.origin, u, v);
      let ao = 0,
        irr = 0;
      for (const d of dirs) {
        ray.direction.copy(d);
        const hit = bvh.raycastFirst(ray, T.DoubleSide, 0.0001, 1.45);
        ao += hit ? 1 - Math.exp(-hit.distance * 5) : 1;
      }
      for (const light of lamps) {
        if (ray.origin.distanceToSquared(light) > 27) continue;
        for (let j = 0; j < 6; j++) {
          ray.direction.copy(light).sub(ray.origin);
          ray.direction.x += 0.3 * Math.cos(j * golden);
          ray.direction.z += 0.23 * Math.sin(j * golden);
          const distance = ray.direction.length();
          ray.direction.normalize();
          const angle = ray.direction.dot(normal);
          if (
            angle > 0 &&
            !bvh.raycastFirst(ray, T.DoubleSide, 0.0001, distance)
          )
            irr +=
              (angle * (light === lamps.at(-1) ? 2 : 0.83)) /
              (distance * distance * 6);
        }
      }
      const offset = 4 * (x + w * y);
      png.data[offset] = Math.round((255 * ao) / samples);
      png.data[offset + 1] = Math.round(255 * Math.min(1, irr));
      // Unit response to a segmented emitter running from CRT to cloud base.
      let surge = 0;
      for (let j = 0; j < 16; j++) {
        const t = (j + 0.5) / 16;
        ray.direction
          .set(
            -0.1 + 0.18 * t + 0.06 * Math.sin(j * golden),
            1.2 + 1.51 * t,
            -0.11 + 0.45 * t + 0.06 * Math.cos(j * golden),
          )
          .sub(ray.origin);
        const distance = ray.direction.length();
        ray.direction.normalize();
        const facing = ray.direction.dot(normal);
        if (
          facing > 0 &&
          !bvh.raycastFirst(ray, T.DoubleSide, 0.0001, distance)
        )
          surge += facing / (16 * (0.16 + distance * distance));
      }
      png.data[offset + 2] = Math.round(255 * Math.sqrt(Math.min(1, surge)));
      png.data[offset + 3] = 255;
    }
  }
  writeFileSync(name + ".png", PNG.sync.write(png));
  console.log(name, "baked", new Date());
}
const up = new T.Vector3(0, 1, 0);
bake(
  "desk",
  448,
  168,
  up,
  (p, u, v) => p.set((u - 0.5) * 2.29, 0.75825, (0.5 - v) * 0.835),
  48,
);
bake(
  "partition",
  384,
  320,
  new T.Vector3(0, 0, 1),
  (p, u, v) => p.set((u - 0.5) * 2.37, 2 * v, -0.4297),
  40,
);
bake(
  "floor",
  448,
  448,
  up,
  (p, u, v) => p.set(16 * u - 8, 0.001, 8 - 16 * v),
  32,
);
