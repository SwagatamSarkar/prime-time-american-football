# Prime Time American Football: feasibility and design

Updated Dec 30, 2026 (after the repo check) · @Swagatam Sarkar · replaces the earlier Dec 30 and Dec 20 versions

Checked against: engine 0.25.0, cricket 9.9.1, golf 0.29.1, tennis 0.35.0, baseball 0.38.1 (the default branch of each repo). Engine pins: golf 0.25.0, cricket and baseball 0.24.0, tennis 0.23.0.

## Start condition (Dec 30)

Nothing blocks phase 1. Golf is paused (0.29.1). Baseball (0.38.1) still has a between-innings change, small fixes and a play test before its freeze; football can start meanwhile. Football gets its own repo and pins engine v0.25.0 (also the latest tag on Dec 30), so an engine change it needs does not reach baseball until baseball moves its pin.

## Starting the build (Dec 31, on the laptop)

Phase 1 is approved to build. Steps 1 and 2 were built on Dec 30; step 2 waits for approval (see `HANDOFF.md`).

1. Repo starter kit and check tools, including the sideways-phone menu check.
2. One sample player with helmet and shoulder pads on the `athleteMan` frame. Stop for approval of the pictures.
3. 22 players in formation, the field and the play camera.
4. Frame rate and draw call readout for phone and laptop.

- The `prime-time-american-football` repo is not made yet. Build it locally and hand over the files.
- Push or publish only when Swagatam says so. CI cannot run until the repo is pushed, so run the same checks locally until then.
- Do not change the engine or other games without asking. Phase 1 is not expected to need an engine change.

## Verdict

Yes, and it is more feasible than it was on Dec 20. The shared figure rig, planted feet, motion blending, post chain and scenery modules now exist and are in use in shipped games. The football-specific work is unchanged: 22 players running a play, and the rules around it.

The main open risk has moved from "there is no shared figure" to "can a phone draw 22 of them".

- **Easier AI than soccer.** Each player gets an assignment from a play definition, so the AI is a play interpreter.
- **Heavier rules and content.** Downs, clock, penalties, special teams, turnovers and a playbook, each with tests.
- **Controls.** Call a play, then control one player at a time with the other 21 on AI.

## Decisions (Dec 29)

| Question | Decision |
| --- | --- |
| When it starts | When you say so; baseball finishing is not a condition |
| Rules | NFL-style first; college football added with season mode |
| College depth | Teams, stadiums and atmosphere; season, conferences and rankings; playoff and bowls; distinct playbooks |
| Phones | Sideways or upright (changed in 0.9.0; was landscape only), light graphics |
| Desktop | Higher graphics settings with richer visuals |
| First public release | One full game; season and playoffs later |
| This document | Phase 1 approved for build (Dec 30); later phases are plan only |
| Figure detail | Full (`setLod(0)`) on Standard and High; lighter figures on Low only |
| Phone testing | Over home Wi-Fi from the laptop; nothing published |
| Game repo | Not made yet; files are handed over |

Still in force from before: full 11v11 with real rules, gameplay before broadcast presentation, generic names and no real logos.

## Football in one page

- Each team has 11 players on the field. One side attacks (offense), the other defends.
- The offense has four tries (downs) to gain 10 yards. If it succeeds, it gets four new ones. If not, the other team takes over.
- On most fourth downs a team kicks the ball away (punt) or tries a field goal.
- A touchdown is 6 points, followed by a 1-point kick or a 2-point play. A field goal is 3. Tackling the ball carrier in his own end zone is a safety, worth 2.
- A game is four quarters. The clock sometimes stops and sometimes runs, which drives much of the late-game strategy.
- A play is usually a run (the ball is carried) or a pass (the quarterback throws it forward).

The game should teach this as it goes: a tutorial, a "why" line after penalties and odd calls, and suggested plays.

## What changed since Dec 20

