import test from 'node:test';
import assert from 'node:assert/strict';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { createPlay, createKick, stepPlay, openness } from '../src/play.js';
import { teamRatings } from '../src/sim.js';
import { chargeYards, tolerance, createMeter, pressMeter, stepMeter, needPower, MOST } from '../src/meters.js';
import { snapshot, between } from '../src/smooth.js';

const teams = { offense: teamRatings(1, 0).offense, defense: teamRatings(1, 1).defense };
const pass = (seed) => createPlay({ offense: 'slants', defense: 'zone', ballOn: 40, teams, rnd: forkRng(seed, 't'), fouls: false });

test('a longer hold throws farther, up to a limit', () => {
  assert.ok(chargeYards(0.5) < chargeYards(1) && chargeYards(9) === MOST);
});
test('the right distance lands where it did before; a wrong one lands short or long', () => {
  for (const extra of [-20, 0, 20]) {
    const p = pass(3);
    for (let i = 0; i < 30; i++) stepPlay(p, { hold: true });
    const a = p.o.find((m) => m.route), c = openness(p, a), qb = p.o[0];
    stepPlay(p, { throwTo: a.i, power: Math.max(1, c.far + extra) });
    const to = p.air.f.to, landed = Math.hypot(to[0] - qb.x, to[1] - qb.z);
    if (extra === 0) assert.equal(p.air.aim, null);
    else if (Math.abs(Math.max(1, c.far + extra) - c.far) > tolerance(c.far)) assert.ok(Math.sign(landed - c.far) === Math.sign(extra), `${extra} ${landed} ${c.far}`);
  }
});
test('the kick needs power and aim', () => {
  const kick = (aim) => { const p = createKick({ kind: 'fieldgoal', ballOn: 85, teams, rnd: forkRng(2, 'k'), fouls: false }); p.aim = aim; p.d.forEach((m) => { m.x += 40; }); while (!stepPlay(p)) { /* fly */ } return p.done; };
  assert.equal(kick({ power: 0.9, accuracy: 0 }).good, true);
  assert.equal(kick({ power: needPower(33) - 0.1, accuracy: 0 }).good, false);
  assert.equal(kick({ power: 0.9, accuracy: 0.9 }).good, false);
});
test('the meter takes three presses', () => {
  const m = createMeter();
  pressMeter(m); stepMeter(m, 0.5); pressMeter(m); stepMeter(m, 0.3); pressMeter(m);
  assert.equal(m.stage, 'done');
  assert.ok(m.power > 0 && m.power <= 1 && Math.abs(m.accuracy) <= 1);
});
test('drawing between steps leaves the play exactly as it was', () => {
  const p = pass(4);
  stepPlay(p); const a = snapshot(p); stepPlay(p); const b = snapshot(p);
  const undo = between(p, a, 0.5);
  assert.ok(p.t > a.t && p.t < b.t);
  undo();
  assert.deepEqual(snapshot(p), b);
});
