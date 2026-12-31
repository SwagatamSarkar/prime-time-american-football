import test from 'node:test';
import assert from 'node:assert/strict';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { createPlay, stepPlay, runPlay, HALF_WIDTH } from '../src/play.js';
import { OFFENSE_PLAYS, DEFENSE_PLAYS } from '../src/plays.js';
import { teamRatings, playGame } from '../src/sim.js';
import { intercept, ballAt, flight } from '../src/ball.js';
import { measure, TARGETS } from '../tools/balance.mjs';
import { offenseCall, defenseCall } from '../src/coach.js';
import { sackRate, MEN } from '../tools/rush.mjs';

const T = teamRatings(1, 0), U = teamRatings(1, 1), teams = { offense: T.offense, defense: U.defense };
const setup = (offense, defense, seed = 1, ballOn = 25) => ({ offense, defense, ballOn, teams, rnd: forkRng(seed, `${offense}:${defense}`) });

test('playbook: every offensive play gives all 11 a job', () => {
  for (const [name, p] of Object.entries(OFFENSE_PLAYS)) {
    const busy = new Set([0, ...(p.carrier !== undefined ? [p.carrier] : []), ...p.block, ...(p.fake ? [p.fake.man] : []), ...Object.keys(p.routes ?? {}).map(Number)]);
    assert.equal(busy.size, 11, name);
    for (const i of p.block) assert.ok(!p.routes?.[i], `${name}: slot ${i} both blocks and runs a route`);
  }
});
test('playbook: every defense gives all 11 a job, once', () => {
  for (const [name, p] of Object.entries(DEFENSE_PLAYS)) {
    const jobs = [...p.rush, ...Object.keys(p.man).map(Number), ...Object.keys(p.zone).map(Number)];
    assert.deepEqual(jobs.sort((a, b) => a - b), [...Array(11).keys()], name);
  }
});
test('every play against every defense ends, inside 15 seconds, with a legal spot', () => {
  for (const o of Object.keys(OFFENSE_PLAYS)) for (const d of Object.keys(DEFENSE_PLAYS)) for (let seed = 0; seed < 5; seed++) {
    const r = runPlay(setup(o, d, seed));
    assert.ok(Number.isFinite(r.end) && r.seconds > 0 && r.seconds <= 15.1, `${o}/${d}: ${JSON.stringify(r)}`);
  }
});
test('the same seed plays the same play', () => {
  assert.deepEqual(runPlay(setup('mesh', 'zone', 7)), runPlay(setup('mesh', 'zone', 7)));
});
test('a player can steer the carrier and choose the receiver', () => {
  const p = createPlay(setup('slants', 'man', 3));
  for (let i = 0; i < 20; i++) stepPlay(p, { hold: true });
  stepPlay(p, { throwTo: 4 });
  assert.equal(p.air?.receiver.i, 4);
  // the same run twice: one carrier is left alone, the other is steered right
  const carried = (input) => {
    const r = createPlay(setup('insideLeft', 'man', 3));
    while (!r.carrier) stepPlay(r);
    for (let i = 0; i < 12; i++) stepPlay(r, input);
    return r.carrier.x;
  };
  assert.ok(carried({ move: [-1, 0] }) < carried(null) - 0.3);
});
test('a carrier who leaves the field is out of bounds', () => {
  const p = createPlay(setup('outsideLeft', 'deep', 2));
  while (!stepPlay(p, p.carrier ? { move: [1, 0] } : null)) { /* to the sideline, unless tackled first */ }
  assert.ok(p.done.outOfBounds ? Math.abs(p.holder.x) > HALF_WIDTH : p.done.end !== undefined);
});
test('ball flight: the throw and the receiver meet, and the ball comes down to catching height', () => {
  const where = (t) => [4 * t, 10];
  const { to, time } = intercept([0, -7], where);
  assert.ok(Math.hypot(to[0] - where(time)[0], to[1] - where(time)[1]) < 0.3);
  const f = flight([0, -7], to, time);
  assert.ok(Math.abs(ballAt(f, time)[1] - 2) < 1e-9 && ballAt(f, time / 2)[1] > 2);
});
test('whole games finish, and the same seed gives the same game', () => {
  const a = playGame(5), b = playGame(5);
  assert.equal(a.state.phase, 'over');
  assert.deepEqual([a.state.score, a.log.length], [b.state.score, b.log.length]);
});
test('balance stays near its targets over 60 games (wide limits, to catch a broken change)', () => {
  const got = measure(60);
  for (const [k, [lo, hi]] of Object.entries(TARGETS)) {
    const slack = k === 'unfinished games' ? 0 : Math.max((hi - lo) * 0.75, hi * 0.35);
    assert.ok(got[k] >= lo - slack && got[k] <= hi + slack, `${k}: ${got[k].toFixed(2)} (target ${lo} to ${hi})`);
  }
});
test('rushing the passer yourself helps, but does not sack him most of the time', () => {
  const none = sackRate({ n: 200 });
  for (const control of Object.values(MEN)) for (const way of ['straight', 'around']) {
    const got = sackRate({ control, way, n: 200 });
    assert.ok(got <= 0.3, `slot ${control} ${way}: ${got}`);
  }
  assert.ok(sackRate({ control: 4, n: 200 }) > none);
});
test('the keeper keeps the ball, and the draw hands off late', () => {
  const at = (name, seconds) => { const p = createPlay(setup(name, 'deep', 4)); while (p.t < seconds && !p.done) stepPlay(p); return p; };
  assert.equal(at('keeper', 0.7).carrier?.pos, 'QB');
  assert.equal(at('draw', 1.2).carrier, null);
  assert.equal(at('draw', 1.5).carrier?.pos, 'RB');
});
test('outside right and the draw gain ground more often than not', () => {
  const average = (name, defense) => {
    let sum = 0;
    for (let seed = 0; seed < 100; seed++) sum += runPlay(setup(name, defense, seed, 40)).end - 40;
    return sum / 100;
  };
  for (const d of ['man', 'zone', 'deep']) assert.ok(average('outsideRight', d) > 3, `outside right against ${d}`);
  assert.ok(average('draw', 'man') > 0, 'draw against man');
});
test('the line, not a receiver, takes the rushers during a draw fake', () => {
  const p = createPlay(setup('draw', 'zone', 2));
  for (let i = 0; i < 20; i++) stepPlay(p);
  for (const a of p.o) if (a.target && Math.abs(a.home[0]) > 6) assert.ok(!p.D.rush.includes(a.target.i), `slot ${a.i}`);
});
test('inside runs gain ground against a six-man rush, on both sides', () => {
  for (const name of ['insideLeft', 'insideRight']) {
    let sum = 0;
    for (let seed = 0; seed < 100; seed++) sum += runPlay(setup(name, 'blitz', seed, 40)).end - 40;
    assert.ok(sum / 100 > 0, `${name}: ${sum / 100}`);
  }
});
test('the keeper fake holds the linebackers, and the run is worth calling', () => {
  const at = (name) => { const p = createPlay(setup(name, 'zone', 4)); while (p.t < 1.2 && !p.done) stepPlay(p); return p; };
  const fooled = at('keeper');
  assert.ok(fooled.o[1].x > 3, 'the decoy runs left');
  assert.ok(fooled.d[5].x > -2.6, 'a linebacker goes with him');
  let sum = 0;
  for (let seed = 0; seed < 100; seed++) sum += runPlay(setup('keeper', 'zone', seed, 40)).end - 40;
  assert.ok(sum / 100 > 3, `keeper against zone: ${sum / 100}`);
});

test('the computer coach uses the whole playbook, and saves the run stopper for short yardage', () => {
  const rnd = forkRng(1, 'coach'), offense = new Set(), defense = new Set(), long = new Set();
  const state = (down, toGo) => ({ score: [0, 0], poss: 0, ballOn: 40, down, toGo, quarter: 1, clock: 600, timeouts: [3, 3], running: false });
  for (let i = 0; i < 2000; i++) {
    const down = 1 + (i % 3), toGo = 1 + (i % 12);
    offense.add(offenseCall(state(down, toGo), rnd));
    defense.add(defenseCall(state(down, toGo), rnd));
    long.add(defenseCall(state(down, 10), rnd));
  }
  assert.deepEqual([...offense].sort(), Object.keys(OFFENSE_PLAYS).sort());
  assert.deepEqual([...defense].sort(), Object.keys(DEFENSE_PLAYS).sort());
  assert.ok(!long.has('stuff'));
});
