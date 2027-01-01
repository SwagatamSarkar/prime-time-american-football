// The moments that need more than a stride: the throw, the catch, the tackle and the dive. Pure: poses and angles as
// numbers, in the figure's own frame (+z forward, +x its left, +y up). playview.js puts them on the players.

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const smooth = (k) => { const c = clamp(k); return c * c * (3 - 2 * c); };

/** Between two poses: numbers and points are blended; anything only one of them has is taken from the nearer. */
export function blend(a, b, k) {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const out = { ...(k < 0.5 ? a : b) };
  for (const key of Object.keys(out)) {
    const x = a[key], y = b[key];
    if (typeof x === 'number' && typeof y === 'number') out[key] = x + (y - x) * k;
    else if (Array.isArray(x) && Array.isArray(y)) out[key] = x.map((v, i) => v + (y[i] - v) * k);
  }
  return out;
}

// --- the throw: seconds from the moment the pass is called ---
export const RELEASE = 0.2; // the ball leaves the hand
export const THROW_TIME = 0.75; // the arm has come down again
const THROW_KEYS = [
  // the ball held in both hands
  [0, { hipsY: 0.85, hipsZ: -0.02, pitch: 0.1, yaw: -0.15, handR: [-0.14, 1.3, 0.24], handL: [0.06, 1.28, 0.26], footR: [-0.22, 0, -0.2], footL: [0.2, 0, 0.22] }],
  // cocked behind the ear, the front hand pointing at the target
  [0.11, { hipsY: 0.84, hipsZ: -0.06, pitch: -0.06, yaw: -0.8, handR: [-0.48, 1.7, -0.3], handL: [0.12, 1.45, 0.58], elbowR: [-1, 0, -0.3], footR: [-0.22, 0, -0.32], footL: [0.18, 0, 0.42] }],
  // the arm comes over the top
  [RELEASE, { hipsY: 0.85, hipsZ: 0.06, pitch: 0.14, yaw: 0.05, handR: [-0.3, 1.92, 0.34], handL: [0.4, 1.15, 0.12], elbowR: [-1, 0.2, 0], footR: [-0.22, 0, -0.34], footL: [0.18, 0, 0.42] }],
  // and down across the body, the back foot coming off the grass
  [0.36, { hipsY: 0.82, hipsZ: 0.14, pitch: 0.48, yaw: 0.6, handR: [0.12, 0.95, 0.52], handL: [0.46, 1.0, -0.14], elbowR: [-0.6, 0.4, 0.3], footR: [-0.2, 0.16, -0.36], footL: [0.18, 0, 0.42] }],
  [THROW_TIME, { hipsY: 0.85, hipsZ: 0.06, pitch: 0.2, yaw: 0.2, handR: [-0.24, 0.98, 0.3], handL: [0.3, 0.98, 0.1], footR: [-0.22, 0, -0.14], footL: [0.2, 0, 0.3] }],
];

export function throwPose(age) {
  const i = THROW_KEYS.findIndex(([t]) => t > age);
  if (i === 0) return THROW_KEYS[0][1];
  if (i < 0) return THROW_KEYS.at(-1)[1];
  const [t0, a] = THROW_KEYS[i - 1], [t1, b] = THROW_KEYS[i];
  return blend(a, b, smooth((age - t0) / (t1 - t0)));
}

/** Both arms up: a player who has just made a play. */
export const CHEER = { hipsY: 0.87, hipsZ: 0, pitch: -0.05, yaw: 0, handR: [-0.5, 2.05, 0.08], handL: [0.5, 2.05, 0.08], elbowR: [-1, 0.2, 0], elbowL: [1, 0.2, 0], footR: [-0.26, 0, -0.02], footL: [0.26, 0, 0.04], lookAt: [0, 2, 5] };

// --- the catch ---
export const REACH_TIME = 0.55; // seconds before the ball arrives that the hands start to go up
const SHOULDER = [0, 1.45, 0.02], ARM = 0.66;

/** Both hands on their way to `ball` (a point in the figure's frame), over the legs of `base`. `k` runs 0 to 1. */
export function reachPose(base, ball, k) {
  const d = ball.map((v, i) => v - SHOULDER[i]), len = Math.hypot(...d) || 1, most = Math.min(len, ARM);
  const at = d.map((v, i) => SHOULDER[i] + (v / len) * most);
  at[2] = Math.max(at[2], -0.15); // the arms do not go through the back
  const turn = clamp(Math.atan2(ball[0], Math.abs(ball[2]) + 0.4), -0.8, 0.8);
  const up = clamp((at[1] - 1.4) / 0.6);
  return blend(base, {
    ...base, yaw: turn, pitch: base.pitch * 0.4 - up * 0.08, hipsY: base.hipsY + up * 0.02,
    handR: [at[0] - 0.09, at[1], at[2]], handL: [at[0] + 0.09, at[1], at[2]], lookAt: ball,
  }, smooth(k));
}

