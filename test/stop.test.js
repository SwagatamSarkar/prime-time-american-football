// The defensive drive and the steered defender, without a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStop, stopMenu, beginStop, finishStop, stopSituation, STOP_START } from '../src/stop.js';
import { createPlay, stepPlay, nearestDefender, DIVE, STEP } from '../src/play.js';
import { teamRatings } from '../src/sim.js';
import { forkRng } from '@prime-time/engine/core/rng.js';

const setup = (seed = 1, offense = 'insideLeft') => createPlay({ offense, defense: 'zone', teams: { offense: teamRatings(seed, 1).offense, defense: teamRatings(seed, 0).defense }, rnd: forkRng(seed, 't') });
const steps = (p, n, input) => { for (let i = 0; i < n; i++) stepPlay(p, typeof input === 'function' ? input(i) : input); };

test('the steered defender goes where he is pushed', () => {
  const a = setup(), b = setup();
  steps(a, 20, { control: 9, move: [1, 0] });
  steps(b, 20, { control: 9, move: [-1, 0] });
  assert.ok(a.d[9].x - b.d[9].x > 4);
});
test('pushing a defender does not steer their ball carrier', () => {
  const a = setup(), b = setup();
  steps(a, 40, { control: 9, move: [0, -1] }); steps(b, 40, null);
  assert.equal(a.carrier.side, 'offense');
  assert.ok(Math.abs(a.carrier.z - b.carrier.z) < 2, `${a.carrier.z} against ${b.carrier.z}`);
});
test('with no push he plays on his own', () => {
  const a = setup(), b = setup();
  steps(a, 45, { control: 4 }); steps(b, 45, null);
  assert.deepEqual([a.d[4].x, a.d[4].z], [b.d[4].x, b.d[4].z]);
});
test('a dive that reaches nobody leaves him on the ground', () => {
  const p = setup();
  stepPlay(p, { control: 9, dive: true });
  assert.ok(p.d[9].dive > 0);
  steps(p, Math.ceil(DIVE.time / STEP) + 1, { control: 9 });
  assert.ok(p.d[9].down > 0);
});
test('the nearest defender can be switched to, and switched off', () => {
  const p = setup();
  const first = nearestDefender(p);
  assert.notEqual(nearestDefender(p, first), first);
});
test('defensive drives all end, and both sides win some', () => {
  let held = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const L = createStop(seed);
    assert.equal(L.state.ballOn, STOP_START);
    for (let n = 0; n < 60 && !L.over; n++) {
      const p = beginStop(L, ['man', 'zone', 'blitz', 'deep'][n % 4]);
      if (!p) break;
      while (!p.done) stepPlay(p);
      finishStop(L, p);
    }
    assert.ok(L.over, `seed ${seed} never ended`);
    assert.equal(stopMenu(L).choices[0].id, 'again');
    assert.match(stopSituation(L), /^Drive over/);
    if (!L.state.score[1]) held++;
  }
  assert.ok(held > 10 && held < 55, `held them ${held} of 60`);
});
