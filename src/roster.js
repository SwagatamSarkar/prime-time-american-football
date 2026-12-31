// Player builds by position. Pure: no three.js, no DOM. All randomness is seeded through the engine.
// `height` and `girth` are the figure rig's build scales (1 = the rig's standard player).
import { forkRng } from '@prime-time/engine/core/rng.js';

export const BUILDS = {
  qb: { label: 'Quarterback', height: 1.03, girth: 1.14 },
  skill: { label: 'Receiver / back', height: 1.0, girth: 1.06 },
  line: { label: 'Lineman', height: 1.06, girth: 1.5 },
};

export const SKINS = [0xf0c4a0, 0xd9a273, 0xb67b4e, 0x8a5a3a, 0x5e3b27];

/** Fictional kit for the sample. */
export const KITS = {
  home: { jersey: 0x123372, numbers: 0xffffff, numberEdge: 0xd9a21b, helmet: 0xd08a00, stripe: 0xffffff, trim: 0x123372, mask: 0xc3c8d0, pants: 0xd5d9e0, socks: 0x123372, gloves: 0x16181d, shoes: 0x14161a },
  away: { jersey: 0xe9ebef, numbers: 0x7a1220, numberEdge: 0x1a1a1e, helmet: 0x7a1220, stripe: 0xe9ebef, trim: 0x1a1a1e, mask: 0x2a2d33, pants: 0x7a1220, socks: 0xe9ebef, gloves: 0x7a1220, shoes: 0xe9ebef },
};

const OFFENSE = [['qb', 12], ['skill', 24], ['skill', 81], ['skill', 84], ['skill', 11], ['skill', 88], ['line', 72], ['line', 64], ['line', 55], ['line', 68], ['line', 77]];

// Ends and tackles, two linebackers, a fifth back, two corners, two safeties.
const DEFENSE = [['line', 91], ['line', 95], ['line', 97], ['line', 99], ['qb', 52], ['qb', 54], ['skill', 29], ['skill', 21], ['skill', 23], ['skill', 31], ['skill', 33]];

/** The 11 players of one side and unit, the same every time for the same seed. */
export function roster(seed, side = 'home', unit = 'offense') {
  const rnd = forkRng(seed, unit === 'offense' ? `roster:${side}` : `roster:${side}:${unit}`);
  return (unit === 'offense' ? OFFENSE : DEFENSE).map(([build, number]) => {
    const b = BUILDS[build];
    const vary = (v, by) => Math.round((v + (rnd() - 0.5) * by) * 1000) / 1000;
    return { build, number, height: vary(b.height, 0.04), girth: vary(b.girth, 0.06), skin: SKINS[Math.floor(rnd() * SKINS.length)] };
  });
}
