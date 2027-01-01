# Changelog

## 0.14.0 (released Jan 1)
- **New sound, in place of the beeps,** built as in the baseball game on the engine's synth. Everything is still made in code, with no audio files.
- **A home crowd** that murmurs with voices in it, rises on late downs, near the goal line and with a pass in the air, and cheers, groans or gasps for the home team.
- **The field:** the quarterback's "hut", the snap, pads meeting, the man going down on the grass, the throw, the catch, the ball dropping, the kick and a pea whistle.
- **The broadcast:** stings for the opening, banners and replays, short brass and drum-line music when the home team scores, makes a stop or moves the chains, and a chime for the drive summary.
- **The prompts** to throw, cut and dive are soft wooden notes now.
- A hidden tab is silent. The Sound button works as before.
- `tools/sounds.mjs` renders every sound to `test-output/sounds/` and reports its level.
- Computer games are unchanged: the fingerprints match.
- Not verified: how any of it sounds to a person (levels only were measured); a real phone or iPhone Safari; the opening's sound, which is as before.
## 0.13.0 (released Jan 1)
- **A score bug:** both teams in their colours with the score, the down and distance and where the ball is, and a "First down" flash. There is no game clock, as the guided drives have none. On a short sideways screen it steps aside while the ball is live.
- **Instant replay** after a big play (touchdown, interception, fumble, sack, safety, a gain of 12 yards or more, a loss of 3 or more, a field goal or a miss), from a low camera with slow motion at the moment that matters. A kick is shown again from behind the posts. A Replay button plays any other play again. Skip it with the button, a tap or Space.
- **Cutaways:** a drive opens high over the stadium with who is playing; a big play gets a banner, then a close-up of the player who made it, arms up.
- **Cards:** the name, number, position and drive numbers of the player who made each play, and a summary when the drive ends. Players' names are invented (`src/names.js`).
- **Fixed: a touchdown from scrimmage is called one.** The review said "Gained 1 yard" and the scoring sound did not play.
- The review and the name card take the side of the screen where they cover no players. The hint bar is hidden where a button already says it.
- `tools/views.cjs` also pictures the opening, the banner, close-up, replays and drive summary.
- Computer games are unchanged: the fingerprints match.
- Not verified: the replay and cutaways in motion by a person (checked as still pictures); a real phone; frame rate and memory with a replay recorded.
## 0.12.0 (released Jan 1)
- **Running is clearer and smoother.** A planted foot stays where it was put down (the stride is now timed to the ground covered), knees lift, arms pump with bent elbows against the legs, runners lean into turns, and blockers take short steps when pushed.
- **One move flows into the next** (stance, run, block, throw, reach, tackle) through the engine's carried momentum, as the baseball game does.
- **Fixed: thin limbs in the guided drives.** The larger-than-life figures scaled the body but not the arm and leg bones or the pant, sock and glove pieces. All of them now grow together.
- **Players:** pant legs cover the knee, gloves cover the fingers, linemen's sleeves have no gap at the elbow. Engine v0.27.0 (rounder shoulders, real hands on lighter figures, better distant joints).
- **Cards keep off the players.** On phones the hint card goes where a button says the same thing; the review card sits higher and takes the side of the screen with fewer players behind it.
- **A logo like the sister games':** README banner, app icon, link preview. `node tools/make_art.cjs` makes them and the README pictures.
- `tools/views.cjs` also reports players under a card. Fixed `tools/actions.cjs`, which had stopped working.
- Cost with 22 players: draw calls unchanged (511 Standard, 291 Low); triangles 2.80M to 2.84M on Standard, 0.50M to 0.59M on Low. No test counts figure parts. Computer games are unchanged: the fingerprints match.
- Not verified: the movement itself by a person (checked as still frames and by a foot-slip test); a real phone; frame rate on a real device.
## 0.11.0 (released Jan 1)
- **Kicks: you see the ball go past the posts.** From the line-up on, the camera sits behind the kicker, low, with the whole of the goal posts in view, and follows the kick. A good kick crosses between the uprights and flies on; a miss passes clearly wide; a short one comes down in front. A dotted trail shows the path. Only the drawing changed: whether a kick is good is decided as before.
- **A closer camera** in the guided drives, one shot for each moment: the line-up (tighter on a run), the passer and receivers, the ball in the air, the ball carrier, and the end of the play. It moves smoothly between them. Figures are a little larger than life (larger again upright on a pass).
- Upright and defending, the view before the throw is the middle of the field and your own player.
- The "He was covered" style messages moved up, and the upright meter down, off the ball.
- `node tools/views.cjs` takes pictures of each moment on a desktop and on an upright and a sideways phone, and reports a ball that is off screen or under a card.
- The Field screen and Break tackles are unchanged. Computer games are unchanged: the fingerprints match.
- Upright, a pass is still the smallest view: every receiver has to stay on screen.
- Not verified: the camera's movement (checked as still pictures); a missed kick, an extra point and the other team's kick on screen; a real phone; frame rate.

