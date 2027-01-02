import { REMIX } from "./remix.config.js";
import { grain } from "./surface.js";
import { leftHand } from "./left-hand.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const v = (...args) => new T.Vector3(...args);
export const release = 3.94;
export function pickup(scene, receiver, play) {
  const rest = receiver.position.clone();
  const glove = new T.Group();
  scene.add(glove);
  const grainMaps = grain();
  const skin = new T.MeshStandardMaterial({
    ...grainMaps,
    color: REMIX.player.gloveColor,
    roughness: 0.61,
  });
  const fabric = new T.MeshStandardMaterial({
    ...grain(true),
    color: REMIX.player.sleeveColor,
    roughness: 1,
  });
  // Give only the moving receiver a fine moulded surface. The shared office
  // ivory is also used by keyboards, so leave its maps alone.
  const shell = new T.MeshStandardMaterial({
    ...grainMaps,
    color: 0xede9d1,
    roughness: 0.48,
    normalScale: new T.Vector2(0.28, 0.28),
  });
  receiver.traverse((o) => {
    if (o.isMesh && o.material.color.getHex() === 0xc2bfa9) o.material = shell;
  });
  const curl = leftHand(glove, skin);
  const pattern = new T.CylinderGeometry(0.043, 0.077, 1, 48, 64);
  const pos = pattern.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      a = Math.atan2(pos.getX(i), pos.getZ(i));
    const r =
      1 +
      0.036 * Math.sin(y * 48 + 2 * Math.cos(a * 3)) +
      0.025 * Math.cos(16 * y + 6 * a) +
      0.024 * Math.sin(y * 103 + a);
    pos.setX(i, pos.getX(i) * r);
    pos.setZ(i, pos.getZ(i) * r);
  }
  pattern.computeVertexNormals();
  pattern.rotateX(Math.PI / 2);
  const sleeve = new T.Mesh(pattern, fabric);
  sleeve.castShadow = sleeve.receiveShadow = true;
  const upper = new T.Mesh(pattern.clone().scale(1.23, 1.23, 1), fabric);
  const joint = new T.Mesh(new T.SphereGeometry(0.076, 32, 20), fabric);
  const shoulder = new T.Mesh(new T.SphereGeometry(0.084, 32, 20), fabric);
  upper.castShadow = joint.castShadow = shoulder.castShadow = true;
  upper.receiveShadow = joint.receiveShadow = shoulder.receiveShadow = true;
  scene.add(sleeve, upper, joint, shoulder);
  const band = new T.Mesh(
    new T.CylinderGeometry(0.049, 0.052, 0.052, 40),
    skin,
  );
  band.geometry.rotateX(Math.PI / 2);
  sleeve.add(band);
  const trim = new T.Mesh(new T.TorusGeometry(0.05, 0.0016, 8, 48), fabric);
  trim.position.z = 0.021;
  trim.matrixAutoUpdate = false;
  trim.updateMatrix();
  band.add(trim);

  const cord = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshStandardMaterial({ color: 0x3e403d, roughness: 0.39 }),
  );
  cord.matrixAutoUpdate = false;
  cord.updateMatrix();
  scene.add(cord);
  // Dynamic helical lead with a slack section that settles on the desktop.
  function wind(lift, t) {
    const plug = receiver.localToWorld(v(-0.026, -0.031, 0.122));
    const points = [];
    for (let i = 0; i <= 252; i++) {
      const u = i / 252,
        a = u * 42 * Math.PI;
      const p = v(-0.718, 0.799, 0.192).lerp(plug, u);
      p.x -= 0.047 * Math.sin(Math.PI * u) + 0.005 * Math.cos(a);
      p.y =
        Math.max(0.769, p.y - (0.1 - 0.069 * lift) * Math.sin(u * Math.PI)) +
        0.004 * Math.sin(a);
      p.z +=
        (0.069 + 0.018 * Math.sin(t * 6) * lift) * Math.sin(u * Math.PI) +
        0.004 * Math.cos(a);
      points.push(p);
    }
    cord.geometry.dispose();
    cord.geometry = new T.TubeGeometry(
      new T.CatmullRomCurve3(points),
      370,
      0.0032,
      6,
      false,
    );
  }
  wind(0, 0);
  // Printed keypad and extension strip.
  const label = document.createElement("canvas");
  label.width = 384;
  label.height = 512;
  const c = label.getContext("2d");
  c.font = "bold 78px monospace";
  c.textAlign = "center";
  c.fillStyle = "#fff";
  for (let i = 0; i < 12; i++)
    c.fillText(
      "123456789*0#"[i],
      64 + 128 * (i % 3),
      92 + 128 * Math.floor(i / 3),
    );
  // Fit each printed row just above the horizontal tops of its keys.
  const ink = new T.CanvasTexture(label);
  ink.anisotropy = 8;
  const digits = new T.MeshBasicMaterial({
    map: ink,
    transparent: true,
    depthWrite: false,
    color: 0xbac0b3,
  });
  const rows = [];
  for (let row = 0; row < 4; row++) {
    const face = new T.PlaneGeometry(0.102, 0.026);
    const uv = face.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (3 - row + uv.getY(i)) / 4);
    face.rotateX(-Math.PI / 2);
    face.translate(-0.544, 0.871 - row * 0.005, 0.095 + row * 0.034);
    rows.push(face);
  }
  const plate = new T.Mesh(mergeGeometries(rows, false), digits);
  for (const face of rows) face.dispose();
  plate.matrixAutoUpdate = false;
  plate.updateMatrix();
  scene.add(plate);
  const strip = document.createElement("canvas");
  strip.width = 512;
  strip.height = 96;
  const s = strip.getContext("2d");
  s.fillStyle = "#cdc7ae";
  s.fillRect(0, 0, 512, 96);
  s.fillStyle = "#292927";
  s.font = "bold 52px monospace";
  s.fillText("D7    EXT.0614", 20, 67);
  const tag = new T.Mesh(
    new T.PlaneGeometry(0.112, 0.021),
    new T.MeshStandardMaterial({ map: new T.CanvasTexture(strip) }),
  );
  tag.rotation.x = -Math.PI / 2 + 0.17;
  tag.position.set(-0.545, 0.871, 0.043);
  tag.matrixAutoUpdate = false;
  tag.updateMatrix();
  scene.add(tag);
  let previous = -1;
  return (t, eye = v(-0.55, 1.22, 0.83)) => {
    upper.visible =
      shoulder.visible =
      joint.visible =
      glove.visible =
      sleeve.visible =
        t >= 0 && t < release;
    if (t < 0) previous = -1; // ready for the next call
    if (t < 0 || previous >= release) return;
    for (const [at, id, level] of [
      [0.68, "lift", 0.54],
      [1.04, "line", 1],
      [3.55, "slam", 1.1],
    ])
      if (previous < at && t >= at)
        play(id, id === "line" ? null : rest, level);
    previous = t;
    const smooth = (a, b) => T.MathUtils.smoothstep(t, a, b);
    const reach = smooth(0.245, 0.565) - smooth(3.65, release);
    const grip = smooth(0.51, 0.68) - smooth(3.56, 3.72);
    const lift = smooth(0.68, 1.13) * (1 - Math.pow(smooth(3.18, 3.56), 2));
    const arc = Math.sin(lift * Math.PI);
    receiver.position.copy(rest).lerp(v(-0.765, 1.147, 0.873), lift);
    receiver.position.y += arc * 0.106;
    receiver.position.x -= arc * 0.047;
    receiver.rotation.set(lift * 0.92, -0.11 * arc, lift * 1.49, "YXZ");
    // Approach from outside the left edge. Clear the cradle before curling.
    const away = 1 - reach;
    // Start below the frame on the player's left even on an oblique approach.
    glove.position
      .copy(receiver.position)
      .lerp(eye.clone().add(v(-0.235, -0.49, -0.13)), away);
    glove.position.y += 0.028 * (1 - grip) + 0.14 * Math.sin(reach * Math.PI);
    glove.position.x -= 0.078 * Math.sin(reach * Math.PI);
    glove.quaternion.copy(receiver.quaternion);
    glove.rotateY(0.94 * away);
    glove.rotateZ(0.18 * away);
    curl(grip);
    const wrist = glove.localToWorld(v(-0.087, 0.036, 0.041));
    const shoulderAnchor = shoulder.position
      .copy(eye)
      .add(v(-0.225, -0.245, -0.027));
    const axis = wrist.clone().sub(shoulderAnchor);
    const half = axis.length() / 2;
    axis.normalize();
    // Two-link arm. Project the outward/downward elbow pole onto the bend plane.
    const pole = v(-0.91, -0.58, -0.14).lerp(v(-0.41, -1, -0.31), lift);
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    const elbow = joint.position
      .copy(shoulderAnchor)
      .lerp(wrist, 0.5)
      .addScaledVector(pole, Math.sqrt(Math.max(0, 0.33 ** 2 - half ** 2)));
    function connect(mesh, a, b) {
      mesh.position.copy(a).lerp(b, 0.5);
      mesh.scale.z = a.distanceTo(b);
      mesh.lookAt(b);
    }
    connect(upper, shoulderAnchor, elbow);
    connect(sleeve, elbow, wrist);
    band.position.z = 0.5 - 0.009 / sleeve.scale.z;
    band.scale.z = 1 / sleeve.scale.z;
    wind(lift, t);
  };
}
