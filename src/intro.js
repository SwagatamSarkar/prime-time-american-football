// The opening: "Tap to start", the Prime Time Games ident (balls fly in), then this game's logo. A tap or key moves on.
// Sound is made here and starts only after that first tap.
import { DEFS, BALLS, word, logo } from './brand.js';

/** Whether to show it: not in automated browsers or when the address asks to skip; `?intro=on` forces it. */
export function wantsIntro(query, automated) {
  if (query.get('intro') === 'on') return true;
  return !(automated || query.get('intro') === 'off' || query.has('nosplash') || query.has('view'));
}

const CSS = `#intro{position:fixed;inset:0;z-index:40;background:radial-gradient(circle at 50% 45%,#173266,#04070d 75%);cursor:pointer;color:#fff}
#intro svg{width:100%;height:100%;display:block;overflow:visible}
#intro .drop,#intro .pop,#intro .slam,#intro .spin,#intro .fly,#intro .flash{transform-box:fill-box;transform-origin:center}
#intro .drop{animation:ptDrop .42s cubic-bezier(.2,1.4,.4,1) both}@keyframes ptDrop{from{opacity:0;transform:translateY(-70px) scale(1.25)}}
#intro .pop{animation:ptPop .6s cubic-bezier(.2,1.5,.4,1) both}@keyframes ptPop{from{opacity:0;transform:scale(0)}}
#intro .slam{animation:ptSlam .45s cubic-bezier(.2,.9,.2,1) both}@keyframes ptSlam{from{opacity:0;transform:scale(2.2)}}
#intro .spin{animation:ptSpin .9s cubic-bezier(.2,.8,.2,1) both}@keyframes ptSpin{from{transform:translate(-520px,260px) rotate(-900deg) scale(.3);opacity:0}15%{opacity:1}}
#intro .fly{animation:ptFly 1.5s cubic-bezier(.5,0,.3,1) both}
@keyframes ptFly{from{transform:translate(var(--x),var(--y)) rotate(-720deg) scale(1.6)}60%{transform:translate(calc(var(--x)*-.18),calc(var(--y)*-.18))}to{transform:none}}
#intro .flash{animation:ptFlash .5s ease-out both}@keyframes ptFlash{0%{opacity:0}20%{opacity:.95}100%{opacity:0}}
#intro .late{animation:ptLate .3s both}@keyframes ptLate{from{opacity:0}}
#intro .blink{animation:ptBlink 1.4s ease-in-out infinite}@keyframes ptBlink{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){#intro *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}}`;

const prompt = (y, text, delay = 0) => `<g class="late" style="animation-delay:${delay}s"><text class="blink" style="animation-delay:${delay}s" x="500" y="${y}" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-size="40" font-weight="800" letter-spacing="7">${text}</text></g>`;
const FLIGHT = [['baseball', 180, -600, -420], ['cricket', 340, 600, -420], ['football', 500, 0, 560], ['golf', 660, -600, 420], ['tennis', 820, 600, 420]];

const SCENES = {
  tap: () => `<circle cx="500" cy="330" r="80" fill="none" stroke="#ffd04a" stroke-width="10"/><path d="M478 292L544 330L478 368Z" fill="#ffd04a"/>${prompt(500, 'TAP TO START')}`,
  studio: () => `${FLIGHT.map(([ball, x, dx, dy], i) => `<g transform="translate(${x} 580)"><g class="fly" style="--x:${dx}px;--y:${dy}px;animation-delay:${i * 0.07}s">${BALLS[ball](ball === 'football' ? 46 : 52)}</g></g>`).join('')}
    <rect class="flash" style="animation-delay:1.45s" x="-2000" y="-2000" width="5000" height="5000" fill="#fff" opacity="0"/>${word('PRIME TIME', 230, 1.05, '#fff', 1.6)}${word('GAMES', 365, 1, 'url(#ptGold)', 2.15)}`,
  game: () => `<g transform="translate(0 120)">${logo(true)}</g>${prompt(700, 'TAP TO PLAY', 2.4)}`,
};

export function showIntro(done) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const el = document.createElement('div');
  el.id = 'intro'; el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'Intro: tap to continue'); el.tabIndex = 0;
  document.body.appendChild(el);
  let phase, timer = 0, audio = null;

  const tone = (f, at, len, type = 'triangle', volume = 0.12, to = 0) => {
    const o = audio.createOscillator(), g = audio.createGain(), n = audio.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, n);
    if (to) o.frequency.exponentialRampToValueAtTime(to, n + len);
    g.gain.setValueAtTime(0.001, n); g.gain.exponentialRampToValueAtTime(volume, n + 0.02); g.gain.exponentialRampToValueAtTime(0.001, n + len);
    o.connect(g).connect(audio.destination); o.start(n); o.stop(n + len + 0.05);
  };
  const sting = () => {
    if (!audio) return;
    if (phase === 'studio') { [523, 659, 784, 988].forEach((f, i) => tone(f, i * 0.08, 0.35)); tone(70, 1.45, 0.7, 'sine', 0.3, 35); [523, 659, 784].forEach((f) => tone(f, 1.6, 1.3, 'sawtooth', 0.07)); }
    if (phase === 'game') { tone(150, 0.25, 0.3, 'sine', 0.3, 50); tone(700, 1.8, 0.14, 'square', 0.1, 300); [659, 880].forEach((f, i) => tone(f, 1.95 + i * 0.14, 0.8)); }
  };
  // a new audio context for each scene, so a skipped sting stops
  const sound = () => {
    audio?.close(); audio = null;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (Context) try { audio = new Context(); audio.resume(); } catch { audio = null; }
  };
  const scene = (name) => {
    clearTimeout(timer);
    phase = name; el.dataset.phase = name;
    el.innerHTML = `<svg viewBox="0 0 1000 800" preserveAspectRatio="xMidYMid meet">${DEFS}${SCENES[name]()}</svg>`;
    sting();
    if (name === 'studio') timer = setTimeout(() => { sound(); scene('game'); }, 3300);
  };
  const next = () => {
    if (phase !== 'game') { sound(); scene(phase === 'tap' ? 'studio' : 'game'); return; }
    clearTimeout(timer); window.removeEventListener('keydown', key, true);
    audio?.close(); el.remove(); style.remove(); done();
  };
  const key = (e) => { if (e.key === 'Tab') return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) next(); };
  el.addEventListener('click', next);
  window.addEventListener('keydown', key, true);
  scene('tap');
}
