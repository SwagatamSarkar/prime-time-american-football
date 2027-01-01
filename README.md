# Prime Time American Football v0.14.0

![Prime Time American Football: American football in your browser, presented like a TV broadcast](docs/banner.jpg)

**Play it:** https://swagatamsarkar.github.io/prime-time-american-football/

**American football in your browser, presented like a TV broadcast.** A stylized 3D game (Three.js + Vite) on the Prime Time engine (pinned: v0.27.0). Nothing to install, no account, nothing sent anywhere. All teams and players are fictional.

Pick from 16 pro and 16 college teams, play in your stadium or theirs, by day, at twilight or at night.

**New to football? Start with "Starter game":** one drive from 25 yards, and any points win. Or "Learn to play": play one drive on offense (a run, then a pass, then plays your coach suggests or any from the playbook) or on defense (steer one player and stop them). The screen shows what to press and when, says whether you were in time, and explains each result in everyday words. The computer plays on easy.

It opens with a short Prime Time Games intro (tap or press a key to move on; `?intro=off` skips it). Added to a phone's home screen, it has its own icon. This is an early build: there is no full game yet.

![The menu](docs/screenshots/menu.jpg)

![The offense and defense lined up, seen from behind the quarterback](docs/screenshots/play-camera.jpg)

![A pass in the guided drive: rings under the receivers show who is open](docs/screenshots/learn-pass.jpg)

![The closer view after the whistle, with the crowd behind the players](docs/screenshots/tackle.jpg)

![After a touchdown: the scorer in close-up, with a name card and the score bug](docs/screenshots/close-up.jpg)

![The instant replay from a low camera](docs/screenshots/replay.jpg)

### The game in three lines
- You get 4 tries to move the ball 10 yards. Make it and you get 4 more.
- Reach the far end for a touchdown (6 points, then a 1-point kick). Stuck but close? Kick a field goal (3).
- When the other team has the ball, you try to stop them.

| | |
| --- | --- |
| ![A quarterback in helmet and shoulder pads](docs/screenshots/player.jpg) | ![The same kit from behind](docs/screenshots/player-back.jpg) |
| Player sample, front | Player sample, back |

![The whole field and the stands from the high camera](docs/screenshots/high-view.jpg)

## Highlights

### On screen now
- **Opening:** tap to start, the Prime Time Games ident, the game's logo, then the menu. Any tap or key moves on. Sound starts only after the first tap.
- **Menu:** Starter game, Learn to play, Break tackles, Player, Field, graphics level.
- **Starter game:** one drive to win, with slower defenders, no turnovers or penalties and wider targets.
- **Break tackles:** run for the end zone and swipe past tacklers one at a time, with a sprint and slow motion.
- **Throwing and kicking:** hold to charge a pass; three presses for a field goal.
- **TV presentation:** a score bug, banners for big plays, close-ups, instant replays in slow motion, name cards with each player's numbers, a drive summary and an opening shot of the stadium.
- **Review:** after each play, what went right, what went wrong and what to try next.
- **Sound:** a home crowd, the pads, ball and whistle, the quarterback's call and broadcast music, all made in code, with a Sound button.
- **Learn to play:** a guided drive from 30 yards out. Steer the runner, tap a receiver to throw, pick from your coach's suggestions or the whole playbook, kick. Or defend: pick a defense, chase, dive, switch players.
- **Playbook:** 16 offensive plays and six defenses, each with a small diagram.
- **Stadium:** a two-tier bowl with a crowd that cheers completed plays, both teams on their sidelines, sponsor boards with invented names, pylons and light towers.
- **Cameras:** close on the action, behind the kicker for kicks with the goal posts in view, and a closer, lower view after the whistle.
- **Animation:** planted running with pumping arms and a lean into turns, short steps under a block, throws, catches, tackles and dives, each flowing into the next.
- **Prompts:** keys to hold, when to cut, throw or dive, and early, late or on-time feedback.
- **Helps for beginners:** slower defenders, blocks that hold longer, slightly slowed time while you pass or when it is time to press, lines showing where players will run, and no penalties until you have run and passed once.
- **Player sample:** helmet and shoulder pads, five poses, three builds, home and away kits.
- **Field and formation:** 22 players lined up, the play camera and a high view.
- **Readout:** frame rate, draw calls and triangles, for checking a phone or laptop.

