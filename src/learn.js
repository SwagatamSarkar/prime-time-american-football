// The guided drive on screen: the field, the players moving, the camera, the controls and the coach's words. View only:
// the rules and the words are lesson.js, the play itself is play.js.
import * as THREE from 'three';
import { createField } from './view.js';
import { createTeams } from './team.js';
import { frameShot, kickShot, closeCamera, replayShot, postsShot, closeUp, clearYaw, openingShot } from './director.js';
import { createRecorder } from './replay.js';
import { createGraphics } from './graphics.js';
import { spot, downText, bigPlay, scored, heroOf, createStats, addPlay, statRows, driveRows, replayPlan } from './tv.js';
import { playerName } from './names.js';
import { acceptFoul } from './coach.js';
import { penaliseReturn } from './rules/penalties.js';
import { CHEER } from './actions.js';
import { TIMES } from './teams.js';
import { NFL } from './rules/nfl.js';
import { YARD } from './playbook.js';
import { stepPlay, openness, nearestDefender, ballPosition, STEP } from './play.js';
import { createPlayView } from './playview.js';
import { poseFor } from './anim.js';
import { createLesson, menu, begin, finish, situation, INTRO, START, STARTER_START } from './lesson.js';
import { targets, runCue, chaseCue, gradeThrow, gradeDive, pressed, arrows, symbols, onScreen } from './cues.js';
import { diagram, pages, describe } from './diagram.js';
import { snapshot, between } from './smooth.js';
import { createSound, crowdLevel, playSounds } from './sound.js';
import { teamName } from './teams.js';
import { MOST, LEAST_HOLD, chargeYards, tolerance, gradeCharge, needPower, ACCURATE, createMeter, stepMeter, pressMeter } from './meters.js';
import { fieldGoalDistance } from './kicks.js';
import { review } from './commentary.js';
import { createStop, stopMenu, beginStop, finishStop, stopSituation } from './stop.js';

const ROLES = { QB: 'Quarterback', RB: 'Running back', WR: 'Receiver', TE: 'Tight end', LT: 'Left tackle', LG: 'Left guard', C: 'Center', RG: 'Right guard', RT: 'Right tackle', DE: 'Defensive end', DT: 'Defensive tackle', LB: 'Linebacker', NB: 'Defensive back', CB: 'Cornerback', S: 'Safety' };
// seconds the end of a big play is watched before the broadcast cuts away; a kick needs longer to come down
const HOLD = 1.6, HOLD_KICK = 2.4, CLOSE = 2.2, OPENING = 3.5;
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], a: [-1, 0], d: [1, 0], w: [0, 1], s: [0, -1] };

