// The running prototype: one runner, defenders one at a time, juke or spin at the right moment. Pure and seeded.
// Yards. x is across the field (+ is screen right), y is downfield from where the run starts.
import { forkRng } from '@prime-time/engine/core/rng.js';

export const GOAL = 40;
export const JUKE_TIME = 0.28, SPIN_TIME = 0.4, COOLDOWN = 0.45;
const RUN = 5.5, SPRINT = 7.5, JUKE = 2.8, EDGE = 22, SIGHT = 11, STRIKE = 4.2;

/** How long a tackler takes from committing to arriving. It shortens as rounds go by. */
export const windowFor = (round) => Math.max(0.45, 0.8 - 0.05 * (round - 1));

export function createRun(seed = 1, round = 1) {
  const rnd = forkRng(seed, `dodge:${round}`);
  const count = Math.min(7, 4 + round), gap = (GOAL - 10) / count;
  // every round has all three angles, so no single move gets you home
  const sides = Array.from({ length: count }, (_, i) => [0, -1, 1][i % 3]);
  for (let i = sides.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [sides[i], sides[j]] = [sides[j], sides[i]]; }
  const men = sides.map((side, i) => ({ side, x: (rnd() - 0.5) * 14, y: 10 + i * gap + rnd() * 1.5, vx: 0, vy: 0, state: 'wait', since: 0, left: 0, answer: null }));
  return { seed, round, t: 0, x: 0, y: 0, vx: 0, stamina: 1, sprinting: false, move: null, cool: 0, window: windowFor(round), men, broken: 0, perfect: 0, over: null, events: [] };
}

/** The move that beats a man coming from `side` (-1 from the left, 0 head on, 1 from the right). */
export const beats = (side) => (side === 0 ? 'spin' : side > 0 ? 'left' : 'right');

/** The tackler who has committed and not yet arrived, or null. */
export const threat = (run) => run.men.find((m) => m.state === 'commit') ?? null;

/** Advance by `dt` seconds. `input` is { move: 'left' | 'right' | 'spin' | undefined, sprint: boolean }. */
export function stepRun(run, dt, { move, sprint = false } = {}) {
  run.events = [];
  if (run.over) { for (const m of run.men) m.since += dt; return run; }
  run.t += dt; run.cool = Math.max(0, run.cool - dt);
  if (move && run.cool === 0) {
    run.move = { kind: move, t: 0 }; run.cool = COOLDOWN;
    run.events.push({ type: 'move', kind: move });
    const m = threat(run);
    // one answer for each tackler: the first move made once he has committed
    if (m && !m.answer) m.answer = { kind: move, right: move === beats(m.side), perfect: m.left < run.window * 0.4 };
  }
  run.sprinting = sprint && run.stamina > 0.02;
  run.stamina = Math.max(0, Math.min(1, run.stamina + (run.sprinting ? -0.45 : 0.18) * dt));
  const speed = run.sprinting ? SPRINT : RUN;
  run.vx = 0;
  if (run.move) {
    run.move.t += dt;
    const { kind, t } = run.move;
    if (kind !== 'spin' && t <= JUKE_TIME + dt) run.vx = (kind === 'right' ? 1 : -1) * (JUKE / JUKE_TIME);
    if (t > (kind === 'spin' ? SPIN_TIME : JUKE_TIME)) run.move = null;
  }
  run.x = Math.max(-EDGE, Math.min(EDGE, run.x + run.vx * dt));
  run.y += speed * dt;

  for (const m of run.men) {
    const was = { x: m.x, y: m.y };
    m.since += dt;
    if (m.state === 'wait' && m.y - run.y < SIGHT) { m.state = 'close'; m.since = 0; }
    if (m.state === 'close') {
      // he comes in on his own line, to one side of you or square in front
      m.x += Math.max(-7 * dt, Math.min(7 * dt, run.x + m.side * 2.6 - m.x));
      m.y -= 1.2 * dt;
      if (m.y - run.y < STRIKE && !threat(run)) { m.state = 'commit'; m.since = 0; m.left = run.window; run.events.push({ type: 'commit', side: m.side }); }
    } else if (m.state === 'commit') {
      const k = Math.min(1, dt / Math.max(dt, m.left));
      m.left -= dt;
      if (m.answer?.right) {
        // he dives at where you were
        m.state = 'beaten'; m.since = 0; run.broken++; if (m.answer.perfect) run.perfect++;
        run.events.push({ type: 'broke', perfect: m.answer.perfect });
      } else {
        m.x += (run.x + m.side * 0.5 - m.x) * k; m.y += (run.y + 0.5 - m.y) * k;
        if (m.left <= 0) {
          m.state = 'tackle'; m.since = 0;
          run.over = { td: false, yards: Math.floor(run.y), why: !m.answer ? 'late' : 'wrong', need: beats(m.side) };
          run.events.push({ type: 'tackled' });
        }
      }
    }
    m.vx = (m.x - was.x) / dt; m.vy = (m.y - was.y) / dt;
  }
  if (!run.over && run.y >= GOAL) { run.over = { td: true, yards: GOAL }; run.events.push({ type: 'td' }); }
  return run;
}

/** Points: ten a yard, more for each tackle broken, and a bonus for the end zone. */
export const score = (run) => Math.floor(Math.min(run.y, GOAL)) * 10 + run.broken * 50 + run.perfect * 50 + (run.over?.td ? 300 : 0);
