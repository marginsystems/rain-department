import * as T from "three";
import { office } from "./office.js";
import { storm } from "./storm.js";
const renderer = new T.WebGLRenderer({ powerPreference: "high-performance" });
const canvas = renderer.domElement;
document.body.append(canvas);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(68, 1, 0.035, 38);
scene.fog = new T.FogExp2(0x050810, 0.129);
const time = { value: 0 },
  flash = { value: 0 };
office(scene);
storm(scene, time, flash);
const moon = new T.SpotLight(0xc6ddff, 16, 7, 0.99, 0.82, 1.65);
moon.position.set(-0.23, 2.8, 0.75);
moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
moon.shadow.bias = -0.0003;
moon.shadow.normalBias = 0.006;
moon.shadow.autoUpdate = false;
moon.shadow.needsUpdate = true;
scene.add(moon, new T.HemisphereLight(0xb5d6ff, 0x64545a, 0.062));
const torch = new T.SpotLight(0xffefdb, 2.03, 7, 0.62, 1);
scene.add(torch, torch.target);
const phone = new T.PointLight(0xff6a27, 0, 0.68);
phone.position.set(-0.6, 1.08, 0.31);
scene.add(phone);
const ghost = new T.Group();
function part(x, y, z, w, h, d, tilt = 0) {
  const o = new T.Mesh(
    new T.SphereGeometry(1, 24, 16),
    new T.MeshBasicMaterial({ color: 0x020303 }),
  );
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  o.rotation.z = tilt;
  ghost.add(o);
}
part(0.09, 1.99, 0, 0.123, 0.188, 0.134, -0.46);
part(0, 1.4, 0, 0.225, 0.531, 0.135);
for (const s of [-1, 1]) {
  part(0.225 * s, 1.18, 0, 0.048, 0.61, 0.058, 0.094 * s);
  part(0.103 * s, 0.56, 0, 0.076, 0.63, 0.085);
}
ghost.position.set(0, 0, 4.12);
scene.add(ghost);
const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType });
const post = new T.Scene(),
  flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const signal = { value: 1 };
post.add(
  new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { time, signal, frame: { value: target.texture } },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `uniform sampler2D frame;uniform float time,signal;varying vec2 v;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00583))));}
void main(){
vec2 q=v*2.-1.;
float r=dot(q,q);
vec2 uv=.5+q*(.456+.036*r);
vec2 a=q*.0012*r;
vec3 c=vec3(texture2D(frame,uv+a).r,texture2D(frame,uv).g,texture2D(frame,uv-a).b);
vec3 glow=vec3(0.);
for(int i=0;i<12;i++){
float t=float(i)*2.4;vec2 d=vec2(cos(t)*.58,sin(t))*(1.+float(i));
glow+=texture2D(frame,uv+d*.0017).rgb+texture2D(frame,uv+d*.005).rgb;
}
c+=glow*.006;
c=pow(1.-exp(-c*1.21),vec3(.49));
c=mix(c,vec3(dot(c,vec3(.22,.69,.09))),.19);
c=max(vec3(0.),c-.036)*1.11;c*=1.-smoothstep(.47,1.48,r)*.976;
float grain=hash(gl_FragCoord.xy+floor(time*32.)*21.)-.5;
gl_FragColor=vec4(c*signal+grain*.048,1.);
}`,
    }),
  ),
);
onresize = () => {
  const scale = Math.min(
    devicePixelRatio,
    1800 / innerWidth,
    1100 / innerHeight,
  );
  renderer.setPixelRatio(scale);
  renderer.setSize(innerWidth, innerHeight);
  target.setSize(canvas.width, canvas.height);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = Math.max(64, Math.min(88, 108 / camera.aspect));
  camera.updateProjectionMatrix();
};
onresize();
const $ = (s) => document.querySelector(s),
  keys = new Set();
let yaw = 0,
  pitch = 0.116,
  look = 0,
  up = 0.116,
  x = -0.14,
  z = 2.92,
  vx = 0,
  vz = 0,
  walk = 0,
  step = 0,
  stage = 0,
  since = 0,
  ctx,
  ring,
  drag,
  stick,
  active = false;
