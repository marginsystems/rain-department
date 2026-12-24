import { open } from "./floor.js";

// Walking distance from everywhere on the floor to one spot, around the desks.
const cell = 0.25,
  half = 31,
  side = half * 2 + 1;
const at = (i) => (i - half) * cell;
const near = (v) => Math.min(side - 1, Math.max(0, Math.round(v / cell) + half));

/** Whether a person can walk straight from one point to the other. */
function clear(x, z, toX, toZ) {
  const steps = Math.ceil(Math.hypot(toX - x, toZ - z) / 0.08);
  for (let i = 1; i <= steps; i++)
    if (!open(x + ((toX - x) * i) / steps, z + ((toZ - z) * i) / steps))
      return false;
  return true;
}

// The desks never move, so each spot is worked out once.
const known = new Map();
export function guide(goalX, goalZ) {
  const key = goalX + "," + goalZ;
  if (!known.has(key)) known.set(key, survey(goalX, goalZ));
  return known.get(key);
}
function survey(goalX, goalZ) {
  const far = new Float32Array(side * side).fill(Infinity);
  const goal = near(goalX) + near(goalZ) * side;
  far[goal] = 0;
  const queue = [goal];
  for (let n = 0; n < queue.length; n++) {
    const from = queue[n],
      i = from % side,
      j = (from - i) / side;
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        const a = i + di,
          b = j + dj,
          to = a + b * side,
          d = far[from] + cell * Math.hypot(di, dj);
        if (a < 0 || b < 0 || a >= side || b >= side || d >= far[to] - 1e-4)
          continue;
        if (!clear(at(i), at(j), at(a), at(b))) continue;
        far[to] = d;
        queue.push(to);
      }
  }
  let best, value;
  function join(x, z, reach, direct) {
    best = -1;
    value = Infinity;
    for (let j = near(z) - reach; j <= near(z) + reach; j++)
      for (let i = near(x) - reach; i <= near(x) + reach; i++) {
        const k = i + j * side;
        if (i < 0 || j < 0 || i >= side || j >= side) continue;
        const d = far[k] + Math.hypot(at(i) - x, at(j) - z);
        if (d < value && (!direct || clear(x, z, at(i), at(j)))) {
          value = d;
          best = k;
        }
      }
    return best >= 0;
  }
  /** How far it still is, and the farthest point of the way that is in a straight line. */
  return (x, z) => {
    // The slit between two desks is narrower than the grid. From there, head for its end.
    if (!join(x, z, 2, true) && !join(x, z, 5, false)) return null;
    let ahead = best;
    for (let n = 0; n < 24 && far[ahead] > 0; n++) {
      const i = ahead % side,
        j = (ahead - i) / side;
      let next = ahead;
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          const a = i + di,
            b = j + dj,
            k = a + b * side;
          if (a < 0 || b < 0 || a >= side || b >= side) continue;
          if (far[k] < far[next] && clear(at(i), at(j), at(a), at(b))) next = k;
        }
      if (next === ahead || !clear(x, z, at(next % side), at((next - (next % side)) / side)))
        break;
      ahead = next;
    }
    const i = ahead % side;
    return { metres: value, x: at(i), z: at((ahead - i) / side) };
  };
}

/** The way to turn, in words. A word stays until the view is clearly past its edge. */
export function turn(facing, dx, dz, before = "") {
  const angle = Math.atan2(
    facing.z * dx - facing.x * dz,
    facing.x * dx + facing.z * dz,
  );
  // World angles run the other way round from the player's right hand.
  const right = -angle > 0,
    size = Math.abs(angle);
  if (size < (before === "AHEAD" ? 0.5 : 0.36)) return "AHEAD";
  if (size > (before === "TURN AROUND" ? 2.2 : 2.45)) return "TURN AROUND";
  return right ? "RIGHT" : "LEFT";
}

/** "LEFT  12 M" to a spot, walking to where one stands in front of it. */
export function wayTo(stand, spot) {
  const way = guide(...stand);
  let word = "",
    text = "",
    asked;
  return (camera, facing, t) => {
    if (asked !== undefined && t >= asked && t - asked < 0.2) return text;
    asked = t;
    const { x, z } = camera.position,
      to = way(x, z);
    if (!to) return text;
    const beside = to.metres < 0.7;
    word = turn(
      facing,
      (beside ? spot[0] : to.x) - x,
      (beside ? spot[1] : to.z) - z,
      word,
    );
    text = word + "  " + Math.max(1, Math.round(to.metres)) + " M";
    return text;
  };
}
