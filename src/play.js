// The live play: 22 agents and their contact. Pure, fixed step, seeded. No rigid bodies: ratings and leverage decide blocks;
// speed, angle and ratings decide tackles. Yards from the ball: x toward the offense's left, z downfield.
// Scrimmage plays are here; kicks are in specialteams.js, the players' common moves in agents.js, how a play ends in ending.js.
import { FORMATIONS } from './playbook.js';
import { OFFENSE_PLAYS, DEFENSE_PLAYS, route } from './plays.js';
import { ballAt, gauss, intercept, passTime } from './ball.js';
import { tolerance } from './meters.js';
import { STEP, HALF_WIDTH, REACH, DIVE, TUNE, steer, chase, carry, contest, lock, unlock, nearest, dist, runReturn, flag } from './agents.js';
import { end, takeOver, stepLoose, tackles } from './ending.js';
import { kickMen, setupKick, moveKick } from './specialteams.js';

export { STEP, HALF_WIDTH, DIVE, TUNE };

// Top speed (yards a second) by the job, before the player's own rating.
const SPEED = { QB: 7.2, RB: 9.3, WR: 9.6, TE: 8.4, LT: 6.2, LG: 6.1, C: 6.1, RG: 6.1, RT: 6.2, DE: 7.6, DT: 6.8, LB: 8.4, NB: 9.3, CB: 9.5, S: 9.2 };

/** Ratings, 0 to 1, for one side: seeded, so a team is the same every game. */
export function ratings(rnd) {
  return Array.from({ length: 11 }, () => ({ speed: 0.3 + rnd() * 0.5, power: 0.3 + rnd() * 0.5, skill: 0.3 + rnd() * 0.5 }));
}

/**
 * Set up a play. `rnd` is the game's stream. `ballOn` is yards from the offense's goal line, used for the goal lines.
 * `teams` = { offense: ratings, defense: ratings }.
 */
export function createPlay({ offense, defense, ballOn = 25, teams, rnd, fouls = true }) {
  const O = OFFENSE_PLAYS[offense], D = DEFENSE_PLAYS[defense];
  if (!O || !D) throw new Error(`unknown play: ${offense} / ${defense}`);
  const agent = (side, [pos, x, z], i) => {
    const r = teams[side][i];
    return { side, i, pos, x, z, vx: 0, vz: 0, home: [x, z], r, top: SPEED[pos] * (0.92 + 0.16 * r.speed), down: 0, blocker: null, engaged: null, way: 0 };
  };
  const men = [...FORMATIONS.offense.slots.map((s, i) => agent('offense', s, i)), ...FORMATIONS.defense.slots.map((s, i) => agent('defense', s, i))];
  const o = men.slice(0, 11), d = men.slice(11);
  for (const [i, [x, z]] of Object.entries(O.align ?? {})) { Object.assign(o[i], { x, z, home: [x, z] }); }
  for (const [i, name] of Object.entries(O.routes ?? {})) o[i].route = route(name, o[i].home[0]).map(([dx, dz]) => [o[i].home[0] + dx, o[i].home[1] + dz]);
  return {
    kind: 'scrimmage', O, D, rnd, ballOn, o, d, men, fouls, foul: null, t: 0, done: null, loose: null, returning: false,
    carrier: null, holder: o[0], air: null, handoff: O.type === 'run' ? O.handoff ?? 0.55 : null,
    reaction: 0.3 + rnd() * 0.25, readAt: 1.5 + rnd() * 0.5,
  };
}

/**
 * Set up a kickoff, punt, field goal or try. `ballOn` is the kick-off yard line or the line of scrimmage. `teams.offense` is
 * the kicking side.
 */
export function createKick({ kind, ballOn, teams, rnd, onside = false, pat = false, fouls = true }) {
  const men = kickMen(kind, ballOn, teams, onside && kind === 'kickoff');
  const p = { kind, pat, ballOn, rnd, fouls, foul: null, men, o: men.slice(0, 11), d: men.slice(11), t: 0, done: null, carrier: null, holder: null, air: null, loose: null, kick: null, returning: false };
  setupKick(p, { onside });
  return p;
}

