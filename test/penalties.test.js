// Penalty enforcement cases, with the 2026 NFL rule number in each name. Summaries are our own words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, applyFoul } from '../src/rules/game.js';
import { penaliseReturn, markOff } from '../src/rules/penalties.js';
import { NFL } from '../src/rules/nfl.js';
import { acceptFoul } from '../src/coach.js';

const base = (over = {}) => ({ ...newGame(NFL), phase: 'down', poss: 0, ballOn: 40, down: 2, toGo: 8, ...over });
const foul = (name, by, yard, more) => ({ type: 'run', end: 40, seconds: 5, foul: { name, by, yard }, ...more });
const at = (over, r) => applyFoul(base(over), r).state;
const spot = (s) => [s.ballOn, s.down, s.toGo];

test('7-4 false start and offside move five yards and replay the down', () => {
  assert.deepEqual(spot(at({}, foul('falseStart', 'off', 40))), [35, 2, 13]);
  assert.deepEqual(spot(at({}, foul('offside', 'def', 40))), [45, 2, 3]);
  assert.deepEqual(spot(at({ toGo: 3 }, foul('offside', 'def', 40))), [45, 1, 10]);
});
test('14-2-1 a distance penalty goes no more than half the way to the goal line', () => {
  assert.equal(markOff(8, 10, -1), 4);
  assert.equal(at({ ballOn: 96, toGo: 4 }, foul('offside', 'def', 96)).ballOn, 98);
});
test('14-3-6 holding behind the line is from the previous spot; downfield on a run, from the foul', () => {
  assert.deepEqual(spot(at({}, foul('holding', 'off', 38))), [30, 2, 18]);
  assert.deepEqual(spot(at({}, foul('holding', 'off', 55, { end: 62 }))), [45, 2, 3]);
});
test('14-3-6 a foul by the offense in its own end zone is a safety', () => {
  const s = at({ ballOn: 3 }, foul('holding', 'off', -1));
  assert.deepEqual([s.score[1], s.phase, s.poss], [2, 'kickoff', 0]);
});
test('8-4 and 12-2 defensive holding and roughness bring a first down', () => {
  assert.deepEqual(spot(at({ toGo: 18, down: 3 }, foul('defHolding', 'def', 50))), [45, 1, 10]);
  assert.deepEqual(spot(at({}, foul('roughness', 'def', 52, { end: 52 }))), [67, 1, 10]);
});
test('8-5 pass interference is a first down at the foul, or the 1 in the end zone', () => {
  const miss = { type: 'pass', incomplete: true, end: 40 };
  assert.deepEqual(spot(at({}, foul('interference', 'def', 72, miss))), [72, 1, 10]);
  assert.deepEqual(spot(at({}, foul('interference', 'def', 101, miss))), [99, 1, 1]);
  assert.equal(at({ ballOn: 99, toGo: 1 }, foul('interference', 'def', 101, miss)).ballOn, 99.5);
});
test('4-8-2 a period does not end on an accepted foul by the defense', () => {
  const s = at({ quarter: 4, clock: 3, score: [10, 14] }, foul('defHolding', 'def', 50));
  assert.deepEqual([s.phase, s.quarter, s.clock], ['down', 4, 0]);
  assert.equal(at({ quarter: 4, clock: 3, score: [10, 14] }, foul('holding', 'off', 38)).phase, 'over');
});
test('the fouled side declines when the play was better', () => {
  const s = base({ down: 3, toGo: 8 });
  assert.equal(acceptFoul(s, foul('holding', 'off', 38, { type: 'pass', incomplete: true })), false); // take fourth down
  assert.equal(acceptFoul(s, foul('holding', 'off', 38, { end: 60 })), true);
  assert.equal(acceptFoul(s, foul('defHolding', 'def', 50, { end: 101 })), false); // keep the touchdown
});
test('14-3-5 a block in the back on a return costs ten yards from the returner', () => {
  const r = penaliseReturn({ type: 'punt', end: 30, td: false, foul: { name: 'blockInBack', by: 'def', yard: 45 } });
  assert.deepEqual([r.end, r.foul, r.penalised.name], [55, undefined, 'blockInBack']);
  assert.equal(penaliseReturn({ type: 'punt', end: -2, td: true, foul: { name: 'blockInBack', by: 'def', yard: 20 } }).td, false);
});