## 0.10.2 (released Jan 1)
- **Fixed: Sticks and Levels are worth calling.** Sticks: the slot runs an angle and the tight end a shallow drag. Levels: the slot crosses shallow. Over all defenses: Sticks 5.2 to 7.6 yards, Levels 4.9 to 8.6; against Rush the passer, about 2 to 7.
- **The computer coach runs the ball more**, and calls Sticks and Levels a little less, so that computer games stay in range. Passing, running and tackling are no harder for you.
- Computer games (fingerprint baseline rewritten): every balance figure is in range on two sets of 1000 games. Points 26.1, touchdowns 3.15, punts 4.8, completions 68%.
- Not verified: nobody has played this version; a real phone or touch screen; frame rate.

## 0.10.1 (released Jan 1)
- **Fixed: Dig is worth calling.** The slot receiver now angles inside and the tight end runs a shallow drag, so there is a short man when the rush comes. Over all defenses: 4.3 to 8.2 yards, caught 30% to 56%, intercepted 4% to 2%. Against Rush the passer: 0.2 to 7.9 yards.
- **Every pass is a little harder to hold** (catch odds 0.94 to 0.90), so that computer games stay in range now that Dig works. Other pass plays lose about 4 points of completions and a little yardage.
- The interception return test now looks at 100 plays rather than 20, and asks for over 40% run back (about 50% are).
- Computer games (fingerprint baseline rewritten): every balance figure is in range on two sets of 1000 games. Points 26.4, touchdowns 3.2, punts 4.9, completions 67%.
- Not verified: nobody has played this version; a real phone or touch screen; frame rate.
## 0.10.0 (released Jan 1)
- **Teams.** 16 invented pro teams (real cities, made-up names) and 16 invented colleges, each with its own colours, kits and stadium name. The home side wears its colour and the visitors wear white.
- **Setup screen**, from the line under the logo on the menu, or "Change teams" before and after a drive: league, your team, the opponent, your stadium or theirs, and the time of day. The choice is remembered.
- **Stadiums in the home colours:** end zones and their lettering, the front wall, most of the crowd, both sidelines and the video board. Pro stadiums have two tiers; college stadiums have one tall open stand.
- **Day, twilight and night.** Day is the look the game had before. At night the field is lit, the stands are darker and the tower lamps are on. No fog or haze at any hour.
- Menu, team choice, lighting and stadium ideas follow the baseball game (adapted, not shared).
- Teams change only the look: every team plays with the same ratings. College games use the same (pro) rules. Computer games are unchanged: the fingerprints match.
- Not done: helmet logos, city skylines or landmarks (the play camera sees little above the stands), weather.
- Seen in still pictures from headless Chromium. Not verified: a real phone, frame rate, High graphics in motion.
## 0.9.1 (released Jan 1)
- **Fixed: Break tackles follows the Sound setting**, and has its own Sound button.
- **Fixed: on a sideways phone the prompts no longer cover the players.** The throw and kick bar sits higher, the "what to press" strip sits at the bottom, and it is hidden where a button already says it.
- **Fixed: "Caught! Now run." no longer stays on screen** into the next play call.
- Computer games are unchanged: the fingerprints match.
- Seen with emulated touch in headless Chromium, upright and sideways.
- Not verified: a real phone; how the sounds sound.
## 0.9.0 (released Jan 1)
- **Starter game**, first on the menu in place of "Quick game": one drive from 25 yards out, any points win. Slower defenders, no turnovers or penalties, kinder catches and wider throw and kick targets.
- **Break tackles**, a new test screen (`?view=dodge`): one runner, one tackler at a time, swipe left, right or up (spin), hold to sprint, with slow motion and impact. `src/dodge.js` is pure; `src/dodgeview.js` draws it.
- **Throws are charged:** hold on a receiver (or his number) and let go when the bar is green. Too short or long and the ball lands there.
- **Your field goals and extra points** use a three-press meter: start, power, aim.
- **After each play** a review lists what went right, what went wrong and what to try next. It sits under the coach panel, at the left edge on a sideways screen, clear of the ball carrier.
- A control bar says what to press now. Sound cues for the snap, an open man, the throw, catch, tackle, kick and score, with a Sound button.
- **Upright phones** are supported, with their own camera and larger figures; the "Turn your phone" screen is gone.
- Movement in the guided drives is drawn between the 30 steps a second, and slow motion is much lighter.
- A charge or a held arrow is dropped when the window loses focus (before, a number key held then stayed stuck for the rest of the play).
- Computer games are unchanged: the fingerprints match.
- Known: in the Starter game a first "Safe run" with no steering scores a touchdown for 116 of 200 seeds, and a "Short pass" for 31. The menu always starts the same seed, where that run scores.
- Seen in headless Chromium at phone sizes, upright and sideways, and on a desktop size.
- Not verified: a real phone, touch, frame rate, how the sounds sound, whether the charge and meter speeds are right, and whether it is fun.

