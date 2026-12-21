import { mannequin } from "./motion.js";
import * as T from "three";
const v = (...xyz) => new T.Vector3(...xyz);
const Y = v(0, 1, 0);
// Turn profiles around the local Y axis. The sockets are separate from the shells.
export function createCrawler(scene) {
  const body = new T.Group();
  scene.add(body);
  const pose = mannequin(body) ?? procedural(body);
  const surfaces = new Set();
  body.traverse((o) => {
    if (o.isMesh) {
      o.material.alphaHash = true;
      surfaces.add(o.material);
    }
  });
  const rim = new T.PointLight(0xb8daff, 0, 2.75);
  rim.position.set(-0.34, 1.29, 4.74);
  scene.add(rim);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.93, 0.93),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 p;void main(){gl_FragColor=vec4(0.,0.,0.,.83*(1.-smoothstep(.04,.24,dot(p,p))));}",
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  body.add(shadow);
  shadow.position.y = 0.009;
  body.visible = false;
  return (seconds, passing) => {
    if (passing || body.visible) {
      for (const surface of surfaces) surface.opacity = passing?.strength ?? 1;
    }
    if (passing) {
      body.visible = true;
      body.position.set(passing.x, 0, passing.z);
      body.rotation.y = passing.angle;
      rim.position.set(passing.x, 1.34, passing.z);
      rim.intensity = 0.94 * passing.strength;
      pose(passing.distance, 0.28 * passing.strength);
      return;
    }
    body.visible = seconds >= 0 && seconds < 2.9;
    if (!body.visible) {
      rim.intensity = 0;
      return;
    }
    body.rotation.y = 0;
    rim.position.set(-0.34, 1.29, 4.74);
    const distance = seconds * 3.1;
    body.position.set(-4.45 + distance, 0, 4.32);
    const glance = Math.exp(-((distance - 4.2) ** 2) * 3);
    rim.intensity = 0.33 + 0.84 * glance;
    pose(distance, glance);
  };
}
function procedural(body) {
  const enamel = new T.MeshStandardMaterial({
    color: 0x535557,
    roughness: 0.36,
    metalness: 0.12,
  });
  const mask = new T.MeshStandardMaterial({ color: 0x92958b, roughness: 0.32 });
  const joint = new T.MeshStandardMaterial({
    color: 0x171819,
    roughness: 0.64,
  });
  function shell(profile, depth = 1, material = enamel) {
    const g = new T.LatheGeometry(
      profile.map(([y, r]) => new T.Vector2(r, y)),
      24,
    );
    g.scale(1, 1, depth);
    const o = new T.Mesh(g, material);
    body.add(o);
    return o;
  }
  function socket(r, mat = joint) {
    const o = new T.Mesh(new T.SphereGeometry(r, 16, 12), mat);
    body.add(o);
    return o;
  }
  const head = shell(
    [
      [-0.16, 0],
      [-0.145, 0.044],
      [-0.092, 0.083],
      [-0.03, 0.104],
      [0.055, 0.105],
      [0.1, 0.086],
      [0.132, 0.048],
      [0.14, 0],
    ],
    1.16,
    mask,
  );
  const torso = shell(
    [
      [0, 0],
      [0.018, 0.108],
      [0.09, 0.115],
      [0.19, 0.136],
      [0.29, 0.17],
      [0.385, 0.193],
      [0.437, 0.171],
      [0.48, 0.087],
      [0.49, 0],
    ],
    0.69,
  );
  const hips = socket(0.135, enamel);
  hips.scale.set(1.23, 1, 0.92);
  const neck = shell(
    [
      [0, 0.059],
      [0.12, 0.053],
      [0.16, 0.042],
    ],
    1,
    joint,
  );
  function align(o, a, b, len) {
    const d = b.clone().sub(a);
    o.position.copy(a);
    o.scale.y = d.length() / len;
    o.quaternion.setFromUnitVectors(Y, d.normalize());
  }
  function segment(radius) {
    return shell([
      [0, 0],
      [0.025, radius * 0.64],
      [0.18, radius],
      [0.38, radius * 0.98],
      [0.7, radius * 0.72],
      [0.954, radius * 0.56],
      [1, 0],
    ]);
  }
  // Two-link inverse kinematics. Keep the hand fixed in world space during stance.
  function pair(s) {
    const shoulder = socket(0.071, enamel),
      elbow = socket(0.041),
      knee = socket(0.058);
    const upper = segment(0.065),
      lower = segment(0.051),
      thigh = segment(0.096),
      shin = segment(0.069);
    const palm = socket(0.044, mask);
    palm.scale.set(1.37, 0.47, 1);
    const foot = socket(0.054, enamel);
    foot.scale.set(1.8, 0.65, 0.89);
    const fingers = Array.from({ length: 5 }, () => segment(0.011));
    return (phase, bob, sway) => {
      const u = (phase + (s > 0 ? 0.5 : 0)) % 1;
      const lift = Math.max(0, -Math.sin(u * 2 * Math.PI));
      const reach = u < 0.5 ? 0.29 - 1.16 * u : -0.29 + 1.16 * (u - 0.5);
      const a = v(
        0.245 + 0.037 * Math.sin(u * 6.28),
        0.55 + bob,
        s * 0.169 + sway,
      );
      const hand = v(
        0.357 + reach,
        0.027 + 0.154 * lift,
        s * (0.236 + 0.06 * lift),
      );
      const diff = hand.clone().sub(a);
      const outward = v(-0.8, 0, 0.74 * s);
      outward
        .addScaledVector(diff, -outward.dot(diff) / diff.lengthSq())
        .normalize();
      const bend = a
        .clone()
        .lerp(hand, 0.5)
        .addScaledVector(
          outward,
          Math.sqrt(Math.max(0, 0.37 ** 2 - diff.lengthSq() / 4)),
        );
      shoulder.position.copy(a);
      elbow.position.copy(bend);
      palm.position.copy(hand);
      align(upper, a, bend, 1);
      align(lower, bend, hand, 1);
      fingers.forEach((digit, i) => {
        const start = hand.clone().add(v(0.021, 0, s * (i - 2) * 0.014));
        const end = start
          .clone()
          .add(
            v(
              [0.037, 0.095, 0.11, 0.097, 0.073][i],
              -0.016,
              s * (i - 2) * 0.022,
            ),
          );
        align(digit, start, end, 1);
      });
      const hip = v(-0.219, 0.403 + bob, s * 0.094 - sway);
      const k = v(
        -0.21 - reach * 0.88,
        0.064 + 0.136 * Math.max(0, Math.sin(u * 6.283)),
        s * 0.191,
      );
      const ankle = v(
        k.x - Math.sqrt(0.42 ** 2 - (k.y - 0.088) ** 2),
        0.088 + 0.043 * lift,
        s * 0.167,
      );
      knee.position.copy(k);
      foot.position.copy(ankle);
      foot.position.x -= 0.067;
      foot.position.y -= 0.041;
      align(thigh, hip, k, 1);
      align(shin, k, ankle, 1);
    };
  }
  const left = pair(-1),
    right = pair(1);
  return (distance, glance) => {
    const phase = distance / 1.16,
      angle = phase * Math.PI * 2;
    const bob = 0.038 * Math.cos(2 * angle),
      sway = 0.039 * Math.sin(angle);
    hips.position.set(-0.22, 0.403 + bob, -sway);
    const chest = v(0.25, 0.55 + bob, sway);
    align(torso, hips.position, chest, 0.49);
    head.position.set(
      0.448,
      0.556 + bob * 0.6 + 0.115 * glance,
      sway - 0.063 * glance,
    );
    head.rotation.set(
      -0.08,
      -0.49 * glance,
      -0.62 + 0.53 * glance + 0.07 * Math.sin(angle),
    );
    align(neck, chest, head.position, 0.16);
    left(phase, bob, sway);
    right(phase, bob, sway);
  };
}
