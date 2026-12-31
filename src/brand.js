// The Prime Time lettering, balls and this game's logo, as SVG markup. Pure strings, all drawn here: nothing is loaded.
// The lettering and the four other balls follow the Prime Time Games intro used by the sister games.
const LETTERS = {
  A: [76, 'M20 0H56L76 100H49L46 80H30L27 100H0Z M34 56H42L38 28Z'],
  B: [70, 'M0 0H52L67 15V38L58 49L70 61V85L55 100H0Z M26 21V39H41V21Z M26 60V79H44V60Z'],
  C: [66, 'M18 0H66V24H27V76H66V100H18L0 82V18Z'],
  E: [60, 'M0 0H60V23H26V38H52V61H26V77H60V100H0Z'],
  F: [60, 'M0 0H60V23H26V40H52V63H26V100H0Z'],
  G: [70, 'M18 0H68V24H27V76H45V62H36V42H70V100H18L0 82V18Z'],
  I: [28, 'M0 0H28V100H0Z'],
  L: [56, 'M0 0H26V76H56V100H0Z'],
  M: [90, 'M0 0H29L45 36L61 0H90V100H66V45L53 74H37L24 45V100H0Z'],
  N: [73, 'M0 0H27L48 48V0H73V100H46L25 52V100H0Z'],
  O: [70, 'M18 0H52L70 18V82L52 100H18L0 82V18Z M26 23V77H44V23Z'],
  P: [68, 'M0 0H52L68 16V46L52 62H26V100H0Z M26 22V40H42V22Z'],
  R: [70, 'M0 0H52L68 16V44L57 57L70 100H43L33 63H26V100H0Z M26 22V41H42V22Z'],
  S: [66, 'M16 0H66V23H28V38H50L66 54V84L50 100H0V77H39V62H16L0 46V16Z'],
  T: [66, 'M0 0H66V24H46V100H20V24H0Z'],
};

/**
 * A line of lettering centred on x = 500 with its top at `y`. `start` is when its first letter drops in (seconds); leave it out
 * for a still line.
 */
export function word(text, y, scale, fill, start) {
  const gap = 14, space = 34;
  let x = 0, n = 0, out = '';
  for (const c of text) {
    if (c === ' ') { x += space; continue; }
    const [w, d] = LETTERS[c];
    const anim = start === undefined ? '' : ` class="drop" style="animation-delay:${(start + n * 0.05).toFixed(2)}s"`;
    out += `<g transform="translate(${x} 0)"><path${anim} d="${d}" fill-rule="evenodd" fill="${fill}" stroke="#0a1020" stroke-width="8" paint-order="stroke" stroke-linejoin="round"/></g>`;
    x += w + gap; n++;
  }
  return `<g transform="translate(${(500 - ((x - gap) * scale) / 2).toFixed(1)} ${y}) scale(${scale})">${out}</g>`;
}

export const DEFS = `<defs><radialGradient id="ptBall" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#f4efe2"/><stop offset="1" stop-color="#c9c1ab"/></radialGradient>
<linearGradient id="ptGold" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#ffd04a"/><stop offset="1" stop-color="#e8920c"/></linearGradient>
<linearGradient id="ptLeather" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b06030"/><stop offset="1" stop-color="#5e2a12"/></linearGradient></defs>`;

