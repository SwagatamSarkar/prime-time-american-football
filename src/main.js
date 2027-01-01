// The browser side: screens, the sample viewer and the render loop.
import * as THREE from 'three';
import { setBackLight } from '@prime-time/engine/figure/rig.js';
import { createStage } from './stage.js';
import { createGearShop } from './gear.js';
import { createField } from './view.js';
import { createTeams } from './team.js';
import { playCamera, highCamera } from './director.js';
import { createLearn } from './learn.js';
import { createDodge } from './dodgeview.js';
import { createSetup } from './setup.js';
import { matchup, normalizeMatch } from './teams.js';
import { LOOKS } from './look.js';
import { showIntro, wantsIntro } from './intro.js';
import { DEFS, logo } from './brand.js';
import { NFL } from './rules/nfl.js';
import { readoutLines } from './readout.js';
import { FrameStats } from '@prime-time/engine/render/perf.js';
import { createRenderer, showNoWebGL, createGlGuard } from '@prime-time/engine/render/glguard.js';
import { pixelRatioFor, normalizeQuality } from '@prime-time/engine/render/quality.js';
import { setCharacterDetail } from '@prime-time/engine/figure/rig.js';
import { createPlayer } from './rigfigures.js';
import { POSES } from './poses.js';
import { BUILDS, KITS, SKINS } from './roster.js';
import { tierFor, isPhone, lodFor } from './device.js';

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const canvas = $('view');
const phone = isPhone(navigator.userAgent);
const read = () => { try { return localStorage.getItem('football-quality'); } catch { return null; } };
const write = (v) => { try { localStorage.setItem('football-quality', v); } catch { /* private mode */ } };

const readMatch = () => { try { return JSON.parse(localStorage.getItem('football-match')); } catch { return null; } };
const state = {
  match: normalizeMatch(readMatch()),
  screen: ['sample', 'field', 'learn', 'dodge'].includes(q.get('view')) ? q.get('view') : 'home',
  starter: q.has('starter'),
  cam: q.get('cam') === 'high' ? 'high' : 'play',
  pose: POSES[q.get('pose')] ? q.get('pose') : 'stand',
  build: BUILDS[q.get('build')] ? q.get('build') : 'qb',
  kit: KITS[q.get('kit')] ? q.get('kit') : 'home',
  gear: q.get('gear') !== '0',
  full: q.get('lod') !== '1',
  close: q.get('close') === '1',
  stats: q.get('stats') !== '0',
  turn: Number(q.get('turn') ?? 0.55) || 0,
  quality: normalizeQuality(q.get('quality') || read() || 'auto'),
};
const tier = () => tierFor(state.quality, { phone, mobile: phone });

let renderer, scene, camera, player = null;
try {
  renderer = createRenderer(THREE, !phone);
} catch (err) { showNoWebGL(err); throw err; }
// the canvas the engine made is the one we show
renderer.domElement.id = 'view';
canvas.replaceWith(renderer.domElement);
const guard = createGlGuard(renderer.domElement);
renderer.shadowMap.type = THREE.PCFShadowMap;

const stage = createStage(renderer);
({ scene, camera } = stage);
const { sun, blob } = stage;
setBackLight({ color: 0xbfd6ff, strength: 0.7 });

// Frame rate counts only frames of the same scene, so anything that changes the scene starts it again.
const stats = new FrameStats(240);
let work = 0, shown = 0;
const restartStats = () => { stats.reset(); work = 0; shown = 0; $('readout').textContent = 'measuring…'; };

// The gear shop's materials depend on the tier (no helmet shine on Low), so a tier change rebuilds it.
let shop = null, field = null, teams = null, learn = null, dodge = null;
const fieldCamera = new THREE.PerspectiveCamera(30, 1, 0.5, 600);

function buildField() {
  const low = tier() === 'low';
  const match = matchup(state.match);
  field = createField(NFL, { low, high: tier() === 'high', match });
  teams = createTeams(field.scene, shop, { sculpted: !low, kits: { home: match.myKit, away: match.theirKit } });
  teams.setLod(state.full ? lodFor(tier()) : 1);
  field.sun.castShadow = !low;
  teams.update(0);
}
const dropLearn = () => { learn?.dispose(); learn = null; };
const dropDodge = () => { dodge?.dispose(); dodge = null; };
function dropField() { teams?.dispose(); field?.dispose(); teams = field = null; }

function frameField() {
  if (!teams) return;
  const aspect = innerWidth / innerHeight;
  const at = state.cam === 'high' ? highCamera(field.bounds, aspect, fieldCamera.fov) : playCamera(teams.players.map((p) => p.at), aspect, fieldCamera.fov);
  fieldCamera.aspect = aspect;
  fieldCamera.position.set(...at.position);
  fieldCamera.lookAt(...at.target);
  fieldCamera.updateProjectionMatrix();
}

