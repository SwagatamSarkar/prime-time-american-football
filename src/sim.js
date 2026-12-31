// A whole game with no one at the controls: the coach chooses, the play runs, the rules apply. Pure and seeded.
import { forkRng } from '@prime-time/engine/core/rng.js';
import { newGame, applyPlay, betweenPlays } from './rules/game.js';
import { NFL } from './rules/nfl.js';
import { ratings, runPlay, runKick, TUNE } from './play.js';
import { applyFoul } from './rules/game.js';
import { penaliseReturn } from './rules/penalties.js';
import { offenseCall, defenseCall, tryCall, twoPointCall, onsideCall, timeoutCall, tempo, acceptFoul } from './coach.js';

export const teamRatings = (seed, team) => ({ offense: ratings(forkRng(seed, `team:${team}:offense`)), defense: ratings(forkRng(seed, `team:${team}:defense`)) });

/** A foul before the snap, or null. */
function presnap(rnd) {
  const x = rnd();
  if (x < TUNE.falseStart) return { name: 'falseStart', by: 'off' };
  return x < TUNE.falseStart + TUNE.offside ? { name: 'offside', by: 'def' } : null;
}

/** Play the next snap or kick. Returns { state, events, play: the result, call }. */
export function nextPlay(state, teams, rnd) {
  const before = betweenPlays(state, { wait: state.running ? tempo(state) : 0, timeout: timeoutCall(state) });
  const s = before.state, events = [...before.events];
  if (s.phase === 'over') return { state: s, events, play: null, call: null };
  const off = s.poss, def = 1 - off;
  const sides = { offense: teams[off].offense, defense: teams[def].defense };
  const kick = (kind, ballOn, more) => runKick({ kind, ballOn, teams: sides, rnd, ...more });
  let call, result;
  if (s.phase === 'kickoff') { call = 'kickoff'; result = kick('kickoff', s.kickFrom, { onside: onsideCall(s) }); }
  else if (s.phase === 'try') {
    call = tryCall(s);
    if (call === 'pat') result = kick('fieldgoal', s.rules.game.patSnap, { pat: true });
    else {
      const r = runPlay({ offense: twoPointCall(rnd), defense: defenseCall(s, rnd), ballOn: s.rules.game.twoPointSnap, teams: sides, rnd, fouls: false });
      result = { type: 'two', good: !r.turnover && !r.incomplete && r.end >= 100, td: !!r.turnover && r.end <= 0, seconds: 0 };
    }
  } else {
    call = offenseCall(s, rnd);
    const before = call === 'kneel' || call === 'spike' ? null : presnap(rnd);
    if (before) result = { type: 'penalty', foul: { ...before, yard: s.ballOn }, seconds: 0 };
    else if (call === 'punt') result = kick('punt', s.ballOn);
    else if (call === 'fieldgoal') result = kick('fieldgoal', s.ballOn);
    else if (call === 'kneel') result = { type: 'kneel', end: s.ballOn - 1, seconds: 3 };
    else if (call === 'spike') result = { type: 'spike', end: s.ballOn, seconds: 1 };
    else result = runPlay({ offense: call, defense: defenseCall(s, rnd), ballOn: s.ballOn, teams: sides, rnd });
  }
  result = penaliseReturn(result);
  const accepted = !!result.foul && s.phase === 'down' && acceptFoul(s, result);
  const after = accepted ? applyFoul(s, result) : applyPlay(s, result);
  return { state: after.state, events: [...events, ...after.events], play: result, call, offense: off, from: s, accepted };
}

/** Returns { state, log }: the final state and every play. */
export function playGame(seed, { playoff = false } = {}) {
  const rnd = forkRng(seed, 'game'), teams = [teamRatings(seed, 0), teamRatings(seed, 1)];
  let state = newGame(NFL, { receiver: rnd() < 0.5 ? 0 : 1, playoff });
  const log = [];
  for (let i = 0; state.phase !== 'over' && i < 600; i++) {
    const step = nextPlay(state, teams, rnd);
    state = step.state;
    log.push(step);
  }
  return { state, log };
}
