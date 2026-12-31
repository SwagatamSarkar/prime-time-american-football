// The prompts: which keys, which receiver, and whether a press was in time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { arrows, onScreen, targets, gradeThrow, chaseCue, gradeDive, runCue, DIVE_NOW } from '../src/cues.js';
import { createPlay, stepPlay } from '../src/play.js';
import { teamRatings } from '../src/sim.js';
import { forkRng } from '@prime-time/engine/core/rng.js';

const setup = (offense = 'slants') => createPlay({ offense, defense: 'zone', teams: { offense: teamRatings(1, 0).offense, defense: teamRatings(1, 1).defense }, rnd: forkRng(1, 'c') });
const steps = (p, n, input) => { for (let i = 0; i < n; i++) stepPlay(p, input); };

test('screen directions turn round with the camera', () => {
  assert.deepEqual(arrows(onScreen(0, 1, 'offense')), ['up']);
  assert.deepEqual(arrows(onScreen(0, 1, 'defense')), ['down']);
  assert.deepEqual(arrows(onScreen(1, 0, 'offense')), ['left']);
  assert.deepEqual(arrows(onScreen(1, 0, 'defense')), ['right']);
});
test('receivers are numbered from the left of the screen, and one is suggested', () => {
  const p = setup();
  steps(p, 30, { hold: true });
  const { list, best } = targets(p);
  assert.deepEqual(list.map((t) => t.key), [1, 2, 3, 4, 5]);
  assert.ok(list.every((t, i) => !i || t.a.x <= list[i - 1].a.x));
  assert.ok(list.includes(best));
  assert.equal(gradeThrow(p, best.a.i).good, best.gap >= 2);
});
test('a dive is early from far away and on time close up', () => {
  const p = setup('insideLeft');
  steps(p, 25, null);
  const c = p.carrier, x = p.d[9];
  x.x = c.x; x.z = c.z + DIVE_NOW + 3;
  assert.match(gradeDive(p, 9).text, /Too early/);
  assert.equal(chaseCue(p, 9).dive, false);
  x.z = c.z + DIVE_NOW - 0.5;
  assert.equal(gradeDive(p, 9).good, true);
  assert.equal(chaseCue(p, 9).dive, true);
});
test('a runner is told to cut only with a tackler in front', () => {
  const p = setup('insideLeft');
  steps(p, 25, null);
  for (const m of p.d) { m.x = 20; m.z = 40; }
  assert.equal(runCue(p).cut, false);
  p.d[4].x = p.carrier.x + 0.3; p.d[4].z = p.carrier.z + 3; p.d[4].blocker = null;
  assert.equal(runCue(p).cut, true);
});
