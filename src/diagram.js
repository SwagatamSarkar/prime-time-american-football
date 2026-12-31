// A play drawn small for the playbook: who goes where, as the camera for that side would show it. Pure: returns SVG.
import { FORMATIONS } from './playbook.js';
import { OFFENSE_PLAYS, DEFENSE_PLAYS, route } from './plays.js';
import { onScreen } from './cues.js';

const W = 100, H = 70, SCALE = 2.4, DEEP = 19, BACK = 6.4; // yards beyond and behind the ball that fit

/** Yards from the ball to picture points. */
function mapper(side) {
  const base = side === 'offense' ? 52 : 22;
  return (x, z) => { const [r, u] = onScreen(x, Math.max(-BACK, Math.min(z, DEEP)), side); return [W / 2 + r * SCALE * 1.05, base - u * SCALE]; };
}
const n = (v) => Math.round(v * 10) / 10;
const line = (points, cls) => `<polyline class="${cls}" points="${points.map(([x, y]) => `${n(Math.max(2, Math.min(W - 2, x)))},${n(y)}`).join(' ')}"/>`;
/** A path that ends in an arrow head. */
function arrow(points, cls) {
  const [x, y] = points.at(-1), [px, py] = points.at(-2), a = Math.atan2(y - py, x - px);
  const head = [-2.5, 2.5].map((s) => [x - Math.cos(a) * 3.5 + Math.cos(a + Math.PI / 2) * s * 0.8, y - Math.sin(a) * 3.5 + Math.sin(a + Math.PI / 2) * s * 0.8]);
  return line(points, cls) + line([head[0], points.at(-1), head[1]], cls);
}
const dot = ([x, y], cls, r = 2.2) => `<circle class="${cls}" cx="${n(x)}" cy="${n(y)}" r="${r}"/>`;
const svg = (body) => `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${body}</svg>`;

export function diagram(side, key) {
  const at = mapper(side), align = (side === 'offense' && OFFENSE_PLAYS[key].align) || {};
  const men = FORMATIONS[side].slots.map(([, x, z], i) => align[i] ?? [x, z]);
  let out = line([[0, at(0, 0)[1]], [W, at(0, 0)[1]]], 'los');
  if (side === 'offense') {
    const play = OFFENSE_PLAYS[key];
    if (play.type === 'run') {
      const [x, z] = men[play.carrier], from = play.draw ? [[x, z], [0, -7]] : [[x, z]];
      out += arrow([...from, [play.gap, 0], [play.gap * 1.15, 8]].map((p) => at(...p)), 'ball');
      if (play.fake) out += arrow([men[play.fake.man], play.fake.to].map((p) => at(...p)), 'go');
    } else for (const [i, name] of Object.entries(play.routes)) {
      const [x, z] = men[i];
      out += arrow([[x, z], ...route(name, x).map(([dx, dz]) => [x + dx, z + dz])].map((p) => at(...p)), 'go');
    }
    out += men.map((p, i) => dot(at(...p), i === (play.carrier ?? 0) ? 'ball' : 'me')).join('');
  } else {
    const play = DEFENSE_PLAYS[key], them = FORMATIONS.offense.slots.map(([, x, z]) => [x, z]);
    for (const [x, z] of Object.values(play.zone)) { const [cx, cy] = at(x, z); out += `<ellipse class="area" cx="${n(cx)}" cy="${n(cy)}" rx="10" ry="6"/>`; }
    for (const [i, [x, z]] of Object.entries(play.zone)) out += line([at(...men[i]), at(x, z)], 'go');
    for (const [i, his] of Object.entries(play.man)) out += line([at(...men[i]), at(...them[his])], 'cover');
    for (const i of play.rush) out += arrow([at(...men[i]), at(men[i][0] * 0.5, -3.5)], 'ball');
    out += them.map((p) => dot(at(...p), 'them', 1.8)).join('') + men.map((p) => dot(at(...p), 'me')).join('');
  }
  return svg(out);
}

/** The playbook's pages for one side: [name, keys]. */
export const pages = (side) => (side === 'defense' ? [['Defense', Object.keys(DEFENSE_PLAYS)]]
  : [['Runs', 'run'], ['Passes', 'pass']].map(([name, type]) => [name, Object.keys(OFFENSE_PLAYS).filter((k) => OFFENSE_PLAYS[k].type === type)]));
export const describe = (side, key) => (side === 'defense' ? DEFENSE_PLAYS : OFFENSE_PLAYS)[key];
