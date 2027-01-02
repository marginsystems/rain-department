import * as T from "three";
import { LightProbeGridWebGL } from "three/addons/lighting/LightProbeGridWebGL.js";
import specs from "./probes.json";
import assets from "./assets.js";
import desk from "./desk.png?inline";
import partition from "./partition.png?inline";
import floor from "./floor.png?inline";

const loader = new T.TextureLoader();
async function loadBake(url) {
  const map = await loader.loadAsync(url);
  map.anisotropy = 8;
  return map;
}
const [deskMap, partitionMap, floorMap] = await Promise.all([
  loadBake(desk),
  loadBake(partition),
  loadBake(floor),
]);

export function lighting(scene) {
  const maps = { desk: deskMap, partition: partitionMap, floor: floorMap };
  specs.forEach(({ cells, center, extent, name }, i) => {
    const [w, h, l] = cells;
    const grid = new LightProbeGridWebGL(...extent, ...cells);
    grid.name = name;
    grid.position.fromArray(center);
    grid.updateBoundingBox();
    grid.matrixAutoUpdate = false;
    grid.updateMatrix();
    grid.priority = i;
    const data = new Uint16Array(assets[name + ".sh.bin"].buffer);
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
