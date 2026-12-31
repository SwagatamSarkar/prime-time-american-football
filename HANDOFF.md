# Handoff (Dec 31, 2026, v0.6.0)
## State
- v0.6.0 is on branch `v0.6.0`, **not pushed, not merged, not deployed**. `main` and the live site are v0.5.0.
- In it: the easy sack fixed (`tools/rush.mjs` measures it; dials `seeRush`, `body`, `squeeze`, `guard` in `src/agents.js`, which act only on a steered rusher), throw, catch and tackle animation (`src/actions.js`, `src/playview.js`; pictures with `node tools/actions.cjs`), a close camera after the whistle, and a playbook with 8 new plays.
- Next session:
  1. Ask Swagatam to approve the animation pictures and camera, then push and merge if told to.
  2. Tune from the play test of 0.5.0 or 0.6.0.
  3. Weak plays: Outside right (under 1 yard), Draw against man or a rush. The computer coach does not call the new plays (adding them moves the fingerprints).
  4. Hold phase 3 (full game on screen) until the controls have been play-tested.
- Still owed by Swagatam: frame rate readings (MacBook Air M2, iPhone 17) and a play test of 0.5.0. Ask, do not block on them.
- Ask before pushing, merging or deploying.
- Phase 1 step 1 (starter kit, checks, CI files) is built. CI is one thin job (tests, build).
- Step 2 (sample player) was approved on Dec 30.
- Step 3 (field, 22 players, play camera) is built.
- Step 4 (readout) is built. **Waiting for Swagatam's readings** from a MacBook Air M2 and an iPhone 17.
- Published Dec 31: public repo SwagatamSarkar/prime-time-american-football (`main`), live at https://swagatamsarkar.github.io/prime-time-american-football/. CI passed on GitHub; deploys stay by hand. The live site loaded Learn to play, Player and Field with no console errors (headless Chromium, Mac GPU).
- `npm run check` passes on 0.6.0 (browser checks use Metal on a Mac).
## Phase 2 sim (Dec 30, started on Swagatam's go-ahead; nothing on screen uses it)
- `createPlay`/`stepPlay(play, input)` take `{ move, throwTo, hold }` for the player's controls. Coordinates: yards from the ball, the ball always spotted in the middle (hash placement is not modelled).
- Penalties, turnover returns and 22-player kicks are in (v0.3.0). Not modelled: offsetting or multiple fouls, penalties on kicks other than a block in the back on a return, fouls on tries, safety kicks as punts, hash marks.
- Dials are `TUNE` in `src/agents.js`; `node tools/balance.mjs 1000`. Targets are from memory. Out: yards a run (about 3.6 against 3.8 to 4.9), punts (about 5.4 against 3 to 5).
- The 2026 NFL rule book was used to check rules; it is not in the repo and must not be.

## Next
- Compare the readings with the targets (60 fps laptop, steady 30 fps phone). If the phone misses: fewer figure meshes on Low (engine change, ask first).
## Carry forward
- Counted on software rendering, field view: Standard 486 draw calls and 2.18M triangles (464 and 1.34M at `setLod(1)`), Low 256 and 0.40M. These include shadow passes on Standard. Frame rate is unmeasured.
- Gear is 3 or 4 draw calls a player; the rest is the rig's own 8 to 15 meshes. Cutting those needs an engine change (ask first).
- Gear geometry and materials are shared by `createGearShop`; dispose players before the shop.
- A replay recorder must walk `figure.root` and `figure.body` (the cloth's bones are in both).
- Field numbers used by the rules were checked against the rule book; markings drawn on the field were not all checked.

- v0.3.0: the guided drive is on screen (`lesson.js`, `learn.js`). Easy settings are `EASY` in `lesson.js`. Nobody has played it yet.
- Next: Swagatam plays it on laptop and phone; tune the feel from that. Then defense control.
- v0.4.0: intro and home menu added; renamed to prime-time-american-football. The sister games' intro has four balls, this one five.
