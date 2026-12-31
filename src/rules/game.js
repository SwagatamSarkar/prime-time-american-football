// The game as a state machine: downs, clock, scoring, changes of possession and overtime. Pure, and every function returns a
// new state. It knows nothing about how a play happened: it is given where the play ended and how.
//
// Coordinates: `ballOn` is yards from the offense's own goal line (0 to 100). `poss` is 0 or 1: the side with the ball, or the
// side kicking off. A result may carry a foul (penalties.js): `applyFoul` enforces it, `applyPlay` declines it.
//
// A play result: { type, end, seconds, incomplete, outOfBounds, turnover, td, good, touchback, recovered }
//   type: 'run' | 'pass' | 'sack' | 'kneel' | 'spike' | 'punt' | 'fieldgoal' | 'kickoff' | 'pat' | 'two'
//   end:  where the ball was dead, in the frame of the side that began the play (below 0 or above 100 is in an end zone)
//   turnover: null | 'interception' | 'fumble' (the other side has it where it was dead)
//   returned: a blocked field goal or try run back by the defense to `end`; recovered: the kicking side kept a kick

import { FOULS, markOff } from './penalties.js';

const other = (t) => 1 - t;
const flip = (yard) => 100 - yard;

export function newGame(rules, { receiver = 0, playoff = false } = {}) {
  const g = rules.game;
  return {
    rules, playoff, phase: 'kickoff', poss: other(receiver), kickFrom: g.kickoffFrom, openingReceiver: receiver,
    quarter: 1, clock: g.quarter, running: false, warned: false,
    ballOn: g.kickoffFrom, down: 1, toGo: 10, score: [0, 0], timeouts: [g.timeouts, g.timeouts], ot: null,
  };
}

const copy = (s) => ({ ...s, score: [...s.score], timeouts: [...s.timeouts], ot: s.ot && { had: [...s.ot.had] } });
const finish = (s, events) => { s.phase = 'over'; s.running = false; events.push({ type: 'end' }); };
const firstDown = (s, ballOn) => { s.ballOn = ballOn; s.down = 1; s.toGo = Math.min(10, 100 - ballOn); };

/** Take `seconds` off the clock, stopping it at the two-minute warning. */
function tick(s, seconds, events) {
  // the second and fourth quarters; regular-season overtime is timed as a fourth quarter (16-1-3)
  const period = s.quarter === 2 || s.quarter === 4 || (s.quarter > 4 && (!s.playoff || s.quarter % 2 === 0));
  const two = s.rules.game.twoMinute, warns = period && !s.warned && s.clock > two;
  s.clock = Math.max(0, s.clock - Math.max(0, seconds));
  if (warns && s.clock <= two) { s.warned = true; s.running = false; events.push({ type: 'twoMinute' }); return true; }
  return false;
}

/** At 0:00, move on to the next quarter, half, overtime or the end. A try after a touchdown is played first. */
function endPeriods(s, events) {
  const g = s.rules.game;
  if (s.phase === 'over' || s.phase === 'try' || s.clock > 0) return;
  events.push({ type: 'periodEnd', quarter: s.quarter });
  const kickTo = (receiver, timeouts) => {
    Object.assign(s, { phase: 'kickoff', poss: other(receiver), kickFrom: g.kickoffFrom, ballOn: g.kickoffFrom, down: 1, toGo: 10, running: false });
    if (timeouts) s.timeouts = [timeouts, timeouts];
  };
  if (s.quarter === 1 || s.quarter === 3) { s.quarter++; s.clock = g.quarter; s.running = false; return; }
  if (s.quarter === 2) { s.quarter = 3; s.clock = g.quarter; s.warned = false; kickTo(other(s.openingReceiver), g.timeouts); return; }
  if (s.score[0] !== s.score[1]) return finish(s, events);
  if (s.quarter === 4) { s.quarter = 5; s.clock = s.playoff ? g.quarter : g.overtime; s.warned = false; s.ot = { had: [false, false] }; kickTo(s.openingReceiver, s.playoff ? g.timeouts : g.overtimeTimeouts); return; }
  if (!s.playoff) return finish(s, events); // a regular-season game can end tied
  s.quarter++; s.clock = g.quarter; s.warned = false; // playoff: play on, same possession
}

