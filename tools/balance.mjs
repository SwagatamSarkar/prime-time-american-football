// Many computer-against-computer games, per team per game, beside rough NFL figures. `node tools/balance.mjs [games] [first seed]`.
// The target ranges are from memory of recent NFL league averages, not checked against a published table.
import { playGame } from '../src/sim.js';

export function measure(games, first = 1) {
  const n = { points: 0, plays: 0, yards: 0, runs: 0, runYards: 0, att: 0, comp: 0, passYards: 0, sacks: 0, ints: 0, fumbles: 0, punts: 0, fg: 0, fga: 0, td: 0, pen: 0, penYards: 0, ret: 0, kr: 0, krYards: 0, onside: 0, onsideKept: 0, blocks: 0, retTd: 0, ot: 0, ties: 0, unfinished: 0 };
  for (let g = 0; g < games; g++) {
    const { state, log } = playGame(first + g);
    n.points += state.score[0] + state.score[1];
    if (state.phase !== 'over') n.unfinished++;
    if (state.quarter > 4) n.ot++;
    if (state.score[0] === state.score[1]) n.ties++;
    for (const { play: r, from, events, accepted, call } of log) {
      if (accepted || r?.penalised) n.pen++;
      if (r?.turnover && !accepted) n.ret++;
      if (r?.blocked) n.blocks++;
      if (r?.td && !accepted) n.retTd++;
      if (call === 'kickoff' && r && !r.touchback && !r.outOfBounds && !r.recovered) { n.kr++; n.krYards += Math.max(0, 100 - r.end); }
      if (accepted) continue;
      n.td += events.filter((e) => e.type === 'td').length;
      if (!r || from.phase !== 'down') continue;
      if (r.type === 'punt') n.punts++;
      if (r.type === 'fieldgoal') { n.fga++; if (r.good) n.fg++; }
      if (!['run', 'pass', 'sack'].includes(r.type)) continue;
      const gain = r.incomplete || r.turnover ? 0 : Math.min(100, r.end) - from.ballOn;
      n.plays++; n.yards += gain;
      if (r.type === 'run') { n.runs++; n.runYards += gain; }
      if (r.type === 'pass') { n.att++; if (!r.incomplete && !r.turnover) { n.comp++; n.passYards += gain; } }
      if (r.type === 'sack') n.sacks++;
      if (r.turnover === 'interception') n.ints++;
      if (r.turnover === 'fumble') n.fumbles++;
    }
  }
  const per = (x) => x / (games * 2);
  return {
    'points': per(n.points), 'scrimmage plays': per(n.plays), 'yards a play': n.yards / n.plays, 'yards a run': n.runYards / n.runs,
    'completion %': (100 * n.comp) / n.att, 'yards a completion': n.passYards / n.comp, 'sack % of dropbacks': (100 * n.sacks) / (n.att + n.sacks),
    'interception % of passes': (100 * n.ints) / n.att, 'fumbles lost': per(n.fumbles), 'punts': per(n.punts), 'field goal %': (100 * n.fg) / n.fga,
    'touchdowns': per(n.td), 'accepted penalties': per(n.pen), 'kickoff return to': n.krYards / n.kr, 'return and recovery TDs %': (100 * n.retTd) / games, 'overtime % of games': (100 * n.ot) / games, 'unfinished games': n.unfinished,
  };
}
export const TARGETS = {
  'points': [18, 27], 'scrimmage plays': [57, 68], 'yards a play': [4.9, 5.9], 'yards a run': [3.8, 4.9], 'completion %': [60, 69],
  'yards a completion': [9.5, 12], 'sack % of dropbacks': [5, 8.5], 'interception % of passes': [1.6, 3], 'fumbles lost': [0.3, 0.9],
  'punts': [3, 5], 'field goal %': [78, 90], 'touchdowns': [2, 3.2], 'accepted penalties': [4.5, 7], 'kickoff return to': [24, 33], 'return and recovery TDs %': [10, 55], 'overtime % of games': [2, 10], 'unfinished games': [0, 0],
};

if (process.argv[1]?.endsWith('balance.mjs')) {
  const games = Number(process.argv[2] || 200), got = measure(games, Number(process.argv[3] || 1));
  console.log(`${games} games, per team per game`);
  for (const [k, v] of Object.entries(got)) { const [a, b] = TARGETS[k]; console.log(`${v >= a && v <= b ? ' ok ' : 'OUT '} ${k.padEnd(26)} ${v.toFixed(2).padStart(7)}   target ${a} to ${b}`); }
}
