// One move flows into the next: when a player changes what he is doing, where each part of him was and how fast it was going
// die away into the new pose (the engine's carried momentum, as the baseball game uses). Pure; view only.
import { makeCarry } from '@prime-time/engine/figure/motion.js';

const NUMBERS = { hipsY: 0.88, hipsZ: 0, pitch: 0, yaw: 0, shoeR: 0, shoeL: 0 };
const POINTS = { handR: [-0.3, 0.9, 0.1], handL: [0.3, 0.9, 0.1], footR: [-0.2, 0, 0], footL: [0.2, 0, 0], elbowR: [-0.7, -0.7, -0.2], elbowL: [0.7, -0.7, -0.2] };

export function createFlow() {
  const carry = makeCarry();
  let mode = null;
  return {
    reset() { carry.reset(); mode = null; },
    /** `next` names the move `pose` belongs to; the carry starts whenever it changes. Returns the pose to draw. */
    step(pose, next, dt, rate = 14) {
      const values = [];
      for (const [k, d] of Object.entries(NUMBERS)) values.push(pose[k] ?? d);
      for (const [k, d] of Object.entries(POINTS)) values.push(...(pose[k] ?? d));
      carry.step(values, dt, { cut: mode !== null && mode !== next, rate });
      mode = next;
      const out = { ...pose };
      let i = 0;
      for (const k of Object.keys(NUMBERS)) out[k] = values[i++];
      for (const k of Object.keys(POINTS)) out[k] = [values[i++], values[i++], values[i++]];
      return out;
    },
  };
}