/** Overtime: `team`'s possession is over. After both have had one, a lead wins. */
function hadBall(s, team, events) {
  if (!s.ot) return;
  s.ot.had[team] = true;
  if (s.ot.had[0] && s.ot.had[1] && s.score[0] !== s.score[1]) finish(s, events);
}

/**
 * Time between plays: the clock runs for `wait` seconds if it is running. A timeout stops it instead. Call before choosing
 * the next play; `quarter` and `phase` can change.
 */
export function betweenPlays(state, { wait = 0, timeout = null } = {}) {
  const s = copy(state), events = [];
  if (s.phase === 'over') return { state: s, events };
  if (timeout !== null && s.timeouts[timeout] > 0) { s.timeouts[timeout]--; s.running = false; events.push({ type: 'timeout', team: timeout }); }
  else if (s.running && s.phase === 'down') { tick(s, wait, events); endPeriods(s, events); }
  return { state: s, events };
}

export function applyPlay(state, r) {
  const s = copy(state), events = [], g = s.rules.game, P = g.points;
  if (s.phase === 'over') return { state: s, events };
  const off = s.poss, def = other(off);
  const score = (team, what) => { s.score[team] += P[what]; events.push({ type: what, team }); };
  const changeTo = (team, ballOn) => { s.poss = team; s.phase = 'down'; firstDown(s, ballOn); s.running = false; };
  const kickoffBy = (team, from) => { Object.assign(s, { phase: 'kickoff', poss: team, kickFrom: from, ballOn: from, down: 1, toGo: 10, running: false }); };
  // `returned`: scored by the side that was defending a scrimmage down. A kickoff return is the receiver's own possession.
  const touchdown = (team, returned = team !== off) => {
    score(team, 'td');
    s.poss = team; s.phase = 'try'; s.ballOn = g.patSnap; s.running = false;
    // overtime: the game ends at once if the touchdown settles it (a return on the first possession does)
    if (s.ot && (s.ot.had[other(team)] ? s.score[team] > s.score[other(team)] : returned)) finish(s, events);
  };

  // the try after a touchdown is untimed
  if (r.type === 'pat' || r.type === 'two') {
    if (r.good) score(off, r.type);
    else if (r.td) score(def, 'two'); // the defense runs a try back for two (11-3-2)
    kickoffBy(off, g.kickoffFrom);
    hadBall(s, off, events);
    endPeriods(s, events);
    return { state: s, events };
  }

  const warned = tick(s, r.seconds ?? 0, events);

  if (r.type === 'kickoff') {
    const receiver = def;
    if (r.recovered) { changeTo(off, r.end); if (s.ot) s.ot.had[receiver] = true; } // an onside kick kept; that was the receiver's chance (16-1-5-c)
    else if (r.td) touchdown(receiver, false);
    else if (r.touchback) changeTo(receiver, r.touchback === 'bounce' ? g.touchbackKickoffOnBounce : g.touchbackKickoff);
    else if (r.outOfBounds) changeTo(receiver, g.kickoffOutOfBounds);
    else changeTo(receiver, Math.min(99, Math.max(1, flip(r.end))));
  } else if (r.type === 'punt') {
    if (r.td) touchdown(def);
    else if (r.recovered) changeTo(off, Math.min(99, Math.max(1, r.end))); // the returner lost it
    else changeTo(def, r.touchback ? g.touchback : Math.min(99, Math.max(1, flip(r.end))));
    hadBall(s, off, events);
  } else if (r.type === 'fieldgoal') {
    if (r.good) { score(off, 'fieldGoal'); kickoffBy(off, g.kickoffFrom); }
    else if (r.returned && r.td) touchdown(def);
    else if (r.returned) changeTo(def, r.end >= 100 ? g.touchback : Math.min(99, flip(r.end)));
    else changeTo(def, Math.max(g.touchback, flip(s.ballOn - g.holdBack))); // the spot of the kick, or their 20
    hadBall(s, off, events);
  } else if (r.turnover) {
    events.push({ type: r.turnover, team: def });
    if (r.td || r.end <= 0) touchdown(def);
    else changeTo(def, r.end >= 100 ? g.touchback : flip(r.end));
    hadBall(s, off, events);
  } else if (r.incomplete || r.type === 'spike') {
    s.running = false;
    nextDown(s.ballOn);
  } else if (r.end >= 100) {
    touchdown(off);
  } else if (r.end <= 0) {
    score(def, 'safety');
    kickoffBy(off, g.freeKickFrom);
    if (s.ot && !s.ot.had[def]) finish(s, events); // a safety on the first possession wins
    hadBall(s, off, events);
  } else {
    const late = s.quarter === 2 ? s.clock <= g.outOfBoundsStops.half1 : s.quarter >= 4 && s.clock <= g.outOfBoundsStops.half2;
    s.running = !(r.outOfBounds && late);
    nextDown(r.end);
  }

  function nextDown(end) {
    const gained = end - s.ballOn;
    if (gained >= s.toGo) { firstDown(s, end); events.push({ type: 'firstDown', team: off }); return; }
    if (s.down === 4) { events.push({ type: 'downs', team: def }); changeTo(def, flip(end)); hadBall(s, off, events); return; }
    s.down++; s.toGo -= gained; s.ballOn = end;
  }

  if (warned) s.running = false;
  endPeriods(s, events);
  return { state: s, events };
}

