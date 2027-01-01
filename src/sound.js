// The game's sound, on the engine's synth as the baseball game does it: a crowd with voices in it, the pads and the ball,
// the whistle, the quarterback's call and the broadcast's music. Everything is made in code; there are no audio files.
// Nothing plays until a touch or key has unlocked audio.
import { SoundFX } from '@prime-time/engine/audio/audio.js';

const KEY = 'football-sound';

/** How loud the home crowd sits before a play (0 to 0.55): loudest when the visitors face a late down. */
export function crowdLevel(state, hostHasBall) {
  if (state.phase !== 'down') return 0.2;
  let x = 0.1;
  if (state.down >= 3) x += hostHasBall ? 0.08 : 0.3;
  if (state.ballOn >= 80) x += 0.12;
  return Math.min(0.55, x);
}

/**
 * What the home crowd and the stadium do about a finished play: { crowd: ['cheer' | 'groan' | 'ooh', level] or null,
 * music: 'fanfare' | 'riff' | 'drums' | 'first' or null }. `big` is from tv.js, `first` a new first down.
 * Music plays only for the home side.
 */
export function playSounds(r, { big = null, first = false, hostHasBall = true } = {}) {
  if (big) {
    const liked = big.good === hostHasBall, huge = big.kind === 'td' || big.kind === 'turnover';
    if (!liked) return { crowd: huge || big.kind === 'safety' ? ['groan', 1] : ['ooh', 0.6], music: null };
    return { crowd: ['cheer', huge ? 1 : 0.7], music: big.kind === 'td' ? 'fanfare' : big.kind === 'fieldgoal' ? 'riff' : big.kind === 'gain' ? 'first' : 'drums' };
  }
  if (r.type === 'pat') return { crowd: r.good === hostHasBall ? ['cheer', 0.4] : null, music: null };
  if (first) return hostHasBall ? { crowd: ['cheer', 0.4], music: 'first' } : { crowd: ['ooh', 0.3], music: null };
  if (r.incomplete) return { crowd: hostHasBall ? ['ooh', 0.4] : ['cheer', 0.35], music: null };
  return { crowd: null, music: null };
}

// ------------------------------------------------------------ voices
// A shout is a buzzing voice pushed through three resonances (the shape of the mouth), with noise for the consonants.
const AH = [750, 1200, 2500], UH = [640, 1190, 2390], EH = [520, 1850, 2550], OO = [350, 800, 2300], AW = [600, 900, 2500];
const SHOUTS = {
  hut: { v: [[0, ...UH], [0.16, ...UH]], p: [[0, 150], [0.04, 196], [0.16, 128]], breath: 0.05, stop: 0.15, on: [0.02, 0.15] },
  grunt: { v: [[0, ...UH], [0.2, ...AW]], p: [[0, 140], [0.05, 160], [0.2, 90]], breath: 0, stop: null, on: [0, 0.2] },
};
const vary = (k = 0.07) => 1 + (Math.random() * 2 - 1) * k;

/** A murmur of many people talking: hundreds of short syllables at different pitches, rendered once and looped. */
function babble(ctx, secs = 9) {
  const sr = ctx.sampleRate, len = Math.floor(sr * secs), buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
  for (let n = 0; n < 900; n++) {
    const start = Math.floor(Math.random() * len), size = Math.floor(sr * (0.09 + Math.random() * 0.2)), f0 = 95 + Math.random() * 170;
    const f1 = 280 + Math.random() * 520, amp = 0.012 + Math.random() * Math.random() * 0.05;
    const h = Math.max(1, Math.round(f1 / f0)), w = 2 * Math.PI * f0 / sr;
    for (let i = 0; i < size; i++) {
      const env = Math.sin(Math.PI * i / size) ** 2;
      d[(start + i) % len] += amp * env * (Math.sin(w * i * h) + 0.5 * Math.sin(w * i * (h + 1)) + 0.35 * Math.sin(w * i)); // wraps: no seam
    }
  }
  return buf;
}

