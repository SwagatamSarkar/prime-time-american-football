// Poses for players on the move, in the figure's own frame (see poses.js). Pure.
import { POSES } from './poses.js';

const lerp = (a, b, k) => a + (b - a) * k;

/** A running stride. `speed` is metres a second, `phase` the point in the stride (radians), `carrying` tucks the ball in. */
export function stride(speed, phase, carrying = false) {
  const k = Math.min(1, speed / 7), s = Math.sin(phase), c = Math.cos(phase);
  return {
    hipsY: 0.87 - 0.03 * k + Math.abs(c) * 0.035 * k, hipsZ: 0.04 * k, pitch: lerp(0.08, 0.32, k), yaw: s * 0.08 * k,
    footR: [-0.15, Math.max(0, c) * 0.34 * k, s * 0.48 * k], footL: [0.15, Math.max(0, -c) * 0.34 * k, -s * 0.48 * k],
    handR: carrying ? [-0.2, 1.1, 0.22] : [-0.34, 1.02 - s * 0.16 * k, -s * 0.34 * k + 0.08],
    handL: [0.34, 1.02 + s * 0.16 * k, s * 0.34 * k + 0.08],
  };
}

/** The pose for a player: his stance before the snap and while nearly still, a stride when moving. */
export function poseFor({ stance, live, speed, phase, carrying, throwing, blocking }) {
  if (!live) return POSES[stance];
  if (throwing) return { ...POSES.throw, lookAt: undefined };
  if (blocking) return { ...POSES.ready, lookAt: undefined, handR: [-0.22, 1.2, 0.55], handL: [0.22, 1.2, 0.55] };
  if (speed < 0.7) return { ...POSES.ready, lookAt: undefined };
  return stride(speed, phase, carrying);
}
