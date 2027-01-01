// The computer's choices: plays, fourth downs, tries and the clock. Pure and seeded.
import { fieldGoalDistance, fieldGoalOdds } from './kicks.js';
import { applyPlay, applyFoul } from './rules/game.js';
import { FOULS } from './rules/penalties.js';

const pick = (rnd, table) => {
  let total = 0; for (const [, w] of table) total += w;
  let x = rnd() * total;
  for (const [k, w] of table) { x -= w; if (x <= 0) return k; }
  return table[table.length - 1][0];
};
const margin = (s) => s.score[s.poss] - s.score[1 - s.poss];
/** Behind late, or out of time in the first half: hurry. */
export const hurrying = (s) => (s.quarter === 2 && s.clock < 120) || (s.quarter >= 4 && s.clock < 300 && margin(s) < 0);
const lastSnap = (s) => (s.quarter === 2 || s.quarter >= 4) && s.clock <= 8;

/** 'run' or 'pass' plays for this down and distance, or 'punt', 'fieldgoal', 'kneel', 'spike'. */
export function offenseCall(s, rnd) {
  const lead = margin(s), kickable = fieldGoalOdds(fieldGoalDistance(s.ballOn)) > 0.4;
  // enough kneels left to end the half or the game
  const kneels = 3 - (s.down - 1);
  if (s.quarter === 4 && lead > 0 && s.clock <= kneels * 40 - s.timeouts[1 - s.poss] * 38) return 'kneel';
  if (kickable && lastSnap(s) && (s.quarter === 2 || (lead <= 0 && lead >= -3))) return 'fieldgoal';
  if (s.down === 4) {
    const desperate = s.quarter >= 4 && lead < 0 && (s.clock < 150 || (s.clock < 420 && lead < -8));
    if (desperate && !(kickable && lead >= -3)) { /* go for it */ }
    else if (s.toGo <= 4 && s.ballOn >= 45 && s.ballOn < 97 && rnd() < 0.7) { /* go for it */ }
    else if (s.toGo <= 1 && s.ballOn >= 97) { /* go for it */ }
    else if (kickable) return 'fieldgoal';
    else return 'punt';
  }
  if (hurrying(s) && s.running && s.timeouts[s.poss] === 0 && s.clock < 40 && s.down < 4) return 'spike';
  let passing = s.toGo <= 2 ? 0.29 : s.toGo >= 8 ? 0.55 : 0.42;
  if (s.down === 3) passing = s.toGo <= 2 ? 0.34 : 0.68;
  if (hurrying(s)) passing = 0.85;
  if (s.quarter >= 4 && lead > 7) passing = 0.3;
  const long = s.toGo >= 8, short = s.toGo <= 2;
  // a fake needs room and time: no draw or keeper where one yard is all that is wanted
  if (rnd() >= passing) return pick(rnd, [['insideLeft', 3], ['insideRight', 3], ['outsideLeft', 1.6], ['outsideRight', 1.6], ['draw', short ? 0 : long ? 2 : 0.8], ['keeper', short ? 0.3 : 1]]);
  return pick(rnd, [
    ['slants', long ? 1.5 : 2.5], ['hitches', long ? 0.3 : 1.2], ['sticks', 1.5], ['levels', 1], ['mesh', 1.5], ['smash', 1],
    ['dig', long ? 2 : 0.8], ['wheel', long ? 1 : 0.5], ['flood', 1.2], ['verticals', long ? 1 : 0.4],
  ]);
}

export function defenseCall(s, rnd) {
  const long = s.toGo >= 8 || (s.quarter >= 4 && s.clock < 120);
  // a yard or two to go, for a new set of tries or for the end zone
  const short = !long && (s.toGo <= 2 || s.ballOn >= 98);
  return pick(rnd, [
    ['man', 3], ['zone', long ? 3 : 2.5], ['deep', long ? 2.5 : 0.7], ['blitz', s.down === 3 ? 1.2 : 0.8],
    ['stuff', short ? 2.5 : 0], ['zoneBlitz', s.down === 3 ? 1 : 0.4],
  ]);
}

/** The play for a two-point try. */
export const twoPointCall = (rnd) => pick(rnd, [['insideLeft', 2], ['insideRight', 2], ['outsideLeft', 1], ['keeper', 1], ['slants', 2], ['sticks', 1.5], ['levels', 1], ['mesh', 1.5]]);

/** After a touchdown: kick, unless going for two changes what the other side needs. */
export function tryCall(s) {
  const lead = margin(s);
  return s.quarter >= 4 && [-2, -5, -10, 1, 5].includes(lead) ? 'two' : 'pat';
}
export const onsideCall = (s) => s.quarter === 4 && margin(s) < 0 && margin(s) >= -16 && s.clock < 150;

/** How good a state is for `team`, roughly in points. */
export function worth(s, team) {
  const lead = s.score[team] - s.score[1 - team];
  if (s.phase === 'over') return lead * 10;
  const mine = s.poss === team ? 1 : -1;
  if (s.phase === 'kickoff') return lead - mine * 0.7;
  if (s.phase === 'try') return lead + mine * 0.95;
  const spot = (yard) => -0.8 + yard * 0.062;
  // on fourth down it is mostly the kick that counts: a punt, or a field goal in range
  const fourth = (yard) => Math.max(-spot(Math.max(20, 58 - yard)), 3 * fieldGoalOdds(fieldGoalDistance(yard)) - 0.5);
  if (s.down === 4) return lead + mine * fourth(s.ballOn);
  if (s.down === 3) {
    // convert, or gain a little and kick
    const p = Math.max(0.12, 0.6 - s.toGo * 0.03);
    return lead + mine * (p * spot(Math.min(99, s.ballOn + s.toGo + 3)) + (1 - p) * fourth(Math.min(99, s.ballOn + 7)));
  }
  return lead + mine * (spot(s.ballOn) - (s.down - 1) * 0.55 - s.toGo * 0.06);
}
/** The side that was fouled takes whichever leaves it better off. A foul before the snap is always enforced. */
export function acceptFoul(s, r) {
  if (FOULS[r.foul.name].presnap) return true;
  const offended = r.foul.by === 'off' ? 1 - s.poss : s.poss;
  return worth(applyFoul(s, r).state, offended) > worth(applyPlay(s, r).state, offended);
}

/** Which side, if either, calls a timeout now. */
export function timeoutCall(s) {
  if (!s.running || s.phase !== 'down') return null;
  const off = s.poss, def = 1 - off, lead = margin(s);
  if (s.quarter === 4 && s.clock < 180 && lead > 0 && lead <= 16 && s.timeouts[def] > 0) return def;
  if (hurrying(s) && s.clock < 90 && s.timeouts[off] > 0 && lead <= 3) return off;
  return null;
}
/** Seconds the offense lets run before the next snap. */
export const tempo = (s) => (hurrying(s) ? 13 : s.quarter >= 4 && margin(s) > 0 ? 39 : 37);
