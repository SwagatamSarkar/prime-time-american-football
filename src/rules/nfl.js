// The NFL field as numbers, in yards. Pure. A later college rule set is another object of this shape.
// Field, goalposts, kickoff and try spots, clock stoppages and overtime checked against the 2026 NFL Official Playing Rules
// (summarised here; the book is copyrighted and is not in the repo). The kick's holding depth is this game's own choice.
export const NFL = {
  name: 'nfl',
  // Clock (seconds) and scoring. "NFL-style, 2026, simplified".
  game: {
    quarter: 900, overtime: 600, twoMinute: 120,
    outOfBoundsStops: { half1: 120, half2: 300 }, // late in a half the clock waits for the snap
    timeouts: 3, overtimeTimeouts: 2,
    points: { td: 6, fieldGoal: 3, safety: 2, pat: 1, two: 2 },
    kickoffFrom: 35, freeKickFrom: 20, touchbackKickoff: 35, touchbackKickoffOnBounce: 20, kickoffOutOfBounds: 40,
    touchback: 20, patSnap: 85, twoPointSnap: 98, // yards from the offense's own goal line
    holdBack: 8, // a field goal is held this far behind the line of scrimmage
  },
  field: {
    length: 100, endZone: 10, width: 160 / 3,
    hashFromSideline: 70.75 / 3, // each hash mark's distance from its sideline
    numberHeight: 2, numberBottom: 12, // the field numbers' height, and their bottom edge from the sideline
    goal: { crossbar: 10 / 3, width: 18.5 / 3, uprights: 35 / 3 },
  },
};
