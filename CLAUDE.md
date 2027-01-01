# Prime Time American Football: notes for Claude Code
A game on the shared engine (`@prime-time/engine`, repo prime-time-engine, pinned by tag in `package.json`). Read `HANDOFF.md`, `README.md`, `CHANGELOG.md`, then `docs/Plan.md`. One step per session.

## Hard rules
1. Import the engine by package name; never copy engine files in. An engine change is made in the engine repo, tagged, then pinned here. Ask first.
2. Do not edit the other games. The cricket repo is never touched from here.
3. Sims are pure (no three.js, no DOM), fixed-step and seeded through the engine's `core/rng.js`.
4. Generic names, no real logos. No rulebook text or files: the books are copyrighted and the repo is public.
5. Third-party assets are CC0 only, listed in `ASSET_MANIFEST.md`.
6. localStorage keys start with `football-`. `base: './'` in `vite.config.js`.
7. Full figure detail on Standard and High. Lighter figures on Low only. Phones stay on Low.
8. Phones play sideways or upright (Swagatam, Dec 31).
9. Do not push or publish unless Swagatam says so.

## Commands
```
npm install   npm run dev   npm test   npm run build
npm run check   # all checks (CI runs only tests and build); needs Playwright, see tools/lib/browser.cjs
```

## Working style
- Say plainly what was not verified. Add a CHANGELOG entry per change with a "Not verified" line.
- A visual change must not move `tools/fingerprints.mjs`.
- Show pictures of figure or camera changes before moving on.