function applyTier() {
  dropField(); dropLearn(); dropDodge(); player?.dispose(); player = null; shop?.dispose();
  shop = createGearShop({ env: tier() === 'low' ? null : stage.env, lite: tier() === 'low' });
  const t = tier();
  renderer.setPixelRatio(pixelRatioFor(t, devicePixelRatio, phone));
  renderer.shadowMap.enabled = sun.castShadow = t !== 'low'; // Low draws the contact shadow only
  blob.visible = t === 'low';
  setCharacterDetail(t !== 'low');
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
}

/** Build what the screen on show needs. */
function enter() {
  if (state.screen === 'dodge') { if (!dodge) dodge = createDodge({ match: matchup(state.match), dom: renderer.domElement, shop, low: tier() === 'low', high: tier() === 'high', lod: lodFor(tier()) }); dodge.resize(); $('dodgeSound').setAttribute('aria-pressed', dodge.sound.on); return; }
  if (state.screen === 'learn') { if (!learn) learn = createLearn({ match: matchup(state.match), onTeams: () => setup.open(), starter: state.starter, dom: renderer.domElement, shop, low: tier() === 'low', high: tier() === 'high', lod: lodFor(tier()) }); learn.resize(); $('sound').setAttribute('aria-pressed', learn.sound.on); return; }
  if (state.screen === 'field' || state.screen === 'home') { if (!field) buildField(); frameField(); } else if (!player) { build(); frameCamera(); }
}

function build() {
  player?.dispose();
  const b = BUILDS[state.build];
  const spec = {
    height: b.height, girth: b.girth, skin: SKINS[state.build === 'line' ? 3 : state.build === 'skill' ? 4 : 1],
    number: state.build === 'line' ? 72 : state.build === 'skill' ? 84 : 12,
    build: state.build, visor: state.build === 'skill', stubble: state.build === 'line' ? 1 : 0,
  };
  const match = matchup(state.match);
  player = createPlayer(scene, { kit: state.kit === 'away' ? match.theirKit : match.myKit, spec, shop, sculpted: tier() !== 'low' });
  player.figure.setLod(state.full ? lodFor(tier()) : 1);
  player.gear.setOn(state.gear);
  if (!state.gear) player.figure.setKit({ headwear: 'none', hairStyle: 'crop' });
  player.figure.root.rotation.y = state.turn;
  player.pose(POSES[state.pose]);
}

function frameCamera() {
  const close = state.close;
  const h = BUILDS[state.build].height;
  const low = state.pose === 'three';
  const y = close ? (low ? 0.95 : state.pose === 'ready' ? 1.3 : 1.52) * h : 0.95;
  const half = Math.tan((camera.fov * Math.PI) / 360);
  const short = innerHeight < 500 && !$('ui').hidden; // leave room for the button rows on a phone
  const dist = (close ? (short ? 0.75 : 0.55) : short ? 1.7 : 1.28) / half;
  camera.position.set(0, y + dist * 0.05, dist);
  camera.lookAt(0, y, 0);
}

function show() {
  setup.summary();
  $('stats').setAttribute('aria-pressed', state.stats);
  $('readout').hidden = !state.stats;
  $('home').hidden = state.screen !== 'home';
  $('sample').hidden = state.screen !== 'sample';
  $('field').hidden = state.screen !== 'field';
  $('learn').hidden = state.screen !== 'learn';
  $('dodge').hidden = state.screen !== 'dodge';
  $('high').setAttribute('aria-pressed', state.cam === 'high');
  $('fieldDetail').setAttribute('aria-pressed', state.full);
  $('fieldDetail').hidden = tier() === 'low';
  for (const b of $('poses').children) b.setAttribute('aria-pressed', b.dataset.k === state.pose);
  for (const b of $('builds').children) b.setAttribute('aria-pressed', b.dataset.k === state.build);
  $('gear').setAttribute('aria-pressed', state.gear);
  $('detail').setAttribute('aria-pressed', state.full);
  $('detail').hidden = tier() === 'low'; // Low always draws the lighter figure
  $('close').setAttribute('aria-pressed', state.close);
  $('kit').setAttribute('aria-pressed', state.kit === 'away');
  $('kit').textContent = 'Opponent kit';
}

const choices = (host, table, key) => {
  for (const [k, v] of Object.entries(table)) {
    if (v.formationOnly) continue;
    const b = document.createElement('button');
    b.dataset.k = k; b.textContent = v.label;
    b.onclick = () => { state[key] = k; build(); frameCamera(); show(); };
    $(host).appendChild(b);
  }
};
choices('poses', POSES, 'pose');
choices('builds', BUILDS, 'build');

const setup = createSetup({
  match: () => state.match,
  // a new matchup rebuilds whatever is on screen, so a drive starts over
  change(next) {
    state.match = normalizeMatch(next);
    try { localStorage.setItem('football-match', JSON.stringify(state.match)); } catch { /* private mode */ }
  },
  done() { dropField(); dropLearn(); dropDodge(); player?.dispose(); player = null; enter(); show(); restartStats(); },
});