function sound() {
  if (ctx) {
    if (ctx.state === "running") ctx.suspend();
    else ctx.resume();
    return;
  }
  ctx = new AudioContext();
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const samples = buf.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  for (const [freq, level] of [
    [450, 0.21],
    [3100, 0.032],
  ]) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    src.buffer = buf;
    src.loop = true;
    filter.frequency.value = freq;
    gain.gain.value = level;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  }
  ring = ctx.createGain();
  ring.gain.value = 0;
  ring.connect(ctx.destination);
  for (const freq of [442, 481]) {
    const osc = ctx.createOscillator();
    osc.frequency.value = freq;
    osc.connect(ring);
    osc.start();
  }
}
function near() {
  return Math.hypot(x + 0.59, z - 0.15) < 1.56 && Math.cos(yaw) > 0.45;
}
function use() {
  if (stage === 0 && near()) {
    stage = 1;
    since = time.value;
    ghost.position.set(x, 0, z + 2.45);
  } else if (stage === 3) location.reload();
}
onkeydown = (e) => {
  keys.add(e.code);
  active = true;
  if (e.repeat) return;
  if (e.code === "KeyM") sound();
  if (e.code === "KeyE" || e.code === "Space") use();
};
onkeyup = (e) => keys.delete(e.code);
onblur = () => {
  keys.clear();
  drag = stick = null;
};
$("button").onclick = use;
canvas.onpointerdown = (e) => {
  active = true;
  canvas.setPointerCapture(e.pointerId);
  if (e.pointerType === "touch" && e.clientX < innerWidth * 0.38)
    stick = { id: e.pointerId, x: e.clientX, y: e.clientY, u: 0, v: 0 };
  else drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
};
canvas.onpointermove = (e) => {
  if (drag?.id === e.pointerId) {
    look -= (e.clientX - drag.x) * 0.005;
    up -= (e.clientY - drag.y) * 0.004;
    drag.x = e.clientX;
    drag.y = e.clientY;
  }
  if (stick?.id === e.pointerId) {
    stick.u = (e.clientX - stick.x) / 60;
    stick.v = (stick.y - e.clientY) / 60;
  }
};
canvas.onlostpointercapture = (e) => {
  if (stick?.id === e.pointerId) stick = null;
  if (drag?.id === e.pointerId) drag = null;
};
function open(x, z) {
  if (
    Math.abs(x) > 7.57 ||
    Math.abs(z) > 7.5 ||
    (x > 1 && x < 1.84 && Math.abs(z) < 0.58)
  )
    return false;
  for (const row of [0, -3.7, 5.6])
    for (let i = -2; i <= 2; i++) {
      let dx = x - i * 2.86,
        dz = z - row;
      if (
        (Math.abs(dx) < 1.38 && dz > -0.65 && dz < 0.62) ||
        (Math.abs(dx + 1.17) < 0.21 && dz > -0.6 && dz < 1.12) ||
        Math.hypot(dx - 0.52, dz - 0.92) < 0.5
      )
        return false;
    }
  return true;
}
let last = performance.now(),
  previousMessage;
