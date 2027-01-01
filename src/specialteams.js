// Kickoffs, punts, field goals and extra points, played by all 22. Pure. The kicking side is "offense".
// Where a field goal goes is still decided by the kicker's odds (kicks.js); who gets to it, and every return, is played.
import { steer, chase, hold, carry, runReturn, contest, lock, nearest, dist, REACH, HALF_WIDTH } from './agents.js';
import { end, takeOver, setLoose } from './ending.js';
import { flight, gauss } from './ball.js';
import { fieldGoalDistance, fieldGoalOdds } from './kicks.js';
import { needPower, ACCURATE } from './meters.js';

const SPD = { K: 6.5, P: 6.5, H: 6, LS: 6, COV: 9.2, OL: 6.6, DL: 7.4, RET: 8.8, BLK: 7.8 };
const spread = (n, half) => Array.from({ length: n }, (_, i) => -half + (2 * half * i) / (n - 1));

const REACTION = 0.6; // seconds before the receiving side reads an onside kick

/** [job, x, z] for both sides, in yards from the ball. */
function formation(kind, ballOn, onside) {
  if (onside) {
    // a declared onside kick: everyone lines up close (6-1-1)
    return {
      offense: [['K', 0, -5], ...[-20, -16, -12, -8, -4, 4, 8, 12, 16, 20].map((x) => ['COV', x, -1])],
      defense: [...spread(6, 20).map((x) => ['BLK', x, 13]), ...spread(3, 14).map((x) => ['BLK', x, 18]), ['RET', -9, 30], ['RET', 9, 30]],
    };
  }
  if (kind === 'kickoff') {
    const line = 60 - ballOn, at = (y) => 100 - ballOn - y; // `y` is the receivers' own yard line
    return {
      offense: [['K', 0, -5], ...[-23, -18, -13, -8, -3.5, 3.5, 8, 13, 18, 23].map((x) => ['COV', x, line])],
      defense: [...spread(5, 20).map((x) => ['BLK', x, at(35)]), ...spread(4, 17).map((x) => ['BLK', x, at(32)]), ['RET', -9, at(6)], ['RET', 9, at(6)]],
    };
  }
  if (kind === 'punt') {
    return {
      offense: [['P', 0, -14], ['BLK', 1.5, -5.5], ['COV', 22, -1], ['COV', -22, -1], ['LS', 0, -0.9], ...[-6, -4.2, -2.1, 2.1, 4.2, 6].map((x) => ['OL', x, -1])],
      defense: [['RET', 0, Math.min(45, 108 - ballOn)], ['BLK', 22, 1.2], ['BLK', -22, 1.2], ['BLK', 3, 8], ...[-7, -4.8, -2.8, 0.8, 2.8, 4.8, 7].map((x) => ['DL', x, 1.1])],
    };
  }
  return {
    offense: [['K', 2.2, -10], ['H', 0, -8], ['LS', 0, -0.9], ...[-8, -6.4, -4.8, -3.2, -1.6, 1.6, 3.2, 4.8].map((x) => ['OL', x, -1])],
    defense: [['RET', 0, 7], ...[-9.5, -7.2, -5.6, -4, -2.4, -0.8, 0.8, 2.4, 4, 7.2].map((x) => ['DL', x, 1.1])],
  };
}

export function kickMen(kind, ballOn, teams, onside = false) {
  const f = formation(kind, ballOn, onside);
  return ['offense', 'defense'].flatMap((side) => f[side].map(([pos, x, z], i) => {
    const r = teams[side][i];
    return { side, i, pos, x, z, vx: 0, vz: 0, home: [x, z], r, top: SPD[pos] * (0.92 + 0.16 * r.speed), down: 0, blocker: null, engaged: null };
  }));
}

export function setupKick(p, { onside = false } = {}) {
  const rnd = p.rnd;
  p.onside = onside && p.kind === 'kickoff';
  p.kickAt = p.kind === 'kickoff' ? 0.8 : p.kind === 'punt' ? 1.55 + rnd() * 0.3 : 1.25 + rnd() * 0.15;
  p.kicker = p.o[0];
  p.holder = p.kind === 'kickoff' ? p.o[0] : p.kind === 'punt' ? p.o[0] : p.o[1];
}

