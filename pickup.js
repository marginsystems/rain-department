import * as T from "three";
const v = (...args) => new T.Vector3(...args);
export const release = 3.94;
export function pickup(scene, receiver, play) {
  const rest = receiver.position.clone();
  const glove = new T.Group();
  scene.add(glove);
  const skin = new T.MeshStandardMaterial({ color: 0x343b3f, roughness: 0.58 });
  const fabric = new T.MeshStandardMaterial({
    color: 0x1f2c37,
    roughness: 0.91,
  });
  const sphere = new T.SphereGeometry(1, 24, 16);
  function oval(parent, pos, scale, m = skin) {
    const mesh = new T.Mesh(sphere, m);
    mesh.position.copy(pos);
    mesh.scale.copy(scale);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  oval(glove, v(-0.015, 0.047, 0), v(0.055, 0.025, 0.051));
  oval(glove, v(-0.044, 0.039, 0.017), v(0.037, 0.028, 0.044));
  const fingers = [];
  for (let i = 0; i < 4; i++) {
    const joint = new T.Group();
    glove.add(joint);
    joint.position.set(0.014, 0.049, (i - 1.5) * 0.022);
    const length = [0.037, 0.041, 0.038, 0.031][i];
    oval(joint, v(length * 0.45, 0, 0), v(length * 0.77, 0.012, 0.011));
    const tip = new T.Group();
    joint.add(tip);
    tip.position.x = length;
    oval(tip, v(0.014, 0, 0), v(0.022, 0.011, 0.01));
    const pad = oval(tip, v(0.033, -0.008, 0), v(0.016, 0.009, 0.009));
    pad.rotation.z = -0.84;
    fingers.push([joint, tip]);
  }
  const thumb = oval(glove, v(-0.042, 0.005, -0.025), v(0.016, 0.018, 0.048));
  thumb.rotation.x = -0.34;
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
  const pattern = new T.CylinderGeometry(0.048, 0.088, 1, 48, 64);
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
    new T.CylinderGeometry(0.051, 0.055, 0.051, 40),
    skin,
  );
  band.geometry.rotateX(Math.PI / 2);
  sleeve.add(band);

  const cuff = oval(scene, v(), v(0.048, 0.046, 0.047), fabric);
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
  const plate = new T.Mesh(
    new T.PlaneGeometry(0.102, 0.103),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(label),
      transparent: true,
      depthWrite: false,
      color: 0xbac0b3,
    }),
  );
  plate.rotation.x = -Math.PI / 2 + 0.146;
  plate.position.set(-0.544, 0.864, 0.146);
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
  scene.add(tag);
  let previous = -1;
  return (t) => {
    glove.visible = sleeve.visible = cuff.visible = t >= 0 && t < release;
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
    const reach = smooth(0.14, 0.65) - smooth(3.6, release);
    const grip = smooth(0.47, 0.7) - smooth(3.56, 3.76);
    const lift = smooth(0.68, 1.13) * (1 - Math.pow(smooth(3.18, 3.56), 2));
    const arc = Math.sin(lift * Math.PI);
    receiver.position.copy(rest).lerp(v(-0.78, 1.165, 0.81), lift);
    receiver.position.y += arc * 0.12;
    receiver.rotation.set(lift * 1.23, 0, lift * 1.39, "YXZ");
    glove.position
      .copy(receiver.position)
      .lerp(v(-0.79, 0.83, 0.81), 1 - reach);
    glove.position.y += 0.16 * Math.sin(reach * Math.PI);
    glove.quaternion.copy(receiver.quaternion);
    for (const [joint, tip] of fingers) {
      joint.rotation.z = -0.21 - 0.61 * grip;
      tip.rotation.z = -0.32 - 0.98 * grip;
    }
    thumb.rotation.y = 0.18 + 0.46 * grip;
    const wrist = glove.localToWorld(v(-0.054, 0.042, 0.028));
    const elbow = v(-0.84, 0.87, 0.96);
    sleeve.position.copy(wrist).lerp(elbow, 0.5);
    sleeve.scale.z = elbow.distanceTo(wrist) * 0.9;
    band.position.z = 0.48;
    band.scale.z = 1 / sleeve.scale.z;
    sleeve.lookAt(wrist);
    cuff.position.copy(wrist).lerp(elbow, 0.055);
    wind(lift, t);
  };
}
