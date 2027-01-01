# Quickstart
1. Node 22 or later. `npm install` (`.npmrc` allows the engine's git dependency).
2. `npm run dev`, then open the address it prints.
3. Phone: `npm run build && npx vite preview --host`, open the "Network" address on the same Wi-Fi, hold the phone either way.

## Intro
Plays on a normal visit. `?intro=off` or `?nosplash` skips it; `?intro=on` forces it.

## Guided drive
`?view=learn`, or "Learn to play" on the menu.

`?view=learn&starter` opens the Starter game, `?view=dodge` Break tackles.

## Field view
`?view=field` shows the play camera; add `&cam=high` for the whole field. `lod=1` and `quality=` work here too; `stats=0` hides the readout.

## Reading the frame rate
1. Laptop: `npm run build && npx vite preview --host`, open the "Local" address, choose "Field and formation".
2. iPhone: same Wi-Fi, open the "Network" address in Safari. Allow incoming connections if macOS asks.
3. Turn Low Power Mode off, wait about 10 seconds, then screenshot the box at the bottom left.
4. On the laptop, also read it with "Full detail" off.

## Sample view
Buttons pick the pose, build, kit, gear and detail. Drag to turn the player.
URL options: `?view=sample&pose=stand|ready|three|throw|run&build=qb|skill|line&kit=home|away&turn=0.7&close=1&gear=0&lod=1&quality=low|standard|high&ui=0`

## Checks
| Command | What it checks |
| --- | --- |
| `npm test` | roster, device tiers, poses, asset manifest, pure-module boundary |
| `node tools/determinism.mjs`, `node tools/fingerprints.mjs` | seeded output is stable |
| `node tools/smoke.cjs` | every button, and a lost and restored WebGL context |
| `node tools/mobile.cjs` | phone layout sideways and upright at ten sizes and two fonts |
| `node tools/shots.cjs` | pictures of the sample in `test-output/shots/` |
| `node tools/views.cjs` | pictures of the guided drive's cameras, desktop and phones, in `test-output/views/` (build first) |
| `node tools/make_art.cjs` | the banner, link preview, app icon and README pictures (build first) |
| `node tools/sheet.cjs out.png 530 a.png b.png` | pictures side by side on one sheet |
| `node tools/sounds.mjs` | every sound as a WAV in `test-output/sounds/`, with its level |
| `node tools/actions.cjs` | pictures of the throw, catch and tackle in `test-output/actions/` (needs no build) |
| `node tools/rush.mjs` | how often a steered rusher sacks the passer |
| `node tools/runs.mjs` | yards for every run play against every defense |
| `node tools/passes.mjs` | yards for every pass play against every defense |

The browser checks need Playwright: `npm install --no-save --no-package-lock playwright@1.63.0 && npx playwright install chromium`. Build first.
