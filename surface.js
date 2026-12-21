import * as T from "three";

// Tileable microrelief. All derivatives use periodic neighbours, including seams.
export function grain(twill = false) {
  const side = 1024,
    size = side * side;
  const height = new Uint8Array(size);
  const albedo = new Uint8Array(4 * size),
    normals = new Uint8Array(4 * size),
    finish = new Uint8Array(4 * size);
  let seed = 741;
  for (let i = 0; i < size; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = i % side,
      y = i >>> 10;
    const thread = ((x + y) & 15) < 8 ? x & 7 : y & 7;
    const h = twill
      ? 92 + ((seed >>> 27) + 15 * Math.min(thread, 7 - thread))
      : 84 + (seed >>> 25);
    height[i] = h;
    const c = 174 + (h >> 2) + (seed & 15);
    const j = i * 4;
    albedo[j] = albedo[j + 1] = albedo[j + 2] = c;
    finish[j + 1] = 255 - (h >> 1);
    albedo[j + 3] = normals[j + 3] = finish[j + 3] = 255;
  }
  for (let i = 0; i < size; i++) {
    const j = 4 * i;
    const dx =
      (height[i % side ? i - 1 : i + side - 1] -
        height[i % side === side - 1 ? i - side + 1 : i + 1]) *
      0.003;
    const dy =
      (height[(i - side) & (size - 1)] - height[(i + side) & (size - 1)]) *
      0.003;
    const k = 127 / Math.sqrt(1 + dx * dx + dy * dy);
    normals[j] = 128 + k * dx;
    normals[j + 1] = 128 + k * dy;
    normals[j + 2] = 128 + k;
  }
  function map(bytes) {
    const tex = new T.DataTexture(bytes, side, side);
    tex.generateMipmaps = true;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.magFilter = T.LinearFilter;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 16;
    tex.needsUpdate = true;
    return tex;
  }
  const color = map(albedo);
  color.colorSpace = T.SRGBColorSpace;
  return { map: color, normalMap: map(normals), roughnessMap: map(finish) };
}
