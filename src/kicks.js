// The kicker's odds. Pure. Yards. The kicks themselves are played in specialteams.js.
/** A field goal is held 8 yards behind the line of scrimmage, and the posts are 10 yards behind the goal line. */
export const fieldGoalDistance = (ballOn) => 100 - ballOn + 18;
export const fieldGoalOdds = (distance, leg = 0.5) => Math.min(0.99, Math.max(0.02, 1 / (1 + Math.exp((distance - (53.5 + (leg - 0.5) * 6)) / 6.5))));
