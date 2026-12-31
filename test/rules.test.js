// Rules cases, with the 2026 NFL rule number in each name. Summaries are our own words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, applyPlay, betweenPlays } from '../src/rules/game.js';
import { NFL } from '../src/rules/nfl.js';

const base = (over = {}) => ({ ...newGame(NFL), phase: 'down', poss: 0, ballOn: 25, down: 1, toGo: 10, ...over });
const after = (over, result) => applyPlay(base(over), result).state;
const run = (end, extra) => ({ type: 'run', end, seconds: 6, ...extra });
const inOt = (over = {}) => base({ quarter: 5, clock: 500, score: [20, 20], ot: { had: [false, false] }, ...over });

test('7-1 ten yards earns a new first down; less uses a down', () => {
  assert.deepEqual([after({}, run(35)).down, after({}, run(35)).toGo], [1, 10]);
  assert.deepEqual([after({}, run(29)).down, after({}, run(29)).toGo], [2, 6]);
});
test('7-1 goal to go, and failing on fourth down hands the ball over at that spot', () => {
  assert.equal(after({ ballOn: 88, toGo: 12 }, run(94)).toGo, 6);
  assert.equal(after({ ballOn: 80 }, run(92)).toGo, 8);
  const s = after({ down: 4, toGo: 3, ballOn: 40 }, run(41));
  assert.deepEqual([s.poss, s.ballOn, s.down], [1, 59, 1]);
});
test('11-2 and 11-3 a touchdown is 6, then an untimed try from the 15 or the 2', () => {
  const s = after({ ballOn: 95 }, run(101));
  assert.deepEqual([s.score[0], s.phase, s.ballOn], [6, 'try', 85]);
  const p = applyPlay(s, { type: 'pat', good: true }).state;
  assert.deepEqual([p.score[0], p.phase, p.poss, p.kickFrom, p.clock], [7, 'kickoff', 0, 35, s.clock]);
  assert.equal(applyPlay(s, { type: 'two', good: true }).state.score[0], 8);
});
test('11-4 a field goal is 3; a miss goes over at the spot of the kick, or the 20', () => {
  assert.equal(after({ ballOn: 70 }, { type: 'fieldgoal', good: true, seconds: 5 }).score[0], 3);
  assert.equal(after({ ballOn: 60 }, { type: 'fieldgoal', good: false, seconds: 5 }).ballOn, 48);
  assert.equal(after({ ballOn: 90 }, { type: 'fieldgoal', good: false, seconds: 5 }).ballOn, 20);
});
test('11-5 a safety is 2 to the defense, and the team scored on kicks from its 20', () => {
  const s = after({ ballOn: 2 }, run(-1));
  assert.deepEqual([s.score[1], s.phase, s.poss, s.kickFrom], [2, 'kickoff', 0, 20]);
});
test('6-1-5 kickoff touchbacks: to the 35 through the air, the 20 after bouncing in the landing zone', () => {
  const k = { ...newGame(NFL, { receiver: 1 }) };
  assert.equal(applyPlay(k, { type: 'kickoff', touchback: 'air', end: 100 }).state.ballOn, 35);
  assert.equal(applyPlay(k, { type: 'kickoff', touchback: 'bounce', end: 100 }).state.ballOn, 20);
  assert.equal(applyPlay(k, { type: 'kickoff', outOfBounds: true, end: 60 }).state.ballOn, 40);
});
test('turnovers: the other side takes over where the ball was dead', () => {
  const s = after({}, { type: 'pass', end: 45, turnover: 'interception', seconds: 5 });
  assert.deepEqual([s.poss, s.ballOn, s.running], [1, 55, false]);
});
test('4-3-2 an incomplete pass stops the clock; out of bounds stops it only late in a half', () => {
  assert.equal(after({}, { type: 'pass', end: 25, incomplete: true, seconds: 4 }).running, false);
  const oob = (over) => after(over, run(30, { outOfBounds: true })).running;
  assert.equal(oob({ quarter: 1, clock: 100 }), true);
  assert.equal(oob({ quarter: 2, clock: 100, warned: true }), false);
  assert.equal(oob({ quarter: 4, clock: 290 }), false);
  assert.equal(oob({ quarter: 4, clock: 400 }), true);
});
test('3-41 the two-minute warning stops the clock in the 2nd, 4th and regular-season overtime', () => {
  for (const quarter of [2, 4, 5]) assert.equal(after({ quarter, clock: 123, ot: quarter > 4 ? { had: [false, false] } : null }, run(27)).running, false, `${quarter}`);
  assert.equal(after({ quarter: 1, clock: 123 }, run(27)).running, true);
});
test('4-5 a timeout stops the clock and is spent; the clock runs between plays otherwise', () => {
  const s = base({ running: true, clock: 600 });
  assert.equal(betweenPlays(s, { wait: 35 }).state.clock, 565);
  const t = betweenPlays(s, { wait: 35, timeout: 1 }).state;
  assert.deepEqual([t.clock, t.running, t.timeouts], [600, false, [3, 2]]);
});
test('4-8 a touchdown as time expires still gets its try, then the half ends', () => {
  const s = after({ quarter: 2, clock: 4, warned: true, ballOn: 90 }, run(100));
  assert.deepEqual([s.quarter, s.phase], [2, 'try']);
  const h = applyPlay(s, { type: 'pat', good: true }).state;
  assert.deepEqual([h.quarter, h.phase, h.clock, h.timeouts], [3, 'kickoff', 900, [3, 3]]);
});
test('4-2 the side that received first kicks off the second half', () => {
  const s = after({ quarter: 2, clock: 3, warned: true, openingReceiver: 0 }, run(27));
  assert.equal(s.poss, 0); // kicking
});
test('16-1-3 overtime: a first-possession touchdown does not end it', () => {
  const s = applyPlay(inOt({ ballOn: 90 }), run(100)).state;
  assert.equal(s.phase, 'try');
  assert.equal(applyPlay(s, { type: 'pat', good: true }).state.phase, 'kickoff');
});
test('16-1-3 overtime: once both have had it, a lead wins', () => {
  const answered = inOt({ poss: 1, score: [23, 20], ot: { had: [true, false] }, ballOn: 40, down: 4 });
  assert.equal(applyPlay(answered, run(42)).state.phase, 'over');
  const won = applyPlay(inOt({ poss: 1, score: [23, 20], ot: { had: [true, false] }, ballOn: 95 }), run(100)).state;
  assert.deepEqual([won.phase, won.score], ['over', [23, 26]]);
});
test('16-1-3 overtime: a safety or an interception return on the first possession wins', () => {
  assert.equal(applyPlay(inOt({ ballOn: 1 }), run(-1)).state.phase, 'over');
  assert.equal(applyPlay(inOt(), { type: 'pass', end: -2, turnover: 'interception', td: true, seconds: 8 }).state.phase, 'over');
});
test('16-1-3 overtime: an opening kickoff returned for a touchdown still gives the other side its turn', () => {
  const k = { ...inOt(), phase: 'kickoff', poss: 1 };
  assert.equal(applyPlay(k, { type: 'kickoff', td: true, end: 0, seconds: 12 }).state.phase, 'try');
});
test('16-1-3 a regular-season game can end tied; 16-1-4 a playoff game cannot', () => {
  assert.equal(applyPlay(inOt({ clock: 3 }), run(27)).state.phase, 'over');
  const p = applyPlay(inOt({ clock: 3, playoff: true }), run(27)).state;
  assert.deepEqual([p.phase, p.quarter, p.clock], ['down', 6, 900]);
});