function runRoute(a, dt) {
  const way = a.route[a.way];
  if (Math.hypot(way[0] - a.x, way[1] - a.z) < 0.9 && a.way < a.route.length - 1) a.way++;
  steer(a, ...a.route[a.way], dt, { ease: a.way === a.route.length - 1 });
}

/** A person coming at the passer from outside the called rush, while the ball is still in the passer's hand. */
const extraRusher = (p) => (p.O.type === 'pass' && !p.passed && !p.carrier ? p.d.find((x) => x.fighting && !p.D.rush.includes(x.i) && x.down <= 0 && x.z < TUNE.seeRush) : null);

/** Lined up out wide: a receiver, not a lineman. */
const wide = (a) => Math.abs(a.home[0]) > 6;

const INSIDE = 4; // a run aimed this close to the ball, in yards, goes up the middle

/** Match free blockers to free defenders, closest pair first. */
function pairUp(p, taken, busy) {
  const pairs = [];
  for (const a of p.o) {
    if (!p.O.block.includes(a.i) || a.engaged || a.down > 0) continue;
    for (const x of p.d) {
      if (taken.has(x) || x.blocker || x.down > 0 || dist(a, x) >= 9) continue;
      pairs.push([dist(a, x) + Math.abs(a.x - x.x) * 1.2 - (p.D.rush.includes(x.i) ? 1.5 : 0), a, x]);
    }
  }
  for (const [, a, x] of pairs.sort((q, r) => q[0] - r[0])) {
    if (busy.has(a) || taken.has(x)) continue;
    a.target = x; taken.add(x); busy.add(a);
  }
}

/** Each blocker takes one man: the rusher or nearest threat that nobody else has. */
function pickBlocks(p) {
  const taken = new Set(p.o.map((a) => a.engaged).filter(Boolean));
  const extra = extraRusher(p);
  if (extra) taken.add(extra);
  p.picking = null;
  const busy = new Set(); // blockers who found a man this step
  const faking = p.O.draw && !p.carrier; // a draw looks like a pass until the handoff
  // up the middle, the nearest pairs go together first: taken in turn, the last lineman was left a man across the field
  const inside = p.O.type === 'run' && !faking && Math.abs(p.O.gap) < INSIDE;
  if (inside) pairUp(p, taken, busy);
  for (const a of inside ? [] : p.o) {
    if (!p.O.block.includes(a.i) || a.engaged || a.down > 0) continue;
    let best = null, score = Infinity;
    for (const x of p.d) {
      if (taken.has(x) || x.blocker || x.down > 0) continue;
      const rushes = p.D.rush.includes(x.i);
      if (p.O.type === 'pass' && !rushes) continue;
      if (faking && rushes === wide(a)) continue; // the line takes the rushers, the receivers the rest
      const s = dist(a, x) + Math.abs(a.x - x.x) * 1.2 - (rushes ? 1.5 : 0);
      if (s < score && dist(a, x) < 9) { score = s; best = x; }
    }
    if (!best) continue;
    a.target = best; taken.add(best); busy.add(a);
  }
  // the line has its men; whoever is left over gets in the way of the extra one
  if (extra && !extra.blocker) {
    const qb = p.o[0], mid = { x: (extra.x + qb.x) / 2, z: (extra.z + qb.z) / 2 };
    const a = nearest(p.o.filter((m) => p.O.block.includes(m.i) && !m.engaged && !busy.has(m)), mid);
    if (a) { a.target = extra; p.picking = a; }
  }
}

