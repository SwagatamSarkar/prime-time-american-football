// The guided drive, played without a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLesson, menu, begin, finish, situation, START } from '../src/lesson.js';
import { stepPlay, openness } from '../src/play.js';
import { poseFor } from '../src/anim.js';

function playOut(p) {
  while (!p.done) {
    let input = null;
    if (p.kind === 'scrimmage' && p.O.type === 'pass' && !p.passed && !p.carrier) {
      const best = p.o.filter((a) => a.route).map((a) => openness(p, a)).sort((a, b) => b.gap - a.gap)[0];
      input = p.t > 1.4 ? { throwTo: best.a.i } : { hold: true };
    }
    stepPlay(p, input);
  }
}
const ids = (L) => menu(L).choices.map((c) => c.id);

test('it teaches a run, then a pass, then offers the coach\'s three plays', () => {
  const L = createLesson(1);
  assert.equal(L.state.ballOn, START);
  assert.deepEqual(ids(L), ['run']);
  let p = begin(L, 'run'); playOut(p); assert.ok(finish(L, p).length > 5);
  assert.deepEqual(ids(L), ['pass']);
  p = begin(L, 'pass'); playOut(p); finish(L, p);
  if (!L.over && L.state.phase === 'down') assert.ok(['run', 'pass', 'long'].every((i) => ids(L).includes(i)));
});
test('the fourth try offers a kick when close enough', () => {
  const L = createLesson(1);
  Object.assign(L.learned, { run: true, pass: true }); L.state.down = 4;
  assert.equal(ids(L)[0], 'kick');
  assert.match(situation(L), /^Try 4 of 4/);
});
test('many drives all finish, and most novices score something', () => {
  let scored = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const L = createLesson(seed);
    for (let n = 0; n < 40 && !L.over; n++) {
      const have = ids(L), id = have.includes('kick') ? 'kick' : have.includes('long') ? (n % 2 ? 'pass' : 'run') : have[0];
      const p = begin(L, id); playOut(p); finish(L, p);
    }
    assert.ok(L.over, `seed ${seed} never ended`);
    if (L.state.score[0] > 0) scored++;
  }
  assert.ok(scored > 30, `${scored} of 60 drives scored`);
});
test('a player stands in his stance until the snap, then strides', () => {
  assert.ok(poseFor({ stance: 'three' }).hipsY < 0.7);
  assert.notDeepEqual(poseFor({ live: true, speed: 6, phase: 0 }).footR, poseFor({ live: true, speed: 6, phase: 1.5 }).footR);
});
