import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spot, downText, bigPlay, scored, heroOf, createStats, addPlay, statRows, driveRows, replayPlan, BIG_GAIN } from '../src/tv.js';
import { playerName } from '../src/names.js';
import { createLesson, begin } from '../src/lesson.js';
import { stepPlay } from '../src/play.js';

test('the spot and the down read as on television', () => {
  assert.equal(spot(30, ['STL', 'BOS']), 'STL 30');
  assert.equal(spot(50, ['STL', 'BOS']), '50');
  assert.equal(spot(72, ['STL', 'BOS']), 'BOS 28');
  assert.equal(downText({ phase: 'down', down: 2, toGo: 7, ballOn: 40 }), '2nd & 7');
  assert.equal(downText({ phase: 'down', down: 1, toGo: 10, ballOn: 93 }), '1st & Goal');
  assert.equal(downText({ phase: 'try', down: 1, toGo: 10, ballOn: 98 }), 'Extra point');
});

test('a touchdown from scrimmage is seen from where the ball got to', () => {
  assert.equal(scored({ type: 'run', end: 100.4 }), true);
  assert.equal(scored({ type: 'run', end: 99.6 }), false);
  assert.equal(scored({ type: 'pass', end: 101, incomplete: true }), false);
  assert.equal(bigPlay({ type: 'run', end: 100.4 }, 3).kind, 'td');
});

test('only big plays get the full treatment', () => {
  assert.equal(bigPlay({ type: 'run', end: 45 }, 5), null);
  assert.equal(bigPlay({ type: 'pass', end: 60 }, BIG_GAIN).kind, 'gain');
  assert.equal(bigPlay({ type: 'sack', end: 20 }, -6).kind, 'sack');
  assert.equal(bigPlay({ type: 'run', end: 0 }, -2).kind, 'safety');
  assert.equal(bigPlay({ type: 'run', turnover: 'fumble', end: 50 }, 4).kind, 'turnover');
  assert.equal(bigPlay({ type: 'fieldgoal', good: false, end: 70 }, 0).kind, 'miss');
  assert.equal(bigPlay({ type: 'pat', good: true, end: 98 }, 0), null);
  assert.equal(bigPlay({ type: 'run', end: 80 }, 30, true), null);
});

test('plays add up into the drive and onto the men who made them', () => {
  const stats = createStats();
  for (let n = 0; n < 12; n++) {
    const L = createLesson(3);
    L.n = n; L.learned = { run: true, pass: true };
    const p = begin(L, n % 2 ? 'pass' : 'run');
    while (!stepPlay(p)) { /* until dead */ }
    addPlay(stats, p);
    const hero = heroOf(p);
    if (hero !== null) assert.ok(hero >= 0 && hero < 22);
    else assert.ok(p.done.incomplete || !p.holder);
  }
  const t = stats.team;
  assert.equal(t.plays, 12);
  assert.ok(Math.abs(t.yards - t.rush - t.pass) <= 12 * 12, 'sacks are the only yards that are neither');
  assert.equal(statRows(stats, 0)[0][0], 'PASS');
  assert.equal(driveRows(stats)[0][1], 12);
  const carries = Object.values(stats.men).reduce((n, m) => n + m.carries, 0);
  assert.ok(carries >= 1);
});

test('a play wiped out by a penalty does not count', () => {
  const stats = addPlay(createStats(), { kind: 'scrimmage', done: { type: 'run', end: 50 } }, { foul: true });
  assert.equal(stats.team.plays, 0);
});

test('names stay the same and no two team mates share a surname', () => {
  const all = ['offense', 'defense'].flatMap((unit) => Array.from({ length: 11 }, (_, i) => playerName('pilots', unit, i).last));
  assert.equal(new Set(all).size, 22);
  assert.equal(playerName('pilots', 'offense', 0).full, playerName('pilots', 'offense', 0).full);
});

test('a replay starts before the moment and slows round it', () => {
  const plan = replayPlan({ snap: 0, throw: 1.5, key: 3, end: 5 });
  assert.equal(plan.to, 5);
  assert.ok(plan.from >= 0 && plan.from <= 1.4);
  assert.ok(plan.rateAt(3) < plan.rateAt(1.2));
  assert.equal(replayPlan({ key: 1, end: 2 }).from, 0);
});
