// The 4.2 s recording plays through, followed by a quieter broken reprise.
// Distance changes the stereo image, never the length of the performance.
export const repriseAt = 4.78;
export const cryEnds = 7.08;
export const screamAt = 8.05;
export function performanceAt(age) {
  const ease = (a, b) => {
    const u = Math.min(1, Math.max(0, (age - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  const after = age - screamAt;
  const breath = Math.sin(age * 3.3 + 0.7 * Math.sin(age * 4.1));
  const tremor =
    (0.016 * breath + 0.009 * Math.sin(age * 19) * breath ** 4) *
    (1 - ease(cryEnds - 0.32, cryEnds));
  return {
    tremor,
    recoil: ease(screamAt, screamAt + 0.25),
    lag: ease(screamAt + 0.085, screamAt + 0.45),
    after,
  };
}