/** The ball tucked away: in the right arm on the run, or pulled in with both hands just after the catch. */
export function carryPose(base, gather = 0) {
  const tucked = { ...base, handR: [-0.16, 1.16, 0.2] };
  return blend(tucked, { ...tucked, pitch: base.pitch + 0.08, handR: [-0.1, 1.24, 0.28], handL: [0.1, 1.22, 0.28] }, smooth(gather));
}
/** Where the ball sits in the carrier's frame. */
export const carrySpot = (gather = 0) => [-0.17 + 0.17 * gather, 1.16 + 0.07 * gather, 0.27 + 0.07 * gather];

// --- the tackle ---
export const FALL_TIME = 0.45;
export const FLAT = 1.45; // radians from upright when lying on the grass

/** The man with the ball, on the way down: knees coming up, ball wrapped in both arms. */
export const DOWNED = { hipsY: 0.83, hipsZ: 0, pitch: 0.35, yaw: 0.2, handR: [-0.1, 1.2, 0.3], handL: [0.14, 1.26, 0.3], footR: [-0.22, 0.16, 0.04], footL: [0.24, 0.42, 0.24] };
/** The tackler: arms thrown round him, driving off the back foot. */
export const WRAP = { hipsY: 0.76, hipsZ: 0.1, pitch: 0.7, yaw: 0, handR: [-0.12, 1.08, 0.78], handL: [0.12, 1.2, 0.76], elbowR: [-1, 0.1, 0], elbowL: [1, 0.1, 0], footR: [-0.2, 0.12, -0.46], footL: [0.2, 0.02, -0.06] };
/** Full stretch: a dive, whether it gets there or not. */
export const DIVING = { hipsY: 0.87, hipsZ: 0, pitch: 0.1, yaw: 0, handR: [-0.22, 1.9, 0.36], handL: [0.22, 1.9, 0.36], footR: [-0.16, 0.22, -0.3], footL: [0.18, 0.06, -0.12] };

/** How far down a fall is: slow to leave the upright, fast into the grass, with a small bounce. */
export function fallAmount(age) {
  const k = clamp(age / FALL_TIME);
  if (k < 1) return k * k;
  const after = age - FALL_TIME;
  return after < 0.2 ? 1 - Math.sin((after / 0.2) * Math.PI) * 0.06 : 1;
}

/**
 * The body's tilt for a fall toward `dir` (a ground direction, [x, z] in the world) when the man faces `facing`
 * (radians about +y). Pitch forward is positive; roll is applied after it (rotation order YXZ).
 */
export function fallAngles(dir, facing, amount) {
  const len = Math.hypot(...dir) || 1, x = dir[0] / len, z = dir[1] / len;
  const forward = x * Math.sin(facing) + z * Math.cos(facing), left = x * Math.cos(facing) - z * Math.sin(facing);
  return { pitch: forward * FLAT * amount, roll: -left * FLAT * amount };
}

/** Which opponent made the tackle: the nearest one free to, if any is close enough. */
export function tacklerOf(players, carrier) {
  let best = null, gap = 2.6;
  for (const m of players) {
    if (m.side === carrier.side || m.blocker || m.engaged) continue;
    const d = Math.hypot(m.x - carrier.x, m.z - carrier.z);
    if (d < gap) { gap = d; best = m; }
  }
  return best;
}

/** A pass that nobody held: it carries on a little, drops and bounces. `from` and `v` are in metres; returns [x, y, z]. */
export function droppedBall(from, v, age) {
  const g = 9.8, floor = 0.09;
  let y = from[1], vy = 0, t = age, travel = 0, speed = 0.45;
  for (let bounce = 0; bounce < 4; bounce++) {
    const hit = (vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, y - floor))) / g;
    if (t <= hit) { travel += speed * t; y += vy * t - (g * t * t) / 2; return [from[0] + v[0] * travel, Math.max(floor, y), from[2] + v[1] * travel]; }
    travel += speed * hit; t -= hit; vy = (g * hit - vy) * 0.4; y = floor; speed *= 0.6;
  }
  return [from[0] + v[0] * travel, floor, from[2] + v[1] * travel];
}
