import test from 'node:test';
import assert from 'node:assert/strict';
import { createLesson, menu, begin, finish, STARTER_START } from '../src/lesson.js';
import { stepPlay } from '../src/play.js';

/** A first-timer: takes the first button each time and never steers. Kicks land, as on a good meter. */
function novice(seed) {
  const L = createLesson(seed, { starter: true });
  for (let i = 0; i < 40 && !L.over; i++) {
    const ids = menu(L).choices.map((c) => c.id);
    const p = begin(L, ids.includes('pat') ? 'pat' : ids.includes('kick') ? 'kick' : ids[0]);
    if (p.kind !== 'scrimmage') p.aim = { power: 0.95, accuracy: 0 };
    while (!stepPlay(p)) { /* to the whistle */ }
    finish(L, p);
  }
  return L;
}

test('the starter game starts close and a first-timer usually wins it', () => {
  assert.equal(createLesson(1, { starter: true }).state.ballOn, STARTER_START);
  const games = Array.from({ length: 100 }, (_, i) => novice(i + 1));
  const won = games.filter((g) => g.state.score[0] > 0).length;
  console.log('novice wins', won);
  assert.ok(games.every((g) => g.over));
  assert.ok(won >= 80, `${won}`);
});
