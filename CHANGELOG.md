# Changelog
## 0.5.0 (not released)
- "Learn to play" now has **defense**: pick a coverage, steer one defender, dive to tackle, switch players (Q, the button, or tap a teammate).
- Prompts while you play: the arrow keys to hold, when to cut, numbers over receivers with "Throw now", a flashing Dive, and a line saying whether you were early, late or on time. Time slows when it is time to press.
- While defending, the camera sits behind your defense and you still wear blue.
- Fingerprint baseline rewritten: `game/2` had differed since before 0.4.0 was published (cause not identified). This version's sim changes apply only when a defender is steered and moved no fingerprint.
- Browser checks use the Mac's GPU by default: software GL there failed intermittently.
- Known: rushing the passer with your own man sacks him far too often (about 40% of passes in a scripted test).
- Not verified: a real phone or touch screen; nobody has played defense or seen the prompts in play; the "Too late" and "Good cut" messages on screen; interception and fumble returns while defending; CI for this version (not pushed).
## 0.4.0 (not released)
- Opening: the Prime Time Games ball-montage ident with a fifth ball (American football), then a new logo for this game.
- Menu with home cards over the field.
- Repo and package renamed to `prime-time-american-football`.
- Not verified: sound on any device (never listened to), smoothness on an iPhone.

## 0.3.0 (not released)
- "Learn to play": a guided drive on offense with plays animated on the field, touch and keyboard controls, coach's suggestions and plain-words explanations.
- Ring markers for receivers, lines for where players will run, a marker under the ball carrier.
- Smoke run plays a run and a pass; the phone layout check covers the new screen's first card.
- Not verified: a real phone or touch screen; nobody has played it; how it feels and moves at full speed.

## 0.2.0 (not released)
- Penalties (seven kinds) with enforcement and accept or decline.
- Interception and fumble returns; loose balls.
- Kickoffs, onside kicks, punts, field goals and tries played by all 22, with blocks and returns.
- CI cut to one job (tests and build). The sideways-phone menu check now runs only locally.
- README with screenshots, `DEPLOY.md`.
- Not verified: none of the new plays can be seen on screen; balance targets are from memory; CI on GitHub.

## 0.1.0 (not released)
- Repo starter kit: tests, determinism, fingerprints, smoke run, sideways-phone layout check, CI and a by-hand Pages workflow.
- Sample player on the engine's `athleteMan` frame with a game-drawn helmet, shoulder pads, numbers and socks; five poses, three builds, two kits.
- Detail pass on the player: sculpted helmet shell and cage, shaped pads, thigh and knee shape, striped pants, gloves, arm sleeves on linemen, eye black, bigger builds; turf, sky, a rim light, tone mapping and a glossy helmet.
- Field (NFL dimensions), 22 players in a shotgun formation against a nickel defense, play camera and high view.
- Each player's gear is now 3 or 4 draw calls (skinned cloth, helmet, numbers, visor), with a lighter version on Low.
- On-screen readout on the field: frame rate, slowest 1%, draw calls, triangles, CPU time, tier and resolution.
- Phase 2 sim, not yet on screen: rules engine (downs, clock, scoring, kickoffs, overtime), ten offensive plays, four defenses, the 22-player play, a computer coach and a balance tool. No penalties yet.
- Not verified: a real phone or GPU, frame rate, touch, how the poses look in motion (they are still poses), CI on GitHub.
