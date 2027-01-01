// Short sound cues made in code. Nothing plays until a touch or key has unlocked audio.
const KEY = 'football-sound';
export function createSound() {
  let ctx = null, on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* private mode */ }
  function tone(from, to, length, gain, type = 'sine', delay = 0) {
    if (!ctx || !on) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + length);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + length + 0.02);
  }
  const CUES = {
    snap: () => tone(220, 120, 0.07, 0.35, 'square'),
    now: () => { tone(880, 880, 0.08, 0.2); tone(1320, 1320, 0.1, 0.2, 'sine', 0.09); },
    tick: () => tone(700, 700, 0.04, 0.12, 'triangle'),
    sweet: () => tone(1180, 1180, 0.09, 0.22),
    throw: () => tone(500, 180, 0.18, 0.18, 'triangle'),
    catch: () => { tone(200, 90, 0.1, 0.4); tone(660, 880, 0.16, 0.16, 'sine', 0.06); },
    miss: () => tone(300, 140, 0.3, 0.2, 'sawtooth'),
    hit: () => tone(120, 35, 0.32, 0.6),
    kick: () => tone(180, 60, 0.14, 0.6),
    whistle: () => { tone(2300, 2250, 0.28, 0.1, 'square'); },
    // Break tackles
    lunge: () => tone(880, 880, 0.08, 0.18),
    cut: () => tone(380, 160, 0.09, 0.08, 'triangle'),
    broke: () => tone(150, 40, 0.28, 0.5),
    tackled: () => tone(110, 30, 0.4, 0.6),
    td: () => tone(440, 880, 0.5, 0.25, 'square'),
    score: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.18, 0.2, 'square', i * 0.12)),
  };
  return {
    unlock() { try { ctx ??= new AudioContext(); ctx.resume(); } catch { /* no sound */ } },
    play: (name) => CUES[name]?.(),
    get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ } return on; },
    dispose() { ctx?.close(); ctx = null; },
  };
}
