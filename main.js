import { records } from "./records.js";
import { mannequin } from "./motion.js";
import { seated } from "./seated.js";
import { monitorFlash } from "./discharge.js";
import { pickup, release } from "./pickup.js";
import { mix, tension } from "./sound.js";
import { encounters, failures, crossingDuration } from "./fear.js";
import { lighting } from "./lighting.js";
import { bodycam } from "./post.js";
import { open } from "./floor.js";
import { sightings } from "./sightings.js";
import { createCrawler } from "./crawler.js";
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
const maps = lighting(scene);
const { fixtures, handset, cutPower, swivel, folder } = office(
  scene,
  maps,
  time,
  flash,
);
let emit,
  whine,
  callStart,
  breathAt = 6 + Math.random() * 12;
const play = (...args) => emit?.(...args);
const answer = pickup(scene, handset, play),
  encounter = encounters(play),
  failure = failures(fixtures, play);
const viewport = { value: new T.Vector2() };
const { strike, reflection } = storm(
  scene,
  time,
  flash,
  maps.floor,
  viewport,
  play,
);
let updateMonitor = monitorFlash(scene, play);
const moon = new T.SpotLight(0xc9e2f5, 16, 7, 0.99, 0.82, 1.65);
moon.position.set(-0.23, 2.8, 0.75);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
moon.shadow.bias = -0.0003;
moon.shadow.normalBias = 0.006;
moon.shadow.autoUpdate = false;
moon.shadow.needsUpdate = true;
scene.add(moon, new T.HemisphereLight(0xb5d6ff, 0x64545a, 0.04));
const torch = new T.SpotLight(0xffefdb, 2.03, 7, 0.62, 1);
scene.add(torch, torch.target);
const phone = new T.PointLight(0xff6a27, 0, 0.68);
phone.position.set(-0.6, 1.08, 0.31);
scene.add(phone);
const chairScare = seated(scene, play, mannequin);
const route = records(play, folder);
let spunAt;
const animateCrawler = createCrawler(scene);
const glimpse = sightings(open);
const signal = { value: 1 };
const post = bodycam(renderer, time, signal);
onresize = () => {
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setSize(innerWidth, innerHeight);
  viewport.value.set(canvas.width, canvas.height);
  reflection.samples = Math.min(4, renderer.capabilities.maxSamples);
  reflection.setSize(canvas.width, canvas.height);
  post.resize(canvas.width, canvas.height);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = Math.max(75, Math.min(90, 120 / camera.aspect));
  camera.updateProjectionMatrix();
};
onresize();
const $ = (s) => document.querySelector(s),
  keys = new Set();