### In the engine room (not on screen yet)
- **Rules** (2026 NFL, simplified): downs, clock, scoring, tries, kickoffs, two-minute warning, timeouts and overtime.
- **Plays:** 16 offensive calls and six defenses, played by all 22.
- **Turnovers:** interceptions run back, loose balls chased and returned.
- **Kicks:** kickoffs, onside kicks, punts, field goals and tries with coverage, blocks and returns. Whether a field goal is on target follows the kicker's odds.
- **Penalties:** false start, offside, offensive and defensive holding, pass interference, unnecessary roughness, block in the back. The fouled side can decline.
- **A computer coach** and whole computer-against-computer games, every one seeded and repeatable.

## Controls
| In the guided drive | Touch or mouse | Keyboard |
| --- | --- | --- |
| Choose, snap, next | the buttons | Space or Enter for the gold button |
| Steer your runner | drag anywhere (let go and he runs on his own) | arrows or WASD |
| Defending: steer, dive, switch | drag; Dive; Switch or tap a teammate | arrows or WASD; Space; Q |
| Throw | hold on a receiver, lift when the bar is green | hold 1 to 5 (left to right), let go on green |
| Kick | tap three times: start, power, aim | Space three times |
| Break tackles | swipe left, right or up; hold Sprint | arrows; Space |

In the player sample, drag to turn the player. On the field screen: High view, Full detail, Stats.

Phones can be held sideways or upright.

## Run it from source
Node 22 or later.

```
npm install
npm run dev        # local address
npm test           # unit tests
npm run check      # everything, including browser checks (needs Playwright, see QUICKSTART.md)
node tools/make_art.cjs   # the banner, link preview, icon and README pictures (build first)
```

## Code map (`src/`)
| Files | What |
| --- | --- |
| `rules/` | the game as a state machine, field numbers, penalties |
| `play.js`, `agents.js`, `ending.js`, `specialteams.js` | live plays, player behaviour, loose balls and tackles, kicks |
| `plays.js`, `playbook.js`, `kicks.js`, `ball.js` | play calls, formations, kicker odds, ball flight |
| `coach.js`, `sim.js` | computer decisions and whole games |
| `lesson.js`, `stop.js`, `cues.js`, `learn.js`, `anim.js` | the guided drives: offense, defense, prompts, the screen and controls, running poses |
| `view.js`, `stadium.js`, `team.js`, `director.js`, `kickview.js`, `stage.js` | field, stands and crowd, players on it, cameras, the drawn flight of a kick, lights |
| `gear.js`, `helmet.js`, `shapes.js`, `rigfigures.js`, `roster.js`, `poses.js` | players |
| `actions.js`, `playview.js` | throw, catch and tackle motion; a play on screen |
| `dodge.js`, `dodgeview.js` | Break tackles |
| `meters.js`, `commentary.js`, `smooth.js`, `sound.js` | throw and kick meters, the play review, smooth drawing, sound |
| `diagram.js` | the playbook's pictures |
| `flow.js` | one move flowing into the next |
| `tv.js`, `graphics.js`, `replay.js`, `names.js` | the broadcast: what to show, the score bug and cards, the instant replay, invented players' names |
| `intro.js`, `brand.js` | the opening, the lettering and logo |
| `teams.js`, `setup.js`, `look.js` | the teams and kits, the setup screen, day, twilight and night |
| `main.js`, `device.js`, `readout.js` | menu, device tiers, readout |

## Docs
- `HANDOFF.md`: current state and next steps (start here when resuming work)
- `PROJECT_STATE.md`: what is built and what is not
- `QUICKSTART.md`: run, URL options, checks
- `CHANGELOG.md`: version history
- `docs/Plan.md`: the design plan
- `DEPLOY.md`: how the site is published
- `ASSET_MANIFEST.md`: shipped files and where they came from
- `LICENSE`: all rights reserved

## Not yet checked
A real phone, frame rate, touch on a real screen, High graphics, Safari and Firefox. The crowd's movement has been checked only in still pictures. The Starter game, Break tackles and the meters have been checked only by automated checks and screenshots. The sounds have been measured for level and not listened to. The simulation's balance is compared with NFL averages quoted from memory; all of its figures are inside those ranges.

## Repo and licence
https://github.com/SwagatamSarkar/prime-time-american-football. All rights reserved (see `LICENSE`).
