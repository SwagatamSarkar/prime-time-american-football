# Project state
v0.13.0 (merged, not deployed; the live site has 0.12.0), engine v0.27.0. See `HANDOFF.md` for next steps.

## Roadmap (phases from `docs/Plan.md`)
| Phase | Status | Left |
| --- | --- | --- |
| 1. Figures, field, frame rate | Built; gate open | Frame rate readings from the MacBook Air M2 and iPhone 17 |
| 2. One playable drive | Guided offense and defense, with prompts | Play test notes of Jan 1: kick view and camera done (0.11.0), players and running (0.12.0), broadcast depth (0.13.0); sound, intro, tournament left (see `HANDOFF.md`) |
| 3. Full game | Rules and computer play built, not on screen; tutorial started | A full game on screen, rules guide, practice |
| 4. Broadcast | First stadium and crowd | Score bug, replays and cards built (0.13.0). Left: more stadiums, crowd reactions, sound, win probability |
| 5. Release | Not started | Review, fixes, public release, portal build |
| 6. Season | Not started | |
| 7. College football | Teams only, playing by pro rules | College rules |

## Built
| What | Where |
| --- | --- |
| Starter game | `src/lesson.js`, `src/learn.js` |
| Score bug, banners, cards, replay, cutaways | `src/tv.js`, `src/graphics.js`, `src/replay.js`, `src/names.js` |
| 32 teams, setup screen, day to night | `src/teams.js`, `src/setup.js`, `src/look.js` |
| Break tackles | `src/dodge.js`, `src/dodgeview.js` |
| Throw and kick meters, play review, smooth drawing, sound | `src/meters.js`, `src/commentary.js`, `src/smooth.js`, `src/sound.js` |
| Opening, logo | `src/intro.js`, `src/brand.js` |
| Guided drive (pure part) | `src/lesson.js` |
| Guided drive screen, controls, camera | `src/learn.js` |
| Defensive drive (pure part) | `src/stop.js` |
| Prompts and timing feedback | `src/cues.js` |
| Running and blocking poses | `src/anim.js` |
| One move flowing into the next | `src/flow.js` |
| Banner, icon, link preview, README pictures | `tools/make_art.cjs` |
| Throw, catch, tackle and dive; a play on screen | `src/actions.js`, `src/playview.js` |
| Playbook diagrams | `src/diagram.js` |
| Rules and penalties | `src/rules/` |
| Live play, plays, ball | `src/play.js`, `src/plays.js`, `src/ball.js` |
| Returns, loose balls, 22-player kicks | `src/agents.js`, `src/ending.js`, `src/specialteams.js`, `src/kicks.js` |
| Computer coach, whole game | `src/coach.js`, `src/sim.js` |
| Balance, run plays, and sacks with a steered rusher | `tools/balance.mjs`, `tools/runs.mjs`, `tools/passes.mjs`, `tools/rush.mjs` |
| Stadium, crowd, sidelines | `src/stadium.js` |
| Field, 22 players, cameras | `src/view.js`, `src/team.js`, `src/director.js`, `src/playbook.js` |
| Players | `src/roster.js`, `src/rigfigures.js`, `src/gear.js`, `src/helmet.js`, `src/shapes.js`, `src/poses.js` |
| Menu, sample viewer, readout, tiers | `index.html`, `src/main.js`, `src/stage.js`, `src/readout.js`, `src/device.js` |

## Known limits
- The guided drive has no clock, no opposing drive and no punts.
- Kicks reuse the scrimmage players' numbers and builds.
- Balance: every figure is inside targets quoted from memory.
- The crowd only sways and jumps; it does not yet take sides. The play camera shows only a strip of the stands.

## Never verified
A real GPU, a real phone, frame rate, touch on a real screen, Safari, Firefox. The Starter game, Break tackles and the meters have not been checked by a person here. No sound has been listened to by Claude.