export class FootballSound extends SoundFX {
  // ---------------------------------------------------------- the crowd: the engine's bed and roar, with voices in them
  _startCrowd() {
    super._startCrowd();
    const ctx = this.ctx, src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = babble(ctx); src.loop = true; lp.type = 'lowpass'; lp.frequency.value = 1500; g.gain.value = 2.4;
    src.connect(lp); lp.connect(g); g.connect(this.crowdGain); src.start();
  }
  /** Many people on one vowel: `from` and `to` are the pitch of the middle of the crowd. */
  _voices(n, dur, { from, to, vowel = AH, gain = 0.02, attack = 0.25, spread = 0.3 }) {
    const ctx = this.ctx, mouth = ctx.createBiquadFilter(), second = ctx.createBiquadFilter(), bus = ctx.createGain();
    mouth.type = second.type = 'bandpass'; mouth.frequency.value = vowel[0]; second.frequency.value = vowel[1]; mouth.Q.value = 2.5; second.Q.value = 4;
    mouth.connect(bus); second.connect(bus); bus.connect(this.master);
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = this._t(Math.random() * 0.22), len = dur * (0.65 + Math.random() * 0.35), k = vary(spread);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(from * k, at); o.frequency.linearRampToValueAtTime(to * k * vary(0.06), at + len * 0.7);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + Math.min(attack, len * 0.5)); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
      o.connect(g); g.connect(mouth); g.connect(second); o.start(at); o.stop(at + len + 0.05);
    }
  }
  cheer(level = 0.5) {
    super.cheer(level);
    if (this.ctx && level > 0) this._voices(Math.round(8 + 14 * level), 1.2 + level * 1.8, { from: 230, to: 330, gain: 0.012 + 0.022 * level });
  }
  ooh(level = 0.5) {
    super.ooh(level);
    if (this.ctx) this._voices(12, 0.9 + level * 0.5, { from: 200, to: 260, vowel: OO, gain: 0.012 + 0.016 * level });
  }
  groan() {
    super.groan();
    if (this.ctx) this._voices(12, 1.2, { from: 230, to: 140, vowel: AW, gain: 0.022 });
  }
  gasp() {
    super.gasp();
    if (this.ctx) this._voices(9, 0.5, { from: 250, to: 370, vowel: EH, gain: 0.06, attack: 0.12 });
  }

  /** Air moving: a throw, a wipe, a man lunging. Louder than the engine's whoosh, to be heard over the crowd. */
  rush(gain = 0.4, dur = 0.22) {
    if (this.ctx) this._noise(this._t(), dur, { type: 'bandpass', f: 350, f2: 1900, q: 1.1, gain, attack: dur * 0.45 });
  }

  // ---------------------------------------------------------- one voice
  _shout(kind, delay = 0, loud = 0.5) {
    const ctx = this.ctx, s = SHOUTS[kind], t0 = this._t(delay), tune = vary(0.04);
    const voice = ctx.createOscillator(), env = ctx.createGain();
    voice.type = 'sawtooth';
    for (const [at, hz] of s.p) voice.frequency[at === s.p[0][0] ? 'setValueAtTime' : 'linearRampToValueAtTime'](hz * tune, t0 + at);
    const [start, end] = s.on;
    env.gain.setValueAtTime(0.0001, t0 + start); env.gain.exponentialRampToValueAtTime(loud, t0 + start + 0.025);
    env.gain.setValueAtTime(loud, t0 + Math.max(start + 0.03, end - 0.07)); env.gain.exponentialRampToValueAtTime(0.0001, t0 + end);
    [[1, 8, 0.5], [2, 10, 0.32], [3, 12, 0.14]].forEach(([i, q, g]) => {
      const f = ctx.createBiquadFilter(), out = ctx.createGain(); f.type = 'bandpass'; f.Q.value = q; out.gain.value = g;
      s.v.forEach((shape, n) => f.frequency[n ? 'linearRampToValueAtTime' : 'setValueAtTime'](shape[i], t0 + shape[0]));
      voice.connect(f); f.connect(out); out.connect(env);
    });
    env.connect(this.master);
    voice.start(t0 + start); voice.stop(t0 + end + 0.05);
    if (s.breath) this._noise(t0, s.breath, { type: 'bandpass', f: 1500, q: 0.7, gain: 0.08 * loud, attack: 0.02 }); // the H
    if (s.stop) this._noise(t0 + s.stop, 0.03, { type: 'bandpass', f: 3600, q: 1.2, gain: 0.2 * loud, attack: 0.002 }); // the T
  }

  // ---------------------------------------------------------- the field
  /** Two men in pads meeting: a hard shell click, a crunch and the weight behind it. */
  pads(vol = 1, delay = 0) {
    if (!this.ctx) return;
    const t = this._t(delay), v = vary(0.15);
    this._noise(t, 0.018, { type: 'bandpass', f: 2600 * v, q: 2.5, gain: 0.5 * vol, attack: 0.001 });
    this._noise(t, 0.09, { type: 'bandpass', f: 1100 * v, f2: 380, q: 0.9, gain: 0.5 * vol, attack: 0.002 });
    this._tone(t, 0.12, { f: 125 * v, f2: 52, gain: 0.45 * vol, attack: 0.002 });
  }
  /** The ball into hands: a leather slap. */
  leather(vol = 1, delay = 0) {
    if (!this.ctx) return;
    const t = this._t(delay), v = vary(0.1);
    this._noise(t, 0.012, { type: 'highpass', f: 2000, q: 0.8, gain: 0.34 * vol, attack: 0.001 });
    this._noise(t, 0.06, { type: 'bandpass', f: 900 * v, f2: 400, q: 1.5, gain: 0.6 * vol, attack: 0.001 });
    this._tone(t, 0.07, { f: 190 * v, f2: 85, gain: 0.3 * vol, attack: 0.001 });
  }
  /** Something heavy landing on grass. */
  turf(vol = 1, delay = 0) {
    if (!this.ctx) return;
    const t = this._t(delay);
    this._noise(t, 0.22, { type: 'lowpass', f: 700, f2: 160, q: 0.7, gain: 0.4 * vol, attack: 0.004 });
    this._tone(t, 0.18, { f: 82, f2: 38, gain: 0.4 * vol, attack: 0.004 });
  }
  /** The referee's pea whistle: two close notes, fluttering. */
  whistle(delay = 0, length = 0.42) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = this._t(delay), env = ctx.createGain(), pea = ctx.createGain(), roll = ctx.createOscillator(), depth = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(0.085, t + 0.025); env.gain.setValueAtTime(0.085, t + length - 0.06); env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    roll.frequency.value = 34; depth.gain.value = 0.45; pea.gain.value = 0.55; roll.connect(depth).connect(pea.gain);
    for (const hz of [2260, 2390]) { const o = ctx.createOscillator(); o.frequency.value = hz; o.connect(pea); o.start(t); o.stop(t + length + 0.02); }
    pea.connect(env).connect(this.master); roll.start(t); roll.stop(t + length + 0.02);
    this._noise(t, length, { type: 'bandpass', f: 2320, q: 7, gain: 0.07, attack: 0.02 });
  }
  /** The quarterback's call, the ball slapped back and the lines meeting. */
  snap() {
    if (!this.ctx) return;
    this._shout('hut', 0, 0.55); this.leather(0.6, 0.15);
    for (let i = 0; i < 5; i++) this.pads(0.35 + Math.random() * 0.3, 0.3 + Math.random() * 0.28);
  }
  /** A foot through the ball. */
  kick() {
    if (!this.ctx) return;
    const t = this._t();
    this._noise(t, 0.02, { type: 'highpass', f: 1800, q: 0.8, gain: 0.5, attack: 0.001 });
    this._noise(t, 0.08, { type: 'bandpass', f: 600, f2: 220, q: 1.2, gain: 0.6, attack: 0.001 });
    this._tone(t, 0.2, { f: 145, f2: 48, gain: 0.55, attack: 0.001 });
  }
  tackle(vol = 1) {
    if (!this.ctx) return;
    this.pads(1.1 * vol); this._shout('grunt', 0.03, 0.4 * vol); this.pads(0.5 * vol, 0.09); this.turf(vol, 0.16);
  }

  // ---------------------------------------------------------- the prompts: soft, but heard over the crowd
  /** A wooden bar struck: the note and a faint overtone. */
  _bar(hz, delay = 0, gain = 0.26) {
    const t = this._t(delay);
    this._tone(t, 0.16, { f: hz, f2: hz, gain, attack: 0.004 });
    this._tone(t, 0.06, { f: hz * 3.9, f2: hz * 3.9, gain: gain * 0.18, attack: 0.002 });
  }
  now() { if (this.ctx) { this._bar(659); this._bar(988, 0.08); } }
  sweet() { if (this.ctx) this._bar(1047, 0, 0.24); }
  tick() { if (this.ctx) this._noise(this._t(), 0.025, { type: 'bandpass', f: 1900, q: 3, gain: 0.6, attack: 0.001 }); }

  // ---------------------------------------------------------- music and broadcast
  _brass(delay, dur, hz, gain = 0.05) {
    const ctx = this.ctx, t = this._t(delay), lp = ctx.createBiquadFilter(), env = ctx.createGain();
    lp.type = 'lowpass'; lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(hz * 1.5, t); lp.frequency.exponentialRampToValueAtTime(hz * 6, t + 0.05); lp.frequency.exponentialRampToValueAtTime(hz * 3, t + dur);
    env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(gain, t + 0.035); env.gain.setValueAtTime(gain, t + Math.max(0.05, dur - 0.08)); env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06);
    for (const d of [0.996, 1, 1.005]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz * d; o.connect(lp); o.start(t); o.stop(t + dur + 0.1); }
    lp.connect(env).connect(this.master);
  }
  _bass(delay, gain = 0.4) { this._tone(this._t(delay), 0.22, { f: 110, f2: 46, gain, attack: 0.002 }); }
  _snare(delay, gain = 0.16) {
    this._noise(this._t(delay), 0.09, { type: 'highpass', f: 1600, q: 0.6, gain, attack: 0.001 });
    this._tone(this._t(delay), 0.07, { f: 210, f2: 170, type: 'triangle', gain: gain * 0.7, attack: 0.001 });
  }
  _cymbal(delay, gain = 0.1) { this._noise(this._t(delay), 1.1, { type: 'highpass', f: 5200, q: 0.5, gain, attack: 0.004 }); }
  /** A touchdown: a drum pickup into a held brass chord. */
  fanfare(delay = 0) {
    if (!this.ctx) return;
    [0, 0.09, 0.18].forEach((at) => this._snare(delay + at));
    [[0.3, 0.16, 392], [0.48, 0.16, 392], [0.66, 0.16, 392], [0.84, 0.3, 523], [1.2, 0.14, 494], [1.36, 0.9, 587]].forEach(([at, dur, hz]) => { this._brass(delay + at, dur, hz); this._brass(delay + at, dur, hz / 2, 0.035); this._bass(delay + at); });
    this._brass(delay + 1.36, 0.9, 740, 0.03); this._cymbal(delay + 1.36, 0.14);
  }
  /** Three points: two bright notes. */
  riff(delay = 0) {
    if (!this.ctx) return;
    [[0, 0.14, 440], [0.16, 0.14, 554], [0.32, 0.55, 659]].forEach(([at, dur, hz]) => { this._brass(delay + at, dur, hz); this._bass(delay + at, 0.3); });
    this._cymbal(delay + 0.32);
  }
  /** The drum line, for a stop. */
  drums(delay = 0) {
    if (!this.ctx) return;
    for (const at of [0, 0.14, 0.28, 0.35, 0.42, 0.56]) { this._snare(delay + at); this._bass(delay + at, at === 0.56 ? 0.5 : 0.22); }
    this._cymbal(delay + 0.56);
  }
  /** Moving the chains. */
  first(delay = 0) {
    if (!this.ctx) return;
    [0, 0.12].forEach((at) => this._snare(delay + at, 0.12)); this._brass(delay + 0.24, 0.12, 523, 0.04); this._brass(delay + 0.38, 0.32, 784, 0.045); this._bass(delay + 0.38, 0.3);
  }
  /** The broadcast's sting: a rising sweep into a low hit and a short chord. */
  sting() {
    if (!this.ctx) return;
    const t = this._t();
    this._noise(t, 0.4, { type: 'bandpass', f: 300, f2: 3600, q: 1.1, gain: 0.12, attack: 0.28 });
    this._bass(0.3, 0.45);
    for (const hz of [262, 392, 523]) this._brass(0.3, 0.4, hz, 0.022);
  }
  /** The stadium announcer's chime: three soft notes. */
  chime() {
    if (!this.ctx) return;
    const t = this._t();
    [523, 659, 784].forEach((f, i) => this._tone(t + 0.16 * i, 0.5, { f, f2: f, gain: 0.14, attack: 0.01 }));
  }
}

