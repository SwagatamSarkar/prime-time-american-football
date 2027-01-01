// The instant replay: the drawn pose of every player and the ball, recorded as the play is shown and played back. View
// only, with the engine's replay recorder; nothing here reads or changes the play.
import { FrameRing, bracket, blend } from '@prime-time/engine/camera/replay.js';
import { collectNodes, frameSize, capture, apply } from '@prime-time/engine/camera/replayrig.js';

const EVERY = 1 / 30; // seconds of play between frames
const FRAMES = 600; // twenty seconds, as long as a play can be

export function createRecorder() {
  let nodes = [], ring = null, t = 0, last = -1, at = 0, saved = null, tmp = null, plan = null;
  return {
    /** A new play: `roots` are everything that moves. */
    begin(roots) {
      nodes = collectNodes(roots);
      const size = frameSize(nodes);
      if (ring?.size !== size) ring = new FrameRing(FRAMES, size);
      ring.clear(); t = 0; last = -1; saved = null; plan = null;
    },
    /** Keep the scene as it is drawn now, `dt` seconds of play after the last call. */
    record(dt) {
      if (!ring) return;
      t += dt;
      if (last >= 0 && t - last < EVERY - 1e-4) return;
      last = t; capture(nodes, ring.push(t));
    },
    get time() { return t; },
    get ready() { return !!ring && ring.length > 10; },
    get playing() { return !!plan; },
    /** Start playing `next` ({ from, to, rateAt } from tv.js), keeping the scene as it is now to go back to. */
    play(next) {
      if (!this.ready) return false;
      saved = new Float32Array(ring.size); capture(nodes, saved); tmp ??= null;
      if (tmp?.length !== ring.size) tmp = new Float32Array(ring.size);
      plan = { ...next, from: Math.max(next.from, ring.time(0)), to: Math.min(next.to, ring.time(ring.length - 1)) };
      at = plan.from;
      return true;
    },
    /** Move on by `dt` real seconds and draw that moment. False once it is over. */
    step(dt) {
      if (!plan) return false;
      at = Math.min(plan.to, at + dt * plan.rateAt(at));
      const { a, b, u } = bracket(ring, at);
      const frame = (i) => ring.data.subarray(ring.slot(i) * ring.size, (ring.slot(i) + 1) * ring.size);
      apply(nodes, blend(tmp, frame(a), frame(b), u));
      return at < plan.to - 1e-3;
    },
    /** Back to how the scene was when the replay began. */
    stop() { if (plan) { apply(nodes, saved); plan = null; } },
  };
}
