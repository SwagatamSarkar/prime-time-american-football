// What to press now, and whether you pressed it in time. Pure: it reads a play and never changes it.
import { openness } from './play.js';
import { dist, dirOf, DIVE } from './agents.js';

export const DIVE_NOW = DIVE.reach + 1.1; // yards: a dive from here reaches the ball carrier

/** A field direction as it looks on screen, [right, up]. The defending camera is turned round. */
export const onScreen = (dx, dz, side) => (side === 'defense' ? [dx, -dz] : [-dx, dz]);

/** The arrow keys that push that way. */
export function arrows([r, u]) {
  const d = Math.hypot(r, u) || 1, out = [];
  if (u / d > 0.38) out.push('up'); if (u / d < -0.38) out.push('down');
  if (r / d < -0.38) out.push('left'); if (r / d > 0.38) out.push('right');
  return out;
}
export const SYMBOL = { up: '↑', down: '↓', left: '←', right: '→' };
export const symbols = (keys) => keys.map((k) => SYMBOL[k]).join(' ');

/** Your receivers from the left of the screen to the right (keys 1 to 5), how open each is, and which to throw to. */
export function targets(p) {
  const list = p.o.filter((a) => a.route).sort((a, b) => b.x - a.x).map((a, i) => { const c = openness(p, a); return { a, key: i + 1, gap: c.gap, value: Math.min(c.gap, 4) + Math.min(c.depth, 14) * 0.05 - Math.max(0, c.far - 16) * 0.14 }; });
  const best = list.reduce((b, c) => (!b || c.value > b.value ? c : b), null);
  return { list, best };
}

/** The passer is about to be hit. */
export const pressed = (p) => p.d.some((x) => !x.blocker && x.down <= 0 && dist(x, p.o[0]) < 3.5);

/** How a throw to the receiver in slot `i` was timed, judged at the moment of the throw. */
export function gradeThrow(p, i) {
  const c = openness(p, p.o[i]);
  if (c.gap >= 2) return { good: true, text: pressed(p) ? 'Good: you got it away to an open man.' : 'Good timing: he was open.' };
  if (p.t < 1) return { good: false, text: 'Too early: give him a moment to get free.' };
  if (pressed(p) || p.t > 3.5) return { good: false, text: 'Too late: throw before they reach you.' };
  return { good: false, text: 'He was covered: look for a green ring.' };
}

/** Running with the ball: the way with most room, and whether a tackler is close enough that it matters now. */
export function runCue(p) {
  const c = p.carrier, dir = dirOf(c);
  const rivals = p.men.filter((m) => m.side !== c.side && m.down <= 0);
  const room = (lean) => { const x = c.x + lean * 3, z = c.z + dir * 3; return Math.abs(x) > 25 ? -1 : rivals.reduce((g, m) => Math.min(g, Math.hypot(m.x - x, m.z - z) + (m.blocker || m.engaged ? 2 : 0)), 12); };
  const straight = room(0), best = [-1, 1].reduce((b, lean) => (room(lean) > room(b) + 0.5 ? lean : b), 0);
  const threat = rivals.some((m) => !m.blocker && dist(m, c) < 4.5 && (m.z - c.z) * dir > -0.5);
  const lean = threat && room(best) > straight ? best : 0;
  return { move: [lean, dir], cut: lean !== 0 };
}

/** Defending: where to push your man, and whether to dive this instant. */
export function chaseCue(p, control) {
  const x = p.d[control], c = p.carrier ?? (p.air ? null : p.holder);
  const spot = p.air ? { x: p.air.f.to[0], z: p.air.f.to[1] } : c;
  if (!spot) return null;
  const lead = c ? Math.min(0.8, dist(x, c) / Math.max(3, x.top)) : 0;
  const move = [spot.x + (c?.vx ?? 0) * lead - x.x, spot.z + (c?.vz ?? 0) * lead - x.z];
  return { move, dive: !!c && !x.blocker && x.down <= 0 && !(x.dive > 0) && dist(x, c) < DIVE_NOW, blocked: !!x.blocker };
}

/** How a dive was timed, judged as it starts. */
export function gradeDive(p, control) {
  const x = p.d[control], c = p.carrier ?? (p.air ? null : p.holder);
  if (x.blocker) return { good: false, text: 'You are blocked: get free first, or switch players.' };
  if (x.down > 0) return { good: false, text: 'You are on the ground: switch players.' };
  if (!c) return { good: false, text: 'Too early: wait until someone has the ball.' };
  const d = dist(x, c);
  if (d > DIVE_NOW) return { good: false, text: 'Too early: get closer before you dive.' };
  return { good: true, text: 'Good timing!' };
}
