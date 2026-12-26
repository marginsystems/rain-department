import * as T from "three";
import { open } from "./floor.js";

// All patches for one actor share a draw. The front faces point up, so the
// reflected camera below the floor cannot composite a second shadow.
function patches(actor, count) {
  const geometry = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const alpha = new T.InstancedBufferAttribute(new Float32Array(count), 1);
  geometry.setAttribute("shade", alpha);
  const mesh = new T.InstancedMesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute float shade;
        varying float strength;
        varying vec2 p;
        void main(){
          strength=shade; p=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying float strength;
        varying vec2 p;
        void main(){
          float d=max(0.,1.-dot(p,p));
          gl_FragColor=vec4(0.,0.,0.,strength*d*d*d);
        }`,
    }),
    count,
  );
  mesh.frustumCulled = false;
  actor.add(mesh);
  const transform = new T.Matrix4();
  return (i, x, z, rx, rz, strength) => {
    transform.makeScale(rx, 1, rz).setPosition(x, 0.001, z);
    mesh.setMatrixAt(i, transform);
    alpha.setX(i, strength);
    if (i === count - 1) {
      mesh.instanceMatrix.needsUpdate = alpha.needsUpdate = true;
    }
  };
}

export function witnessContact(figure) {
  // Both soles stay planted throughout all six upper-body poses.
  const patch = patches(figure, 3);
  patch(0, 0, 0.03, 0.46, 0.42, 0.28);
  patch(1, -0.127, 0.035, 0.145, 0.255, 0.72);
  patch(2, 0.127, 0.035, 0.145, 0.255, 0.72);
}

export function crawlerContact(body, points) {
  const patch = patches(body, 7);
  return (strength) => {
    const c = Math.cos(body.rotation.y),
      s = Math.sin(body.rotation.y);
    const { x: bx, z: bz } = body.position;
    patch(0, 0, 0, 0.81, 0.43, 0.47 * strength);
    for (let i = 0; i < points.length; i++) {
      const { x, y, z } = points[i];
      const lift = T.MathUtils.smoothstep(y, 0.005, 0.155);
      // Stop at padded cubicle walls, even when the rear foot trails a corner.
      const dx = c * x + s * z,
        dz = c * z - s * x;
      let opacity = strength * (1 - lift) * 0.68;
      const steps = Math.ceil(Math.hypot(dx, dz) / 0.12);
      for (let k = 1; k <= steps && opacity; k++) {
        if (!open(bx + (dx * k) / steps, bz + (dz * k) / steps)) opacity = 0;
      }
      patch(i + 1, x, z, 0.2 + lift * 0.09, 0.14 + lift * 0.08, opacity);
    }
  };
}

// A planted hand can pass a knee in a single frame. Identify the toes,
// knees and palms once by their mean location over the in-place gait,
// then follow the same vertices in every interpolated pose.
export function trackContacts(poses, count, frames, points) {
  const groups = Array.from({ length: 6 }, () => []);
  for (let i = 0; i < count * 3; i += 3) {
    let x = 0,
      z = 0,
      low = Infinity;
    for (let j = i; j < poses.length; j += count * 3) {
      x += poses[j];
      z += poses[j + 2];
      low = Math.min(low, poses[j + 1]);
    }
    if (low > 500) continue; // units of 0.1 mm
    const center = x / frames;
    const index = center < -6000 ? 0 : center < 0 ? 1 : 2;
    groups[index + (z > 0 ? 3 : 0)].push(i);
  }
  return (positions) => {
    for (let i = 0; i < groups.length; i++) {
      const p = points[i],
        group = groups[i];
      p.set(0, Infinity, 0);
      for (const j of group) {
        p.x += positions[j];
        p.z += positions[j + 2];
        p.y = Math.min(p.y, positions[j + 1]);
      }
      if (group.length) {
        p.x /= group.length;
        p.z /= group.length;
      }
    }
  };
}
