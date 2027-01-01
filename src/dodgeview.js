// The running prototype on screen: figures, chase camera, swipes, slow motion and impact. View only.
import * as THREE from 'three';
import { createField } from './view.js';
import { createPlayer } from './rigfigures.js';
import { KITS, roster } from './roster.js';
import { YARD } from './playbook.js';
import { NFL } from './rules/nfl.js';
import { stride } from './anim.js';
import * as act from './actions.js';
import { createRun, stepRun, threat, beats, score, GOAL, SPIN_TIME } from './dodge.js';

const STEP = 1 / 120, SWIPE = 28;
const BALL_ON = NFL.field.length - GOAL;
const ASK = { left: '← SWIPE LEFT', right: 'SWIPE RIGHT →', spin: '↑ SWIPE UP' };
const ASK_KEY = { left: 'PRESS ←', right: 'PRESS →', spin: 'PRESS ↑' };

export function createDodge({ dom, shop, low, high, lod }) {
  const $ = (id) => document.getElementById(id);
  const touch = matchMedia('(pointer: coarse)').matches;
  const field = createField(NFL, { ballOn: BALL_ON, low, high });
  field.sun.castShadow = !low;
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.3, 600);
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.9 }));
  field.scene.add(marker);

  const make = (man, kit) => { const p = createPlayer(field.scene, { kit: KITS[kit], spec: man, shop, sculpted: !low }); p.figure.setLod(lod); return p; };
  const backs = roster(1, 'home', 'offense'), tacklers = roster(1, 'away', 'defense');
  const runner = make(backs[4] ?? backs[0], 'home');
  let men = [], run, round = 1, seed = 1, acc = 0, queued = null, sprint = false, slow = 0, stop = 0, shake = 0, shown = 0, phase = 0, total = 0;
  const read = () => { try { return Number(localStorage.getItem('football-dodge-best')) || 0; } catch { return 0; } };
  let best = read();

  // sound is made in code, and only after a touch or key has unlocked it
  let audio = null;
  const unlock = () => { try { audio ??= new AudioContext(); audio.resume(); } catch { /* no sound */ } };
  function tone(from, to, length, gain, type = 'sine') {
    if (!audio) return;
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + length);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + length);
  }

  function flash(text, good) { const el = $('dodgeFlash'); el.textContent = text; el.className = good ? 'good' : ''; shown = text ? 1.1 : 0; }

  function start() {
    for (const m of men) m.dispose();
    run = createRun(seed, round);
    men = run.men.map((_, i) => make(tacklers[i % tacklers.length], 'away'));
    acc = 0; queued = null; slow = stop = shake = 0;
    $('dodgeEnd').hidden = true; $('dodgeCue').textContent = ''; flash('', false);
    animate(0);
  }

  function end() {
    const points = score(run), o = run.over;
    total = points;
    if (points > best) { best = points; try { localStorage.setItem('football-dodge-best', best); } catch { /* private mode */ } }
    $('dodgeResult').textContent = o.td ? `TOUCHDOWN! ${points} points` : `Tackled after ${o.yards} yards · ${points} points`;
    const need = { left: 'a swipe left', right: 'a swipe right', spin: 'a spin (swipe up)' }[o.need];
    $('dodgeWhy').textContent = o.td ? `${run.broken} tackles broken, ${run.perfect} perfect.` : o.why === 'late' ? `Too late: that one needed ${need}, before he reached you.` : `Wrong move: that one needed ${need}.`;
    $('dodgeNext').textContent = o.td ? 'Next round' : 'Run again';
    $('dodgeEnd').hidden = false; $('dodgeCue').textContent = '';
  }
  const again = () => { if (!run.over) return; if (run.over.td) round++; else { round = 1; seed++; } start(); };

  const pose = (player, at, speed, ph, carrying) => {
    const p = speed > 0.5 ? stride(speed, ph, carrying) : { ...stride(0, 0, carrying) };
    return at ? act.blend(p, at[0], at[1]) : p;
  };

  function animate(dt) {
    const speed = run.over ? 0 : (run.sprinting ? 7.5 : 5.5) * YARD;
    phase += speed * dt * 2.1;
    const root = runner.figure.root, mv = run.move;
    let facing = 0, roll = 0, pitch = 0, lift = 0;
    if (mv?.kind === 'spin') facing = Math.min(1, mv.t / SPIN_TIME) * Math.PI * 2;
    else if (mv) { roll = (mv.kind === 'right' ? 1 : -1) * 0.25; facing = (mv.kind === 'right' ? -1 : 1) * 0.5; }
    let p = pose(runner, null, speed, phase, true);
    p = act.carryPose(p);
    const downer = run.men.find((m) => m.state === 'tackle');
    if (downer) {
      const k = act.fallAmount(downer.since);
      ({ pitch, roll } = act.fallAngles([-downer.side * 0.6, 1], 0, k)); lift = k * 0.2;
      p = act.blend(p, act.DOWNED, k);
    }
    // world +x is screen left when looking downfield
    root.position.set(-run.x * YARD, lift, run.y * YARD);
    root.rotation.set(pitch, facing, roll, 'YXZ');
    runner.pose(p, dt);
    field.ball.position.copy(root.localToWorld(new THREE.Vector3(...act.carrySpot())));
    field.ball.rotation.set(-0.3, facing, 0); field.ball.scale.setScalar(1.45);
    marker.position.set(-run.x * YARD, 0.03, run.y * YARD);

    run.men.forEach((m, i) => {
      const t = men[i], r = t.figure.root, vx = -m.vx * YARD, vz = m.vy * YARD, v = Math.min(8, Math.hypot(vx, vz));
      let face = Math.atan2(-(run.x - m.x), run.y - m.y), tip = 0, side = 0, up = 0;
      let q = pose(t, null, m.state === 'wait' ? 0 : v, run.t * 12 + i, false);
      if (m.state === 'commit') { const k = act.smooth(1 - m.left / run.window); q = act.blend(q, act.WRAP, k); tip = k * 0.35; }
      else if (m.state === 'beaten' || m.state === 'tackle') {
        face = r.rotation.y;
        const k = act.fallAmount(m.since);
        tip = act.FLAT * 0.93 * k; up = k * 0.15; q = act.blend(q, m.state === 'beaten' ? act.DIVING : act.WRAP, act.smooth(m.since / 0.15));
      }
      r.position.set(-m.x * YARD, up, m.y * YARD);
      r.rotation.set(tip, face, side, 'YXZ');
      t.pose(q, dt);
    });
  }

  function frameCamera(dt) {
    const x = -run.x * YARD, z = run.y * YARD, j = shake > 0 ? shake * 0.35 : 0;
    const near = run.over && !run.over.td ? 0.75 : 1;
    camera.position.set(x * 0.8 + (Math.random() - 0.5) * j, 4.2 * near + (Math.random() - 0.5) * j, z - 8.5 * near);
    camera.lookAt(x * 0.9, 1, z + 4.5);
    field.sun.position.z = -10 + z; field.sun.target.position.z = 3 + z;
  }

  function update(dt) {
    shake = Math.max(0, shake - dt * 3);
    if (shown > 0 && (shown -= dt) <= 0) flash('', false);
    const m = threat(run), first = round === 1 && run.broken < 2;
    // slow motion: while a tackler is committed, and for a moment after you beat one
    slow = Math.max(0, slow - dt);
    const rate = stop > 0 ? 0.05 : m ? (first ? 0.25 : 0.5) : slow > 0 ? 0.4 : 1;
    stop = Math.max(0, stop - dt);
    // before the first touch the field waits
    if (!$('dodgeHelp').hidden) { animate(0); frameCamera(dt); return; }
    acc += dt * rate;
    while (acc >= STEP) {
      acc -= STEP;
      const done = !!run.over;
      stepRun(run, STEP, { move: queued ?? undefined, sprint });
      queued = null;
      for (const e of run.events) {
        if (e.type === 'commit') { tone(880, 880, 0.08, 0.18); }
        else if (e.type === 'move') tone(380, 160, 0.09, 0.08, 'triangle');
        else if (e.type === 'broke') { stop = 0.09; slow = 0.45; shake = 1; tone(150, 40, 0.28, 0.5); navigator.vibrate?.(40); flash(e.perfect ? 'PERFECT! +100' : 'BROKE THE TACKLE +50', true); field.cheer(); }
        else if (e.type === 'tackled') { shake = 1.4; tone(110, 30, 0.4, 0.6); navigator.vibrate?.(90); flash('', false); }
        else if (e.type === 'td') { field.cheer(); tone(440, 880, 0.5, 0.25, 'square'); }
      }
      if (!done && run.over) setTimeout(end, 900);
    }
    animate(dt * rate); frameCamera(dt);
    const now = threat(run);
    const cue = $('dodgeCue');
    cue.textContent = now && !now.answer && !run.over ? (touch ? ASK : ASK_KEY)[beats(now.side)] : '';
    marker.material.color.set(now ? 0xff4d3d : 0xffd21f);
    $('dodgeScore').textContent = `Round ${round} · ${Math.max(0, Math.ceil(GOAL - run.y))} yards to go · ${score(run)} · best ${Math.max(best, total)}`;
    $('dodgeStamina').style.width = `${run.stamina * 100}%`;
  }

  // controls: swipe anywhere to move, hold the button to sprint
  const swipes = new Map();
  const act1 = (kind) => { unlock(); if (!$('dodgeHelp').hidden) return; queued = kind; };
  const down = (e) => { unlock(); swipes.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
  const moved = (e) => {
    const s = swipes.get(e.pointerId);
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.max(Math.abs(dx), -dy) < SWIPE) return;
    swipes.delete(e.pointerId); // one move a swipe, made as soon as the direction is clear
    act1(-dy > Math.abs(dx) ? 'spin' : dx > 0 ? 'right' : 'left');
  };
  const up = (e) => swipes.delete(e.pointerId);
  const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'spin' };
  const keyDown = (e) => {
    if (e.key === ' ') { e.preventDefault(); sprint = true; }
    else if (KEYS[e.key]) { e.preventDefault(); if (!e.repeat) act1(KEYS[e.key]); }
    else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') (run.over ? again() : $('dodgeGo').click());
  };
  const keyUp = (e) => { if (e.key === ' ') sprint = false; };
  const hold = (e) => { e.preventDefault(); unlock(); sprint = true; $('dodgeSprint').setPointerCapture?.(e.pointerId); };
  const let_ = () => { sprint = false; };
  const events = [[dom, 'pointerdown', down], [dom, 'pointermove', moved], [dom, 'pointerup', up], [dom, 'pointercancel', up], [window, 'keydown', keyDown], [window, 'keyup', keyUp],
    [$('dodgeSprint'), 'pointerdown', hold], [$('dodgeSprint'), 'pointerup', let_], [$('dodgeSprint'), 'pointercancel', let_], [window, 'blur', let_]];
  for (const [el, name, fn] of events) el.addEventListener(name, fn);
  $('dodgeGo').onclick = () => { unlock(); $('dodgeHelp').hidden = true; };
  $('dodgeNext').onclick = again;

  $('dodgeHelp').hidden = false;
  start();

  return {
    scene: field.scene, camera, update,
    resize() { camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 60 : 40; camera.updateProjectionMatrix(); },
    info: () => ({ round, y: run.y, over: run.over, broken: run.broken, need: threat(run) ? beats(threat(run).side) : null }),
    dispose() {
      for (const [el, name, fn] of events) el.removeEventListener(name, fn);
      for (const m of men) m.dispose();
      runner.dispose(); field.scene.remove(marker); marker.geometry.dispose(); marker.material.dispose(); field.dispose();
      audio?.close();
    },
  };
}
