// The defensive drive: the computer attacks, you pick a defense and steer one defender. Pure, like lesson.js.
import { forkRng } from '@prime-time/engine/core/rng.js';
import { createPlay, createKick } from './play.js';
import { newGame, applyPlay, applyFoul } from './rules/game.js';
import { penaliseReturn } from './rules/penalties.js';
import { acceptFoul, offenseCall } from './coach.js';
import { teamRatings } from './sim.js';
import { NFL } from './rules/nfl.js';

/** Their drive starts here: 40 yards from the end zone you defend. */
export const STOP_START = 60;
const EASY = 0.94; // their runners and receivers are a little slower
const THEM = 1;

export function createStop(seed = 1) {
  const state = { ...newGame(NFL), phase: 'down', poss: THEM, ballOn: STOP_START, down: 1, toGo: 10 };
  return { seed, n: 0, state, teams: { offense: teamRatings(seed, THEM).offense, defense: teamRatings(seed, 0).defense }, choice: null, over: null };
}

const yards = (v) => { const n = Math.max(1, Math.round(Math.abs(v))); return `${n} yard${n === 1 ? '' : 's'}`; };

export function stopSituation(L) {
  const s = L.state;
  if (L.over) return `Drive over · they scored ${s.score[THEM]}`;
  const goal = 100 - s.ballOn;
  return `Their try ${s.down} of 4 · ${goal <= s.toGo ? `${yards(goal)} to your end zone` : `they need ${yards(s.toGo)}`}`;
}

export function stopMenu(L) {
  const pick = (id, label) => ({ id, label });
  if (L.over) return { text: L.over, choices: [pick('again', 'Defend another drive')] };
  return { text: 'Pick how your team defends.', choices: [pick('man', 'Cover each man'), pick('zone', 'Guard areas'), pick('blitz', 'Rush the passer'), pick('deep', 'Guard deep'), pick('book', 'All defenses')] };
}

/** Set up their next play against the defense you chose. On fourth down they may punt (null) or try a field goal. */
export function beginStop(L, id) {
  const rnd = forkRng(L.seed, `stop:${L.n++}`);
  L.choice = id;
  const call = offenseCall(L.state, rnd);
  if (call === 'punt') { L.over = 'They have to punt the ball away. You stopped them!'; return null; }
  if (call === 'fieldgoal') return createKick({ kind: 'fieldgoal', ballOn: L.state.ballOn, teams: L.teams, rnd, fouls: false });
  const p = createPlay({ offense: call, defense: id, ballOn: L.state.ballOn, teams: L.teams, rnd });
  for (const a of p.o) a.top *= EASY;
  return p;
}

const FOUL_WHY = {
  holding: 'Holding on them: they grabbed one of yours. They go back 10 yards.',
  defHolding: 'Defensive holding: your man grabbed a receiver. They get 4 new tries.',
  interference: 'Pass interference: your man bumped the receiver early. They get the ball there.',
  roughness: 'Unnecessary roughness by your team. 15 yards for them.',
};

/** Apply the finished play and say what happened, from the defender's side. */
export function finishStop(L, p) {
  const before = L.state, result = penaliseReturn(p.done);
  const accepted = !!result.foul && before.phase === 'down' && acceptFoul(before, result);
  const after = accepted ? applyFoul(before, result) : applyPlay(before, result);
  const s = after.state, has = (type) => after.events.some((e) => e.type === type);
  L.state = { ...s, clock: NFL.game.quarter, quarter: 1, running: false, warned: false };

  const gain = result.end - before.ballOn;
  let say;
  if (accepted) say = FOUL_WHY[result.foul.name] ?? 'Penalty.';
  else if (result.type === 'fieldgoal') say = result.good ? 'Their field goal is good: 3 points.' : 'Their kick missed. You stopped them!';
  else if (result.turnover === 'interception') say = 'Interception! Your team caught their pass.';
  else if (result.turnover === 'fumble') say = 'Fumble! They dropped it and your team got it.';
  else if (has('td')) say = 'Touchdown for them.';
  else if (has('safety')) say = 'Safety! You tackled them in their own end zone.';
  else if (result.incomplete) say = 'Incomplete: nobody caught their pass.';
  else if (result.type === 'sack') say = `Sack! Their quarterback lost ${yards(gain)}.`;
  else say = Math.round(gain) === 0 ? 'No gain for them.' : gain > 0 ? `They gained ${yards(gain)}.` : `They lost ${yards(gain)}.`;
  if (has('firstDown') && !has('td') && !accepted) say += ' That is 4 new tries for them.';

  if (L.state.phase !== 'down' || L.state.poss !== THEM) {
    // their bonus kick is not played out
    const points = has('td') && !result.turnover ? 7 : L.state.score[THEM];
    L.state.score = L.state.score.map((v, i) => (i === THEM ? points : v));
    L.over = points > 0 ? `They scored ${points}. Try another defense next time.` : 'You held them to nothing. Great defense!';
  }
  return say;
}
