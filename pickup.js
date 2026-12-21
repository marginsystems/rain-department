import { leftHand } from "./left-hand.js";
import * as T from "three";
const v = (...args) => new T.Vector3(...args);
export const release = 3.94;
export function pickup(scene, receiver, play) {
  const rest = receiver.position.clone();
  const glove = new T.Group();
  scene.add(glove);
  const skin = new T.MeshStandardMaterial({ color: 0x514e48, roughness: 0.58 });
  const fabric = new T.MeshStandardMaterial({
    color: 0x1f2c37,
    roughness: 0.91,
  });
  const curl = leftHand(glove, skin);
  const cloth = document.createElement("canvas");
  cloth.width = cloth.height = 256;
  const paint = cloth.getContext("2d");
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const b = Math.floor(
        112 + Math.random() * 65 + ((x + y) % 4 < 2 ? 49 : 0),
      );
      paint.fillStyle = "rgb(" + [b, b, b].join(",") + ")";
      paint.fillRect(x, y, 1, 1);
    }
  const weave = new T.CanvasTexture(cloth);
  weave.wrapS = weave.wrapT = T.RepeatWrapping;
  weave.repeat.set(3, 4);
  weave.anisotropy = 8;
  fabric.map = fabric.bumpMap = weave;
  fabric.bumpScale = 0.002;
  const pattern = new T.CylinderGeometry(0.043, 0.077, 1, 48, 64);
  const pos = pattern.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      a = Math.atan2(pos.getX(i), pos.getZ(i));
    const r =
      1 +
      0.056 * Math.sin(y * 48 + 2 * Math.cos(a * 3)) +
      0.038 * Math.cos(16 * y + 6 * a) +
      0.024 * Math.sin(y * 103 + a);
    pos.setX(i, pos.getX(i) * r);
    pos.setZ(i, pos.getZ(i) * r);
  }
  pattern.computeVertexNormals();
  pattern.rotateX(Math.PI / 2);
  const sleeve = new T.Mesh(pattern, fabric);
  sleeve.castShadow = sleeve.receiveShadow = true;
  scene.add(sleeve);
  const band = new T.Mesh(
    new T.CylinderGeometry(0.049, 0.052, 0.052, 40),
    skin,
  );
  band.geometry.rotateX(Math.PI / 2);
  sleeve.add(band);
  const trim = new T.Mesh(new T.TorusGeometry(0.05, 0.0016, 8, 48), fabric);
  trim.position.z = 0.021;
  band.add(trim);
  skin.bumpMap = weave;
  skin.bumpScale = 0.00032;

  const cord = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshStandardMaterial({ color: 0x3e403d, roughness: 0.39 }),
  );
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
  for (let row = 0; row < 4; row++) {
    const face = new T.PlaneGeometry(0.102, 0.026);
    const uv = face.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (3 - row + uv.getY(i)) / 4);
    const plate = new T.Mesh(face, digits);
    plate.rotation.x = -Math.PI / 2;
    plate.position.set(-0.544, 0.871 - row * 0.005, 0.095 + row * 0.034);
    scene.add(plate);
  }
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
  scene.add(tag);
  let previous = -1;
  return (t) => {
    glove.visible = sleeve.visible = t >= 0 && t < release;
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
    const reach = smooth(0.19, 0.57) - smooth(3.69, release);
    const grip = smooth(0.51, 0.68) - smooth(3.56, 3.72);
    const lift = smooth(0.68, 1.13) * (1 - Math.pow(smooth(3.18, 3.56), 2));
    const arc = Math.sin(lift * Math.PI);
    receiver.position.copy(rest).lerp(v(-0.78, 1.165, 0.81), lift);
    receiver.position.y += arc * 0.12;
    receiver.rotation.set(lift * 1.23, 0, lift * 1.39, "YXZ");
    // Approach from outside the left edge. Clear the cradle before curling.
    const away = 1 - reach;
    glove.position.copy(receiver.position);
    glove.position.x -= 0.36 * away;
    glove.position.z += 0.68 * away;
    glove.position.y +=
      0.034 * (1 - grip) + 0.108 * Math.sin(reach * Math.PI) - 0.12 * away;
    glove.quaternion.copy(receiver.quaternion);
    glove.rotateY(0.52 * away);
    glove.rotateZ(0.15 * away);
    curl(grip);
    const wrist = glove.localToWorld(v(-0.087, 0.036, 0.041));
    const direction = v(-0.46, 0.004, 0.64)
      .lerp(v(-0.18, -0.47, 0.14), lift)
      .normalize();
    const elbow = wrist.clone().addScaledVector(direction, 0.5);
    sleeve.position.copy(wrist).lerp(elbow, 0.5);
    sleeve.scale.z = 0.5;
    band.position.z = 0.46;
    band.scale.z = 2;
    sleeve.lookAt(wrist);

    wind(lift, t);
  };
}
