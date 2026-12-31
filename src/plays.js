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
};
const side = (x) => (x < 0 ? -1 : 1);
/** A route for a receiver lined up at `x`: written for the left side, mirrored for the right. */
export const route = (name, x) => ROUTES[name].map(([dx, dz]) => [dx * side(x), dz]);

const WR_SLOTS = [2, 3, 4, 5, 1];
const pass = (label, routes, { block = [] } = {}) => ({ label, type: 'pass', routes: Object.fromEntries(WR_SLOTS.map((i) => [i, routes[i]]).filter(([, r]) => r)), block: [...block, 6, 7, 8, 9, 10] });
// `gap` is where the run aims, in yards across from the ball.
const run = (label, gap) => ({ label, type: 'run', carrier: 1, gap, block: [2, 3, 4, 5, 6, 7, 8, 9, 10] });

export const OFFENSE_PLAYS = {
  insideLeft: run('Inside left', 1.2),
  insideRight: run('Inside right', -1.2),
  outsideLeft: run('Outside left', 8),
  outsideRight: run('Outside right', -9),
  slants: pass('Slants', { 2: 'slant', 3: 'slant', 4: 'slant', 5: 'flat', 1: 'flat' }),
  sticks: pass('Sticks', { 2: 'curl', 3: 'curl', 4: 'out', 5: 'curl', 1: 'flat' }),
  mesh: pass('Mesh', { 2: 'go', 3: 'corner', 4: 'drag', 5: 'drag', 1: 'flat' }),
  dig: pass('Dig', { 2: 'in', 3: 'post', 4: 'out', 5: 'in' }, { block: [1] }),
  verticals: pass('Verticals', { 2: 'go', 3: 'go', 4: 'seam', 5: 'seam', 1: 'flat' }),
  flood: pass('Flood', { 2: 'go', 3: 'post', 4: 'corner', 5: 'out', 1: 'flat' }),
};

// man: defender -> the offensive slot he covers. zone: defender -> [x, z] in yards from the ball. rush: who goes for the passer.
export const DEFENSE_PLAYS = {
  man: { label: 'Man', rush: [0, 1, 2, 3], man: { 7: 2, 8: 3, 6: 4, 4: 5, 5: 1 }, zone: { 9: [7, 17], 10: [-7, 17] } },
  zone: { label: 'Zone', rush: [0, 1, 2, 3], man: {}, zone: { 7: [16, 8], 8: [-16, 8], 6: [8, 7], 4: [1.5, 8], 5: [-7, 7], 9: [9, 19], 10: [-9, 19] } },
  deep: { label: 'Deep zone', rush: [0, 1, 2, 3], man: {}, zone: { 7: [15, 16], 8: [-15, 16], 6: [10, 8], 4: [2, 9], 5: [-8, 8], 9: [6, 24], 10: [-6, 24] } },
  blitz: { label: 'Blitz', rush: [0, 1, 2, 3, 4, 6], man: { 7: 2, 8: 3, 9: 4, 5: 1, 10: 5 }, zone: {} },
};
