// Hold-to-charge throwing and the three-press kick meter. Pure.

export const MOST = 45; // yards: a full charge
export const LEAST_HOLD = 0.15; // seconds: anything shorter is a slip, not a throw

/** How far a throw goes after holding for `held` seconds. */
export const chargeYards = (held) => Math.min(MOST, 5 + Math.max(0, held - LEAST_HOLD) * 22);
/** How far out the charge may be and still land on the man. Longer throws are a little more forgiving. */
export const tolerance = (far, ease = 1) => Math.max(3.5, far * 0.15) * ease;
export function gradeCharge(power, far, ease = 1) {
  const err = power - far;
  if (Math.abs(err) <= tolerance(far, ease)) return { good: true, text: 'Right distance!' };
  return { good: false, text: err < 0 ? 'Too short: hold a little longer.' : 'Too long: let go sooner.' };
}

const bounce = (t) => { const k = t % 2; return k <= 1 ? k : 2 - k; };
/** The power a field goal from `distance` yards needs, 0 to 1. */
export const needPower = (distance) => Math.min(0.9, distance / 62);
export const ACCURATE = 0.4; // how far from the middle, either way, still goes between the posts

/** Press to start, press to set power, press to set the aim. */
export function createMeter() {
  return { stage: 'idle', t: 0, power: 0, accuracy: -1 };
}
export function stepMeter(m, dt) {
  if (m.stage === 'power') { m.t += dt; m.power = bounce(m.t * 0.85); }
  else if (m.stage === 'aim') { m.t += dt; m.accuracy = bounce(m.t * 1.1) * 2 - 1; }
  return m;
}
export function pressMeter(m) {
  if (m.stage === 'idle') { m.stage = 'power'; m.t = 0; }
  else if (m.stage === 'power') { m.stage = 'aim'; m.t = 0; }
  else if (m.stage === 'aim') m.stage = 'done';
  return m;
}
