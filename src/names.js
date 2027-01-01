// Invented players' names, the same for a team every time. Pure. Any likeness to a real person is chance.
import { forkRng } from '@prime-time/engine/core/rng.js';

const FIRST = ['Ames', 'Bo', 'Cade', 'Cal', 'Colby', 'Cruz', 'Dane', 'Dax', 'Deon', 'Eli', 'Emmett', 'Flynn', 'Gage', 'Hollis', 'Ike', 'Jace', 'Jalen', 'Jory', 'Kade', 'Keon', 'Lamar', 'Lane', 'Luca', 'Mace', 'Marlon', 'Nico', 'Oren', 'Pax', 'Quin', 'Reese', 'Rhett', 'Rome', 'Silas', 'Tate', 'Teo', 'Trey', 'Vance', 'Wade', 'Wes', 'Zane'];
const LAST = ['Abbott', 'Alder', 'Banner', 'Barlowe', 'Beckwith', 'Boone', 'Bramble', 'Brisco', 'Calloway', 'Carver', 'Cobb', 'Crane', 'Dakin', 'Dorsett', 'Ellery', 'Fairbank', 'Fennick', 'Garrow', 'Gentry', 'Hale', 'Hartley', 'Hollander', 'Ibarra', 'Jessup', 'Keller', 'Kincaid', 'Lockett', 'Lomax', 'Maddox', 'Marsh', 'Merritt', 'Nash', 'Okafor', 'Oakes', 'Pardee', 'Pruitt', 'Quarles', 'Rainey', 'Redding', 'Rooker', 'Salazar', 'Sutter', 'Tanaka', 'Thorne', 'Truett', 'Ulrich', 'Varga', 'Vickery', 'Whitlock', 'Yardley'];

/** `n` different picks from `list`, drawn with `rnd`. */
function draw(list, n, rnd) {
  const left = [...list];
  return Array.from({ length: n }, () => left.splice(Math.floor(rnd() * left.length), 1)[0]);
}

const made = new Map();
/** The name of the man in `slot` (0 to 10) of a team's `unit` ('offense' or 'defense'). No two on a team share a surname. */
export function playerName(teamId, unit, slot) {
  if (!made.has(teamId)) {
    const rnd = forkRng(1, `names:${teamId}`);
    const first = draw(FIRST, 22, rnd), last = draw(LAST, 22, rnd);
    made.set(teamId, first.map((f, i) => [f, last[i]]));
  }
  const [first, last] = made.get(teamId)[(unit === 'defense' ? 11 : 0) + slot];
  return { first, last, full: `${first} ${last}` };
}
