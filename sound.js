import { extensionTone } from "./callback-audio.js";
import { REMIX } from "./remix.config.js";
import assets from "./assets.js";
import { Vector3 } from "three";
export function mix(
  ctx,
  camera,
  ambience = ctx.createGain(),
  output = ctx.destination,
) {
  // Build the short RF burst before approach so it never waits for an MP3.
  const clips = new Map();
  const extension = ctx.createBuffer(
    1,
    Math.ceil(0.8 * ctx.sampleRate),
    ctx.sampleRate,
  );
  extensionTone(extension.getChannelData(0), ctx.sampleRate);
  clips.set("extension", extension);
  const burst = ctx.createBuffer(
    1,
    Math.round(ctx.sampleRate * 0.22),
    ctx.sampleRate,
  );
  const samples = burst.getChannelData(0);
  let previous = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate;
    const noise = Math.random() * 2 - 1;
    const env = Math.min(1, t * 900, (0.22 - t) * 180);
    const tracking =
      0.16 +
      0.49 * Math.exp(-t * 39) +
      0.24 * Math.exp(-Math.abs(t - 0.17) * 95);
    samples[i] =
      env *
      (tracking * (noise + previous * 0.38) +
        0.055 * Math.sin(2 * Math.PI * (2480 * t - 1900 * t * t)));
    previous = noise;
  }
  clips.set("static", burst);
  // Filtered impacts. The trailing scuff is longer than the heel strike.
  for (const id of ["foot", "latch"]) {
    const step = id === "foot";
    const buffer = ctx.createBuffer(
      1,
      Math.floor(ctx.sampleRate * 0.42),
      ctx.sampleRate,
    );
    const channel = buffer.getChannelData(0);
    let low = 0;
    for (let i = 0; i < channel.length; i++) {
      const t = i / ctx.sampleRate,
        hiss = Math.random() * 2 - 1;
      low += (hiss - low) * (step ? 0.055 : 0.32);
      const hit = Math.exp(-t * (step ? 26 : 74));
      const tail = Math.max(0, t - (step ? 0.092 : 0.046));
      const scuff =
        Math.min(1, tail * 240) * Math.exp(-tail * (step ? 19 : 64));
      channel[i] =
        0.48 *
          hit *
          Math.sin(6.283 * t * (step ? 92 + 52 * Math.exp(-t * 40) : 477)) +
        low * (hit + 0.56 * scuff) +
        hiss * scuff * (step ? 0.059 : 0.24);
    }
    clips.set(id, buffer);
  }
  for (const id of [
    "sob",
    "shriek",
    "room",
    "line",
    "lift",
    "slam",
    "impact",
    "breath",
    "snap",
    "crawl",
  ]) {
    const key = "private/" + id + ".mp3";
    const data = assets[key];
    if (data) {
      delete assets[key];
      const raw =
        data.byteOffset === 0 && data.byteLength === data.buffer.byteLength
          ? data.buffer
          : data.buffer.slice(
              data.byteOffset,
              data.byteOffset + data.byteLength,
            );
      ctx
        .decodeAudioData(raw)
        .then((buffer) => {
          clips.set(id, buffer);
          if (id === "line") {
            const back = ctx.createBuffer(
              buffer.numberOfChannels,
              buffer.length,
              buffer.sampleRate,
            );
            for (let c = 0; c < buffer.numberOfChannels; c++) {
              const out = back.getChannelData(c);
              out.set(buffer.getChannelData(c));
              out.reverse();
            }
            clips.set("line-back", back);
          }
          if (id === "room") play(id, null, 2);
        })
        .catch(() => console.warn("Unable to decode", id));
    }
  }
  const master = ctx.createDynamicsCompressor();
  master.connect(output);
  ambience.connect(master);
  const delta = new Vector3(),
    right = new Vector3();
  function play(id, position, level = 1, options = {}) {
    if (options.reverse) id += "-back";
    const buffer = clips.get(id);
    if (
      !buffer ||
      ctx.state === "closed" ||
      (ctx.state !== "running" && id !== "room")
    )
      return;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner();
    source.buffer = buffer;
    source.playbackRate.value = options.rate ?? 1;
    source.loop = id === "room";
    const fullLevel = level;
    if (position) {
      delta
        .set(position.x, position.y ?? 0.45, position.z)
        .sub(camera.position);
      level /= Math.max(1, delta.length() * 0.28);
      pan.pan.value = delta
        .normalize()
        .dot(right.set(1, 0, 0).applyQuaternion(camera.quaternion));
    } else if (id === "line") pan.pan.value = -0.63;
    else if (id === "breath")
      pan.pan.value = Math.random() < 0.5 ? -0.86 : 0.86;
    if (options.pan !== undefined) pan.pan.value = options.pan;
    gain.gain.value = level;
    pan.connect(gain).connect(id === "room" ? ambience : master);
    // Keep the attack separate from the continuously tracked distance gain.
    const attack = options.fadeIn ?? (options.offset ? 0.06 : 0);
    if (attack) {
      const envelope = ctx.createGain();
      source.connect(envelope).connect(pan);
      envelope.gain.setValueAtTime(0, ctx.currentTime);
      envelope.gain.linearRampToValueAtTime(1, ctx.currentTime + attack);
    } else source.connect(pan);
    source.start(0, options.offset ?? 0);
    return {
      stop() {
        source.stop();
      },
      track(point) {
        delta.subVectors(point, camera.position);
        gain.gain.setTargetAtTime(
          fullLevel / Math.max(1, delta.length() * 0.28),
          ctx.currentTime,
          0.04,
        );
        pan.pan.setTargetAtTime(
          delta
            .normalize()
            .dot(right.set(1, 0, 0).applyQuaternion(camera.quaternion)),
          ctx.currentTime,
          0.03,
        );
      },
    };
  }
  return play;
}
export function tension(ctx, output = ctx.destination) {
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(output);
  for (const hz of REMIX.sound.dreadTones) {
    const osc = ctx.createOscillator();
    osc.frequency.value = hz;
    osc.connect(out);
    osc.start();
  }
  let on = false;
  return (visible, pressure = 0) => {
    if (pressure) {
      on = true;
      out.gain.setTargetAtTime(
        REMIX.sound.dread * (1 + pressure * 1.9),
        ctx.currentTime,
        0.05,
      );
      return;
    }
    if (on === visible) return;
    on = visible;
    out.gain.setTargetAtTime(
      on ? REMIX.sound.dread : 0,
      ctx.currentTime,
      on ? 0.035 : 0.009,
    );
  };
}
