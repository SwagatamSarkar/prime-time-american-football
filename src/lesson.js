// The guided first drive: offense only, the computer defends on easy. Pure: it sets plays up, applies the rules to how they
// end and says what happened in everyday words. learn.js shows it.
import { forkRng } from '@prime-time/engine/core/rng.js';
import { createPlay, createKick } from './play.js';
import { newGame, applyPlay, applyFoul } from './rules/game.js';
import { penaliseReturn } from './rules/penalties.js';
import { acceptFoul } from './coach.js';
import { teamRatings } from './sim.js';
import { NFL } from './rules/nfl.js';

/** The starter game: one drive from 25 yards out, and any points win it. */
export const STARTER_START = 75;
const KIND = { speed: 0.72, shed: 0.35, ease: 1.6 };

/** The drive starts 30 yards from the end zone. */
export const START = 70;
const EASY = { speed: 0.88, shed: 0.55 }; // defenders are slower, and blocks last longer

export const INTRO = [
  'You get 4 tries to move the ball 10 yards. Make it and you get 4 more.',
  'Reach the far end for a touchdown: 6 points, then a 1-point kick.',
  'Stuck but close? Kick a field goal: 3 points.',
];

export function createLesson(seed = 1, { starter = false } = {}) {
  const state = { ...newGame(NFL), phase: 'down', poss: 0, ballOn: starter ? STARTER_START : START, down: 1, toGo: 10 };
  return { seed, starter, n: 0, state, teams: { offense: teamRatings(seed, 0).offense, defense: teamRatings(seed, 1).defense }, learned: { run: starter, pass: starter }, choice: null, over: null };
}

const yards = (v) => { const n = Math.max(1, Math.round(Math.abs(v))); return `${n} yard${n === 1 ? '' : 's'}`; };

/** Down and distance without the jargon. */
export function situation(L) {
  const s = L.state;
  if (L.over) return `Drive over · ${s.score[0]} point${s.score[0] === 1 ? '' : 's'}`;
  if (s.phase === 'try') return 'Touchdown! One bonus kick';
  const goal = 100 - s.ballOn;
  return `Try ${s.down} of 4 · ${goal <= s.toGo ? `${yards(goal)} to a touchdown` : `${yards(s.toGo)} for 4 new tries`}`;
}

/** What to say and which buttons to show before the next play. */
export function menu(L) {
  const s = L.state, pick = (id, label) => ({ id, label });
  if (L.over) return { text: L.over, choices: [pick('again', 'Play another drive')] };
  if (s.phase === 'try') return { text: 'Kick it between the posts for 1 more point.', choices: [pick('pat', 'Kick the extra point')] };
  if (!L.learned.run) return { text: 'First, a run. Your quarterback hands the ball to a runner, and you steer him.', choices: [pick('run', 'Run the ball')] };
  if (!L.learned.pass) return { text: 'Now a pass. After the snap, tap a player with a green ring to throw to him.', choices: [pick('pass', 'Throw a pass')] };
  if (L.starter && s.down === 1 && L.n === 0) return { text: 'The score is 0–0 and this is the last drive. Any points win the game!', choices: [pick('run', 'Safe run'), pick('pass', 'Short pass')] };
  const choices = [pick('run', 'Safe run'), pick('pass', 'Short pass'), pick('long', 'Long pass (risky)'), pick('book', 'All plays')];
  if (s.down < 4) return { text: 'Your coach suggests three plays. Pick one, or open the playbook.', choices };
  if (100 - s.ballOn <= 35) return { text: 'Last try. Kick for 3 points, or go for it: fail and the other team gets the ball.', choices: [pick('kick', 'Kick for 3'), ...choices] };
  return { text: 'Last try. Fail and the other team gets the ball.', choices };
}

const PLAYS = { run: ['insideLeft', 'insideRight'], pass: ['slants', 'sticks'], long: ['verticals', 'flood'] };

