// The playbook as data. Pure. Assignments are for the 11 slots of playbook.js, by the slot's index.
// Offense: 0 QB, 1 RB, 2 WR (left wide), 3 WR (right wide), 4 slot, 5 TE, 6-10 line (LT LG C RG RT).
// Defense: 0-3 line, 4-5 linebackers, 6 nickel, 7 CB (left), 8 CB (right), 9 S (left), 10 S (right).
// Routes are waypoints in yards from where the player lines up: x + toward the offense's left, z downfield.
const ROUTES = {
  go: [[0, 30], [0, 55]],
  slant: [[0, 3], [-6, 9], [-14, 17]],
  out: [[0, 9], [5, 10], [12, 10.5]],
  in: [[0, 11], [-7, 12], [-18, 12]],
  curl: [[0, 12], [-0.8, 10]],
  post: [[0, 12], [-9, 28]],
  corner: [[0, 10], [8, 22]],
  flat: [[3, 1], [10, 3], [16, 4]],
  drag: [[-2, 4], [-14, 6], [-24, 7]],
  seam: [[0, 16], [-1, 35]],
  hitch: [[0, 6], [-0.6, 5]],
  shallow: [[0, 5], [-8, 6], [-18, 6]],
  stop: [[0, 8], [-0.5, 7.5]],
  angle: [[0, 2], [-5, 7], [-9, 10]],
  wheel: [[5, 0], [9, 4], [10, 28]],
};
const side = (x) => (x < 0 ? -1 : 1);
/** A route for a receiver lined up at `x`: written for the left side, mirrored for the right. */
export const route = (name, x) => ROUTES[name].map(([dx, dz]) => [dx * side(x), dz]);

const WR_SLOTS = [2, 3, 4, 5, 1];
const pass = (label, note, routes, { block = [] } = {}) => ({ label, note, type: 'pass', routes: Object.fromEntries(WR_SLOTS.map((i) => [i, routes[i]]).filter(([, r]) => r)), block: [...block, 6, 7, 8, 9, 10] });
// `gap` is where the run aims, in yards across from the ball. `align` moves a man from his usual spot for this play: slot -> [x, z].
const run = (label, note, gap) => ({ label, note, type: 'run', carrier: 1, gap, block: [2, 3, 4, 5, 6, 7, 8, 9, 10] });

export const OFFENSE_PLAYS = {
  insideLeft: run('Inside left', 'Straight ahead. Safe.', 1.2),
  // as on the left, the runner starts on the far side of the passer and comes across
  insideRight: { ...run('Inside right', 'Straight ahead. Safe.', -0.5), align: { 1: [2.2, -5] } },
  outsideLeft: run('Outside left', 'Around the end. Riskier.', 8),
  // the runner starts behind the passer, so that he is already coming across when he gets the ball
  outsideRight: { ...run('Outside right', 'Around the end. Riskier.', -8), align: { 1: [0.2, -7] } },
  // the quarterback keeps the ball while the runner heads the other way. `fake` is who pretends to have it (slot), where he
  // runs (yards from the ball) and for how long the linebackers and safeties believe him
  keeper: {
    label: 'Keeper', note: 'Fake to your runner, then run it yourself.', type: 'run', carrier: 0, gap: -1.5, handoff: 0.2,
    align: { 0: [0, -3] }, fake: { man: 1, to: [14, 3], seconds: 1.3 }, block: [2, 3, 4, 5, 6, 7, 8, 9, 10],
  },
  // he drops back as if to pass, then hands off late
  draw: { ...run('Draw', 'Fake pass, then run. Beats deep cover.', -3), draw: true, handoff: 1.4 },
  slants: pass('Slants', 'Quick, angled in.', { 2: 'slant', 3: 'slant', 4: 'slant', 5: 'flat', 1: 'flat' }),
  hitches: pass('Hitches', 'Stop and turn, two cut inside.', { 2: 'shallow', 3: 'stop', 4: 'stop', 5: 'angle', 1: 'flat' }),
  sticks: pass('Sticks', 'Short, for a new set of tries.', { 2: 'curl', 3: 'curl', 4: 'angle', 5: 'drag', 1: 'flat' }),
  levels: pass('Levels', 'Crossing at two depths.', { 2: 'shallow', 3: 'in', 4: 'shallow', 5: 'shallow', 1: 'flat' }),
  mesh: pass('Mesh', 'Two men cross underneath.', { 2: 'curl', 3: 'corner', 4: 'drag', 5: 'drag', 1: 'flat' }),
  smash: pass('Smash', 'One short, one deep to the corner.', { 2: 'hitch', 3: 'hitch', 4: 'corner', 5: 'corner', 1: 'flat' }),
  dig: pass('Dig', 'Medium, across the middle.', { 2: 'in', 3: 'post', 4: 'angle', 5: 'drag' }, { block: [1] }),
  wheel: pass('Wheel', 'Your runner sneaks up the sideline.', { 2: 'post', 3: 'curl', 4: 'post', 5: 'drag', 1: 'wheel' }),
  flood: pass('Flood', 'Three depths, long.', { 2: 'go', 3: 'post', 4: 'corner', 5: 'out', 1: 'flat' }),
  verticals: pass('Verticals', 'Everyone deep. Risky.', { 2: 'go', 3: 'go', 4: 'seam', 5: 'seam', 1: 'flat' }),
};

// man: defender -> the offensive slot he covers. zone: defender -> [x, z] in yards from the ball. rush: who goes for the passer.
export const DEFENSE_PLAYS = {
  man: { label: 'Cover each man', note: 'Each of them has a shadow.', rush: [0, 1, 2, 3], man: { 7: 2, 8: 3, 6: 4, 4: 5, 5: 1 }, zone: { 9: [7, 17], 10: [-7, 17] } },
  zone: { label: 'Guard areas', note: 'Good all round.', rush: [0, 1, 2, 3], man: {}, zone: { 7: [16, 8], 8: [-16, 8], 6: [8, 7], 4: [1.5, 8], 5: [-7, 7], 9: [9, 19], 10: [-9, 19] } },
  deep: { label: 'Guard deep', note: 'Stops long passes, gives up short.', rush: [0, 1, 2, 3], man: {}, zone: { 7: [15, 16], 8: [-15, 16], 6: [10, 8], 4: [2, 9], 5: [-8, 8], 9: [6, 24], 10: [-6, 24] } },
  blitz: { label: 'Rush the passer', note: 'Six rush. All or nothing.', rush: [0, 1, 2, 3, 4, 6], man: { 7: 2, 8: 3, 9: 4, 5: 1, 10: 5 }, zone: {} },
  stuff: { label: 'Stop the run', note: 'Crowd the line. Weak deep.', rush: [0, 1, 2, 3], man: { 7: 2, 8: 3, 6: 4 }, zone: { 4: [2.5, 2], 5: [-2.5, 2], 9: [6, 7], 10: [-5, 10] } },
  zoneBlitz: { label: 'Surprise rush', note: 'Linebackers rush, one lineman drops.', rush: [1, 2, 3, 4, 5], man: {}, zone: { 0: [9, 4], 6: [2, 7], 7: [15, 12], 8: [-15, 12], 9: [8, 17], 10: [-7, 15] } },
};