const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
function render(now) {
  const dt = Math.min(0.06, (now - last) * 0.001);
  last = now;
  const t = (time.value += dt),
    age = t - since;
  if (!active) {
    up = 0.116 + 0.087 * Math.sin(t * 0.59);
    look = 0.031 * Math.sin(t * 0.53);
  }
  look += axis("ArrowLeft", "ArrowRight") * dt * 1.96;
  up = T.MathUtils.clamp(
    up + axis("ArrowUp", "ArrowDown") * dt * 1.39,
    -1.4,
    1.45,
  );
  const damp = (a, b, k = 9) => T.MathUtils.damp(a, b, k, dt);
  yaw = damp(yaw, look, 13);
  pitch = damp(pitch, up, 13);
  const f = axis("KeyW", "KeyS") + (stick?.v || 0),
    s = axis("KeyD", "KeyA") + (stick?.u || 0),
    speed = 1.58 / Math.max(1, Math.hypot(f, s));
  vx = damp(vx, (s * Math.cos(yaw) - f * Math.sin(yaw)) * speed);
  vz = damp(vz, (-s * Math.sin(yaw) - f * Math.cos(yaw)) * speed);
  if (stage === 0 && open(x + vx * dt, z)) x += vx * dt;
  if (stage === 0 && open(x, z + vz * dt)) z += vz * dt;
  walk = damp(walk, Math.hypot(vx, vz));
  step += walk * dt * 5.3;
  camera.position.set(
    x + 0.023 * Math.sin(t * 0.73) + walk * 0.016 * Math.sin(step),
    1.38 + 0.012 * Math.sin(t * 1.8) + walk * 0.018 * Math.sin(step * 2),
    z + 0.014 * Math.cos(t * 0.85),
  );
  camera.rotation.set(
    pitch + 0.007 * Math.sin(t * 1.54) + walk * 0.006 * Math.sin(step * 2),
    yaw + 0.012 * Math.sin(t * 0.72),
    0.012 * Math.sin(t * 0.91) +
      walk * 0.01 * Math.sin(step) +
      T.MathUtils.clamp(look - yaw, -0.04, 0.04),
    "YXZ",
  );
  torch.position.copy(camera.position);
  torch.target.position
    .set(0, -0.14, -1)
    .applyQuaternion(camera.quaternion)
    .add(camera.position);
  flash.value =
    Math.pow(Math.max(0, Math.sin(t * 0.67 - 1)), 90) *
    (0.75 + 0.25 * Math.cos(t * 36));
  moon.intensity = 12 + flash.value * 22;
  const call = stage === 0 && t % 3.7 < 1.21;
  phone.intensity = call ? 0.19 + 0.074 * Math.sin(t * 30) : 0;
  if (ring) ring.gain.setTargetAtTime(call ? 0.017 : 0, ctx.currentTime, 0.04);
  ghost.visible = (stage === 1 && age > 2) || stage === 2;
  if (
    stage === 1 &&
    ghost.visible &&
    camera
      .getWorldDirection(new T.Vector3())
      .dot(ghost.position.clone().setY(1.55).sub(camera.position).normalize()) >
      0.87
  ) {
    stage = 2;
    since = t;
  } else if (stage === 2) {
    ghost.position.lerp(camera.position, 0.98 * (1 - Math.exp(-dt * 2.85)));
    ghost.position.y = -0.47 * (1 - Math.exp(-age * 3));
    if (age > 0.96) {
      stage = 3;
      since = t;
    }
  }
  signal.value =
    stage === 3 ? 0 : stage === 2 ? 0.68 + 0.2 * Math.sin(age * 19) : 1;
  const touch = matchMedia("(pointer:coarse)").matches;
  let msg =
    stage === 3
      ? "END OF RECORDING   /   " + (touch ? "USE" : "E") + " TO REPLAY"
      : stage === 2
        ? ""
        : stage === 1
          ? age < 2
            ? "“I can see you.”"
            : "“Turn around.”"
          : near()
            ? (touch ? "USE" : "[ E ]") + "  ANSWER PHONE"
            : !active && t < 6
              ? touch
                ? "LEFT MOVE   /   RIGHT LOOK"
                : "WASD  MOVE    DRAG  LOOK    M  SOUND"
              : "Answer the phone at D7";
  if (msg !== previousMessage) {
    previousMessage = msg;
    $("footer").innerHTML = msg ? "<span>" + msg + "</span>" : "";
  }
  $("time").textContent = new Date(1800235625000 + t * 1000)
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");
  $("#meter").innerText =
    ctx?.state === "running"
      ? "L " +
        "▮".repeat(4 + Math.floor(Math.random() * 4)) +
        "\nR " +
        "▮".repeat(4 + Math.floor(Math.random() * 4))
      : "MUTED";
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(post, flat);
}
renderer.setAnimationLoop(render);
window.OWA?.ready();