function moveOffense(p, dt, input) {
  const qb = p.o[0];
  pickBlocks(p);
  for (const a of p.o) {
    if (a.down > 0) { a.vx *= 0.8; a.vz *= 0.8; continue; }
    if (a === p.carrier) { carry(p, a, dt, input); continue; }
    if (a.i === p.O.fake?.man) { steer(a, ...p.O.fake.to, dt); continue; }
    if (a.engaged) continue;
    if (p.O.block.includes(a.i)) {
      const x = a.target;
      if (x && !x.blocker && x.down <= 0) {
        if (dist(a, x) < REACH) { lock(a, x); continue; }
        // against a person, the blocker stays on the line from the passer to him, where going round costs the most
        if (p.O.type === 'pass' && x.fighting) { // The spare man goes out to meet an extra rusher.
          const d = dist(x, qb) || 1, stand = a === p.picking ? d - Math.min(1.5, d / 2) : Math.min(TUNE.guard, d - 0.6); steer(a, qb.x + ((x.x - qb.x) / d) * stand, qb.z + ((x.z - qb.z) / d) * stand, dt); continue; }
        // pass sets drop back and meet the rusher; run blockers go to him
        if (p.O.type === 'pass' || (p.O.draw && !p.carrier && !wide(a))) steer(a, (x.x + qb.x * 0.5) / 1.5, (x.z + qb.z) / 2, dt, { speed: a.top * 0.75 });
        else chase(a, x, dt);
      } else steer(a, a.x, p.carrier ? p.carrier.z + 4 : a.home[1], dt, { speed: a.top * 0.5 });
      continue;
    }
    // he times his run to meet the ball instead of running through the spot
    if (p.air?.receiver === a) { const [tx, tz] = p.air.aim ?? p.air.f.to, left = Math.max(0.1, p.air.f.time - p.air.t); steer(a, tx, tz, dt, { speed: Math.min(a.top, Math.hypot(tx - a.x, tz - a.z) / left) }); continue; }
    if (p.carrier) { const x = nearest(p.d, a); if (x) chase(a, x, dt); continue; }
    if (a.route) runRoute(a, dt);
    else if (a === qb && !p.air) {
      // drop back to seven yards, sliding away from the nearest rusher
      const x = nearest(p.d.filter((m) => !m.blocker && p.D.rush.includes(m.i)), qb);
      const away = x && dist(x, qb) < 3.5 ? Math.sign(qb.x - x.x) * 2 : 0;
      steer(qb, qb.home[0] + away, p.O.type === 'run' && !p.O.draw ? qb.home[1] : -7, dt, { speed: 4.5, ease: true });
    } else if (p.O.draw && a.i === p.O.carrier) steer(a, ...a.home, dt, { ease: true }); // he waits for the fake
    else if (p.O.type === 'run' && a.i === p.O.carrier) steer(a, qb.x, qb.z + 0.3, dt, { speed: a.top * 0.7 });
    else steer(a, a.x, a.z, dt);
  }
}

/** The free defender nearest the ball, or nearest where a thrown ball will land. `skip` leaves one man out, to switch off him. */
export function nearestDefender(p, skip) {
  const [x, z] = p.air ? p.air.f.to : [ballPosition(p)[0], ballPosition(p)[2]];
  const free = p.d.filter((m) => m.i !== skip && m.down <= 0 && !m.blocker);
  return nearest(free.length ? free : p.d, { x, z })?.i ?? p.d[4].i;
}

/** The defender a person is steering. Returns false when he is left to play on his own. */
function steerControlled(p, x, dt, input) {
  x.fighting = !!input.move;
  if (x.blocker) return false;
  const c = p.carrier ?? p.holder;
  if (input.dive && !(x.dive > 0) && c) {
    // a lunge at the ball carrier: a longer reach for a moment, and on the ground if it misses
    x.dive = DIVE.time;
    const dx = c.x - x.x, dz = c.z - x.z, d = Math.hypot(dx, dz) || 1;
    x.vx = (dx / d) * x.top * DIVE.burst; x.vz = (dz / d) * x.top * DIVE.burst;
  }
  if (x.dive > 0) return true;
  if (!input.move) return false;
  // there is no running through a blocker's body: it costs most of his speed
  const crowded = p.kind === 'scrimmage' && p.o.some((a) => a.down <= 0 && p.O.block.includes(a.i) && dist(a, x) < TUNE.body);
  steer(x, x.x + input.move[0] * 10, x.z + input.move[1] * 10, dt, { speed: x.top * (crowded ? TUNE.squeeze : 1) });
  return true;
}

const FOOLED = [4, 5, 9, 10]; // defensive slots: both linebackers and both safeties

