import { extensionCard, endingSignal, endDuration } from "./extension.js";
import { levelMeter } from "./callback-audio.js";
import { REMIX } from "./remix.config.js";
import { tape, follower } from "./dead-air.js";
import { hunt } from "./hunt.js";
import { witness } from "./witness.js";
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
import { wayTo } from "./guide.js";
import { line } from "./line.js";
const touchInput = matchMedia("(pointer:coarse)");
const renderer = new T.WebGLRenderer({
  depth: false,
  stencil: false,
  powerPreference: "high-performance",
});
const canvas = renderer.domElement;
document.body.append(canvas);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(68, 1, 0.035, 38);
scene.fog = new T.FogExp2(
  REMIX.office.fogColor,
  REMIX.office.fogDensity,
);
const time = { value: 0 },
  flash = { value: 0 };
const maps = lighting(scene);
const { fixtures, handset, cutPower, restorePower, swivel, folder } = office(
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
const answer = pickup(scene, handset, play);
let encounter = encounters(play),
  failure = failures(fixtures, play);
const viewport = { value: new T.Vector2() };
const { strike, reflection, steps, beam, power } = storm(
  scene,
  time,
  flash,
  maps.floor,
  viewport,
  play,
);
const updateMonitor = monitorFlash(scene, play);
let monitorDone = false;
const moon = new T.SpotLight(REMIX.storm.cloudLight, 16, 7, 0.99, 0.82, 1.65);
moon.position.set(-0.23, 2.8, 0.75);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
moon.shadow.bias = -0.0003;
moon.shadow.normalBias = 0.006;
moon.shadow.autoUpdate = false;
moon.shadow.needsUpdate = true;
moon.matrixAutoUpdate = false;
moon.updateMatrix();
const hemi = new T.HemisphereLight(0xb5d6ff, 0x64545a, 0.04);
hemi.matrixAutoUpdate = false;
hemi.updateMatrix();
scene.add(moon, hemi);
const torch = new T.SpotLight(
  REMIX.player.torchColor,
  REMIX.player.torchStrength,
  7,
  0.62,
  1,
);
scene.add(torch, torch.target);
const phone = new T.PointLight(REMIX.phone.lightColor, 0, 0.68);
phone.position.set(-0.6, 1.08, 0.31);
phone.matrixAutoUpdate = false;
phone.updateMatrix();
scene.add(phone);
const chairScare = seated(scene, play, mannequin);
const filed = { position: folder.position.clone(), turn: folder.rotation.y };
const woman = witness(scene, play);
const recording = tape(scene,time,play,extensionCard(document.createElement("canvas")));
const subject = new T.Vector3();
let tail = follower(play), dropYaw, dropPitch, landing, hissPlayed=false, room;
let hushUntil=0, roomLevel=1;
let hunter = hunt(play), dead = false, escaped = false, chasing = false;
function fileChanged(step, t) {
  if (step === 1) woman.start(t, camera);
  else {
    chairScare.reset();
    hunter.arm(t, REMIX.power.endAfterReading);
  }
}
let route = records(play, folder, fileChanged);
// Where one stands to answer the phone at D7, and the phone.
const toPhone = wayTo([-0.55, 0.83], [-0.59, 0.15]);
const facing = new T.Vector3();
let spunAt;
const animateCrawler = createCrawler(scene);
let glimpse = sightings(open);
const signal = { value: 1 };
let firstFrame = false,
  contextLost = false,
  disposed = false,
  last = performance.now();
const post = bodycam(renderer, time, signal);
onresize = () => {
  if (contextLost || disposed) return;
  // Phones and tablets draw fewer pixels to keep within their memory. Computers draw them all.
  renderer.setPixelRatio(
    touchInput.matches ? Math.min(devicePixelRatio, 1.5) : devicePixelRatio,
  );
  renderer.setSize(innerWidth, innerHeight, false);
  reflection.samples = post.samples;
  // If HDR MSAA is unavailable use a 2x2 resolve on both views.
  const scale = !post.samples && 2 * Math.max(canvas.width,canvas.height) <= renderer.capabilities.maxTextureSize ? 2 : 1;
  reflection.setSize(canvas.width * scale, canvas.height * scale);
  post.resize(canvas.width * scale, canvas.height * scale);
  viewport.value.set(reflection.width, reflection.height);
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
  ringing = false,
  meterBus,
  drag,
  stick,
  playing = false,
  startedAt,
  outage = 0,
  nightUsed = false,
  endedAt,
  cardAt = 0,
  soundOn = true;
try {
  soundOn = localStorage.getItem("rain-department.sound") !== "off";
} catch {} // no storage in the arcade's frame
const silent = new URLSearchParams(location.search).has("muted");
if (silent) soundOn = false;
function sound(on) {
  if (silent) return;
  soundOn = on;
  try {
    localStorage.setItem("rain-department.sound", on ? "on" : "off");
  } catch {}
  if (!on) {
    ctx?.suspend().catch(() => {});
    return;
  }
  if (!ctx) listen();
  if (startedAt !== undefined) ctx?.resume().catch(() => {});
}
function wakeAudio() {
  if (
    soundOn &&
    startedAt !== undefined &&
    ctx &&
    ctx.state !== "running" &&
    ctx.state !== "closed"
  )
    ctx.resume().catch(() => {});
}
/** Builds the sound, silent. That can take half a second, so it happens while loading. */
function listen() {
  if (!window.AudioContext) return; // plays silent
  ctx = new AudioContext();
  ctx.suspend().catch(() => {});
  room=ctx.createGain();
  meterBus=levelMeter(ctx);
  meterBus.node.connect(ctx.destination);
  emit = mix(ctx, camera, room,meterBus.node);
  whine = tension(ctx,meterBus.node);
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const samples = buf.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  for (const [freq, level] of [
    [450, REMIX.sound.rainLow],
    [3100, REMIX.sound.rainHigh],
  ]) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    src.buffer = buf;
    src.loop = true;
    filter.frequency.value = freq;
    gain.gain.value = level;
    src.connect(filter).connect(gain).connect(room);
    src.start();
  }
  ring = ctx.createGain();
  ring.gain.value = 0;
  ringing = false;
  ring.connect(meterBus.node);
  for (const freq of REMIX.phone.ringTones) {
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
  if (!playing) return;
  if (stage === 3) {
    if (route.readAt === undefined) route(camera, time.value, touchInput.matches, true);
    else if (escaped && !dead && !chasing && near()) {
      stage = 4;
      vx=vz=0;
      outage = time.value - since;
      since = endedAt = time.value;
      play("static", null, 0.7);
      play("slam", null, 0.5);
    }
    return;
  }
  if (stage === 0 && near()) {
    stage = 1;
    callStart = { x, z, yaw, pitch };
    keys.clear();
    vx = vz = 0;
    drag = null;
    holdStick(null);
    since = time.value;
  }
}
/** The start of a shift, the first one or another. Puts everything back in its place. */
function begin() {
  // The ending needs a moment on screen, so a press meant for the game does not skip it.
  if (playing || (startedAt !== undefined && performance.now() - cardAt < 700))
    return;
  const t = time.value;
  if (startedAt !== undefined) {
    // Behind the black of the ending, so nobody sees the camera move.
    yaw = -0.251;
    pitch = 0.106;
    x = -0.68;
    z = 2.96;
    vx = vz = walk = 0;
    restorePower();
    swivel.rotation.y = 0;
    spunAt = undefined;
    folder.visible = true;
    folder.position.copy(filed.position);
    folder.rotation.y = filed.turn;
    chairScare.reset();
    updateMonitor.reset();
    monitorDone = false;
    encounter = encounters(play);
    glimpse = sightings(open);
    woman.reset();
    recording.reset();
    steps.reset();
    hushUntil=0;
    tail=follower(play);
    hunter = hunt(play);
    dead = escaped = chasing = false;
    route = records(play, folder, fileChanged);
    post.night.value = 0;
  }
  failure = failures(fixtures, play, t);
  look = -0.251;
  up = 0.106;
  stage = 0;
  since = startedAt = t;
  breathAt = t + 6 + Math.random() * 12;
  nightUsed = false;
  playing = true;
  keys.clear();
  if (soundOn) sound(true);
  show(null);
  canvas.tabIndex = -1;
  canvas.focus({ preventScroll: true });
  if (!touchInput.matches) lockMouse();
}
/** Shows the start or the ending, or neither. */
function show(card) {
  for (const id of ["title", "ending"]) {
    $("#" + id).classList.toggle("hidden", id !== card);
    $("#" + id).inert = id !== card;
  }
  for (const id of ["stick", "pad"])
    $("#" + id).classList.toggle("away", card !== null);
  cardAt = performance.now();
  // Screen readers read the ending out. Enter works without a focused button.
  if (card === "ending") $("#ending").focus({ preventScroll: true });
}
function lockMouse() {
  // Unfocused previews and embedded browsers can refuse pointer lock.
  canvas.requestPointerLock?.()?.catch(() => {});
}
const stickEl = $("#stick"),
  stickKnob = $("#stick i"),
  useButton = $("#use"),
  nvButton = $("#nv");
function holdStick(next) {
  stick = next;
  stickEl.classList.toggle("held", !!next);
  stickKnob.style.transform = "";
}
$("#start").onclick = $("#again").onclick = begin;
$("#maker").onclick = (e) => {
  // The arcade's frame may not open tabs, so the page around it does.
  if (!window.OWA?.open) return;
  e.preventDefault();
  window.OWA.open(e.currentTarget.href);
};
// Enter opens the link. Anywhere else on this screen it starts the shift.
$("#maker").onkeydown = (e) => {
  if (e.code === "Enter") e.stopPropagation();
};
let freeLook = null;
onkeydown = (e) => {
  wakeAudio();
  if (e.code === "Escape") freeLook = null;
  if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
  if (e.code === "KeyM" && !e.repeat) sound(!soundOn);
  if (!playing) {
    // Any key of the game starts the shift. At the end only a deliberate one does.
    const start =
      startedAt === undefined
        ? /^(Enter|Space|Key[WASDE]|Arrow)/
        : /^(Enter|Space)$/;
    if (e.repeat || !start.test(e.code)) return;
    e.preventDefault();
    begin();
    if (/^(Key[WASD]|Arrow)/.test(e.code)) keys.add(e.code);
    return;
  }
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === "KeyN") toggleNight();
  if (e.code === "KeyE" || e.code === "Space") use();
};
function toggleNight() {
  if (!playing) return;
  nightUsed = true;
  post.night.value = 1 - post.night.value;
}
onkeyup = (e) => keys.delete(e.code);
onblur = () => {
  keys.clear();
  freeLook = drag = null;
  holdStick(null);
};
function stopLoop() {
  renderer.setAnimationLoop(null);
}
function startLoop() {
  if (contextLost || disposed) return;
  if (document.hidden && firstFrame) return;
  last = performance.now();
  renderer.setAnimationLoop(render);
}
document.addEventListener("visibilitychange", () => {
  if (disposed) return;
  if (document.hidden) {
    if (firstFrame) stopLoop();
    keys.clear();
    freeLook = drag = null;
    holdStick(null);
    ctx?.suspend().catch(() => {});
  } else {
    startLoop();
    if (soundOn && startedAt !== undefined) ctx?.resume().catch(() => {});
  }
});
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  contextLost = true;
  stopLoop();
  ctx?.suspend().catch(() => {});
});
canvas.addEventListener("webglcontextrestored", () => {
  if (disposed) return;
  contextLost = false;
  moon.shadow.needsUpdate = true;
  onresize();
  startLoop();
  if (!document.hidden && soundOn && startedAt !== undefined)
    ctx?.resume().catch(() => {});
});
window.addEventListener("pagehide", (e) => {
  if (firstFrame) stopLoop();
  if (e.persisted) {
    ctx?.suspend().catch(() => {});
    return;
  }
  disposed = true;
  stopLoop();
  if (ctx && ctx.state !== "closed") ctx.close().catch(() => {});
  reflection.dispose();
  post.dispose();
  recording.target.dispose();
  moon.shadow.map?.dispose();
  renderer.dispose();
});
window.addEventListener("pageshow", (e) => {
  if (!e.persisted || disposed) return;
  if (!document.hidden && !contextLost) {
    startLoop();
    if (soundOn && startedAt !== undefined) ctx?.resume().catch(() => {});
  }
});
useButton.onclick = () => {
  wakeAudio();
  use();
};
nvButton.onclick = () => {
  wakeAudio();
  toggleNight();
};
$("#sound").onclick = () => sound(!soundOn);
document.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement !== canvas) return;
  look -= e.movementX * 0.002;
  up -= e.movementY * 0.002;
});
document.addEventListener("pointerlockchange", () => {
  freeLook = drag = null;
  if (!document.pointerLockElement) keys.clear();
});
canvas.onpointerdown = (e) => {
  wakeAudio();
  if (!playing) return;
  if (e.pointerType === "mouse") {
    if (!document.pointerLockElement) {
      // Track the cursor until Escape, blur, or a successful lock.
      freeLook = { x: e.clientX, y: e.clientY };
      lockMouse();
    }
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  if (e.pointerType === "touch" && e.clientX < innerWidth * 0.38) {
    if (!stick)
      holdStick({ id: e.pointerId, x: e.clientX, y: e.clientY, u: 0, v: 0 });
  } else drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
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
    // A swipe over the free part of the screen turns about 130 degrees, on any phone.
    const swipe = 3.6 / Math.min(720, Math.max(360, innerWidth));
    look -= (e.clientX - drag.x) * swipe;
    up -= (e.clientY - drag.y) * swipe * 0.7;
    drag.x = e.clientX;
    drag.y = e.clientY;
  }
  if (stick?.id === e.pointerId) {
    stick.u = (e.clientX - stick.x) / 44;
    stick.v = (stick.y - e.clientY) / 44;
    const out = 30 / Math.max(1, Math.hypot(stick.u, stick.v));
    stickKnob.style.transform =
      `translate(${stick.u * out}px, ${-stick.v * out}px)`;
  }
};
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    (e) => {
      if (stick?.id === e.pointerId) holdStick(null);
      if (drag?.id === e.pointerId) drag = null;
    };