function go(screen) {
  state.screen = screen; enter(); show(); restartStats();
}
$('toLearn').onclick = () => { state.starter = false; go('learn'); };
$('toStarter').onclick = () => { state.starter = true; go('learn'); };
$('learnBack').onclick = () => { dropLearn(); home(); };
$('sound').onclick = () => { learn.sound.unlock(); $('sound').setAttribute('aria-pressed', learn.sound.toggle()); };
$('dodgeSound').onclick = () => { dodge.sound.unlock(); $('dodgeSound').setAttribute('aria-pressed', dodge.sound.toggle()); };
$('toDodge').onclick = () => go('dodge');
$('dodgeBack').onclick = () => { dropDodge(); home(); };
$('toSample').onclick = () => go('sample');
$('toField').onclick = () => go('field');
const home = () => { state.screen = 'home'; enter(); show(); };
$('back').onclick = $('fieldBack').onclick = home;
$('high').onclick = () => { state.cam = state.cam === 'high' ? 'play' : 'high'; frameField(); show(); restartStats(); };
$('stats').onclick = () => { state.stats = !state.stats; show(); };
$('fieldDetail').onclick = () => { state.full = !state.full; teams.setLod(state.full ? lodFor(tier()) : 1); player?.figure.setLod(state.full ? lodFor(tier()) : 1); show(); restartStats(); };
$('kit').onclick = () => { state.kit = state.kit === 'home' ? 'away' : 'home'; build(); show(); };
$('gear').onclick = () => { state.gear = !state.gear; build(); show(); };
$('detail').onclick = () => { state.full = !state.full; build(); show(); };
$('close').onclick = () => { state.close = !state.close; frameCamera(); show(); };
$('quality').value = state.quality;
$('quality').onchange = (e) => { state.quality = normalizeQuality(e.target.value); write(state.quality); applyTier(); enter(); show(); };
$('version').textContent = `v${__APP_VERSION__} · early preview · fictional teams`;
$('logo').innerHTML = DEFS + logo();

let drag = null;
renderer.domElement.addEventListener('pointerdown', (e) => { if (state.screen !== 'sample') return; drag = e.clientX; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointermove', (e) => { if (drag === null) return; state.turn += (e.clientX - drag) * 0.012; drag = e.clientX; player.figure.root.rotation.y = state.turn; player.pose(POSES[state.pose]); });
for (const t of ['pointerup', 'pointercancel']) renderer.domElement.addEventListener(t, () => { drag = null; });

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if (player) frameCamera();
  frameField();
  learn?.resize();
  dodge?.resize();
  restartStats();
}
addEventListener('resize', resize);
document.addEventListener('visibilitychange', restartStats);

if (q.get('ui') === '0') $('ui').hidden = true;
resize(); applyTier(); enter(); show();
if (wantsIntro(q, navigator.webdriver)) showIntro(() => {});

let last = performance.now(), frames = 0;
renderer.setAnimationLoop((now) => {
  const gap = now - last, dt = Math.min(0.05, gap / 1000); last = now;
  if (guard.blocked) return;
  const t0 = performance.now();
  if (state.screen === 'learn') { learn.update(dt); renderer.render(learn.scene, learn.camera); }
  else if (state.screen === 'dodge') { dodge.update(dt); renderer.render(dodge.scene, dodge.camera); }
  else if (state.screen === 'field' || state.screen === 'home') { teams.update(dt); renderer.render(field.scene, fieldCamera); }
  else { if (!player) { build(); frameCamera(); } renderer.toneMappingExposure = LOOKS.day.exposure; player.pose(POSES[state.pose], dt); renderer.render(scene, camera); }
  frames++;
  if (state.screen !== 'field') return;
  if (gap < 1000) { stats.push(gap); work += (performance.now() - t0 - work) * 0.05; } // a longer gap is a sleeping tab, not a slow frame
  if (state.stats && now - shown > 500) {
    shown = now;
    $('readout').textContent = readoutLines(stats, { ...renderer.info.render, work, tier: tier(), pixelRatio: renderer.getPixelRatio(), width: innerWidth, height: innerHeight }).join('\n');
  }
});
const countMeshes = (...roots) => { let n = 0; for (const r of roots) r.traverseVisible((o) => { if (o.isMesh) n++; }); return n; };
window.__football = { state, dodge: () => dodge?.info(), lesson: () => learn?.info(), setDrive: (v) => learn?.set(v), meshes: () => (state.screen === 'learn' ? countMeshes(learn.scene) : state.screen === 'field' || state.screen === 'home' ? countMeshes(field.scene) : countMeshes(player.figure.root, player.figure.body)),
  players: () => teams?.players.map((p) => { const v = p.player.figure.head.getWorldPosition(new THREE.Vector3()).project(fieldCamera); return { unit: p.unit, x: v.x, y: v.y }; }) ?? [], get frames() { return frames; }, get tier() { return tier(); }, info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }) };