function moveDefense(p, dt, input) {
  const qb = p.o[0], seen = p.t > p.reaction;
  for (const x of p.d) {
    if (x.down > 0) { x.vx *= 0.8; x.vz *= 0.8; continue; }
    if (input?.control !== x.i) x.fighting = false;
    else if (steerControlled(p, x, dt, input)) continue;
    if (x.blocker) continue;
    // a fake takes the linebackers and safeties with it for a moment, unless they were sent to rush
    if (p.t < p.O.fake?.seconds && FOOLED.includes(x.i) && !p.D.rush.includes(x.i)) { if (seen) chase(x, p.o[p.O.fake.man], dt); continue; }
    if (p.carrier && (seen || p.carrier !== qb) && p.t > (p.caughtAt ?? p.handedAt ?? 0) + 0.15) { chase(x, p.carrier, dt); continue; }
    // defenders break on a thrown ball only after they have seen it
    if (p.air && p.t > p.thrownAt + TUNE.breakDelay) { if (dist(x, { x: p.air.f.to[0], z: p.air.f.to[1] }) < 14) steer(x, ...p.air.f.to, dt); else steer(x, x.x, x.z, dt); continue; }
    if (p.D.rush.includes(x.i)) { chase(x, p.holder ?? qb, dt); continue; }
    if (!seen) continue;
    const man = p.D.man[x.i];
    if (man !== undefined) {
      const a = p.o[man], lead = 0.18 + 0.2 * x.r.skill;
      // on a draw the runner looks like he is staying in to block
      if (p.O.block.includes(man) || (p.O.draw && !p.carrier && man === p.O.carrier)) steer(x, a.x, Math.max(4, a.z + 4), dt, { speed: x.top * 0.7, ease: true });
      else {
        steer(x, a.x + a.vx * lead, a.z + a.vz * lead + Math.max(0.4, 2.5 - p.t), dt);
        if (p.O.type === 'pass' && !p.air && !p.passed && dist(x, a) < 1 && p.rnd() < TUNE.defHolding * dt) flag(p, 'defHolding', 'def', a.z);
      }
    } else {
      // a zone defender holds his spot and leans toward the closest receiver near it
      const [zx, zz] = p.D.zone[x.i] ?? x.home;
      const deep = zz > 14;
      const near = nearest(p.o.filter((m) => m.route && Math.hypot(m.x - zx, m.z - zz) < (deep ? 14 : 8)), x);
      steer(x, near ? (zx + near.x * 2) / 3 : zx, near ? (deep ? Math.max(zz, near.z + 6) : (zz + near.z * 2) / 3) : zz, dt, { ease: true });
    }
  }
}

/** Where a route runner will be `t` seconds from now: along his waypoints, from the speed he has now. */
export function alongRoute(a, t) {
  let x = a.x, z = a.z, way = a.way, v = Math.hypot(a.vx, a.vz);
  for (let left = t; left > 1e-6; left -= 0.1) {
    const dt = Math.min(0.1, left);
    v = Math.min(a.top, v + 11 * dt);
    let dx = a.route[way][0] - x, dz = a.route[way][1] - z, d = Math.hypot(dx, dz);
    if (d < 0.9 && way < a.route.length - 1) { way++; dx = a.route[way][0] - x; dz = a.route[way][1] - z; d = Math.hypot(dx, dz); v *= 0.8; } // the cut costs speed
    const go = way === a.route.length - 1 ? Math.min(v * dt, d) : v * dt;
    if (d > 1e-6) { x += (dx / d) * go; z += (dz / d) * go; }
  }
  return [x, z];
}

/** How open a receiver is: yards to the nearest defender where the ball would arrive. */
export function openness(p, a) {
  const qb = p.o[0], where = (t) => alongRoute(a, t);
  const { to, time } = intercept([qb.x, qb.z], where, qb.r.power);
  const spot = { x: to[0], z: to[1] };
  const gap = p.d.reduce((g, x) => Math.min(g, Math.max(0, dist(x, spot) - (x.blocker || x.down > 0 ? 0 : x.top * Math.max(0, time - 0.3) * 0.5))), 20);
  return { a, to, time, gap, depth: to[1], far: Math.hypot(to[0] - qb.x, to[1] - qb.z) };
}

