import * as T from "three";
import assets from "./assets.js";

function apparition(data) {
  const [n, count] = new Uint32Array(data.buffer, 0, 2);
  const geo = new T.BufferGeometry();
  geo.setIndex(
    new T.BufferAttribute(new Uint32Array(data.buffer, 8, count), 1),
  );
  const poses = [0, 1, 2, 3, 4, 5].map(
    (i) =>
      new T.BufferAttribute(
        new Float32Array(data.buffer, 8 + 4 * count + i * n * 12, n * 3),
        3,
      ),
  );
  const normals = poses.map((p) => {
    geo.setAttribute("position", p);
    geo.computeVertexNormals();
    return geo.attributes.normal.clone();
  });
  geo.setAttribute("position", poses[0]);
  geo.setAttribute("normal", normals[0]);
  geo.morphAttributes.position = poses.slice(1);
  geo.morphAttributes.normal = normals.slice(1);
  return new T.Mesh(
    geo,
    new T.MeshPhysicalMaterial({
      color: 0x272926,
      roughness: 1,
      specularIntensity: 0,
    }),
  );
}

export function witness(scene, play) {
  const data = assets["private/witness.bin"];
  const figure = data && apparition(data);
  const light = new T.PointLight(0xb0d4ef, 0, 2.8);
  const source = new T.Vector3();
  if (figure) {
    figure.visible = false;
    scene.add(figure, light);
  }
  let since,
    voice,
    screamed = false;
  return {
    reset() {
      voice?.stop();
      since = voice = undefined;
      screamed = false;
      if (figure) figure.visible = false;
      light.intensity = 0;
    },
    start(t, camera) {
      if (since !== undefined || (!figure && !assets["private/sob.mp3"])) return;
      since = t;
      // On the side initially behind the camera's gaze at the archive.
      const side = camera.getWorldDirection(new T.Vector3()).x > 0 ? -1 : 1;
      source.set(side * 5.45, 1.35, -5.69);
      if (figure) {
        figure.position.set(source.x, 0, source.z);
        figure.rotation.y = -side * 1.49;
        figure.visible = true;
        light.position.set(source.x + side * 0.63, 1.7, source.z - 0.38);
        light.intensity = 1.25;
      }
      voice = play("sob", source, 1.28);
    },
    update(t, camera) {
      if (since === undefined || since === -Infinity) return false;
      const age = t - since;
      const close = camera.position.distanceTo(source) < 2.3;
      if (!screamed && (age >= 3.24 || close)) {
        screamed = true;
        since = t - 3.24;
        voice?.stop();
        voice = play("shriek", source, 0.62);
      }
      voice?.track(source);
      const after = t - since - 3.24;
      if (figure) {
        const snap = T.MathUtils.smoothstep(after, 0, 0.2);
        // Keep the forearms on their articulated arcs through the turn.
        const weights = figure.morphTargetInfluences;
        const shudder = Math.pow(
          Math.sin(age * 5.6 + 0.4 * Math.sin(age * 9)),
          4,
        );
        const frame = after < 0 ? shudder : shudder * (1 - snap) + 5 * snap;
        weights.fill(0);
        const lo = Math.floor(frame);
        if (lo > 0) weights[lo - 1] = 1 - (frame - lo);
        if (lo < 5) weights[lo] = frame - lo;
        light.intensity = 1.25 + snap * 3;
        if (after > 0.51 || camera.position.distanceTo(source) < 0.86) {
          figure.visible = false;
          light.intensity = 0;
        }
      }
      if (after > 1.15) {
        since = -Infinity;
        voice = null;
        return false;
      }
      return true;
    },
  };
}
