// A test page for the pictures (tools/actions.cjs): runs a seeded play with the game's own animator and draws it on request.
// Not part of the build. `__shot.find(moment)` runs to that moment; `__shot.draw(look)` draws it.
import * as THREE from 'three';
import { setBackLight, setCharacterDetail } from '@prime-time/engine/figure/rig.js';
import { createRenderer } from '@prime-time/engine/render/glguard.js';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { createStage } from '../src/stage.js';
import { createGearShop } from '../src/gear.js';
import { createField } from '../src/view.js';
import { createTeams } from '../src/team.js';
import { createPlayView } from '../src/playview.js';
import { createPlay, stepPlay, STEP } from '../src/play.js';
import { closeCamera, playCamera } from '../src/director.js';
import { teamRatings } from '../src/sim.js';
import { OFFENSE_PLAYS, DEFENSE_PLAYS } from '../src/plays.js';
import { NFL } from '../src/rules/nfl.js';
import { YARD } from '../src/playbook.js';

const renderer = createRenderer(THREE, true);
document.body.appendChild(renderer.domElement);
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const stage = createStage(renderer);
setCharacterDetail(true);
setBackLight({ color: 0xbfd6ff, strength: 0.7 });
const field = createField(NFL, { ballOn: 40 });
field.sun.castShadow = true;
const teams = createTeams(field.scene, createGearShop({ env: stage.env }));
for (const t of teams.players) t.player.figure.root.rotation.order = 'YXZ';
const view = createPlayView({ ball: field.ball });
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.5, 600);

let play, since;
const setup = (seed, offense, defense) => createPlay({ offense, defense, ballOn: 40, fouls: false, teams: { offense: teamRatings(seed, 0).offense, defense: teamRatings(seed, 1).defense }, rnd: forkRng(seed, 'shot') });
const frame = (over) => view.update(play, teams.players, { dt: STEP, z0: 0, over });

/** Find a seeded play where `want(play)` holds, and play it up to there. `after` seconds more run past the whistle. */
function find({ moment, pass, after = 0, at = 0 }) {
  for (let seed = 1; seed < 400; seed++) {
    const offense = pass ? ['slants', 'sticks', 'verticals', 'flood'][seed % 4] : ['insideLeft', 'insideRight', 'outsideLeft'][seed % 3];
    const defense = Object.keys(DEFENSE_PLAYS)[seed % 4];
    if (!OFFENSE_PLAYS[offense]) continue;
    // a dry run first, to know this seed gives the moment
    const dry = setup(seed, offense, defense);
    while (!stepPlay(dry)) { /* to the whistle */ }
    const r = dry.done;
    const fits = { throw: dry.thrownAt !== undefined, catch: r.type === 'pass' && !r.incomplete && !r.turnover && !r.td && (r.air ?? 0) > 6, drop: !!r.incomplete && dry.thrownAt !== undefined, tackle: r.type === 'run' && !r.turnover && !r.td && r.end > 42, sack: r.type === 'sack' }[moment];
    if (!fits) continue;
    play = setup(seed, offense, defense); view.reset(teams.players); since = 0;
    const lands = dry.thrownAt === undefined ? 0 : dry.air?.f.time;
    while (!play.done) {
      stepPlay(play); frame(false);
      if (moment === 'throw' && play.thrownAt !== undefined && play.t - play.thrownAt >= at - 1e-6) return { seed, offense, t: play.t, lands };
      // `at` seconds before the ball arrives
      if ((moment === 'catch' || moment === 'drop') && at > 0 && play.air && play.air.f.time - play.air.t <= at) return { seed, offense, t: play.t };
    }
    for (let s = 0; s < after; s += STEP) frame(true);
    return { seed, offense, end: r };
  }
  return null;
}

/** `near` uses the after-the-whistle camera, `side` looks from the sideline, otherwise the play camera. */
function draw({ on = 'ball', yaw, far, near } = {}) {
  const spot = on === 'passer' ? { x: play.o[0].x * YARD, z: play.o[0].z * YARD } : field.ball.position;
  if (yaw === undefined) {
    const base = playCamera(teams.players.map((p) => p.at), camera.aspect, camera.fov);
    const at = near ? closeCamera({ position: new THREE.Vector3(...base.position), target: new THREE.Vector3(...base.target) }, spot) : base;
    camera.position.set(...at.position); camera.lookAt(...at.target);
  } else {
    camera.position.set(spot.x + Math.sin(yaw) * far, 2.4, spot.z + Math.cos(yaw) * far);
    camera.lookAt(spot.x, 1, spot.z);
  }
  if (field.scene.fog) { field.scene.fog.near = 120; field.scene.fog.far = 400; }
  field.sun.position.z = -10 + spot.z; field.sun.target.position.z = 3 + spot.z;
  renderer.render(field.scene, camera);
}
window.__shot = { find, draw };
