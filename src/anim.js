// Poses for players on the move, in the figure's own frame (see poses.js). Pure.
import { POSES } from './poses.js';

const lerp = (a, b, k) => a + (b - a) * k;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ease = (k) => k * k * (3 - 2 * k);
const frac = (v) => v - Math.floor(v);

/** Strides (a left and a right step) a second at `speed` metres a second. */
export const cadence = (speed) => Math.min(2.6, 1.15 + 0.2 * speed);

/** One foot `q` of the way round its stride: down and sliding back under the body, then lifted and swung forward. */
function foot(q, duty, reach, z0, k) {
  if (q < duty) {
    const d = q / duty;
    return { z: z0 + reach * (0.5 - d), y: 0, pitch: d < 0.25 ? -0.25 * (1 - d / 0.25) : d > 0.6 ? 0.8 * ease((d - 0.6) / 0.4) : 0 };
  }
  const u = (q - duty) / (1 - duty);
  return { z: z0 + reach * (ease(u) - 0.5), y: Math.sin(Math.PI * u ** 0.75) * (0.09 + 0.33 * k), pitch: 0.8 - 1.05 * ease(u) };
}

/**
 * A running stride. `speed` is metres a second over the grass, `phase` the point in the stride (1 is a whole stride), `carrying`
 * tucks the ball in and `scale` is how large the figure is drawn. A foot on the grass goes back exactly as fast as the body goes
 * forward, so it stays where it was put down.
 */
export function stride(speed, phase, carrying = false, scale = 1) {
  const k = Math.min(1, speed / 7), f = cadence(speed), v = speed / scale;
  const duty = clamp((0.8 * f) / Math.max(v, 0.1), 0.24, 0.62), reach = Math.min(0.8, (v * duty) / f), z0 = 0.03 + 0.04 * k;
  const R = foot(frac(phase), duty, reach, z0, k), L = foot(frac(phase + 0.5), duty, reach, z0, k);
  const s = Math.cos(2 * Math.PI * phase); // +1 with the right foot ahead; each arm goes against its own leg
  const swing = 0.1 + 0.26 * k, rise = 0.06 + 0.17 * k;
  return {
    // lowest over the planted foot, highest in the stride through the air
    hipsY: 0.86 - 0.035 * k - 0.035 * k * Math.cos(4 * Math.PI * (phase - duty / 2)), hipsZ: 0.04 * k, pitch: lerp(0.08, 0.3, k), yaw: -s * 0.13 * k,
    footR: [-0.14, R.y, R.z], footL: [0.14, L.y, L.z], shoeR: R.pitch * k, shoeL: L.pitch * k,
    handR: carrying ? [-0.2, 1.1, 0.22] : [-0.31, 1.04 - s * rise, 0.06 - s * swing],
    handL: [0.31, 1.04 + s * rise, 0.06 + s * swing],
    elbowR: carrying ? [-0.9, -0.6, -0.3] : [-0.75, -0.55, -0.6], elbowL: [0.75, -0.55, -0.6],
  };
}

/** The pose for a player: his stance before the snap and while nearly still, a stride when moving. */
export function poseFor({ stance, live, speed, phase, carrying, throwing, blocking, scale = 1 }) {
  if (!live) return POSES[stance];
  if (throwing) return { ...POSES.throw, lookAt: undefined };
  if (blocking) {
    const set = { ...POSES.ready, lookAt: undefined, handR: [-0.22, 1.2, 0.55], handL: [0.22, 1.2, 0.55] };
    if (speed < 0.3) return set;
    // driven back or driving forward: short steps under the block
    const { footR, footL, shoeR, shoeL } = stride(speed, phase, false, scale);
    return { ...set, footR: [-0.25, footR[1] * 0.6, footR[2]], footL: [0.25, footL[1] * 0.6, footL[2]], shoeR, shoeL };
  }
  if (speed < 0.7) return { ...POSES.ready, lookAt: undefined };
  return stride(speed, phase, carrying, scale);
}