export function createLearn({ dom, shop, low, high, lod, seed = 1, starter = false, match, onTeams }) {
  const $ = (id) => document.getElementById(id);
  const origin = starter ? STARTER_START : START; // the yard line at the middle of the world
  const field = createField(NFL, { ballOn: starter ? STARTER_START : START, low, high, match });
  field.sun.castShadow = !low;
  // you wear your own kit on both sides of the ball
  let teams = null;
  function dress(side) {
    teams?.dispose();
    teams = createTeams(field.scene, shop, { sculpted: !low, kits: side === 'offense' ? { home: match.myKit, away: match.theirKit } : { home: match.theirKit, away: match.myKit } });
    teams.setLod(lod);
    for (const t of teams.players) { const root = t.player.figure.root; root.rotation.order = 'YXZ'; t.fall = 0; }
  }
  dress('offense');
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 600);

  // lines on the grass: the line the play starts from, the line to reach, and the receivers' paths
  const paint = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const bar = (mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat); m.position.y = 0.02; field.scene.add(m); return m; };
  const scrimmage = bar(paint(0x3f8cff, 0.75)), target = bar(paint(0xffd21f, 0.9));
  scrimmage.scale.set(NFL.field.width * YARD, 1, 0.14); target.scale.copy(scrimmage.scale);
  const paths = new THREE.Group(); field.scene.add(paths);
  const pathMat = paint(0xffffff, 0.55);
  const ringGeo = new THREE.RingGeometry(0.75, 1.05, 32).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(ringGeo, paint(0xffffff, 0.9)); m.position.y = 0.03; m.visible = false; field.scene.add(m); return m; });

  // defending: a blue ring under the man you steer, a gold one where their pass will come down
  const ring = (color) => { const m = new THREE.Mesh(ringGeo, paint(color, 0.95)); m.position.y = 0.035; m.visible = false; field.scene.add(m); return m; };
  const mine = ring(0x29d7ff), landing = ring(0xffd21f);

  // a gold disc under whoever has the ball, and a ball big enough to follow
  const mark = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32).rotateX(-Math.PI / 2), paint(0xffd21f, 0.55));
  mark.position.y = 0.025; field.scene.add(mark);
  field.ball.scale.setScalar(1.8);
  const view = createPlayView({ ball: field.ball });

  let lesson = createLesson(seed, { starter }), play = null, mode = 'intro', acc = 0, message = '';
  let drag = null, stick = null, throwTo, held = new Set();
  let before = null, charge = null, throwPower, meter = null, wasNow = false;
  const sound = createSound();
  // the broadcast: `tv` is the sequence after a play ({ stage: 'hold' | 'close' | 'replay' }), `last` what it can show again
  const gfx = createGraphics($), rec = createRecorder();
  let stats = createStats(), tv = null, last = null, opening = null, marks = {}, since = 0;
  let seen = {};
  let shown = 0; // seconds the review has been up, until it has picked its side of the screen
  const showReview = (v) => {
    const rows = (list, cls, sign) => list.map((t) => `<p class="${cls}">${sign} ${t}</p>`).join('');
    $('review').innerHTML = v ? rows(v.good, 'good', '✓') + rows(v.bad, 'bad', '✗') + (v.tip ? `<p class="tip">Next time: ${v.tip}</p>` : '') : '';
    $('review').hidden = !v;
    $('review').classList.remove('right', 'low', 'short'); shown = 0;
  };
  let side = 'offense', control = 4, dive = false, seenThrow, seenCatch;
  const defending = () => side === 'defense';
  const where = () => (defending() ? stopSituation(lesson) : situation(lesson));
  const at = new THREE.Vector3(), look = new THREE.Vector3();
  let cut = true, kicked = null; // `cut`: the next frame goes straight to its shot instead of moving there
  const offset = () => ((play ? play.ballOn : lesson.state.ballOn) - origin) * YARD;

  // prompts: the keys to press, when, and how it went
  const touch = matchMedia('(pointer: coarse)').matches;
  const keycaps = [...$('keys').children];
  const tags = Array.from({ length: 5 }, () => { const t = document.createElement('span'); t.className = 'tag'; t.hidden = true; return t; });
  $('tags').replaceChildren(...tags);
  let wanted = [], urgent = false, feedbackFor = 0, couldDive = false, dived = false, cutting = 0, pick;
  function cue(text, { keys = [], now = false } = {}) {
    wanted = keys; urgent = now;
    if ($('cue').textContent !== text) $('cue').textContent = text;
    $('cue').classList.toggle('now', now);
  }
  function feedback({ good, text }) { $('feedback').textContent = text; $('feedback').classList.toggle('good', good); feedbackFor = 2.2; }
  const push = (keys) => (touch ? `Drag ${symbols(keys)}` : `Hold ${symbols(keys)}`);

  /** The control bar: pairs of [what to press, what it does]. */
  function help(...items) {
    const html = items.map(([key, what]) => `<span><kbd>${key}</kbd>${what}</span>`).join('');
    if ($('help').dataset.html !== html) { $('help').dataset.html = html; $('help').innerHTML = html; }
    $('help').hidden = !items.length;
  }
  function controls() {
    if (mode === 'meter') return help([touch ? 'TAP' : 'Space', meter.stage === 'idle' ? 'start the kick' : meter.stage === 'power' ? 'set power in the green' : 'stop in the green']);
    if (mode === 'ready') return help([touch ? 'TAP' : 'Space', play.kind === 'scrimmage' ? 'snap the ball' : 'kick']);
    if (mode !== 'live' || play.kind !== 'scrimmage') return help();
    if (passing()) return help([touch ? 'HOLD' : 'HOLD 1–5', touch ? 'on a receiver' : 'picks a receiver'], [touch ? 'LIFT' : 'LET GO', 'to throw when the bar is green']);
    if (defending() && play.carrier?.side !== 'defense') return help([touch ? 'DRAG' : '← ↑ → ↓', 'chase'], [touch ? 'DIVE' : 'Space', 'dive'], [touch ? 'SWITCH' : 'Q', 'change player']);
    if (play.carrier && play.carrier.side === side) return help([touch ? 'DRAG' : '← ↑ → ↓', 'run']);
    return help();
  }

  /** The charge and kick meters. */
  function meters() {
    const el = $('meter');
    let fill = 0, from = 0, to = 0, label = '';
    if (charge) {
      const c = openness(play, play.o[charge.i]), yards = chargeYards(charge.t), tol = tolerance(c.far, play.ease);
      fill = yards / MOST; from = (c.far - tol) / MOST; to = (c.far + tol) / MOST;
      const good = Math.abs(yards - c.far) <= tol;
      if (good && !charge.good) sound.play('sweet');
      charge.good = good;
      label = good ? 'LET GO!' : `${Math.round(yards)} yards`;
      const qb = play.o[0], ux = (c.to[0] - qb.x) / (c.far || 1), uz = (c.to[1] - qb.z) / (c.far || 1);
      landing.position.set((qb.x + ux * yards) * YARD, 0.035, offset() + (qb.z + uz * yards) * YARD);
    } else if (mode === 'meter') {
      if (meter.stage === 'aim') {
        const need = (v) => (v + 1) / 2;
        fill = need(meter.accuracy); from = need(-ACCURATE * (play.ease ?? 1)); to = need(ACCURATE * (play.ease ?? 1)); label = 'AIM';
      } else { fill = meter.power; from = needPower(fieldGoalDistance(play.ballOn)); to = 1; label = meter.stage === 'power' ? 'POWER' : 'Kick meter'; }
    }
    el.hidden = !charge && mode !== 'meter';
    if (el.hidden) return;
    const pct = (v) => `${Math.max(0, Math.min(1, v)) * 100}%`;
    $('meterZone').style.left = pct(from); $('meterZone').style.width = pct(to - from);
    $('meterMark').style.left = pct(fill); $('meterLabel').textContent = label;
    el.classList.toggle('aim', mode === 'meter' && meter.stage === 'aim');
  }

  function prompts(dt) {
    if ((feedbackFor -= dt) <= 0) $('feedback').textContent = '';
    let shown = 0;
    const live = mode === 'live' && play.kind === 'scrimmage';
    if (mode === 'ready' || mode === 'meter') cue('');
    else if (!live) cue('');
    else if (passing()) {
      const found = targets(play), list = found.list;
      // once a man is suggested he stays suggested while he is open, so the number does not change under your finger
      const kept = list.find((t) => t.a.i === pick && t.gap >= 2), best = kept ?? found.best;
      const now = play.t > 0.9 && (best.gap >= 2 || pressed(play));
      pick = now ? best.a.i : undefined;
      for (const { a, key } of list) {
        const t = tags[shown++], at = project(a);
        t.hidden = false; t.textContent = touch ? (key === best.key && now ? 'HOLD' : key) : key;
        t.classList.toggle('best', now && key === best.key);
        t.style.left = `${at.x}px`; t.style.top = `${at.y - 30}px`;
      }
      cue(charge ? '' : now ? (touch ? 'Open: hold on the gold one!' : `Open: hold ${best.key}!`) : 'Wait for someone to get open…', { now: now && !charge });
    } else if (defending() && play.carrier?.side !== 'defense') {
      const c = chaseCue(play, control);
      $('choices').querySelector('[data-id="dive"]')?.classList.toggle('now', !!c?.dive);
      if (!c) cue('');
      else if (c.dive) { couldDive = true; cue(touch ? 'DIVE now!' : 'Press Space: DIVE now!', { keys: arrows(onScreen(...c.move, side)), now: true }); }
      else if (c.blocked) cue(touch ? 'Blocked: switch players' : 'Blocked: press Q to switch');
      else { const k = arrows(onScreen(...c.move, side)); cue(push(k), { keys: k }); }
    } else if (play.carrier && play.carrier.side === side) {
      const c = runCue(play), k = arrows(onScreen(...c.move, side));
      cue(c.cut ? `Cut now: ${symbols(k)}` : push(k), { keys: k, now: c.cut });
      if (c.cut) seen.cutAsked = true;
      // a cut counts once the way shown is pushed while the tackler is still in front
      const pushing = pushed();
      cutting = c.cut && pushing && arrows(pushing).join() === k.join() ? cutting + dt : 0;
      if (cutting > 0.15) { seen.cut = true; if (feedbackFor <= 0) feedback({ good: true, text: 'Good cut!' }); }
    } else cue(play.O.type === 'run' && !play.carrier && !defending() ? 'Get ready to steer…' : '');
    for (; shown < tags.length; shown++) tags[shown].hidden = true;
    const calling = urgent && mode === 'live';
    if (calling && !wasNow) sound.play('now');
    wasNow = calling;
    controls(); meters();
    $('learn').classList.toggle('live', mode === 'live'); // a short screen puts the score bug away while the ball is live
    const holding = pushed() ? arrows(pushed()) : [];
    $('keys').hidden = !live || passing();
    for (const k of keycaps) { k.classList.toggle('held', holding.includes(k.dataset.k)); k.classList.toggle('hint', wanted.includes(k.dataset.k)); }
  }

  // the playbook: every play for your side, drawn
  function book(page = 0) {
    const all = pages(side), tab = (label, on, run) => { const b = document.createElement('button'); b.textContent = label; b.setAttribute('aria-pressed', on); b.onclick = run; return b; };
    $('bookTabs').replaceChildren(...all.map(([name], i) => tab(name, i === page, () => book(i))), tab('Close', false, closeBook));
    $('bookPlays').replaceChildren(...all[page][1].map((key) => {
      const play = describe(side, key), b = document.createElement('button');
      b.className = 'play'; b.dataset.id = key;
      b.innerHTML = `${diagram(side, key)}<b>${play.label}</b><span>${play.note}</span>`;
      b.onclick = () => { closeBook(); act(key); };
      return b;
    }));
    $('book').hidden = false;
  }
  const closeBook = () => { $('book').hidden = true; };

  function say(title, text, buttons) {
    $('situation').textContent = title;
    $('coach').textContent = text;
    $('choices').replaceChildren(...buttons.map(({ id, label }, i) => {
      const b = document.createElement('button');
      b.textContent = label; b.dataset.id = id;
      if (i === 0) b.className = 'main';
      // during a play the buttons answer to the first touch, so that a second thumb works while the first one steers
      if (id === 'dive' || id === 'switch' || id === 'strike') { b.onpointerdown = () => act(id); b.onclick = (e) => { if (!e.detail) act(id); }; } else b.onclick = () => act(id);
      return b;
    }));
  }

  function lines() {
    const s = lesson.state, goal = lesson.over || s.phase !== 'down';
    scrimmage.visible = target.visible = !goal;
    scrimmage.position.z = (s.ballOn - origin) * YARD;
    target.position.z = (Math.min(100, s.ballOn + s.toGo) - origin) * YARD;
    bug();
  }

  /** The score bug: the visitors first, as on television. */
  function bug() {
    const s = lesson.state, clubs = [match.mine, match.theirs], abbr = [clubs[s.poss].abbr, clubs[1 - s.poss].abbr];
    const order = match.atHome ? [1, 0] : [0, 1];
    gfx.bug({
      sides: order.map((i) => ({ team: clubs[i], score: s.score[i], ball: !lesson.over && s.poss === i })),
      down: lesson.over ? 'Drive over' : downText(s),
      spot: lesson.over || s.phase !== 'down' ? null : spot(s.ballOn, abbr),
    });
  }

  function drawPaths() {
    for (const m of paths.children) m.geometry.dispose();
    paths.clear();
    if (!play || play.kind !== 'scrimmage' || defending()) return; // their plan is not shown to the defense
    const z0 = offset();
    const stroke = (from, to) => {
      const dx = (to[0] - from[0]) * YARD, dz = (to[1] - from[1]) * YARD;
      const m = bar(pathMat); paths.add(m);
      m.scale.set(0.12, 1, Math.hypot(dx, dz)); m.rotation.y = Math.atan2(dx, dz);
      m.position.set((from[0] * YARD) + dx / 2, 0.025, z0 + from[1] * YARD + dz / 2);
    };
    if (play.O.type === 'run') { const back = play.o[play.O.carrier]; stroke([back.x, back.z], [play.O.gap, 0]); stroke([play.O.gap, 0], [play.O.gap, 7]); return; }
    for (const a of play.o) if (a.route) a.route.slice(0, 2).reduce((from, to) => { stroke(from, to); return to; }, [a.x, a.z]);
  }

  /** The formation at the current spot, or the men of a set-up play. */
  function place() {
    const z0 = offset();
    teams.players.forEach((t, i) => {
      const root = t.player.figure.root, man = play?.men[i];
      root.position.set(man ? man.x * YARD : t.at.x, 0, z0 + (man ? man.z * YARD : t.at.z));
      root.rotation.set(0, t.at.turn, 0);
      t.player.pose({ ...poseFor({ stance: t.at.stance }) }, 0);
    });
    const [x, , z] = play ? ballPosition(play) : [0, 0, 0];
    field.ball.position.set(x * YARD, 0.09, z0 + z * YARD);
    view.reset(teams.players); cut = true; kicked = null; field.ball.scale.setScalar(1.8);
    const size = sizeNow();
    for (const t of teams.players) t.player.resize(size);
    rec.begin([...teams.players.flatMap((t) => [t.player.figure.root, t.player.figure.body]), field.ball, ...view.trail]);
    marks = { throw: null, catch: null, whistle: null }; since = 0;
  }

  function showMenu() {
    feedbackFor = 0; $('feedback').textContent = ''; // a call from the last play does not carry over
    mode = 'menu'; play = null; showReview(null); offAir(); last = null;
    drawPaths(); lines(); place();
    const m = defending() ? stopMenu(lesson) : menu(lesson);
    const other = lesson.over && !starter ? [{ id: defending() ? 'start' : 'defend', label: defending() ? 'Play offense' : 'Play defense' }] : [];
    if (lesson.over) other.push({ id: 'teams', label: 'Change teams' });
    say(where(), message ? `${message} ${m.text}` : m.text, [...m.choices, ...other]);
    if (lesson.over && stats.team.plays) {
      const club = side === 'offense' ? match.mine : match.theirs, points = lesson.state.score[side === 'offense' ? 0 : 1];
      sound.play('chime');
      gfx.title({ team: club, title: 'Drive summary', sub: `${club.nick} · ${points} point${points === 1 ? '' : 's'}`, stats: driveRows(stats) });
    }
    message = '';
  }

  function startDrive(to, n = seed) {
    side = to; seed = n;
    lesson = defending() ? createStop(n) : createLesson(n, { starter });
    play = null; stats = createStats();
    dress(side);
    showMenu();
    sound.play('sting');
    // the opening: down from over the stadium, with who is playing
    opening = 0;
    gfx.title({ team: match.host, title: `${match.visitor.nick} at ${match.host.nick}`, sub: `${match.host.venue} · ${TIMES[match.time]}` });
  }

  /** Back to the ordinary picture: no banner, card or replay. */
  function offAir() {
    unhide(); rec.stop(); tv = null; opening = null;
    $('skip').hidden = true;
    gfx.banner(null); gfx.hideCard(); gfx.replay(false); $('learn').classList.remove('onair');
  }

  /** The home crowd's side: whether the team with the ball is the home team. */
  const hostHasBall = (state) => (state.poss === 0) === !!match.atHome;

  function act(id) {
    sound.unlock();
    sound.crowd(crowdLevel(lesson.state, hostHasBall(lesson.state)));
    if (opening !== null) { opening = null; gfx.hideCard(); cut = true; }
    if (id === 'replay') return showReplay();
    if (id === 'teams') return onTeams();
    if (id === 'start') return startDrive('offense');
    if (id === 'defend') return startDrive('defense');
    if (id === 'again') return startDrive(side, seed + 1);
    if (id === 'next') return showMenu();
    if (id === 'book') return book();
    if (id === 'strike') { if (mode === 'meter') strike(); return; }
    if (id === 'dive') { if (mode === 'live' && !dive) { dive = true; dived = true; sound.play('dive'); const g = gradeDive(play, control); seen.dove = true; seen.diveGood ||= g.good; feedback(g); } return; }
    if (id === 'switch') { if (play) control = nearestDefender(play, control); return; }
    if (id === 'go') {
      // your own kicks are played on the meter first
      if (play.kind === 'fieldgoal' && !defending() && !play.aim) {
        mode = 'meter'; meter = createMeter(); strike(); return;
      }
      mode = 'live'; acc = 0; before = snapshot(play); sound.play(play.kind === 'scrimmage' ? 'snap' : 'kick');
      const buttons = defending() && play.kind === 'scrimmage' ? [{ id: 'dive', label: 'Dive' }, { id: 'switch', label: 'Switch player' }] : [];
      say(where(), hint(), buttons);
      return;
    }
    charge = null; throwPower = undefined; meter = null; seen = {}; showReview(null); offAir(); last = null;
    play = defending() ? beginStop(lesson, id) : begin(lesson, id);
    if (!play) return showMenu(); // they punted: the drive is over
    mode = 'ready'; throwTo = undefined; stick = null; dive = false; seenThrow = seenCatch = undefined; control = 4; couldDive = dived = false; feedbackFor = cutting = 0; pick = undefined;
    drawPaths(); place();
    const kick = play.kind !== 'scrimmage';
    const text = kick ? (defending() ? 'They are kicking for 3 points.' : 'Ready to kick.')
      : defending() ? 'You steer the player in the blue ring. Tap a teammate to take him instead.'
        : play.O.type === 'run' ? 'The white line is where your runner is headed.' : 'White lines show where your receivers will run.';
    say(where(), text, [{ id: 'go', label: kick ? (defending() ? 'Watch' : 'Kick') : 'Snap the ball' }]);
  }

  /** One press of the kick meter. */
  function strike() {
    pressMeter(meter); sound.play('tick');
    if (meter.stage === 'done') { play.aim = { power: meter.power, accuracy: meter.accuracy }; seen.kick = { ...play.aim, distance: fieldGoalDistance(play.ballOn), ease: play.ease }; act('go'); return; }
    say(where(), 'Three presses: start, set the power, then aim.', [{ id: 'strike', label: meter.stage === 'power' ? 'Set power' : 'Set aim' }]);
  }

  /** Start and finish a charged throw to receiver `i`. */
  function startCharge(i, source) { if (!charge) { sound.unlock(); charge = { i, source, t: 0, good: false }; } }
  function release(source) {
    if (!charge || charge.source !== source) return;
    const { i, t } = charge; charge = null;
    if (!passing()) return;
    if (t < LEAST_HOLD) { feedback({ good: false, text: 'Hold it down to throw farther.' }); return; }
    throwTo = i; throwPower = chargeYards(t);
  }

  const hint = () => (play.kind !== 'scrimmage' ? '' : defending() ? (matchMedia('(pointer: coarse)').matches ? 'Drag to chase the ball. Dive to tackle. Switch, or tap a teammate.' : 'Drag (or arrow keys) to chase the ball. Dive (Space) to tackle. Switch (Q) for another player.') : play.O.type === 'run' ? (touch ? 'Drag to steer your runner. Let go and he runs on his own.' : 'Steer your runner with the arrow keys. Let go and he runs on his own.') : touch ? 'Press and hold on a player with a green ring. Let go when the bar turns green.' : 'Hold the number over an open player (or the mouse on him). Let go when the bar turns green.');
  const receivers = () => (!defending() && play?.kind === 'scrimmage' && play.O.type === 'pass' ? play.o.filter((a) => a.route) : []);
  const passing = () => mode === 'live' && receivers().length && !play.passed && !play.carrier && !play.returning;

  const onto = (p) => { const v = new THREE.Vector3().copy(p).project(camera); return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight }; };
  const project = (a) => ({ a, ...onto({ x: a.x * YARD, y: 1, z: offset() + a.z * YARD }) });

  // controls. `stick` is what is pushed on the screen, [right, up]; which way that is on the field depends on the camera
  const down = (e) => {
    sound.unlock();
    if (mode === 'meter') { strike(); return; }
    if (tv) { finishShow(); lines(); return; }
    if (passing()) { const a = nearestOnScreen(receivers(), e, 80); if (a) { startCharge(a.i, `p${e.pointerId}`); return; } }
    drag ??= { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  };
  const moved = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, far = Math.hypot(dx, dy);
    if (far < 14) return;
    drag.moved = true;
    stick = [dx / far, -dy / far];
  };
  const nearestOnScreen = (men, e, reach) => men.map(project).map((r) => ({ ...r, gap: Math.hypot(r.x - e.clientX, r.y - e.clientY) })).filter((r) => r.gap < reach).sort((a, b) => a.gap - b.gap)[0]?.a;
  const up = (e) => {
    if (charge?.source === `p${e.pointerId}`) { if (e.type === 'pointerup') release(charge.source); else charge = null; return; }
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && e.type === 'pointerup') {
      if (defending() && play?.kind === 'scrimmage' && (mode === 'ready' || mode === 'live')) { const a = nearestOnScreen(play.d, e, 60); if (a) control = a.i; }
    }
    drag = null; stick = null;
  };
  const keyDown = (e) => {
    // with the playbook open, keys belong to its buttons
    if (!$('book').hidden) { if (e.key === 'Escape') closeBook(); return; }
    sound.unlock();
    if (tv && (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); if (!e.repeat) { finishShow(); lines(); } return; }
    if (mode === 'meter' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) strike(); return; }
    if ((e.key === ' ' || e.key === 'Enter') && defending() && mode === 'live') { e.preventDefault(); if (!e.repeat) act('dive'); return; }
    if (e.key === ' ' || e.key === 'Enter') { if (e.target.tagName !== 'BUTTON') { e.preventDefault(); $('choices').querySelector('.main')?.click(); } return; }
    if (KEYS[e.key]) { e.preventDefault(); held.add(e.key); return; }
    if (defending() && mode === 'live' && e.key === 'q') return act('switch');
    // 1 to 5 throw to the receivers from the left of the screen to the right
    if (passing() && /^[1-5]$/.test(e.key)) { const r = receivers().map(project).sort((a, b) => a.x - b.x)[Number(e.key) - 1]; if (r && !e.repeat) startCharge(r.a.i, e.key); }
  };
  const keyUp = (e) => { release(e.key); held.delete(e.key); };
  // a window that loses focus never hears the key or finger lift
  const lost = () => { charge = null; held.clear(); };
  $('skip').onclick = () => { if (tv) { finishShow(); lines(); } };
  const events = [[dom, 'pointerdown', down], [dom, 'pointermove', moved], [dom, 'pointerup', up], [dom, 'pointercancel', up], [window, 'keydown', keyDown], [window, 'keyup', keyUp], [window, 'blur', lost]];
  for (const [el, name, fn] of events) el.addEventListener(name, fn);

  /** What is pushed now, [right, up], or null. */
  function pushed() {
    if (held.size) { const k = [...held].reduce((t, n) => [t[0] + KEYS[n][0], t[1] + KEYS[n][1]], [0, 0]); if (k[0] || k[1]) return k; }
    return stick;
  }

  function input() {
    const v = pushed();
    // KEYS and the stick are [right, up]; behind the offense screen right is -x, behind the defense it is +x and up is -z
    const m = v && (defending() ? [v[0], -v[1]] : [-v[0], v[1]]);
    const out = {};
    if (m && play.carrier && play.carrier.side === side) out.move = m;
    if (defending()) {
      if (play.carrier?.side !== 'defense') { out.control = control; if (m) out.move = m; if (dive) out.dive = true; }
      dive = false;
    }
    if (passing()) { if (throwTo !== undefined) {
        out.throwTo = throwTo; out.power = throwPower;
        // a wrong distance is the first thing to hear about; otherwise whether the man was open
        const c = openness(play, play.o[throwTo]), distance = gradeCharge(throwPower, c.far, play.ease);
        seen.thrown = { open: c.gap >= 2, power: throwPower, far: c.far, ease: play.ease };
        feedback(distance.good ? gradeThrow(play, throwTo) : distance);
        sound.play('throw'); throwTo = undefined;
      } else out.hold = true; }
    return out;
  }

  /** Defending, control jumps to the man nearest the ball when they throw it and when it is caught. */
  function followTheBall() {
    if (!defending() || play.kind !== 'scrimmage') return;
    if (play.thrownAt !== seenThrow || play.caughtAt !== seenCatch) { seenThrow = play.thrownAt; seenCatch = play.caughtAt; control = nearestDefender(play); }
  }

  // time slows a little when it is time to press
  const rate = () => (charge ? 0.5 : urgent ? 0.55 : passing() ? 0.65 : defending() ? 0.85 : 1);

  function step(dt) {
    acc += dt * rate();
    while (acc >= STEP && !play.done) { acc -= STEP; before = snapshot(play); stepPlay(play, input()); followTheBall(); }
    if (charge && !passing()) charge = null;
    if (play.done) {
      mode = 'after'; charge = null;
      const r = play.done;
      const td = scored(r);
      // what is heard where the play ended: the ball on the grass, or the man brought down
      if (r.incomplete) sound.play('drop');
      else if (!td && !r.outOfBounds && (r.type === 'run' || r.type === 'pass' || r.type === 'sack')) sound.play('tackle');
      sound.play('whistle');
      if (!play.done.incomplete) field.cheer();
      if (couldDive && !dived) feedback({ good: false, text: 'Too late: dive when the button flashes.' });
      const before = lesson.state;
      const foul = !!r.foul && before.phase === 'down' && acceptFoul(before, penaliseReturn(r));
      message = defending() ? finishStop(lesson, play) : finish(lesson, play);
      // the yards for the offense, from where the play started to where it ended
      const gain = r.end - play.ballOn, after = lesson.state;
      const first = !foul && play.kind === 'scrimmage' && after.phase === 'down' && after.down === 1 && after.poss === before.poss && gain >= before.toGo - 0.01;
      addPlay(stats, play, { foul, first });
      const big = bigPlay(r, gain, foul), offense = before.poss === 0 ? match.mine : match.theirs, defense = before.poss === 0 ? match.theirs : match.mine;
      const hero = foul ? null : heroOf(play) ?? (play.passed && r.incomplete ? 0 : null);
      last = {
        text: message, big, hero, side: big && (big.good ? offense : defense),
        review: (r.type === 'pat' || r.type === 'fieldgoal') && !seen.kick ? null : review(foul ? r : { ...r, td }, gain, side, seen),
        card: hero === null ? null : cardFor(hero, hero < 11 ? offense : defense),
        kick: play.kind === 'fieldgoal',
      };
      marks.whistle = rec.time; since = 0;
      sound.react(playSounds(r, { big, first, hostHasBall: hostHasBall(before) }));
      sound.crowd(crowdLevel(after, hostHasBall(after)));
      message = '';
      lines();
      if (first) gfx.flash('First down');
      if (big) {
        tv = { stage: 'hold', t: 0 };
        sound.play('sting');
        gfx.banner(big, last.side);
        $('banner').classList.toggle('low', !last.kick); // upright: over the posts' sky on a kick, else under the players
        $('learn').classList.add('onair');
        say(where(), last.text, []);
        $('skip').hidden = false;
      } else finishShow();
    }
  }

  /** The name card of the man in `play.men[i]`, of `club`. */
  function cardFor(i, club) {
    const t = teams.players[i], unit = i < 11 ? 'offense' : 'defense';
    return { team: club, number: t.number, name: playerName(club.id, unit, i % 11).full, role: ROLES[t.at.pos] ?? t.at.pos, stats: statRows(stats, i) };
  }

  /** The play and the review once the broadcast is done with it: the next play, or the same one again. */
  function finishShow() {
    if (!last) return;
    unhide(); rec.stop(); tv = null; cut = true;
    $('skip').hidden = true; shown = 0;
    gfx.banner(null); gfx.replay(false); $('learn').classList.remove('onair');
    if (last.card) gfx.player(last.card); else gfx.hideCard();
    showReview(last.review);
    say(where(), last.text, [{ id: 'next', label: 'Next' }, ...(rec.ready ? [{ id: 'replay', label: 'Replay' }] : [])]);
  }

  /** Players hidden for the close-up come back. */
  function unhide() { for (const t of teams.players) t.player.figure.root.visible = t.player.figure.body.visible = true; field.ball.visible = true; }

  /** Cut away to the man who made the play: he stands and raises his arms, seen from where nobody is in the way. */
  function showClose() {
    const root = teams.players[last.hero].player.figure.root;
    const at = [root.position.x, root.position.z], others = teams.players.filter((_, i) => i !== last.hero).map((t) => [t.player.figure.root.position.x, t.player.figure.root.position.z]);
    tv = { stage: 'close', t: 0, at, yaw: clearYaw(at, others, defending() ? 0 : Math.PI) };
    // anyone still in the way of the camera sits this shot out
    const ux = Math.sin(tv.yaw), uz = Math.cos(tv.yaw);
    teams.players.forEach((t, i) => {
      const p = t.player.figure.root.position, dx = p.x - at[0], dz = p.z - at[1], along = dx * ux + dz * uz, aside = Math.abs(dx * uz - dz * ux);
      if (i !== last.hero && along > -0.2 && along < 9 && aside < 0.9 + Math.max(0, along) * 0.15) t.player.figure.root.visible = t.player.figure.body.visible = false;
    });
    // and with the man holding it goes the ball
    const carrier = play.men.indexOf(play.holder);
    if (carrier >= 0 && !teams.players[carrier].player.figure.root.visible) field.ball.visible = false;
    cut = true; gfx.banner(null); gfx.wipe(last.side); gfx.player(last.card); sound.play('wipe');
  }

  function showReplay() {
    unhide(); $('skip').hidden = false;
    const key = last.kick ? marks.whistle : marks.catch ?? marks.whistle;
    const plan = replayPlan({ snap: 0, throw: last.kick ? 0 : marks.throw, key, end: rec.time });
    if (!rec.play(plan)) return finishShow();
    tv = { stage: 'replay' };
    cut = true; showReview(null); gfx.banner(null); gfx.hideCard(); gfx.replay(true); gfx.wipe(last.side ?? match.host); sound.play('wipe');
    $('learn').classList.add('onair');
    say(where(), last.text, []);
  }

  /** Move the sequence after a big play along. */
  function direct(dt) {
    if (!tv || tv.stage === 'replay') return;
    tv.t += dt;
    if (tv.stage === 'hold' && tv.t >= (last.kick ? HOLD_KICK : HOLD)) { if (last.hero !== null && last.card) showClose(); else showReplay(); }
    else if (tv.stage === 'close' && tv.t >= CLOSE) showReplay();
  }

  /** Figures are larger than life, more so on a narrow screen (upright, a pass has to show every receiver). */
  const sizeNow = () => (camera.aspect < 1 ? (play?.kind === 'scrimmage' && play.O.type === 'pass' && (mode === 'ready' || passing()) ? 1.75 : 1.35) : 1.15);

  function aim(to, dt) {
    const k = cut ? 1 : 1 - Math.exp(-dt * to.pace);
    camera.position.lerp(at.set(...to.position), k); look.lerp(at.set(...to.target), k); cut = false;
    camera.lookAt(look);
    field.sun.position.z = -13 + look.z; field.sun.target.position.z = look.z;
  }

  /** The recording played back, from a low camera of its own. Nothing else on the field moves. */
  function animateReplay(dt) {
    for (const m of [...rings, mine, landing, mark, paths, scrimmage, target]) m.visible = false;
    const on = rec.step(dt), ball = field.ball.position;
    const posts = offset() + (NFL.field.length + NFL.field.endZone - play.ballOn) * YARD;
    const way = play.holder?.side === 'defense' ? -1 : 1;
    aim({ ...(last.kick ? postsShot(ball, posts, camera.aspect) : replayShot(ball, camera.aspect, { way, side: ball.x > 0 ? -1 : 1, limit: way > 0 ? posts - 2 : Infinity })), pace: 7 }, dt);
    if (!on) { finishShow(); lines(); }
  }

  /** The close-up: the man of the play, over whatever the view drew him doing. */
  function celebrate(dt) {
    const t = teams.players[last.hero], root = t.player.figure.root;
    root.position.set(tv.at[0], 0, tv.at[1]); root.rotation.set(0, tv.yaw, 0);
    t.player.pose(CHEER, dt);
    if (play.men[last.hero] === play.holder) { root.updateMatrixWorld(true); field.ball.position.copy(root.localToWorld(at.set(-0.5, 2.08, 0.1))); }
  }

  function animate(dt) {
    if (tv?.stage === 'replay') return animateReplay(dt);
    const z0 = offset(), live = mode === 'live' || mode === 'after';
    if (live && play) view.update(play, teams.players, { dt: mode === 'live' ? dt * rate() : dt, z0, over: mode === 'after', stands: lesson.state.phase === 'try' });
    else if (mode === 'menu' || mode === 'intro' || mode === 'meter') for (const t of teams.players) t.player.pose(poseFor({ stance: t.at.stance }), dt);

    if (tv?.stage === 'close') celebrate(dt);
    // record the play, and enough of what follows it
    if (mode === 'live') rec.record(dt * rate());
    else if (mode === 'after' && (since += dt) <= (last?.kick ? HOLD_KICK : HOLD)) rec.record(dt);

    mark.position.set(field.ball.position.x, 0.025, field.ball.position.z);
    mark.visible = !!play?.holder && tv?.stage !== 'close' || mode === 'menu' || mode === 'intro';
    if (tv?.stage === 'close') { scrimmage.visible = target.visible = false; } else if (mode === 'after' && !lesson.over && lesson.state.phase === 'down') scrimmage.visible = target.visible = true;

    const open = passing();
    receivers().forEach((a, i) => {
      const ring = rings[i];
      ring.visible = !!open || mode === 'ready';
      ring.position.set(a.x * YARD, 0.03, z0 + a.z * YARD);
      ring.material.color.set(!open ? 0xffffff : openness(play, a).gap >= 2 ? 0x37e05a : 0xffa11f);
    });
    for (let i = receivers().length; i < rings.length; i++) rings[i].visible = false;
    const steered = defending() && play?.kind === 'scrimmage' && (mode === 'ready' || mode === 'live') && play.carrier?.side !== 'defense' ? play.d[control] : null;
    mine.visible = !!steered;
    if (steered) mine.position.set(steered.x * YARD, 0.035, z0 + steered.z * YARD);
    landing.visible = !!charge || (defending() && mode === 'live' && !!play.air);
    if (landing.visible && !charge) landing.position.set(play.air.f.to[0] * YARD, 0.035, z0 + play.air.f.to[1] * YARD);
    paths.visible = mode === 'ready' || (mode === 'live' && play.t < 1);

    const size = sizeNow();
    for (const t of teams.players) t.player.resize(size);
    // move to the shot for this moment
    let to = shot();
    if (opening !== null) {
      to = { ...openingShot(to, Math.min(1, opening / (OPENING - 0.5))), pace: 20 };
      if ((opening += dt) >= OPENING) { opening = null; gfx.hideCard(); }
    }
    if (tv?.stage === 'close') to = { ...closeUp(tv.at, tv.yaw, camera.aspect, Math.min(1, tv.t / CLOSE)), pace: 20 };
    aim(to, dt);
    // once the camera has moved to the end of the play, the review goes to whichever side hides fewer players
    if (shown < 1 && mode === 'after' && !tv && play && (shown += dt) >= 1) {
      const spots = play.men.map(project);
      // the review also has a lower place (upright) and a shorter form without its tip; the card has a short form too, and stays away if nowhere is clear
      const places = { card: ['', 'right', 'short', 'short right', 'away'], review: ['', 'right', 'low', 'low right', 'short', 'short right'] };
      for (const [id, options] of Object.entries(places)) {
        const el = $(id);
        if (el.hidden) continue;
        const covered = (option) => {
          el.classList.remove('right', 'low', 'short');
          if (option) el.classList.add(...option.split(' '));
          if (option === 'away') return 0;
          const r = el.getBoundingClientRect();
          return spots.filter((p) => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom).length;
        };
        let best = '', least = Infinity;
        for (const option of options) { const n = covered(option); if (n < least) { best = option; least = n; } if (!n) break; }
        covered(best);
      }
    }
  }

  /** Where the camera wants to be now: { position, target, pace }. */
  function shot() {
    const aspect = camera.aspect, tall = aspect < 1, yaw = defending() ? Math.PI : 0, z0 = offset(), ball = field.ball.position;
    const spots = (men) => men.map((i) => { const r = teams.players[i].player.figure.root.position; return [r.x, 0, r.z]; });
    const all = teams.players.map((_, i) => i);
    const fit = (points, { pitch = 0.36, minWidth = 16, fill = 0.94, pace = 3.5 } = {}) => ({ ...frameShot(points, aspect, { yaw, pitch: tall ? 0.72 : pitch, fill, minWidth: tall ? Math.min(13, minWidth) : minWidth }), pace });

    // a place kick: the posts are the thing to see
    if (play?.kind === 'fieldgoal' && !play.loose && !play.returning) {
      const g = NFL.field.goal, posts = { z: z0 + (NFL.field.length + NFL.field.endZone - play.ballOn) * YARD, half: (g.width * YARD) / 2, top: (g.crossbar + g.uprights) * YARD };
      if (play.kick) kicked = ball;
      return { ...kickShot({ x: 0, z: z0 - 8 * YARD }, posts, aspect, { ball: kicked, fov: camera.fov }), pace: 2.5 };
    }
    // before a play, and while the menu is up: the men round the ball, or everyone who can be thrown to
    const near = all.filter((i) => { const t = teams.players[i].at; return Math.abs(t.x) < 7 && t.z < 6; });
    const wide = all.filter((i) => i < 11 || near.includes(i));
    // upright and defending, there is no one to pick out wide: the middle of the field and your own man
    const yours = tall && defending() && play?.kind === 'scrimmage' ? [[play.d[control].x * YARD, 0, z0 + play.d[control].z * YARD]] : null;
    if (!play || mode === 'ready') return fit(yours ? [...spots(near), ...yours] : spots(!play || play.O?.type === 'pass' || defending() ? wide : near), { minWidth: 20, fill: 0.96 });

    // the ball with some room round it, and further on the way it is going
    const around = (side = 6, on = 7, back = 5, way = 1) => [[ball.x - side, 0, ball.z], [ball.x + side, 0, ball.z], [ball.x, 2, ball.z + way * on], [ball.x, 0, ball.z - way * back]];
    const way = play.holder?.side === 'defense' ? -1 : 1;
    if (mode === 'after') {
      // move in to see how it ended; after a pass nobody caught there is only a ball on the grass, so stay out
      if (play.done.incomplete) {
        const close = play.o.filter((a) => a.route && Math.hypot(a.x * YARD - ball.x, z0 + a.z * YARD - ball.z) < 12).map((a) => [a.x * YARD, 0, z0 + a.z * YARD]);
        return fit([...around(4, 4, 4), ...close], { minWidth: 14, pace: 2 });
      }
      if (tall) return { ...fit(around(3.5, 3, 3), { minWidth: 9, pace: 3 }) };
      return { ...closeCamera({ position: { x: 0, y: 9, z: defending() ? 20 : -20 }, target: { x: 0, y: 0, z: 0 } }, ball), pace: 3 };
    }
    // running with it (the quarterback in the pocket is still looking to throw)
    if (play.carrier && !passing()) {
      const points = around(6, 8, 4, way);
      const man = defending() && play.carrier.side !== 'defense' ? play.d[control] : null;
      if (man && Math.hypot(man.x - play.carrier.x, man.z - play.carrier.z) < 14) points.push([man.x * YARD, 0, z0 + man.z * YARD]);
      return fit(points, { pitch: 0.34, minWidth: 14, pace: 5 });
    }
    if (play.air) {
      const [x, z] = play.air.f.to;
      return fit([[ball.x, 0, ball.z], [x * YARD - 4, 0, z0 + z * YARD], [x * YARD + 4, 0, z0 + z * YARD], [x * YARD, 2, z0 + z * YARD + 3]], { minWidth: 17, pace: 2.5 });
    }
    if (play.loose) return fit(around(8, 8, 6), { minWidth: 18 });
    if (yours && play.O) return fit([...spots(near), ...yours], { minWidth: 20 });
    if (play.O?.type === 'pass') return fit([...spots(play.o.filter((a) => a.route).map((a) => a.i)), ...spots([0])], { minWidth: 20, fill: 0.95 });
    return fit(spots(near), { minWidth: 18, pace: 5 });
  }

  function frame() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); cut = true; }

  frame();
  const versus = `${teamName(match.mine)} vs ${teamName(match.theirs)}, at ${match.host.venue}.`, change = { id: 'teams', label: 'Change teams' };
  if (starter) say('Starter game', `${versus} One drive to win it. You have 4 tries to gain 10 yards, and any points win. We will tell you what works as you go.`, [{ id: 'start', label: 'Start the drive' }, change]);
  else say('Learn to play', `${versus} ${INTRO.join(' ')} Or play defense and stop them doing it.`, [{ id: 'start', label: 'Play offense' }, { id: 'defend', label: 'Play defense' }, change]);
  offAir(); lines(); place();

  return {
    scene: field.scene, camera,
    update(dt) {
      if (charge) charge.t += dt;
      if (mode === 'meter') stepMeter(meter, dt);
      const caught = play?.caughtAt, thrown = play?.passed, lost = play?.turnover;
      if (mode === 'live') step(dt);
      if (play && !thrown && play.passed) marks.throw = rec.time;
      if (play && play.caughtAt !== caught && play.passed) marks.catch = rec.time;
      // the crowd rises with a pass, and gasps if the wrong man comes down with it
      if (play && !thrown && play.passed) sound.swell(play.air?.f.time ?? 1);
      if (play && play.caughtAt !== caught && play.passed) {
        sound.play('catch');
        if (!play.turnover && !defending()) feedback({ good: true, text: 'Caught! Now run.' });
      }
      // the wrong man comes down with it, or it comes loose
      if (play && !lost && play.turnover) { sound.play('catch'); sound.play('gasp'); }
      // draw part way between the last two steps, so movement is smooth
      const undo = mode === 'live' && before ? between(play, before, Math.min(1, acc / STEP)) : null;
      animate(dt); prompts(dt);
      undo?.();
      direct(dt);
    },
    resize: frame,
    /** For the browser checks: move the drive to another spot or try, then show the menu for it. */
    set(patch) { Object.assign(lesson.state, patch); lesson.learned = { run: true, pass: true }; showMenu(); },
    /** For the browser checks. */
    info: () => ({ ball: (({ x, y }) => [x, y])(onto(field.ball.position)), mode, side, control: play?.d && defending() ? project(play.d[control]) : null, t: play?.t ?? 0, ballOn: lesson.state.ballOn, over: !!lesson.over, thrown: !!play?.passed, tv: tv?.stage ?? (opening !== null ? 'open' : null), men: play ? play.men.map(project).map(({ x, y }) => [x, y]) : [], receivers: receivers().map(project).map(({ x, y }) => [x, y]), meter: mode === 'meter' ? meter.stage : null, charging: !!charge, kind: play?.kind }),
    sound,
    dispose() {
      for (const [el, name, fn] of events) el.removeEventListener(name, fn);
      for (const m of paths.children) m.geometry.dispose();
      for (const m of [scrimmage, target, mark, mine, landing, ...rings]) field.scene.remove(m);
      scrimmage.geometry.dispose(); target.geometry.dispose(); ringGeo.dispose(); mark.geometry.dispose();
      offAir(); gfx.clear(); closeBook(); cue(''); help(); showReview(null); $('meter').hidden = true; sound.dispose(); $('feedback').textContent = ''; $('tags').replaceChildren(); $('keys').hidden = true;
      teams.dispose(); field.dispose();
    },
  };
}