| Dec 20 plan said | Now |
| --- | --- |
| Phase 0 builds the camera standard and shared figure rig | Done. `figure/rig.js` is in the engine and all four games use it; `camera/figuresize.js` checks figure heights |
| Tennis, baseball and golf must be brought up first | Tennis and golf are frozen and baseball is almost there. No longer a condition |
| Only cricket is finished | Cricket, golf, tennis and baseball are live on GitHub Pages; cricket now draws its figures from the engine |
| Football lives in `games/football` | Games have their own repos: `prime-time-american-football`, pinned to an engine tag |
| One line in `scripts/assemble-site.mjs` | Each game deploys itself with its own `checks.yml` and `pages.yml` |
| Stadium, scenery and crowd are game-local | The bowl is still game-local, but tennis reuses the engine's `scenery/backdrop` and `skylife`, and its crowd mood |
| Replay at 22 figures is unknown | Estimated below; memory is manageable, on-device cost is still untested |

### New since Dec 29

| Added | Where | Use for football |
| --- | --- | --- |
| 30 parks, 27 built from short recipes | baseball `src/parks/recipes.js`, `kit.js` | The model for college stadiums: one recipe per school over a shared bowl |
| Knockout, World Cup and tour series on the engine's `competition` and `series` | baseball `src/modes/cup.js` | Playoff and bowl brackets |
| Sim inning | baseball `src/modes/siminning.js` | A "sim drive" button to skip a possession |
| Lesson, batting practice, challenges, badges, plain-words help | baseball `src/modes/`, `plain.js`, `progress.js` | Teaching a new player |
| First-timer help on Easy | golf `src/guide.js` | Says what to do now and explains football words |
| Ratings, picker cards, season and records per tour | golf `ratings.js`, `cards.js`, `season.js` | Team ratings, team picker, and NFL and college records kept apart |
| Synthesised ambience and music | golf `ambience.js`; baseball `audio.js` | A starting point for crowd and band |
| Home tiles and fly-down venue picker | golf, baseball | Menu pattern to follow |
| Athlete frames (engine 0.25.0) | `figure: 'athleteMan'` | Try it in the figure sample; same mesh and triangle counts in practice |

The engine still has no football gear, ball flight module or shared check tools.

## What carries over

| Need | Module or source | Fit |
| --- | --- | --- |
| Seeds, daily game, share links | `core/rng`, `modes/share` | As is |
| Screens and flow | `core/states` | As is, with a football state table |
| Keyboard, gamepad, touch log, phone layout | `core/input`, `pad`, `padnav`, `touchlog`, `layout`, `hints` | As is |
| Bug report and event log | `core/bugreport`, `eventlog` | As is |
| 22 players | `figure/rig` (smooth build, three detail levels) | Needs football gear and builds, see below |
| Feet, momentum, turning | `figure/gait`, `motion` | As is |
| Quality, WebGL guard, frame timing | `render/quality`, `glguard`, `perf`, `framepace` | As is |
| Screen finish, slow motion, effects | `render/post`, `fxclock`, `fxrender`; `setBackLight` | As is |
| Crowd reactions | `stadium/crowd` | Mood and sides as is; the crowd drawing is game-local |
| Stadium bowl | `stadium/stadium` | Does not fit (cricket oval). Build a rectangular bowl in the game; tennis's `view.js` is the nearer model |
| City backdrops and sky life | `scenery/backdrop`, `skylife`, `terrain` | Reuse, as tennis does |
| Weather | `weather/weather` | As is |
| Replay | `camera/replay`, `replayrig` | As is |
| Camera maths | `camera/lens`, `figuresize` | As is |
| Sound | `audio/audio` | Subclass. Baseball synthesises everything; tennis and cricket add CC0 recordings |
| Venue picker | `menu/worldmap`, `venuecard`, `mapzoom` | As is, later |
| Season and playoffs | `modes/competition`, `series`, `savecode` | Later release |
| Ball flight | No engine module; each game has its own | Write a game-local prolate-ball flight and bounce |

Patterns to copy, not import:

