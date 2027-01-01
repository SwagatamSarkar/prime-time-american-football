// The play moves 30 times a second and the screen draws more often. This places everyone part way between the last two
// steps for drawing, then puts the play back exactly as it was. Pure.
export function snapshot(play) {
  return { t: play.t, air: play.air?.t ?? 0, kick: play.kick?.t ?? 0, men: play.men.map((m) => [m.x, m.z]) };
}

/** Move `play` to `k` (0 to 1) of the way from `before` to now. Returns the function that undoes it. */
export function between(play, before, k) {
  const now = snapshot(play), mix = (a, b) => a + (b - a) * k;
  play.t = mix(before.t, now.t);
  if (play.air) play.air.t = mix(before.air, now.air);
  if (play.kick) play.kick.t = mix(before.kick, now.kick);
  play.men.forEach((m, i) => { m.x = mix(before.men[i][0], now.men[i][0]); m.z = mix(before.men[i][1], now.men[i][1]); });
  return () => {
    play.t = now.t;
    if (play.air) play.air.t = now.air;
    if (play.kick) play.kick.t = now.kick;
    play.men.forEach((m, i) => { [m.x, m.z] = now.men[i]; });
  };
}