/** Set up the chosen play, a suggestion or one from the playbook. It does not move until it is stepped. */
export function begin(L, id) {
  const rnd = forkRng(L.seed, `lesson:${L.n++}`);
  L.choice = id;
  if (id === 'pat' || id === 'kick') {
    const k = createKick({ kind: 'fieldgoal', ballOn: id === 'pat' ? NFL.game.patSnap : L.state.ballOn, teams: L.teams, rnd, pat: id === 'pat', fouls: false });
    if (L.starter) k.ease = KIND.ease;
    return k;
  }
  const names = PLAYS[id] ?? [id];
  // penalties start once both basics are learned
  const p = createPlay({ offense: names[Math.floor(rnd() * names.length)], defense: rnd() < 0.6 ? 'zone' : 'man', ballOn: L.state.ballOn, teams: L.teams, rnd, fouls: !L.starter && L.learned.run && L.learned.pass });
  const help = L.starter ? KIND : EASY;
  for (const a of p.d) a.top *= help.speed;
  p.shedScale = help.shed;
  if (L.starter) { p.friendly = true; p.ease = KIND.ease; }
  return p;
}

const FOUL_WHY = {
  holding: 'Holding: one of your blockers grabbed a defender. Back 10 yards.',
  defHolding: 'Defensive holding: they grabbed your receiver. You move up and get 4 new tries.',
  interference: 'Pass interference: a defender bumped your receiver before the ball arrived. You get the ball there.',
  roughness: 'Unnecessary roughness: their hit was too violent. 15 yards for you.',
  blockInBack: 'Illegal block in the back.',
};

/** Apply the finished play `p` and return what happened, as one or two sentences. */
export function finish(L, p) {
  const before = L.state, result = penaliseReturn(p.done);
  const accepted = !!result.foul && before.phase === 'down' && acceptFoul(before, result);
  const after = accepted ? applyFoul(before, result) : applyPlay(before, result);
  const s = after.state, has = (type) => after.events.some((e) => e.type === type);
  L.state = { ...s, clock: NFL.game.quarter, quarter: 1, running: false, warned: false }; // the lesson has no clock
  if (L.choice === 'run') L.learned.run = true;
  if (L.choice === 'pass' && p.passed) L.learned.pass = true;

  const gain = result.end - before.ballOn;
  let say;
  if (accepted) say = FOUL_WHY[result.foul.name] ?? 'Penalty.';
  else if (result.type === 'pat') say = result.good ? 'Good! The extra point makes it 7.' : 'The kick missed. You keep your 6 points.';
  else if (result.type === 'fieldgoal') say = result.good ? 'Field goal! 3 points.' : 'The kick missed. The other team gets the ball.';
  else if (result.turnover === 'interception') say = 'Interception: a defender caught your pass. It is their ball now.';
  else if (result.turnover === 'fumble') say = 'Fumble: your player dropped the ball and they got it.';
  else if (has('td')) say = 'You reached the end zone. That is 6 points!';
  else if (has('safety')) say = 'Safety: you were tackled in your own end zone.';
  else if (result.incomplete) say = 'Incomplete: nobody caught it, so the ball goes back where it was. That used one try.';
  else if (result.type === 'sack') say = `Sack: your quarterback was tackled before throwing. You lost ${yards(gain)}.`;
  else say = Math.round(gain) === 0 ? 'No gain.' : gain > 0 ? `You gained ${yards(gain)}.` : `You lost ${yards(gain)}.`;
  if (has('firstDown') && !has('td') && !accepted) say += ' That is enough for 4 new tries.';

  if (L.state.phase !== 'try' && (L.state.phase !== 'down' || L.state.poss !== 0)) {
    const points = L.state.score[0];
    L.over = points > 0 ? `You scored ${points}. Nice drive!` : 'No points this time. Try again, maybe with shorter passes.';
    if (L.starter) L.over = points > 0 ? `YOU WIN ${points}–0! Great drive.` : 'So close. Run it again: short gains add up.';
  }
  return say;
}