- **Rules:** baseball's `src/rules/` (one folder alone decides outcomes, with a "why" line for surprising calls, suggested plays and a rules guide).
- **Teaching the game:** tennis's `drill.js` and `level.js` (tutorial, practice, aids by difficulty).
- **Checks and docs:** tennis and baseball `tools/` (determinism, fingerprints, balance, smoke, mobile), CI and handoff files.
- **Touch stick:** tennis's `touchstick.js`. Football would be its second user, so it can move into the engine first.

## The figure and performance budget

This is what to prove first. I built one rig figure in Node and counted it (engine 0.25.0, no rendering):

| Smooth build | Meshes | Triangles | × 22 meshes | × 22 triangles |
| --- | --- | --- | --- | --- |
| Full detail (`setLod(0)`) | 18 | about 30,000 | 396 | about 657,000 |
| `setLod(1)` | 16 | about 13,500 | 352 | about 296,000 |
| `setLod(2)` | 11 | about 12,600 | 242 | about 278,000 |

These exclude shadows, field, stadium, crowd and football gear. Rechecked on Dec 30 for the `athleteMan` frame (counted in Node without rendering): the same mesh counts and about the same triangles.

Standard uses full detail, so on the laptop the players alone are about 396 meshes and 660,000 triangles before anything else. That is unmeasured; phase 1 measures it.

For comparison, baseball measured 14 smooth figures at 254 draw calls, about 567,000 triangles and 4.4 ms of drawing on a Mac GPU. With its current parks, High draws about 300 to 375 calls and 1.0 to 1.3 million triangles. Its last recorded phone reading was 30 fps at 181 draw calls on Low, at an earlier version. So 22 figures on a phone cannot be assumed.

**Replay memory (calculated).** At full detail, 22 figures are about 1,890 scene nodes, or 83 KB a frame. A 600-frame ring is about 50 MB, and two rings about 100 MB, more than baseball's full field (73 MB). At `setLod(1)` it is about 1,390 nodes, 37 MB and 73 MB. Gear adds to both.

**Proposed rules for the budget**

- Set a target before building: for example 60 fps on your laptop and a steady 30 fps on your phone.
- Keep your cricket rule: no loss of figure detail on Standard or High. Lighter linemen and distant players are for Low only.
- The phase 1 test scene has a switch between `setLod(0)` and `setLod(1)` on Standard, so the cost of full detail can be read directly.
- If the gate fails, the first options are a lighter football figure for Low, fewer shadow casters and a cheaper crowd.

**Rig gaps**

