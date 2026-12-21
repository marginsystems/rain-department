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
export function lightning(scene, flash, origin, play) {
  const material = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    color: new T.Color(5, 8, 15),
    fog: false,
  });
  const arc = new T.Mesh(new T.BufferGeometry(), material);
  arc.renderOrder = 2;
  scene.add(arc);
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
 float face=length((q-vec2(.04,.08))*vec2(5.,3.1));
 float shoulder=length((q+vec2(.02,.57))*vec2(2.,3.));
 float shape=1.-smoothstep(.96,1.,min(face,shoulder));
 float mask=shape*(.022+.19*max(0.,-q.x)*4.)+.17*exp(-abs(face-.94)*17.);
 float phosphor=mix(.84,mask,shape)+.24*noise;
 phosphor*=.77+.23*cos(q.y*360.);
 phosphor*=1.-smoothstep(.42,.51,abs(q.y));
 gl_FragColor=vec4(vec3(.55,1.,.87)*(phosphor+3.*exp(-age*44.)),1.);
 }`,
    }),
  );
  crt.position.set(-0.1, 1.035, 0.023);
  const spill = new T.PointLight(0xa4ffee, 0, 1.24);
  spill.position.set(-0.1, 1.065, 0.22);
  scene.add(crt, spill);
  let last = -100,
    next = 2.1 + Math.random() * 2,
    contact = false,
    first = true;
  return (t, enabled = true) => {
    if (enabled && t >= next) {
      last = t;
      next = t + 7 + Math.random() * 13;
      contact = first || Math.random() < 0.36;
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
    age.value = a;
    crt.visible = contact && a < 0.45;
    spill.intensity = crt.visible ? 0.18 * Math.exp(-a * 4) : 0;
  };
}
