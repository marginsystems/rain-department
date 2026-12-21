import * as T from "three";
import { LightProbeGridWebGL } from "three/addons/lighting/LightProbeGridWebGL.js";
import specs from "./probes.json";
import room from "./office.sh.bin?url&inline";
import station from "./d7.sh.bin?url&inline";
import desk from "./desk.png?inline";
import partition from "./partition.png?inline";
import floor from "./floor.png?inline";

export function unpack(uri) {
  const raw = atob(uri.slice(uri.indexOf(",") + 1));
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

export function lighting(scene) {
  const maps = {};
  for (const [key, url] of Object.entries({ desk, partition, floor })) {
    maps[key] = new T.TextureLoader().load(url);
    maps[key].anisotropy = 8;
  }
  specs.forEach(({ cells, center, extent, name }, i) => {
    const [w, h, l] = cells;
    const grid = new LightProbeGridWebGL(...extent, ...cells);
    grid.name = name;
    grid.position.fromArray(center);
    grid.updateBoundingBox();
    grid.priority = i;
    const data = new Uint16Array(unpack([room, station][i]).buffer);
    if (data.length !== w * h * (l + 2) * 28)
      throw Error("Invalid probe atlas: " + name);
    const tex = (grid.texture = new T.Data3DTexture(data, w, h, (l + 2) * 7));
    Object.assign(tex, {
      format: T.RGBAFormat,
      type: T.HalfFloatType,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
    });
    tex.needsUpdate = true;
    scene.add(grid);
  });
  return maps;
}