/** Enforce the foul on a play from scrimmage, in place of the play (the offended side accepted it). */
export function applyFoul(state, r) {
  const s = copy(state), events = [], g = s.rules.game;
  const f = r.foul, rule = f && FOULS[f.name];
  if (!rule || rule.onReturn || s.phase !== 'down') return { state: s, events };
  const off = s.poss, offender = f.by === 'off' ? off : other(off), los = s.ballOn;
  events.push({ type: 'penalty', team: offender, foul: f.name });

  if (rule.presnap) {
    // no play is run. Late in a half, an offensive foul with the clock running also costs ten seconds (4-7)
    if (f.by === 'off' && s.running && s.warned) { tick(s, 10, events); events.push({ type: 'runoff' }); }
  } else tick(s, r.seconds ?? 0, events);

  let spot;
  if (rule.spot) {
    // pass interference: the spot of the foul; in the end zone, the 1, or half way from inside the 2 (8-5)
    spot = f.yard < 100 ? Math.max(f.yard, los) : los >= 98 ? (los + 100) / 2 : 99;
  } else if (f.by === 'off') {
    if (f.yard <= 0) { // a foul behind its own goal line is a safety (14-3-6)
      s.score[other(off)] += g.points.safety; events.push({ type: 'safety', team: other(off) });
      Object.assign(s, { phase: 'kickoff', poss: off, kickFrom: g.freeKickFrom, ballOn: g.freeKickFrom, down: 1, toGo: 10, running: false });
      if (s.ot) finish(s, events);
      endPeriods(s, events);
      return { state: s, events };
    }
    // behind the line or before a catch: from the previous spot. Downfield on a run: from the foul (14-3-6)
    const from = f.yard > los && !r.incomplete && !r.turnover ? Math.min(f.yard, r.end ?? los) : los;
    spot = markOff(Math.max(from, los), rule.yards, -1);
  } else {
    const gainedTo = !r.incomplete && !r.turnover && f.name === 'roughness' ? Math.max(los, Math.min(99, r.end)) : los;
    spot = markOff(gainedTo, rule.yards, 1);
  }

  const gained = spot - los;
  if ((f.by === 'def' && rule.firstDown) || gained >= s.toGo) { firstDown(s, spot); events.push({ type: 'firstDown', team: off }); }
  else { s.ballOn = spot; s.toGo = Math.round((s.toGo - gained) * 10) / 10; }
  const late = s.quarter === 2 ? s.clock <= g.outOfBoundsStops.half1 : s.quarter >= 4 && s.clock <= g.outOfBoundsStops.half2;
  if (!rule.presnap) s.running = !r.incomplete && !late;
  // a period cannot end on an accepted foul by the defense: one more untimed down (4-8-2)
  if (f.by === 'def' && s.clock === 0) s.running = false;
  else endPeriods(s, events);
  return { state: s, events };
}