/** Every sound by name, as the game asks for it. */
export const CUES = {
  snap: (s) => s.snap(),
  kick: (s) => s.kick(),
  throw: (s) => { s.rush(0.5); s.leather(0.5); },
  catch: (s) => s.leather(1.3),
  drop: (s) => { s.turf(1); s.leather(0.9); },
  tackle: (s) => s.tackle(),
  whistle: (s) => s.whistle(0.25),
  now: (s) => s.now(),
  tick: (s) => s.tick(),
  sweet: (s) => s.sweet(),
  dive: (s) => { s.rush(0.35); if (s.ctx) s._shout('grunt', 0, 0.7); },
  // Break tackles
  lunge: (s) => { s.rush(0.35); if (s.ctx) s._shout('grunt', 0.02, 0.65); },
  cut: (s) => s.ctx && s._noise(s._t(), 0.12, { type: 'bandpass', f: 2800, f2: 1100, q: 1.1, gain: 0.55, attack: 0.01 }),
  broke: (s) => { s.pads(1); s.pads(0.4, 0.07); s.cheer(0.4); },
  tackled: (s) => { s.tackle(); s.groan(); },
  // the stadium and the broadcast
  fanfare: (s) => s.fanfare(0.5),
  riff: (s) => s.riff(0.5),
  drums: (s) => s.drums(0.5),
  first: (s) => s.first(0.4),
  sting: (s) => s.sting(),
  wipe: (s) => s.rush(0.4, 0.35),
  chime: (s) => s.chime(),
  gasp: (s) => s.gasp(),
};

export function createSound() {
  const fx = new FootballSound();
  try { fx.muted = localStorage.getItem(KEY) === 'off'; } catch { /* private mode */ }
  // a hidden tab keeps quiet
  const hidden = () => { if (!fx.ctx) return; if (document.hidden) fx.ctx.suspend(); else fx.ctx.resume(); };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', hidden);
  return {
    unlock() { try { fx.init(); } catch { /* no sound */ } },
    play(name) { if (!fx.muted) CUES[name]?.(fx); },
    /** The home crowd's answer to a play, from playSounds. */
    react({ crowd, music }) {
      if (fx.muted) return;
      if (crowd) { const [kind, level] = crowd; if (kind === 'groan') fx.groan(); else fx[kind](level); }
      if (music) CUES[music](fx);
    },
    /** The murmur before the next play, from crowdLevel. */
    crowd(level) { fx.setPressure(level); },
    /** The crowd building while a pass is in the air. */
    swell(seconds) { if (!fx.muted) fx.suspense(seconds); },
    get on() { return !fx.muted; },
    toggle() { const muted = fx.toggleMute(); try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch { /* private mode */ } return !muted; },
    dispose() { if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', hidden); fx.ctx?.close(); fx.ctx = null; },
  };
}
