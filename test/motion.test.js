import test from 'node:test';
import assert from 'node:assert/strict';
import { stride, cadence } from '../src/anim.js';
import { createFlow } from '../src/flow.js';

test('a planted foot stays where it was put down', () => {
  for (const speed of [1.5, 3, 5, 7, 8.5]) for (const scale of [1, 1.35, 1.75]) {
    const f = cadence(speed), dt = 1 / 240;
    let worst = 0, seen = 0;
    for (let t = 0; t < 2; t += dt) {
      const a = stride(speed, t * f, false, scale), b = stride(speed, (t + dt) * f, false, scale);
      if (a.footR[1] || b.footR[1]) continue;
      const slip = speed * dt + (b.footR[2] - a.footR[2]) * scale; // how far the foot moves over the grass
      worst = Math.max(worst, Math.abs(slip) / (speed * dt)); seen++;
    }
    assert.ok(seen > 50 && worst < 0.02, `speed ${speed} scale ${scale}: slips ${worst.toFixed(2)}`);
  }
});

test('the arms swing against the legs, and a carrier keeps the ball in', () => {
  const p = stride(7, 0);
  assert.ok(p.footR[2] > p.footL[2] && p.handR[2] < p.handL[2]);
  assert.deepEqual(stride(7, 0.3, true).handR, stride(7, 0.8, true).handR);
});

test('a change of move starts from where the player was', () => {
  const flow = createFlow(), a = { hipsY: 0.6, handR: [0, 0, 0] }, b = { hipsY: 0.9, handR: [0, 1, 0] };
  flow.step(a, 'a', 1 / 60);
  const first = flow.step(b, 'b', 1 / 60);
  assert.ok(first.hipsY < 0.65 && first.handR[1] < 0.2);
  let last;
  for (let i = 0; i < 90; i++) last = flow.step(b, 'b', 1 / 60);
  assert.ok(Math.abs(last.hipsY - 0.9) < 0.005 && Math.abs(last.handR[1] - 1) < 0.005);
});