function throwTo(p, choice, power) {
  const qb = p.o[0], pressure = p.d.some((x) => !x.blocker && x.down <= 0 && dist(x, qb) < 2.6);
  const spread = (TUNE.spread + choice.far * 0.028 + Math.max(0, choice.far - 18) * 0.09) * (1.5 - qb.r.skill) * (pressure ? 1.7 : 1) * (Math.hypot(qb.vx, qb.vz) > 3 ? 1.3 : 1);
  const to = [choice.to[0] + gauss(p.rnd) * spread, choice.to[1] + gauss(p.rnd) * spread];
  // a person chooses how hard to throw: outside the tolerance the ball lands that much short or long
  let time = choice.time, aim = null;
  const err = power === undefined ? 0 : power - choice.far;
  const over = Math.abs(err) - tolerance(choice.far, p.ease);
  if (power !== undefined && over > 0) {
    const ux = (choice.to[0] - qb.x) / (choice.far || 1), uz = (choice.to[1] - qb.z) / (choice.far || 1);
    aim = choice.to; // the receiver runs his route to where it should have gone
    to[0] += ux * Math.sign(err) * over; to[1] += uz * Math.sign(err) * over;
    time = passTime(Math.hypot(to[0] - qb.x, to[1] - qb.z), qb.r.power);
  }
  p.thrownAt = p.t;
  p.air = { f: { from: [qb.x, qb.z], to, time, height: 2, vy: (10.73 * time) / 2 }, t: 0, receiver: choice.a, from: qb, aim };
  p.holder = null; p.passed = true;
}

function quarterback(p, input) {
  const qb = p.o[0];
  if (p.carrier || p.air || p.O.type !== 'pass' || qb.down > 0) return;
  const receivers = p.o.filter((a) => a.route);
  if (input?.throwTo !== undefined) { const a = receivers.find((m) => m.i === input.throwTo); if (a) throwTo(p, openness(p, a), input.power); return; }
  const rush = nearest(p.d.filter((x) => !x.blocker), qb), pressed = rush && dist(rush, qb) < 2.4;
  if (input?.hold || p.t < (pressed ? TUNE.readAt - 0.4 : p.readAt + TUNE.readAt - 1.5)) return;
  const need = pressed ? 0.6 : p.t > 2.8 ? TUNE.needOpen * 0.55 : TUNE.needOpen;
  // an open man past the sticks is worth most; a long throw has to be much more open
  const value = (c) => Math.min(c.gap, 4) + Math.min(c.depth, 14) * TUNE.depthValue - Math.max(0, c.far - 16) * 0.14 - (c.depth < 1 ? 1.2 : 0);
  const open = receivers.map((a) => openness(p, a)).filter((c) => c.gap >= need && c.far < 50).sort((a, b) => value(b) - value(a));
  if (open.length) { throwTo(p, open[0]); return; }
  if (p.t > 4.2) { p.carrier = qb; p.holder = qb; p.caughtAt = p.t; } // nobody open: run for it
}

function arrive(p) {
  const { f, receiver, from } = p.air, spot = { x: f.to[0], z: f.to[1] };
  p.air = null;
  const off = receiver.down > 0 ? 99 : dist(receiver, spot);
  const rivals = p.d.filter((x) => x.down <= 0 && !x.blocker && dist(x, spot) < 1.8).sort((a, b) => dist(a, spot) - dist(b, spot));
  const x = rivals[0], near = x ? dist(x, spot) : 9;
  const out = Math.abs(spot.x) > HALF_WIDTH || p.ballOn + spot.z > 110;
  const dead = () => { p.done = { type: 'pass', end: p.ballOn, incomplete: true, seconds: p.t, target: receiver.i, ...(p.foul ? { foul: p.foul } : {}) }; };
  if (out || (off > 2.6 && near > 1.2)) return dead();
  // a defender on the receiver's back sometimes gets there early
  if (x && near < 1.4 && off < 2 && p.rnd() < TUNE.interference) { flag(p, 'interference', 'def', Math.min(spot.z, 100 - p.ballOn + 1)); return dead(); }
  if (!p.friendly && x && near < off + 0.4 && p.rnd() < TUNE.pick + 0.1 * x.r.skill) return intercepted(p, x, spot);
  let odds = TUNE.catch - Math.max(0, off - 0.8) * 0.28 - (x ? Math.max(0, 1.8 - near) * 0.27 : 0) + (receiver.r.skill - 0.55) * 0.15;
  odds -= Math.max(0, Math.hypot(f.to[0] - f.from[0], f.to[1] - f.from[1]) - 14) * 0.012; // a long ball is harder to hold
  if (p.friendly) odds += 0.2; // the starter game is kind to a catch
  if (p.rnd() < odds) return complete(p, receiver, spot);
  return dead();
}

