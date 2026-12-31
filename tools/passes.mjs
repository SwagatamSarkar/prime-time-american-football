// Every pass play against every defense, computer against computer: yards a dropback, and over all defenses the
// % caught, sacked, intercepted and of 20 yards or more. `node tools/passes.mjs [plays per cell] [ball on]`.
import { forkRng } from '@prime-time/engine/core/rng.js';
import { createPlay, stepPlay } from '../src/play.js';
import { OFFENSE_PLAYS, DEFENSE_PLAYS } from '../src/plays.js';
import { teamRatings } from '../src/sim.js';
const N = Number(process.argv[2] || 600), ON = Number(process.argv[3] || 30);
const defs = Object.keys(DEFENSE_PLAYS);
console.log('play'.padEnd(12), ...defs.map((d) => d.padStart(9)), '  all  comp sack  int  20+%');
for (const [o, O] of Object.entries(OFFENSE_PLAYS)) {
  if (O.type !== 'pass') continue;
  let tot = 0, comp = 0, sack = 0, int = 0, big = 0; const row = [];
  for (const d of defs) {
    let s = 0;
    for (let i = 0; i < N; i++) {
      const g = i % 20, teams = { offense: teamRatings(g, 0).offense, defense: teamRatings(g, 1).defense };
      const p = createPlay({ offense: o, defense: d, ballOn: ON, teams, rnd: forkRng(i, o + d), fouls: false });
      while (!stepPlay(p)) {}
      const r = p.done, gain = r.incomplete || r.turnover ? 0 : r.end - ON;
      s += gain; if (r.type === 'pass' && !r.incomplete && !r.turnover) comp++;
      if (r.type === 'sack') sack++; if (r.turnover === 'interception') int++; if (gain >= 20) big++;
    }
    tot += s; row.push((s / N).toFixed(1).padStart(9));
  }
  const n = N * defs.length, pc = (x) => (100 * x / n).toFixed(0).padStart(4);
  console.log(o.padEnd(12), ...row, (tot / n).toFixed(1).padStart(5), pc(comp), pc(sack), pc(int), pc(big));
}