## 0.8.0 (released Dec 31)
- **A stadium.** A two-tier bowl with a seated crowd, both teams standing along their sidelines behind benches, sponsor boards with invented names on the front wall, a video board and lattice light towers. Stands between the camera and the field are hidden.
- **Field:** lettering in both end zones and orange markers at their corners.
- **Sky:** clear blue, and the distance haze is gone, on the field and on the Player screen.
- **From the baseball game** (copied and adapted, not shared): neutral tone mapping with brighter day light and softer shadow edges; a crowd that sways and jumps for a few seconds after a completed play, with skin tones, and arms on High; the sponsor boards and light towers. Seats at the back of the lower tier are shaded.
- **Closer view after the whistle** is lower, so the crowd is behind the players. The play camera is unchanged.
- Cost, counted on a Mac GPU on the field screen: Standard 511 draw calls and 2.80M triangles (was 486 and 2.18M); Low 278 and 0.50M (was 256 and 0.40M). Low has a thinner crowd of boxes.
- Seen only in still pictures: the video board and the light towers are above the frame in the cameras checked.
- Not verified: frame rate; a real phone or touch screen; the crowd in motion (checked as still pictures only); High graphics; nobody has played this version.
## 0.7.4 (released Dec 31)
- **Mesh is toned down.** It averaged 14.6 yards a play, and 35 against Stop the run, where nobody covered the slot receiver. That defense now puts its extra defensive back on that receiver, and the left receiver on Mesh runs a curl instead of going deep. Now 10.1 yards, and 11.6 against Stop the run; 8.3 against man coverage (was 11.3).
- **Stop the run also gives up less to other passes** that used the slot receiver (for example Wheel, 19.0 to 11.6 yards; Slants, 15.0 to 10.9).
- **Hitches does more against man coverage and the rush.** The hitches are run 2 yards deeper, the left receiver crosses underneath and the tight end angles inside. Against man coverage: 2.5 to 6.6 yards; against Rush the passer: 1.1 to 7.1; over all defenses: 3.6 to 6.9. Fewer passes are caught (79% to 73%).
- `node tools/passes.mjs` shows every pass play against every defense.
- Computer games (fingerprint baseline rewritten): every balance figure is in range on two sets of 1000 games. Points 26.2, touchdowns 3.1, punts 4.9, completions 67%.
- Not verified: nobody has played this version; a real phone or touch screen; frame rate.
## 0.7.3 (released Dec 31)
- **The computer coach calls all 8 new plays.** On offense: Keeper, Draw, Hitches, Levels, Smash and Wheel (no Draw with 2 yards or less to go). On defense: Surprise rush, mostly on third down, and Stop the run when 2 yards or less are needed. You meet these when you defend.
- Computer games (fingerprint baseline rewritten), per team over 1000 games: every balance figure is now in range. Points 26.2 (was 27.2), touchdowns 3.1 (was 3.2), punts 4.9 (was 5.1), completions 68% (was 65%, top of the range is 69%).
- `node tools/balance.mjs` takes a first seed as well as a number of games.
- Not verified: nobody has played this version; a real phone or touch screen; frame rate.
## 0.7.2 (released Dec 31)
- **Keeper reworked.** Your runner now fakes it and heads left while the quarterback, who starts 2 yards closer to the line, keeps the ball and goes right. The linebackers and safeties follow the runner for a moment unless they were sent to rush. It averaged 1.7 yards with 1% of runs going 10 or more; now 4.5 yards and 18%, losing ground on 27%. A six-man or surprise rush holds it to about 2.3.
- The diagram shows the runner's fake path.
- Computer games are unchanged: the coach does not call the Keeper.
- Not verified: nobody has played this version; a real phone or touch screen; frame rate. There is no handing-over motion: the fake is only the runner leaving.
## 0.7.1 (released Dec 31)
- **Fixed: inside runs against a rush.** Blockers chose in turn, so the last lineman could be left with a linebacker on the far side and never reach that man. On runs up the middle (inside runs, Keeper, Draw) the closest blocker and defender now pair off first.
- **Fixed: Inside right.** The runner now lines up on the quarterback's left and crosses over, as he does on the other side for Inside left. It went from 2.0 to 3.3 yards, and lost ground on 36% of runs instead of 54%. Inside left: from 3.2 to 3.8 yards, and 27% instead of 45%.
- **Run defense is stronger** (`runShed` 0.36 to 0.51), so that the fixes do not make computer games too high-scoring. This shortens other runs: Outside left 6.6 to 5.2 yards, Outside right 7.0 to 5.0, Draw 4.9 to 3.6, Keeper 2.8 to 1.7.
- Computer games (fingerprint baseline rewritten), per team: yards a run 4.1 (was 4.8), points 27.0 (was 28.9), touchdowns 3.2 (was 3.5), punts 5.1. Points, touchdowns and punts are each barely above target.
- Not verified: nobody has played this version; a real phone or touch screen; frame rate.
## 0.7.0 (released Dec 31)
- **Fixed: Outside right works.** The runner now lines up behind the quarterback for this play and crosses to the right, as he already does on Outside left. It averaged 0.2 yards and lost ground on 68% of runs; now 7.0 yards and 28% (Outside left: 6.6 and 10%).
- **Fixed: the Draw.** A wide receiver could claim a defensive lineman, leaving nobody to block that man, so the quarterback was often tackled before the handoff. The line and tight end now take the rushers, the receivers take the defensive backs, the linebacker covering the runner is fooled by the fake, and the run aims a little wider. Against man coverage: from -1.8 to 2.3 yards; against every defense: from 2.7 to 4.9. A six-man rush still stops it (-0.5).
- `node tools/runs.mjs` shows every run play against every defense.
- Computer games moved with this (fingerprint baseline rewritten), because the coach calls Outside right. Runs now average 4.8 yards (was 3.6, target 3.8 to 4.9); points rose from 26.9 to 28.9 and touchdowns from 3.2 to 3.5 a team, both now above target.
- Not verified: nobody has played this version; a real phone or touch screen; frame rate.
## 0.6.0 (released Dec 31)
- **Fixed: rushing the passer yourself no longer sacks him almost every time.** With the linebacker you start with, sacks fell from 95 to 97% of passes (against man or zone) to about 15%, against 6% with nobody steering. A blocker now sees you coming and gets in your way, blockers stay between you and the passer, and you cannot run through them at full speed. Measured with `node tools/rush.mjs`. Computer-against-computer games are unchanged.
- **Animation:** the throw has a windup, release and follow-through, and the passer turns to the target; receivers and nearby defenders reach for the ball; a tackle falls the way the hit came, with the tackler wrapping up; a pass nobody holds drops and bounces instead of jumping back to the snap. The ball stays in the hands of the man who has it.
- The camera moves in after the whistle to show how the play ended.
- **Playbook:** "All plays" (and "All defenses") shows every call with a small diagram. New: Keeper, Draw, Hitches, Levels, Smash, Wheel; Stop the run and Surprise rush. The computer coach does not call the new ones yet.
- Known: Outside right averages under 1 yard (as before this version); the Draw loses yards against man coverage and a rush.
- Not verified: a real phone or touch screen; nobody has played this version; the animation in motion (checked as still pictures); interception and fumble returns with the new animation; frame rate.
## 0.5.0 (live Dec 31)
- "Learn to play" now has **defense**: pick a coverage, steer one defender, dive to tackle, switch players (Q, the button, or tap a teammate).
- Prompts while you play: the arrow keys to hold, when to cut, numbers over receivers with "Throw now", a flashing Dive, and a line saying whether you were early, late or on time. Time slows when it is time to press.
- While defending, the camera sits behind your defense and you still wear blue.
- Fingerprint baseline rewritten: `game/2` had differed since before 0.4.0 was published (cause not identified). This version's sim changes apply only when a defender is steered and moved no fingerprint.
- Browser checks use the Mac's GPU by default: software GL there failed intermittently.
- Known: rushing the passer with your own man sacks him far too often (about 40% of passes in a scripted test).
- Not verified: a real phone or touch screen; nobody has played defense or seen the prompts in play; the "Too late" and "Good cut" messages on screen; interception and fumble returns while defending.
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