/** Balls of radius `r`, centred on 0 0. */
export const BALLS = {
  football: (r) => `<g transform="rotate(-24)"><path d="M${-r * 1.3} 0C${-r * 0.75} ${-r} ${r * 0.75} ${-r} ${r * 1.3} 0C${r * 0.75} ${r} ${-r * 0.75} ${r} ${-r * 1.3} 0Z" fill="url(#ptLeather)" stroke="#fff" stroke-width="${r * 0.08}"/><path d="M${-r * 0.42} ${-r * 0.3}H${r * 0.42}${[-0.3, -0.1, 0.1, 0.3].map((x) => `M${r * x} ${-r * 0.46}v${r * 0.32}`).join('')}M${-r * 0.82} ${-r * 0.4}Q${-r * 0.68} 0 ${-r * 0.82} ${r * 0.4}M${r * 0.82} ${-r * 0.4}Q${r * 0.68} 0 ${r * 0.82} ${r * 0.4}" fill="none" stroke="#fff" stroke-width="${r * 0.09}" stroke-linecap="round"/></g>`,
  baseball: (r) => `<circle r="${r}" fill="url(#ptBall)" stroke="#fff" stroke-width="${r * 0.07}"/><path d="M${-r * 0.44} ${-r * 0.88}Q${r * 0.1} 0 ${-r * 0.44} ${r * 0.88}M${r * 0.44} ${-r * 0.88}Q${-r * 0.1} 0 ${r * 0.44} ${r * 0.88}" fill="none" stroke="#d2382c" stroke-width="${r * 0.1}" stroke-dasharray="${r * 0.08} ${r * 0.06}"/>`,
  cricket: (r) => `<circle r="${r}" fill="#b3202a" stroke="#fff" stroke-width="${r * 0.07}"/><path d="M${-r * 0.16} ${-r * 0.97}Q${r * 0.1} 0 ${-r * 0.16} ${r * 0.97}M${r * 0.16} ${-r * 0.97}Q${r * 0.42} 0 ${r * 0.16} ${r * 0.97}" fill="none" stroke="#f6e9c8" stroke-width="${r * 0.05}" stroke-dasharray="${r * 0.08} ${r * 0.07}"/><path d="M0 ${-r}Q${r * 0.26} 0 0 ${r}" fill="none" stroke="#f6e9c8" stroke-width="${r * 0.09}"/>`,
  golf: (r) => {
    let s = `<circle r="${r}" fill="url(#ptBall)" stroke="#fff" stroke-width="${r * 0.07}"/>`;
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
      const px = (x + (y & 1) * 0.5) * r * 0.24, py = y * r * 0.21;
      if (Math.hypot(px, py) < r * 0.82) s += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r * 0.065}" fill="#c4c9cf"/>`;
    }
    return s;
  },
  tennis: (r) => `<circle r="${r}" fill="#cfe83a" stroke="#fff" stroke-width="${r * 0.07}"/><path d="M${-r * 0.72} ${-r * 0.69}C${r * 0.02} ${-r * 0.3} ${r * 0.02} ${r * 0.3} ${-r * 0.72} ${r * 0.69}M${r * 0.72} ${-r * 0.69}C${-r * 0.02} ${-r * 0.3} ${-r * 0.02} ${r * 0.3} ${r * 0.72} ${r * 0.69}" fill="none" stroke="#fff" stroke-width="${r * 0.09}"/>`,
};

/**
 * This game's logo, in a 1000 × 450 box: a field and posts, the ball, and the name on the sister games' banner. With
 * `animated`, its parts arrive one after another.
 */
export function logo(animated = false) {
  const at = (cls, delay) => (animated ? ` class="${cls}" style="animation-delay:${delay}s"` : '');
  const stripes = [70, 110, 330, 370].map((y) => `<path d="M310 ${y}H690" stroke="#fff" stroke-width="5"/>`).join('');
  return `<g${at('pop', 0)}><rect x="300" y="20" width="400" height="420" rx="18" fill="#1f7a3d" stroke="#fff" stroke-width="10"/>${stripes}<path d="M430 14V60M570 14V60M430 60H570M500 60V110" fill="none" stroke="#ffd04a" stroke-width="12" stroke-linecap="round"/></g>
<g transform="translate(500 92)"><g${at('spin', 0.9)}>${BALLS.football(50)}</g></g>
<g${at('slam', 0.25)}><rect x="30" y="150" width="940" height="226" rx="18" fill="#0d2350" stroke="#fff" stroke-width="10"/><rect x="48" y="168" width="904" height="190" rx="8" fill="none" stroke="#ffd04a" stroke-width="4"/></g>
${word('PRIME TIME', 186, 0.6, '#fff', animated ? 0.5 : undefined)}${word('AMERICAN FOOTBALL', 268, 0.68, 'url(#ptGold)', animated ? 1.2 : undefined)}`;
}
