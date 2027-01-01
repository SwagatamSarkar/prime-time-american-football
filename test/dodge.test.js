import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, stepRun, threat, beats, GOAL } from '../src/dodge.js';

const DT = 1 / 120;
function play(seed, round, answer) {
  const run = createRun(seed, round);
  for (let i = 0; i < 4000 && !run.over; i++) { const m = threat(run); stepRun(run, DT, { move: m && !m.answer ? answer(m) : undefined }); }
  return run;
}

test('the right move each time reaches the end zone', () => {
  for (let seed = 1; seed <= 30; seed++) for (const round of [1, 3, 6]) {
    const run = play(seed, round, (m) => beats(m.side));
    assert.ok(run.over.td, `seed ${seed} round ${round}`);
    assert.equal(run.broken, run.men.length);
    assert.ok(run.y >= GOAL);
  }
});
test('doing nothing, or one move every time, ends in a tackle', () => {
  for (let seed = 1; seed <= 30; seed++) {
    assert.equal(play(seed, 1, () => undefined).over.why, 'late');
    for (const kind of ['left', 'right', 'spin']) assert.equal(play(seed, 1, () => kind).over.td, false, `${kind} ${seed}`);
  }
});
test('the same seed gives the same run', () => {
  assert.deepEqual(play(5, 2, (m) => beats(m.side)), play(5, 2, (m) => beats(m.side)));
});
