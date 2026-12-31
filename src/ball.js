// Ball flight as arithmetic. Pure. Yards and seconds; x across the field, z downfield, y up.
export const GRAVITY = 10.73; // yards per second squared

/** A thrown or kicked ball from `from` to `to` (each [x, z]), taking `time` seconds, released and received at `height`. */
export function flight(from, to, time, height = 2) {
  const t = Math.max(0.05, time);
  return { from, to, time: t, height, vy: (GRAVITY * t) / 2 };
}
/** Where the ball is `t` seconds after release: [x, y, z]. */
export function ballAt(f, t) {
  const k = Math.min(1, Math.max(0, t / f.time)), s = k * f.time;
  return [f.from[0] + (f.to[0] - f.from[0]) * k, f.height + f.vy * s - (GRAVITY * s * s) / 2, f.from[1] + (f.to[1] - f.from[1]) * k];
}
/** How long a pass of `distance` yards is in the air: flat and fast when short, lofted when long. */
export const passTime = (distance, arm = 0.5) => 0.25 + distance / (21 + 7 * arm);

/**
 * Where to throw so the ball and the receiver arrive together. `where(t)` gives the receiver's [x, z] `t` seconds from now.
 * Returns { to, time }.
 */
export function intercept(from, where, arm = 0.5) {
  let time = passTime(Math.hypot(where(0)[0] - from[0], where(0)[1] - from[1]), arm), to = where(time);
  for (let i = 0; i < 6; i++) { time = passTime(Math.hypot(to[0] - from[0], to[1] - from[1]), arm); to = where(time); }
  return { to, time };
}

/** Standard normal from two uniform draws. */
export const gauss = (rnd) => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
