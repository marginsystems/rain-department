import * as T from "three";
import fibers from "./carpet/Diffuse.jpg";
import relief from "./carpet/nor_gl.jpg";
import finish from "./carpet/arm.jpg";
import phoneFibers from "./carpet/phone/Diffuse.jpg";
import phoneRelief from "./carpet/phone/nor_gl.jpg";
import phoneFinish from "./carpet/phone/arm.jpg";

// Decode all three maps before the first reflection or shadow prewarm.
const loader = new T.TextureLoader();
async function tile(url, space = T.NoColorSpace, format = T.RGBAFormat) {
  const texture = await loader.loadAsync(url);
  texture.format = format;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 16;
  texture.colorSpace = space;
  return { value: texture };
}

const small = matchMedia("(pointer:coarse)").matches;
const [color, normal, arm] = await Promise.all([
  tile(small ? phoneFibers : fibers, T.SRGBColorSpace),
  tile(small ? phoneRelief : relief, T.NoColorSpace, T.RGFormat),
  tile(small ? phoneFinish : finish, T.NoColorSpace, T.RGFormat),
]);
export const carpet = { fibers: color, relief: normal, finish: arm };
