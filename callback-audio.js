import { REMIX } from "./remix.config.js";

// The same PBX oscillator pair as the opening ring, heard through a failing
// speaker down the row. A second half-ring drops out at the relay click.
export function extensionTone(samples, rate) {
  const tones = REMIX.phone.ringTones;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const u = t < 0.48 ? t : t - 0.48;
    const length = t < 0.48 ? 0.34 : 0.29;
    const gate = Math.max(0, Math.min(1, u / 0.008, (length - u) / 0.031));
    let v = 0;
    for (const hz of tones) {
      const phase = 2 * Math.PI * hz * (t + 0.00034 * Math.sin(t * 22));
      v += Math.sin(phase) + 0.15 * Math.sin(phase * 2);
    }
    samples[i] = (gate * 0.06 * v) / tones.length;
  }
}

// Read the outgoing mix, never the microphone. Quantize and rate-limit DOM
// updates; attack is faster than decay so a short click still registers.
export function levelMeter(ctx) {
  const node = ctx.createAnalyser();
  node.fftSize = 1024;
  const data = new Float32Array(node.fftSize);
  let last = -Infinity,
    level = 0;
  return {
    node,
    read(t) {
      if (t - last < 0.065) return level;
      last = t;
      node.getFloatTimeDomainData(data);
      let peak = 0;
      for (const x of data) peak = Math.max(peak, Math.abs(x));
      const bars = Math.round(7 + 2 * Math.log10(Math.max(peak, 0.0001)));
      level = Math.min(7, Math.max(0, bars, level - 1));
      return level;
    },
  };
}
