import { Frustum, Matrix4 } from "three";

// Noise is interpolated from [0,1] hashes. Even with every octave at
// maximum, wet is zero outside this ellipse. Pad the boundary for rounding.
// Plane local (x,y) becomes world (x,-z) after rotation about X.
const radius = (1 + 0.27 + 0.08 + 0.54 - 0.06) / 0.35 + 0.02;
const rx = radius / 0.88,
  rz = radius / 1.08;

export function reflectionGate(mirror) {
  const draw = mirror.onBeforeRender;
  const clip = new Matrix4();
  const frustum = new Frustum();
  mirror.onBeforeRender = function (renderer, scene, camera, ...args) {
    if (!this.forceUpdate) {
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(clip);
      for (const plane of frustum.planes) {
        const { x, z } = plane.normal;
        // Maximum signed distance of any wet point from this frustum plane.
        if (plane.constant + z * 0.64 + Math.hypot(rx * x, rz * z) < 0) return;
      }
    }
    // The outer render already updated all scene transforms. The nested
    // reflection has a different camera, but no simulation step in between.
    const auto = scene.matrixWorldAutoUpdate;
    scene.matrixWorldAutoUpdate = false;
    try {
      draw.call(this, renderer, scene, camera, ...args);
    } finally {
      scene.matrixWorldAutoUpdate = auto;
    }
  };
}