| Gap | Where to build it |
| --- | --- |
| Football helmet with face mask (the current helmet is cricket's) | Game, attached to the figure's head |
| Shoulder pads, which may clip through the smooth shirt | Game, attached to the torso; test in the figure sample |
| Linemen builds (the rig's notes intend girth 0.9 to 1.15) | Test wider values; change the engine only if they break |
| Stances, throw, catch, block, tackle and kick poses | Game pose library, as each game does |

## What is new for football

| Piece | Why it is hard | How to contain it |
| --- | --- | --- |
| Play system | 22 assignments at once: route, block, rush lane, zone or man | A formation is 11 offsets; a play is a timed script per player. About 20 offensive plays and 8 defensive schemes, one interpreter |
| Contact | Real physics on 22 bodies is slow and chaotic | No rigid bodies. Ratings and leverage decide blocks; speed, angle and ratings decide tackles |
| Passing | Reads, throw to a moving receiver, contested catch | Solve to an intercept point, add an accuracy error model, decide the catch from separation and ratings |
| Rules engine | Downs, clocks, scoring, turnovers, special teams, penalties, overtime | Pure and fully tested. First cut: the 6 most common penalties, no replay challenges |
| Control | Switching players sensibly, mostly on defense | QB, then ball carrier; on defense the player nearest the ball, with manual override |
| Camera | A wide, long field and small players | See below |
| AI coach and win probability | Play calling, fourth-down and clock choices | Seeded coach in the sim; win probability follows tennis's approach |

### Camera

The field is 109.7 m long with end zones and 48.8 m wide. By arithmetic for a 1.85 m player on a 16:9 screen:

| Width framed | Height at 1080p | Height on a phone in landscape (390 px tall) |
| --- | --- | --- |
| Whole field, 48.8 m | about 73 px | about 26 px |
| 30 m | about 118 px | about 43 px |

Cricket's broadcast view shows players at 110 to 130 px at 1080p. So the play camera should frame about 30 m, sit behind the quarterback, and mark receivers who are off screen. A high whole-field view stays for play-call and replay.

Phones play in landscape only, so no portrait play camera is needed.

### Phones: landscape only

Replaced in 0.9.0: phones play sideways or upright. The rest of this section is the earlier plan.

A web page cannot force this everywhere: Safari on iPhone does not support [locking screen orientation](https://web-platform-dx.github.io/web-features-explorer/features/screen-orientation-lock/).

- Show a "Turn your phone" screen in portrait, and pause the game behind it.
- On Android, also try full screen with an orientation lock.
- Check that the layout fits with the browser bars showing, and inside a portal's frame.

### Graphics by device

The engine already starts phones on Low and can step down when frames are slow. It can also raise a phone to Standard, so football caps phones at Low in its own code. Its High tier is still a placeholder equal to Standard, so football has to define what High adds.

| | Phone (Low) | Laptop (Standard) | Desktop (High) |
| --- | --- | --- | --- |
| Players | Smooth body, `setLod(2)`, no sculpted face | Smooth body, `setLod(0)` | Smooth body, `setLod(0)`, sculpted faces close up |
| Shadows | Contact shadows only | Sun shadows | Sharper sun shadows |
| Screen finish | Off | Light | `render/post` with bloom, depth effect in replays |
| Crowd | Sparse, still | Full, reacting | Full, plus bands, flags and student section |
| Surroundings | Flat backdrop | City or campus backdrop | Backdrop, sky life, weather effects |

The sim is identical on every tier, so results and share links match across devices.

The engine's Low tier keeps shadows on, so football turns them off itself and draws contact shadows.

Low is not automatically fast. Going from `setLod(1)` to `setLod(2)` cuts meshes from 352 to 242 but barely changes triangles, so phase 1 still has to measure it on your phone.

Golf and baseball both support upright phones, so landscape-only is a departure for this game. Golf's 0.27.0 deploy failed because its home screen overflowed sideways phones on the CI fonts, so football's sideways menu checks belong in CI from phase 1.

### Rules baseline

Freeze one rule set, "NFL-style, 2026, simplified", and write it as a plain-English guide as baseball did.

- Kickoffs have changed often. For 2026 the league [lets the kicking team declare an onside kick at any time](https://www.nfl.com/news/nfl-announces-new-playing-rules-bylaws-resolutions-for-2026) and [adjusted the receiving team's alignment](https://www.bengals.com/news/nfl-rule-changes-additions-2026-season-referees).
- Regular-season overtime has [given both teams a possession since 2025](https://abc7.com/post/nfls-new-kickoff-rule-is-here-stay-slight-tweak-what-else-changing/17375523/).
- Write `rules/` against the 2026 book, with a rule number in each test name. NFL playoff overtime differs from the regular season (15-minute periods until there is a winner, 16-1-4).

### Rulebooks

The reference copies are the 2026 NFL Official Playing Rules and the 2026 NCAA Football Rules Book. Rule numbers below point into them. Keep the PDFs out of the game repos: they are copyrighted and the repos are public.

## College football (arrives with season mode)

### Rule differences to support

Checked against both 2026 books and summarised in our own words.

| Area | NFL | College |
| --- | --- | --- |
| Catch in bounds | Both feet, or another body part other than the hands (8-1-3) | Any part of the body, so one foot is enough (2-4-3) |
| Carrier touching the ground | Down only if an opponent has contacted him (7-2-1) | Down when anything but a hand or foot touches, contact or not (4-1-3) |
| Hash marks | 18 ft 6 in apart (from the 70 ft 9 in spacing) | 40 ft apart (from the 60 ft spacing, 1-2-1) |
| First down late in a half | Clock is not stopped just for the first down (4-3) | After the two-minute timeout it stops, then restarts on the referee's signal (3-3-2) |
| Ball carrier out of bounds | Clock waits for the snap after the first-half two-minute warning and in the last 5 minutes of the game (4-3) | Waits for the snap only after the two-minute timeout (3-3-2) |
| Extra point | Kick snapped from the 15, two-point try from the 2 (11-3-1) | Both from the 3 (8-3-2) |
| Overtime, regular season | One 10-minute period, both teams get the ball, can end tied (16-1-3) | Each team starts at the 25; two-point tries are required from the 2nd period, and are the only play from the 3rd (3-1-3) |
| Defensive pass interference | Ball at the spot of the foul (8-5) | Spot of the foul if under 15 yards downfield, otherwise 15 yards (7-3-8) |
| Linemen downfield on a pass | 1 yard allowed (8-3-1) | 3 yards allowed (7-3-10) |
| Kickoff | Special "landing zone" alignment (Rule 6) | Conventional, from the 35 (6-1) |

Offensive pass interference is 10 yards in college from 2026.

Two of these cost real work. The kickoffs are different plays, so each needs its own formation and logic. The wider college lineman allowance is what makes run-pass option plays work, so the pass rules must read it from the rule set.

### Content

| Item | Plan |
| --- | --- |
| Teams | About 32 fictional schools in 4 conferences of 8, with invented names, colors and mascots |
| Rivalries | A named trophy game for each pair of rivals |
| Stadiums | A few bowl shapes combined with campus backdrops, plus a few signature venues |
| Atmosphere | Student section, marching band and fight songs (synthesised or CC0), crowd noise that disrupts the snap count |
| Season | Conference and non-conference schedule, weekly rankings, conference title games |
| Postseason | Bowls and a 12-team playoff |
| Playbooks | Option, spread and run-pass option plays, plus college-style tempo |

The real playoff has [12 teams for 2026-27](https://www.nbcsports.com/college-football/news/college-football-playoff-to-remain-at-12-teams-after-sec-and-big-ten-fail-to-agree-on-expansion) and [grows to 24 from 2027-28](https://www.ncaa.com/news/football/article/2026-11-11/everything-know-about-24-team-college-football-playoff-bracket). I suggest 12 for the game because the season stays shorter, with the field size held as data.

Option plays are not just data: they need a quarterback read and a pitch, so they add sim work.

### Build for it from release 1

- A rule set is data passed into `rules/` (`nfl`, later `college`), including field marks.
- Teams, venues, kits and playbooks are data with a league tag.
- The season scheduler and rankings are pure modules in the game. `modes/competition`, `series` and `savecode` help, but a conference schedule is not a full round robin.
- Balance targets are kept per rule set.

## Architecture

A new repo, `prime-time-american-football`, with a pure sim and a view that reads snapshots of it.

```
prime-time-american-football/
  src/
    rules/        downs, clock, scoring, penalties, kickoffs, overtime  (pure)
    playbook.js   formations and play scripts                           (pure)
    play.js       the live play: 22 agents and contact                  (pure)
    ball.js       pass and kick flight, catch contest                   (pure)
    coach.js      AI play calling and clock choices                     (pure)
    view.js       field, bowl, crowd, backdrop
    rigfigures.js 22 players on the engine rig
    gear.js       helmet and pads
    director.js   play camera, high view, replay
    broadcast.js  score bug, play-call menu
    audio.js      whistle, pads, kick, crowd
    main.js       input, screens, loop, saves
  test/  tools/  docs/
```

Build rules, matching the other game repos:

- The sim is pure, fixed-step and seeded through `core/rng.js`.
- Import the engine by package name and pin a tag; never copy engine files.
- An engine change is made in the engine repo, tagged, then pinned.
- `football-` storage keys, `base: './'`, generic names.
- A visual change must not move the fingerprints.
- Cricket and the other frozen games are not edited.

### Testing on the devices

- On the laptop, make a production build and serve it to the home network: `npm run build`, then `npx vite preview --host`.
- Open the laptop's network address on the phone, on the same Wi-Fi. Turn the phone sideways.
- Read frame rate and draw calls from the on-screen readout on both devices.
- Still to confirm before this test: the phone model and browser, and that the laptop is the MacBook Air M2 named in the cricket notes. Until then CI emulates an iPhone.

## Phased plan

Each phase ends at a gate you judge. Sizes are relative to each other (S, M, L). They replace the Dec 20 hour figures, which were unmeasured judgement.

| Phase | Size | Contents | Gate |
| --- | --- | --- | --- |
| 1. Figures, field, frame rate | M | Repo starter kit and check tools; one player sample with helmet and pads; then 22 in formation, field and play camera | You approve the sample; frame rate holds on your phone in landscape and on your laptop |
| 2. Core feel: one drive | L | Run plays, run defense, blocking, tackling, then passing and control of QB, carrier and defender, on touch and keyboard | You play a drive and it feels good |
| 3. Full game | L | All downs and clocks, kicks, penalties, turnovers, AI coach, overtime, rules guide, tutorial | A full game plays start to finish; determinism and balance checks pass |
| 4. Broadcast | M | Stadiums and backdrops, crowd, score bug, replays, sound, win probability | Replay holds with 22 figures; checked on real devices |
| 5. Release | S | Independent review, fixes, GitHub Pages, portal build | Public release of the single game |
| 6. NFL-style season | M | Schedule, standings, playoffs, save code | A season can be played and resumed |
| 7. College football | L | College rules, schools, stadiums, atmosphere, playbooks, rankings, bowls and playoff | A college season plays start to finish and feels different from NFL-style |

Changes from the old order, taken from the golf lessons:

- Runs and passing are now one phase, so you judge the core feel before any presentation.
- Check tools are built in phase 1, not at the end.
- Difficulty aids are decided before they are built.

## Testing

- Rules cases for every down, clock and scoring path.
- A playbook validator: every play assigns all 11 players, and none overlap at the snap.
- Seeded full games for determinism, with fingerprints.
- A balance tool for yards per play, points, turnovers and penalties, with target ranges taken from published NFL averages.
- Smoke and emulated-phone browser checks in CI.

Scripts cannot judge feel, real-device speed, audio or touch. Each release should list these as not verified.

## Risks

- **Flat play.** A ratings-based contact model can be correct and lifeless. Get your hands on phase 2 early.
- **Phone frame rate.** Unmeasured at 22 figures; phase 1 exists to find out.
- **Laptop frame rate.** Full detail on Standard may miss 60 fps with 22 figures. Also unmeasured.
- **Small players and a wide field on a phone.** The camera design may need several tries.
- **College doubles much of the content.** Keeping it as data on one sim is what keeps it affordable.
- **Gear on the smooth body.** Pads may clip; the figure sample will show it.
- **Two games at once.** Baseball's last items and your play tests compete with football phase 1 for your time.

## Settled on recommendation (Dec 30)

You asked for the plan to follow my recommendations. Change any of these.

| Question | Decision | Why |
| --- | --- | --- |
| Frame rate | 60 fps on the laptop, a steady 30 fps on the phone | The phone has to draw 22 players |
| Oldest phone | Your own phone is the floor; older ones are not promised | It is the one you can test on |
| Sound | CC0 recordings allowed, with a manifest and a test; synthesised sound elsewhere | Crowd and band are hard to make convincing in code alone |
| Season order | Ship the NFL-style season (phase 6), then college (phase 7) | Season code gets proven once before college adds more rules and teams |
| Quarter length | 5 minutes by default, with 3 and 10 as choices | Keeps a phone game short; tune it in phase 3 |
