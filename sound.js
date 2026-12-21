import assets from "./assets.js";
import { Vector3 } from "three";
export function mix(ctx, camera) {
  const clips = new Map();
  for (const id of [
    "room",
    "line",
    "lift",
    "slam",
    "impact",
    "breath",
    "snap",
    "crawl",
  ]) {
    const data = assets["private/" + id + ".mp3"];
    if (data)
      ctx
        .decodeAudioData(data.buffer.slice(0))
        .then((buffer) => {
          clips.set(id, buffer);
          if (id === "room") play(id, null, 2);
        })
        .catch(() => console.warn("Unable to decode", id));
  }
  const master = ctx.createDynamicsCompressor();
  master.connect(ctx.destination);
  function play(id, position, level = 1) {
    const buffer = clips.get(id);
    if (
      !buffer ||
      ctx.state === "closed" ||
      (ctx.state === "suspended" && id !== "room")
    )
      return;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner();
    source.buffer = buffer;
    source.loop = id === "room";
    if (position) {
      const delta = new Vector3(position.x, position.y ?? 0.45, position.z).sub(
        camera.position,
      );
      level /= Math.max(1, delta.length() * 0.28);
      pan.pan.value = delta
        .normalize()
        .dot(new Vector3(1, 0, 0).applyQuaternion(camera.quaternion));
    } else if (id === "line") pan.pan.value = -0.63;
    else if (id === "breath")
      pan.pan.value = Math.random() < 0.5 ? -0.86 : 0.86;
    gain.gain.value = level;
    source.connect(pan).connect(gain).connect(master);
    source.start();
  }
  return play;
}
export function tension(ctx) {
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(ctx.destination);
  for (const hz of [1413, 1425, 2117]) {
    const osc = ctx.createOscillator();
    osc.frequency.value = hz;
    osc.connect(out);
    osc.start();
  }
  let on = false;
  return (visible) => {
    if (on === visible) return;
    on = visible;
    out.gain.setTargetAtTime(
      on ? 0.009 : 0,
      ctx.currentTime,
      on ? 0.035 : 0.009,
    );
  };
}
