// The guided drive on screen: the field, the players moving, the camera, the controls and the coach's words. View only:
// the rules and the words are lesson.js, the play itself is play.js.
import * as THREE from 'three';
import { createField } from './view.js';
import { createTeams } from './team.js';
import { playCamera } from './director.js';
import { NFL } from './rules/nfl.js';
import { YARD } from './playbook.js';
import { stepPlay, openness, ballPosition, STEP } from './play.js';
import { poseFor } from './anim.js';
import { createLesson, menu, begin, finish, situation, INTRO, START } from './lesson.js';

const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], a: [-1, 0], d: [1, 0], w: [0, 1], s: [0, -1] };

export function createLearn({ dom, shop, low, lod, seed = 1 }) {
  const $ = (id) => document.getElementById(id);
  const field = createField(NFL, { ballOn: START, low });
  const teams = createTeams(field.scene, shop, { sculpted: !low });
  teams.setLod(lod);
  field.sun.castShadow = !low;
  for (const t of teams.players) { const root = t.player.figure.root; root.rotation.order = 'YXZ'; t.run = Math.random() * 6; t.fall = 0; }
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

  // a gold disc under whoever has the ball, and a ball big enough to follow
  const mark = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32).rotateX(-Math.PI / 2), paint(0xffd21f, 0.55));
  mark.position.y = 0.025; field.scene.add(mark);
  field.ball.scale.setScalar(1.8);

  let lesson = createLesson(seed), play = null, mode = 'intro', acc = 0, message = '';
  let drag = null, move = null, throwTo, held = new Set();
  const follow = new THREE.Vector3(), base = { position: new THREE.Vector3(), target: new THREE.Vector3() }, look = new THREE.Vector3();
  const offset = () => ((play ? play.ballOn : lesson.state.ballOn) - START) * YARD;

  function say(title, text, buttons) {
    $('situation').textContent = title;
    $('coach').textContent = text;
    $('choices').replaceChildren(...buttons.map(({ id, label }, i) => {
      const b = document.createElement('button');
      b.textContent = label; b.dataset.id = id;
      if (i === 0) b.className = 'main';
      b.onclick = () => act(id);
      return b;
    }));
  }

  function lines() {
    const s = lesson.state, goal = lesson.over || s.phase !== 'down';
    scrimmage.visible = target.visible = !goal;
    scrimmage.position.z = (s.ballOn - START) * YARD;
    target.position.z = (Math.min(100, s.ballOn + s.toGo) - START) * YARD;
  }

  function drawPaths() {
    for (const m of paths.children) m.geometry.dispose();
    paths.clear();
    if (!play || play.kind !== 'scrimmage') return;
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
      t.fall = 0;
      t.player.pose({ ...poseFor({ stance: t.at.stance }) }, 0);
    });
    const [x, , z] = play ? ballPosition(play) : [0, 0, 0];
    field.ball.position.set(x * YARD, 0.09, z0 + z * YARD);
    follow.set(0, 0, z0);
  }

  function showMenu() {
    mode = 'menu'; play = null;
    drawPaths(); lines(); place();
    const m = menu(lesson);
    say(situation(lesson), message ? `${message} ${m.text}` : m.text, m.choices);
    message = '';
  }

  function act(id) {
    if (id === 'start') return showMenu();
    if (id === 'again') { lesson = createLesson(lesson.seed + 1); return showMenu(); }
    if (id === 'next') return showMenu();
    if (id === 'go') { mode = 'live'; acc = 0; say(situation(lesson), hint(), []); return; }
    play = begin(lesson, id);
    mode = 'ready'; throwTo = undefined; move = null;
    drawPaths(); place();
    const kick = play.kind !== 'scrimmage';
    const text = kick ? 'Ready to kick.' : play.O.type === 'run' ? 'The white line is where your runner is headed.' : 'White lines show where your receivers will run.';
    say(situation(lesson), text, [{ id: 'go', label: kick ? 'Kick' : 'Snap the ball' }]);
  }

  const hint = () => (play.kind !== 'scrimmage' ? '' : play.O.type === 'run' ? 'Drag (or use the arrow keys) to steer your runner. Let go and he runs on his own.' : 'Tap a green ring to throw. Time is slowed for you.');
  const receivers = () => (play?.kind === 'scrimmage' && play.O.type === 'pass' ? play.o.filter((a) => a.route) : []);
  const passing = () => mode === 'live' && receivers().length && !play.passed && !play.carrier && !play.returning;

  const project = (a) => {
    const v = new THREE.Vector3(a.x * YARD, 1, offset() + a.z * YARD).project(camera);
    return { a, x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight };
  };

  // controls
  const down = (e) => { drag = { x: e.clientX, y: e.clientY, moved: false }; };
  const moved = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, far = Math.hypot(dx, dy);
    if (far < 14) return;
    drag.moved = true;
    move = [-dx / far, -dy / far]; // the camera looks downfield, so screen right is the offense's right
  };
  const up = (e) => {
    if (drag && !drag.moved && passing()) {
      const near = receivers().map(project).map((r) => ({ ...r, gap: Math.hypot(r.x - e.clientX, r.y - e.clientY) })).sort((a, b) => a.gap - b.gap)[0];
      if (near && near.gap < 80) throwTo = near.a.i;
    }
    drag = null; move = null;
  };
  const keyDown = (e) => {
    if (e.key === ' ' || e.key === 'Enter') { if (e.target.tagName !== 'BUTTON') { e.preventDefault(); $('choices').querySelector('.main')?.click(); } return; }
    if (KEYS[e.key]) { e.preventDefault(); held.add(e.key); return; }
    // 1 to 5 throw to the receivers from the left of the screen to the right
    if (passing() && /^[1-5]$/.test(e.key)) { const r = receivers().map(project).sort((a, b) => a.x - b.x)[Number(e.key) - 1]; if (r) throwTo = r.a.i; }
  };
  const keyUp = (e) => held.delete(e.key);
  const events = [[dom, 'pointerdown', down], [dom, 'pointermove', moved], [dom, 'pointerup', up], [dom, 'pointercancel', up], [window, 'keydown', keyDown], [window, 'keyup', keyUp]];
  for (const [el, name, fn] of events) el.addEventListener(name, fn);

  function input() {
    let m = move;
    if (held.size) { const v = [...held].reduce((t, k) => [t[0] + KEYS[k][0], t[1] + KEYS[k][1]], [0, 0]); if (v[0] || v[1]) m = [-v[0], v[1]]; }
    const out = {};
    if (m && play.carrier && play.carrier.side === 'offense') out.move = m;
    if (passing()) { if (throwTo !== undefined) { out.throwTo = throwTo; throwTo = undefined; } else out.hold = true; }
    return out;
  }

  function step(dt) {
    acc += dt * (passing() ? 0.45 : 0.8);
    while (acc >= STEP && !play.done) { acc -= STEP; stepPlay(play, input()); }
    if (play.done) {
      mode = 'after';
      message = finish(lesson, play);
      say(situation(lesson), message, [{ id: 'next', label: 'Next' }]);
      message = '';
      lines();
    }
  }

  function animate(dt) {
    const z0 = offset(), live = mode === 'live' || mode === 'after';
    teams.players.forEach((t, i) => {
      const man = play?.men[i], root = t.player.figure.root;
      if (!live || !man) { if (mode === 'menu' || mode === 'intro') t.player.pose(poseFor({ stance: t.at.stance }), dt); return; }
      const over = mode === 'after';
      const vx = over ? 0 : man.vx * YARD, vz = over ? 0 : man.vz * YARD, speed = Math.hypot(vx, vz);
      root.position.set(man.x * YARD, 0, z0 + man.z * YARD);
      const face = speed > 0.7 ? Math.atan2(vx, vz) : root.rotation.y;
      root.rotation.y += Math.atan2(Math.sin(face - root.rotation.y), Math.cos(face - root.rotation.y)) * Math.min(1, dt * 10);
      // the man with the ball goes down when the play ends on him; a beaten tackler goes down for a moment
      const tackled = over && man === play.holder && !play.done.td && !play.done.outOfBounds && play.kind === 'scrimmage' && lesson.state.phase !== 'try';
      t.fall += ((tackled || man.down > 0.75 ? 1 : 0) - t.fall) * Math.min(1, dt * 8);
      root.rotation.x = t.fall * 1.35; root.position.y = t.fall * 0.15;
      t.run += speed * dt * 2.1;
      t.player.pose(poseFor({ stance: t.at.stance, live: true, speed, phase: t.run, carrying: man === play.carrier, throwing: play.air?.from === man && play.air.t < 0.3, blocking: !!(man.engaged || man.blocker) }), dt);
    });

    if (live) {
      const [x, y, z] = ballPosition(play), held = play.holder;
      if (held) field.ball.position.set(held.x * YARD + 0.18, mode === 'after' ? 0.3 : 1.05, z0 + held.z * YARD + 0.18);
      else field.ball.position.set(x * YARD, Math.max(0.09, y * YARD), z0 + z * YARD);
    }
    mark.position.set(field.ball.position.x, 0.025, field.ball.position.z);
    mark.visible = !!play?.holder || mode === 'menu' || mode === 'intro';

    const open = passing();
    receivers().forEach((a, i) => {
      const ring = rings[i];
      ring.visible = open || mode === 'ready';
      ring.position.set(a.x * YARD, 0.03, z0 + a.z * YARD);
      ring.material.color.set(!open ? 0xffffff : openness(play, a).gap >= 2 ? 0x37e05a : 0xffa11f);
    });
    for (let i = receivers().length; i < rings.length; i++) rings[i].visible = false;
    paths.visible = mode === 'ready' || (mode === 'live' && play.t < 1);

    // the camera rides downfield with the ball once it is past where the play started
    const goal = live ? Math.max(0, field.ball.position.z - z0 - 3) : 0;
    follow.z += (z0 + goal - follow.z) * Math.min(1, dt * 4);
    follow.x += ((live ? field.ball.position.x * 0.5 : 0) - follow.x) * Math.min(1, dt * 3);
    camera.position.copy(base.position).add(follow);
    camera.lookAt(look.copy(base.target).add(follow));
    field.sun.position.z = -10 + follow.z; field.sun.target.position.z = 3 + follow.z;
  }

  say('Learn to play', INTRO.join(' '), [{ id: 'start', label: 'Start' }]);
  lines(); place();

  return {
    scene: field.scene, camera,
    update(dt) { if (mode === 'live') step(dt); animate(dt); },
    resize() {
      const aspect = innerWidth / innerHeight, at = playCamera(teams.players.map((p) => p.at), aspect, camera.fov);
      base.position.set(...at.position); base.target.set(...at.target);
      camera.aspect = aspect; camera.updateProjectionMatrix();
      field.scene.fog.near = at.distance + 40; field.scene.fog.far = at.distance + 260;
    },
    /** For the browser checks. */
    info: () => ({ mode, t: play?.t ?? 0, ballOn: lesson.state.ballOn, over: !!lesson.over, thrown: !!play?.passed, receivers: receivers().map(project).map(({ x, y }) => [x, y]) }),
    dispose() {
      for (const [el, name, fn] of events) el.removeEventListener(name, fn);
      for (const m of paths.children) m.geometry.dispose();
      for (const m of [scrimmage, target, mark, ...rings]) field.scene.remove(m);
      scrimmage.geometry.dispose(); target.geometry.dispose(); ringGeo.dispose(); mark.geometry.dispose();
      teams.dispose(); field.dispose();
    },
  };
}
