import { REMIX } from "./remix.config.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Subdivide around a fixed endpoint so the channel meets the case on every draw.
export function channel(a, b, n, spread) {
  if (!n) return [a, b];
  const mid = a
    .clone()
    .lerp(b, 0.5)
    .addScaledVector(new T.Vector3().randomDirection(), spread);
  return [
    ...channel(a, mid, n - 1, spread * 0.57).slice(0, -1),
    ...channel(mid, b, n - 1, spread * 0.57),
  ];
}
function build(root, contact) {
  const paths = [];
  function fork(start, end, width, depth) {
    const points = channel(
      start,
      end,
      depth ? 5 : 3,
      start.distanceTo(end) * 0.112,
    );
    paths.push(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points),
        points.length * 2,
        width,
        6,
        false,
      ),
    );
    if (depth)
      for (let i = 5; i < 30; i += 5 + Math.floor(Math.random() * 5)) {
        const delta = new T.Vector3()
          .randomDirection()
          .multiplyScalar(0.21 + Math.random() * 0.38);
        delta.y *= 0.56;
        fork(points[i], points[i].clone().add(delta), width * 0.37, 0);
      }
  }
  for (const sign of [-1, 1])
    fork(
      root,
      new T.Vector3(
        sign * (1 + Math.random()),
        2.77 + Math.random() * 0.34,
        Math.random() - 0.6,
      ),
      0.008,
      1,
    );
  if (contact) fork(root, new T.Vector3(-0.1, 1.193, -0.11), 0.011, 1);
  return mergeGeometries(paths);
}
const { firstLightning, nextLightning, hitsMonitor } = REMIX.storm;
export function lightning(scene, flash, origin, play) {
  const material = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    color: new T.Color(...REMIX.storm.boltColor),
    fog: false,
  });
  const arc = new T.Mesh(new T.BufferGeometry(), material);
  arc.renderOrder = 2;
  arc.matrixAutoUpdate = false;
  arc.updateMatrix();
  scene.add(arc);
  let last = -100,
    next = firstLightning[0] + Math.random() * firstLightning[1],
    contact = false,
    first = true;
  return (t, enabled = true) => {
    if (enabled && t >= next) {
      last = t;
      next = t + nextLightning[0] + Math.random() * nextLightning[1];
      contact = first || Math.random() < hitsMonitor;
      first = false;
      origin.value.set(0.08, 2.71, 0.34);
      arc.geometry.dispose();
      arc.geometry = build(origin.value, contact);
      play("impact", origin.value, contact ? 0.64 : 0.24);
    }
    const a = t - last;
    flash.value =
      1.7 * Math.exp(-a * 9) +
      0.75 * Math.exp(-Math.abs(a - 0.135) * 25) +
      0.19 * Math.exp(-a * 3);
    arc.visible = a < 0.32;
    material.opacity = flash.value;
  };
}

// The CRT has its own one-shot clock. Lightning can strike the case again
// without ever playing the image a second time.
export function monitorFlash(scene, play) {
  const age = { value: 1 };
  const crt = new T.Mesh(
    new T.PlaneGeometry(0.343, 0.241),
    new T.ShaderMaterial({
      uniforms: { age },
      vertexShader: `varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;uniform float age;
 float rnd(vec2 p){return fract(sin(dot(p,vec2(71.3,53.7)))*13891.23);}
 void main(){
 vec2 q=p; float frame=floor(age*30.);
 q.x+=.059*(rnd(vec2(floor(q.y*16.),frame))-.5);
 q.y/=max(.012,1.-smoothstep(.34,.45,age));
 float noise=rnd(floor(q*vec2(205.,140.))+frame);
 // The tracking error clears just long enough for the eye to find the lens.
 float lock=smoothstep(.07,.14,age);
 vec2 uv=q*vec2(1.42,1.);
 uv.y+=.085*uv.x;
 float lid=.283-.66*uv.x*uv.x-abs(uv.y+.022*sin(uv.x*8.));
 vec2 gaze=uv-vec2(mix(-.235,.018,lock),.03);
 float r=length(gaze);
 float radial=atan(gaze.y,gaze.x+.00001);
 float fibers=rnd(vec2(floor(radial*54.),1.));
 float iris=(.11+.32*fibers)*smoothstep(.122,.138,r)*(1.-smoothstep(.166,.216,r));
 float eye=mix(iris,1.22-.85*abs(uv.x),smoothstep(.212,.226,r));
 eye+=2.6*(1.-smoothstep(.022,.034,length(gaze-vec2(-.063,.067))));
 float phosphor=mix(.035,eye,smoothstep(-.012,.042,lid));
 phosphor+=.17*exp(-abs(lid+.048)*58.)+.08*noise;
 phosphor=mix(phosphor,noise, .77*(1.-lock)+.22*step(.32,age));
 phosphor*=.85+.15*cos(q.y*320.);
 phosphor*=1.-smoothstep(.42,.51,abs(q.y));
 gl_FragColor=vec4(vec3(.55,1.,.87)*(phosphor+.22*exp(-age*44.)),1.);
 }`,
    }),
  );
  crt.position.set(-0.1, 1.035, 0.023);
  crt.matrixAutoUpdate = false;
  crt.updateMatrix();
  const spill = new T.PointLight(0xa4ffee, 0, 1.24);
  spill.position.set(-0.1, 1.065, 0.22);
  spill.matrixAutoUpdate = false;
  spill.updateMatrix();
  scene.add(crt, spill);
  crt.visible = false;
  const local = new T.Vector3(),
    inverse = new T.Quaternion();
  let started;
  const duration = 0.22;
  const update = (t, camera, x, z, oldX, oldZ, approaching) => {
    if (started === undefined) {
      if (!approaching) return true;
      // Use actual player displacement, never camera sway or a blocked step.
      if (z <= 0.61 || x <= -1.12 || x >= 1.12) return;
      const distance = Math.hypot(x + 0.59, z - 0.15);
      if (distance > 2.15 || distance >= Math.hypot(oldX + 0.59, oldZ - 0.15))
        return;
      // Use this frame's pose before the renderer updates matrixWorld.
      local
        .copy(crt.position)
        .sub(camera.position)
        .applyQuaternion(inverse.copy(camera.quaternion).invert())
        .applyMatrix4(camera.projectionMatrix);
      if (!(
        local.z > -1 &&
        local.z < 1 &&
        Math.abs(local.x) < 0.88 &&
        Math.abs(local.y) < 0.86
      ))
        return;
      started = t;
      play("static", crt.position, 0.55);
    }
    const elapsed = t - started;
    crt.visible = elapsed < duration;
    // Compress the existing scan-line collapse into the last few frames.
    age.value = elapsed * (0.45 / duration);
    spill.intensity = crt.visible ? 0.18 * Math.exp(-age.value * 4) : 0;
    return !crt.visible;
  };
  update.reset = () => {
    started = undefined;
    crt.visible = false;
    spill.intensity = 0;
  };
  return update;
}
