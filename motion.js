import * as T from "three";
// Only include locally baked motion in the finished game. Public clones use IK.
const clips = import.meta.glob("./private/motion.bin", {
  eager: true,
  query: "?url&inline",
  import: "default",
});
export function mannequin(body) {
  const uri = clips["./private/motion.bin"];
  if (!uri) return null;
  const raw = atob(uri.slice(uri.indexOf(",") + 1));
  const { buffer } = Uint8Array.from(raw, (c) => c.charCodeAt(0));
  const [count, indices, frames] = new Uint32Array(buffer, 0, 3);
  const g = new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(new Uint16Array(buffer, 12, indices), 1));
  const weights = new Uint16Array(buffer, 12 + 2 * indices, count);
  const poses = new Int16Array(buffer, 12 + 2 * (indices + count));
  const position = new T.BufferAttribute(
    new Float32Array(count * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  const colors = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const ash = new T.Color(0x535658),
    bone = new T.Color(0xa2a49a);
  for (let i = 0; i < count; i++) {
    const c = ash.clone().lerp(bone, weights[i] / 1024);
    colors.setXYZ(i, c.r, c.g, c.b);
  }
  g.setAttribute("color", colors);
  g.setAttribute("position", position);
  const skin = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.39,
    metalness: 0.09,
  });
  const mesh = new T.Mesh(g, skin);
  mesh.frustumCulled = false;
  body.add(mesh);
  return (distance, glance) => {
    const f = (distance / (0.878 * 1.22)) * frames;
    const a = Math.floor(f) % frames,
      b = (a + 1) % frames,
      u = f % 1;
    const cos = Math.cos(glance * 0.93),
      sin = Math.sin(glance * 0.93);
    for (let i = 0; i < count; i++) {
      const j = 3 * i;
      for (let k = j; k < j + 3; k++)
        position.array[k] =
          ((1 - u) * poses[a * count * 3 + k] + u * poses[b * count * 3 + k]) *
          0.0001;
      // Rotate only head-weighted vertices toward the player, then release.
      if (weights[i]) {
        const w = weights[i] / 1024,
          x = position.array[j] - 0.58,
          z = position.array[j + 2];
        position.array[j] += w * ((cos - 1) * x + sin * z);
        position.array[j + 1] += w * 0.088 * glance;
        position.array[j + 2] += w * ((cos - 1) * z - sin * x);
      }
    }
    position.needsUpdate = true;
    g.computeVertexNormals();
  };
}
