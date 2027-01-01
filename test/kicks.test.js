// Kicks and returns played by all 22.
import test from 'node:test';
import assert from 'node:assert/strict';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { createKick, stepPlay, runKick, createPlay } from '../src/play.js';
import { teamRatings } from '../src/sim.js';
import { OFFENSE_PLAYS, DEFENSE_PLAYS } from '../src/plays.js';

const T = teamRatings(1, 0), U = teamRatings(1, 1), teams = { offense: T.offense, defense: U.defense };
const many = (kind, ballOn, more, n = 300) => Array.from({ length: n }, (_, i) => runKick({ kind, ballOn, teams, rnd: forkRng(i + 1, kind), fouls: false, ...more }));
const share = (list, test) => list.filter(test).length / list.length;

test('every kick has 22 players and ends with a legal result', () => {
  for (const [kind, ballOn] of [['kickoff', 35], ['punt', 30], ['fieldgoal', 70]]) {
    assert.equal(createKick({ kind, ballOn, teams, rnd: forkRng(1, 'a') }).men.length, 22);
    for (const r of many(kind, ballOn, {}, 100)) assert.ok(r.type && Number.isFinite(r.end) && r.seconds >= 0 && r.seconds <= 25, `${kind}: ${JSON.stringify(r)}`);
  }
});
test('kickoffs are mostly returned, rarely for a score, and rarely go out of bounds', () => {
  const k = many('kickoff', 35);
  assert.ok(share(k, (r) => !r.touchback && !r.outOfBounds && !r.recovered) > 0.6);
  assert.ok(share(k, (r) => r.td) < 0.03 && share(k, (r) => r.outOfBounds) < 0.12);
});
test('an onside kick is sometimes recovered by the kickers', () => {
  const s = share(many('kickoff', 35, { onside: true }), (r) => r.recovered);
  assert.ok(s > 0.01 && s < 0.5, `${s}`);
});
test('field goals follow the odds: short ones are good far more often than long ones', () => {
  const near = share(many('fieldgoal', 85), (r) => r.good), far = share(many('fieldgoal', 62), (r) => r.good);
  assert.ok(near > 0.85 && far < near - 0.25, `${near} ${far}`);
});
test('blocks are rare', () => {
  for (const [kind, ballOn] of [['punt', 30], ['fieldgoal', 75]]) assert.ok(share(many(kind, ballOn), (r) => r.blocked) < 0.08, kind);
});
test('an interception is run back by the defense', () => {
  const plays = Object.keys(OFFENSE_PLAYS).filter((n) => OFFENSE_PLAYS[n].type === 'pass'), defenses = Object.keys(DEFENSE_PLAYS);
  let returned = 0, seen = 0;
  for (let i = 0; i < 12000 && seen < 100; i++) {
    const p = createPlay({ offense: plays[i % plays.length], defense: defenses[(i >> 3) % defenses.length], ballOn: 40, teams, rnd: forkRng(i, 'int'), fouls: false });
    let caught = null;
    while (!stepPlay(p)) if (p.turnover === 'interception' && caught === null) caught = p.ballOn + p.holder.z;
    if (p.done.turnover !== 'interception' || caught === null) continue;
    seen++;
    if (p.done.end < caught - 1) returned++;
  }
  assert.ok(seen > 30 && returned > seen * 0.4, `${returned} of ${seen}`);
});