let previousSecond,
  previousMeter,
  useReady = false,
  nvReady = false,
  pressedSound;
const clockLabel = $("time"),
  soundLabel = $("#sound"),
  say = line($("#line")),
  mode = line($("#mode")),
  writeSound = line(soundLabel);
const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
function render(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) * 0.001));
  last = now;
  const t = (time.value += dt),
    age = t - since;
  if (startedAt === undefined) {
    up = 0.106 + 0.029 * Math.sin(t * 0.59);
    look = -0.251 + 0.021 * Math.sin(t * 0.53);
  }
  const calling = stage === 1 && age < release;
  const locked = dead || calling || !playing || stage === 4;
  if (calling) {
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
  } else if (!locked) {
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
      : (keys.has("ShiftLeft") ||
        keys.has("ShiftRight") ||
        Math.hypot(stick?.u || 0, stick?.v || 0) > 1.7
          ? REMIX.player.runSpeed
          : REMIX.player.walkSpeed) /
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
    REMIX.player.eyeHeight +
      0.012 * Math.sin(t * 1.8) + walk * 0.018 * Math.sin(step * 2),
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
  // During the cut to black the wearer follows the sound back to the CRT.
  if(stage===4 && t-endedAt>.27) camera.lookAt(-.1,1.035,.023);
  torch.position.copy(camera.position);
  torch.target.position
    .set(0, -0.14, -1)
    .applyQuaternion(camera.quaternion)
    .add(camera.position);
  if (
    !monitorDone &&
    updateMonitor(t, camera, x, z, oldX, oldZ, playing && stage === 0)
  )
    monitorDone = startedAt !== undefined;
  // Leave the passage clear for a beat before the breaker trips.
  if (stage === 2 && age >= crossingDuration + 0.32) {
    stage = 3;
    since = t;
    cutPower();
    play("snap", null, 0.71);
  }
  const returned = route.readAt !== undefined;
  const crying = woman.update(t, camera);
  if (stage === 4 && playing && t - endedAt > endDuration) finish(t);
  const dark = stage >= 3;
  const exploring = playing && !crying && !returned && (stage === 0 || stage === 3);
  const outageAge = t - since + (stage === 4 ? outage : 0);
  // Stop pending temporary outages from restoring power after the trip.
  if (!dark) failure(t, playing && stage === 0);
  if (stage === 0 || (stage===3 && outageAge > 5 && !crying)) {
    strike(t);

    if (playing && t > breathAt && !crying && !returned) {
      play("breath", null, 0.62);
      breathAt = t + 14 + Math.random() * 24;
    }
  } else strike(t, false);
  answer(stage === 1 ? age : -1, camera.position);

  moon.intensity = (dark ? 1.35 : 10.8) + flash.value * 36;
  torch.intensity = dark
    ? post.night.value
      ? REMIX.player.torchStrengthNight
      : 0
    : REMIX.player.torchStrength;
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
    if (!returned && !crying) signal.value *= chairScare(camera, outageAge, x, z, oldX, oldZ);
    if (stage === 4) signal.value *= endingSignal(t-endedAt);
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
  const call = stage === 0 && t % REMIX.phone.ringEvery < REMIX.phone.ringSeconds;
  phone.intensity = call ? 0.048 + 0.019 * Math.sin(t * 30) : 0;
  if (ring && call !== ringing) {
    ringing = call;
    ring.gain.setTargetAtTime(
      call ? REMIX.sound.ring : 0,
      ctx.currentTime,
      0.04,
    );
  }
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
  const threat = returned && stage === 3 ? hunter.update(camera, t, dt) : {};
  const early = returned || crying ? {} : encounter(camera, t, stage, elapsed, passing);
  dead = !!threat.dead;
  chasing = !!threat.pass;
  if (threat.escaped) {
    escaped = true;
    hushUntil=t+1.4;
  }
  if(room) {
    const level = stage===4 && playing ? .018 : dead ? .012 : t<hushUntil ? .04 : crying ? .27 : chasing ? .4 : 1;
    if(roomLevel!==level){
      roomLevel=level;
      room.gain.setTargetAtTime(level,ctx.currentTime,level===1?.46:.035);
    }
  }
  tail(t, Math.hypot(x-oldX,z-oldZ), exploring && dark && outageAge>4 && !crying);
  if(woman.subject) recording.frame(camera,subject.copy(woman.subject).setY(1.04),1.84,true);
  else if(threat.pass) recording.frame(camera,subject.set(threat.pass.x,.45,threat.pass.z),1.46);
  if (dead || threat.respawn) {
    vx = vz = 0;
    if(dead){
      const age=threat.fall;
      if(age===0){
        dropYaw=yaw;
        dropPitch=pitch;
        hissPlayed=false;
        const contact = Math.atan2(x-threat.attacker.x,z-threat.attacker.z);
        landing=Math.atan2(Math.sin(contact-yaw),Math.cos(contact-yaw));
        play("latch",null,.66,{rate:.64});
      }
      // The camera lands on its side. Keep the attacker in world space.
      const down=T.MathUtils.smootherstep(age,0,.39);
      const recoil=Math.max(0,age-.39);
      const bounce=Math.sin(recoil*32)*Math.exp(-recoil*12);
      camera.position.y=T.MathUtils.lerp(REMIX.player.eyeHeight,.103,down)+.063*bounce;
      camera.rotation.set(T.MathUtils.lerp(dropPitch,.43,down)-.17*Math.sin(down*Math.PI),dropYaw+landing*down,1.37*down-.18*bounce,"YXZ");
      torch.position.copy(camera.position);
      torch.target.position.set(0,-.08,-1).applyQuaternion(camera.quaternion).add(camera.position);
      signal.value*=1-T.MathUtils.smoothstep(age,.72,.85);
      if(age>.85 && !hissPlayed) {
        hissPlayed=true;
        play("static",null,.44,{rate:.55});
      }
    } else {
      signal.value=0;
      hushUntil=t+.21;
      x = 2.86;
      z = 1.68;
      look = yaw = 0;
      up = pitch = -0.15;
    }
  }
  post.panic.value = dead ? Math.max(.14,1-threat.fall*2.5) : threat.pressure || 0;
  whine?.(!!early.inSight || chasing, post.panic.value);
  animateCrawler(threat.attacker || threat.pass || early.pass);
  const touch = touchInput.matches;
  camera.getWorldDirection(facing);
  let msg = "",
    kind,
    ready = false;
  if (playing && stage === 0) {
    ready = near();
    msg = ready
      ? (touch ? "USE" : "[ E ]") + "  " + REMIX.texts.answer
      : REMIX.texts.goPhone + "  /  " + toPhone(camera, facing, t);
    kind = ready ? msg : "phone";
  } else if (stage === 1) {
    if (age > 1.1 && age < 3.25) msg = REMIX.texts.voice;
    else if (age > release + 1.2)
      msg =
        age < release + 5.7
          ? REMIX.texts.warning
          : touch
            ? "Turn around  /  swipe with your right thumb"
            : "Turn around";
  } else if (stage === 3) {
    const next = route(camera, t, touch);
    if (dead) msg = threat.fall>.85 ? REMIX.texts.lost : "";
    else if (chasing) msg = threat.warn ? REMIX.texts.lookAway : "";
    else if (escaped) {
      ready = near();
      msg = ready ? (touch ? "USE" : "[ E ]") + "  " + REMIX.texts.disconnect
        : REMIX.texts.returnPhone + "  /  " + toPhone(camera, facing, t);
      kind = ready ? msg : "return";
    } else if (returned) {
      msg = t - route.readAt < REMIX.power.endAfterReading ? next : REMIX.texts.aisle;
    } else if (nightUsed || route.near || outageAge > 14) {
      msg = next;
      ready = route.near;
      kind = ready ? next : "file" + route.step;
    } else if (outageAge > 0.65)
      msg = touch ? "Tap NV for night vision" : "[ N ]  NIGHT VISION";
  }
  say(msg, kind);
  mode(
    post.night.value
      ? "NV ON"
      : playing &&
          !touch &&
          !calling &&
          !freeLook &&
          t - startedAt > 1.5 &&
          document.pointerLockElement !== canvas
        ? "CLICK TO LOOK AROUND"
        : "",
  );
  if (ready !== useReady) {
    useReady = ready;
    useButton.classList.toggle("ready", ready);
  }
  const needsNight = playing && stage === 3 && !nightUsed;
  if (needsNight !== nvReady) {
    nvReady = needsNight;
    nvButton.classList.toggle("ready", needsNight);
  }
  const second = Math.floor(t);
  if (second !== previousSecond) {
    previousSecond = second;
    clockLabel.textContent = new Date(1800235625000 + second * 1000)
      .toISOString()
      .slice(0, 19)
      .replace("T", " ");
  }
  const level = soundOn && ctx?.state==="running" ? meterBus.read(t) : 0;
  const meter = !soundOn
    ? "SOUND OFF" + (touch ? "" : "  [M]")
    : ctx?.state === "running"
      ? "SOUND ON  " + "▮".repeat(level) + "▯".repeat(7 - level)
      : "SOUND ON";
  if (meter !== previousMeter) {
    previousMeter = meter;
    writeSound(meter, soundOn);
    if (pressedSound !== soundOn) {
      pressedSound = soundOn;
      soundLabel.ariaPressed = soundOn;
    }
  }
  if (playing && !locked && !dead && !threat.respawn)
    steps.update(t, x, z, yaw, step, walk);
  power.value = dark ? 0 : 1;
  const aim = torch.target.position, eye = torch.position;
  beam.set(aim.x-eye.x, aim.y-eye.y, aim.z-eye.z, torch.intensity);
  const capture = recording.update(camera,t,escaped && stage===3 && !dead && !chasing,
    returned && stage===3 && !dead && !escaped ? t-route.readAt : undefined,
    stage===4 ? t-endedAt : undefined);
  post.draw(scene, camera, dt, capture);
  if (!firstFrame) {
    firstFrame = true;
    const startup = $("#startup");
    startup.classList.add("gone");
    setTimeout(() => startup.remove(), 600);
    show("title");
    window.OWA?.ready();
    if (document.hidden) stopLoop();
  }
}
/** The end of the shift: how long the recording ran, and the way back in. */
function finish(t) {
  playing = false;
  document.exitPointerLock?.();
  freeLook = drag = null;
  holdStick(null);
  const secs = Math.floor(endedAt - startedAt);
  $("#result").textContent =
    REMIX.texts.ending +
    ` The recording ran for ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}.`;
  show("ending");
}
scene.updateMatrixWorld(true);
scene.matrixAutoUpdate = false;
post.prepare(scene, camera);
if (soundOn) listen();
startLoop();
