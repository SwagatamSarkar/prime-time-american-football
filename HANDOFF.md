# Handoff (Jan 1, 2027, v0.14.0)
## State
- **Step (a) is done: v0.11.0, kick view and closer camera**, merged into `main` and deployed (Jan 1, on Swagatam's word). The live site loaded the menu, Starter game, Learn to play, Break tackles, Field and Player at v0.11.0 with no console errors (headless Chromium, Mac GPU). Ask before any further deploy. Notes 4 and 5 below are answered; still to hear from Swagatam's play test. Cameras: `shot()` in `src/learn.js`, `src/director.js`, `src/kickview.js`. Check with `PORT=5311 node tools/views.cjs` (build first), then `node tools/sheet.cjs out.png 530 files...`.
- **Step (b) is done: v0.12.0, players and running** (`CHANGELOG.md`), with a logo, banner, icon and link preview. Engine v0.27.0. Merged into `main` and deployed (Jan 1, on Swagatam's word). The live site loaded the menu, Starter game, Learn to play, Break tackles, Field and Player at v0.12.0 with no console errors (headless Chromium, Mac GPU); the icon and link preview load. Ask before any further deploy. Still to hear from Swagatam's play test. Small, older: the Player screen's run pose turns the head oddly.
- **Broadcast depth is done: v0.13.0** (`CHANGELOG.md`), merged into `main` and deployed (Jan 1, on Swagatam's word). The live site loaded the menu, Starter game, Learn to play (a run and its replay), Break tackles, Field and Player at v0.13.0 with no console errors (headless Chromium, Mac GPU). Ask before any further deploy. To hear from Swagatam's play test: replay length and angle, how often the sequence plays, the cards. What the drive shows after a play is the `tv` sequence in `src/learn.js`; the rules for it are in `src/tv.js`.
- **Sound is done: v0.14.0** (`CHANGELOG.md`), merged into `main` and deployed (Jan 1, on Swagatam's word). The live site played a run with the new sound and opened Break tackles, Field and Player with no console errors (headless Chromium, Mac GPU). Ask before any further deploy. To hear from Swagatam: how it sounds. Nobody has listened to it: run `node tools/sounds.mjs` for clips in `test-output/sounds/`, or `npm run dev`. The sounds are in `src/sound.js`; what the crowd does is `crowdLevel` and `playSounds` there. The shout synth is adapted from the baseball game (an engine candidate, ask first).
- **Next is intro and splash** (`src/intro.js` still has its own sound), then the tournament mode (pro and college, fictional names).
- Figure sizes in the drive go through `player.resize()` (never scale a figure's root alone: limbs and kit do not follow). Running is `stride()` in `src/anim.js`.
- This Mac is shared with other sessions: they use ports 5198 and 5199. Use `PORT=5311`; phone checks may be slow. `npm install` removes a borrowed Playwright: reinstall with `npm install --no-save --no-package-lock --allow-git=all playwright@1.63.0`.
- After any camera or card change, run `tools/views.cjs`: it reports a ball or a player under a card. All three screens were clean on 0.12.0.
- v0.7.0 is merged into `main` and deployed (Dec 31, on Swagatam's word): Outside right and the Draw fixed (`CHANGELOG.md`).
- v0.7.1 is merged into `main` and deployed (Dec 31, on Swagatam's word): inside runs fixed, run defense stronger.
- v0.7.2 is merged into `main` and deployed (Dec 31, on Swagatam's word): the Keeper has a fake and gains about 4.5 yards.
- v0.7.3 is merged into `main` and deployed (Dec 31, on Swagatam's word): the computer coach calls all 8 new plays (`CHANGELOG.md`).
- v0.7.4 is merged into `main` and deployed (Dec 31, on Swagatam's word): Mesh toned down, Hitches helped (`CHANGELOG.md`).
- v0.8.0 is merged into `main` and deployed (Dec 31, on Swagatam's word): visual pass done before the play test (stadium, crowd, blue sky, lower close view; lighting, crowd motion, boards and towers adapted from the baseball game). The live site loaded Learn to play, Field and Player with no console errors (headless Chromium, Mac GPU).
- v0.9.0 is merged into `main` and deployed (Jan 1, on Swagatam's word): Swagatam's patch (Starter game, Break tackles, charged throws, kick meter, play review, sound, upright phones) plus two fixes (`CHANGELOG.md`). The live site loaded the menu, Starter game, Learn to play, Break tackles, Field and Player with no console errors (headless Chromium, Mac GPU). Ask before any further deploy.
- v0.9.1 is merged into `main` and deployed with 0.10.0 (Jan 1): Break tackles follows the Sound setting, sideways prompts no longer cover players, a stale "Caught!" call is cleared.
- v0.10.0 is merged into `main` and deployed (Jan 1, on Swagatam's word): 16 pro and 16 college teams, setup screen, stadiums in the home colours, day, twilight and night. `src/teams.js`, `src/look.js`, `src/setup.js`. The baseball game is the reference for menus, venues and lighting. The live site loaded the menu, Starter game, Learn to play, Break tackles, Field and Player with no console errors (headless Chromium, Mac GPU). Ask before any further deploy.
- v0.10.1 is merged into `main` and deployed (Jan 1, on Swagatam's word): Dig fixed and catch odds lowered a little (`CHANGELOG.md`). The live site loaded the menu, Break tackles, Field and Player with no console errors (headless Chromium, Mac GPU). Ask before any further deploy.
- Merged branches were deleted on Jan 1; only `main` remains.
- Port 5198 may be held by another game's preview server: run the checks with `PORT=5311 npm run check`.
- Possible next steps for teams (not asked for yet): team strengths, college rules, helmet logos, team names in the score and commentary.
- v0.10.2 is merged into `main` and deployed (Jan 1, on Swagatam's word): Sticks and Levels fixed, computer coach runs more (`CHANGELOG.md`). The live site loaded the menu, Starter game, Learn to play, Break tackles, Field and Player with no console errors (headless Chromium, Mac GPU). Ask before any further deploy.
- **Play test notes (Swagatam, Jan 1, on the live 0.10.1). This is the next work:**
  1. Intro and splash screen: upgrade to the new style used in the other games (baseball is the reference).
  2. In-game sounds are too arcade-like.
  3. Players do not look polished enough; animation should be smoother, with clearer running.
  4. Closer camera, zoomed in on the action.
  5. While kicking and after, the goal posts could not be seen: show the ball travelling past the posts.
- **Also asked (Swagatam, Jan 1): a tournament mode, pro and college, with fictional names.** Step (e), after (a) to (d). Use the 16 pro and 16 college teams; invented tournament and trophy names, never "NFL" or "NCAA" in the game.
- Order, one step each: (a) kick view and closer camera (done), (b) players and running (done), then broadcast depth, (c) sound, (d) intro and splash. Show pictures for a to b and d before merging past them. Check the cameras on an upright phone too.
- Still open: the Starter game is very easy (a first Safe run with no steering scores for 116 of 200 seeds, and the menu always starts the same seed). Hold phase 3 until these notes are done.
- Still owed by Swagatam: frame rate readings (MacBook Air M2, iPhone 17) (the play test notes are above). Ask, do not block on them.
- Push and merge without asking (Swagatam, Dec 31). Ask before deploying.
- Phase 1 step 1 (starter kit, checks, CI files) is built. CI is one thin job (tests, build).
- Step 2 (sample player) was approved on Dec 30.
- Step 3 (field, 22 players, play camera) is built.
- Step 4 (readout) is built. **Waiting for Swagatam's readings** from a MacBook Air M2 and an iPhone 17.
- Published Dec 31: public repo SwagatamSarkar/prime-time-american-football (`main`), live at https://swagatamsarkar.github.io/prime-time-american-football/. CI passed on GitHub; deploys stay by hand. The live site loaded Learn to play, Player and Field with no console errors (headless Chromium, Mac GPU).
- `npm run check` passes on 0.10.1 (browser checks use Metal on a Mac; Playwright can be borrowed: `PLAYWRIGHT` can point at a sister game's `node_modules/playwright`, if one has it).
## Phase 2 sim (Dec 30, started on Swagatam's go-ahead; nothing on screen uses it)
- `createPlay`/`stepPlay(play, input)` take `{ move, throwTo, hold }` for the player's controls. Coordinates: yards from the ball, the ball always spotted in the middle (hash placement is not modelled).
- Penalties, turnover returns and 22-player kicks are in (v0.3.0). Not modelled: offsetting or multiple fouls, penalties on kicks other than a block in the back on a return, fouls on tries, safety kicks as punts, hash marks.
- Dials are `TUNE` in `src/agents.js`; `node tools/balance.mjs 1000`. Targets are from memory. All in range on 0.7.4 (points 26.15, touchdowns 3.12, punts 4.90).
- The 2026 NFL rule book was used to check rules; it is not in the repo and must not be.

## Next
- Visual ideas not done: a crowd that takes sides (`CrowdMood` in the engine's `stadium/crowd`), a lower play camera to show more stadium (changes how a play reads, so after the play test).
- Compare the readings with the targets (60 fps laptop, steady 30 fps phone). If the phone misses: fewer figure meshes on Low (engine change, ask first).
## Carry forward
- Counted on a Mac GPU, field view, v0.8.0: Standard 511 draw calls and 2.80M triangles, Low 278 and 0.50M. These include shadow passes on Standard. Frame rate is unmeasured.
- Gear is 3 or 4 draw calls a player; the rest is the rig's own 8 to 15 meshes. Cutting those needs an engine change (ask first).
- Gear geometry and materials are shared by `createGearShop`; dispose players before the shop.
- A replay recorder must walk `figure.root` and `figure.body` (the cloth's bones are in both).
- Field numbers used by the rules were checked against the rule book; markings drawn on the field were not all checked.

- v0.3.0: the guided drive is on screen (`lesson.js`, `learn.js`). Easy settings are `EASY` in `lesson.js`. Nobody has played it yet.
- Next: Swagatam plays it on laptop and phone; tune the feel from that. Then defense control.
- v0.4.0: intro and home menu added; renamed to prime-time-american-football. The sister games' intro has four balls, this one five.
