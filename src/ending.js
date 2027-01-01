// How a play finishes, and how the ball changes hands during one. Pure.
import { dist, flag, lock, unlock, TUNE, REACH, DIVE, HALF_WIDTH } from './agents.js';

const tenth = (v) => Math.round(v * 10) / 10;

/** The play is dead. `man` holds the ball, or is nearest to where it lies. `extra` adds to the result. */
export function end(p, man, extra = {}) {
  const yard = tenth(p.ballOn + man.z), seconds = tenth(p.t - (p.clockFrom ?? 0));
  let r;
  if (p.kind === 'kickoff') {
    r = { type: 'kickoff', end: yard, seconds, td: man.side === 'defense' && yard <= 0, recovered: man.side === 'offense' };
    if (man.side === 'defense' && yard >= 100) r.touchback = p.landed ? 'bounce' : 'air';
  } else if (p.kind === 'punt') {
    r = { type: 'punt', end: yard, seconds, td: man.side === 'defense' && yard <= 0, touchback: man.side === 'defense' && yard >= 100, recovered: man.side === 'offense' && !!p.muffed, blocked: !!p.blocked };
  } else if (p.kind === 'fieldgoal') {
    r = { type: p.pat ? 'pat' : 'fieldgoal', good: false, end: yard, seconds: Math.min(5, seconds), returned: true, td: man.side === 'defense' && yard <= 0, blocked: true };
  } else if (p.turnover) {
    r = { type: p.passed ? 'pass' : 'run', turnover: p.turnover, end: yard, seconds, td: yard <= 0 };
  } else {
    const sack = p.O.type === 'pass' && man === p.o[0] && !p.passed && man.z < 0;
    r = { type: sack ? 'sack' : p.caught ? 'pass' : p.O.type === 'pass' ? 'run' : p.O.type, end: yard, seconds, ...(p.caught ? { target: p.caught.target, air: p.caught.z } : {}) };
  }
  Object.assign(r, extra);
  // on a kickoff or punt `outOfBounds` means the kick itself went out; a runner stepping out is just the end of the return
  if (p.returning && (p.kind === 'kickoff' || p.kind === 'punt')) delete r.outOfBounds;
  if (p.foul) r.foul = p.foul;
  p.done = r;
}

/** The ball is now `man`'s, and everyone plays it as a return. */
export function takeOver(p, man) {
  for (const a of p.men) unlock(a);
  p.loose = null; p.air = null; p.kick = null;
  p.holder = p.carrier = man; p.returning = true; p.caughtAt = p.t;
}

/** The ball is on the ground at `spot`, moving at `v`. `lostBy` is the side that had it. */
export function setLoose(p, spot, v, lostBy) {
  for (const a of p.men) unlock(a);
  p.holder = p.carrier = null; p.air = null; p.kick = null; p.returning = false;
  p.loose = { x: spot.x, z: spot.z, vx: v[0], vz: v[1], t: 0, lostBy };
}

/** The loose ball rolls; the first player to reach it gets it. */
export function stepLoose(p, dt) {
  const b = p.loose;
  b.t += dt; b.x += b.vx * dt; b.z += b.vz * dt; b.vx *= 0.95; b.vz *= 0.95;
  const reach = p.men.filter((a) => a.down <= 0 && dist(a, b) < 0.9 && !(p.onside && a.side === 'offense' && b.z < 10));
  if (b.t > 0.35 && reach.length && p.rnd() < 0.5) return recover(p, reach[Math.floor(p.rnd() * reach.length)]);
  if (Math.abs(b.x) > HALF_WIDTH || b.t > 6 || p.ballOn + b.z > 110 || p.ballOn + b.z < -10) {
    // out of play or nobody fell on it: it stays with the side that had it
    const owner = p.men.find((a) => a.side === b.lostBy);
    if (p.onside) return end(p, { side: 'defense', z: b.z }, { outOfBounds: true });
    return end(p, { ...owner, z: b.z }, p.kind === 'scrimmage' ? {} : { outOfBounds: Math.abs(b.x) > HALF_WIDTH });
  }
  return null;
}

function recover(p, man) {
  const spot = p.loose;
  man.x = spot.x; man.z = spot.z;
  const mine = man.side === 'offense';
  if (p.kind === 'scrimmage') {
    if (mine) { p.loose = null; p.holder = man; return end(p, man); }
    p.turnover = 'fumble'; return takeOver(p, man);
  }
  if (p.kind === 'kickoff') {
    if (mine) { p.loose = null; return end(p, man, { recovered: true }); }
    return takeOver(p, man);
  }
  // a blocked or fumbled punt or field goal
  if (mine) {
    p.loose = null;
    if (p.muffed) return end(p, man);
    if (p.pat) return end(p, man, { td: false }); // a blocked try kept by the kickers is simply no good
    const seconds = tenth(p.t); // kept by the kickers behind the line: it counts as a run
    p.done = { type: 'run', end: tenth(p.ballOn + man.z), seconds, blocked: true };
    return p.done;
  }
  return takeOver(p, man);
}

/** Opponents close enough try to bring the carrier down. */
export function tackles(p) {
  const c = p.holder;
  if (!c || c !== p.carrier && c !== p.o[0]) return;
  for (const x of p.men) {
    if (x.side === c.side || x.down > 0 || x.blocker || x.engaged || dist(x, c) > (x.dive > 0 ? DIVE.reach : REACH)) continue;
    const speed = Math.hypot(c.vx, c.vz), headOn = speed > 0.5 ? Math.max(0, -((c.vx * (c.x - x.x) + c.vz * (c.z - x.z)) / (speed * (dist(x, c) || 1)))) : 1;
    const passer = p.kind === 'scrimmage' && c === p.o[0] && !p.passed && c.z < 0;
    let odds = TUNE.tackle + (x.r.skill - c.r.power) * 0.35 + headOn * 0.1 - Math.max(0, speed - 6) * 0.025 + (passer ? 0.1 : 0);
    if (p.rnd() < odds) {
      if (!passer) c.z += (c.side === 'offense' ? 1 : -1) * (0.2 + c.r.power * 0.6); else c.z -= 0.3;
      if (p.kind === 'scrimmage' && !p.returning && p.rnd() < TUNE.roughness) flag(p, 'roughness', 'def', c.z);
      // fumbles: from scrimmage and on kickoff and punt returns, not while returning a turnover or a blocked kick
      const canFumble = p.kind === 'scrimmage' ? !p.returning : p.kind !== 'fieldgoal' && !p.blocked;
      if (canFumble && !p.friendly && p.rnd() < TUNE.fumble * (1.4 - c.r.skill)) {
        if (p.kind === 'punt') p.muffed = true;
        c.down = 1.2;
        return setLoose(p, c, [(p.rnd() - 0.5) * 9, (p.rnd() - 0.5) * 9], c.side);
      }
      return end(p, c);
    }
    x.down = 1.1; x.dive = 0; c.vx *= 0.7; c.vz *= 0.7; // broken tackle
  }
  return null;
}
export { lock };