function boot(p) {
  const { rnd, ballOn } = p, x = (w) => gauss(rnd) * w;
  p.holder = null;
  if (p.kind === 'kickoff') {
    p.clockFrom = null;
    if (p.onside) {
      for (const a of p.men) a.ready = true;
      // the cover men time their run so they are at full speed as the ball is kicked
      for (const a of p.o) if (a.pos === 'COV') a.vz = a.top;
      setLoose(p, { x: x(3), z: 1 }, [(rnd() - 0.5) * 8, 18 + rnd() * 4], 'defense');
      return;
    }
    const safetyKick = ballOn < 30;
    const yardLine = safetyKick ? 18 + x(6) : 7 + x(7.5); // the receivers' yard line where it comes down
    const wide = rnd() < 0.012;
    const to = [wide ? (rnd() < 0.5 ? -1 : 1) * (HALF_WIDTH + 3) : x(10), 100 - ballOn - Math.max(-9, yardLine)];
    p.kick = { f: flight([0, 0], to, 3.8 + rnd() * 0.5, 0.2), t: 0 };
    return;
  }
  if (p.kind === 'punt') {
    const long = 45.5 + x(5.5);
    const to = [x(11), long];
    p.kick = { f: flight([0, -13], to, 4.1 + rnd() * 0.5, 1), t: 0 };
    return;
  }
  // a person's kick is decided by their meter: enough power and straight enough
  if (p.aim) {
    const d = fieldGoalDistance(ballOn), far = p.aim.power >= needPower(d), straight = Math.abs(p.aim.accuracy) <= ACCURATE * (p.ease ?? 1);
    const side = (p.aim.accuracy / (ACCURATE * (p.ease ?? 1))) * 2.6; // the posts are about 3 yards either side of the middle
    // screen right is toward -x
    p.kick = { f: flight([0, -8], [-Math.max(-8, Math.min(8, side)), 100 - ballOn + (far ? 10 : 4)], 1.4 + d / 45, 0.2), t: 0, good: far && straight };
    return;
  }
  // field goal or try: the odds say whether it is on target; the ball is flown there
  const distance = fieldGoalDistance(ballOn), good = p.pat ? rnd() < 0.955 : rnd() < fieldGoalOdds(distance, p.kicker.r.skill);
  const short = !good && rnd() < Math.max(0, (distance - 52) * 0.04);
  const to = [good ? (rnd() - 0.5) * 5 : (rnd() < 0.5 ? -1 : 1) * (3.6 + rnd() * 3), 100 - ballOn + (short ? 6 : 10)];
  p.kick = { f: flight([0, -8], to, 1.4 + distance / 45, 0.2), t: 0, good };
}

/** A rusher who reaches the kick in time blocks it. */
function blocked(p) {
  if (p.kind === 'kickoff') return false;
  const spot = p.kind === 'punt' ? p.o[0] : p.o[1];
  const x = p.t >= p.kickAt - 0.1 ? p.d.find((m) => !m.blocker && m.down <= 0 && dist(m, spot) < 1.4) : null;
  const tipped = p.t >= p.kickAt && p.rnd() < (p.kind === 'punt' ? 0.004 : 0.012);
  if (!x && !tipped) return false;
  if (p.kind === 'punt' && !x) return false;
  p.blocked = true;
  setLoose(p, { x: spot.x, z: spot.z }, [(p.rnd() - 0.5) * 8, -4 - p.rnd() * 6], 'offense');
  return true;
}

/** The kick comes down. */
function lands(p) {
  const [x, z] = p.kick.f.to, yard = p.ballOn + z; // `yard` in the kickers' frame: 100 is the receivers' goal line
  if (p.kind === 'fieldgoal') {
    const good = p.kick.good;
    p.done = { type: p.pat ? 'pat' : 'fieldgoal', good, end: p.ballOn, seconds: Math.min(5, Math.round(p.t * 10) / 10) };
    return;
  }
  p.kick = null; p.landed = true;
  const ret = nearest(p.d.filter((m) => m.pos === 'RET'), { x, z });
  const there = ret && Math.hypot(ret.x - x, ret.z - z) < 2.5;
  if (p.kind === 'kickoff') {
    p.clockFrom = p.t;
    for (const a of p.men) a.ready = true;
    if (Math.abs(x) > HALF_WIDTH) return void (p.done = { type: 'kickoff', outOfBounds: true, end: 60, seconds: 0 });
    if (100 - yard > 20) return void (p.done = { type: 'kickoff', outOfBounds: true, end: 60, seconds: 0 }); // short of the landing zone
    if (yard >= 100 && (yard > 104 || !there || p.rnd() < 0.4)) {
      p.done = { type: 'kickoff', touchback: 'air', end: 100, seconds: 0 };
      return;
    }
    if (there) { ret.x = x; ret.z = z; takeOver(p, ret); return; }
    setLoose(p, { x, z }, [0, 3], 'defense');
    return;
  }
  // punt
  if (Math.abs(x) > HALF_WIDTH) return void (p.done = { type: 'punt', end: Math.min(99, yard), outOfBounds: true, seconds: Math.round(p.t * 10) / 10 });
  const bounce = yard + p.rnd() * 9 - 2;
  if (yard >= 100) return void (p.done = { type: 'punt', end: 100, touchback: true, seconds: Math.round(p.t * 10) / 10 });
  if (!there || yard > 90) {
    // left to bounce: downed by the kickers, or through the end zone
    p.done = bounce >= 100 ? { type: 'punt', end: 100, touchback: true, seconds: Math.round(p.t * 10) / 10 } : { type: 'punt', end: Math.round(bounce * 10) / 10, seconds: Math.round(p.t * 10) / 10 };
    return;
  }
  ret.x = x; ret.z = z;
  const close = p.o.some((a) => dist(a, ret) < 5);
  if (close && p.rnd() < 0.75) return void (p.done = { type: 'punt', end: Math.round(yard * 10) / 10, fairCatch: true, seconds: Math.round(p.t * 10) / 10 });
  takeOver(p, ret);
}

