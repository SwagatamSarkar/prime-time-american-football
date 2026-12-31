// The penalties the game calls, and where each is enforced (2026 NFL rules, summarised). Pure.
// `by` is 'off' or 'def': the side that snapped or kicked, or the other. `yard` is where it happened, in the offense's frame.
export const FOULS = {
  falseStart: { label: 'False start', yards: 5, presnap: true }, // 7-4-2
  offside: { label: 'Offside', yards: 5, presnap: true }, // 7-4-5
  holding: { label: 'Offensive holding', yards: 10 }, // 12-1-3
  defHolding: { label: 'Defensive holding', yards: 5, firstDown: true }, // 8-4-6
  interference: { label: 'Pass interference', spot: true, firstDown: true }, // 8-5
  roughness: { label: 'Unnecessary roughness', yards: 15, firstDown: true }, // 12-2-8
  blockInBack: { label: 'Illegal block in the back', yards: 10, onReturn: true }, // 12-1-3
};

/** A distance penalty never takes more than half the way to the offender's goal line (14-2-1). `toward` is +1 or -1. */
export function markOff(from, yards, toward) {
  const room = toward > 0 ? 100 - from : from;
  const gone = Math.min(yards, room / 2);
  return Math.round((from + toward * gone) * 10) / 10;
}

/** A block in the back on a return: the returning side keeps the ball, ten yards back from the foul (14-3-5). */
export function penaliseReturn(result) {
  const f = result.foul;
  if (!f || !FOULS[f.name].onReturn) return result;
  const toward = f.by === 'def' ? 1 : -1; // back toward the returner's own goal
  const basic = toward > 0 ? Math.max(f.yard, result.end) : Math.min(f.yard, result.end);
  const spot = Math.min(99, Math.max(1, markOff(basic, FOULS[f.name].yards, toward)));
  const { foul, ...rest } = result;
  return { ...rest, end: spot, td: false, touchback: result.touchback, penalised: foul };
}