function complete(p, man, spot) {
  man.x = spot.x; man.z = spot.z; p.holder = p.carrier = man; p.caughtAt = p.t; p.caught = { z: spot.z, target: man.i };
  if (p.ballOn + man.z >= 100) end(p, man);
}

/** A defender catches it and runs it back. Deep in his own end zone he may just kneel. */
function intercepted(p, man, spot) {
  man.x = spot.x; man.z = spot.z; p.turnover = 'interception';
  takeOver(p, man);
  if (p.ballOn + man.z >= 100 && (p.ballOn + man.z > 103 || p.rnd() < 0.7)) end(p, man, { end: 100 });
}

/** Advance one step. Returns the result once the play is over, else null. `input` = { move: [x, z], throwTo, power, hold }. */
export function stepPlay(p, input = null) {
  if (p.done) return p.done;
  const dt = STEP;
  p.t += dt;
  const scrimmage = p.kind === 'scrimmage';
  if (scrimmage && p.handoff !== null && p.t >= p.handoff && !p.carrier && !p.loose && !p.returning) {
    const back = p.o[p.O.carrier];
    p.holder = p.carrier = back; p.handedAt = p.t;
  }
  if (p.returning) { runReturn(p, dt, input); for (const a of p.men) if (a.engaged) contest(p, a, a.engaged, dt); }
  else if (!scrimmage) moveKick(p, dt);
  else if (p.loose) for (const a of p.men) { if (a.down <= 0) steer(a, p.loose.x, p.loose.z, dt); else { a.vx *= 0.8; a.vz *= 0.8; } }
  else {
    moveOffense(p, dt, input);
    moveDefense(p, dt, input);
    for (const a of p.o) if (a.engaged) contest(p, a, a.engaged, dt);
  }
  if (p.done) return p.done;
  for (const a of p.men) { a.down = Math.max(0, a.down - dt); a.x += a.vx * dt; a.z += a.vz * dt; }
  if (scrimmage && !p.returning && !p.loose) {
    quarterback(p, input);
    if (p.air) { p.air.t += dt; if (p.air.t >= p.air.f.time) arrive(p); }
  }
  if (p.done) return p.done;
  if (p.loose) stepLoose(p, dt);
  const c = p.holder;
  if (!p.done && c && (c === p.carrier || (scrimmage && c === p.o[0]))) {
    const yard = p.ballOn + c.z;
    if (c === p.carrier && (c.side === 'offense' ? yard >= 100 : yard <= 0)) end(p, c);
    else if (Math.abs(c.x) > HALF_WIDTH) end(p, c, { outOfBounds: true });
    else tackles(p);
  }
  // a dive that reached nobody ends on the grass
  for (const x of p.d) if (x.dive > 0 && (x.dive -= dt) <= 0) x.down = DIVE.miss;
  if (!p.done && p.t > 20) end(p, p.holder ?? p.o[0]);
  return p.done;
}

/** Where the ball is now: [x, y, z]. */
export function ballPosition(p) {
  if (p.air) return ballAt(p.air.f, p.air.t);
  if (p.kick) return ballAt(p.kick.f, p.kick.t);
  if (p.loose) return [p.loose.x, 0.2, p.loose.z];
  return [p.holder?.x ?? 0, 1, p.holder?.z ?? 0];
}

const run = (p) => { while (!stepPlay(p)) { /* until dead */ } return p.done; };
/** Run a whole play with no one at the controls. */
export const runPlay = (setup) => run(createPlay(setup));
export const runKick = (setup) => run(createKick(setup));
