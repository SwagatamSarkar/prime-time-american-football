// What went right, what went wrong and what to try next, from what happened in a play. Pure.
import { tolerance, needPower, ACCURATE } from './meters.js';

/**
 * `r` is the play's result, `gain` yards for the offense, `side` the side the person plays. `n` is what was seen:
 * { thrown: { open, power, far }, cut, cutAsked, dove, diveGood, kick: { power, accuracy, distance } }.
 * Returns { good: [], bad: [], tip }.
 */
export function review(r, gain, side, n = {}) {
  const good = [], bad = [];
  let tip = '';
  const yards = Math.round(Math.abs(gain)), s = yards === 1 ? '' : 's';
  if (n.kick) {
    const { power, accuracy, distance, ease = 1 } = n.kick, strong = power >= needPower(distance), straight = Math.abs(accuracy) <= ACCURATE * ease;
    (strong ? good : bad).push(strong ? 'Enough power.' : 'Not enough power.');
    (straight ? good : bad).push(straight ? 'Aim was straight.' : 'The aim was wide.');
    if (!strong) tip = 'Lock the power inside the green part of the bar.';
    else if (!straight) tip = 'Press again while the marker is in the middle.';
    return { good, bad, tip };
  }
  if (side === 'defense') {
    if (r.turnover) good.push('Your team took the ball away.');
    if (r.td) { bad.push('They reached your end zone.'); tip = 'Get between the runner and the end zone, then dive.'; }
    else if (r.incomplete) good.push('Nobody caught their pass.');
    else if (gain <= 3) good.push(gain < 0 ? `They lost ${yards} yard${s}.` : `You held them to ${yards} yard${s}.`);
    else bad.push(`They gained ${yards} yards.`);
    if (n.dove) (n.diveGood ? good : bad).push(n.diveGood ? 'Your dive was well timed.' : 'Your dive was mistimed.');
    if (!tip && n.dove && !n.diveGood) tip = 'Wait for the Dive button to flash.';
    else if (!tip && gain > 6) tip = 'Switch (Q) to the player nearest the ball.';
    return { good, bad, tip };
  }
  const t = n.thrown;
  if (t) {
    const short = t.power < t.far - tolerance(t.far, t.ease), long = t.power > t.far + tolerance(t.far, t.ease);
    (t.open ? good : bad).push(t.open ? 'You picked an open man.' : 'You threw to a covered man.');
    (short || long ? bad : good).push(short ? 'The throw was short.' : long ? 'The throw was too long.' : 'Your throw distance was right.');
    if (short) tip = 'Hold a little longer and let go on green.';
    else if (long) tip = 'Let go sooner, as soon as the bar turns green.';
    else if (!t.open) tip = 'Wait for a green ring before you charge.';
  }
  if (r.type === 'sack') { bad.push('You held the ball too long.'); tip = 'Start charging as soon as a ring turns green.'; }
  if (n.cutAsked) (n.cut ? good : bad).push(n.cut ? 'Good cut past a tackler.' : 'You missed the chance to cut.');
  if (r.turnover) bad.push(r.turnover === 'interception' ? 'They caught it.' : 'Your runner dropped the ball.');
  else if (r.td) good.push('Touchdown!');
  else if (r.incomplete) bad.push('Incomplete, so one try is used up.');
  else if (gain >= 4) good.push(`Gained ${yards} yard${s}.`);
  else bad.push(gain < 0 ? `Lost ${yards} yard${s}.` : `Only ${yards} yard${s}.`);
  if (!tip && n.cutAsked && !n.cut) tip = 'When an arrow flashes, push that way straight off.';
  return { good, bad, tip };
}
