import * as T from "three";
import fibers from "./carpet/Diffuse.jpg";
import relief from "./carpet/nor_gl.jpg";
import finish from "./carpet/arm.jpg";

// Decode all three maps before the first reflection or shadow prewarm.
const loader = new T.TextureLoader();
async function tile(url, space = T.NoColorSpace) {
  const texture = await loader.loadAsync(url);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 16;
  texture.colorSpace = space;
  return { value: texture };
}

const [color, normal, arm] = await Promise.all([
  tile(fibers, T.SRGBColorSpace),
  tile(relief),
  tile(finish),
]);
export const carpet = { fibers: color, relief: normal, finish: arm };
