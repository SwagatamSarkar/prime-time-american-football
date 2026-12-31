// What every player on the field does, whatever the play: run, chase, block, carry, tackle. Pure. Yards from the ball:
// x toward the offense's left, z downfield. "offense" is the side that snapped or kicked, even after the ball changes hands.
export const STEP = 1 / 30;
export const HALF_WIDTH = 80 / 3;
export const REACH = 1.15; // yards within which a tackle or a block can happen

/** A person's diving tackle: how long it lasts (seconds), its reach (yards), the burst of speed, and the time down after a miss. */
export const DIVE = { time: 0.35, reach: 1.9, burst: 1.3, miss: 1 };

/** The dials the balance tool is tuned with (`node tools/balance.mjs`). */
export const TUNE = {
  passShed: 0.5, runShed: 0.51, // how often a rusher or run defender gets free, per second
  tackle: 0.85, fumble: 0.019,
  depthValue: 0.049, needOpen: 2.5, readAt: 1.98, // the passer's patience and taste for depth
  breakDelay: 0.17, pick: 0.1, catch: 0.94, spread: 0.1,
  // only against a person rushing the passer (tools/rush.mjs): how far downfield the blockers see him, the yards within
  // which a blocker's body is in his way, his speed there, and how far from the passer a blocker meets him
  seeRush: 5, body: 1.3, squeeze: 0.8, guard: 4,
  // how often each foul is called (from memory of NFL rates, not checked)
  falseStart: 0.018, offside: 0.01, holding: 0.0097, defHolding: 0.025, interference: 0.11, roughness: 0.008, blockInBack: 0.006,
  returnShed: 1.4, // how often a cover man gets off a block on a return, per second
};

export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const nearest = (list, a) => list.reduce((best, m) => (m.down <= 0 && (!best || dist(m, a) < dist(best, a)) ? m : best), null);
/** +1 for the offense (it goes toward +z), -1 for the defense. */
export const dirOf = (a) => (a.side === 'offense' ? 1 : -1);

/** Accelerate toward a point. `ease` slows on arrival. */
export function steer(a, tx, tz, dt, { speed = a.top, ease = false } = {}) {
  const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
  const want = ease ? Math.min(speed, d * 3) : speed;
  const wx = d > 0.05 ? (dx / d) * want : 0, wz = d > 0.05 ? (dz / d) * want : 0;
  const ax = wx - a.vx, az = wz - a.vz, change = Math.hypot(ax, az), most = 13 * dt;
  const k = change > most ? most / change : 1;
  a.vx += ax * k; a.vz += az * k;
}
/** Run to where `target` will be. */
export function chase(a, target, dt) {
  const lead = Math.min(1.2, dist(a, target) / Math.max(3, a.top));
  steer(a, target.x + target.vx * lead, target.z + target.vz * lead, dt);
}
export const hold = (a, dt) => steer(a, a.x, a.z, dt);

/** Call a foul, once a play. `by` is 'off' or 'def'; `z` is where it happened. */
export function flag(p, name, by, z) { if (!p.foul && p.fouls) p.foul = { name, by, yard: Math.round((p.ballOn + z) * 10) / 10 }; }

export function lock(a, x) { a.engaged = x; x.blocker = a; }
export function unlock(a) { if (a.engaged) a.engaged.blocker = null; a.engaged = null; }

/** Blocker and defender locked together: the pair drifts, and the defender may shed the block. */
export function contest(p, a, x, dt) {
  const edge = x.r.power - a.r.power + (x.r.skill - a.r.skill) * 0.5;
  const protecting = p.kind === 'scrimmage' && p.O.type === 'pass' && !p.returning;
  const base = p.returning ? TUNE.returnShed : protecting || p.kind !== 'scrimmage' && !p.kick ? TUNE.passShed : TUNE.runShed;
  const shed = base * (a.side === 'offense' ? p.shedScale ?? 1 : 1) * (x.fighting ? 1.6 : 1) * Math.max(0.2, 1 + edge * 1.6);
  if (p.rnd() < shed * dt) {
    // a beaten blocker sometimes grabs hold
    if (p.kind === 'scrimmage' && !p.returning && a.side === 'offense' && p.rnd() < TUNE.holding) { flag(p, 'holding', 'off', a.z); return; }
    unlock(a); a.down = 0.7; return;
  }
  const goal = p.holder ?? a;
  const dx = goal.x - x.x, dz = goal.z - x.z, len = Math.hypot(dx, dz) || 1;
  const push = protecting ? 0.55 + edge * 0.9 : -0.5 + edge * 1.6; // negative: the blocker drives him back
  a.vx = x.vx = (dx / len) * push; a.vz = x.vz = (dz / len) * push;
}

/** The ball carrier: toward the other goal, bending away from opponents ahead and from the sideline. Input overrides,
 * unless it is meant for a defender (`control`). */
export function carry(p, a, dt, input) {
  if (input?.move && input.control === undefined) { steer(a, a.x + input.move[0] * 10, a.z + input.move[1] * 10, dt); return; }
  const dir = dirOf(a), inHole = p.kind === 'scrimmage' && !p.returning && p.O.type === 'run' && a.z < 1.5;
  let dx = inHole ? (p.O.gap - a.x) * 0.45 : 0, dz = 1;
  for (const x of p.men) {
    if (x.side === a.side || x.down > 0) continue;
    const gap = dist(a, x), ahead = (x.z - a.z) * dir;
    if (gap > 8 || ahead < -1) continue;
    const w = (x.blocker || x.engaged ? 0.4 : 1.6) / Math.max(1, gap * gap) * 3;
    dx += (a.x - x.x) * w; dz += Math.min(0, -ahead) * w * 0.3;
  }
  if (Math.abs(a.x) > HALF_WIDTH - 4) dx -= Math.sign(a.x) * (Math.abs(a.x) - (HALF_WIDTH - 4)) * 0.5;
  const len = Math.hypot(dx, dz) || 1;
  steer(a, a.x + (dx / len) * 10, a.z + dir * (Math.max(0.25, dz) / len) * 10, dt);
}

/** A return: the carrier runs, his side picks up the nearest threats, the other side chases. */
export function runReturn(p, dt, input) {
  const c = p.carrier;
  const taken = new Set(p.men.filter((a) => a.side === c.side).map((a) => a.engaged).filter(Boolean));
  for (const a of p.men) {
    if (a.down > 0) { a.vx *= 0.8; a.vz *= 0.8; continue; }
    if (a === c) { carry(p, a, dt, input); continue; }
    if (a.side !== c.side) { if (!a.blocker) chase(a, c, dt); continue; }
    if (a.engaged) continue;
    const x = nearest(p.men.filter((m) => m.side !== c.side && !m.blocker && !taken.has(m) && dist(m, c) < 30), a);
    if (x && dist(a, x) < 12) {
      taken.add(x);
      if (dist(a, x) < REACH) {
        lock(a, x);
        if (p.rnd() < TUNE.blockInBack) flag(p, 'blockInBack', a.side === 'offense' ? 'off' : 'def', a.z);
      } else chase(a, x, dt);
    } else steer(a, c.x + (a.x - c.x) * 0.5, c.z + dirOf(c) * 8, dt, { speed: a.top * 0.85 });
  }
}
