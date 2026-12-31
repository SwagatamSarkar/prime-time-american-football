// Every run play against every defense, computer against computer: average yards, % of runs that lose ground and % of 10 or more.
// `node tools/runs.mjs [plays per cell]`.
import { forkRng } from '@prime-time/engine/core/rng.js';
import { createPlay, stepPlay } from '../src/play.js';
import { OFFENSE_PLAYS, DEFENSE_PLAYS } from '../src/plays.js';
import { teamRatings } from '../src/sim.js';
const N = Number(process.argv[2] || 600);
const defs = Object.keys(DEFENSE_PLAYS);
console.log('play'.padEnd(14), ...defs.map((d) => d.padStart(9)), '  all   <0%  10+%');
for (const [o, O] of Object.entries(OFFENSE_PLAYS)) {
  if (O.type !== 'run') continue;
  let tot = 0, loss = 0, big = 0; const row = [];
  for (const d of defs) {
    let s = 0;
    for (let i = 0; i < N; i++) {
      const g = i % 20, teams = { offense: teamRatings(g, 0).offense, defense: teamRatings(g, 1).defense };
      const p = createPlay({ offense: o, defense: d, ballOn: 40, teams, rnd: forkRng(i, o + d), fouls: false });
      while (!stepPlay(p)) {}
      const gain = p.done.end - 40; s += gain; if (gain < 0) loss++; if (gain >= 10) big++;
    }
    tot += s; row.push((s / N).toFixed(1).padStart(9));
  }
  const n = N * defs.length;
  console.log(o.padEnd(14), ...row, (tot / n).toFixed(1).padStart(5), (100 * loss / n).toFixed(0).padStart(4), (100 * big / n).toFixed(0).padStart(4));
}
