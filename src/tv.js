// What the broadcast shows: the score bug's words, which plays are big, who made them, each player's numbers for the drive
// and how fast a replay runs. Pure: no DOM, no three.js. graphics.js draws it and learn.js runs it.
import { tacklerOf } from './actions.js';

const ORDINAL = ['1st', '2nd', '3rd', '4th'];
const whole = (v) => Math.round(v);

/** The ball's spot as television says it: the side of the field and the yard line. `abbr` is [offense, defense]. */
export function spot(ballOn, [us, them]) {
  const y = Math.max(1, Math.min(99, whole(ballOn)));
  return y === 50 ? '50' : y < 50 ? `${us} ${y}` : `${them} ${100 - y}`;
}

/** The down and distance: "2nd & 7", "1st & Goal", "Extra point". */
export function downText(state) {
  if (state.phase === 'try') return 'Extra point';
  const goal = 100 - state.ballOn;
  return `${ORDINAL[state.down - 1] ?? '4th'} & ${goal <= state.toGo + 0.01 ? 'Goal' : Math.max(1, whole(state.toGo))}`;
}

/** Whether the play ended in a touchdown. The result says so only for returns; from scrimmage it is where the ball got to. */
export const scored = (r) => !!r.td || (!r.turnover && !r.incomplete && (r.type === 'run' || r.type === 'pass') && r.end >= 100);

/** A gain of this many yards is worth another look. */
export const BIG_GAIN = 12;

/**
 * Whether the finished play deserves the full treatment. `gain` is yards for the offense, `foul` whether a penalty
 * replaced the play. Returns { kind, title, sub, good } (good for the offense) or null.
 */
export function bigPlay(r, gain, foul = false) {
  if (foul || r.type === 'pat') return null;
  const yards = `${whole(Math.abs(gain))} yard${whole(Math.abs(gain)) === 1 ? '' : 's'}`;
  if (r.type === 'fieldgoal') return r.good ? { kind: 'fieldgoal', title: 'Field goal!', sub: '3 points', good: true } : { kind: 'miss', title: 'No good', sub: 'The kick misses', good: false };
  if (r.turnover) return { kind: 'turnover', title: r.turnover === 'interception' ? 'Interception!' : 'Fumble!', sub: r.td ? 'Returned for a touchdown' : 'Turnover', good: false };
  if (scored(r)) return { kind: 'td', title: 'Touchdown!', sub: gain >= 1 ? `${yards}` : '6 points', good: true };
  if (!r.incomplete && r.end <= 0) return { kind: 'safety', title: 'Safety!', sub: '2 points', good: false };
  if (r.type === 'sack') return { kind: 'sack', title: 'Sack!', sub: `Loss of ${yards}`, good: false };
  if (r.incomplete) return null;
  if (gain >= BIG_GAIN) return { kind: 'gain', title: 'Big play!', sub: `Gain of ${yards}`, good: true };
  if (gain <= -2.5) return { kind: 'stuff', title: 'Stuffed!', sub: `Loss of ${yards}`, good: false };
  return null;
}

/**
 * Who the camera and the card are about, as an index into `play.men` (0 to 10 the offense, 11 to 21 the defense), or null.
 * A stop is the tackler's play; otherwise it is the man with the ball.
 */
export function heroOf(play) {
  const r = play.done;
  if (!r || play.kind !== 'scrimmage' || r.incomplete) return null;
  const holder = play.holder;
  if (!holder) return null;
  const gain = r.end - play.ballOn;
  if (!scored(r) && !r.turnover && !r.outOfBounds && (r.type === 'sack' || gain <= 2)) {
    const x = tacklerOf(play.men, holder);
    if (x) return play.men.indexOf(x);
  }
  return play.men.indexOf(holder);
}

const blank = () => ({ carries: 0, rush: 0, catches: 0, rec: 0, att: 0, comp: 0, pass: 0, tackles: 0, sacks: 0, picks: 0, tds: 0 });
export const createStats = () => ({ men: {}, team: { plays: 0, yards: 0, rush: 0, pass: 0, att: 0, comp: 0, firsts: 0 } });
const of = (stats, i) => (stats.men[i] ??= blank());

/** Count a finished play into the drive's numbers. A play wiped out by a penalty does not count. */
export function addPlay(stats, play, { foul = false, first = false } = {}) {
  const r = play.done;
  if (foul || !r || play.kind !== 'scrimmage') return stats;
  const t = stats.team, gain = r.end - play.ballOn, holder = play.holder ? play.men.indexOf(play.holder) : -1;
  t.plays++; if (first) t.firsts++;
  const thrown = !!play.passed;
  if (thrown) { of(stats, 0).att++; t.att++; }
  if (r.turnover) {
    if (r.turnover === 'interception' && holder >= 11) of(stats, holder).picks++;
    return stats;
  }
  if (r.incomplete) return stats;
  t.yards += gain;
  if (thrown && holder > 0) {
    const passer = of(stats, 0), catcher = of(stats, holder);
    passer.comp++; passer.pass += gain; catcher.catches++; catcher.rec += gain; t.comp++; t.pass += gain;
    if (scored(r)) { passer.tds++; catcher.tds++; }
  } else if (holder >= 0 && holder < 11 && r.type !== 'sack') {
    const m = of(stats, holder); m.carries++; m.rush += gain; t.rush += gain;
    if (scored(r)) m.tds++;
  }
  if (!scored(r) && !r.outOfBounds && play.holder) {
    const x = tacklerOf(play.men, play.holder);
    if (x && x.side === 'defense') { const m = of(stats, play.men.indexOf(x)); m.tackles++; if (r.type === 'sack') m.sacks++; }
  }
  return stats;
}

/** Up to three numbers for a player's card, [label, value], the ones his play was about first. */
export function statRows(stats, i) {
  const m = stats.men[i] ?? blank();
  if (i >= 11) return [['TACKLES', m.tackles], ['SACKS', m.sacks], ['PICKS', m.picks]];
  if (m.att) return [['PASS', `${m.comp}/${m.att}`], ['YARDS', whole(m.pass)], ['TD', m.tds]];
  if (m.catches && !m.carries) return [['CATCHES', m.catches], ['YARDS', whole(m.rec)], ['TD', m.tds]];
  return [['CARRIES', m.carries], ['YARDS', whole(m.rush + m.rec)], ['TD', m.tds]];
}

/** The drive in numbers, for the card that closes it. */
export function driveRows(stats) {
  const t = stats.team;
  return [['PLAYS', t.plays], ['YARDS', whole(t.yards)], ['RUSH', whole(t.rush)], ['PASS', whole(t.pass)], ['COMP', `${t.comp}/${t.att}`]];
}

/**
 * How a replay of a recording runs. `marks` are recording times: `snap`, `throw` (or null), `key` (the catch, or the moment
 * the play was settled) and `end`. Returns { from, to, rateAt(t) }.
 */
export function replayPlan({ snap = 0, throw: thrown = null, key, end }) {
  const from = Math.max(snap, Math.min(thrown === null ? key - 3.5 : thrown - 0.4, key - 1.6));
  return { from, to: end, rateAt: (t) => (t > key - 0.6 && t < key + 0.7 ? 0.35 : 0.8) };
}
