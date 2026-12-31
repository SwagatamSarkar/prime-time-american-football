// How often the passer is sacked when a person rushes him with one defender. `node tools/rush.mjs [plays]`.
// The plays are set up as in the defense drive (stop.js). The scripted rusher either runs straight at the passer or
// bends around the blockers in the way; he dives when the prompt would flash, or never.
import { forkRng } from '@prime-time/engine/core/rng.js';
import { createPlay, stepPlay } from '../src/play.js';
import { OFFENSE_PLAYS } from '../src/plays.js';
import { teamRatings } from '../src/sim.js';
import { chaseCue } from '../src/cues.js';
import { dist } from '../src/agents.js';

export const PASSES = Object.keys(OFFENSE_PLAYS).filter((k) => OFFENSE_PLAYS[k].type === 'pass');
export const MEN = { 'end (slot 0)': 0, 'tackle (slot 1)': 1, 'linebacker (slot 4)': 4, 'nickel (slot 6)': 6, 'corner (slot 7)': 7 };

/** Where to push: at the passer, or around the nearest free blocker between them. */
function push(p, x, way) {
  const qb = p.o[0];
  let dx = qb.x - x.x, dz = qb.z - x.z;
  const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  if (way === 'around') {
    for (const a of p.o.slice(1)) {
      if (a.engaged || a.down > 0 || a.route) continue;
      const ax = a.x - x.x, az = a.z - x.z, ahead = ax * dx + az * dz, across = ax * -dz + az * dx;
      if (ahead > 0 && ahead < 4 && Math.abs(across) < 2) { const s = across > 0 ? -1 : 1; dx += -dz * s * 0.9; dz += dx * s * 0.9; break; }
    }
  }
  const len = Math.hypot(dx, dz) || 1;
  return [dx / len, dz / len];
}

/** Share of dropbacks that end in a sack, over `n` plays. `control` null: nobody steers. */
export function sackRate({ control = null, way = 'straight', dive = true, defense = 'zone', n = 600 } = {}) {
  let sacks = 0;
  for (let i = 0; i < n; i++) {
    const rnd = forkRng(i + 1, 'rush');
    const offense = PASSES[i % PASSES.length];
    const p = createPlay({ offense, defense, ballOn: 40, teams: { offense: teamRatings(i + 1, 1).offense, defense: teamRatings(i + 1, 0).defense }, rnd });
    for (const a of p.o) a.top *= 0.94;
    while (!p.done) {
      let input = null;
      if (control !== null && !p.carrier && !p.air) input = { control, move: push(p, p.d[control], way), dive: dive && !!chaseCue(p, control)?.dive };
      stepPlay(p, input);
    }
    if (p.done.type === 'sack') sacks++;
  }
  return sacks / n;
}

if (process.argv[1]?.endsWith('rush.mjs')) {
  const n = Number(process.argv[2] || 600);
  const pc = (v) => `${(v * 100).toFixed(0).padStart(3)}%`;
  for (const defense of ['man', 'zone', 'blitz']) {
    console.log(`\n${defense}: nobody steering ${pc(sackRate({ defense, n }))}`);
    console.log(`${''.padEnd(22)}straight  around  straight, no dive`);
    for (const [name, control] of Object.entries(MEN)) console.log(`${name.padEnd(22)}${pc(sackRate({ control, defense, n })).padStart(6)}  ${pc(sackRate({ control, way: 'around', defense, n })).padStart(6)}  ${pc(sackRate({ control, dive: false, defense, n })).padStart(8)}`);
  }
}
