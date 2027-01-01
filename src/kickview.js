// How a place kick is drawn. Pure: yards, view only. The rules' flight (specialteams.js) comes down at the posts, which
// on screen looks like the ball never gets there. Drawn here, it crosses the posts as the call is made and flies on past
// them; a miss is visibly wide and a short one visibly short. Nothing in a play reads this.
import { NFL } from './rules/nfl.js';

const HALF = NFL.field.goal.width / 2;
export const WIDE = HALF + 1.1; // a miss is drawn at least this far from the middle, so it cannot look good
export const CROSS = 5.6; // height over the posts of a good kick (the crossbar is 3.33)
const LIFT = 3.6; // how far the arc rises above the straight line to that point
export const PAST = 8; // the ball stops this far behind the posts, short of the stands

/**
 * Where the ball of kick `k` (`{ f, good }`, as in play.kick) is `t` seconds after it was struck: [x, y, z], from the
 * line of scrimmage. `posts` is the z of the goal posts.
 */
export function kickPath(k, t, posts) {
  const { f, good } = k, [x0, z0] = f.from, [tx, tz] = f.to;
  const short = !good && tz < posts - 1;
  const side = Math.sign(tx) || 1;
  const x1 = good ? Math.max(-HALF * 0.75, Math.min(HALF * 0.75, tx)) : short ? tx : side * Math.max(WIDE, Math.abs(tx));
  const end = short ? tz : posts; // where the flight is aimed: the posts, or short of them
  const s = Math.max(0, t / f.time);
  const z = z0 + (end - z0) * s, x = x0 + (x1 - x0) * s;
  const cross = short ? 0.1 : CROSS;
  let y = f.height + (cross - f.height) * s + 4 * LIFT * s * (1 - s);
  if (short && s > 1) return [x1, 0.1, end];
  const far = posts + PAST;
  if (z > far) return [x0 + (x1 - x0) * ((far - z0) / (end - z0)), Math.max(0.1, y - (z - far) * 0.4), far];
  return [x, Math.max(0.1, y), z];
}