let yaw = -0.251,
  pitch = 0.106,
  look = -0.251,
  up = 0.106,
  x = -0.68,
  z = 2.96,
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
  emit = mix(ctx, camera);
  whine = tension(ctx);
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const samples = buf.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  for (const [freq, level] of [
    [450, 0.086],
    [3100, 0.017],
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
  return (
    Math.hypot(x + 0.59, z - 0.15) < 1.56 &&
    z > 0.61 &&
    x < 0.38 &&
    Math.cos(yaw) > 0.45
  );
}
function use() {
  if (stage === 3) {
    route(camera, time.value, touchInput.matches, true);
    return;
  }
  if (stage === 0 && near()) {
    stage = 1;
    $("#use").hidden = true;
    callStart = { x, z, yaw, pitch };
    keys.clear();
    vx = vz = 0;
    drag = stick = null;
    since = time.value;
  }
}
let freeLook = null;
onkeydown = (e) => {
  if (e.code === "Escape") freeLook = null;
  keys.add(e.code);
  active = true;
  if (e.repeat) return;
  if (e.code === "KeyM") sound();
  if (e.code === "KeyN") toggleNight();
  if (e.code === "KeyE" || e.code === "Space") use();
};
function toggleNight() {
  post.night.value = 1 - post.night.value;
  $("#mode").textContent = post.night.value ? "NV ON" : "";
}
onkeyup = (e) => keys.delete(e.code);
onblur = () => {
  keys.clear();
  freeLook = drag = stick = null;
};
$("#use").onclick = use;
$("#nv").onclick = toggleNight;
document.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement !== canvas) return;
  look -= e.movementX * 0.002;
  up -= e.movementY * 0.002;
});
document.addEventListener("pointerlockchange", () => {
  freeLook = drag = null;
  keys.clear();
});
canvas.onpointerdown = (e) => {
  if (e.pointerType === "mouse") {
    active = true;
    if (!document.pointerLockElement) {
      // Unfocused previews and embedded browsers can refuse pointer lock.
      // Continue tracking the cursor until Escape, blur, or a successful lock.
      freeLook = { x: e.clientX, y: e.clientY };
      canvas.requestPointerLock?.()?.catch(() => {});
    }
    return;
  }
  active = true;
  canvas.setPointerCapture(e.pointerId);
  if (e.pointerType === "touch" && e.clientX < innerWidth * 0.38)
    stick = { id: e.pointerId, x: e.clientX, y: e.clientY, u: 0, v: 0 };
  else drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
};
canvas.onpointermove = (e) => {
  if (document.pointerLockElement === canvas) return;
  if (freeLook && e.pointerType === "mouse") {
    look -= (e.clientX - freeLook.x) * 0.002;
    up -= (e.clientY - freeLook.y) * 0.002;
    freeLook.x = e.clientX;
    freeLook.y = e.clientY;
  }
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
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    (e) => {
      if (stick?.id === e.pointerId) stick = null;
      if (drag?.id === e.pointerId) drag = null;
    };
let last = performance.now(),
  previousMessage,
  previousSecond,
  previousMeter;
const clockLabel = $("time"),
  meterLabel = $("#meter"),
  statusLabel = $("footer"),
  touchInput = matchMedia("(pointer:coarse)");
const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
function render(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) * 0.001));
  last = now;
  const t = (time.value += dt),
    age = t - since;
  if (!active) {
    up = 0.106 + 0.029 * Math.sin(t * 0.59);
    look = -0.251 + 0.021 * Math.sin(t * 0.53);
  }
  const locked = stage === 1 && age < release;
  if (locked) {
    const u = T.MathUtils.smoothstep(age, 0, 0.49);
    x = T.MathUtils.lerp(callStart.x, -0.55, u);
    z = T.MathUtils.lerp(callStart.z, 0.83, u);
    const kick = Math.max(0, age - 3.55);
    look = yaw =
      callStart.yaw +
      Math.atan2(
        Math.sin(0.12 - callStart.yaw),
        Math.cos(0.12 - callStart.yaw),
      ) *
        u;
    up = pitch =
      T.MathUtils.lerp(callStart.pitch, -0.46, u) +
      0.08 *
        (T.MathUtils.smoothstep(age, 0.74, 1.32) -
          T.MathUtils.smoothstep(age, 3.16, 3.55)) -
      0.057 * Math.sin(kick * 33) * Math.exp(-kick * 9);
  } else {
    look += axis("ArrowLeft", "ArrowRight") * dt * 1.96;
    up = T.MathUtils.clamp(
      up + axis("ArrowUp", "ArrowDown") * dt * 1.39,
      -1.4,
      1.45,
    );
  }
  const damp = (a, b, k = 9) => T.MathUtils.damp(a, b, k, dt);
  yaw = damp(yaw, look, 13);
  pitch = damp(pitch, up, 13);
  const f = axis("KeyW", "KeyS") + (stick?.v || 0),
    s = axis("KeyD", "KeyA") + (stick?.u || 0),
    speed = locked
      ? 0
      : (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 2.88 : 1.58) /
        Math.max(1, Math.hypot(f, s));
  vx = damp(vx, (s * Math.cos(yaw) - f * Math.sin(yaw)) * speed);
  vz = damp(vz, (-s * Math.sin(yaw) - f * Math.cos(yaw)) * speed);
  const oldX = x,
    oldZ = z;
  if (!locked && open(x + vx * dt, z)) x += vx * dt;
  if (!locked && open(x, z + vz * dt)) z += vz * dt;
  walk = damp(
    walk,
    !locked ? Math.hypot(x - oldX, z - oldZ) / Math.max(dt, 0.001) : 0,
  );
  step += Math.min(2.13, walk) * dt * 5.3;
  camera.position.set(
    x + 0.017 * Math.sin(t * 0.73) + walk * 0.016 * Math.sin(step),
    1.22 + 0.012 * Math.sin(t * 1.8) + walk * 0.018 * Math.sin(step * 2),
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
  if (updateMonitor?.(t, camera, x, z, oldX, oldZ, stage === 0)) {
    updateMonitor = null;
  }
  // Leave the passage clear for a beat before the breaker trips.
  if (stage === 2 && age >= crossingDuration + 0.32) {
    stage = 3;
    since = t;
    cutPower();
    play("snap", null, 0.71);
  }
  const dark = stage === 3;
  const exploring = stage === 0 || dark;
  const outageAge = t - since;
  // Stop pending temporary outages from restoring power after the trip.
  if (!dark) failure(t, stage === 0);
  if (stage === 0 || (dark && outageAge > 5)) {
    strike(t);

    if (t > breathAt) {
      play("breath", null, 0.62);
      breathAt = t + 14 + Math.random() * 24;
    }
  } else strike(t, false);
  answer(stage === 1 ? age : -1, camera.position);

  moon.intensity = (dark ? 1.35 : 10.8) + flash.value * 36;
  torch.intensity = dark ? (post.night.value ? 1.48 : 0) : 2.03;
  // Retain residual storm light and allow the sensor to recover in darkness.
  signal.value =
    dark && !post.night.value
      ? Math.min(
          1,
          0.22 +
            0.23 * T.MathUtils.smoothstep(outageAge, 0.15, 2.6) +
            flash.value,
        )
      : 1;
  if (dark) {
    signal.value *= chairScare(camera, outageAge, x, z, oldX, oldZ);
    if (
      spunAt === undefined &&
      outageAge > 5 &&
      z > 1.28 &&
      Math.hypot(x - 6.24, z - 0.92) < 3.2 &&
      (x !== oldX || z !== oldZ)
    ) {
      spunAt = t;
      play("lift", swivel.position, 0.33);
    }
    if (spunAt !== undefined) {
      const a = t - spunAt;
      swivel.rotation.y = 1.15 * (1 - Math.exp(-5 * a) * Math.cos(7 * a));
    }
  }
  const call = stage === 0 && t % 3.7 < 1.21;
  phone.intensity = call ? 0.048 + 0.019 * Math.sin(t * 30) : 0;
  if (ring) ring.gain.setTargetAtTime(call ? 0.017 : 0, ctx.currentTime, 0.04);
  if (
    stage === 1 &&
    age > release &&
    Math.cos(yaw) < -0.88 &&
    pitch < 0.22 &&
    pitch > -0.82
  ) {
    stage = 2;
    since = t;
  }
  const elapsed = t - since;
  const passing = glimpse(
    camera,
    dt,
    Math.hypot(x - oldX, z - oldZ),
    exploring,
  );
  const { pass, inSight } = encounter(camera, t, stage, elapsed, passing);
  whine?.(inSight);
  animateCrawler(pass);
  const touch = touchInput.matches;
  if (dark) $("#use").hidden = false;
  let msg = dark
    ? !post.night.value && outageAge > 0.65 && outageAge < 8
      ? touch
        ? "Tap NV for night vision"
        : "[ N ]  NIGHT VISION"
      : route(camera, t, touch)
    : stage === 2
      ? ""
      : stage === 1
        ? age < 1.1
          ? ""
          : age < 3.25
            ? "“I can hear you.”"
            : age < release + 3
              ? ""
              : "“Behind you. By the floor.”"
        : near()
          ? (touch ? "USE" : "[ E ]") + "  ANSWER PHONE"
          : !active && t < 4
            ? touch
              ? "LEFT MOVE   /   RIGHT LOOK"
              : "WASD MOVE   SHIFT RUN   N NIGHT VISION   M SOUND   CLICK TO LOOK"
            : t < 9 || (active && t < 14)
              ? "Answer the phone at D7"
              : "";
  if (msg !== previousMessage) {
    previousMessage = msg;
    statusLabel.innerHTML = msg ? "<span>" + msg + "</span>" : "";
  }
  const second = Math.floor(t);
  if (second !== previousSecond) {
    previousSecond = second;
    clockLabel.textContent = new Date(1800235625000 + second * 1000)
      .toISOString()
      .slice(0, 19)
      .replace("T", " ");
  }
  const meter =
    ctx?.state === "running"
      ? "L " +
        "▮".repeat(4 + Math.floor(Math.random() * 4)) +
        "\nR " +
        "▮".repeat(4 + Math.floor(Math.random() * 4))
      : "MUTED  [M]";
  if (meter !== previousMeter) {
    previousMeter = meter;
    meterLabel.innerText = meter;
  }
  post.draw(scene, camera, dt);
  if (!firstFrame) {
    firstFrame = true;
    document.querySelector("#startup").remove();
    window.OWA?.ready();
  }
}
let firstFrame = false;
renderer.setAnimationLoop(render);
