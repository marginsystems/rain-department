// Timing follows the actual phrases in the recording, independent of distance.
export const firstCry = { rate: 0.93 };
export const repriseAt = 5.43;
export const secondCry = { offset: 1.08, rate: 0.85 };
export const cryEnds = 9.13;
export const inhaleAt = 9.86;
export const screamAt = 12.4;
export const scream = { rate: 0.92, fadeIn: 0.37 };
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
    dropLeft: ease(4.48, 7.94),
    dropRight: ease(6.96, 9.68),
    bow: ease(2.6, 9.4),
    recoil: ease(screamAt, screamAt + 0.36),
    lag: ease(screamAt + 0.085, screamAt + 0.54),
    after,
  };
}