/** One step of a kicking play before anyone has the ball to run with. */
export function moveKick(p, dt) {
  const inAir = !!p.kick, kicked = p.t >= p.kickAt;
  if (!kicked && !p.loose && blocked(p)) return;
  if (kicked && !inAir && !p.loose && !p.done) { if (p.kind !== 'kickoff' && blocked(p)) return; boot(p); }
  if (p.done) return;
  const spot = p.kick ? { x: p.kick.f.to[0], z: p.kick.f.to[1] } : null;

  for (const a of p.men) {
    if (a.down > 0) { a.vx *= 0.8; a.vz *= 0.8; continue; }
    if (p.loose) { if (!a.blocker && (a.ready || p.kind !== 'kickoff') && p.loose.t > (p.onside && a.side === 'defense' ? REACTION : 0.1)) steer(a, p.loose.x, p.loose.z, dt); continue; }
    if (a.engaged || a.blocker) continue;
    if (p.kind === 'kickoff') {
      // only the kicker and the returners may move until the ball comes down (6-1-3)
      if (spot && a.pos === 'RET') steer(a, spot.x + (a.i % 2 ? 3 : 0) * (Math.abs(a.x - spot.x) > 6 ? 1 : 0), spot.z, dt, { ease: true });
      else if (a === p.kicker && !p.kick) steer(a, 0, 1, dt, { speed: 5 });
      else { a.vx = 0; a.vz = 0; }
      continue;
    }
    if (a.side === 'offense') {
      if (a.pos === 'COV' && kicked) steer(a, spot?.x ?? a.x, spot?.z ?? a.z + 20, dt);
      else if (a.pos === 'OL' || a.pos === 'LS' || a.pos === 'BLK') {
        const x = nearest(p.d.filter((m) => !m.blocker && m.pos === 'DL'), a);
        if (x && dist(a, x) < (kicked ? REACH : 2.6)) lock(a, x); // protectors get their hands on a rusher at the snap
        else if (kicked && p.kind === 'punt') steer(a, spot?.x ?? a.x, spot?.z ?? a.z + 20, dt, { speed: a.top * 0.95 });
        else if (x && dist(a, x) < 4) chase(a, x, dt); else hold(a, dt);
      } else if (a === p.kicker && p.kind === 'fieldgoal' && !kicked) steer(a, 0.4, -8.6, dt, { speed: 4 });
      else hold(a, dt);
    } else if (a.pos === 'DL') {
      if (!kicked) chase(a, p.kind === 'punt' ? p.o[0] : p.o[1], dt);
      else if (spot && p.kind === 'punt') steer(a, spot.x, spot.z - 8, dt, { speed: a.top * 0.7 });
      else hold(a, dt);
    } else if (a.pos === 'RET') { if (spot) steer(a, spot.x, spot.z, dt, { ease: true }); else hold(a, dt); }
    else {
      const x = nearest(p.o.filter((m) => m.pos === 'COV' && !m.blocker), a);
      if (x && dist(a, x) < REACH) lock(a, x); else if (x) chase(a, x, dt); else hold(a, dt);
    }
  }
  for (const a of p.men) if (a.engaged) contest(p, a, a.engaged, dt);
  if (p.kick) { p.kick.t += dt; if (p.kick.t >= p.kick.f.time) lands(p); }
}

export { runReturn, carry, end, gauss };
